import {readFileSync, existsSync, mkdirSync, writeFileSync, renameSync} from 'node:fs';
import {evaluate, evaluate150} from './engine.js';

const read = path => JSON.parse(readFileSync(path, 'utf8'));
const a = read('integrated/latest.json'), b = read('integrated/150b.json');
const {date, as_of} = a;
const coverage = read('integrated/coverage.json');
const {valid, universe} = coverage;
const file = 'integrated/leader-selection.json';
const prior = existsSync(file) ? read(file) : null;
if (!/^\d{4}-\d\d-\d\d$/.test(date) || coverage.date !== date ||
    !Number.isInteger(valid) || !Number.isInteger(universe) || universe <= 0 ||
    valid > universe || valid * 100 < universe * 98 || !as_of ||
    [a,b].some(x => x.date !== date || x.as_of !== as_of || x.provisional !== false ||
        x.universe !== universe || x.stale !== universe-valid || x.complete !== (valid===universe))) {
  throw Error('Inconsistent or insufficient UN daily snapshots');
}
if (prior?.date > date) throw Error('Cannot replace newer UN selection');
if (prior?.date === date && prior.selectionMode !== 'rules') process.exit(0);

const rows = [...a.rows.map(evaluate), ...b.rows.map(evaluate150)]
  .filter(r => r.status === 'match').sort((x,y) => y.value-x.value);
const codes = new Set(rows.map(r=>r.code));
if (codes.size !== rows.length) throw Error('Duplicate UN match');
const catalog = read('themes.json').themes
  .filter(t => !/추가 연관 검토|신규주/.test(t.name))
  .map(t => ({name:t.name, members:t.members.length, hits:new Set(t.members.map(([c])=>c).filter(c=>codes.has(c)))}))
  .filter(t=>t.hits.size)
  .sort((x,y)=>Number(y.hits.size>=2)-Number(x.hits.size>=2) || x.members-y.members);

// Reuse only theme labels, never KRX prices or candidate membership.
const regular = existsSync('leaders.json') ? read('leaders.json') : null;
const labels = new Map(regular?.date===date ? regular.leaders.map(l=>[l.code,l.theme]) : []);
const leaders = rows.map(r => {
  const bars = r.bars, last = bars.at(-1);
  if (r.date !== date || last?.[0] !== date || last[4] !== r.close || !/^[0-9A-Z]{6}$/.test(r.code))
    throw Error('Invalid UN match '+r.code);
  const theme = labels.get(r.code) || catalog.find(t=>t.hits.has(r.code) &&
    [...t.hits].some(c=>labels.get(c)===t.name))?.name || catalog.find(t=>t.hits.has(r.code))?.name || '개별·미분류';
  const band = r.value >= 5e10 ? '500B' : '150B';
  return {code:r.code, name:r.name, theme, classification:band+' · 통합 자동 선정', state:'관찰',
    close:r.close, changePct:+((r.close/r.previous_close-1)*100).toFixed(2), turnoverEok:Math.round(r.value/1e8),
    levels:{dayHigh:r.high, previous20High:bars.length>=21?Math.max(...bars.slice(-21,-1).map(b=>b[2])):null, ma20:last[7]??null},
    reason:'통합 일봉 '+band+' 조건 충족. 테마는 사전 기준이며 개별 상승 원인과 장중 선행성은 미검증.',
    selectedDate:date, intradayVerified:false, alertEnabled:false};
});
const themes = [...new Set(leaders.map(l=>l.theme))].map(name=>{
  const group = leaders.filter(l=>l.theme===name);
  return {name, leaders:group.map(l=>l.code), state:group.length+'종목 · 거래대금 '+group.reduce((n,l)=>n+l.turnoverEok,0)+'억'};
});
const high = rows.filter(r=>r.value>=5e10).length;
const snapshot = {date,leaders,themes,selectionMode:'rules',as_of,complete:a.complete,valid,universe};
const selection = {schema:1,...snapshot, source:'한국투자증권 UN 일봉',
  method:`통합 일봉 자동 선정 · 500B ${high}종목, 150B ${rows.length-high}종목 · ${valid}/${universe}종목 수집. 뉴스·분봉 검토 전 후보이며 수동 선정 시 대체됩니다.`,
  history:[{date,codes:[...codes]}], news:[], newsDate:null};
mkdirSync('integrated/leader-history',{recursive:true});
function save(path, data){
  writeFileSync(path+'.tmp',data);
  renameSync(path+'.tmp',path);
}
save('integrated/leader-history/'+date+'.json',JSON.stringify(snapshot));
save(file, JSON.stringify(selection,null,2)+'\n');
