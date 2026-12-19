import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {snapshot,validate} from '../leader_roles.mjs';
const key='2026-12-19-init';
const doc=JSON.parse(readFileSync('role-history/'+key+'.json'));
const codes=doc.groups.flatMap(g=>g.rows.map(x=>x.code));
test('first report contains 23 unique codes and five theme leaders',()=>{
 assert.equal(validate(doc,key),23);
 assert.equal(doc.groups.flatMap(g=>g.rows).filter(x=>x.role==='대장주').length,5);
 assert.equal(doc.days.at(-1),'2026-12-18');
});
test('reject duplicate, omitted, misleading role, stale date and unsafe links',()=>{
 for(const mutate of [
 d=>d.groups.push(d.groups[0]), d=>d.groups.pop(),
 d=>d.groups[0].rows[1].code=codes[0],
 d=>d.groups[0].rows[1].role='대장주',
 d=>d.groups[0].rows[0].role='판단 보류',
 d=>d.days[5]=d.days[4],d=>d.date='2026-12-17',
 d=>d.groups[0].rows[0].url='javascript:void(0)']){
 const d=structuredClone(doc);mutate(d);assert.throws(()=>validate(d,key,codes))}
});
const latest={complete:true,date:doc.days[5]};
const input={date:doc.date,session:'pm',groups:[structuredClone(doc.groups.at(-1))]};
const member=input.groups[0].rows[0];
const raw=Object.fromEntries(doc.days.map(d=>[d,{high:4,low:1,close:2,volume:1500,value:3000}]));
const universe={until:latest.date,rows:[{...member,raw}]};
test('require complete matching integrated session',()=>{
 for(const patch of [{complete:false},{provisional:true},{stale:true},{errors:['bad']},{date:doc.days[4]}])
 assert.throws(()=>snapshot(input,universe,{...latest,...patch}));
});
test('missing bars stay null and no role assigned on missing close',()=>{
 const u=structuredClone(universe);u.rows[0].raw[doc.days[2]]=null;
 assert.equal(snapshot(input,u,latest).groups[0].rows[0].series[2],null);
 u.rows[0].raw[latest.date].warning=true;
 assert.throws(()=>snapshot(input,u,latest));
 const pending=structuredClone(input);pending.groups[0].rows[0].role='판단 보류';
 assert.equal(snapshot(pending,u,latest).groups[0].rows[0].series[5],null);
});
