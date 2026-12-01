import {evaluate, parseCSV} from './engine.js';
const $ = id => document.getElementById(id);
const fmt = n => Number.isFinite(n) ? n.toLocaleString('ko-KR') : '—';
const amount = n => Number.isFinite(n) ? (n/1e8).toLocaleString('ko-KR',{maximumFractionDigits:1}) : '—';
const percent = (a,b) => Number.isFinite(a)&&b>0 ? (a/b-1)*100 : NaN;
const pct = n => Number.isFinite(n) ? `${n>=0?'+':''}${n.toFixed(2)}%` : '—';
const esc = s => String(s ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const marketName = s => s==='KOSPI'?'코스피':s==='KOSDAQ'?'코스닥':s||'—';
let data = null, tab = 'match', selected = null, visible = [];
const statusNames = {match:'500억봉',rejected:'조건 미충족',unresolved:'미확인'};
const letters = ['B','A','C','D'];
const notice = (text,error=false) => { $('notice').hidden = !text; $('notice').textContent=text; $('notice').classList.toggle('error',error); };

function setData(next, imported=false) {
  if (!Array.isArray(next.rows) || !/^\d{4}-\d{2}-\d{2}$/.test(next.date)) throw Error('결과 데이터 형식이 올바르지 않습니다.');
  data = {...next, rows:next.rows.map(evaluate)};
  data.imported = imported;
  selected = null;
  const matches=data.rows.filter(r=>r.status==='match').length;
  $('matchCount').textContent=fmt(matches); $('candidateCount').textContent=fmt(data.candidates);
  $('universeCount').textContent=fmt(data.universe); $('dataDate').textContent=data.date.replaceAll('-','.');
  const when = new Date(data.as_of);
  $('updateTime').textContent = Number.isFinite(+when) ? `${new Intl.DateTimeFormat('ko-KR',{hour:'2-digit',minute:'2-digit',hour12:false,timeZone:'Asia/Seoul'}).format(when)} KST ${imported?'직접 판정':'저장된 결과'}` : '수집 시각 미확인';
  $('sessionBadge').textContent=imported?'CSV 직접 판정':data.provisional?'장중 · 잠정 결과':'공개 시세 · 마감 후';
  $('tabMatch').textContent=matches; $('tabAll').textContent=data.rows.length;
  $('tabUnresolved').textContent=data.rows.filter(r=>r.status==='unresolved').length;
  $('sourceText').textContent=imported?'사용자가 선택한 CSV · 브라우저에서 계산':`${data.source} / ${data.basis}`;
  const messages=[];
  if (imported) messages.push('CSV 파일의 가격·거래대금으로 직접 계산한 결과입니다. 제공처·거래 세션은 검증하지 않았습니다.');
  else {
    if (data.provisional) messages.push('장중에는 가격과 거래대금이 변하므로 판정이 달라질 수 있습니다.');
    if (!data.complete) messages.push(`일부 자료가 미확인입니다. 전체 결과로 단정하지 마세요.${data.stale?` 기준일 시세 미수신 ${fmt(data.stale)}종목.`:''}`);
    if (Date.now()- +when>36*3600*1000) messages.push(`마지막 저장 결과(${data.date})입니다. 최신 거래일 여부를 확인해 주세요.`);
    if (data.errors?.length) messages.push(data.errors.slice(0,2).join(' · '));
  }
  notice(messages.join(' '));
  $('loading').hidden=true;
  render();
}
function render() {
  if (!data) return;
  const query=$('search').value.trim().toLowerCase(), market=$('market').value;
  visible=data.rows.filter(r=>(tab==='all'||r.status===tab)&&(market==='all'||r.market===market)&&(!query||r.name.toLowerCase().includes(query)||r.code.toLowerCase().includes(query)));
  const sort=$('sort').value;
  visible.sort((a,b)=>sort==='name'?a.name.localeCompare(b.name,'ko'):sort==='rise'?(percent(b.close,b.open)||0)-(percent(a.close,a.open)||0):(b.value||0)-(a.value||0));
  if (!visible.some(r=>r.code===selected)) selected=visible[0]?.code || null;
  $('rows').innerHTML=visible.map(r=>{
    const rise=percent(r.close,r.open);
    return `<tr tabindex="0" data-code="${esc(r.code)}" aria-label="${esc(r.name)} 상세 보기" aria-selected="${r.code===selected}" class="${r.code===selected?'selected':''}"><td><span class="stock-name">${esc(r.name)}</span><div class="stock-meta">${esc(r.code)} · ${esc(marketName(r.market))}</div></td><td class="num">${fmt(r.close)}</td><td class="num ${rise>=0?'up':'down'}">${pct(rise)}</td><td class="num">${amount(r.value)}<small>억</small></td><td><div class="gate-dots">${letters.map((k,i)=>`<span class="gate-dot ${r.gates?(r.gates[i]?'pass':'fail'):''}" title="${k}: ${r.gates?(r.gates[i]?'충족':'미충족'):'미확인'}">${k}</span>`).join('')}</div></td><td><span class="status ${r.status}">${statusNames[r.status]}</span></td><td><button type="button" class="button secondary" style="padding:5px 9px" data-stock-themes aria-label="${esc(r.name)} 테마">테마</button></td></tr>`;
  }).join('');
  $('empty').hidden=visible.length>0;
  $('emptyText').textContent=tab==='match'&&!data.rows.some(r=>r.status==='match')?'기준일의 확인된 후보 중 네 조건을 모두 충족한 종목이 없습니다.':'검색어 또는 시장 필터를 확인해 주세요.';
  $('rowCount').textContent=`${fmt(visible.length)}종목 표시 / ${fmt(data.rows.length)}후보`;
  detail();
}
function detail() {
  const r=data?.rows.find(r=>r.code===selected);
  $('detail').hidden=!r; $('detailPlaceholder').hidden=!!r;
  if (!r) return;
  $('detailName').textContent=r.name; $('detailMeta').textContent=`${r.code} · ${marketName(r.market)} · ${r.date}`;
  $('detailStatus').textContent=statusNames[r.status]; $('detailStatus').className=`status ${r.status}`;
  $('detailPrice').textContent=`${fmt(r.close)}원`;
  const change=percent(r.close,r.previous_close);
  $('detailChange').textContent=`${pct(change)} 전일 대비`; $('detailChange').className=change>=0?'up':'down';
  $('ohlc').innerHTML=[['시가',r.open],['고가',r.high],['저가',r.low],['전일 종가',r.previous_close]].map(([k,v])=>`<div><span>${k}</span><b>${fmt(v)}</b></div>`).join('');
  const checks=[['당일 거래대금',amount(r.value)+'억원','500억원 이상','실제 거래대금 ÷ 1억'],['저가 대비 고가',pct(percent(r.high,r.low)),'+15% 이상',`고가 ${fmt(r.high)} ÷ 저가 ${fmt(r.low)}`],['전일 종가 대비 고가',pct(percent(r.high,r.previous_close)),'+15% 이상',`고가 ${fmt(r.high)} ÷ 전일 종가 ${fmt(r.previous_close)}`],['시가 대비 종가',pct(percent(r.close,r.open)),'+9% 이상',`종가 ${fmt(r.close)} ÷ 시가 ${fmt(r.open)}`]];
  $('checks').innerHTML=checks.map(([label,value,threshold,formula],i)=>`<div class="check"><div><div class="check-title"><span>${letters[i]}</span>${label}</div><div class="check-formula">${formula}</div></div><div class="check-value ${r.gates?(r.gates[i]?'pass':'fail'):''}"><strong>${value}</strong><small>${threshold} · ${r.gates?(r.gates[i]?'충족':'미충족'):'미확인'}</small></div></div>`).join('');
  $('detailWarning').hidden=!r.warning; $('detailWarning').textContent=r.warning||'';
  $('stockLink').href=`https://m.stock.naver.com/domestic/stock/${encodeURIComponent(r.code)}/total`;
  chart(r);
}
function chart(r) {
  const bars=(r.bars||[]).filter(b=>Array.isArray(b)&&b.length>=6&&b.slice(1,6).every(Number.isFinite)&&b[1]>0&&b[3]>0&&b[2]>=Math.max(b[1],b[4])&&b[3]<=Math.min(b[1],b[4])).slice(-60);
  document.querySelector('.chart-heading > span').textContent=`일봉 · 최근 ${bars.length}거래일`;
  if (!bars.length) { $('chart').innerHTML='<div class="no-chart">이 결과에는 차트 이력이 없습니다.</div>';return; }
  const w=350,h=190,pad=7,right=52,bottom=25,priceHeight=125;
  let lo=Math.min(...bars.map(b=>b[3])), hi=Math.max(...bars.map(b=>b[2]));const range=(hi-lo)||hi*.1;lo-=range*.08;hi+=range*.08;
  const y=v=>pad+(hi-v)/(hi-lo)*(priceHeight-pad),step=(w-right-pad)/bars.length,candle=Math.max(1,step*.6),maxV=Math.max(...bars.map(b=>b[5]),1);
  let svg=`<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(r.name)} 최근 일봉 차트"><title>${esc(r.name)} ${bars[0][0]}부터 ${bars.at(-1)[0]}까지</title>`;
  for(let i=0;i<3;i++){const v=lo+(hi-lo)*i/2,py=y(v);svg+=`<line x1="${pad}" y1="${py}" x2="${w-right+2}" y2="${py}" stroke="var(--border)" stroke-dasharray="2 4"/><text x="${w-right+9}" y="${py+3}" font-size="8" fill="var(--dim)">${fmt(Math.round(v))}</text>`;}
  bars.forEach((b,i)=>{const x=pad+step*(i+.5),color=b[4]>=b[1]?'var(--up)':'var(--down)',bodyY=Math.min(y(b[1]),y(b[4])),bodyH=Math.max(1,Math.abs(y(b[1])-y(b[4])));svg+=`<g><title>${esc(b[0])} 시가 ${fmt(b[1])} 고가 ${fmt(b[2])} 저가 ${fmt(b[3])} 종가 ${fmt(b[4])}</title><line x1="${x}" x2="${x}" y1="${y(b[2])}" y2="${y(b[3])}" stroke="${color}"/><rect x="${x-candle/2}" y="${bodyY}" width="${candle}" height="${bodyH}" fill="${color}"/><rect x="${x-candle/2}" y="${h-bottom- b[5]/maxV*28}" width="${candle}" height="${b[5]/maxV*28}" fill="${color}" opacity=".35"/></g>`;});
  svg+=`<text x="${pad}" y="${h-5}" font-size="8" fill="var(--dim)">${esc(bars[0][0].slice(5).replace('-','.'))}</text><text x="${w-right}" y="${h-5}" text-anchor="end" font-size="8" fill="var(--dim)">${esc(bars.at(-1)[0].slice(5).replace('-','.'))}</text></svg>`;
  $('chart').innerHTML=svg;
}
async function refresh() {
  $('refresh').disabled=true;
  try {
    const response=await fetch(`./latest.json?t=${Date.now()}`,{cache:'no-store'});
    if (!response.ok) throw Error('저장된 결과를 가져오지 못했습니다.');
    const next=await response.json();setData(next);
    try { const status=await fetch(`./update-status.json?t=${Date.now()}`,{cache:'no-store'}).then(r=>r.ok?r.json():null);if(status&&status.ok===false) notice(`최근 수집이 실패하여 ${data.date}의 마지막 정상 결과를 표시합니다. ${status.error||''}`); }catch{}
  } catch(e) { $('loading').hidden=true;notice(`${e.message} 잠시 후 다시 시도해 주세요.`,true);if(!data){$('empty').hidden=false;$('emptyText').textContent='데이터를 불러오지 못했습니다. 새로고침하거나 CSV로 직접 판정해 주세요.';} }
  finally { $('refresh').disabled=false; }
}
function download(filename,text) { const url=URL.createObjectURL(new Blob(['\uFEFF'+text],{type:'text/csv;charset=utf-8'})),a=document.createElement('a');a.href=url;a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000); }
function csvCell(value) { let s=String(value??'');if(/^[=+\-@]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"'; }
let themeData;
let themeRequest = 0;
async function openStockThemes(code) {
  const request = ++themeRequest;
  const dialog = $('stockThemes');
  const status = $('stockThemesStatus');
  const list = $('stockThemesList');
  const stock = data?.rows.find(row => row.code === code);
  $('stockThemesTitle').textContent = (stock?.name || code) + ' 테마';
  list.replaceChildren();
  status.textContent = '소속 테마를 불러오는 중입니다.';
  dialog.showModal();
  try {
    themeData ??= fetch('https://api.github.com/repos/kaeng3/kimilcheong-500b/contents/themes.json', {
      headers: {Accept: 'application/vnd.github.raw+json'}
    }).then(response => {
      if (!response.ok) throw Error('원본 조회 실패');
      return response.json();
    }).catch(async () => {
      const response = await fetch('./themes.json', {cache:'no-cache'});
      if (!response.ok) throw Error('테마 자료 조회 실패');
      return response.json();
    }).catch(error => {
      themeData = undefined;
      throw error;
    });
    const {themes} = await themeData;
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
$('refresh').addEventListener('click',refresh);
for(const id of ['search','market','sort']) $(id).addEventListener(id==='search'?'input':'change',render);
document.querySelectorAll('[data-tab]').forEach(b=>b.addEventListener('click',()=>{tab=b.dataset.tab;document.querySelectorAll('[data-tab]').forEach(t=>{t.classList.toggle('active',t===b);t.setAttribute('aria-selected',String(t===b));});render();}));
$('rows').addEventListener('click',e=>{const tr=e.target.closest('tr[data-code]');if(e.target.closest('[data-stock-themes]') && tr){openStockThemes(tr.dataset.code);return;}if(tr){selected=tr.dataset.code;render();}});
$('rows').addEventListener('keydown',e=>{if(e.target.matches('tr[data-code]') && (e.key==='Enter'||e.key===' ')){const tr=e.target.closest('tr[data-code]');if(tr){e.preventDefault();selected=tr.dataset.code;render();}}});
$('export').addEventListener('click',()=>{if(!data)return;const header=['종목코드','종목명','날짜','시가','고가','저가','종가','거래대금','전일종가','시장','판정'];download(`500억봉_${data.date}.csv`,[header,...visible.map(r=>[r.code,r.name,r.date,r.open,r.high,r.low,r.close,r.value,r.previous_close,r.market,statusNames[r.status]])].map(r=>r.map(csvCell).join(',')).join('\r\n'));});
$('importBtn').addEventListener('click',()=>{$('importError').hidden=true;$('csvFile').value='';$('importDialog').showModal();});
$('templateBtn').addEventListener('click',()=>download('500억봉_입력양식.csv','종목코드,종목명,날짜,시가,고가,저가,종가,거래대금,전일종가,시장\r\n'));
$('csvFile').addEventListener('change',async e=>{
  const file=e.target.files[0];if(!file)return;
  try{if(file.size>10*1024*1024)throw Error('10MB 이하의 CSV 파일을 선택해 주세요.');const bytes=await file.arrayBuffer();let text=new TextDecoder('utf-8').decode(bytes);if(text.includes('\uFFFD'))text=new TextDecoder('euc-kr').decode(bytes);const rows=parseCSV(text);setData({schema:1,date:rows[0].date,as_of:new Date().toISOString(),rows,universe:rows.length,candidates:rows.length,complete:false,source:'CSV',errors:[]},true);$('importDialog').close();}catch(err){$('importError').textContent=err.message;$('importError').hidden=false;}
});
try{if(localStorage.getItem('500b-theme')==='light')document.body.classList.add('light');}catch{}
$('theme').addEventListener('click',()=>{document.body.classList.toggle('light');try{localStorage.setItem('500b-theme',document.body.classList.contains('light')?'light':'dark');}catch{}});
refresh();
