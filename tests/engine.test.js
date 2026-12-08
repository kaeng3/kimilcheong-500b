import {test} from 'node:test';
import assert from 'node:assert/strict';
import {evaluate} from '../engine.js';
import {chartDateNote, mergeBars} from '../chart-similarity.js';
const valid={code:'005930',name:'경계 검증',date:'2026-12-01',open:100,high:115,low:100,close:109,previous_close:100,value:50_000_000_000};
test('four thresholds are inclusive and checked together',()=>assert.equal(evaluate(valid).status,'match'));
test('one won below amount threshold fails',()=>assert.equal(evaluate({...valid,value:49_999_999_999}).status,'rejected'));
test('previous close, not previous high or today close',()=>assert.equal(evaluate({...valid,previous_close:101}).status,'rejected'));
test('high-low must be at least 15 percent',()=>assert.equal(evaluate({...valid,low:101,open:101,close:111}).status,'rejected'));
test('close-open must be at least 9 percent',()=>assert.equal(evaluate({...valid,close:108}).status,'rejected'));
test('missing or zero previous close is unresolved',()=>{for(const p of [null,undefined,0])assert.equal(evaluate({...valid,previous_close:p}).status,'unresolved');});
test('invalid OHLC, negative amount, unsafe integer rejected as unresolved',()=>{for(const change of [{low:116},{open:0},{value:-1},{value:1e20}])assert.equal(evaluate({...valid,...change}).status,'unresolved');});
test('source warning prevents definitive match',()=>assert.equal(evaluate({...valid,warning:'종가 불일치'}).status,'unresolved'));

test('shared chart history keeps the published OHLC and 120-bar window', () => {
  const bars = Array.from({length: 121}, (_, i) => {
    const day = new Date(Date.UTC(2026, 7, i + 1)).toISOString().slice(0, 10);
    return [day, 100, 120, 95, 110, 20];
  });
  const revised = [...bars.at(-1), 112, 111, 109, 108];
  const shared = mergeBars([revised], bars);
  assert.equal(shared.length, 120);
  assert.equal(shared[0][0], bars[1][0]);
  assert.deepEqual(shared.at(-1), revised);
  assert.equal(shared.at(-2)[9], 110);
});

test('a previous trading day is marked separately from a current bar', () => {
  const index = {date: '2026-12-08', exceptions: {'473000': {outside_market_list: true}}};
  assert.equal(chartDateNote(index, '005930', '2026-12-08'), '');
  assert.match(chartDateNote(index, '005930', '2026-12-07'), /미수신/);
  assert.match(chartDateNote(index, '473000', '2026-12-07'), /시장 목록에 없음/);
});
