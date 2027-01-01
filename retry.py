from collect_leader_minutes import request
import json,os,time
key=os.environ['KIS_APP_KEY'];secret=os.environ['KIS_APP_SECRET']
token=request('/oauth2/tokenP',{'content-type':'application/json'},body=dict(grant_type='client_credentials',appkey=key,appsecret=secret))['access_token']
h={'authorization':'Bearer '+token,'appkey':key,'appsecret':secret,'custtype':'P','content-type':'application/json','tr_id':'FHKST01011800'}
out={}
for c in ('039030','240810'):
    found=[]
    for provider,mode,stamp,hour in [('','','0020261230','0000235959'),('2','00','20261230','235959'),('','','20261230','235959')]:
        time.sleep(.4)
        params=dict(FID_NEWS_OFER_ENTP_CODE=provider,FID_COND_MRKT_CLS_CODE=mode,FID_INPUT_ISCD=c,FID_TITL_CNTT='',FID_INPUT_DATE_1=stamp,FID_INPUT_HOUR_1=hour,FID_RANK_SORT_CLS_CODE='01' if mode else '',FID_INPUT_SRNO='1' if mode else '')
        try:
            data=request('/uapi/domestic-stock/v1/quotations/news-title',h,params)
            for z in data.get('output',[]):
                t=z['data_dt'].strip()
                if len(t)==8 and t<='20261230' and c in [str(z.get('iscd'+str(i),'')).strip() for i in range(1,11)]:
                    found.append((t,z.get('data_tm',''),z['hts_pbnt_titl_cntt'].strip()))
        except Exception:continue
        if len(set(found))>=8:break
    out[c]=sorted(set(found),reverse=True)[:8]
    print(c,len(out[c]))
json.dump(out,open('retry.json','w'))
