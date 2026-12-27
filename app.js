import {loadDailyNews} from './daily-news.js';
import {integrated,marketPath} from './market-mode.js?v=5';
import { chartDateNote, compareBars, loadBars, loadChartIndex, loadRollingHistory, mergeBars, resetChartData } from './chart-similarity.js?v=20261217-session';
import {boxPrices, evaluate, evaluate150} from './engine.js?v=20261205-ticks';
const $ = id => document.getElementById(id);
const fmt = n => Number.isFinite(n) ? n.toLocaleString('ko-KR') : '—';
const amount = n => Number.isFinite(n) ? (n/1e8).toLocaleString('ko-KR',{maximumFractionDigits:1}) : '—';
const percent = (a,b) => Number.isFinite(a)&&b>0 ? (a/b-1)*100 : NaN;
const pct = n => Number.isFinite(n) ? `${n>=0?'+':''}${n.toFixed(2)}%` : '—';
const esc = s => String(s ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const marketName = s => s==='KOSPI'?'코스피':s==='KOSDAQ'?'코스닥':s||'—';
let data = null, tab = new URLSearchParams(location.search).get('tab') === '150b' ? '150b' : 'match', selected = null, visible = [];
const statusNames = {amount150:'150B',match:'500억봉',rejected:'조건 미충족',unresolved:'미확인'};
const letters = ['B','A','C','D'];
const activeGates = new Set();
const gateButtons = document.querySelectorAll('[data-gate-filter]');
const notice = (text,error=false) => { $('notice').hidden = !text; $('notice').textContent=text; $('notice').classList.toggle('error',error); };

let dailyNewsSummaries = {};
loadDailyNews().then(value=>{dailyNewsSummaries=value;if(data)render();});
function newsRow(r) {
  const entry=dailyNewsSummaries[r.date]?.[r.code];
  if (!entry) return '';
  const [label,summary,source]=entry;
  return `<tr class="stock-news-row ${r.code===selected?'news-selected':''}"><td colspan="7"><div class="stock-news-line"><span class="stock-news-badge ${label==='미확인'?'news-unknown':''}">${esc(label)}</span><span>${esc(summary)}</span>${source?`<a href="${esc(source)}" target="_blank" rel="noopener noreferrer">근거 ↗</a>`:""}</div></td></tr>`;
}
let data150;
function setData(next) {
  if (!Array.isArray(next.rows) || !/^\d{4}-\d{2}-\d{2}$/.test(next.date)) throw Error('결과 데이터 형식이 올바르지 않습니다.');
  data = {...next, rows:next.rows.map(evaluate)};
  selected = null;
  const matches=data.rows.filter(r=>r.status==='match').length;
  $('matchCount').textContent=fmt(matches);
  $('universeCount').textContent=fmt(data.universe); $('dataDate').textContent=data.date.replaceAll('-','.');
  const when = new Date(data.as_of);
  $('updateTime').textContent = Number.isFinite(+when) ? `${new Intl.DateTimeFormat('ko-KR',{hour:'2-digit',minute:'2-digit',hour12:false,timeZone:'Asia/Seoul'}).format(when)} KST 저장된 결과` : '수집 시각 미확인';
  $('sessionBadge').textContent=data.provisional?'장중 · 잠정 결과':integrated?'통합시장 · 마감 후 조회':'KRX 정규장 · 마감 후';
  $('tabMatch').textContent=matches; $('tabAll').textContent=data.rows.length;
  $('tabUnresolved').textContent=data.rows.filter(r=>r.status==='unresolved').length;
  $('sourceText').textContent=`${data.source} / ${data.basis}`;
  const messages=[];
  if (data.provisional) messages.push('장중에는 가격과 거래대금이 변하므로 판정이 달라질 수 있습니다.');
  if (!data.complete) messages.push(`일부 자료가 미확인입니다. 전체 결과로 단정하지 마세요.${data.stale?` 기준일 시세 미수신 ${fmt(data.stale)}종목.`:''}`);
  if (Date.now()- +when>36*3600*1000) messages.push(`마지막 저장 결과(${data.date})입니다. 최신 거래일 여부를 확인해 주세요.`);
  if (data.errors?.length) messages.push(data.errors.slice(0,2).join(' · '));
  notice(messages.join(' '));
  $('loading').hidden=true;
  render();
}
let classifiedCodes;
let classificationError = false;
function render() {
  if (!data) return;
  const mode150 = tab === '150b';
  const pool150 = activeGates.size ? data150?.candidateRows : data150?.rows;
  const pool = mode150 ? pool150 || [] : data.rows;
  $('conditions500').setAttribute('aria-label', mode150 ? '150B 조건식' : '500억봉 조건식');
  $('turnoverCondition').textContent = mode150 ? '150억 원 이상 · 500억 원 미만' : '500억원 이상';
  $('nav500').setAttribute('aria-current', mode150 ? 'false' : 'page');
  $('nav150').setAttribute('aria-current', mode150 ? 'page' : 'false');
  $('scannerEyebrow').textContent = '거래대금과 가격, 네 가지 조건';
  $('scannerTitle').textContent = mode150 ? '150억봉' : '500억봉';
  $('scannerIntro').textContent = mode150 ? '거래대금과 가격 네 가지 조건을 충족한 종목을 확인하세요.' : '강한 거래가 남긴 봉을 찾고, 판정 근거를 확인하세요.';
  $('matchLabel').textContent = mode150 ? '150억봉 탐지' : '500억봉 탐지';
  $('matchBasis').textContent = '네 가지 조건을 모두 충족';
  $('candidateCount').textContent = fmt(mode150 ? data150?.candidates : data.candidates);
  $('candidateBasis').textContent = mode150 ? '150억원 이상 · 500억원 미만' : '500억원 전후 후보 일봉 대조';
  $('matchCount').textContent = mode150 ? fmt(data150?.rows.length) : $('tabMatch').textContent;
  const timestamp = mode150 ? data150 : data;
  $('dataDate').textContent = timestamp?.date.replaceAll('-', '.') || '—';
  const time = new Date(timestamp?.as_of);
  $('updateTime').textContent = Number.isFinite(+time) ? new Intl.DateTimeFormat('ko-KR', {
    hour:'2-digit', minute:'2-digit', hour12:false, timeZone:'Asia/Seoul',
  }).format(time) + ' KST 저장된 결과' : '수집 시각 미확인';
  $('tab150').textContent = data150 ? data150.rows.length : '—';
  document.querySelectorAll('[data-tab]').forEach(button => {
    button.classList.toggle('active', button.dataset.tab === tab);
    button.setAttribute('aria-selected', String(button.dataset.tab === tab));
  });
  const gateIndices = [...activeGates].map(letter => letters.indexOf(letter));
  const gateLabel = letters.filter(letter => activeGates.has(letter)).join(' + ');
  gateButtons.forEach(button => {
    button.setAttribute('aria-pressed', String(activeGates.has(button.dataset.gateFilter)));
  });
  const query=$('search').value.trim().toLowerCase(), market=$('market').value;
  visible=pool.filter(r=>(mode150||tab==='all'||r.status===tab)&&gateIndices.every(index => r.gates?.[index] === true)&&(market==='all'||r.market===market)&&(!query||r.name.toLowerCase().includes(query)||r.code.toLowerCase().includes(query)));
  const themeFilter = $('themeFilter');
  themeFilter.disabled = !classifiedCodes;
  if (classifiedCodes) {
    const count = visible.filter(row => !classifiedCodes.has(row.code)).length;
    themeFilter.options[1].textContent = `테마 미분류 (${count})`;
    if (themeFilter.value === 'unclassified') visible = visible.filter(row => !classifiedCodes.has(row.code));
  } else {
    themeFilter.options[1].textContent = classificationError ? '테마 조회 실패' : '테마 확인 중';
  }
  const sort=$('sort').value;
  visible.sort((a,b)=>sort==='name'?a.name.localeCompare(b.name,'ko'):sort==='rise'?(percent(b.close,b.open)||0)-(percent(a.close,a.open)||0):(b.value||0)-(a.value||0));
  if (!visible.some(r=>r.code===selected)) selected=visible[0]?.code || null;
  $('rows').innerHTML=visible.map(r=>{
    const rise=percent(r.close,r.open);
    return `<tr tabindex="0" data-code="${esc(r.code)}" aria-label="${esc(r.name)} 상세 보기" aria-selected="${r.code===selected}" class="${r.code===selected?'selected':''}"><td><span class="stock-name">${esc(r.name)}</span><div class="stock-meta">${esc(r.code)} · ${esc(marketName(r.market))}</div></td><td class="num">${fmt(r.close)}</td><td class="num ${rise>=0?'up':'down'}">${pct(rise)}</td><td class="num">${amount(r.value)}<small>억</small></td><td><div class="gate-dots">${letters.map((k,i)=>`<span class="gate-dot ${r.gates?(r.gates[i]?'pass':'fail'):''}" title="${k}: ${r.gates?(r.gates[i]?'충족':'미충족'):'미확인'}">${k}</span>`).join('')}</div></td><td><span class="status ${r.status}">${statusNames[r.status]}</span></td><td><button type="button" class="button secondary" style="padding:5px 9px" data-stock-themes aria-label="${esc(r.name)} 테마">${classifiedCodes && !classifiedCodes.has(r.code) ? "테마 미분류" : "테마"}</button> <a class="button secondary" style="padding:5px 9px" data-watch-add href="watchlist.html?code=${encodeURIComponent(r.code)}" aria-label="${esc(r.name)} 관심종목 추가">관심 추가</a></td></tr>${newsRow(r)}`;
  }).join('');
  $('empty').hidden=visible.length>0;
  $('emptyText').textContent=tab==='match'&&!data.rows.some(r=>r.status==='match')?'기준일의 확인된 후보 중 네 조건을 모두 충족한 종목이 없습니다.':'검색어 또는 시장 필터를 확인해 주세요.';
  if (classifiedCodes && themeFilter.value === 'unclassified' && !visible.length) {
    $('emptyText').textContent = '현재 검색 조건에 테마 미분류 종목이 없습니다.';
  }
  if (mode150) {
    if (themeFilter.value !== 'unclassified' || !classifiedCodes) $('emptyText').textContent = !data150 ? '150B 자료를 확인하는 중이거나 아직 수집되지 않았습니다.' :
      '조건에 맞는 종목이 없거나 검색 결과가 없습니다.';
    $('rowCount').textContent = data150 ? data150.date + ' · 거래대금 150억 이상 ~ 500억 미만 · ' +
      (gateLabel ? gateLabel + ' 충족 · ' : '') + fmt(visible.length) + '종목 표시' + (data150.partial || data150.unresolved ? ' · 일부 자료 미확인' : '') : '거래대금 150억 이상 ~ 500억 미만';
    detail();
    return;
  }
  if (gateLabel && !visible.length) $('emptyText').textContent = '선택한 필터를 충족하는 후보가 없습니다.';
  $('rowCount').textContent = (gateLabel ? gateLabel + ' 충족 · ' : '') +
    `${fmt(visible.length)}종목 표시 / ${fmt(data.rows.length)}후보`;
  detail();
}
function detail() {
  const r=visible.find(r=>r.code===selected);
  $('detailPanel').hidden = $('similarPanel').hidden = !r;
  if (!r) { similarityRequest++; return; }
  $('detailName').textContent=r.name; $('detailMeta').textContent=`${r.code} · ${marketName(r.market)} · ${r.date}`;
  $('detailStatus').textContent=statusNames[r.status]; $('detailStatus').className=`status ${r.status}`;
  $('detailPrice').textContent=`${fmt(r.close)}원`;
  const change=percent(r.close,r.previous_close);
  $('detailChange').textContent=`${pct(change)} 전일 대비`; $('detailChange').className=change>=0?'up':'down';
  $('ohlc').innerHTML=[['시가',r.open],['고가',r.high],['저가',r.low],['전일 종가',r.previous_close]].map(([k,v])=>`<div><span>${k}</span><b>${fmt(v)}</b></div>`).join('');
  $('detailWarning').hidden=!r.warning; $('detailWarning').textContent=r.warning||'';
  $('stockLink').href=`https://m.stock.naver.com/domestic/stock/${encodeURIComponent(r.code)}/total`;
  chart(r);
  void enrichChart(r);
  void renderSimilar(r);
}
let savedAnchors;
// The scanner has already cross-checked this KRX candle and reference close.
// A rolling history may include a different session; do not overwrite a verified KRX snapshot with it.
function selectChartBars(stock, historical) {
  const history = (historical || []).filter(bar => bar[0] <= stock.date);
  const snapshot = (stock.bars || []).filter(bar => bar[0] <= stock.date);
  const latest = snapshot.at(-1);
  const prior = snapshot.at(-2);
  const verifiedKRX = !integrated && stock.status !== 'unresolved' &&
    latest?.[0] === stock.date && latest[4] === stock.close &&
    latest[1] === stock.open && latest[2] === stock.high && latest[3] === stock.low &&
    prior?.[4] === stock.previous_close && Number.isFinite(stock.previous_close) && stock.previous_close > 0;
  const byDate = new Map(history.map(bar => [bar[0], bar]));
  const conflict = verifiedKRX && snapshot.some(bar => {
    const historicalBar = byDate.get(bar[0]);
    return historicalBar && bar.slice(1,6).some((value,i) => value !== historicalBar[i+1]);
  });
  // For a conflicting series, recompute only supported MAs from the verified candles.
  // Never splice unverified prior market candles into a verified KRX 60-day chart.
  return {bars: conflict ? mergeBars(snapshot) : mergeBars(history, snapshot), verifiedKRX, conflict};
}
async function enrichChart(stock) {
  const history = await loadRollingHistory(stock.code);
  const index = await loadChartIndex();
  const historical = history?.bars?.length ? history.bars : await loadBars(stock.code).catch(() => []);
  const {bars, verifiedKRX, conflict} = selectChartBars(stock, historical);
  const last = bars.at(-1);
  const chartDate = last?.[0] || stock.date;
  const close = verifiedKRX ? stock.close : (last?.[4] ?? stock.close);
  let anchor = history?.anchor;
  if (!integrated && (!anchor || anchor[2] > chartDate)) {
    savedAnchors ??= fetch(marketPath('./box-anchors.json')).then(response => response.ok ? response.json() : {}).catch(() => ({}));
    anchor = (await savedAnchors)[stock.code];
  }
  if (visible.find(row => row.code === selected) !== stock) return;
  $('detailMeta').textContent = `${stock.code} · ${marketName(stock.market)} · ${chartDate} 일봉` +
    chartDateNote(index, stock.code, last?.[0] || '');
  if (last) {
    const previousClose = verifiedKRX ? stock.previous_close : (bars.at(-2)?.[4] ?? stock.previous_close);
    const change = percent(close, previousClose);
    $('detailPrice').textContent = `${fmt(close)}원`;
    $('detailChange').textContent = `${pct(change)} 전일 대비`;
    $('detailChange').className = change >= 0 ? 'up' : 'down';
    const values = verifiedKRX ? [stock.open, stock.high, stock.low, previousClose] : [last[1], last[2], last[3], previousClose];
    $('ohlc').querySelectorAll('b').forEach((node, i) => { node.textContent = fmt(values[i]); });
  }
  if (conflict) {
    $('detailWarning').hidden = false;
    $('detailWarning').textContent = [stock.warning, '박스 원자료와 정규장 검증 일봉이 달라 검증된 KRX 일봉만 표시합니다. 120일선·박스 지지저항은 대조 전 보류합니다.'].filter(Boolean).join(' · ');
  }
  chart({...stock, close, bars}, !conflict && anchor?.[2] <= chartDate ? anchor[0] : undefined);
}

const averageLines = [
  [5, '#b17a00'], [20, '#b03a94'], [60, '#008a91'], [120, '#8061d0'],
];
function chart(r, anchor) {
  const bars = chartBars(r.bars);
  document.querySelector('.chart-heading > span').textContent=`일봉 · ${bars.at(-1)?.[0] || r.date} 기준 · 최근 ${bars.length}거래일`;
  const allLevels = boxPrices(anchor);
  const close = r.close;
  const levels = [
    ...allLevels.filter(price => price < close).slice(-3).map(price => [price, '#009778', '지지']),
    ...allLevels.filter(price => price === close).map(price => [price, '#a97926', '종가 도달']),
    ...allLevels.filter(price => price > close).slice(0, 2).map(price => [price, 'var(--up)', '저항']),
  ];
  $('chart').innerHTML = candleChart(r.name, bars, true, levels);
  const legend = averageLines.filter(([, colour], i) => bars.some(bar => Number.isFinite(bar[i + 6])))
    .map(([period, colour]) => `<span style="color:${colour}">${period}일선</span>`);
  if (levels.length) legend.push('<span style="color:#009778">━ 지지</span>','<span class="up">━ 저항</span>');
  $('mainChartLegend').innerHTML = legend.join(' ');
}
function chartBars(rows) {
  return (rows||[]).filter(b=>Array.isArray(b)&&b.length>=6&&b.slice(1,6).every(Number.isFinite)&&b[1]>0&&b[3]>0&&b[2]>=Math.max(b[1],b[4])&&b[3]<=Math.min(b[1],b[4])).slice(-60);
}
function candleChart(name, bars, wide = false, levels = []) {
  if (!bars.length) return '<div class="no-chart">이 결과에는 차트 이력이 없습니다.</div>';
  const w=wide?620:350, h=wide?265:190, pad=7, right=wide?85:52, bottom=25, priceHeight=h-65;
  const overlays = wide ? [...levels.map(([price]) => price), ...bars.flatMap(bar => bar.slice(6,10)).filter(Number.isFinite)] : [];
  let lo=Math.min(...bars.map(b=>b[3]), ...overlays), hi=Math.max(...bars.map(b=>b[2]), ...overlays);const range=(hi-lo)||hi*.1;lo-=range*.08;hi+=range*.08;
  const y=v=>pad+(hi-v)/(hi-lo)*(priceHeight-pad),step=(w-right-pad)/bars.length,candle=Math.max(1,step*.6),maxV=Math.max(...bars.map(b=>b[5]),1);
  let svg=`<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(name)} 최근 일봉 차트"><title>${esc(name)} ${bars[0][0]}부터 ${bars.at(-1)[0]}까지</title>`;
  for(let i=0;i<3;i++){const v=lo+(hi-lo)*i/2,py=y(v);svg+=`<line x1="${pad}" y1="${py}" x2="${w-right+2}" y2="${py}" stroke="var(--border)" stroke-dasharray="2 4"/><text x="${wide ? w-3 : w-right+9}" text-anchor="${wide ? 'end' : 'start'}" y="${py+3}" font-size="8" fill="var(--dim)">${fmt(Math.round(v))}</text>`;}
  bars.forEach((b,i)=>{const x=pad+step*(i+.5),color=b[4]>=b[1]?'var(--up)':'var(--down)',bodyY=Math.min(y(b[1]),y(b[4])),bodyH=Math.max(1,Math.abs(y(b[1])-y(b[4])));svg+=`<g><title>${esc(b[0])} 시가 ${fmt(b[1])} 고가 ${fmt(b[2])} 저가 ${fmt(b[3])} 종가 ${fmt(b[4])}</title><line x1="${x}" x2="${x}" y1="${y(b[2])}" y2="${y(b[3])}" stroke="${color}"/><rect x="${x-candle/2}" y="${bodyY}" width="${candle}" height="${bodyH}" fill="${color}"/><rect x="${x-candle/2}" y="${h-bottom- b[5]/maxV*28}" width="${candle}" height="${b[5]/maxV*28}" fill="${color}" opacity=".35"/></g>`;});
  if (wide) {
    averageLines.forEach(([period, colour], index) => {
      let connected = false;
      let path = '';
      bars.forEach((bar, i) => {
        const value = bar[index + 6];
        if (!Number.isFinite(value)) { connected = false; return; }
        path += (connected ? 'L' : 'M') + (pad + step * (i + .5)) + ',' + y(value);
        connected = true;
      });
      if (path) svg += `<path data-average="${period}" d="${path}" stroke="${colour}" stroke-width="1.3" fill="none"/>`;
    });
    let labelY = 0;
    for (const [price, colour, label] of [...levels].sort((a,b) => b[0] - a[0])) {
      const pos = y(price);
      labelY = Math.max(pos + 3, labelY + 11);
      const priceLabel = price.toLocaleString('ko-KR', {maximumFractionDigits:4});
      svg += `<g data-level="${label}"><title>${label} ${priceLabel}원</title><line x1="${pad}" y1="${pos}" x2="${w-right}" y2="${pos}" stroke="${colour}" stroke-dasharray="5 3"/><text x="${w-right+5}" y="${labelY}" fill="${colour}" font-size="8">${priceLabel}</text></g>`;
    }
  }
  svg+=`<text x="${pad}" y="${h-5}" font-size="8" fill="var(--dim)">${esc(bars[0][0].slice(5).replace('-','.'))}</text><text x="${w-right}" y="${h-5}" text-anchor="end" font-size="8" fill="var(--dim)">${esc(bars.at(-1)[0].slice(5).replace('-','.'))}</text></svg>`;
  return svg;
}
async function refresh() {
  resetChartData();
  try {
    const response=await fetch(marketPath(`./latest.json?t=${Date.now()}`),{cache:'no-store'});
    if (!response.ok) throw Error(integrated?'통합시장 수집 자료 아직 미확보 (정규장으로 대체하지 않습니다).':'저장된 결과를 가져오지 못했습니다.');
    const next=await response.json();setData(next);
    try {
      const amountResponse = await fetch(marketPath('./150b.json'), {cache:'no-cache'});
      if (!amountResponse.ok) throw Error();
      const result = await amountResponse.json();
      const candidateRows = result.rows.map(evaluate150)
        .filter(row => row.gates?.[0] && row.status !== 'unresolved')
        .map(row => row.status === 'match' ? {...row, status:'amount150'} : row);
      data150 = {...result, candidates: result.rows.length, candidateRows,
        rows: candidateRows.filter(row => row.status === 'amount150')};
    } catch { data150 = undefined; }
    render();
    try { const status=await fetch(marketPath(`./update-status.json?t=${Date.now()}`),{cache:'no-store'}).then(r=>r.ok?r.json():null);if(status&&status.ok===false) notice(`최근 수집이 실패하여 ${data.date}의 마지막 정상 결과를 표시합니다. ${status.error||''}`); }catch{}
  } catch(e) { $('loading').hidden=true;notice(`${e.message} 잠시 후 다시 시도해 주세요.`,true);if(!data){$('empty').hidden=false;$('emptyText').textContent='데이터를 불러오지 못했습니다. 다시 새로고침해 주세요.';} }

}
let themeData;
let similarityRequest = 0;
function loadThemes() {
  themeData ??= fetch('https://api.github.com/repos/kaeng3/kimilcheong-500b/contents/themes.json', {
      headers: {Accept: 'application/vnd.github.raw+json'}
    }).then(response => {
      if (!response.ok) throw Error('원본 조회 실패');
      return response.json();
    }).catch(async () => {
      const response = await fetch('./themes.json', {cache:'no-cache'});
      if (!response.ok) throw Error('테마 자료 조회 실패');
      return response.json();
    }).then(data => ({
      ...data,
      // 검토 대기 종목끼리 유사 차트를 추천하거나 확정 테마로 집계하지 않는다.
      themes: data.themes.filter(t => t.group !== '미분류')
    })).catch(error => {
      themeData = undefined;
      throw error;
    });
  return themeData;
}

async function renderSimilar(stock) {
  const request = ++similarityRequest;
  const list = $('similarList');
  const status = $('similarStatus');
  list.replaceChildren();
  status.textContent = '같은 테마의 일봉을 비교하는 중입니다.';
  try {
    const { themes } = await loadThemes();
    const candidates = new Map();
    for (const theme of themes.filter(theme => theme.members.some(([code]) => code === stock.code))) {
      for (const [code, name] of theme.members) {
        if (code !== stock.code && !candidates.has(code)) candidates.set(code, {code, name, theme});
      }
    }
    const rows = async code => {
      const history = await loadBars(code).catch(() => []);
      const snapshot = data.rows.find(row => row.code === code && row.bars?.length) ||
        data150?.rows.find(row => row.code === code && row.bars?.length);
      return snapshot ? selectChartBars(snapshot, history).bars : mergeBars(history);
    };
    const reference = await rows(stock.code);
    const dates = new Set(reference.slice(-20).map(bar => bar[0]));
    const scored = await Promise.all([...candidates.values()].map(async entry => {
      const bars = await rows(entry.code);
      return {...entry, bars, score: compareBars(reference, bars)};
    }));
    if (request !== similarityRequest || selected !== stock.code) return;
    const top = scored.filter(entry => entry.score)
      .sort((a,b) => b.score.total - a.score.total || a.code.localeCompare(b.code)).slice(0, 3);
    status.textContent = top.length ? '최근 20거래일 · 가격 70% · 거래량 30%' :
      candidates.size ? '비교 가능한 일봉이 부족합니다.' : '같은 테마에 비교할 종목이 없습니다.';
    for (const entry of top) {
      const item = document.createElement('li');
      const link = document.createElement('a');
      link.href = './theme-charts.html?' + new URLSearchParams({theme:entry.theme.id, stock:entry.code});
      link.textContent = entry.name + ' · ' + entry.score.total.toFixed(1) + '점';
      const label = document.createElement('small');
      label.textContent = entry.theme.name + ' · ' + entry.code;
      const bars = entry.bars.filter(bar => dates.has(bar[0]));
      const chart = document.createElement('div');
      chart.className = 'chart';
      chart.innerHTML = candleChart(entry.name, chartBars(bars));
      link.append(label, chart);
      item.append(link);
      list.append(item);
    }
  } catch {
    if (request === similarityRequest) status.textContent = '유사 차트 자료를 불러오지 못했습니다.';
  }
}
let themeRequest = 0;
async function openStockThemes(code) {
  const request = ++themeRequest;
  const dialog = $('stockThemes');
  const status = $('stockThemesStatus');
  const list = $('stockThemesList');
  const stock = visible.find(row => row.code === code);
  $('stockThemesTitle').textContent = (stock?.name || code) + ' 테마';
  list.replaceChildren();
  status.textContent = '소속 테마를 불러오는 중입니다.';
  dialog.showModal();
  try {
    const {themes} = await loadThemes();
    if (request !== themeRequest || !dialog.open) return;
    const memberships = themes.filter(theme => theme.members.some(([memberCode]) => memberCode === code));
    status.textContent = memberships.length ? '테마를 선택하면 구성종목 차트를 볼 수 있습니다.' : '등록된 테마가 없습니다.';
    for (const theme of memberships) {
      const link = document.createElement('a');
      link.className = 'button secondary';
      link.textContent = theme.name + ' · ' + theme.group;
      link.href = './theme-charts.html?' + new URLSearchParams({theme:theme.id, stock:code});
      list.append(link);
    }
  } catch {
    if (request === themeRequest && dialog.open) status.textContent = '테마를 불러오지 못했습니다. 창을 닫고 다시 시도해 주세요.';
  }
}
function refreshClassification() {
  void loadThemes().then(({themes}) => {
    classifiedCodes = new Set(themes.flatMap(theme => theme.members.map(([code]) => code)));
    classificationError = false;
    render();
  }).catch(() => {
    classificationError = true;
    render();
  });
}
for(const id of ['search','market','sort','themeFilter']) $(id).addEventListener(id==='search'?'input':'change',render);
gateButtons.forEach(button => button.addEventListener('click', () => {
  const letter = button.dataset.gateFilter;
  if (activeGates.has(letter)) activeGates.delete(letter);
  else activeGates.add(letter);
  if (tab !== '150b') tab = 'all';
  render();
}));
document.querySelectorAll('[data-tab]').forEach(button => button.addEventListener('click', () => {
  if (tab !== button.dataset.tab) activeGates.clear();
  tab = button.dataset.tab;
  render();
}));
$('rows').addEventListener('click',e=>{if(e.target.closest('[data-watch-add]'))return;const tr=e.target.closest('tr[data-code]');if(e.target.closest('[data-stock-themes]') && tr){openStockThemes(tr.dataset.code);return;}if(tr){selected=tr.dataset.code;render();}});
$('rows').addEventListener('keydown',e=>{if(e.target.matches('tr[data-code]') && (e.key==='Enter'||e.key===' ')){const tr=e.target.closest('tr[data-code]');if(tr){e.preventDefault();selected=tr.dataset.code;render();}}});
try{if(localStorage.getItem('500b-theme')==='light')document.body.classList.add('light');}catch{}
$('theme').addEventListener('click',()=>{document.body.classList.toggle('light');try{localStorage.setItem('500b-theme',document.body.classList.contains('light')?'light':'dark');}catch{}});
refreshClassification();
refresh();
