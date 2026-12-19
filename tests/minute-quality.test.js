import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {minuteEligible} from '../minute-quality.mjs';
const cases=JSON.parse(readFileSync(new URL('./fixtures/un-2026-12-18.json',import.meta.url)));
const good=cases.find(x=>x.archive.code==='032190');
const check=({archive:d,daily})=>minuteEligible(d,d.code,d.date,daily);
test('all 12 actual saved archives: exact 4 pass',()=>{
  assert.deepEqual(cases.filter(check).map(x=>x.archive.code).sort(),['032190','397030','456160','458870']);
});
test('forged good coverage cannot authorize a one-minute archive',()=>{
  const x=structuredClone(cases.find(x=>x.archive.code==='115440'));
  x.archive.status='reconciled';Object.assign(x.archive.coverage,{volumeRatio:1,valueRatio:1});
  assert.equal(check(x),false);
});
test('independent daily total mismatch fails',()=>{
  const x=structuredClone(good);x.daily.value*=2;assert.equal(check(x),false);
});
test('duplicate bucket, malformed payload, probe and stale date fail',()=>{
  const x=structuredClone(good);x.archive.bars[1].time=x.archive.bars[0].time;assert.equal(check(x),false);
  for(const [k,v] of [['bars',[null]],['coverage',null],['probe',true],['source','KIS KRX'],['status','partial']]){
    const y=structuredClone(good);y.archive[k]=v;assert.equal(check(y),false,k);
  }
  assert.equal(minuteEligible(good.archive,good.archive.code,'2026-12-17',good.daily),false);
});

import {mkdtempSync,mkdirSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
test('actual integrated builder preserves box levels and blocks partial minute zones and alerts',()=>{
  const temp=mkdtempSync(join(tmpdir(),'un-minute-test-'));
  const write=(path,obj)=>{const p=join(temp,path);mkdirSync(join(p,'..'),{recursive:true});writeFileSync(p,JSON.stringify(obj));};
  try{
    const rows=cases.map(({archive:a,daily:d})=>{
      write('integrated/intraday/'+a.code+'/'+a.date+'.json',a);
      write('integrated/box-history/'+a.code+'.json',{raw:{[a.date]:d},bars:[[a.date,d.open,d.high,d.low,d.close,d.volume]],anchor:[d.close,null,a.date]});
      return {code:a.code,name:a.code,date:a.date,previous_close:d.low,...d};
    });
    const date=good.archive.date;
    write('integrated/latest.json',{date,complete:true,rows:rows.filter(r=>r.value>=5e10)});
    write('integrated/150b.json',{date,complete:true,rows:rows.filter(r=>r.value<5e10)});
    write('themes.json',{themes:[]});mkdirSync(join(temp,'_site/integrated'),{recursive:true});
    execFileSync(process.execPath,[fileURLToPath(new URL('../build_integrated_leaders.mjs',import.meta.url))],{cwd:temp});
    const results=JSON.parse(readFileSync(join(temp,'_site/integrated/leader-levels.json'))).results;
    assert.ok(results.some(r=>r.status==='partial'));assert.ok(results.some(r=>r.status==='reconciled'));
    for(const r of results){
      assert.equal(r.alertEnabled,false);assert.ok(r.boxPrices.length);
      assert.equal(Boolean(r.topTurnover.length),r.priceLevelsEligible);
      if(!r.priceLevelsEligible)for(const k of ['support','near','resistance','ladder'])assert.deepEqual(r[k],[]);
    }
    const leaders=JSON.parse(readFileSync(join(temp,'_site/integrated/leaders.json'))).leaders;
    assert.ok(leaders.every(r=>r.alertEnabled===false&&r.intradayVerified===false));
  }finally{rmSync(temp,{recursive:true,force:true});}
});
