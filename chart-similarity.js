const integratedSession = new URLSearchParams(globalThis.location?.search||'').get('session') === 'integrated';
const historyRoot = integratedSession ? './integrated/box-history/' : './box-history/';
const rollingHistory = new Map();
let chartIndex;

export function loadChartIndex() {
  chartIndex ??= fetch(historyRoot+'index.json', {cache: 'no-store'})
    .then(response => response.ok ? response.json() : null)
    .catch(() => null);
  return chartIndex;
}

export function resetChartData() {
  chartIndex = undefined;
  rollingHistory.clear();
}

export function chartDateNote(index, code, day) {
  if (!index?.date || day >= index.date) return '';
  return index.exceptions?.[code]?.outside_market_list ? ' · 현재 시장 목록에 없음' :
    ` · ${index.date} 일봉 미수신`;
}

export function loadRollingHistory(code) {
  if (!rollingHistory.has(code)) {
    rollingHistory.set(code, loadChartIndex().then(index => {
      const version = index?.checked_at ? '?v=' + encodeURIComponent(index.checked_at) : '';
      return fetch(historyRoot + encodeURIComponent(code) + '.json' + version, {cache: 'no-cache'});
    })
      .then(response => response.ok ? response.json() : null)
      .catch(() => null));
  }
  return rollingHistory.get(code);
}
export async function loadBars(code) {
  const rolling = await loadRollingHistory(code);
  return rolling?.bars?.length ? rolling.bars : integratedSession ? [] : loadArchivedBars(code);
}

export function mergeBars(primary, supplemental = []) {
  const byDate = new Map(supplemental.map(bar => [bar[0], bar]));
  for (const bar of primary) byDate.set(bar[0], bar);
  const ordered = [...byDate.values()].sort((a, b) => a[0].localeCompare(b[0]));
  const closes = [0];
  for (const bar of ordered) closes.push(closes.at(-1) + bar[4]);
  const first = Math.max(0, ordered.length - 120);
  return ordered.slice(first).map((bar, i) => {
    const end = first + i + 1;
    return [...bar.slice(0, 6), ...[5, 20, 60, 120].map((period, offset) =>
      bar[6 + offset] ?? (end >= period ? (closes[end] - closes[end - period]) / period : null))];
  });
}
const barGroups = new Map();
function loadArchivedBars(code) {
  const key = code.slice(0, 2);
  if (!["10","11","12","13","14","15","16","17","18","19","20","21","22","23","24","25","26","27","28","29","30","31","32","33","34","35","36","37","38","39","40","41","42","43","44","45","46","47","48","49","90","95","00","01","02","03","04","05","06","07","08","09"].includes(key)) return Promise.resolve([]);
  if (!barGroups.has(key)) {
    const request = fetch('./theme-bars-ma/' + key + '.txt?v=20261201').then(async response => {
      if (!response.ok) throw Error('일봉 자료 요청 실패');
      const bytes = Uint8Array.from(atob(await response.text()), char => char.charCodeAt(0));
      const text = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
      return new Response(text).json();
    }).catch(error => {
      barGroups.delete(key);
      throw error;
    });
    barGroups.set(key, request);
  }
  return barGroups.get(key).then(group => group[code] || []);
}
export function compareBars(reference, candidate) {
  const window = reference.slice(-20);
  if (window.length !== 20) return null;
  const byDay = new Map(candidate.map(bar => [bar[0], bar]));
  const aligned = window.map(bar => byDay.get(bar[0]));
  const valid = bar => bar && Number.isFinite(bar[4]) && bar[4] > 0 &&
    Number.isFinite(bar[5]) && bar[5] >= 0;
  if (!window.every(valid) || !aligned.every(valid)) return null;

  function score(a, b) {
    const dot = a.reduce((sum, value, i) => sum + value * b[i], 0);
    const lengthA = Math.hypot(...a);
    const lengthB = Math.hypot(...b);
    if (lengthA < 1e-10 || lengthB < 1e-10) return lengthA < 1e-10 && lengthB < 1e-10 ? 100 : 0;
    return Math.max(0, Math.min(100, 100 * dot / (lengthA * lengthB)));
  }
  const prices = rows => rows.map(bar => bar[4] / rows[0][4] - 1);
  const volumes = rows => {
    const logs = rows.map(bar => Math.log1p(bar[5]));
    const mean = logs.reduce((sum, value) => sum + value, 0) / logs.length;
    return logs.map(value => value - mean);
  };
  const price = score(prices(window), prices(aligned));
  const volume = score(volumes(window), volumes(aligned));
  return {price, volume, total: price * 0.7 + volume * 0.3};
}

