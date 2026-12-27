import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {priceLevels} from '../integrated-levels.mjs';
import {minuteEligible} from '../minute-quality.mjs';

const read=p=>JSON.parse(readFileSync(p,'utf8'));
const date='2026-12-24';
const codes=(`027360 090460 263860 126640 0015G0 067920 212560 0091L0 053800
136540 059090 001450 042510 0147B0 033240 122640 032190 115440
456160 012210 493410 0015S0 056360 046120 005380 307950 468530
340450 394800 445680 475960 059210 376900 458870 261780 494120
038290 058970 211270 271160 474170 054920 0126Z0 098070 241520`).split(/\s+/);
const restricted=new Set(['263860','136540','0147B0','032190','0015S0']);
function load(code){
  const daily=read('integrated/box-history/'+code+'.json').raw[date];
  const obj=read('integrated/intraday/'+code+'/'+date+'.json');
  return {code,daily,obj,close:daily.close,box:[],mas:[],boxDate:null};
}

test('45 real sessions produce zones, preserving 40 standard decisions and isolating 5',()=>{
  assert.equal(new Set(codes).size,45);
  const inputs=codes.map(load);
  const original=structuredClone(inputs);
  const output=priceLevels(inputs,date);
  assert.deepEqual(inputs,original);
  assert.equal(output.length,45);
  for(const [i,r] of output.entries()){
    const {code,obj,daily}=inputs[i];
    const exact=restricted.has(code);
    assert.equal(minuteEligible(obj,code,date,daily),!exact,code);
    assert.equal(r.status,exact?'restricted_exact':'reconciled',code);
    assert.equal(r.priceLevelsEligible,true,code);
    assert.equal(r.alertEnabled,false);
    assert.ok(r.topTurnover.length>0&&r.support.length+r.near.length+r.resistance.length>0,code);
    if(exact){
      assert.equal(r.minuteStatus,'partial');
      for(const z of [...r.support,...r.near,...r.resistance,...r.topTurnover]){
        assert.equal(z.estimated,false);
        assert.ok(z.times.every(t=>t>='090000'&&t<='153000'));
      }
    }
  }
});

test('a valid row never authorizes another row with the same code',()=>{
  const good=load('263860');
  const bad=structuredClone(good);
  bad.obj.bars[0].value++;
  bad.obj.priceLevelsEligible=true;
  const other=load('136540');
  other.daily.volume--;
  const stale=load('032190');
  stale.obj.date='2026-12-23';
  const [ok,...blocked]=priceLevels([good,bad,other,stale],date);
  assert.equal(ok.priceLevelsEligible,true);
  for(const r of blocked){
    assert.equal(r.priceLevelsEligible,false);
    assert.deepEqual(r.topTurnover,[]);
    assert.deepEqual(r.support,[]);
    assert.deepEqual(r.near,[]);
    assert.deepEqual(r.resistance,[]);
  }
});
