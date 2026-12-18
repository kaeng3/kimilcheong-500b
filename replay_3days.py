"""Read-only venue queries. Store only audit summaries separately from production."""
from collect_leader_minutes import read,write,request,clock
from minute_quality import minute_index
from split_repair import combine
from pathlib import Path
import os,time,hashlib
PLAN={"2026-12-16":{"100790":"partial","118990":"partial","345290":"partial","448900":"reconciled","036540":"partial","008970":"partial","039610":"partial","092870":"partial","0162D0":"partial","054450":"partial","071090":"partial","002710":"reconciled","059090":"reconciled","0015M0":"partial","032620":"partial"},"2026-12-17":{"115180":"reconciled","122640":"partial","136540":"partial","267850":"partial","271160":"partial","0091L0":"partial","053800":"reconciled","025770":"partial","059090":"reconciled","001450":"reconciled","042510":"partial","0147B0":"partial","033240":"reconciled","033340":"partial"},"2026-12-18":{"115440":"partial","397030":"reconciled","456160":"reconciled","458870":"reconciled","471800":"partial","493410":"partial","032190":"reconciled","012210":"partial","0015S0":"partial","056360":"partial","049480":"partial","046120":"partial"}}
OUT=Path("repair-results/dec16-18")
def snapshot():
    saved={}
    for day,items in PLAN.items():
        for code,status in items.items():
            p=Path('integrated/intraday')/code/(day+'.json')
            o=read(p)
            assert (o['code'],o['date'],o['status'])==(code,day,status)
            if status=='partial':assert o['coverage']['minutes']==1
            saved[day+'/'+code]=hashlib.sha256(p.read_bytes()).hexdigest()
    return saved

def query(headers,day,code,venue):
    assert PLAN[day][code]=='partial' and venue in ('J','NX','UN')
    rows={};trace=[];errors=[]
    # Anchor windows independently, including the close and both extended sessions.
    cursor=1200
    for _ in range(60):
        time.sleep(.36)
        params=dict(FID_COND_MRKT_DIV_CODE=venue,FID_INPUT_ISCD=code,FID_INPUT_HOUR_1=clock(cursor),
                    FID_INPUT_DATE_1=day.replace("-",""),FID_PW_DATA_INCU_YN="N",FID_FAKE_TICK_INCU_YN="")
        for attempt in range(3):
            try:
                resp=request("/uapi/domestic-stock/v1/quotations/inquire-time-dailychartprice",headers,params)
                if resp.get("rt_cd")!="0":raise RuntimeError("request rejected")
                raw=resp.get("output2") or []
                if not isinstance(raw,list):raise ValueError("payload")
                break
            except (RuntimeError,ValueError):
                if attempt==2:raise
                time.sleep(2)
        accepted=[]
        for r in raw:
            t=r.get("stck_cntg_hour");m=minute_index(t)
            if r.get("stck_bsop_date")!=params["FID_INPUT_DATE_1"] or m is None or not 480<=m<=cursor:continue
            try:
                o,h,l,c,v=[int(r[k]) for k in ("stck_oprc","stck_hgpr","stck_lwpr","stck_prpr","cntg_vol")]
                if v==0:continue
                if v<0 or not 0<l<=min(o,c)<=max(o,c)<=h:raise ValueError()
                a=r.get('acml_tr_pbmn')
                row=(o,h,l,c,v,int(a) if str(a).isdigit() else None)
                if t in rows and rows[t]!=row:raise ValueError()
                rows[t]=row;accepted.append(m)
            except (ValueError,KeyError,TypeError):errors.append(t)
        trace.append([clock(cursor),len(raw),len(accepted)])
        if cursor==480 or (accepted and min(accepted)==480):break
        # Probe each market even if no response at the last trade, including 15:30.
        nxt=max([i for i in (1199,1139,1079,1019,960,959,930,870,810,750,690,630,570,540,520,480) if i<cursor])
        cursor=max(nxt,min(accepted)-1) if accepted else nxt
        if accepted and min(accepted)<=nxt:cursor=min(accepted)-1
    else:errors.append("page_limit")
    return rows,trace,errors

def session(t):
    m=minute_index(t)
    if 510<=m<520:return "preClose"
    if 540<=m<=930:return "regular"
    if 940<=m<960:return "postClose"
    if 960<=m<=1200:return "after"
    return "other"

def run():
    before=snapshot()
    assert sum(s=='partial' for m in PLAN.values() for s in m.values())==29 and len(before)==41
    key=os.environ['KIS_APP_KEY'];secret=os.environ['KIS_APP_SECRET']
    token=request('/oauth2/tokenP',{'content-type':'application/json'},body={'grant_type':'client_credentials','appkey':key,'appsecret':secret})['access_token']
    headers={'authorization':'Bearer '+token,'appkey':key,'appsecret':secret,'tr_id':'FHKST03010230','custtype':'P','content-type':'application/json'}
    results=[]
    for day,items in PLAN.items():
        for code,status in items.items():
            if status!='partial':continue
            history=read(Path('integrated/box-history')/(code+'.json'))
            assert history['source'].startswith('KIS UN')
            d=history['raw'][day]
            markets={}; trace={}; errors={}
            for venue in ('J','NX','UN'):
                try:
                    markets[venue],trace[venue],bad=query(headers,day,code,venue)
                    if bad:errors[venue]=bad
                except Exception as ex:errors[venue]=type(ex).__name__;markets[venue]={}
            parts={k:sum(session(t)==k for t in markets['J']) for k in ('preClose','regular','postClose','after','other')}
            bars,s=combine({k:markets[k] for k in ('J','NX')},d)
            ubars,u=combine({'UN':markets['UN']},d)
            # Never count UN a second time. Do not certify a regular-only approximation.
            ok=s['dailyMatched'] and not errors and not s['ambiguous'] and (parts['after']>0 or bool(markets['NX']) or s['volume']==d['volume'])
            item=dict(date=day,code=code,daily=d,krx=parts,split=s,un=u,trace=trace,errors=errors,qualified=ok,alertEnabled=False)
            results.append(item)
            print(day,code,parts,s['venues']['NX']['minutes'],u['minutes'],s['volumeRatio'],s['valueRatio'],ok,flush=True)
            write(Path('audit-rows')/day/(code+'.json'),dict(code=code,date=day,venues=markets,merged=bars))
        assert before==snapshot()
        write(OUT/'report.json',dict(results=results,originalHashes=before))
if __name__=='__main__':run()
