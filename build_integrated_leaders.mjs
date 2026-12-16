import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {evaluate,evaluate150,boxPrices,roundToStockTick} from './engine.js';
const read=p=>JSON.parse(readFileSync(p,'utf8'));
const write=(p,x)=>writeFileSync(p,JSON.stringify(x));
const root='integrated/',out='_site/integrated/';
if(existsSync(root+'latest.json')&&existsSync(root+'150b.json')){
 const a=read(root+'latest.json'),b=read(root+'150b.json'),date=a.date;
 if(b.date!==date)throw Error('Integrated date mismatch');
 const catalog=read('themes.json').themes,manual=read('leaders.json');
 const all=[...a.rows.map(evaluate),...b.rows.map(evaluate150)].filter(r=>r.date===date&&r.status==='match').sort((a,b)=>b.value-a.value);
 const matches=new Map(all.map(r=>[r.code,r]));
 const groups=catalog.map(t=>{const rows=t.members.map(([c])=>matches.get(c)).filter(Boolean);return {name:t.name,rows,value:rows.reduce((s,r)=>s+r.value,0)};}).filter(t=>t.rows.length).sort((a,b)=>b.rows.length-a.rows.length||b.value-a.value);
 const themes=groups.filter(t=>t.rows.length>=2).slice(0,12).map(t=>({name:t.name,state:t.rows.length+'종목 동시 탐지 · '+Math.round(t.value/1e8).toLocaleString('ko-KR')+'억 (테마 중복 가능)',leaders:t.rows.slice().sort((a,b)=>b.value-a.value).slice(0,2).map(r=>r.code)}));
 const results=[],leaders=[];
 for(const r of all){
 const path=root+'box-history/'+r.code+'.json';if(!existsSync(path))continue;
 const h=read(path),bars=h.bars.filter(x=>x[0]<=date);if(bars.at(-1)?.[0]!==date||bars.at(-1)[4]!==r.close)continue;
 const known=manual.date===date?manual.leaders.find(x=>x.code===r.code):null;
 const group=groups.find(t=>t.rows.length>=2&&t.rows.some(x=>x.code===r.code));
 const theme=known?.theme||group?.name||groups.find(t=>t.rows.some(x=>x.code===r.code))?.name||'개별·미분류';
 const prior=bars.slice(-21,-1),mas=[5,10,20,60,120].flatMap(n=>bars.length>=n-1?[{period:n,price:roundToStockTick((bars.slice(-(n-1)).reduce((s,x)=>s+x[4],0)+r.close)/n)}]:[]);
 const box=boxPrices(h.anchor?.[0]);const prev=r.previous_close;
 leaders.push({code:r.code,name:r.name,theme,classification:r.value>=5e10?'500B 탐지 후보':'150B 탐지 후보',state:'검증',close:r.close,changePct:prev>0?(r.close/prev-1)*100:null,turnoverEok:Math.round(r.value/1e8),selectedDate:null,levels:{dayHigh:r.high,previous20High:prior.length===20?Math.max(...prior.map(x=>x[2])):null,ma20:bars.at(-1)[7]},reason:'통합시장 네 조건 충족 · '+(known?'정규장 선정 이력 참고: '+known.reason:'테마 연관성만 표시; 직접 상승 재료 및 장중 선행성 미검증'),intradayVerified:false,alertEnabled:false});
 results.push({code:r.code,status:'daily_only',close:r.close,boxPrices:box,boxDate:h.anchor?.[2]||null,mas,nearestBoxSupport:box.filter(x=>x<r.close).slice(-3).reverse(),nearestBoxResistance:box.filter(x=>x>r.close).slice(0,3),topTurnover:[],support:[],near:[],resistance:[],ladder:[]});
 }
 write(out+'leaders.json',{date,leaders,themes,history:[],method:'통합 일봉 조건 충족 자동 관찰 후보이며 최종 주도주 선정 아님. 테마 중복 합산 가능. 분봉·뉴스·선행성 별도 검증 필요.',newsDate:manual.newsDate===date?date:null,news:manual.newsDate===date?manual.news:[],complete:a.complete&&b.complete});
 write(out+'leader-levels.json',{date,selectionDate:date,results});
}
