import test from 'node:test';
import assert from 'node:assert/strict';
import {previousLeaders} from '../tracked-leaders.mjs';
test('past selections stay market-local, no duplicate or future leaders',()=>{
  const regular=previousLeaders('', '2026-12-17', new Set(['053800']));
  assert.equal(regular.filter(r=>r.code==='008970').length,1);
  assert.ok(!regular.some(r=>['053800','115440'].includes(r.code)));
  assert.deepEqual(previousLeaders('integrated/', '2026-12-16',new Set()),[]);
  assert.equal(previousLeaders('integrated/', '2026-12-17',new Set()).length,9);
});
