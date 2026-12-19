import {test} from 'node:test';
import assert from 'node:assert/strict';
import {build,combine,signals} from '../leader_issues.mjs';
import {readFileSync} from 'node:fs';
const initial=JSON.parse(readFileSync('issue-history/2026-12-19.json','utf8'));
test('first UN signal needs all gates and a real preceding session',()=>{
  const f=initial['053800'].first;
  const row={open:f.open,high:f.high,low:f.low,close:f.close,value:f.value};
  const raw={'2026-10-26':{close:80900},'2026-10-27':row};
  assert.equal(signals(raw,f.day).length,1);
  assert.equal(signals(raw,f.previous).length,0);
  assert.equal(signals(raw,f.day,['2026-10-26','2026-10-27']).length,1);
  for(const change of [{value:49999999999},{open:92000},{high:94000},{warning:'partial'},{previous_close:50000}]){
    assert.equal(signals({...raw,[f.day]:{...row,...change}},f.day).length,0);
  }
  assert.equal(signals({'2026-10-23':raw[f.previous],[f.day]:row},f.day,['2026-10-23',f.previous,f.day]).length,0);
});
test('same report once, keep correction, reject unsafe URL',()=>{
 const e=initial['053800'].events[0];
 assert.equal(combine([e,{...e,url:e.url+'&utm_source=test'},{...e,summary:'정정'}]).length,2);
 assert.throws(()=>combine([{...e,url:'javascript:void(0)'}]));
});
test('historical cohort, no backdating, preserve first evidence on rollover',()=>{
 const data=build().rows;
 assert.equal(Object.keys(initial).length,23);
 for(const [code,x] of Object.entries(initial)){
   const r=data.find(v=>v.code===code);
   assert.ok(r);
   if(x.first)assert.ok(r.first.day<=x.first.day);
   assert.ok(x.events.some(e=>e.day<(x.first?.day||r.selected)));
   assert.equal(combine(x.events).length,x.events.length);
 }
});
