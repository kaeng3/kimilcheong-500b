"""Offline leader research from saved public observations, no API calls."""
import json
from pathlib import Path
from statistics import median
from collections import defaultdict
from build_box_history import write_json
from minute_quality import usable
from restricted_levels import restricted
from leader_targets import regular_ok
from follow_analysis import analyze_selection
from zone_reactions import replay
from breakout_watch import screen

def read(p,default=None):
    return json.loads(Path(p).read_text(encoding="utf-8")) if Path(p).exists() else default

def snapshot(selection):
    keys = ("date","leaders","themes")
    if selection.get("selectionMode") == "rules":
        keys += ("selectionMode","as_of","complete","valid","universe")
    return {k:selection[k] for k in keys}

def save_selection(selection,folder=Path("leader-history")):
    folder.mkdir(exist_ok=True,parents=True)
    path=folder/(selection["date"]+".json")
    data=snapshot(selection)
    if selection.get("selectionMode")=="rules" and read(path)==data:
        return
    write_json(path,data)

def daily_bars(code,date,root=Path(".")):
    d=read(root / "box-history"/(code+".json"),{}) or {}
    return sorted({b[0]:b[:6] for b in d.get("bars",[]) if len(b)>=6 and b[0]<=date and b[4]>0}.values())

def returns(bars,n):
    return (bars[-1][4]/bars[-n-1][4]-1)*100 if len(bars)>n and bars[-n-1][4]>0 else None

def pattern(bars,date):
    if len(bars)<21 or bars[-1][0]!=date:
        return {"status":"자료 부족"}
    latest=bars[-5:]; prior=bars[-20:-5]
    baseline=median(b[5] for b in prior)
    ratio=median(b[5] for b in latest)/baseline if baseline>0 else None
    spread=(max(b[2] for b in latest)/min(b[3] for b in latest)-1)*100
    resistance=max(b[2] for b in bars[-21:-1])
    distance=(resistance/bars[-1][4]-1)*100
    # Research flags, not an automatic change to the manually selected state.
    quiet=ratio is not None and ratio<=.6 and spread<=10
    status="고점 근접" if quiet and 0<=distance<=5 else "휴식 관찰" if quiet else "횡보 조건 미충족"
    return {"status":status,"volumeRatio":ratio,"rangePct":spread,"resistance":resistance,"distancePct":distance,"window":5}

def verified_sessions(code,date,root,*,for_levels=None):
    folder=root/"intraday"/code
    paths=sorted(p for p in folder.glob("*.json") if p.stem<=date)[-40:]
    integrated=root!=Path(".")
    history=read(root/"box-history"/(code+".json"),{}) if integrated else {}
    sessions=[]
    for p in paths:
        obj=None
        try:
            obj=read(p,{})
            if integrated:
                valid=usable(obj,code,p.stem,history.get("raw",{}).get(p.stem))
            else:
                valid=regular_ok(obj,code,p.stem,read(root/"regular-daily"/p.name,{}).get(code))
        except (OSError,ValueError,TypeError,AttributeError,KeyError):
            valid=False
        sessions.append((p.stem,obj if valid else None))
        # The list used by watch, follow and reaction replay remains UN-only.
        if for_levels is not None:
            candidate=obj if valid else None
            if integrated and not valid and isinstance(history,dict):
                raw=history.get("raw")
                if isinstance(raw,dict):
                    candidate=restricted(obj,code,p.stem,raw.get(p.stem),root)
            for_levels.append((p.stem,candidate))
    return sessions


def cumulative(code,date,levels,root=Path(".")):
    level_sessions=[]
    verified_sessions(code,date,root,for_levels=level_sessions)
    return zone_snapshot(level_sessions[-20:],levels)


def zone_snapshot(sessions,levels):
    groups=[]
    valid_sessions=0
    for day,obj in sessions:
        if not obj:
            continue
        valid_sessions+=1
        bars=[b for b in obj.get("bars",[]) if b.get("volume",0)>0 and b.get("value",0)>0 and b["low"]<=b["value"]/b["volume"]<=b["high"]]
        ranked=sorted(bars,key=lambda b:b["value"],reverse=True)
        for b in ranked[:max(5,(len(ranked)+3)//4)]:
            point=b["value"]/b["volume"]
            near=next((g for g in groups if abs(point/g["seed"]-1)<=.003),None)
            if near is None:
                near={"seed":point,"value":0,"volume":0,"dates":set(),"estimated":False,"partial":False}
                groups.append(near)
            near["value"]+=b["value"];near["volume"]+=b["volume"];near["dates"].add(day)
            near["estimated"] |= bool(b.get("estimatedMinutes"))

    out=[]
    box=levels.get("nearestBoxSupport",[])+levels.get("nearestBoxResistance",[])
    mas=levels.get("mas",[])
    for g in groups:
        price=g["value"]/g["volume"]
        low,high=price*.9975,price*1.0025
        out.append({"price":round(price),"low":round(low),"high":round(high),"value":g["value"],"dates":sorted(g["dates"]),"estimated":g["estimated"],"partial":g["partial"],"box":[p for p in box if low<=p<=high],"ma":[m for m in mas if low<=m["price"]<=high]})
    return {"sessions":valid_sessions,"zones":sorted(out,key=lambda x:(len(x["dates"]),x["value"]),reverse=True)[:5]}

def build(root=Path("."),output=Path("_site"),selection=None):
    selection=selection if selection is not None else read(root/"leaders.json")
    market=read(root/"latest.json")
    date=market["date"]
    folder=root/"leader-history"
    if selection.get("selectionMode")!="automatic":
        save_selection(selection,folder)
    history=[read(p) for p in sorted(folder.glob("*.json")) if p.stem<=date]
    catalog=read("themes.json")["themes"]
    theme_map={t["name"]:t for t in catalog}
    names=sorted({t["name"] for h in history for t in h["themes"]})
    calendar=[]
    for name in names:
        marks=[next((t["state"] for t in h["themes"] if t["name"]==name),None) for h in history]
        calendar.append({"name":name,"marks":marks,"count":sum(m is not None for m in marks)})
    levels=read(output/"leader-levels.json",{}) or {}
    by_code={r["code"]:r for r in levels.get("results",[]) if r.get("status")!="missing"} if levels.get("date")==date else {}
    results=[]
    # Keep daily selections immutable. Tracking is a separate, market-local view.
    recent={}
    first={}
    for h in history:
        for item in h["leaders"]:
            first.setdefault(item["code"],h["date"])
            recent[item["code"]]={**item,"selectedDate":h["date"]}
    today={r["code"]:r for r in selection["leaders"]} if selection["date"]==date else {}
    regular_refs=read(root/"regular-daily"/(date+".json"),{}) if root==Path(".") else {}
    regular_days={p.stem:p for p in (root/"regular-daily").glob("????-??-??.json") if p.stem<=date}
    reference_cache={date:regular_refs}
    tracking=[]
    for code in dict.fromkeys([*today,*reversed(recent)]):
        r=today.get(code) or recent[code]
        code=r["code"]
        bars=daily_bars(code,date,root)
        selected=recent.get(code,{}).get("selectedDate")
        level_sessions=[]
        sessions=verified_sessions(code,date,root,for_levels=level_sessions)
        reactions=replay(sessions,first.get(code),date,zone_snapshot)
        follow=None
        if root==Path("."):
            days=set(regular_days) | {b[0] for b in bars} | {date}
            refs={}
            bar_map={b[0]:b for b in bars}
            for day in (set(sorted(days)[-6:]) | {selected}) & regular_days.keys():
                if day not in reference_cache:
                    reference_cache[day]=read(regular_days[day],{})
                ref=reference_cache[day].get(code)
                if not ref or ref.get("date")!=day or ref.get("code")!=code or ref.get("warning"):
                    continue
                try:
                    archive=read(root/"intraday"/code/(day+".json"))
                except (OSError,ValueError):
                    continue
                if regular_ok(archive,code,day,ref):
                    refs[day]=ref
                    bar_map[day]=[day]+[ref[k] for k in ("open","high","low","close","volume")]
            bars=[bar_map[d] for d in sorted(bar_map)]
            follow=analyze_selection(selected,date,days,refs)
        else:
            raw=read(root/"box-history"/(code+".json"),{}).get("raw",{})
            days={b[0] for b in bars} | set(raw) | {date}
            refs={day:raw[day] for day,obj in sessions if obj and day in raw}
            if selected in raw and selected not in refs:
                try:
                    obj=read(root/"intraday"/code/(selected+".json"))
                    if usable(obj,code,selected,raw[selected]):
                        refs[selected]=raw[selected]
                except (OSError,ValueError,TypeError,AttributeError):
                    pass
            follow=analyze_selection(selected,date,days,refs)
        watch=screen(selected,date,days,refs,sessions,reactions)
        current=bool(bars and bars[-1][0]==date)
        last=recent.get(code)
        original=last.get("close") if last else None
        close=bars[-1][4] if current else None
        change=returns(bars,1) if current else None
        since=round((close/original-1)*100,2) if original and close else None
        state,basis="지속 관찰",watch["status"]
        if not current or change is None or watch["status"]=="대사 자료 부족":
            state,basis="검증","당일 일봉 또는 분봉 대사 자료 미확보"
        elif watch["ready"]:
            state,basis="돌파 준비","거래량 감소·횡보·반복 저항·매물 소화 추정 충족"
        elif since is not None and since<0:
            state,basis="조정","최근 선정일 종가 아래"
        elif watch["checks"]["volume"] and watch["checks"]["range"]:
            state,basis="휴식","선정 이후 5일 변동폭 10% 이내, 거래량 중앙값이 선정일의 60% 이하"
        if code in today:
            if selection.get("selectionMode")=="automatic":
                state,basis="검증","자동 탐지 · 수동 선정 대기"
            elif first.get(code)==date:
                state,basis="신규","오늘 처음 선정"
            else:
                state,basis="지속 관찰","오늘 재선정"
            close,change=r.get("close"),r.get("changePct")
        if watch["ready"] and state!="돌파 준비":
            watch.update(ready=False,status=basis)
        tracking.append({**r,"watch":watch,"follow":follow,"state":state,"trackingBasis":basis,"firstDate":first.get(code),
            "selectedDate":last["selectedDate"] if last else None,"selectionClose":original,
            "todayPick":code in today and selection.get("selectionMode")!="automatic",
            "close":close,"changePct":change,"sincePct":since if code not in today else (0 if original and last["selectedDate"]==date else since),
            "classification":r.get("classification") if code in today else state,
            "dailyAnchor":read(root/"box-history"/(code+".json"),{}).get("anchor") if current else None,
            "projected":[{"period":n,"price":round((sum(b[4] for b in bars[-(n-1):])+close)/n)} for n in (5,10,20,60,120) if current and len(bars)>=n-1],
            "dailyMas":[{"period":n,"price":round(sum(b[4] for b in bars[-n:])/n)} for n in (5,10,20,60,120) if current and len(bars)>=n]})
        observed=[{"date":h["date"],"state":next((x["state"] for x in h["leaders"] if x["code"]==code),"목록 외")} for h in history]
        theme=theme_map.get(r["theme"],{})
        peers=[daily_bars(c,date,root) for c,_ in theme.get("members",[]) if c!=code]
        peers=[b for b in peers if b and b[-1][0]==date]
        strength=[]
        for n in (5,10,20,60,120):
            own=returns(bars,n) if current else None
            # Match starting session as well as ending session.
            sample=[returns(b,n) for b in peers if len(b)>n and len(bars)>n and b[-n-1][0]==bars[-n-1][0]]
            sample=[v for v in sample if v is not None]
            strength.append({"period":n,"return":own,"peerMedian":median(sample) if sample else None,"peerCount":len(sample),"percentile":round(100*sum(v<=own for v in sample)/len(sample),1) if own is not None and sample else None})
        results.append({"code":code,"watch":watch,"reactions":reactions,"follow":follow,"history":observed,"observedSelections":sum(x["state"]!="목록 외" for x in observed),"pattern":pattern(bars,date),"cumulative":zone_snapshot(level_sessions[-20:],by_code.get(code,{})),"strength":strength,"dailyDate":bars[-1][0] if bars else None})
    history_results=[]
    historical_codes={r["code"]:r.get("name",r["code"]) for h in history for r in h["leaders"]}
    for code,name in historical_codes.items():
        observed=[{"date":h["date"],"state":next((x["state"] for x in h["leaders"] if x["code"]==code),"목록 외")} for h in history]
        history_results.append({"code":code,"name":name,"history":observed,"observedSelections":sum(x["state"]!="목록 외" for x in observed)})
    shortlist=sorted((r for r in tracking if r["watch"]["ready"]),key=lambda r:r["watch"]["distancePct"])
    write_json(output/"leader-research.json",{"date":date,"breakoutCandidates":[r["code"] for r in shortlist],"selectionDate":selection["date"],"dates":[h["date"] for h in history],"calendar":calendar,"tracking":tracking,"results":results,"historyResults":history_results,"note":"선정 스냅샷 기록만 사용. 미기록 날짜는 비주도 판정 아님. 상대강도는 동일 기간 테마 동료 대비 수익률, 시장지수 대비 아님. 패턴은 초기 연구 조건."})

if __name__=="__main__":
    import sys
    if "--integrated" in sys.argv:
        root=Path("integrated")
        output=Path("_site/integrated")
        if (output/"leaders.json").exists():
            build(root,output,read(output/"leaders.json"))
    else:
        build()
