import { chartDateNote, compareBars, loadBars, loadChartIndex, loadRollingHistory, mergeBars } from './chart-similarity.js?v=20261208';
import { boxPrices, evaluate } from './engine.js?v=20261205-ticks';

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
  const groups = [...new Set(source.themes.flatMap(theme => [theme.group, ...(theme.categories || [])]))].sort((a, b) => a.localeCompare(b, 'ko'));
  select.replaceChildren(new Option('전체 대분류', ''), ...groups.map(group => new Option(group, group)));
  select.value = groups.includes(previous) ? previous : '';
}

const normalize = text => text.toLowerCase().replace(/\s+/g, '');
function stockMatch(theme, query) {
  if (!query) return 0;
  const match = theme.members.find(([code, name]) => normalize(code) === query || normalize(name) === query);
  if (!match) return 0;
  return theme.processes?.some(p => p.items.some(item => item.code === match[0])) ? 2 : 1;
}
function renderList(searching = false) {
  const query = normalize($('query').value);
  const scores = new Map(source.themes.map(t => [t, stockMatch(t, query)]));
  const inGroup = t => t.group === $('category').value || t.categories?.includes($('category').value);
  if (searching && $('category').value && source.themes.some(t => scores.get(t)) &&
      !source.themes.some(t => scores.get(t) && inGroup(t))) $('category').value = '';
  const group = $('category').value;
  const items = source.themes.filter(theme => {
    if (group && !inGroup(theme)) return false;
    return !query || [theme.name, theme.group, ...(theme.aliases || []), ...theme.members.flat(),
      ...(theme.processes || []).flatMap(p => [p.stage, p.name, ...p.items.map(x => x.role || "")])]
      .some(text => normalize(text).includes(query));
  });
  const count = theme => theme.members.filter(([code]) => matches.has(code)).length;
  items.sort((a, b) => scores.get(b) - scores.get(a) || count(b) - count(a) || a.name.localeCompare(b.name, 'ko'));
  $('themeList').replaceChildren(...items.map(theme => {
    const button = element('button', theme.name + ' · ' + theme.members.length +
      (count(theme) ? ' / 500억봉 ' + count(theme) : ''));
    button.className = 'pick';
    button.setAttribute('aria-current', String(theme.id === selected));
    button.disabled = Boolean(draft);
    button.addEventListener('click', () => {
      if (selected !== theme.id) processId = '';
      selected = theme.id;
      render();
    });
    return button;
  }));
  if (!items.length) $('themeList').append(element('p', '검색 결과가 없습니다.'));
}

const currentBars = new Map();
const grid = $('chartGrid');
let chartRequest = 0;
const zoom = $('chartZoom');
const zoomCanvas = $('zoomCanvas');
let zoomBars = [];
let zoomCode;
function redrawZoom() {
  if (!zoom.open) return;
  const [date, , , , close] = zoomBars.at(-1);
  const won = price => Math.round(price).toLocaleString('ko-KR') + '원';
  $('latestClose').textContent = '최근 종가 ' + won(close);
  $('latestCloseDate').textContent = date + ' 기준';
  const levels = $('levelPrices');
  levels.replaceChildren();
  if (levelToggle.checked) {
    const prices = stockLevels(zoomCode, close).sort((a, b) => b - a);
    levels.append(...prices.map(price => element('p', won(price))));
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
  const prices = boxPrices(anchor[0]);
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
const embedded = chartParams.get('embed') === '1';
const integrated = chartParams.get('session') === 'integrated';
const marketPath = name => integrated ? './integrated/'+name : './'+name;
const referenceStock = $('referenceStock');
const chartOrder = $('chartOrder');
const similarityStatus = $('similarityStatus');
let rankedTheme;
let chartRecords = [];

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
  const index = loadChartIndex();
  const members = [...theme.members].sort((a, b) => Number(matches.has(b[0])) - Number(matches.has(a[0])));
  const target = chartParams.get('stock');
  if (target || theme.notices) {
    members.sort((a, b) => Number(b[0] === target) - Number(a[0] === target) ||
      Number(Boolean(theme.notices?.[a[0]])) - Number(Boolean(theme.notices?.[b[0]])));
  }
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
    const notice = theme.notices?.[code];
    if (notice) card.append(element('p', notice.text + ' · ' + notice.asOf + ' 기준'));
    if (theme.processes && processId) {
      const item = theme.processes.find(p => p.id === processId)?.items.find(x => x.code === code);
      card.append(element('p', item?.role || '연관 확인 중'));
    }
    if (matches.has(code)) card.append(element('strong', '500억봉'));
    const label = element('p', '');
    label.hidden = true;
    card.append(info, label);
    const record = { code, card, label, bars: [] };
    chartRecords.push(record);
    grid.append(card);
    pending.push(loadBars(code).catch(() => null).then(async history => {
      const coverage = await index;
      if (request !== chartRequest) return;
      const bars = mergeBars(history || [], currentBars.get(code)).slice(-30);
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
        $('zoomTitle').textContent = name + ' (' + code + ')';
        $('zoomDay').replaceChildren(...bars.map((bar, index) => new Option(bar[0], index)));
        $('zoomDay').value = bars.length - 1;
        zoom.showModal();
        if(integrated){loadRollingHistory(code).then(h=>{anchors??={};if(h?.anchor)anchors[code]=h.anchor;if(zoomCode===code)redrawZoom();});}else if (!anchors) fetch('./box-anchors.json').then(response => {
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
      info.textContent += chartDateNote(coverage || {date: scanDate}, code, last[0]);
    }));
  }
  await Promise.allSettled(pending);
  if (request === chartRequest) rankCharts();
}

let processId = chartParams.get('process') || '';
function processView(theme) {
  const select = $('processSelect');
  $('processFilter').hidden = !theme.processes?.length;
  if (!theme.processes?.length) return theme;
  const available = new Set(theme.members.map(([code]) => code));
  const filters = new Map();
  select.replaceChildren(new Option('전체 · ' + available.size + '종목', ''));
  const sections = new Map();
  for (const p of theme.processes) {
    const codes = new Set(p.items.map(x => x.code).filter(c => available.has(c)));
    if (!codes.size) continue;
    if (!sections.has(p.stage)) {
      const group = document.createElement('optgroup');
      group.label = p.stage;
      select.append(group);
      sections.set(p.stage, group);
    }
    filters.set(p.id, codes);
    sections.get(p.stage).append(new Option(p.name + ' · ' + codes.size + '종목', p.id));
  }
  const other = new Set(available);
  for (const codes of filters.values()) for (const c of codes) other.delete(c);
  if (other.size) {
    filters.set('review', other);
    select.append(new Option('연관 확인 중 · ' + other.size + '종목', 'review'));
  }
  if (!filters.has(processId)) processId = '';
  select.value = processId;
  const codes = filters.get(processId);
  $('processTitle').textContent = theme.filterTitle || (theme.id === '10084' ? '품목·공정' : '사업 단계·제작 공정');
  const link = $('processDetails');
  link.textContent = '종목별 근거 ↗';
  link.href = './themes.html?theme=' + encodeURIComponent(theme.id);
  return codes ? {...theme, id: theme.id + '/' + processId, members: theme.members.filter(([c]) => codes.has(c))} : theme;
}
$('processSelect').addEventListener('change', e => {
  processId = e.target.value;
  const url = new URL(location.href);
  url.searchParams.set('theme', selected);
  if (processId) url.searchParams.set('process', processId);
  else url.searchParams.delete('process');
  history.replaceState(null, '', url);
  render();
});

function render() {
  renderList();
  const base = source.themes.find(item => item.id === selected);
  if (!base) return;
  const theme = processView(base);
  $('themeName').textContent = theme.name;
  $('themeSummary').textContent = theme.membershipPending
    ? theme.group + ' · 확인 ' + theme.members.length + ' / 원본 ' + theme.sourceCount + '종목 · 검토 중'
    : theme.group + ' · ' + theme.members.length + '종목' +
    (scanDate ? ' · ' + scanDate + ' 기준 500억봉 ' +
      theme.members.filter(([code]) => matches.has(code)).length + '종목' : '');
  showCharts(theme);
}
$('query').addEventListener('input', () => { if (source) renderList(true); });
$('category').addEventListener('change', () => { if (source) renderList(); });
function storeScannerBars(rows) {
  for (const row of rows) {
    const day = row.bars?.at(-1)?.[0];
    if (day && day >= (currentBars.get(row.code)?.at(-1)?.[0] || '')) currentBars.set(row.code, row.bars);
  }
}
const scan = fetch(marketPath('latest.json'), { cache: 'no-store' }).then(response => response.json())
  .then(data => {
    scanDate = data.date;
    storeScannerBars(data.rows);
    matches = new Set(data.rows.filter(row => evaluate(row).status === 'match').map(row => row.code));
  }).catch(() => {});
const scan150 = fetch(marketPath('150b.json'), {cache: 'no-cache'}).then(response => response.json())
  .then(data => storeScannerBars(data.rows)).catch(() => {});
try {
  try {
    if (embedded) throw Error('Use deployed catalog in embedded view');
    await readSource();
  } catch {
    const response = await fetch('./themes.json', { cache: 'no-store' });
    if (!response.ok) throw Error('테마 자료를 불러오지 못했습니다.');
    source = await response.json();
  }
  await Promise.all([scan, scan150]);
  selected = source.themes.find(theme => theme.id === chartParams.get('theme'))?.id || source.themes.find(theme => theme.members.some(([code]) => matches.has(code)))?.id || source.themes[0]?.id;
  if(embedded && !source.themes.some(theme=>theme.id===chartParams.get('theme'))) throw Error('해당 테마가 사전에 없습니다.');
  categories();
  render();
  $('themeStatus').textContent = sha ? '' : '배포된 테마 자료를 표시 중입니다. 원본에 연결되면 수정할 수 있습니다.';
} catch (error) {
  $('themeStatus').textContent = error.message;
}
