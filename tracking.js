const integratedTracking = new URLSearchParams(location.search).get('session') === 'integrated';
const dialog = document.querySelector('#trackingDialog');
const groups = document.querySelector('#trackingGroups');
const status = document.querySelector('#trackingStatus');
const charts = [];

function element(tag, text) {
  const node = document.createElement(tag);
  node.textContent = text;
  return node;
}

function draw(canvas, stock, origin) {
  const width = canvas.clientWidth, height = canvas.clientHeight;
  if (!width || !height) return;
  const scale = devicePixelRatio || 1;
  canvas.width = width * scale;
  canvas.height = height * scale;
  const ctx = canvas.getContext('2d');
  ctx.scale(scale, scale);
  const valid = stock.bars.filter(Boolean);
  if (!valid.length) return;
  const averages = valid.flatMap(bar => bar.slice(6, 8)).filter(Number.isFinite);
  const high = Math.max(...valid.map(bar => bar[2]), ...averages);
  const low = Math.min(...valid.map(bar => bar[3]), ...averages);
  const volumeMax = Math.max(1, ...valid.map(bar => bar[5]));
  const volumeBottom = height - 19;
  const step = width / stock.slots.length;
  const x = i => (i + .5) * step;
  const y = price => 8 + (high - price) / (high - low || 1) * (height - 52);
  const start = stock.slots.indexOf(origin);
  ctx.fillStyle = 'rgba(28, 155, 104, .18)';
  ctx.fillRect(start * step, 0, step, height - 22);
  stock.bars.forEach((bar, i) => {
    if (!bar) return;
    const [, open, high, low, close, volume] = bar;
    ctx.fillStyle = ctx.strokeStyle = close >= open ? '#d54451' : '#4381d7';
    ctx.beginPath();
    ctx.moveTo(x(i), y(high));
    ctx.lineTo(x(i), y(low));
    ctx.stroke();
    const body = Math.max(2, step * .55);
    ctx.fillRect(x(i) - body / 2, y(Math.max(open, close)), body, Math.max(1, Math.abs(y(open) - y(close))));
    const volumeHeight = volume / volumeMax * 19;
    ctx.globalAlpha = .4;
    ctx.fillRect(x(i) - body / 2, volumeBottom - volumeHeight, body, volumeHeight);
    ctx.globalAlpha = 1;
  });
  for (const [offset, color] of [[6, '#b17a00'], [7, '#b03a94']]) {
    ctx.strokeStyle = color;
    ctx.beginPath();
    let connected = false;
    stock.bars.forEach((bar, i) => {
      const average = bar?.[offset];
      if (!Number.isFinite(average)) {
        connected = false;
        return;
      }
      if (connected) ctx.lineTo(x(i), y(average));
      else ctx.moveTo(x(i), y(average));
      connected = true;
    });
    ctx.stroke();
  }
  ctx.fillStyle = getComputedStyle(canvas).color;
  ctx.font = '10px system-ui';
  ctx.textAlign = 'right';
  for (let i = start; i < stock.slots.length; i++) {
    ctx.fillText((i - start) + '일차', (i + 1) * step - 1, height - 4);
  }
}

const resize = new ResizeObserver(() => charts.forEach(args => draw(...args)));
resize.observe(groups);
document.querySelector('#openTracking').addEventListener('click', async () => {
  const amount150 = document.querySelector('[data-tab="150b"]').getAttribute('aria-selected') === 'true';
  document.querySelector('#trackingTitle').textContent = (amount150 ? '150억봉' : '500억봉') + ' 3거래일 추적 · ' + (integratedTracking ? '통합시장' : '정규장');
  dialog.showModal();
  groups.replaceChildren();
  charts.length = 0;
  status.textContent = '추적 결과를 불러오는 중입니다.';
  try {
    const response = await fetch(integratedTracking ? './integrated/tracking.json' : './tracking.json', {cache:'no-store'});
    if (!response.ok) throw Error();
    const tracking = await response.json();
    const data = amount150 ? tracking.amount150 : tracking;
    if(integratedTracking && data.session!=='integrated') throw Error('시장 자료 불일치');
    status.textContent = data.date + ' 기준 · 초록 배경은 발생일(0일차)입니다. · 미기록은 미탐지와 다릅니다.';
    for (const group of data.groups) {
      const section = element('section', '');
      section.append(element('h3', group.day + '일차 · ' + group.origin.slice(5).replace('-', '/') + ' 발생'));
      const grid = element('div', '');
      grid.className = 'tracking-grid';
      if (!group.stocks.length) grid.append(element('p', group.recorded ? (group.complete?'탐지 종목 없음':'부분 수집 · 확인된 탐지 종목 없음') : '저장된 탐지 기록 없음'));
      for (const stock of group.stocks) {
        const card = element('article', '');
        const canvas = element('canvas', '');
        canvas.setAttribute('role', 'img');
        canvas.setAttribute('aria-label', stock.name + ' 발생일과 이후 일봉, 거래량, 5일·20일 이동평균선');
        const link=element('a',stock.name);link.href='box-levels.html?'+new URLSearchParams({code:stock.code,session:integratedTracking?'integrated':'regular'});
        card.append(link, canvas);
        const base=stock.bars[stock.slots.indexOf(group.origin)]?.[4];
        const line=element('small','');line.textContent=stock.slots.slice(stock.slots.indexOf(group.origin)+1).map((d,i)=>{const close=stock.bars[stock.slots.indexOf(d)]?.[4];return (i+1)+'일 '+(base>0&&close>0?((close/base-1)*100).toFixed(2)+'%':'미확보');}).join(' · ');card.append(line);
        if (!stock.bars.at(-1)) card.append(element('small', '기준일 일봉 미수집'));
        grid.append(card);
        charts.push([canvas, stock, group.origin]);
      }
      section.append(grid);
      groups.append(section);
    }
    if (!data.groups.length) status.textContent = '추적에 필요한 거래일 자료가 아직 없습니다.';
    charts.forEach(args => draw(...args));
  } catch {
    status.textContent = integratedTracking?'통합시장 추적 자료 미확보 · 정규장 자료로 대체하지 않습니다.':'추적 결과를 불러오지 못했습니다.';
  }
});
