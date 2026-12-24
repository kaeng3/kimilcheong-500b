import {previousLeaders} from './tracked-leaders.mjs';
import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {evaluate,evaluate150,boxPrices,roundToStockTick} from './engine.js';
import {minuteEligible} from './minute-quality.mjs';
const read=p=>JSON.parse(readFileSync(p,'utf8'));
const readMinute=p=>{try{return read(p);}catch{return null;}};
const write=(p,x)=>writeFileSync(p,JSON.stringify(x));
const root='integrated/',out='_site/integrated/';
function minuteZones(d,box,mas,close){
 const valid=d.bars.filter(b=>b.volume>0&&b.value>0&&b.low<=b.value/b.volume&&b.value/b.volume<=b.high).sort((a,b)=>b.value-a.value);
 const groups=[];
 for(const b of valid.slice(0,Math.max(5,Math.ceil(valid.length*.25)))){
 const p=b.value/b.volume;let g=groups.find(g=>Math.abs(p/g.seed-1)<=.003);
 if(!g){g={seed:p,bars:[]};groups.push(g);}g.bars.push(b);
 }
 return groups.map(g=>{
 const value=g.bars.reduce((s,b)=>s+b.value,0),volume=g.bars.reduce((s,b)=>s+b.volume,0),center=roundToStockTick(value/volume);
 const low=roundToStockTick(center*.9975),high=roundToStockTick(center*1.0025),bx=box.filter(p=>p>=low&&p<=high),ma=mas.filter(m=>m.price>=low&&m.price<=high);
 return {center,low,high,value,box:bx,ma,score:1+Number(!!bx.length)+Number(!!ma.length),estimated:g.bars.some(b=>b.estimatedMinutes>0),side:high<close?'support':low>close?'resistance':'near',times:g.bars.map(b=>b.time)};
 });
}

if(existsSync(root+'latest.json')&&existsSync(root+'150b.json')){
 const a=read(root+'latest.json'),b=read(root+'150b.json'),date=a.date;
 if(b.date!==date)throw Error('Integrated date mismatch');
 const catalog=read('themes.json').themes,manual=existsSync(root+'leader-selection.json')?read(root+'leader-selection.json'):null;
 const curated=manual?.date===date&&a.complete&&b.complete&&!a.provisional&&!b.provisional;
 const all=[...a.rows.map(evaluate),...b.rows.map(evaluate150)].filter(r=>r.date===date&&r.status==='match').sort((a,b)=>b.value-a.value);
 const matches=new Map(all.map(r=>[r.code,r]));
 const groups=catalog.map(t=>{const rows=t.members.map(([c])=>matches.get(c)).filter(Boolean);return {name:t.name,rows,value:rows.reduce((s,r)=>s+r.value,0)};}).filter(t=>t.rows.length).sort((a,b)=>b.rows.length-a.rows.length||b.value-a.value);
 const themes=groups.filter(t=>t.rows.length>=2).slice(0,12).map(t=>({name:t.name,state:t.rows.length+'종목 동시 탐지 · '+Math.round(t.value/1e8).toLocaleString('ko-KR')+'억 (테마 중복 가능)',leaders:t.rows.slice().sort((a,b)=>b.value-a.value).slice(0,2).map(r=>r.code)}));
 const results=[],leaders=[];
 const current=new Set(curated?manual.leaders.map(x=>x.code):matches.keys());
 const follow=previousLeaders(root,date,current).map(x=>{
   const path=root+'box-history/'+x.code+'.json';
   const daily=existsSync(path)?read(path).raw?.[date]:null;
   return daily?{...daily,code:x.code,followUp:true}:null;
 }).filter(Boolean);
 for(const r of [...all,...follow]){
 const path=root+'box-history/'+r.code+'.json';if(!existsSync(path))continue;
 const h=read(path),bars=h.bars.filter(x=>x[0]<=date);if(bars.at(-1)?.[0]!==date||bars.at(-1)[4]!==r.close)continue;
 const known=curated?manual.leaders.find(x=>x.code===r.code):null;
 if(!r.followUp&&curated&&!known)continue;
 const group=groups.find(t=>t.rows.length>=2&&t.rows.some(x=>x.code===r.code));
 const theme=known?.theme||group?.name||groups.find(t=>t.rows.some(x=>x.code===r.code))?.name||'개별·미분류';
 const prior=bars.slice(-21,-1),mas=[5,10,20,60,120].flatMap(n=>bars.length>=n-1?[{period:n,price:roundToStockTick((bars.slice(-(n-1)).reduce((s,x)=>s+x[4],0)+r.close)/n)}]:[]);
 const box=boxPrices(h.anchor?.[0]);const prev=r.previous_close;
 if(!r.followUp)leaders.push({code:r.code,name:r.name,theme,classification:known?.classification||(r.value>=5e10?'500B 탐지 후보':'150B 탐지 후보'),state:known?.state||'검증',close:r.close,changePct:prev>0?(r.close/prev-1)*100:null,turnoverEok:Math.round(r.value/1e8),selectedDate:known?.selectedDate||null,levels:{dayHigh:r.high,previous20High:prior.length===20?Math.max(...prior.map(x=>x[2])):null,ma20:bars.at(-1)[7]},reason:known?.reason||'통합시장 네 조건 충족 · 테마 연관성만 표시; 직접 상승 재료 및 장중 선행성 미검증',intradayVerified:false,alertEnabled:false});
 const minutePath=root+'intraday/'+r.code+'/'+date+'.json';const d=existsSync(minutePath)?readMinute(minutePath):null;
 const usable=minuteEligible(d,r.code,date,h.raw?.[date])&&h.raw[date].close===r.close;
 const zones=usable?minuteZones(d,box,mas,r.close):[];const rank=(a,b)=>b.score-a.score||b.value-a.value;
 results.push({code:r.code,status:usable?'reconciled':d?'partial':'daily_only',coverage:d?.coverage??null,priceLevelsEligible:usable,alertEnabled:false,close:r.close,boxPrices:box,boxDate:h.anchor?.[2]||null,mas,nearestBoxSupport:box.filter(x=>x<r.close).slice(-3).reverse(),nearestBoxResistance:box.filter(x=>x>r.close).slice(0,3),topTurnover:zones.slice().sort((a,b)=>b.value-a.value).slice(0,5),support:zones.filter(z=>z.side==='support').sort(rank).slice(0,3),near:zones.filter(z=>z.side==='near').sort(rank).slice(0,2),resistance:zones.filter(z=>z.side==='resistance').sort(rank).slice(0,3),ladder:[]});
 }
 if(curated&&leaders.length!==manual.leaders.length)throw Error('Integrated selection does not match current market rows/history');
 const selectedCodes=new Set(leaders.map(x=>x.code));
 const selectedThemes=curated?manual.themes.map(t=>({...t,leaders:t.leaders.filter(c=>selectedCodes.has(c))})):themes;
 write(out+'leaders.json',{date,leaders,themes:selectedThemes,history:curated?manual.history:[],recap:curated&&manual.newsDate===date?manual.recap:null,selectionMode:curated?'manual':'automatic',candidateCount:all.length,method:curated?manual.method:'통합 일봉 조건 충족 자동 관찰 후보 · 아직 당일 수동 선정 미완료. 선정 이력에는 포함하지 않음.',newsDate:curated&&manual.newsDate===date?date:null,news:curated&&manual.newsDate===date?manual.news:[],complete:a.complete&&b.complete});
 write(out+'leader-levels.json',{date,selectionDate:date,results});
}

// Combine dated research independently of today's chart filters.
if(existsSync('issue-history')&&existsSync(root+'latest.json')){
  const {build}=await import('./leader_issues.mjs');
  write('_site/leader-issues.json',build());
}

if(existsSync('role-history')){
  const {publishRoles}=await import('./leader_roles.mjs');
  publishRoles();
}
