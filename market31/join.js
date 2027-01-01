function combine30(seed,f){
 const study=f.study,date=f.date,all=study.stocks;
 if(date!==study.date||study.version!==f.version||Object.keys(all).length<2400||!f.markets.UN||!f.markets.KRX||f.themes.length<10||!/^\d{4}-\d\d-\d\d$/.test(date))throw Error('자료 기준 불일치');
 const valid=c=>/^[A-Z0-9]{6}$/.test(c);
 const url=s=>/^https:\/\//.test(s||'')?s:'';
 const names=Object.entries(all).map(([c,r])=>[c,r.name]),themes=new Map(),book=seed.BOOK;
 for(const [,name,m] of f.themes)for(const [c] of m)if(!themes.has(c))themes.set(c,name);
 study.news=f.news;seed.latest={UN:date,KRX:f.markets.KRX.date};
 for(const t of f.themes)t[3]??=book.T.find(x=>x[0]===t[0]&&x[1]===t[1])?.[3]||[];
 const picks=new Map(),old=seed.ledger.days[date],items={},asof={};
 for(const t of Object.keys(f.selections).sort())for(const x of f.selections[t])if(valid(x.code)&&t<=date)picks.set(x.code,{...x,t});
 for(const k of ['UN','KRX']){
  const md=f.markets[k].date, split=md!==date;
  let bucket=items;
  if(split){
   const day=seed.ledger.days[md]??={headline:'정규장 조건 통과 종목',summary:'통합시장 마감 전 정규장 집계입니다.',source:'',index:{},asof:{},items:{}};
   day.asof[k]=f.markets[k].asof;bucket=day.items;
  }else asof[k]=f.markets[k].asof;
  for(const [c,r] of Object.entries(f.markets[k].items)){
   if(!valid(c)||!r.previous_close||!(r.value>0)||r.bars.at(-1)?.[0]!==md)throw Error('판정 자료 누락');
   const a=f.news[md]?.[c]||[],prior=seed.ledger.days[md]?.items[c],sel=picks.get(c);
   const entry=bucket[c]??={name:r.name,theme:sel?.theme||prior?.theme||themes.get(c)||'미분류',status:prior?.status||a[0]||'확인 대기',reason:prior?.reason||a[1]||'해당일 재료 미확인',source:url(prior?.source||a[2]),after:prior?.after||'',afterSource:url(prior?.afterSource),time:prior?.time||''};
   entry[k]={signal:r.signal,close:r.close,previousClose:r.previous_close,volume:r.volume,value:r.value,ohlc:[r.open,r.high,r.low,r.close],change:+(100*(r.close/r.previous_close-1)).toFixed(2),bars:r.bars,volumeRatio:prior?.[k]?.volumeRatio??null};
   if(k==='KRX')seed.cacheK.krx[c]=r.bars;
  }
 }
 const totals={};for(const x of Object.values(items))if(x.UN)totals[x.theme]=(totals[x.theme]||0)+x.UN.value;
 const top=Object.keys(totals).sort((a,b)=>totals[b]-totals[a]).slice(0,3);
 seed.ledger.days[date]={headline:top.length?top.join(' · ')+' 거래대금 상위':'통합시장 조건 통과 종목 없음',summary:'통합시장 조건을 통과한 종목의 테마별 거래대금 순위입니다. '+(f.selections[date]?'당일 선정 이력 반영.':'당일 선정 이력 대기 중.'),source:'',index:{},coverage:'GitHub 마감 판정 · 통합 및 정규장',...old,asof,items};
 const candidates=[],stocks=[],map={};
 for(const [c,r] of Object.entries(all)){
  const b=r.b;seed.hist23[c]=b;if(!valid(c)||b.length<2||b.at(-1)[0]!==date||r.source?.includes('정규장'))continue;
  const end=b.at(-1),p=b.at(-2),sig=items[c]?.UN;
  if(sig&&sig.close!==end[4])throw Error('종가 불일치');
  map[c]=[r.name,b.slice(-20).map(v=>[v[0],v[4],v[5]])];
  const a=b.slice(-100).reduce((x,y)=>x[2]>y[2]?x:y);
  const z={code:c,name:r.name,market:r.market,b:b.map((v,i)=>[...v.slice(0,7),b[i-1]?.[4]]),v:Math.round((end[6]||0)/1e8),pct:sig?.change??(100*(end[4]/p[4]-1)),anchor:[a[2],a[0],date,true],theme:items[c]?.theme||themes.get(c)||'미분류'};
  if(sig)candidates.push(z);else stocks.push(z)
 }
 candidates.sort((a,b)=>b.pct-a.pct);
 Object.assign(book,{T:f.themes,idx:names,stocks:candidates.concat(stocks),map});
 seed.D=candidates;seed.pre5={};seed.study=study;seed.extra28=[];
 const tracked=new Map(seed.rows.map(x=>[x.code,x]));
 for(const [d,list] of Object.entries(f.selections).sort())for(const x of list){
  const c=x.code;if(!all[c]||!valid(c)||d>date)continue;
  if(!tracked.has(c))tracked.set(c,{code:c,first:d,path:[],specific:'0/0',issue:'동일 사건 미확인',anchor:'',old:'',group:'기타 추적'});
  Object.assign(tracked.get(c),{name:x.name,theme:x.theme||themes.get(c)||'미분류',last:d,reason:x.reason||''});
 }
 seed.rows=[];
 for(const [c,x] of tracked){
  const b=all[c]?.b;if(!b||b.length<2||b.at(-1)[0]!==date)continue;
  seed.bars16[c]=b;x.reason=x.reason||f.news[x.last]?.[c]?.[1]||'선정 이력 참고';
  for(let i=1;i<b.length;i++){
   const [t,o,h,l,close,v]=b[i];if(t<x.first||t<=(x.path.at(-1)?.[0]||''))continue;
   const past=b.slice(0,i),ref=Math.max(...past.slice(-5).map(y=>y[2])),avg=n=>b.slice(i+1-n,i+1).reduce((a,y)=>a+y[4],0)/n;
   const sel=f.selections[t]?.some(y=>y.code===c),last=x.path.at(-1)?.[1],anchor=b.find(y=>y[0]===x.first),ma=i>=19?avg(20):0;
   let state=!v||!ma?'판정 유보':last==='추적 종료'&&!sel?'추적 종료':close<(anchor?.[1]||0)||close<ma&&b[i-1][4]>=ma?'추적 종료':close<ma?'약화':last==='추적 종료'?'재진입':close>ref?(x.path.some(y=>['첫 돌파','재돌파'].includes(y[1]))?'재돌파':'첫 돌파'):h>ref?'돌파 실패':anchor&&t>x.first&&l>=anchor[4]&&close>=ref*.95?'고가놀이':close>b[i-1][4]&&ref/close<=1.05?'재돌파 준비':Math.abs(close/avg(3)-1)<=.02?'이평 눌림':close>b[i-1][4]?'상승 진행':'기간 조정';
   x.path.push([t,state]);
  }
  if(!x.path.length)continue;
  Object.assign(x,{state:x.path.at(-1)[1],day:date,close:b.at(-1)[4],prices:b.slice(-20).map(y=>y[4]),picked:String(x.last===date?'True':'False')});
  if(date>'2026-12-30'){
   const gap=b.length>=3?100*(b.at(-1)[4]*3/b.slice(-3).reduce((sum,y)=>sum+y[4],0)-1):null;
   Object.assign(x,{ma3gap:gap?.toFixed(2)||'',specific:'미산출',corr60:'',positive:'',peers:'',later:'',group:x.state==='추적 종료'?'종료':x.state==='판정 유보'?'원장 밖':Math.abs(gap??99)<=2&&b.at(-1)[5]<b.at(-2)[5]&&['고가놀이','기간 조정','이평 눌림','재돌파 준비'].includes(x.state)&&b.at(-1)[5]<=.6*(b.find(y=>y[0]===x.anchor)?.[5]||0)?'가격 조건 충족':'기타 추적'});
  }
  seed.rows.push(x);
  const list=seed.news24[c]??=[],seen=new Set(list.map(y=>y[1]));
  for(const t of Object.keys(f.news).sort()){
   const a=f.news[t][c];if(!a||t>date||!a[1])continue;
   if(t<='2026-12-30'){const old=list.find(y=>y[0]===t);if(old){old[1]=a[1];old[2]=url(a[2])}else list.push([t,a[1],url(a[2]),0,'']);continue}
   const label=a[1],kind=seen.has(label)||/미확인|부인|투자경고|단순|취소|해지|계약설|무산|실패|관련 없음|추정|예정/.test(a[0]+' '+label)?0:/수주|계약 체결|공급계약|출시|승인 획득|허가 획득|기술이전/.test(label)?2:1;
   seen.add(label);list.push([t,label,url(a[2]),kind,kind===2?'기업 이벤트 자동 분류':'관련 동향 자동 분류'])
  }
 }
 for(const list of Object.values(seed.news24))list.sort((a,b)=>a[0].localeCompare(b[0]));return seed
}
