import {execFileSync} from 'node:child_process';
import {previousLeaders} from './tracked-leaders.mjs';
import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {boxPrices,roundToStockTick} from './engine.js';
const read=p=>JSON.parse(readFileSync(p,'utf8'));
const leaders=read('leaders.json');
const saved=read('box-anchors.json');
const market=read('latest.json');
const analysisDate=market.date>=leaders.date?market.date:leaders.date;
const marketRows=new Map(market.rows.filter(r=>r.date===analysisDate&&!r.warning&&Number.isFinite(r.close)&&r.close>0).map(r=>[r.code,r]));
const tick=p=>p<2000?1:p<5000?5:p<20000?10:p<50000?50:p<200000?100:p<500000?500:1000;
const verified=JSON.parse(execFileSync('python',['leader_targets.py',analysisDate],{encoding:'utf8'}));
const results=[];
const follow=previousLeaders('',analysisDate,new Set(leaders.leaders.map(x=>x.code)));
for(const selected of [...leaders.leaders,...follow]){
  const r={...selected};
  const p='intraday/'+r.code+'/'+analysisDate+'.json';
  if(!existsSync(p)){results.push({code:r.code,status:'missing'});continue;}
  const eligible=Object.hasOwn(verified,r.code);
  const d=eligible?read(p):{bars:[],status:'partial'}, dailyPath='box-history/'+r.code+'.json';
  const daily=existsSync(dailyPath)?read(dailyPath):null;
  const bars=(daily?.bars||[]).filter(b=>b[0]<=analysisDate&&Number.isFinite(b[4])&&b[4]>0);
  const last=bars.at(-1), sameDay=last?.[0]===analysisDate;
  r.close=verified[r.code]??marketRows.get(r.code)?.close??(sameDay?last[4]:null)??d.close??(analysisDate===leaders.date?selected.close:null);
  if(!Number.isFinite(r.close)||r.close<=0){results.push({code:r.code,status:'missing',reason:'당일 종가 미확보'});continue;}
  const anchor=daily?daily.anchor:saved[r.code];
  const anchorValid=anchor&&anchor[2]<=analysisDate&&Number.isFinite(anchor[0]);
  const box=anchorValid?boxPrices(anchor[0]):[];
  const todayMas=sameDay?[5,10,20,60,120].flatMap(n=>bars.length>=n?[{period:n,price:roundToStockTick(bars.slice(-n).reduce((a,b)=>a+b[4],0)/n)}]:[]):[];
  // Next trading session scenario: assume next close equals selection-day daily close.
  const mas=sameDay&&last[4]===r.close?[5,10,20,60,120].flatMap(n=>bars.length>=n?[{period:n,price:roundToStockTick((bars.slice(-(n-1)).reduce((a,b)=>a+b[4],0)+r.close)/n)}]:[]):[];
  const valid=d.bars.filter(b=>b.volume>0&&b.value>0&&b.value/b.volume>=b.low&&b.value/b.volume<=b.high);
  // Average traded price is a representative point, never an actual price-volume histogram.
  const ranked=valid.slice().sort((a,b)=>b.value-a.value);
  const high=ranked.slice(0,Math.max(5,Math.ceil(ranked.length*.25)));
  const clusters=[];
  for(const b of high){
    const avg=b.value/b.volume, point=roundToStockTick(avg);
    const near=clusters.find(c=>Math.abs(point-c.seed)<=Math.max(tick(point),c.seed*.003));
    if(near){near.bars.push(b);continue;}
    clusters.push({seed:point,bars:[b]});
  }
  const zones=clusters.map(c=>{
    const value=c.bars.reduce((s,b)=>s+b.value,0), volume=c.bars.reduce((s,b)=>s+b.volume,0);
    const center=roundToStockTick(value/volume);
    const half=Math.max(tick(center),center*.0025);
    const low=roundToStockTick(center-half),high=roundToStockTick(center+half);
    const nearbyBox=box.filter(x=>x>=low&&x<=high);
    const nearbyMA=mas.filter(x=>x.price>=low&&x.price<=high);
    return {center,low,high,value,estimated:c.bars.some(b=>b.estimatedMinutes>0),count:c.bars.length,times:c.bars.map(b=>b.time),box:nearbyBox,ma:nearbyMA,side:high<r.close?'support':low>r.close?'resistance':'near',score:1+Number(nearbyBox.length>0)+Number(nearbyMA.length>0)};
  });
  const rank=(a,b)=>b.score-a.score||b.value-a.value;
  // Keep largest turnover zones independently of confluence ranking.
  const topTurnover=zones.slice().sort((a,b)=>b.value-a.value).slice(0,5);
  const boxOverlaps=zones.filter(z=>z.box.length).sort((a,b)=>b.score-a.score||b.value-a.value);
  const ladderMap=new Map();
  function addLevel(price,label){if(!Number.isFinite(price)||price<=0)return;const v=ladderMap.get(price)||{price,labels:[]};v.labels.push(label);ladderMap.set(price,v);}
  box.forEach(x=>addLevel(x,'박스'));mas.forEach(x=>addLevel(x.price,'예상 '+x.period+'일선'));
  const base=[...ladderMap.values()];
  const ladder=[...base.filter(x=>x.price<r.close).sort((a,b)=>b.price-a.price).slice(0,3),...base.filter(x=>x.price>=r.close).sort((a,b)=>a.price-b.price).slice(0,3)];
  for(const z of [...new Set([...topTurnover,...boxOverlaps])])ladder.push({price:z.center,low:z.low,high:z.high,value:z.value,estimated:z.estimated,count:z.count,boxOverlap:z.box,maOverlap:z.ma,labels:['금일 거래집중',...(z.box.length?['박스 '+z.box.join(', ')]:[]),...z.ma.map(m=>'예상 '+m.period+'일선 '+m.price)]});
  ladder.sort((a,b)=>b.price-a.price);
  results.push({code:r.code,status:eligible?'reconciled':'partial',priceLevelsEligible:eligible,alertEnabled:false,coverage:d.coverage,close:r.close,boxPrices:box,topTurnover,boxOverlaps,ladder,todayMas,maBasis:'다음 거래일 종가=분석일 종가 가정',maAssumedClose:r.close,maCloseMismatch:!!(sameDay&&last[4]!==r.close),boxDate:anchorValid?anchor[2]:null,boxAnchor:anchorValid?anchor[0]:null,dailyDate:last?.[0]||null,boxFresh:!!(anchorValid&&anchor[2]===analysisDate),mas,nearestBoxSupport:box.filter(x=>x<r.close).slice(-3).reverse(),nearestBoxResistance:box.filter(x=>x>r.close).slice(0,3),support:zones.filter(x=>x.side==='support').sort(rank).slice(0,3),resistance:zones.filter(x=>x.side==='resistance').sort(rank).slice(0,3),near:zones.filter(x=>x.side==='near').sort(rank).slice(0,2)});
}
writeFileSync(process.argv[2]||'leader-levels.json',JSON.stringify({date:analysisDate,selectionDate:leaders.date,method:'상위 25% 거래대금 5분봉의 거래대금/거래량 대표가를 0.3% 이내 묶고 중심 ±0.25% 호가 보정. 실제 가격별 거래량 분포 아님. 이평선은 다음 거래일 종가가 선정일 종가와 같다는 가정으로 계산.',results},null,2)+'\n');
console.log('Leader levels:',results.length);
