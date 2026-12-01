export const THRESHOLD = 50_000_000_000;
export function integer(value, positive = false) {
  if (value === null || value === undefined || typeof value === 'boolean') throw Error('숫자 누락');
  const text = String(value).replaceAll(',', '').trim();
  if (!/^\d+$/.test(text)) throw Error('0 이상의 정수 필요');
  const number = Number(text);
  if (!Number.isSafeInteger(number) || (positive && number <= 0)) throw Error('숫자 범위 오류');
  return number;
}
export function evaluate(row) {
  const result = {...row};
  try {
    for (const key of ['open','high','low','close','previous_close']) result[key] = integer(row[key], true);
    result.value = integer(row.value);
    const {open:o,high:h,low:l,close:c,previous_close:p,value:v} = result;
    if (!(l <= Math.min(o,c) && Math.max(o,c) <= h)) throw Error('OHLC 가격 범위 오류');
    result.gates = [v >= THRESHOLD, h*100 >= l*115, h*100 >= p*115, c*100 >= o*109];
    result.status = result.gates.every(Boolean) ? 'match' : 'rejected';
  } catch {
    result.status = 'unresolved'; result.gates = null;
    result.warning ||= '가격·거래대금 또는 전일 종가 미확인';
  }
  if (result.warning) result.status = 'unresolved';
  return result;
}
export function parseCSV(text) {
  const rows = []; let row = [], cell = '', quoted = false;
  text = text.replace(/^\uFEFF/, '');
  for (let i=0; i<text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i+1] === '"') { cell += '"'; i++; }
      else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"' && cell === '') quoted = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i+1] === '\n') i++;
      row.push(cell); if (row.some(s=>s.trim())) rows.push(row); row=[];cell='';
    } else cell += c;
  }
  if (quoted) throw Error('CSV의 따옴표가 닫히지 않았습니다.');
  row.push(cell); if (row.some(s=>s.trim())) rows.push(row);
  if (rows.length < 2) throw Error('헤더와 한 개 이상의 종목 행이 필요합니다.');
  if (rows.length > 10001) throw Error('한 번에 10,000종목까지 지원합니다.');
  const aliases = {종목코드:'code',종목명:'name',날짜:'date',기준일:'date',시가:'open',고가:'high',저가:'low',종가:'close',거래대금:'value',전일종가:'previous_close',시장:'market'};
  const headers = rows.shift().map(s=>aliases[s.trim()] || s.trim().toLowerCase());
  const required = ['code','name','date','open','high','low','close','value','previous_close'];
  if (required.some(k=>!headers.includes(k))) throw Error('필수 열이 빠졌습니다. 양식의 열 이름을 확인해 주세요.');
  if (new Set(headers).size !== headers.length) throw Error('중복된 열 이름이 있습니다.');
  const codes = new Set(), dates = new Set();
  const parsed = rows.map((values, index)=>{
    if (values.length !== headers.length) throw Error(`${index+2}행의 열 개수가 맞지 않습니다.`);
    const item = Object.fromEntries(headers.map((k,i)=>[k,values[i].trim()]));
    item.code = item.code.padStart(6,'0').toUpperCase();
    if (!/^[0-9A-Z]{6}$/.test(item.code)) throw Error(`${index+2}행의 종목코드가 올바르지 않습니다.`);
    if (!item.name) throw Error(`${index+2}행에 종목명이 없습니다.`);
    if (codes.has(item.code)) throw Error(`중복 종목코드: ${item.code}`);
    codes.add(item.code);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(item.date) || !Number.isFinite(Date.parse(item.date)) || new Date(item.date).toISOString().slice(0,10)!==item.date) throw Error(`${index+2}행의 날짜는 YYYY-MM-DD 형식이어야 합니다.`);
    dates.add(item.date);
    item.market = /^(KOSPI|코스피)$/i.test(item.market) ? 'KOSPI' : /^(KOSDAQ|코스닥)$/i.test(item.market) ? 'KOSDAQ' : '기타';
    item.bars = [];
    return evaluate(item);
  });
  if (dates.size !== 1) throw Error('한 파일에는 같은 기준일의 종목만 넣어 주세요.');
  return parsed;
}
