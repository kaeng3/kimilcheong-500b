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
  return evaluateWithTurnover(row, THRESHOLD, Infinity);
}
export function evaluate150(row) {
  return evaluateWithTurnover(row, 15_000_000_000, THRESHOLD);
}
function evaluateWithTurnover(row, minimum, maximum) {
  const result = {...row};
  try {
    for (const key of ['open','high','low','close','previous_close']) result[key] = integer(row[key], true);
    result.value = integer(row.value);
    const {open:o,high:h,low:l,close:c,previous_close:p,value:v} = result;
    if (!(l <= Math.min(o,c) && Math.max(o,c) <= h)) throw Error('OHLC 가격 범위 오류');
    result.gates = [v >= minimum && v < maximum, h*100 >= l*115, h*100 >= p*115, c*100 >= o*109];
    result.status = result.gates.every(Boolean) ? 'match' : 'rejected';
  } catch {
    result.status = 'unresolved'; result.gates = null;
    result.warning ||= '가격·거래대금 또는 전일 종가 미확인';
  }
  if (result.warning) result.status = 'unresolved';
  return result;
}

export function roundToStockTick(price) {
  const tick = price < 2000 ? 1 : price < 5000 ? 5 : price < 20000 ? 10 :
    price < 50000 ? 50 : price < 200000 ? 100 : price < 500000 ? 500 : 1000;
  return Math.max(1, Math.round(price / tick) * tick);
}

export function boxPrices(anchor) {
  if (!Number.isFinite(anchor) || anchor <= 0) return [];
  return [...new Set(Array.from({length: 31}, (_, i) => roundToStockTick(anchor * (i + 1) / 16)))];
}
