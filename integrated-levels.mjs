import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {roundToStockTick} from './engine.js';
import {minuteEligible} from './minute-quality.mjs';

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

// Use the same exact integer and execution checks as Python, once per batch.
// Index results by input position so one row cannot authorize another.
function restrictedRows(inputs,date){
 const rows=inputs.flatMap(({code,close,daily,obj},index)=>
   obj?.status==='partial'&&obj?.probe===false&&daily?.close===close
     ?[{index,code,date,daily,obj}]:[]);
 if(!rows.length)return {};
 try{
   const script=fileURLToPath(new URL('./restricted_levels.py',import.meta.url));
   return JSON.parse(execFileSync('python3',[script],{
     input:JSON.stringify(rows),encoding:'utf8',maxBuffer:16*1024*1024
   }));
 }catch(e){
   console.warn('Restricted level validation unavailable',e.code??e.name);
   return {};
 }
}

export function priceLevels(inputs,date){
 const exact=restrictedRows(inputs,date);
 return inputs.map(({code,close,daily,obj,box,boxDate,mas},index)=>{
   const usable=minuteEligible(obj,code,date,daily)&&daily.close===close;
   const verified=exact[index];
   const source=usable?obj:verified;
   const zones=source?minuteZones(source,box,mas,close):[];
   const rank=(a,b)=>b.score-a.score||b.value-a.value;
   return {code,status:usable?'reconciled':verified?'restricted_exact':obj?'partial':'daily_only',
     ...(verified?{restriction:verified.reason,volumeGap:0,valueGap:0,minuteStatus:'partial'}:{}),
     coverage:obj?.coverage??null,priceLevelsEligible:Boolean(source),alertEnabled:false,
     close,boxPrices:box,boxDate,mas,nearestBoxSupport:box.filter(x=>x<close).slice(-3).reverse(),nearestBoxResistance:box.filter(x=>x>close).slice(0,3),topTurnover:zones.slice().sort((a,b)=>b.value-a.value).slice(0,5),support:zones.filter(z=>z.side==='support').sort(rank).slice(0,3),near:zones.filter(z=>z.side==='near').sort(rank).slice(0,2),resistance:zones.filter(z=>z.side==='resistance').sort(rank).slice(0,3),ladder:[]};
 });
}
