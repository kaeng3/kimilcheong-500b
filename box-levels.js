import {loadDailyNews,stockNews,paintStockNews} from './daily-news.js';
import {integrated,marketPath} from './market-mode.js?v=4';
import { boxPrices, roundToStockTick, evaluate } from './engine.js?v=20261205-ticks';
import { chartDateNote, compareBars, loadBars, loadChartIndex, loadRollingHistory } from './chart-similarity.js?v=20261217-session';

const $ = id => document.getElementById(id);
const fmt = value => value.toLocaleString('ko-KR', { maximumFractionDigits: 4 });
const colours = { support: '#009778', resistance: '#e05362', equal: '#a97926' };
const maColours = ['#b17a00', '#b03a94', '#008a91', '#8061d0'];
const canvas = $('boxCanvas');
const stocks = new Map();
let selection;
let request = 0;
let candlePlot;
const candleTooltip = $('candleTooltip');

async function readJson(path) {
  const response = await fetch(path, {cache: 'no-store'});
  if (!response.ok) throw Error('자료를 불러오지 못했습니다.');
  return response.json();
}

let anchors;
function historyReplace(url){window.history.replaceState(null,'',url);for(const a of document.querySelectorAll('.market-mode a')){const u=new URL(a.href);u.searchParams.set('code',url.searchParams.get('code'));a.href=u.href;}}

function levels(anchor, close) {
  return boxPrices(anchor).map(price => {
    return { price, kind: price < close ? 'support' : price > close ? 'resistance' : 'equal' };
  });
}

function draw() {
  if (!selection || $('boxResult').hidden) return;
  const { bars, anchor } = selection;
  const close = bars.at(-1)[4];
  const prices = levels(anchor?.[0], close);
  const visible = [
    ...prices.filter(level => level.kind === 'support').slice(-3),
    ...prices.filter(level => level.kind === 'equal'),
    ...prices.filter(level => level.kind === 'resistance').slice(0, 2),
  ];
  const { width, height } = canvas.getBoundingClientRect();
  if (!width || !height) return;
  const ratio = devicePixelRatio || 1;
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(height * ratio);
  const ctx = canvas.getContext('2d');
  ctx.scale(ratio, ratio);
  const theme = getComputedStyle(canvas);
  const grid = theme.getPropertyValue('--border').trim();
  const muted = theme.getPropertyValue('--muted').trim();
  const left = 54, right = width - 80, top = 16, volumeBottom = height - 26;
  const bottom = volumeBottom - 67;
  const low = Math.min(...bars.map(bar => bar[3]), ...visible.map(level => level.price));
  const high = Math.max(...bars.map(bar => bar[2]), ...visible.map(level => level.price));
  const range = high - low || high * 0.1;
  const y = price => top + (high + range * 0.05 - price) / (range * 1.1) * (bottom - top);
  const step = (right - left) / bars.length;
  candlePlot = {bars, left, right, top, bottom, step};
  const x = i => left + (i + 0.5) * step;
  const maxVolume = Math.max(1, ...bars.map(bar => bar[5] || 0));
  function line(x1, y1, x2, y2, color) {
    ctx.strokeStyle = color;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }

  ctx.font = '11px sans-serif';
  for (let index = 0; index <= 4; index++) {
    const price = low + range * index / 4;
    line(left, y(price), right, y(price), grid);
    ctx.fillStyle = muted;
    ctx.fillText(fmt(Math.round(price)), 1, y(price) + 4);
  }
  bars.forEach(([, open, high, low, close, volume], index) => {
    const pos = x(index);
    const color = close >= open ? '#e05362' : '#3678cf';
    const candle = Math.max(1, step * 0.62);
    line(pos, y(high), pos, y(low), color);
    ctx.fillStyle = color;
    ctx.fillRect(pos - candle / 2, Math.min(y(open), y(close)), candle, Math.max(1, Math.abs(y(open) - y(close))));
    const size = (volume || 0) / maxVolume * 48;
    ctx.globalAlpha = 0.6;
    ctx.fillRect(pos - candle / 2, volumeBottom - size, candle, size);
    ctx.globalAlpha = 1;
  });
  maColours.forEach((color, index) => {
    bars.slice(1).forEach((bar, offset) => {
      const previous = bars[offset][6 + index];
      const current = bar[6 + index];
      if (Number.isFinite(previous) && Number.isFinite(current)) {
        line(x(offset), y(previous), x(offset + 1), y(current), color);
      }
    });
  });
  let labelY = 0;
  for (const level of visible.reverse()) {
    const pos = y(level.price);
    ctx.fillStyle = colours[level.kind];
    ctx.globalAlpha = 0.09;
    ctx.fillRect(left, y(level.price * 1.02), right - left, y(level.price * 0.98) - y(level.price * 1.02));
    ctx.globalAlpha = 1;
    line(left, pos, right, pos, colours[level.kind]);
    labelY = Math.max(pos + 4, labelY + 13);
    ctx.fillText(fmt(level.price), right + 5, labelY);
  }
  const anchorIndex = anchor?.[1]
    ? bars.findIndex(bar => bar[0] === anchor[1] && bar[2] === anchor[0])
    : -1;
  if (anchorIndex >= 0) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(x(anchorIndex), y(bars[anchorIndex][2]), 6, 0, Math.PI * 2);
    ctx.strokeStyle = theme.getPropertyValue('--panel').trim();
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.strokeStyle = theme.getPropertyValue('--text').trim();
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }
  ctx.fillStyle = muted;
  ctx.fillText(bars[0][0].slice(5), left, height - 7);
  ctx.textAlign = 'right';
  ctx.fillText(bars.at(-1)[0].slice(5), right, height - 7);
}

function render() {
  const { code, name, bars, anchor, automatic } = selection;
  const [date, , , , close] = bars.at(-1);
  $('boxTitle').textContent = name + ' · ' + code;
  let note=$('boxDailyNews');if(!note){note=document.createElement('div');note.id='boxDailyNews';$('chartBasis').after(note);}const current=selection;void loadDailyNews().then(data=>{if(selection===current)paintStockNews(note,stockNews(data,date,code),date);});
  $('boxWatchAdd').href = 'watchlist.html?code=' + encodeURIComponent(code);
  $('chartBasis').textContent = date + ' 기준 · 최근 ' + bars.length + '거래일 · ' +
    selection.source + chartDateNote(selection.coverage, code, date);
  $('boxPrice').textContent = fmt(close) + '원';
  $('anchorInfo').textContent = anchor
    ? '기준 고점 ' + fmt(anchor[0]) + '원 · ' + (anchor[1] || '수동 입력') +
      (anchor[3] ? ' · 확보 기간 최고가' : '')
    : '자동 기준 고점 자료가 없습니다. 기준 고점을 입력해 주세요.';
  $('resetAnchor').disabled = !automatic || anchor === automatic;
  const prices = levels(anchor?.[0], close);
  const nearest = [
    ...prices.filter(level => level.kind === 'resistance').slice(0, 6).reverse(),
    ...prices.filter(level => level.kind === 'equal'),
    ...prices.filter(level => level.kind === 'support').slice(-6).reverse(),
  ];
  $('boxPrices').replaceChildren(...nearest.map(({ price, kind }) => {
    const row = document.createElement('tr');
    row.className = kind;
    const change = (price / close - 1) * 100;
    for (const value of [{ support: '지지', resistance: '저항', equal: '종가 도달' }[kind],
      fmt(price) + '원', (change > 0 ? '+' : '') + change.toFixed(2) + '%']) {
      row.insertCell().textContent = value;
    }
    return row;
  }));
  $('boxResult').hidden = false;
  draw();
}

let themeCatalog;

function miniChart(name, bars) {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 320 145');
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', name + ' 일봉과 거래량');
  const valid = bars.filter(bar => bar.slice(1, 6).every(Number.isFinite) && bar[3] > 0);
  if (!valid.length) return svg;
  const low = Math.min(...valid.map(bar => bar[3]));
  const high = Math.max(...valid.map(bar => bar[2]));
  const maxVolume = Math.max(1, ...valid.map(bar => bar[5]));
  const y = price => 8 + (high - price) / (high - low || 1) * 88;
  const step = 316 / valid.length;
  function shape(tag, attrs) {
    const child = document.createElementNS(ns, tag);
    for (const [key, value] of Object.entries(attrs)) child.setAttribute(key, value);
    svg.append(child);
    return child;
  }
  valid.forEach(([, open, high, low, close, volume], index) => {
    const x = 2 + (index + 0.5) * step;
    const colour = close >= open ? 'var(--up)' : 'var(--down)';
    const width = step * 0.62;
    shape('line', { x1:x, x2:x, y1:y(high), y2:y(low), stroke:colour });
    shape('rect', { x:x-width/2, y:Math.min(y(open),y(close)), width, height:Math.max(1,Math.abs(y(open)-y(close))), fill:colour });
    const height = volume / maxVolume * 28;
    shape('rect', { x:x-width/2, y:127-height, width, height, fill:colour, opacity:0.4 });
  });
  shape('text', { x:2, y:142, fill:'var(--muted)', 'font-size':9 }).textContent = valid[0][0].slice(5);
  shape('text', { x:318, y:142, fill:'var(--muted)', 'font-size':9, 'text-anchor':'end' }).textContent = valid.at(-1)[0].slice(5);
  return svg;
}

async function showPeers(stock, version) {
  const list = $('boxPeerList');
  const status = $('boxPeerStatus');
  list.replaceChildren();
  status.textContent = '같은 테마의 일봉을 비교하는 중입니다.';
  $('boxPeers').hidden = false;
  try {
    themeCatalog ??= readJson('./themes.json').catch(error => { themeCatalog = undefined; throw error; });
    const {themes} = await themeCatalog;
    const candidates = new Map();
    for (const theme of themes.filter(item => item.members.some(([code]) => code === stock.code))) {
      for (const [code, name] of theme.members) {
        if (code === stock.code) continue;
        const candidate = candidates.get(code) || {code, name, themes:[]};
        candidate.themes.push(theme.name);
        candidates.set(code, candidate);
      }
    }
    const date = stock.bars.at(-1)[0];
    const reference = stock.bars.slice(-20);
    const dates = new Set(reference.map(bar => bar[0]));
    const ranked = [];
    const queue = candidates.values();
    await Promise.all(Array.from({length: Math.min(8, candidates.size)}, async () => {
      for (const candidate of queue) {
        if (version !== request) return;
        const history = await loadBars(candidate.code).catch(() => []);
        const bars = history.filter(bar => dates.has(bar[0]) && bar[0] <= date);
        const score = compareBars(reference, bars);
        if (score) ranked.push({...candidate, bars, score});
      }
    }));
    if (version !== request) return;
    const top = ranked.sort((a,b) => b.score.total-a.score.total || a.code.localeCompare(b.code)).slice(0,3);
    status.textContent = top.length ? '최근 20거래일 · 가격 70% · 거래량 30%' :
      candidates.size ? '같은 날짜에 비교할 일봉이 부족합니다.' : '같은 테마에 비교할 종목이 없습니다.';
    for (const [index, item] of top.entries()) {
      const link = document.createElement('a');
      link.className = 'box-peer';
      link.href = './box-levels.html?' + new URLSearchParams({code:item.code,session:integrated?'integrated':'regular'});
      const title = document.createElement('strong');
      title.textContent = (index+1) + '. ' + item.name + ' · ' + item.score.total.toFixed(1) + '점';
      const label = document.createElement('small');
      label.textContent = item.themes.join(' · ') + ' / ' + item.code;
      link.append(title,label,miniChart(item.name,item.bars));
      list.append(link);
    }
  } catch {
    if (version === request) status.textContent = '테마 비교 자료를 불러오지 못했습니다.';
  }
}

async function lookup(code, name, announce = false) {
  const version = ++request;
  candleTooltip.hidden = true;
  $('boxStatus').textContent = name + ' 일봉을 불러오는 중입니다.';
  $('boxResult').hidden = true;
  $('boxPeers').hidden = true;
  try {
    const [rolling, coverage] = await Promise.all([loadRollingHistory(code), loadChartIndex()]);
    const history = rolling?.bars?.length ? rolling.bars : await loadBars(code);
    const saved = rolling || integrated ? {} : await (anchors ??= readJson('./box-anchors.json').catch(() => ({})));
    if (version !== request) return;
    const bars = history.filter(bar => bar.slice(1, 5).every(value => Number.isFinite(value) && value > 0)).slice(-120);
    if (!bars.length) throw Error(integrated?'통합시장 일봉 미확보 · 정규장 자료로 대체하지 않습니다.':'저장된 일봉이 없습니다.');
    const anchor = rolling ? rolling.anchor : saved[code];
    const automatic = anchor && anchor[2] <= bars.at(-1)[0] ? anchor : null;
    const url=new URL(location.href);url.searchParams.set('code',code);historyReplace(url);
    selection = { code, name, bars, automatic, anchor: automatic, coverage,
      source: integrated ? '통합시장 UN 일봉 · 미수정주가' : rolling?.source || (rolling ? '네이버 일봉' : '기존 공개 일봉') };
    $('manualAnchor').value = '';
    $('boxStatus').textContent = '';
    render();
    if (announce) announcePrices(selection);
    void showPeers(selection, version);
  } catch (error) {
    if (version === request) $('boxStatus').textContent = error.message;
  }
}

const voiceStatus = $('voiceStatus');
const voiceButton = $('voiceSearch');
const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;

function speak(message) {
  voiceStatus.textContent = message;
  if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(message);
  utterance.lang = 'ko-KR';
  window.speechSynthesis.speak(utterance);
}

function announcePrices({name, bars, anchor}) {
  const [date, , , , close] = bars.at(-1);
  const [, month, day] = date.split('-').map(Number);
  const prices = levels(anchor?.[0], close);
  const nearby = [
    ...prices.filter(level => level.kind === 'resistance').slice(0, 2),
    ...prices.filter(level => level.kind === 'equal'),
    ...prices.filter(level => level.kind === 'support').slice(-3),
  ].sort((a, b) => b.price - a.price);
  const summary = nearby.length
    ? '가까운 박스 가격대는 ' + nearby.map(({price}) => fmt(price) + '원').join(', ') + '입니다.'
    : '계산된 박스 가격대가 없습니다.';
  speak(name + ', ' + month + '월 ' + day + '일 종가 ' + fmt(close) + '원. ' + summary);
}

function findSpokenStock(transcript) {
  const term = transcript.replace(/[.!?。]+$/u, '').trim()
    .replace(/(?:\s*(?:박스\s*가격대|가격대|지지저항선|조회))(?:\s*(?:알려\s*줘|보여\s*줘))?$/u, '')
    .replace(/\s/g, '').toUpperCase();
  return [...stocks].find(([code, name]) =>
    code === term || name.replace(/\s/g, '').toUpperCase() === term);
}

voiceButton.addEventListener('click', () => {
  if (!Recognition) {
    voiceStatus.textContent = '이 브라우저는 음성 검색을 지원하지 않습니다. 종목명을 직접 입력해 주세요.';
    return;
  }
  if (!stocks.size) {
    voiceStatus.textContent = '종목 목록이 준비된 뒤 다시 눌러 주세요.';
    return;
  }
  const recognition = new Recognition();
  recognition.lang = 'ko-KR';
  recognition.maxAlternatives = 3;
  recognition.onstart = () => {
    voiceStatus.textContent = '듣고 있습니다. 종목명을 말씀해 주세요.';
  };
  recognition.onresult = ({results}) => {
    const alternatives = Array.from(results[0]);
    const match = alternatives.map(({transcript}) => findSpokenStock(transcript)).find(Boolean);
    if (!match) {
      voiceStatus.textContent = '인식한 말: ' + alternatives[0].transcript + '. 종목명을 다시 말씀해 주세요.';
      return;
    }
    const [code, name] = match;
    $('symbol').value = name;
    voiceStatus.textContent = name + ' 가격대를 조회합니다.';
    void lookup(code, name, true);
  };
  recognition.onerror = ({error}) => {
    const messages = {
      'not-allowed': '브라우저에서 이 사이트의 마이크 사용을 허용해 주세요.',
      'audio-capture': '연결된 마이크를 확인해 주세요.',
      'no-speech': '음성이 들리지 않았습니다. 다시 눌러 말씀해 주세요.',
    };
    voiceStatus.textContent = messages[error] || '음성을 인식하지 못했습니다. 다시 시도해 주세요.';
  };
  recognition.onend = () => { voiceButton.disabled = false; };
  try {
    window.speechSynthesis?.cancel();
    voiceButton.disabled = true;
    recognition.start();
  } catch {
    voiceButton.disabled = false;
    voiceStatus.textContent = '마이크를 시작하지 못했습니다.';
  }
});

$('testPriceVoice').addEventListener('click', () => {
  if (selection && !$('boxResult').hidden) announcePrices(selection);
  else speak('가격대 음성 안내 테스트입니다. 종목을 조회하면 종가와 박스 가격대를 읽어 드립니다.');
});

$('boxSearch').onsubmit = event => {
  event.preventDefault();
  const term = $('symbol').value.trim();
  const code = term.match(/^[0-9A-Z]{6}(?=$|\s)/i)?.[0].toUpperCase() ||
    [...stocks].find(([, name]) => name.toLowerCase() === term.toLowerCase())?.[0];
  if (code) void lookup(code, stocks.get(code) || code);
  else {
    request++;
    $('boxResult').hidden = true;
  $('boxPeers').hidden = true;
    $('boxStatus').textContent = '종목명을 확인하거나 검색 목록에서 선택해 주세요.';
  }
};
$('anchorForm').onsubmit = event => {
  event.preventDefault();
  if (selection && $('manualAnchor').valueAsNumber > 0) {
    selection.anchor = [roundToStockTick($('manualAnchor').valueAsNumber)];
    $('manualAnchor').value = selection.anchor[0];
    render();
  }
};
$('resetAnchor').onclick = () => {
  selection.anchor = selection.automatic;
  $('manualAnchor').value = '';
  render();
};
document.body.classList.toggle('light', localStorage.getItem('500b-theme') === 'light');
$('appearance').onclick = () => {
  const light = document.body.classList.toggle('light');
  localStorage.setItem('500b-theme', light ? 'light' : 'dark');
  draw();
};
new ResizeObserver(draw).observe(canvas);

try {
  const coverage = await loadChartIndex();
  const entries = coverage?.stocks || await readJson('./stocks.json');
  for (const [code, name] of entries) stocks.set(code, name);
  $('symbols').replaceChildren(...entries.map(([code, name]) => new Option(name, code + ' ' + name)));
  const initial = new URLSearchParams(location.search).get('code');
  if (/^[0-9A-Z]{6}$/.test(initial)) {
    $('symbol').value = stocks.get(initial) || initial;
    void lookup(initial, stocks.get(initial) || initial);
  } else $('boxStatus').textContent = '종목명이나 종목코드를 입력해 주세요.';
} catch {
  $('boxStatus').textContent = '종목 목록을 불러오지 못했습니다. 종목코드로 검색할 수 있습니다.';
}
readJson(marketPath('./latest.json')).then(data => {
  const list = $('todayStocks');
  for (const item of data.rows.map(evaluate).filter(row => row.status === 'match')) {
    const button = document.createElement('button');
    button.className = 'button secondary';
    button.textContent = item.name;
    button.onclick = () => {
      $('symbol').value = item.name;
      void lookup(item.code, item.name);
    };
    list.append(button);
  }
  list.hidden = !list.children.length;
}).catch(() => {});

canvas.addEventListener('pointermove', event => {
  if (!candlePlot || event.pointerType === 'touch') return;
  const {bars, left, right, top, bottom, step} = candlePlot;
  const rect = canvas.getBoundingClientRect();
  const x = event.clientX - rect.left;
  const y = event.clientY - rect.top;
  if (x < left || x >= right || y < top || y > bottom) {
    candleTooltip.hidden = true;
    return;
  }
  const [date, open, high, low, close] = bars[Math.floor((x - left) / step)];
  candleTooltip.textContent = date + '\n시가 ' + fmt(open) + '원  ·  고가 ' + fmt(high)
    + '원\n저가 ' + fmt(low) + '원  ·  종가 ' + fmt(close) + '원';
  candleTooltip.hidden = false;
  const width = candleTooltip.offsetWidth;
  const height = candleTooltip.offsetHeight;
  candleTooltip.style.left = Math.max(8, Math.min(event.clientX + 14, document.documentElement.clientWidth - width - 8)) + 'px';
  candleTooltip.style.top = Math.max(8, Math.min(event.clientY + 14, window.innerHeight - height - 8)) + 'px';
});
canvas.addEventListener('pointerleave', () => { candleTooltip.hidden = true; });
window.addEventListener('scroll', () => { candleTooltip.hidden = true; }, {passive: true});
