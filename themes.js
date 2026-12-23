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
  const groups = [...new Set(source.themes.flatMap(theme => [theme.group, ...(theme.categories || [])]))].sort((a, b) => a.localeCompare(b, 'ko'));
  select.replaceChildren(new Option('전체 대분류', ''), ...groups.map(group => new Option(group, group)));
  select.value = groups.includes(previous) ? previous : '';
}

function renderList() {
  const query = $('query').value.trim().toLowerCase();
  const group = $('category').value;
  const bookmarks = $('themeBookmarks');
  const categories = [...$('category').options].map(option => option.value);
  bookmarks.replaceChildren(...categories.map(value => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = value || '전체';
    button.setAttribute('aria-pressed', String(value === group));
    button.onclick = () => {
      $('category').value = value;
      render();
      [...bookmarks.children].find(item => item.getAttribute('aria-pressed') === 'true')?.focus();
    };
    return button;
  }));
  const items = source.themes.filter(theme => {
    if (group && theme.group !== group && !theme.categories?.includes(group)) return false;
    return !query || [theme.name, theme.group, ...(theme.aliases || []), ...theme.members.flat(),
      ...(theme.processes || []).flatMap(p => [p.stage, p.name, ...p.items.map(x => x.role || "")])]
      .some(text => text.toLowerCase().replace(/\s+/g, '').includes(query.replace(/\s+/g, '')));
  });
  const count = theme => theme.members.filter(([code]) => matches.has(code)).length;
  items.sort((a, b) => count(b) - count(a) || a.name.localeCompare(b.name, 'ko'));
  if (!draft && !items.some(theme => theme.id === selected)) selected = items[0]?.id;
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

function renderCompactMap(theme, pane) {
  const names = new Map(theme.members);
  const base = './theme-charts.html?theme=' + encodeURIComponent(theme.id);
  const header = element('div', '');
  header.className = 'process-head';
  const all = element('a', '전체 차트 ↗');
  all.href = base;
  header.append(element('h3', '세부 테마'), all);
  const list = element('div', '');
  list.className = 'compact-groups';
  pane.append(header, list);
  const q = $('query').value.toLowerCase().replace(/\s+/g, '');
  const hit = label => q && label.toLowerCase().replace(/\s+/g, '').includes(q);
  const covered = new Set();
  function groupRow(id, name, codes) {
    if (!codes.length) return;
    const row = element('div', '');
    row.className = 'compact-group';
    const title = element('a', name + ' ↗');
    title.href = base + '&process=' + encodeURIComponent(id);
    title.title = name + ' 차트 보기';
    if (hit(name)) title.className = 'process-hit';
    const stocks = element('div', '');
    stocks.className = 'compact-stocks';
    codes.sort((a, b) => Number(matches.has(b)) - Number(matches.has(a)));
    for (const code of codes) {
      covered.add(code);
      const notice = theme.notices?.[code];
      const stock = element('a', names.get(code));
      stock.href = title.href + '&stock=' + encodeURIComponent(code);
      stock.title = names.get(code) + ' · ' + code;
      if (hit(names.get(code)) || hit(code)) stock.className = 'process-hit';
      if (notice) {
        stock.append(element('small', ' ' + notice.text));
        stock.title += ' · ' + notice.asOf + ' 기준';
      } else if (matches.has(code)) {
        stock.append(element('strong', ' 500억봉'));
      }
      stocks.append(stock);
    }
    row.append(title, stocks);
    list.append(row);
  }
  for (const p of theme.processes) groupRow(p.id, p.name, p.items.map(x => x.code).filter(c => names.has(c)));
  groupRow('review', '연관 확인 중', [...names.keys()].filter(c => !covered.has(c)));
  const notices = Object.entries(theme.notices || {}).filter(([c]) => names.has(c));
  for (const [code, notice] of notices) {
    const link = element('a', names.get(code) + ' ' + notice.text + ' 안내 · ' + notice.asOf + ' 기준 ↗');
    link.className = 'compact-notice';
    if (/^https:\/\//.test(notice.url)) link.href = notice.url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    pane.append(link);
  }
}

$('toggleCodes').addEventListener('click', () => {
  const show = $('memberTable').hidden;
  $('memberTable').hidden = !show;
  $('toggleCodes').setAttribute('aria-expanded', String(show));
  $('toggleCodes').textContent = show ? '종목코드 접기' : '종목코드 보기';
});

function renderProcesses(theme) {
  const pane = $('processMap');
  pane.replaceChildren();
  const compact = Boolean(theme?.compact && theme.processes?.length && !draft);
  $('toggleCodes').hidden = !compact;
  $('toggleCodes').textContent = '종목코드 보기';
  $('toggleCodes').setAttribute('aria-expanded', 'false');
  $('memberTable').hidden = compact;
  if (compact) return renderCompactMap(theme, pane);
  if (!theme?.processes?.length || draft) return;
  const names = new Map(theme.members);
  const stages = new Map();
  const covered = new Set();
  for (const p of theme.processes) {
    const items = p.items.filter(item => names.has(item.code));
    if (!items.length) continue;
    if (!stages.has(p.stage)) stages.set(p.stage, []);
    stages.get(p.stage).push({...p, items});
    items.forEach(item => covered.add(item.code));
  }
  const waiting = theme.members.filter(([c]) => !covered.has(c));
  const header = element('div', '');
  header.className = 'process-head';
  const all = element('a', '전체 차트 ↗');
  all.href = './theme-charts.html?theme=' + encodeURIComponent(theme.id);
  header.append(element('h3', '원전 사업 단계와 제작 공정'), all);
  pane.append(header, element('p', '종목별 사업과 기술을 기준으로 분류했어요. 사업 참여, 인증, 연구 이력은 개별 프로젝트 수주와 구분해 보세요.'));
  const nav = element('nav', '');
  nav.setAttribute('aria-label', '원전 사업 단계');
  const groups = [];
  function addStage(stage, content) {
    const button = element('button', stage);
    button.type = 'button';
    button.onclick = () => {
      for (const [b, section] of groups) {
        b.setAttribute('aria-pressed', String(b === button));
        if (section) section.hidden = Boolean(content && content !== section);
      }
    };
    button.setAttribute('aria-pressed', String(!content));
    groups.push([button, content]);
    nav.append(button);
  }
  addStage('전체', null);
  pane.append(nav);
  const q = $('query').value.trim().toLowerCase();
  for (const [stage, parts] of stages) {
    const section = element('section', '');
    section.append(element('h4', stage));
    addStage(stage, section);
    for (const p of parts) {
      const row = element('div', '');
      row.className = 'process-line';
      const label = element('a', p.name + ' ↗');
      label.href = all.href + '&process=' + encodeURIComponent(p.id);
      label.title = p.name + ' 차트 보기';
      const details = element('div', '');
      for (const {code, role, sources} of p.items) {
        const item = element('div', '');
        const stock = element('a', names.get(code));
        stock.href = label.href + '&stock=' + encodeURIComponent(code);
        if (q && [names.get(code), code, role, p.name, stage].some(x => x.toLowerCase().includes(q))) item.className = 'process-hit';
        item.append(stock, ' · ' + role);
        sources.forEach((url, i) => {
          if (!/^https:\/\//.test(url)) return;
          const source = element('a', sources.length > 1 ? '근거 ' + (i + 1) : '근거');
          source.href = url;
          source.target = '_blank';
          source.rel = 'noopener noreferrer';
          source.className = 'process-source';
          source.setAttribute('aria-label', names.get(code) + ' ' + source.textContent + ' 새 탭');
          item.append(' ', source);
        });
        details.append(item);
      }
      row.append(label, details);
      section.append(row);
    }
    pane.append(section);
  }
  if (waiting.length) {
    const section = element('section', '');
    const label = element('a', '연관 확인 중 · ' + waiting.length + '종목 ↗');
    label.href = all.href + '&process=review';
    section.append(label, element('p', '기존 테마에 포함된 종목 중 원전 사업의 구체적인 역할을 추가 확인하고 있어요.'), element('div', waiting.map(m => m[1]).join(' · ')));
    addStage('연관 확인 중', section);
    pane.append(section);
  }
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

const pendingKey = '500b-theme-drafts-v1';
let pending = new Map();
try { pending = new Map(JSON.parse(localStorage.getItem(pendingKey) || '[]')); } catch {}

function writePending(next) {
  localStorage.setItem(pendingKey, JSON.stringify([...next]));
  pending = next;
}

function renderPending() {
  $('publish').disabled = !pending.size || Boolean(draft);
  $('publish').textContent = '일괄 반영 (' + pending.size + ')';
  $('pendingThemes').replaceChildren(...[...pending].map(([id, change]) => {
    const row = document.createElement('li');
    const remove = element('button', '임시 저장 삭제');
    remove.type = 'button';
    remove.className = 'text-button';
    remove.disabled = Boolean(draft);
    remove.onclick = () => {
      const next = new Map(pending);
      next.delete(id);
      try { writePending(next); render(); }
      catch { $('themeStatus').textContent = '임시 저장을 변경하지 못했습니다.'; }
    };
    row.append(change.after.name + ' ', remove);
    return row;
  }));
  $('pendingPanel').hidden = !pending.size;
}

function render() {
  renderPending();
  renderList();
  const theme = draft || pending.get(selected)?.after || source.themes.find(item => item.id === selected);
  renderProcesses(theme);
  $('edit').disabled = !theme;
  $('edit').hidden = Boolean(draft);
  for (const id of ['editor', 'save', 'cancel', 'editHeading']) $(id).hidden = !draft;
  if (!theme) {
    $('themeName').textContent = '테마를 선택해 주세요';
    $('themeSummary').textContent = '';
    $('members').replaceChildren();
    return;
  }
  $('themeName').textContent = theme.name;
  $('themeSummary').textContent = theme.membershipPending
    ? theme.group + ' · 확인 ' + theme.members.length + ' / 원본 ' + theme.sourceCount + '종목 · 검토 중'
    : theme.group + ' · 전체 ' + theme.members.length + '종목' +
    (scanDate ? ' · ' + scanDate + ' 기준 500억봉 ' +
      theme.members.filter(([code]) => matches.has(code)).length + '종목' : '');
  renderMembers(theme);

}

$('query').addEventListener('input', render);
$('category').addEventListener('change', render);
$('edit').addEventListener('click', () => {
  draft = structuredClone(pending.get(selected)?.after || source.themes.find(item => item.id === selected));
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
  const base = pending.get(selected)?.before || source.themes.find(theme => theme.id === selected);
  const next = new Map(pending);
  if (JSON.stringify(base) === JSON.stringify(draft)) next.delete(selected);
  else next.set(selected, {before:base, after:draft});
  try {
    writePending(next);
    draft = null;
    render();
    $('themeStatus').textContent = '수정 내용을 확인했습니다. 임시 저장 목록에서 일괄 반영할 수 있습니다.';
  } catch {
    $('themeStatus').textContent = '브라우저에 임시 저장하지 못했습니다. 현재 편집 내용은 열려 있습니다.';
  }
});
$('publish').addEventListener('click', () => {
  if (!pending.size || draft) return;
  $('saveStatus').textContent = '';
  $('authorize').showModal();
});
$('closeDialog').addEventListener('click', () => { if (!saving) $('authorize').close(); });
$('authorize').addEventListener('cancel', event => { if (saving) event.preventDefault(); });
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
    await readSource();
    for (const [id, change] of pending) {
      const current = source.themes.find(theme => theme.id === id);
      if (JSON.stringify(current) !== JSON.stringify(change.before) &&
          JSON.stringify(current) !== JSON.stringify(change.after)) {
        throw Error('원본에서 함께 변경된 테마가 있습니다: ' + change.after.name + '. 임시 저장을 확인해 주세요.');
      }
    }
    const next = { ...source, themes: source.themes.map(theme => pending.get(theme.id)?.after || theme) };
    if (JSON.stringify(next) !== JSON.stringify(source)) {
      const response = await fetch(endpoint, {
        method: 'PUT',
        redirect: 'error',
        headers: { ...accept, 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
        body: JSON.stringify({ branch: 'main', message: 'Update theme membership', sha,
          content: encode(JSON.stringify(next) + '\n') })
      });
      if (response.status === 409 || response.status === 422) {
        throw Error('원본이 변경되었거나 저장을 처리할 수 없습니다. 새 탭에서 최신 원본을 확인해 주세요. 임시 저장 내용은 이 브라우저에 남아 있습니다.');
      }
      if (!response.ok) throw Error('저장에 실패했습니다. 토큰의 저장소 선택과 Contents 쓰기 권한을 확인해 주세요. (' + response.status + ')');
      sha = (await response.json()).content.sha;
    }
    source = next;
    pending = new Map();
    try { writePending(pending); } catch { /* 이미 GitHub에 반영됨 */ }
    draft = null;
    $('authorize').close();
    $('themeStatus').textContent = '임시 저장한 테마를 GitHub에 일괄 반영했습니다.';
    categories();
    render();
  } catch (error) {
    $('saveStatus').textContent = error.message;
  } finally {
    saving = false;
  }
});


const scan = fetch('./latest.json', { cache: 'no-store' }).then(response => response.json())
  .then(data => {
    scanDate = data.date;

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
  selected = source.themes.find(theme => theme.id === new URLSearchParams(location.search).get('theme'))?.id || source.themes.find(theme => theme.members.some(([code]) => matches.has(code)))?.id || source.themes[0]?.id;
  categories();
  render();
  $('themeStatus').textContent = sha ? '' : '배포된 테마 자료를 표시 중입니다. 수정 내용은 임시 저장할 수 있습니다.';
} catch (error) {
  $('themeStatus').textContent = error.message;
}
