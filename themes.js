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
        $('code').value = code;
        $('stock').value = name;
        $('stock').focus();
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
}

$('query').addEventListener('input', renderList);
$('category').addEventListener('change', renderList);
$('edit').addEventListener('click', () => {
  draft = structuredClone(source.themes.find(item => item.id === selected));
  $('name').value = draft.name;
  $('group').value = draft.group;
  $('add').reset();
  render();
});
$('cancel').addEventListener('click', () => {
  draft = null;
  render();
});
$('add').addEventListener('submit', event => {
  event.preventDefault();
  const code = $('code').value.trim().toUpperCase();
  const name = $('stock').value.trim();
  if (!/^[A-Z0-9]{6}$/.test(code) || !name) {
    $('themeStatus').textContent = '6자리 종목코드와 종목명을 입력해 주세요.';
    return;
  }
  const index = draft.members.findIndex(member => member[0] === code);
  if (index < 0) draft.members.push([code, name]);
  else draft.members[index] = [code, name];
  $('add').reset();
  render();
});
$('save').addEventListener('click', () => {
  if ($('code').value.trim() || $('stock').value.trim()) {
    $('themeStatus').textContent = '입력한 종목은 구성종목 추가·수정을 먼저 눌러 주세요.';
    return;
  }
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
  selected = source.themes.find(theme => theme.members.some(([code]) => matches.has(code)))?.id || source.themes[0]?.id;
  categories();
  render();
  $('themeStatus').textContent = sha ? '' : '배포된 테마 자료를 표시 중입니다. 원본에 연결되면 수정할 수 있습니다.';
} catch (error) {
  $('themeStatus').textContent = error.message;
}
