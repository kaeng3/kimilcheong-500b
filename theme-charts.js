import { evaluate } from './engine.js';

const $ = id => document.getElementById(id);
const endpoint = 'https://api.github.com/repos/kaeng3/kimilcheong-500b/contents/themes.json';
const accept = { Accept: 'application/vnd.github+json' };
let source;
let sha;
let selected;
let draft;
let matches = new Set();
let scanDate = '';
let saving = false;
const themeButton = $('theme');
function applyTheme(light) {
  document.body.classList.toggle('light', light);
  themeButton.textContent = light ? '다크 모드' : '화이트 모드';
}
try { applyTheme(localStorage.getItem('500b-theme') === 'light'); } catch {}
themeButton.addEventListener('click', () => {
  const light = !document.body.classList.contains('light');
  applyTheme(light);
  try { localStorage.setItem('500b-theme', light ? 'light' : 'dark'); } catch {}
});
window.addEventListener('storage', event => {
  if (event.key === '500b-theme') applyTheme(event.newValue === 'light');
});

function element(tag, label) {
  const item = document.createElement(tag);
  item.textContent = label;
  return item;
}

function decode(content) {
  return new TextDecoder().decode(Uint8Array.from(atob(content), c => c.charCodeAt(0)));
}

function encode(content) {
  const bytes = new TextEncoder().encode(content);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 8192) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
  }
  return btoa(binary);
}

async function readSource() {
  const response = await fetch(endpoint, { headers: accept, cache: 'no-store' });
  if (!response.ok) throw Error('GitHub의 최신 테마 데이터를 읽지 못했습니다.');
  const file = await response.json();
  source = JSON.parse(decode(file.content));
  sha = file.sha;
}

function categories() {
  const select = $('category');
  const previous = select.value;
  const groups = [...new Set(source.themes.map(theme => theme.group))].sort((a, b) => a.localeCompare(b, 'ko'));
  select.replaceChildren(new Option('전체 대분류', ''), ...groups.map(group => new Option(group, group)));
  select.value = groups.includes(previous) ? previous : '';
}

function renderList() {
  const query = $('query').value.trim().toLowerCase();
  const group = $('category').value;
  const items = source.themes.filter(theme => {
    if (group && theme.group !== group) return false;
    return !query || [theme.name, theme.group, ...theme.members.flat()]
      .some(text => text.toLowerCase().includes(query));
  });
  const count = theme => theme.members.filter(([code]) => matches.has(code)).length;
  items.sort((a, b) => count(b) - count(a) || a.name.localeCompare(b.name, 'ko'));
  $('themeList').replaceChildren(...items.map(theme => {
    const button = element('button', theme.name + ' · ' + theme.members.length +
      (count(theme) ? ' / 500억봉 ' + count(theme) : ''));
    button.className = 'pick';
    button.setAttribute('aria-current', String(theme.id === selected));
    button.disabled = Boolean(draft);
    button.addEventListener('click', () => {
      selected = theme.id;
      render();
    });
    return button;
  }));
  if (!items.length) $('themeList').append(element('p', '검색 결과가 없습니다.'));
}

const barGroups = new Map();
const currentBars = new Map();
const grid = $('chartGrid');
let chartRequest = 0;
function loadBars(code) {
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
const zoom = $('chartZoom');
const zoomCanvas = $('zoomCanvas');
let zoomBars = [];
let zoomCode;
let zoomName;
const watchKey = '500b-watchlist';
function readWatch() {
  try {
    const entries = JSON.parse(localStorage.getItem(watchKey) || '[]');
    return Array.isArray(entries) ? entries.filter(item => /^[A-Z0-9]{6}$/.test(item?.code) && typeof item.name === 'string') : [];
  } catch { return []; }
}
const watchToggle = $('watchToggle');
function updateWatchButton() {
  const saved = readWatch().some(item => item.code === zoomCode);
  watchToggle.textContent = saved ? '관심종목에서 제거' : '관심종목에 추가';
  watchToggle.setAttribute('aria-pressed', String(saved));
}
function saveWatch(entries) {
  try {
    localStorage.setItem(watchKey, JSON.stringify(entries));
    return true;
  } catch {
    window.alert('브라우저에 관심종목을 저장할 수 없습니다.');
    return false;
  }
}
watchToggle.addEventListener('click', () => {
  const entries = readWatch();
  const next = entries.some(item => item.code === zoomCode)
    ? entries.filter(item => item.code !== zoomCode)
    : [...entries, {code: zoomCode, name: zoomName, theme: selected}];
  if (saveWatch(next)) updateWatchButton();
});
const copyWatch = $('copyWatch');
const exportWatch = $('exportWatch');
const watchStatus = $('watchStatus');
const watchCodes = $('watchCodes');

copyWatch.addEventListener('click', async () => {
  const codes = readWatch().map(item => item.code).join('\n');
  if (!codes) return;
  try {
    await navigator.clipboard.writeText(codes);
    watchCodes.hidden = true;
    watchStatus.textContent = '종목코드를 한 줄에 하나씩 복사했습니다.';
  } catch {
    watchCodes.value = codes;
    watchCodes.hidden = false;
    watchCodes.select();
    watchStatus.textContent = '선택된 종목코드를 복사해 주세요.';
  }
});

exportWatch.addEventListener('click', () => {
  const entries = readWatch();
  if (!entries.length) return;
  const csvCell = value => {
    const safe = /^[\s]*[=+@-]/.test(value) ? "'" + value : value;
    return '"' + safe.replaceAll('"', '""') + '"';
  };
  const lines = entries.map(item => [item.code, item.name].map(csvCell).join(','));
  const csv = '\uFEFF' + ['종목코드,종목명', ...lines].join('\r\n') + '\r\n';
  const url = URL.createObjectURL(new Blob([csv], {type: 'text/csv;charset=utf-8'}));
  const link = document.createElement('a');
  link.href = url;
  link.download = '500B-관심종목.csv';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  watchStatus.textContent = entries.length + '종목을 CSV로 내보냈습니다.';
});

function renderWatch() {
  copyWatch.disabled = exportWatch.disabled = readWatch().length === 0;
  watchStatus.textContent = '';
  watchCodes.hidden = true;
  watchCodes.value = '';
  const list = $('watchList');
  list.replaceChildren();
  for (const item of readWatch()) {
    const row = document.createElement('div');
    const link = element('a', item.name + ' · ' + item.code);
    link.href = './theme-charts.html?' + new URLSearchParams({theme: item.theme || '', stock: item.code});
    const remove = element('button', '제거');
    remove.type = 'button';
    remove.className = 'button secondary';
    remove.setAttribute('aria-label', item.name + ' 관심종목 제거');
    remove.addEventListener('click', () => {
      if (saveWatch(readWatch().filter(entry => entry.code !== item.code))) renderWatch();
    });
    row.append(link, remove);
    list.append(row);
  }
  if (!list.children.length) list.append(element('p', '확대 차트에서 관심종목에 추가할 수 있습니다.'));
}
$('watchOpen').addEventListener('click', () => {
  renderWatch();
  $('watchDialog').showModal();
});

function redrawZoom() {
  if (!zoom.open) return;
  const [date, , , , close] = zoomBars.at(-1);
  const won = price => Math.round(price).toLocaleString('ko-KR') + '원';
  $('latestClose').textContent = '최근 종가 ' + won(close);
  $('latestCloseDate').textContent = date + ' 기준';
  const levels = $('levelPrices');
  levels.replaceChildren();
  if (levelToggle.checked) {
    const prices = stockLevels(zoomCode, close);
    for (const [label, subset] of [
      ['저항', prices.filter(price => price > close)],
      ['지지', prices.filter(price => price < close).reverse()],
      ['종가 도달', prices.filter(price => price === close)]
    ]) {
      if (label === '종가 도달' && !subset.length) continue;
      levels.append(element('strong', label),
        ...(!subset.length ? [element('p', '—')] : subset.map(price => element('p', won(price)))));
    }
  }
  zoomCanvas.width = zoomCanvas.clientWidth;
  zoomCanvas.height = zoomCanvas.clientHeight;
  if (zoomCanvas.width && zoomCanvas.height) drawCandles(zoomCanvas, zoomBars, zoomCode, Number($('zoomDay').value));
}
function showZoomValues() {
  const [date, open, high, low, close, volume] = zoomBars[Number($('zoomDay').value)];
  const fmt = n => Number.isFinite(n) ? n.toLocaleString('ko-KR') : '—';
  $('zoomDetails').textContent = date + ' · 시가 ' + fmt(open) + ' · 고가 ' + fmt(high) +
    ' · 저가 ' + fmt(low) + ' · 종가 ' + fmt(close) + '원 · 거래량 ' + fmt(volume) + '주';
  redrawZoom();
}
$('zoomDay').addEventListener('change', showZoomValues);
window.addEventListener('resize', redrawZoom);

let anchors;
const levelToggle = $('showLevels');
levelToggle.addEventListener('change', redrawZoom);
zoomCanvas.addEventListener('click', () => zoom.close());
zoom.addEventListener('click', event => {
  if (event.target !== zoom) return;
  const box = zoom.getBoundingClientRect();
  if (event.clientX < box.left || event.clientX > box.right ||
      event.clientY < box.top || event.clientY > box.bottom) zoom.close();
});

function stockLevels(code, close) {
  const anchor = anchors?.[code];
  if (!anchor) return [];
  const prices = Array.from({length:31}, (_, i) => anchor[0] * (1 + (i - 15) / 16));
  return [...prices.filter(price => price < close).slice(-3),
    ...prices.filter(price => price >= close).slice(0, 3)];
}

function drawCandles(canvas, bars, code, selectedDay = -1) {
  const ctx = canvas.getContext('2d');
  const { width, height } = canvas;
  const range = bars.flatMap(bar => [bar[2], bar[3], ...bar.slice(6)].filter(Number.isFinite));
  const enlarged = canvas === zoomCanvas;
  const plotWidth = enlarged ? Math.max(1, width - 85) : width;
  const low = Math.min(...range) * (enlarged ? 0.99 : 1);
  const high = Math.max(...range) * (enlarged ? 1.01 : 1);
  const y = price => 8 + (high - price) * (height - 66) / (high - low || 1);
  ctx.clearRect(0, 0, width, height);
  const step = plotWidth / bars.length;
  if (enlarged) {
    const color = getComputedStyle(canvas).color;
    ctx.font = '15px system-ui';
    ctx.textBaseline = 'middle';
    ctx.strokeStyle = color;
    const format = price => Math.round(price).toLocaleString('ko-KR');
    for (let i = 0; i <= 5; i++) {
      const price = low + (high - low) * i / 5;
      const line = y(price);
      ctx.globalAlpha = 0.16;
      ctx.beginPath();
      ctx.moveTo(0, line);
      ctx.lineTo(plotWidth, line);
      ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.fillStyle = color;
      ctx.fillText(format(price), plotWidth + 8, Math.max(10, line));
    }
    if (levelToggle.checked) {
      const close = bars.at(-1)[4];
      const anchor = anchors?.[code];
      const info = $('levelInfo');
      info.textContent = anchor ? '기준 고점 ' + format(anchor[0]) + '원 · ' + anchor[1] +
        ' · ' + anchor[2] + ' 일봉 기준' + (anchor[3] ? ' · 확보 기간 최고가' : '') : '기준 고점 자료 없음';
      ctx.setLineDash([6, 4]);
      for (const price of stockLevels(code, close)) {
        if (price < low || price > high) continue;
        ctx.strokeStyle = price < close ? '#3883cd' : '#d45663';
        ctx.beginPath();
        ctx.moveTo(0, y(price));
        ctx.lineTo(plotWidth, y(price));
        ctx.stroke();
      }
      ctx.setLineDash([]);
    } else $('levelInfo').textContent = '';
  }
  if (selectedDay >= 0) {
    ctx.fillStyle = '#8398bb35';
    ctx.fillRect(selectedDay * step, 0, step, height);
  }
  const maxVolume = Math.max(1, ...bars.map(bar => bar[5] || 0));
  bars.forEach(([date, open, high, low, close, volume], i) => {
    const x = (i + 0.5) * step;
    if (matches.has(code) && date === scanDate) {
      ctx.fillStyle = '#10a87830';
      ctx.fillRect(i * step, 0, step, height);
    }
    ctx.fillStyle = ctx.strokeStyle = close >= open ? '#e26068' : '#5c8fdf';
    if (Number.isFinite(volume)) {
      const size = volume / maxVolume * 42;
      ctx.globalAlpha = 0.55;
      ctx.fillRect(x - step / 4, height - size, step / 2, size);
      ctx.globalAlpha = 1;
    }
    ctx.beginPath();
    ctx.moveTo(x, y(high));
    ctx.lineTo(x, y(low));
    ctx.stroke();
    ctx.fillRect(x - step / 4, Math.min(y(open), y(close)), step / 2, Math.max(1, Math.abs(y(close) - y(open))));
  });
  ['#b17a00', '#b03a94', '#008a91', '#8061d0'].forEach((color, index) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    let connected = false;
    bars.forEach((bar, i) => {
      const average = bar[6 + index];
      if (!Number.isFinite(average)) { connected = false; return; }
      const x = (i + 0.5) * step;
      if (connected) ctx.lineTo(x, y(average));
      else ctx.moveTo(x, y(average));
      connected = true;
    });
    ctx.stroke();
  });
}
const chartParams = new URLSearchParams(location.search);
const referenceStock = $('referenceStock');
const chartOrder = $('chartOrder');
const similarityStatus = $('similarityStatus');
let rankedTheme;
let chartRecords = [];

function compareBars(reference, candidate) {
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

function rankCharts() {
  const reference = chartRecords.find(record => record.code === referenceStock.value);
  const similar = chartOrder.value === 'similarity';
  let comparable = 0;
  for (const record of chartRecords) {
    const baseline = record === reference;
    const score = similar && !baseline && reference ? compareBars(reference.bars, record.bars) : null;
    record.rank = !similar ? 0 : baseline ? -1 : score ? 100 - score.total : 101;
    record.label.hidden = !similar;
    record.label.textContent = baseline ? '기준 종목' : score
      ? '유사도 ' + score.total.toFixed(1) + '점 · 가격 ' + Math.round(score.price) + ' · 거래량 ' + Math.round(score.volume)
      : '비교 자료 부족';
    if (score) comparable++;
  }
  chartRecords.slice().sort((a, b) => a.rank - b.rank).forEach(record => grid.append(record.card));
  similarityStatus.textContent = !similar || !reference ? '' : '같은 날짜의 최근 20거래일 비교 · 가격 70%, 거래량 30% · ' +
    comparable + '종목 비교 가능' + (comparable ? '' : ' · 일봉 이력이 더 긴 기준 종목을 선택해 보세요.');
}
referenceStock.addEventListener('change', rankCharts);
chartOrder.addEventListener('change', rankCharts);

async function showCharts(theme) {
  const request = ++chartRequest;
  const members = [...theme.members].sort((a, b) => Number(matches.has(b[0])) - Number(matches.has(a[0])));
  if (rankedTheme !== theme.id) {
    rankedTheme = theme.id;
    referenceStock.replaceChildren(...members.map(([code, name]) => new Option(name, code)));
    const requested = chartParams.get('stock');
    if (members.some(([code]) => code === requested)) referenceStock.value = requested;
    referenceStock.disabled = !members.length;
  }
  chartRecords = [];
  similarityStatus.textContent = members.length ? '일봉을 불러오는 중입니다.' : '';
  grid.replaceChildren();
  const pending = [];
  if (!members.length) grid.append(element('p', '구성종목이 없습니다.'));
  for (const [code, name] of members) {
    const card = element('article', '');
    card.className = 'chart-card';
    const title = element('h3', name);
    const link = element('a', code);
    link.href = 'https://m.stock.naver.com/domestic/stock/' + encodeURIComponent(code) + '/total';
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    const info = element('p', '일봉 불러오는 중');
    card.append(title, link);
    if (matches.has(code)) card.append(element('strong', '500억봉'));
    const label = element('p', '');
    label.hidden = true;
    card.append(info, label);
    const record = { code, card, label, bars: [] };
    chartRecords.push(record);
    grid.append(card);
    pending.push(loadBars(code).catch(() => null).then(history => {
      if (request !== chartRequest) return;
      const merged = new Map((history || []).map(bar => [bar[0], bar]));
      const fresh = currentBars.get(code) || [];
      for (let i = 0; i < fresh.length; i++) {
        const bar = fresh[i];
        if (merged.has(bar[0])) continue;
        const averages = [5, 20, 60, 120].map(days => i + 1 >= days
          ? fresh.slice(i + 1 - days, i + 1).reduce((sum, item) => sum + item[4], 0) / days
          : null);
        merged.set(bar[0], [...bar.slice(0, 6), ...averages]);
      }
      const bars = [...merged.values()].sort((a, b) => a[0].localeCompare(b[0])).slice(-30);
      record.bars = bars;
      if (!bars.length) {
        info.textContent = history === null ? '일봉을 불러오지 못했습니다.' : '저장된 일봉이 없습니다.';
        return;
      }
      const canvas = document.createElement('canvas');
      canvas.width = 540;
      canvas.height = 240;
      canvas.setAttribute('role', 'img');
      canvas.setAttribute('aria-label', name + ' 일봉 차트');
      const button = element('button', '');
      button.type = 'button';
      button.className = 'zoom-chart';
      button.setAttribute('aria-label', name + ' 차트 확대');
      button.title = '클릭하여 확대';
      button.append(canvas);
      button.addEventListener('click', () => {
        zoomBars = bars;
        zoomCode = code;
        zoomName = name;
        updateWatchButton();
        $('zoomTitle').textContent = name + ' (' + code + ')';
        $('zoomDay').replaceChildren(...bars.map((bar, index) => new Option(bar[0], index)));
        $('zoomDay').value = bars.length - 1;
        zoom.showModal();
        if (!anchors) fetch('./box-anchors.json').then(response => {
          if (!response.ok) throw Error('anchors unavailable');
          return response.json();
        }).then(data => { anchors = data; redrawZoom(); }).catch(() => {});
        showZoomValues();
      });
      card.insertBefore(button, info);
      drawCandles(canvas, bars, code);
      const first = bars[0];
      const last = bars.at(-1);
      info.textContent = first[0].slice(5) + ' ~ ' + last[0] + ' · ' + last[4].toLocaleString('ko-KR') + '원';
    }));
  }
  await Promise.allSettled(pending);
  if (request === chartRequest) rankCharts();
}

function render() {
  renderList();
  const theme = source.themes.find(item => item.id === selected);
  if (!theme) return;
  $('themeName').textContent = theme.name;
  $('themeSummary').textContent = theme.group + ' · ' + theme.members.length + '종목' +
    (scanDate ? ' · ' + scanDate + ' 기준 500억봉 ' +
      theme.members.filter(([code]) => matches.has(code)).length + '종목' : '');
  showCharts(theme);
}
$('query').addEventListener('input', () => { if (source) renderList(); });
$('category').addEventListener('change', () => { if (source) renderList(); });
const scan = fetch('./latest.json', { cache: 'no-store' }).then(response => response.json())
  .then(data => {
    scanDate = data.date;
    for (const row of data.rows) if (row.bars?.length) currentBars.set(row.code, row.bars);
    matches = new Set(data.rows.filter(row => evaluate(row).status === 'match').map(row => row.code));
  }).catch(() => {});
try {
  try {
    await readSource();
  } catch {
    const response = await fetch('./themes.json', { cache: 'no-store' });
    if (!response.ok) throw Error('테마 자료를 불러오지 못했습니다.');
    source = await response.json();
  }
  await scan;
  selected = source.themes.find(theme => theme.id === chartParams.get('theme'))?.id || source.themes.find(theme => theme.members.some(([code]) => matches.has(code)))?.id || source.themes[0]?.id;
  categories();
  render();
  if (chartParams.get('watch') === '1') $('watchOpen').click();
  $('themeStatus').textContent = sha ? '' : '배포된 테마 자료를 표시 중입니다. 원본에 연결되면 수정할 수 있습니다.';
} catch (error) {
  $('themeStatus').textContent = error.message;
}
