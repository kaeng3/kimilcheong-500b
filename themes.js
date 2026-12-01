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
let catalog = [];
let catalogReady = false;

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

function searchStocks() {
  const query = $('stock').value.trim().toLowerCase().replace(/\s+/g, '');
  const results = $('stockResults');
  results.replaceChildren();
  if (!query || !draft) return;
  const byCode = new Map(source.themes.flatMap(theme => theme.members));
  for (const [code, name] of catalog) byCode.set(code, name);
  const found = [...byCode].filter(([code, name]) =>
    name.toLowerCase().replace(/\s+/g, '').includes(query) || code.toLowerCase().startsWith(query));
  found.sort((a, b) => Number(b[1].toLowerCase() === query) -
    Number(a[1].toLowerCase() === query) || a[1].localeCompare(b[1], 'ko'));
  for (const [code, name] of found.slice(0, 12)) {
    const exists = draft.members.some(member => member[0] === code);
    const button = element('button', name + ' · ' + code + (exists ? ' · 이미 포함됨' : ' · 추가'));
    button.type = 'button';
    button.className = 'pick';
    button.disabled = exists;
    button.addEventListener('click', () => {
      if (!draft || draft.members.some(member => member[0] === code)) return;
      draft.members.push([code, name]);
      $('stock').value = '';
      results.replaceChildren();
      $('themeStatus').textContent = name + '을 추가했습니다. 원본에 저장을 눌러 반영하세요.';
      render();
      $('stock').focus();
    });
    results.append(button);
  }
  if (!found.length) results.append(element('p', catalogReady ?
    '검색 결과가 없습니다. 종목명의 일부로 다시 검색해 주세요.' :
    '테마 자료에서 일치하는 종목을 찾지 못했습니다.'));
}

$('stock').addEventListener('input', searchStocks);
fetch('./stocks.json').then(response => {
  if (!response.ok) throw Error('종목 목록을 불러오지 못했습니다.');
  return response.json();
}).then(stocks => {
  catalog = stocks;
  catalogReady = true;
  searchStocks();
}).catch(() => {});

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

function renderMembers(theme) {
  const rows = [...theme.members].sort((a, b) => Number(matches.has(b[0])) - Number(matches.has(a[0])));
  $('members').replaceChildren(...rows.map(([code, name]) => {
    const row = document.createElement('tr');
    row.append(element('td', code), element('td', name), element('td', matches.has(code) ? '500억봉' : '—'));
    if (draft) {
      const cell = document.createElement('td');
      const edit = element('button', '이름 수정');
      edit.className = 'text-button';
      edit.addEventListener('click', () => {
        const updated = window.prompt('표시할 종목명', name)?.trim();
        if (!updated || updated.length > 100) return;
        draft.members = draft.members.map(member => member[0] === code ? [code, updated] : member);
        render();
      });
      const remove = element('button', '제외');
      remove.className = 'button secondary';
      remove.setAttribute('aria-label', name + ' 테마에서 제외');
      remove.addEventListener('click', () => {
        draft.members = draft.members.filter(member => member[0] !== code);
        render();
      });
      cell.append(edit, remove);
      row.append(cell);
    }
    return row;
  }));
}

function render() {
  renderList();
  const theme = draft || source.themes.find(item => item.id === selected);
  $('edit').disabled = !sha || !theme;
  $('edit').hidden = Boolean(draft);
  for (const id of ['editor', 'save', 'cancel', 'editHeading']) $(id).hidden = !draft;
  if (!theme) return;
  $('themeName').textContent = theme.name;
  $('themeSummary').textContent = theme.group + ' · 전체 ' + theme.members.length + '종목' +
    (scanDate ? ' · ' + scanDate + ' 기준 500억봉 ' +
      theme.members.filter(([code]) => matches.has(code)).length + '종목' : '');
  renderMembers(theme);
  showCharts(theme);
}

$('query').addEventListener('input', renderList);
$('category').addEventListener('change', renderList);
$('edit').addEventListener('click', () => {
  draft = structuredClone(source.themes.find(item => item.id === selected));
  $('name').value = draft.name;
  $('group').value = draft.group;
  $('add').reset();
  $('stockResults').replaceChildren();
  render();
});
$('cancel').addEventListener('click', () => {
  draft = null;
  render();
});
$('add').addEventListener('submit', event => {
  event.preventDefault();
  const first = $('stockResults').querySelector('button:not(:disabled)');
  const available = $('stockResults').querySelectorAll('button:not(:disabled)');
  if (!event.isComposing && available.length === 1) first.click();
});
$('save').addEventListener('click', () => {
  draft.name = $('name').value.trim();
  draft.group = $('group').value.trim();
  if (!draft.name || !draft.group) {
    $('themeStatus').textContent = '테마명과 대분류명을 입력해 주세요.';
    return;
  }
  $('saveStatus').textContent = '';
  $('authorize').showModal();
});
$('closeDialog').addEventListener('click', () => $('authorize').close());
$('authorize').addEventListener('close', () => { $('token').value = ''; });
$('confirmSave').addEventListener('submit', async event => {
  event.preventDefault();
  if (saving) return;
  const token = $('token').value.trim();
  $('token').value = '';
  if (!token) return;
  saving = true;
  $('saveStatus').textContent = '저장하는 중입니다.';
  try {
    const current = source.themes.find(item => item.id === selected);
    if (JSON.stringify(current) === JSON.stringify(draft)) {
      $('saveStatus').textContent = '변경된 내용이 없습니다.';
      return;
    }
    const next = { ...source, themes: source.themes.map(theme => theme.id === selected ? draft : theme) };
    const response = await fetch(endpoint, {
      method: 'PUT',
      redirect: 'error',
      headers: { ...accept, 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
      body: JSON.stringify({ branch: 'main', message: 'Update theme membership', sha,
        content: encode(JSON.stringify(next) + '\n') })
    });
    if (response.status === 409 || response.status === 422) {
      throw Error('원본이 변경되었거나 저장을 처리할 수 없습니다. 새 탭에서 최신 원본을 확인해 주세요. 현재 수정 내용은 이 탭에 남아 있습니다.');
    }
    if (!response.ok) throw Error('저장에 실패했습니다. 토큰의 저장소 선택과 Contents 쓰기 권한을 확인해 주세요. (' + response.status + ')');
    sha = (await response.json()).content.sha;
    source = next;
    draft = null;
    $('authorize').close();
    $('themeStatus').textContent = 'GitHub 원본에 저장했습니다.';
    categories();
    render();
  } catch (error) {
    $('saveStatus').textContent = error.message;
  } finally {
    saving = false;
  }
});


const barGroups = new Map();
const currentBars = new Map();
const grid = $('chartGrid');
let chartRequest = 0;
function loadBars(code) {
  const key = code[0];
  if (!'012349'.includes(key)) return Promise.resolve([]);
  if (!barGroups.has(key)) {
    const request = fetch('./theme-bars/' + key + '.txt?v=20261201').then(async response => {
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
function drawCandles(canvas, bars, code) {
  const ctx = canvas.getContext('2d');
  const { width, height } = canvas;
  const range = bars.flatMap(bar => [bar[2], bar[3]]);
  const low = Math.min(...range);
  const high = Math.max(...range);
  const y = price => 8 + (high - price) * (height - 16) / (high - low || 1);
  ctx.clearRect(0, 0, width, height);
  const step = width / bars.length;
  bars.forEach(([date, open, high, low, close], i) => {
    const x = (i + 0.5) * step;
    if (matches.has(code) && date === scanDate) {
      ctx.fillStyle = '#10a87830';
      ctx.fillRect(i * step, 0, step, height);
    }
    ctx.fillStyle = ctx.strokeStyle = close >= open ? '#e26068' : '#5c8fdf';
    ctx.beginPath();
    ctx.moveTo(x, y(high));
    ctx.lineTo(x, y(low));
    ctx.stroke();
    ctx.fillRect(x - step / 4, Math.min(y(open), y(close)), step / 2, Math.max(1, Math.abs(y(close) - y(open))));
  });
}
function showCharts(theme) {
  const request = ++chartRequest;
  grid.hidden = !$('chartView').checked || Boolean(draft);
  $('memberTable').hidden = !grid.hidden;
  if (grid.hidden) return;
  const members = [...theme.members].sort((a, b) => Number(matches.has(b[0])) - Number(matches.has(a[0])));
  grid.replaceChildren();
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
    card.append(info);
    grid.append(card);
    loadBars(code).catch(() => null).then(history => {
      if (request !== chartRequest) return;
      const merged = new Map((history || []).map(bar => [bar[0], bar]));
      for (const bar of currentBars.get(code) || []) merged.set(bar[0], bar);
      const bars = [...merged.values()].sort((a, b) => a[0].localeCompare(b[0])).slice(-30);
      if (!bars.length) {
        info.textContent = history === null ? '일봉을 불러오지 못했습니다.' : '저장된 일봉이 없습니다.';
        return;
      }
      const canvas = document.createElement('canvas');
      canvas.width = 540;
      canvas.height = 190;
      canvas.setAttribute('role', 'img');
      canvas.setAttribute('aria-label', name + ' 일봉 차트');
      card.insertBefore(canvas, info);
      drawCandles(canvas, bars, code);
      const first = bars[0];
      const last = bars.at(-1);
      info.textContent = first[0].slice(5) + ' ~ ' + last[0] + ' · ' + last[4].toLocaleString('ko-KR') + '원';
    });
  }
}
$('chartView').addEventListener('change', () => { if (source) render(); });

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
  selected = source.themes.find(theme => theme.members.some(([code]) => matches.has(code)))?.id || source.themes[0]?.id;
  categories();
  render();
  $('themeStatus').textContent = sha ? '' : '배포된 테마 자료를 표시 중입니다. 원본에 연결되면 수정할 수 있습니다.';
} catch (error) {
  $('themeStatus').textContent = error.message;
}
