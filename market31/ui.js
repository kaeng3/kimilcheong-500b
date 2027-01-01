
const D=live.D;
const $=id=>document.getElementById(id), n=v=>v==null?'—':Math.round(v).toLocaleString('ko-KR'), pc=(v,k=2)=>(v>0?'+':'')+v.toFixed(k)+'%', arrow=(dir)=>'<path d="M9 5l7 7-7 7" transform="rotate('+dir+' 12 12)"/>';
const paths={next:arrow(0),prev:arrow(180),down:arrow(90),out:'<path d="M5 19 19 5M6 5h13v13"/>',search:'<circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/>',info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7v.4"/>',pin:'<path d="M6 4q0-1 1-1h10q1 0 1 1v17l-6-4-6 4z"/>',max:'<path d="M4 10V4h6m4 0h6v6m0 4v6h-6m-4 0H4v-6"/>',x:'<path d="m5 5 14 14M5 19 19 5"/>',bars:'<path d="M3 20h18M6 16v-5m6 5V4m6 12V8"/>',check:'<path d="m4 13 5 5L20 6"/>'};
function icon(k,fill=false){return '<svg class="icon" viewBox="0 0 24 24" stroke="currentColor" fill="'+(fill?'currentColor':'none')+'" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+paths[k]+'</svg>'}
const notes=[
['보안 수요 재부각과 JP모건 지분 보고','지분 보고는 12월 24일 매수분. 투자경고 재지정 예고 확인.'],
['씨윈 AX 하드웨어 21.95억 원 수주','장 마감 뒤 공개된 계약. 당일 상승 원인으로 단정하기 어려움.'],
['양자내성암호 기반 웹 보안 특허 재부각','특허와 관련한 실제 판매 계약은 확인 전.'],
['자동차 보안 법안 발의와 구글 유출 이슈','법안 통과 여부와 개별 수주 확인 필요.'],
['중국 생산능력 조절과 그룹 공급망 통합 기대','판매량과 마진 개선 여부 확인 필요.'],
['연결 자회사 흡수합병 예정','기존 자회사 합병으로 신규 수주와 구분.'],
['의료 AI 건강보험 정식 등재 방안 논의','2027년 1분기 방안 마련 목표. 급여 확정 여부 확인 필요.'],
['6거래일간 거래대금 증가와 주가 반등','55,200원에서 78,100원으로 반등. 신규 계약은 미확인.'],
['FDA 실사 종료 보도와 바이오시밀러 규제 완화 기대','실사 최종 결과는 확인 전.'],
['모더나 암 백신 우선심사에 따른 분석 수요 기대','개별 수주는 미확인. 투자경고 여부 확인 필요.'],
['국립암센터 계약과 의료 AI 보상체계 기대','12월 28일 계약은 8.5억 원 규모. 전체 사업 규모와 구분.']
];
const groups=['보안','산업 AI','2차전지','바이오','의료 AI'],tags=[0,1,0,0,2,2,4,3,3,3,4];
function ma(d,len,i=d.b.length-1){return i<len-1?null:d.b.slice(i-len+1,i+1).reduce((s,r)=>s+r[4],0)/len}
D.forEach((d,i)=>{d.i=i;d.g=tags[i];d.c=d.b.at(-1)[4];d.gap=(d.c/ma(d,3)-1)*100;d.theme=d.theme.replace('의료AI','의료 AI')})
let view='r',sel=0,pins=[],filter=0,dist=false,span=20,lines=[3,20],zoom=false,tm;

$('search').innerHTML=icon('search');$('info').innerHTML+=icon('info');
const pin=i=>i>=D.length?'':'<button class="ic pin '+(pins.includes(i)?'on':'')+'" aria-label="'+D[i].name+' 고정 전환" aria-pressed="'+pins.includes(i)+'" onclick="toggle('+i+')">'+icon('pin',pins.includes(i))+'</button>';
function notify(msg){clearTimeout(tm);$('toast').textContent=msg;$('toast').hidden=false;tm=setTimeout(()=>$('toast').hidden=true,2200)}
function toggle(i){
 if(pins.includes(i))pins=pins.filter(x=>x!==i);else if(pins.length===3){notify('이미 세 종목을 고정했어요. 하나를 먼저 해제해 주세요.');return}else pins.push(i);
 render();notify(D[i].name+(pins.includes(i)?' · 세 종목에 고정했어요':' · 고정을 해제했어요'))
}
function fontSize(){let a=document.documentElement.classList.toggle('big');$('font').innerHTML=a?'<b>가</b>⁻':'<b>가</b>⁺';$('font').setAttribute('aria-pressed',a);requestAnimationFrame(kPaint)}
function go(k,i=sel){if(k!==view)preview9=null;kZoom=false;if($('modal').open)$('modal').close();if(k!=='b'||backStock===i)backStock=-1;if(P[i]?.b.length<span&&P[i]?.b.length>=20)span=20;if(i!==sel){chosen=0;wide=false}if(k==='b'&&!bandTouched6)bands=true;if(k!=='b'&&!bandTouched6)bands=false;if(k!=='r')hist3=false;view=k;sel=i;zoom=false;render();scrollTo(0,0)}
function render(){
 kChart=null;
 document.body.dataset.view=view;document.body.style.overflow=(zoom||kZoom)?'hidden':'';
 drawTabs5();
 $('view').innerHTML=sub6()+(view==='r'?archiveView():view==='a'?L04.market():view==='leaders'?L04.leaders24():view==='b'?'<div id="box43" style="min-height:380px;width:100%;max-width:100%;grid-column:1/-1" aria-label="박스 지지·저항 차트"></div>':view==='s'?similarPage5():view==='u'?research6():'<div id="theme46" aria-label="테마지도와 테마사전" style="width:100%;min-height:420px;grid-column:1/-1"></div>');
 if(cleanup46){cleanup46();cleanup46=null}
 if(view==='c')theme46();
 if(view==='r'){if(hist3)paintHistory();else reveal3()}
 if(cleanup43){cleanup43();cleanup43=null}
 if(view==='b')mount43();
 kWire();record10();
 
}
const gotoB=d=>'onclick="go(\'b\','+d.i+')"',price=d=>'<div><div class="price">'+n(d.c)+'<span class="small"> 원</span></div><div class="change red">'+pc(d.pct)+'</div></div>';
function card(i,k){
 let d=D[i];return '<article class="box stock"><div class="stockTop"><button class="flex left" '+gotoB(d)+'><span class="num">0'+(k+1)+'</span><h2>'+d.name+'</h2><small>'+d.theme+'</small></button>'+pin(i)+'</div><button class="stockBody" aria-label="'+d.name+' 차트" '+gotoB(d)+'>'+price(d)+spark(d)+'</button><span class="kminiv">거래량 <b>'+n(d.b.at(-1)[5])+'주</b></span>'+mini(d)+'<button class="stockBottom" '+gotoB(d)+'><span>거래대금 <b>'+n(d.v)+'억</b></span><span>3일선 이격 <b>'+pc(d.gap,1)+'</b></span>'+icon('next')+'</button></article>'
}
function home(){
 let order=D.slice().sort((a,b)=>dist?Math.abs(a.gap)-Math.abs(b.gap):b.v-a.v),top=[...pins,...order.map(d=>d.i).filter(i=>!pins.includes(i))].slice(0,3);
 const rest=order.filter(d=>!top.includes(d.i)&&(!filter||(filter===1?d.v>=500:d.v<500)));
 return `<div class="title between"><div><h1>먼저 볼 세 종목</h1><p class="subtitle">${pins.length?'고정 '+pins.length+'개 · 나머지는 ':''}${dist?'3일선 이격이 작은 순':'거래대금이 큰 순'}</p></div><button class="pill" onclick="dist=!dist;render()">${dist?'거래대금 큰 순':'3일선 가까운 순'}</button></div>
 <div style="margin-bottom:12px">${boxToggle5()}</div><div class="grid3">${top.map(card).join('')}</div>
 <div class="between section"><h2>나머지 연구 후보 <span class="accent">${rest.length}</span></h2>
 <div class="options">${['전체','500억 이상','150억~500억 미만'].map((l,i)=>'<button class="pill '+(i===filter?'active':'')+'" onclick="filter='+i+';render()">'+l+'</button>').join('')}</div></div>
 <div class="box list"><div class="row headline"><span class="left">종목 / 테마</span><span class="mini">일봉 · 거래량</span><span>종가 / 등락률</span><span>대금 / 거래량</span><span class="gapcol">3일선 이격</span><span>고정</span></div>
 ${rest.map(d=>`<div class="row"><button class="who" ${gotoB(d)}><b>${d.name}</b><small>${d.theme}</small></button><button class="mini" aria-label="${d.name} 차트" ${gotoB(d)}>${spark(d)}</button><button class="priceCol" ${gotoB(d)}>${n(d.c)}<br><small class="red">${pc(d.pct)}</small></button><span><b>${n(d.v)}억</b><br><small style="font-size:.74rem">${n(d.b.at(-1)[5])}주</small></span><span class="gapcol">${pc(d.gap,1)}</span>${pin(d.i)}</div>`).join('')||'<div class="empty">나머지 후보 중 이 구간에 해당하는 종목이 없어요.</div>'}</div>
 <div class="note"><div class="flex">${icon('pin')}북마크로 위에 고정할 세 종목을 골라 보세요.</div>${pins.length?'<button onclick="pins=[];render()"><b>초기화</b></button>':''}</div>`
}
function picker(d){return `<button class="pick ${d.i===sel?'current':''}" ${gotoB(d)}><span class="nm"><b>${d.name}</b><small>${d.theme} · ${d.code}</small></span><span class="right"><b>${n(d.c)}</b><small class="red">${pc(d.pct)}</small></span></button>`}
function popup(title,html,extra=''){
 $('modal').innerHTML=`<div class="modalHead"><div class="between"><h2>${title}</h2><button class="ic" aria-label="닫기" onclick="$('modal').close()">${icon('x')}</button></div>${extra}</div>${html}`;$('modal').showModal();$('modal').scrollTop=0
}
function info(){popup('자료와 산출 기준',`<div class="copy"><b>${live.study.date} 통합시장</b><p>김일청 GitHub에 저장된 한국투자증권 UN 미수정 일봉을 사용했어요. 마감 후 조회 자료로, 마지막 체결 시각은 미검증이에요. 정규장 종가·등락률과 차이가 날 수 있어요.</p>
<b>연구 후보와 자동 판정</b><p>시장요약은 두 시장의 조건 통과 목록입니다. 추적은 운영 선정 이력에 있는 종목을 대상으로 통합 일봉을 재평가합니다. 신규 재료는 자동 분류 후 검토가 필요합니다.</p>
<b>당일 포착 종목 고정</b><p>최대 세 종목까지 고정해요. 빈자리는 선택한 정렬 기준으로 채워요. 작은 차트는 최근 20거래일의 일봉과 거래량이며 인터엑스는 7일만 있어요. 이격률은 (종가 ÷ 3일 평균 종가 − 1) × 100이에요.</p>
<b>기준봉과 거래량</b><p>시가보다 종가가 높으면 빨강, 낮으면 파랑, 같으면 회색이에요. 거래량 막대는 같은 날짜 봉의 색을 따르고, 보라색 선은 당일을 포함한 5거래일 거래량 평균이에요. 표시된 배수는 당일을 뺀 직전 5거래일 평균과 비교해요.</p>
<b>500억봉 우선</b><p>같은 시장의 표시 기준일까지 확보한 일봉에서 가장 최근 500억봉을 먼저 선택해요. 거래대금 500억 원 이상, 고가가 저가와 전일 종가의 각각 115% 이상, 종가가 시가의 109% 이상이어야 해요. 150억 이상 500억 미만에 나머지 조건을 통과한 봉은 150억봉이에요. 500억봉을 확인할 수 없을 때만 150억봉을 참고 기준으로 써요. 확인된 500억봉은 연보라색, 150억봉은 연주황색으로 일봉과 거래량 뒤에 모두 표시해요. 날짜를 눌러 이전 500억봉을 고를 수 있어요.</p>
<b>일봉 범위</b><p>선택일 기준 통합시장은 저장된 일별 실제 거래대금과 OHLCV, 정규장은 12월 중 개별 수치를 대조한 기록만 적용해요. 과거 기준봉은 현재 조건식으로 재계산한 값이에요. 종목이나 거래일이 누락된 경우 해당 시점은 판정하지 않아요. 날짜와 시장을 함께 확인해 주세요.</p>
<b>차트 설정 저장</b><p>선택한 이평선, 일봉 기간(20·60·120일), 박스선 표시 여부와 단계는 이 브라우저에 저장해요. 일봉이 짧은 종목이나 과거 기준봉을 확인할 때 잠시 바뀐 기간은 저장한 기간에 영향을 주지 않아요. 수동 고점과 기준봉 날짜는 현재 창에서만 유지돼요.</p>
<b>이동평균선</b><p>3·5·10·20·60·120일선은 해당일까지의 종가 단순평균이에요. 통합시장의 장기 이평선은 12월 16일 보관본과 현재 자료를 대조한 이전 종가도 사용해요. 120개 미만이면 120일선을 그리지 않아요. 일봉을 짚으면 그날의 가격과 이평선, 거래량이 나타나요.</p>
<b>박스 지지·저항</b><p>박스 차트에서 기존 1/16·등비·고저 반분·전환점 보정을 선택해요. 선택한 방식과 호가 단위로 계산한 지지·저항을 기본으로 각각 3개까지 표시해요. 1단·3단·5단을 선택할 수 있고 숫자 1이 종가에서 가장 가까워요. 표시 여부를 직접 정하기 전에는 박스 차트에서만 선을 켜요. 전체 가격표에서 나머지 단계도 볼 수 있어요. 내장 통합시장의 기준 고점은 가격표에서 직접 바꿀 수 있어요. 새 기록은 해당 시장의 최근 100거래일에서 앞뒤 5일 고점을 비교해요. 100일 미만은 확보한 기간 최고가를 써요. 시세를 확인할 수 없는 구간은 비워 둬요.</p>
<b>유사도</b><p>같은 20거래일 자료가 있는 종목을 비교해요. 종가 흐름 70%와 거래량 흐름 30%로 계산합니다.</p>
<b>박스 조회 범위</b><p>통합 일봉이 2개 이상인 종목을 조회합니다. ↗ 버튼은 기존 운영 사이트로 이동합니다.</p>
<b>테마사전</b><p>운영 테마사전의 구성 종목과 세부 공정을 반영합니다. 한 종목은 여러 테마에 포함될 수 있어요.</p>
<b>원본 확인</b><p>${['leader-selection','latest','150b'].map((k,i)=>'<a href="https://github.com/kaeng3/kimilcheong-500b/blob/main/integrated/'+k+'.json" target="_blank" rel="noopener">'+['후보 선정','500B 일봉','150B 일봉'][i]+'</a>').join(' · ')}<br>원본 링크는 이후 갱신될 수 있어요.</p></div>`)}
const colors={3:'#ffd261',20:'#64c4ff',60:'#c693ff'};
function step(delta){backStock=-1;chosen=0;wide=false;sel=(sel+delta+P.length)%P.length;if(P[sel].b.length<span)span=20;render()}
function high20(d){return d.b.length>=21?Math.max(...d.b.slice(-21,-1).map(r=>r[2])):null}
function sectors(){
 let g=P[sel].g??0,total=D.reduce((s,d)=>s+d.v,0),sets=groups.map((l,i)=>D.filter(d=>d.g===i)),sum=sets.map(set=>set.reduce((s,d)=>s+d.v,0));
 const lines=Array.from({length:23},(_,i)=>'<path d="M-5 '+(120+i*4)+' Q 48 '+(128+i*3)+' 83 '+(78+i*5)+' T 202 '+(18+i*4)+'" fill="none" stroke="#8af4bc" stroke-width=".9"/>').join('');
 return `<div class="title"><h1>테마별 거래대금</h1><p class="subtitle">연구 후보 11개 합계 · ${n(total)}억 원</p></div>
 <div class="sectorLayout"><div class="box mapBox"><div class="between"><h2>거래대금 비중</h2><span class="badge">5개 테마</span></div>
 <div class="treemap">${sets.map((set,i)=>`<button aria-pressed="${i===g}" class="tile ${i===g?'active':''}" onclick="pickGroup(${i})">
 ${i===0?'<svg class="art" viewBox="0 0 190 210" preserveAspectRatio="none">'+lines+'</svg>':''}
 <span class="tap">${icon(i===g?'check':'out')}</span><b>${groups[i]}</b>
 ${i===0?'<span class="share">'+(100*sum[i]/total).toFixed(1)+'%</span>':''}
 <strong>${n(sum[i])}억</strong></button>`).join('')}</div>
 <small>테마를 누르면 해당 종목의 재료 메모가 열려요.</small></div>
 <div class="box story" id="story"><div class="between headrow"><h2>${groups[g]} <span class="accent">${sets[g].length}종목</span></h2><b class="badge">${n(sum[g])}억 · ${(100*sum[g]/total).toFixed(1)}%</b></div>
 ${[...sets[g]].sort((a,b)=>(b.i===sel)-(a.i===sel)).map(d=>`<article class="storyItem"><div class="between"><button class="left" ${gotoB(d)}><h3>${d.name} <span class="red small">${pc(d.pct)}</span></h3><small>${d.theme} · ${n(d.v)}억 원</small></button>${pin(d.i)}</div>
 <p>${esc(day3()?.items[d.code]?.reason||'재료 확인 대기')}</p><div class="muted">${esc(day3()?.items[d.code]?.after||'')}</div>
 <div class="between" style="margin-top:9px"><b class="money">${n(d.c)}원</b><button class="under" ${gotoB(d)}>${icon('bars')} 눌림 차트 ${icon('next')}</button></div></article>`).join('')}</div></div>`
}
function pickGroup(g){chosen=0;wide=false;sel=D.findIndex(d=>d.g===g);render();if(innerWidth<=830)$('story').scrollIntoView({behavior:'smooth',block:'nearest'})}
$('modal').addEventListener('click',e=>{if(e.target===$('modal')){let a=$('modal').getBoundingClientRect();if(e.clientX<a.left||e.clientX>a.right||e.clientY<a.top||e.clientY>a.bottom)$('modal').close()}});
function roundToStockTick(price) {
  const tick = price < 2000 ? 1 : price < 5000 ? 5 : price < 20000 ? 10 :
    price < 50000 ? 50 : price < 200000 ? 100 : price < 500000 ? 500 : 1000;
  return Math.max(1, Math.round(price / tick) * tick);
}

function boxPrices(anchor) {
  if (!Number.isFinite(anchor) || anchor <= 0) return [];
  return [...new Set(Array.from({length: 31}, (_, i) => roundToStockTick(anchor * (i + 1) / 16)))];
}
function compareBars(reference, candidate, length=20) {
  const window = reference.slice(-length);
  if (window.length !== length||length<4) return null;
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

const BOOK=live.BOOK;
const {T,idx,stocks:P,map:raw}=BOOK;
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
const norm=s=>String(s||'').toLowerCase().replace(/\s/g,'');
const pool=Object.entries(raw).map(([code,[name,rs]])=>({code,name,b:rs.map(([t,c,v])=>[t,0,0,0,c,v])}));
const indexMap=new Map(P.map((d,i)=>[d.code,i])),names=new Map(idx);
const topics=c=>T.map((t,i)=>t[0]!=='미분류'&&t[2].some(([code])=>code===c)?i:-1).filter(i=>i>=0);
P.forEach((d,i)=>{d.anchor=rolling5(d.b)||d.anchor;d.i=i;d.c=d.b.at(-1)[4];d.gap=(d.c/ma(d,3)-1)*100;d.ids=topics(d.code);d.theme=D.find(q=>q.code===d.code)?.theme||T[d.ids[0]]?.[1]||'기타';d.g=D[i]?.g});
const manual={}, urls=c=>'https://kaeng3.github.io/kimilcheong-500b/box-levels.html?session=integrated&code='+encodeURIComponent(c);
let backStock=-1,bands=false,chosen=0,wide=false,sub='dict',tid=0,category='',query='',processIdx=-1;
const distPct=(a,b)=>a?pc((a/b-1)*100,2):'범위 밖';
function grid08(b,anchor,mode,offset=0){
 if(mode==="pivot"){const z=grid08(b,anchor,"ratio",offset);return {...z,prices:adjust08(pivots08(b),z.prices)}}
 const close=b.at(-1)[4],raw=[];
 if(mode==='legacy'&&!offset)return {prices:boxPrices(anchor),step:anchor/16};
 let top=anchor,low=null,step,div=null,normal=null;
 if(mode==='half'){
  if(b.length<60)return null;
  const win=b.slice(-60);
  if(win.some(v=>v[5]<=0||v[3]<=0))return null;
  top=Math.max(...win.map(x=>x[2]));low=Math.min(...win.map(x=>x[3]));
  if(top<=low)return null;
  const ranges=win.slice(-14).map((v,i)=>{const p=win[45+i][4];return (Math.max(p,v[2])-Math.min(p,v[3]))/p}).sort((x,y)=>x-y);
  normal=(ranges[6]+ranges[7])/2;
  const target=close*Math.min(.09,Math.max(.03,normal));
  div=2**Math.max(1,Math.min(6,Math.round(Math.log2((top-low)/target))));
  step=(top-low)/div;
  for(let j=-10;j<=div+10;j++)raw.push(low+step*(j+offset));
 }else if(mode==='ratio'){
  const f=1.0625,center=Math.floor(Math.log(close/anchor)/Math.log(f));
  for(let j=center-15;j<=center+16;j++)raw.push(anchor*f**(j+offset));
 }else{
  step=anchor/16;for(let j=1;j<=31;j++)raw.push(step*(j+offset))
 }
 return {prices:[...new Set(raw.filter(v=>v>0).map(roundToStockTick))],step,top,low,div,normal}
}
function nearest08(grid,c){
 const supports=grid.prices.filter(p=>p<c).reverse(),resists=grid.prices.filter(p=>p>c);
 return {...grid,supports,resists,lo:supports[0],hi:resists[0],hit:grid.prices.includes(c)}
}
function pivots08(b){
 const win=b.slice(-60),p=[];
 for(let j=2;j<win.length-2;j++){
  const a=win[j],v=win.slice(j-2,j+3);
  for(const k of [2,3]){
   const s=k===3?1:-1;
   if(v.every(x=>s*(x[k]-a[k])>=0)&&v.slice(3).every(x=>s*(x[k]-a[k])>0)&&
     v.slice(3).some(x=>s*(x[4]/a[k]-1)>=.02))p.push([a[k],a[0],k]);
  }
 }
 return p
}
function proof08(p,x){
 const hits=p.filter(v=>Math.abs(v[0]/x-1)<=.0075);
 return {count:new Set(hits.map(v=>v[1])).size,dates:[...new Set(hits.map(v=>v[1]))],lo:roundToStockTick(x*.9925),hi:roundToStockTick(x*1.0075)}
}
function adjust08(p,prices){
 return [...new Set(prices.map((v,i)=>{
 const span=.30*Math.min(v-(prices[i-1]||0),(prices[i+1]||v*2)-v);
 const same=p.filter(x=>Math.abs(x[0]-v)<=span).map(x=>x[0]).sort((a,b)=>a-b);
 if(!same.length)return v;
 const mid=same[Math.floor(same.length/2)];
 return roundToStockTick(mid)
 }))]
}
const weights09={"R": [0.0, 0.2, 4.0], "S": [0.0, 2.1, 11.6]};
function token09(q,k,h){
 if(q.box.used!=='legacy')return '';
 if(q.m!=='UN'||q.box.source==='수동 고점'||q.b.length<60||q.b.slice(-60).some(x=>!x[5])||rolling5(q.b)?.[0]!==q.box.anchor)return '<small>자동 고점 · 통합 60일 자료 필요</small>';
 const i=Math.min(h.count,2),w=weights09[k==='sup'?'S':'R'][i];
 return '<div style="margin:6px 0;font-size:13px;line-height:1.6"><b>전환 '+(['0일','1일','2일 이상'][i])+'</b><br>이탈률 감소 <strong>'+(w?w.toFixed(1)+'%p':'0%p · 기준')+'</strong></div>'
}
const methods08={legacy:'기존 6.25% (1/16)',ratio:'등비 6.25%',half:'고저 반분',pivot:'전환점 보정'};
let mode08='legacy';
try{const m=localStorage.getItem('500b.box08');if(Object.hasOwn(methods08,m))mode08=m}catch{}
function choose08(m){
 if(!Object.hasOwn(methods08,m))return;
 mode08=m;try{localStorage.setItem('500b.box08',m)}catch{}
 toggleBoxes5(true)
}
function calc08(b,anchor,c,mode=mode08){
 const grid=grid08(b,anchor,mode);
 return {...nearest08(grid||grid08(b,anchor,'legacy'),c),used:grid?mode:'legacy',piv:pivots08(b)}
}
function panel08(q){
 const z=q.box,c=q.latest[4];
 const zone=(v,k,t)=>{
 if(!v)return '<div>범위 밖</div>';
 let h=proof08(z.piv,v);
 return `<div><b class="${k}">${t}　${n(v)}원</b>　${distPct(v,c)}<br><small>${n(h.lo)} ~ ${n(h.hi)}원</small>
 ${token09(q,k,h)}<details><summary>전환 ${h.count}일${c>=h.lo&&c<=h.hi?' · 구간 진입':''}</summary>${h.dates.join(' · ')||'관측된 전환 없음'}</details></div>`
 }
 return `<section class="proof08"><div class="tabs08">${Object.entries(methods08).map(([k,v])=>`<button aria-pressed="${mode08===k}" onclick="choose08('${k}')">${v}</button>`).join('')}</div>
 <p>${z.used!==mode08?'60일 고저 범위 부족 · 기존 1/16 적용':z.used==='half'?'60일 저점 '+n(z.low)+'원 ~ 고점 '+n(z.top)+'원 · '+z.div+'등분 · 한 칸 약 '+n(Math.round(z.step))+'원':z.used==='ratio'?'한 칸 상승 +6.25% · 하락 −5.88% · 호가 반올림 전':z.used==='pivot'?'등비선에서 인접 간격의 30% 안에 있는 전환 가격으로 보정':('한 칸 약 '+n(Math.round(z.step))+'원 · 현재가의 '+(100*z.step/c).toFixed(2)+'%')}${z.hit?' · 종가가 기준선에 일치':''}</p>
 <div class="zones08">${zone(z.lo,'sup','지지')}${zone(z.hi,'res','저항')}</div>
 ${z.used==='legacy'?`<details><summary>가격 마디 가중치 ① · 전환일 수</summary>
 <p>기준 고점의 6.25%가 한 칸입니다. 최근 60거래일 동안 선의 ±0.75% 안에서 방향이 바뀐 날짜를 셉니다. 가장 가까운 지지와 저항에만 표시합니다.</p>
 <p>2026년 9월 11일~11월 말 통합 일봉에서 다음 날 선에 닿고 종가가 지지선보다 1% 이상 낮거나 저항선보다 1% 이상 높으면 이탈로 집계했습니다. 시가부터 넘어선 날은 제외했습니다. 전환 0일 대비 이탈률 감소폭을 가중치로 사용합니다.</p>
 <p>전환 0일 / 1일 / 2일 이상 순서</p>
 <div class="compare08"><b>지지 가중치</b><span>0 / 2.1 / 11.6%p</span></div>
 <div class="compare08"><b>저항 가중치</b><span>0 / 0.2 / 4.0%p</span></div>
 <p>12월 재확인에서 2일 이상 그룹의 감소폭은 지지 4.4%p, 저항 5.2%p였습니다. 같은 자료에서 기준을 탐색한 결과로, 종목별 반등 확률이나 매매 신호로 해석하기 어렵습니다.</p></details>`:''}
 <details><summary>네 방식 비교 · 산출 근거</summary>
 ${Object.entries(methods08).map(([k,v])=>{let a=calc08(q.b,z.anchor,c,k);return '<div class="compare08"><b>'+v+'</b><span>'+(a.used!==k?'자료 부족':(a.lo?n(a.lo):'—')+' / '+(a.hi?n(a.hi):'—'))+'</span></div>'}).join('')}
 <p>각 줄은 지지 / 저항 순서입니다. 고저 반분은 최근 60개 일봉의 고저 차이를 2·4·8·16·32·64등분합니다. 최근 14일 실제 변동폭의 전일 종가 대비 비율 중앙값을 3~9%로 제한하고, 현재가 기준 목표 간격에 비율상 가장 가까운 분할 수를 고릅니다. 범위 밖은 같은 간격으로 연장합니다. 수동 고점은 반분에 쓰지 않습니다.</p>
 <p>전환은 최근 ${Math.min(60,q.b.length)}개 일봉에서 전후 2일의 국지 고점·저점 이후 2일 안에 종가가 2% 이상 반전된 경우입니다. 선 ±0.75% 안의 전환 날짜 수이며, 오늘의 선을 과거에 대조한 참고치입니다. 구간 끝은 호가로 반올림합니다. 보정 방식은 가까운 전환 가격의 중앙 관측값을 씁니다. 차트 기간을 줄여도 계산에는 확보된 일봉을 씁니다.</p>
 <p><b>2026.09.11~12.30 통합 일봉 연구</b> · 479종목, 33,492종목일. 기존 1/16선의 다음 날 접촉 후 1% 이상 반대편 마감 비율은 전환 0일 35.5%, 1일 34.0%, 2일 이상 28.7%였습니다. 지지·저항 합산값이며 개별 가격의 예측 확률이 아닙니다. 시가가 선을 이미 넘어선 경우는 제외했습니다.</p></details></section>`
}

function levels(d){
 const anchor=manual[d.code]||d.anchor[0]; return {anchor,...calc08(d.b,anchor,d.c)}
}
function focusBox(i){backStock=view==='b'&&sel!==i?sel:-1;go('b',i)}
function previousStock(){let v=backStock;backStock=-1;go('b',v)}
function mini(d){if(!bands)return '';let z=levels(P[d.i]);return `<button class="near" onclick="focusBox(${d.i})"><span>지지 ${n(z.lo)}</span><span>${z.hit?'종가 도달':!z.hi?'상단 돌파':'박스'}</span><span>저항 ${n(z.hi)}</span></button>`}
let priceIndex5=0;
function setAnchor(v){bandTouched6=true;let d=P[priceIndex5];if(+v>0)manual[d.code]=roundToStockTick(+v);else delete manual[d.code];$('modal').close();bands=true;render();notify('기준 고점 '+n(levels(d).anchor)+'원 적용')}
function openTheme(i){sub='dict';tid=i;query=category='';processIdx=-1;go('c')}
function search(){
 popup('박스 종목 찾기','<div id="results"></div>','<input type="search" id="query" aria-label="종목명 또는 코드" placeholder="2,708종목 · 종목명 또는 코드" autofocus>');
 const q=$('query');
 q.oninput=()=>{let k=norm(q.value),list=k?idx.filter(([c,m])=>norm(m+c).includes(k)):P.map(d=>[d.code,d.name]);
 $('results').innerHTML='<p class="small muted" style="padding:6px 0">'+(k?list.length+'개 검색됨'+(list.length>60?' · 처음 60개 표시':''):n(P.length)+'종목 · 처음 60개 표시')+' · ↗ 표시는 기존 사이트로 열려요.</p>'+list.slice(0,60).map(([c,m])=>member(c,m,c)).join('')};
 q.oninput();q.focus()
}
function member(c,name,subline){
 let i=indexMap.get(c),inline=i!==undefined;
 const content=`<span><b>${esc(name)}</b><small>${esc(subline)}</small></span>`;
 return inline?`<button class="goBox" onclick="focusBox(${i})">${content}<span class="badge">박스 차트 ›</span></button>`:names.has(c)?`<a target="_blank" rel="noopener noreferrer" href="${urls(c)}" class="goBox">${content}<span class="badge">기존 박스 ↗</span></a>`:`<div class="goBox">${content}<small>조회 제외</small></div>`
}
const memo=new Map();
function candidates(d){
 let key=d.code+'-'+wide;if(memo.has(key))return memo.get(key);
 const same=new Map();for(let i of d.ids)for(let [c] of T[i][2])if(!same.has(c))same.set(c,i);
 let arr=pool.filter(k=>k.code!==d.code&&(wide||same.has(k.code))).map(k=>({...k,shared:same.get(k.code),score:compareBars(d.b,k.b)})).filter(k=>k.score).sort((a,b)=>b.score.total-a.score.total||a.code.localeCompare(b.code));
 memo.set(key,arr);return arr
}
function overlay(d,e){
 let a=d.b.slice(-20),dates=new Map(e.b.map(b=>[b[0],b[4]])),data=[a.map(x=>x[4]),a.map(x=>dates.get(x[0]))].map(r=>r.map(c=>100*c/r[0]));
 const hi=Math.max(...data.flat()),lo=Math.min(...data.flat()),y=v=>13+100*(hi-v)/(hi-lo||1),x=i=>6+i*281.2/(a.length-1),colors=['var(--compareA)','var(--compareB)'];
 return `<svg viewBox="0 0 300 143" width="100%" role="img" aria-label="첫날 종가 100, 최근 ${a.length}거래일 상대 종가 비교"><path d="M5 12H292M5 62H292M5 113H292" stroke="var(--kgrid)"/><path d="M5 ${y(100)}H292" stroke="var(--compareAxis)" stroke-dasharray="3 4"/>
 ${data.map((s,i)=>`<polyline points="${s.map((v,k)=>x(k)+','+y(v)).join(' ')}" fill="none" stroke="${colors[i]}" stroke-width="2.3" stroke-linejoin="round"/><circle cx="${x(a.length-1)}" cy="${y(s.at(-1))}" r="3.5" fill="${colors[i]}"/>`).join('')}
 <g font-size="11" fill="var(--muted)"><text x="5" y="136">${a[0][0].slice(5).replace('-','/')}</text><text x="149" y="136" text-anchor="middle">첫날 종가 = 100</text><text x="290" y="136" text-anchor="end">${a.at(-1)[0].slice(5).replace('-','/')}</text></g></svg>`
}
function openCompare(k,all=wide){chosen=k;wide=all;$('similar').innerHTML=similar(P[sel])}
function similar(d){
 const a=candidates(d),e=a[chosen]||a[0];let index=e?indexMap.get(e.code):null;
 return `<div class="sideTitle"><h2>유사차트</h2><button class="ic" aria-label="유사도 기준" onclick="info()">${icon('info')}</button></div>
 <div class="options"><button class="pill ${!wide?'active':''}" onclick="openCompare(0,false)">같은 테마</button><button class="pill ${wide?'active':''}" onclick="openCompare(0,true)">전 종목</button></div>
 ${!e?`<div class="empty">${d.b.length<20?'일봉이 '+d.b.length+'개예요. 비교에 20거래일이 필요해요.':'비교 가능한 종목이 없어요.'}</div>`:`
 <div class="comp"><div class="split small"><b class="accent">━ ${esc(d.name)}</b><b style="color:var(--compareB)">━ ${esc(e.name)}</b></div>${overlay(d,e)}</div>
 <div class="split subtitle2"><span>20거래일 · 비교 가능 ${a.length}개</span><span>상위 ${Math.min(a.length,3)}개</span></div>
 ${a.slice(0,3).map((x,k)=>`<button class="comprow ${chosen===k?'chosen':''}" onclick="openCompare(${k})"><b>${k+1}. ${esc(x.name)}</b><b class="accent right">${x.score.total.toFixed(1)}점</b><small>${esc(T[x.shared]?.[1]||'다른 테마')}</small><small class="right">가격 ${Math.round(x.score.price)} · 거래량 ${Math.round(x.score.volume)}</small></button>`).join('')}
 ${index!==undefined?`<button class="compBtn" onclick="focusBox(${index})">${esc(e.name)} 박스 열기 ${icon('next')}</button>`:`<a class="compBtn" href="${urls(e.code)}" rel="noopener noreferrer" target="_blank">${esc(e.name)} 기존 박스 ↗</a>`}
 <p class="subtitle2" style="margin-top:10px">가격 70% · 거래량 30%로 비교한 모양 점수예요. 상승 확률을 뜻하지 않아요.</p>`}`
}
function book(){
 return `<div class="title between"><h1>테마사전</h1><div class="menu2"><button class="${sub==='dict'?'active':''}" onclick="sub='dict';render()">사전</button><button class="${sub==='map'?'active':''}" onclick="sub='map';render()">대금 지도</button></div></div>
 ${sub==='map'?sectors():`
 <div class="subtitle2">34개 대분류 · 228개 항목 · 1,774종목 · 미분류 포함</div>
 <div class="dsearch"><input type="search" class="field" id="word" value="${esc(query)}" oninput="lookupTopic(this.value,category)" placeholder="테마, 공정, 종목명, 코드 검색" aria-label="테마 검색">
 <select aria-label="대분류" class="field" style="max-width:170px" onchange="lookupTopic(query,this.value)"><option value="">모든 분류</option>${[...new Set(T.map(t=>t[0]))].sort((a,b)=>a.localeCompare(b,'ko')).map(g=>`<option ${g===category?'selected':''}>${esc(g)}</option>`).join('')}</select></div>
 <div class="dict"><div class="box" id="tmenu"></div><section class="box" id="topicDetail"></section></div>`}`
}
const words=T.map(t=>norm(JSON.stringify(t)));
function lookupTopic(q,cat){
 query=q;category=cat;processIdx=-1;const k=norm(q);
 let ids=T.map((t,i)=>i).filter(i=>(!cat||T[i][0]===cat)&&words[i].includes(k));
 if(k)ids.sort((a,b)=>Number(norm(T[b][1]).includes(k))-Number(norm(T[a][1]).includes(k)));
 if(!ids.includes(tid)||k)tid=ids[0]??-1;
 if(k&&tid>=0&&!norm(T[tid][1]).includes(k)){let matches=T[tid][3].map(([st,label,items],i)=>norm(label).includes(k)?i:-1).filter(i=>i>=0);if(matches.length===1)processIdx=matches[0]}
 if(!k&&tid>=0)ids=[tid,...ids.filter(i=>i!==tid)];
 $('tmenu').innerHTML='<div class="sideTitle"><b>검색 결과 '+ids.length+'</b><button class="under" onclick="query=category=\'\';tid=0;render()">초기화</button></div><div class="tlist">'+ids.map(i=>`<button id="theme${i}" class="${tid===i?'active':''}" onclick="chooseTopic(${i})"><span><b>${esc(T[i][1])}</b><small>${esc(T[i][0])}</small></span><span class="small">${T[i][2].length}종목</span></button>`).join('')+'</div>';showTopic()
}
function chooseTopic(i){$('theme'+tid)?.classList.remove('active');tid=i;processIdx=-1;$('theme'+i)?.classList.add('active');showTopic();if(innerWidth<886)$('topicDetail').scrollIntoView({behavior:'smooth'})}
function showTopic(){
 const el=$('topicDetail'),t=T[tid];if(!t){el.innerHTML='<div class="empty">일치하는 항목이 없어요.</div>';return}
 const [group,label,members,procs]=t,items=procs[processIdx]?.[2];const rank=([c,m])=>Number(c===P[sel].code)*2+Number(indexMap.has(c))+(query&&norm(c+m).includes(norm(query))?8:0);
 const rows=members.filter(([c])=>!items||items.some(x=>x[0]===c)).sort((a,b)=>rank(b)-rank(a));
 el.innerHTML=`<div class="sideTitle"><div><small>${esc(group)}</small><h2>${esc(label)} <span class="accent">${rows.length}종목</span></h2></div><button class="under" onclick="go('b')">차트로 ${icon('next')}</button></div>
 ${group==='미분류'?'<p class="subtitle2">검토 대기 항목은 같은 테마 비교에서 제외해요.</p>':''}
 ${procs.length?`<select aria-label="공정 선택" class="field" onchange="processIdx=+this.value;showTopic()"><option value="-1">전체 공정·분야 (${procs.length})</option>${procs.map(([stage,name,arr],k)=>`<option value="${k}" ${k===processIdx?'selected':''}>${esc([stage,name].filter(Boolean).join(' / '))} (${arr.length})</option>`).join('')}</select>`:''}
 <div class="chips">${procs.slice(0,5).map(([st,name],k)=>`<button class="${processIdx===k?'active':''}" onclick="processIdx=processIdx===${k}?-1:${k};showTopic()">${esc(name)}</button>`).join('')}</div>
 <p class="subtitle2">↗ 표시는 기존 사이트의 통합시장 박스로 열려요.</p>
 <div class="members">${rows.map(([c,m])=>{let p=procs[processIdx]||procs.find(p=>p[2].some(x=>x[0]===c)),role=p?.[2].find(x=>x[0]===c)?.[1];return '<div>'+member(c,m,[c,role||p?.[1]].filter(Boolean).join(' · '))+(catalog28.has(c)?`<button class="under" onclick="select26('${c}')">종목 연구 ›</button>`:'')+'</div>'}).join('')}</div>`
}

let log3=live.ledger,dt=live.study.date,market3='UN',sig3='',code3='',topic3='',hist3=false,word3='';
const day3=()=>log3.days[dt],rows3=()=>Object.entries(day3().items).filter(([c,r])=>r[market3]&&(!sig3||r[market3].signal===sig3)).sort((a,b)=>b[1][market3].value-a[1][market3].value);
const price3=(x)=>x==null?'—':n(x), tag3=(x)=>'<span class="xmark '+(x==='150B'?'v150':x==='500B'?'v500':'gray')+'">'+esc(x)+'</span>';
const source3=(url,label='근거 보기')=>typeof url==='string'&&/^https:\/\//i.test(url)?'<a class="src" href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+label+' ↗</a>':'';
const mname3=()=>market3==='UN'?'통합시장':'정규장';
function reset3(){shown12.clear();expanded11=false;code3=topic3=theme6='';render()}
function archiveView(){
 const day=day3();
 return `${hist3?'<div class="pagehistory5">'+historyPanel()+'</div>':detail10?context5()+dailyPanel(day):`<div id="mat12" data-tone="A">${context5()}${dailyPanel(day)}</div>`}
 <div class="issuebar"><div class="morefile"><button class="pill" onclick="$('jsonFile').click()">최신 기록 불러오기</button><button class="pill" onclick="save3()">기록 내보내기</button></div><small>${Object.keys(log3.days).length}일 마감 · 과거 메모 ${n(Object.values(log3.notes).reduce((s,v)=>s+Object.keys(v).length,0))}건</small></div>`
}
function pickCode(c){if(theme6&&day3().items[c]?.theme!==theme6)theme6='';code3=c;topic3=day3().items[c]?.theme||'';render();reveal3()}

function detailIssue(c){
 let r=day3().items[c],v=r[market3],i=indexMap.get(c),d=P[i],ok=market3==='UN'&&d?.b.at(-1)[0]===dt;
 const other=market3==='UN'?'KRX':'UN',o=r[other];
 const panelH=kPanel(c,market3,dt);
 return `<article class="box focus3"><div class="split"><div><div class="flex"><h2>${esc(r.name)}</h2>${labSignal(v.signal)}</div><small>${c} · ${esc(r.theme)}</small></div><div class="right"><b class="money">${n(v.close)}원</b> <b class="red">${pc(v.change)}</b><br><small>${mname3()} 종가</small></div></div>
 ${labFocus(c,r,v,kChart)}${panelH}
 ${ok?`<div class="kextra"><span>3일선 <b>${n(ma(d,3))}</b> · 이격 ${pc(d.gap,1)}</span></div>`:''}
 ${r.time?'<small>'+esc(r.time)+'</small>':''}${r.after?'<div class="post3"><b>정규장 이후</b> '+esc(r.after)+' '+source3(r.afterSource,'공시')+'</div>':''}<div class="four"><section class="unit3"><h3><span class="num">차</span> 기준봉과 종가</h3>
 ${kChart?.ref?.sig==='500B'?`<p><b>${kDate(kChart.ref.day)} 500억봉</b> · ${n(kChart.ref.value/1e8)}억 원</p><p>시가 ${n(kChart.ref.open)}원 · 종가 ${n(kChart.ref.close)}원</p><small>${kChart.ref.day===dt?'기준봉 발생일':('기준봉 종가 대비 '+pc((v.close/kChart.ref.close-1)*100))}</small>`:'<p>확인된 500억 기준봉이 없어요.</p><small>당일 종가 '+n(v.close)+'원 · '+esc(v.signal)+'</small>'}</section>
 <section class="unit3"><h3><span class="num">시</span> ${esc(day3().headline)}</h3><p>같은 이슈로 분류된 종목</p><div class="track3">${Object.entries(day3().items).filter(([code,x])=>c!==code&&x[market3]&&x.theme===r.theme).map(([code,x])=>'<button class="badge" onclick="sig3=\'\';pickCode(\''+code+'\')">'+esc(x.name)+' ›</button>').join('')||'<small>해당 시장 조건 통과 종목 중 추가 확인 없음</small>'}</div></section></div>
 <div class="split"><button class="pill" onclick="openTimeline3('${c}')">재료 이력 ›</button>${i!=null?`<button class="pill" onclick="studyStock6(${i})">종목 연구 ›</button>`:''}${ok?`<button class="chartgo" onclick="focusBox(${i})">박스 차트 ›</button>`:`<a class="chartgo" href="https://kaeng3.github.io/kimilcheong-500b/box-levels.html?session=${market3==='UN'?'integrated':'regular'}&code=${c}" target="_blank" rel="noopener noreferrer">현재 박스 ↗</a>`}</div>
 ${o?'<small style="display:block;margin-top:10px">'+(other==='UN'?'통합시장':'정규장')+'에서도 '+esc(o.signal)+' 통과 · 종가 '+n(o.close)+'원</small>':''}</article>`
}
function records3(q='',code=''){
 const k=norm(q);let out=[];
 const dates=[...new Set([...Object.keys(log3.days),...Object.keys(log3.notes)])].sort().reverse();
 for(let date of dates){
 const notes=log3.notes[date]||{},items=log3.days[date]?.items||{};
 for(let c of new Set([...Object.keys(items),...Object.keys(notes)])){
 if(code&&c!==code)continue;
 const d=items[c],old=notes[c],name=d?.name||log3.names[c]||names.get(c)||c;
 if(k&&!norm([name,date,c,d?.theme,d?.reason,d?.after,d?.status,...(old||[])].join(' ')).includes(k))continue;
 out.push({date,c,name,d,old});
 }}return out
}
function tile3({date,c,name,d,old},slim=false){
 let labels=d?['UN','KRX'].filter(k=>d[k]).map(k=>`${k==='UN'?'통합':'정규'} ${esc(d[k].signal)} · ${pc(d[k].change)} · ${n(d[k].value/1e8)}억 · ${n(d[k].volume)}주`).join(' / '):'';
 return `<article class="journal ${slim?'slim':'box'}"><div class="split"><span class="small muted">${date} · ${c}</span>${tag3(d?d.status:old[0])}</div><h3 style="margin-top:4px">${esc(name)} ${esc(d?.theme||old?.[3]||'')}</h3>${d?'<small>'+labels+'</small>':''}
 <p>${esc(d?.reason||old?.[1])} ${source3(d?d.source:old?.[2])}</p>
 ${d?.after?'<div class="post3"><b>정규장 이후</b> '+esc(d.after)+' '+source3(d.afterSource)+'</div>':''}
 ${d&&old?'<details style="margin-top:9px" class="small muted"><summary>기존 뉴스 메모</summary>'+esc(old[1])+' '+source3(old[2])+'</details>':''}
 <div class="split">${d&&(d.UN||d.KRX)?`<button class="under" onclick="jump3('${date}','${c}')">이날 재차거시 ›</button>`:''}${!slim?`<button class="under" onclick="openTimeline3('${c}')">이 종목 전체 이력 ›</button>`:''}</div></article>`
}
function jump3(date,c){if(!detail10)savedList10=null;returning10=false;detail10=true;tuckedH=true;labMacro=false;theme6='';dt=date;code3=c;let item=day3().items[c];market3=item.UN?'UN':'KRX';topic3=item.theme;sig3='';hist3=false;go('r');reveal3()}
function openTimeline3(c){const a=records3('',c);popup((names.get(c)||c)+' · 재료 이력',`<div id="archiveDialog"><p class="rp">날짜별 기록 ${a.length}건 · 장후 공시는 앞선 상승 원인과 구분해요.</p>${a.map(x=>tile3(x,true)).join('')||'<div class="empty">이 종목에 저장된 메모가 없어요.</div>'}</div>`)}
function historyPanel(){return `<h1 style="margin:4px 0 12px">종목별 재료 이력</h1><div class="search3"><input type="search" aria-label="종목·재료 검색" placeholder="종목명, 코드, 재료, 날짜 검색" class="field" value="${esc(word3)}" oninput="word3=this.value;paintHistory()"></div><div class="options">${['전체',P[sel].name,'구글','리튬','의료 AI'].map((k,i)=>`<button class="pill" onclick="word3=${i===0?"''":i===1?'P[sel].name':"'"+k+"'"};render()">${esc(k)}</button>`).join('')}</div><div id="histRes"></div>`}
function paintHistory(num=24){let a=records3(word3);$('histRes').innerHTML='<p class="rp">'+a.length+'건 · 같은 날 같은 종목의 기존 메모는 접어서 표시해요. 미확인·정정도 포함해요.</p>'+a.slice(0,num).map(x=>tile3(x)).join('')+(num<a.length?'<button class="pill" onclick="paintHistory('+(num+36)+')">다음 36건 더 보기</button>':'')}
function save3(){let url=URL.createObjectURL(new Blob([JSON.stringify(log3)],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download='500B-Issues.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),3000)}
function validate3(o){
 const okDate=k=>/^\d{4}-\d\d-\d\d$/.test(k),okCode=k=>/^[A-Z0-9]{6}$/.test(k);
 if(o?.schema!=='500B-issues/1'||!o.notes||!o.names||!Object.keys(o.days).length)throw Error();
 for(let [date,v] of Object.entries(o.days)){
 if(!okDate(date)||typeof v.headline!=='string'||typeof v.summary!=='string'||!v.items)throw Error();
 for(let [c,it] of Object.entries(v.items)){
 if(!okCode(c)||!it.name||typeof it.theme!=='string')throw Error();
 for(let s of [it.UN,it.KRX].filter(Boolean))if(!['500B','150B'].includes(s.signal)||![s.value,s.volume,s.change,s.close].every(Number.isFinite)||(s.volumeRatio!=null&&!Number.isFinite(s.volumeRatio)))throw Error()
 }}
 for(let [date,notes] of Object.entries(o.notes))if(!okDate(date)||Object.entries(notes).some(([c,z])=>!okCode(c)||!Array.isArray(z)))throw Error();
 return o
}
$('jsonFile').onchange=async e=>{
 try{let f=e.target.files[0];if(!f)return;let v=validate3(JSON.parse(await f.text()));for(let k of ['days','notes','names'])log3[k]={...log3[k],...v[k]};dt=live.study.date;sig3='';hist3=false;detail10=false;savedList10=null;returning10=false;lastRead10='';reset3();notify('기록을 현재 창에 불러왔어요')}catch{notify('기록 형식을 확인해 주세요.')}finally{e.target.value=''}
};

const cacheK=live.cacheK;
const THRESHOLD = 50_000_000_000;
function integer(value, positive = false) {
  if (value === null || value === undefined || typeof value === 'boolean') throw Error('숫자 누락');
  const text = String(value).replaceAll(',', '').trim();
  if (!/^\d+$/.test(text)) throw Error('0 이상의 정수 필요');
  const number = Number(text);
  if (!Number.isSafeInteger(number) || (positive && number <= 0)) throw Error('숫자 범위 오류');
  return number;
}
function evaluate(row) {
  return evaluateWithTurnover(row, THRESHOLD, Infinity);
}
function evaluate150(row) {
  return evaluateWithTurnover(row, 15_000_000_000, THRESHOLD);
}
function evaluateWithTurnover(row, minimum, maximum) {
  const result = {...row};
  try {
    for (const key of ['open','high','low','close','previous_close']) result[key] = integer(row[key], true);
    result.value = integer(row.value);
    const {open:o,high:h,low:l,close:c,previous_close:p,value:v} = result;
    if (!(l <= Math.min(o,c) && Math.max(o,c) <= h)) throw Error('OHLC 가격 범위 오류');
    result.gates = [v >= minimum && v < maximum, h*100 >= l*115, h*100 >= p*115, c*100 >= o*109];
    result.status = result.gates.every(Boolean) ? 'match' : 'rejected';
  } catch {
    result.status = 'unresolved'; result.gates = null;
    result.warning ||= '가격·거래대금 또는 전일 종가 미확인';
  }
  if (result.warning) result.status = 'unresolved';
  return result;
}


let kChart=null,kZoom=false,kActive=-1,kPicks={},kMarks=new Set([3,10,20,120]),kWindow=20;
const kValid=r=>Array.isArray(r)&&r.length>=6&&/^\d{4}-\d\d-\d\d$/.test(r[0])&&r.slice(1,6).every(Number.isFinite)&&r[3]>0&&r[5]>=0&&r[2]>=Math.max(r[1],r[4])&&r[3]<=Math.min(r[1],r[4]);
const kDate=d=>d.slice(5).replace('-','/');
const kVolume=(b,i= b.length-1)=>i<4?null:b.slice(i-4,i+1).reduce((r,t)=>r+t[5],0)/5;
function kContext(c,m,end,boxChart){
 const item=log3.days[end]?.items[c]?.[m],d=P[indexMap.get(c)],id=c+'_'+m+'_'+end;
 const saved=m==='UN'?d?.b:cacheK.krx[c],inScope=saved?.at(-1)?.[0]===end;
 let b;
 if(!boxChart&&Array.isArray(item?.bars)&&item.bars.length){
   if(!item.bars.every(kValid))return null;
   b=item.bars.filter(t=>t[0]<=end).slice(-120);
 }else if(inScope)b=saved;
 if(!b?.length&&item&&kValid([end,...(item.ohlc||[]),item.volume]))b=[[end,...item.ohlc,item.volume]];
 if(!b?.length||b.at(-1)[0]!==end||!b.every(kValid)||b.some((t,i)=>i>0&&b[i-1][0]>=t[0]))return null;
 if(item&&(b.at(-1)[4]!==item.close||b.at(-1)[5]!==item.volume||item.ohlc?.some((p,k)=>p!==b.at(-1)[k+1])))return null;
 let all=[];
 b.forEach(([day,open,high,low,close,volume,rawValue,rawPrev],i)=>{
 let row=log3.days[day]?.items[c]?.[m],proof=b===saved?cacheK.hits[m][c]?.[day]:null;
 const isSame=row&&row.volume===volume&&row.close===close&&[open,high,low,close].every((v,j)=>row.ohlc?.[j]===v);
 const rawOK=Number.isSafeInteger(rawValue)&&rawValue>0&&Number.isSafeInteger(rawPrev)&&rawPrev>0;
 let value=isSame?row.value:rawOK?rawValue:proof?.[1],prev=isSame?row.previousClose:rawOK?rawPrev:proof?.[2];
 if(!Number.isFinite(value)||!prev||volume<=0)return;
 let stock={open,high,low,close,volume,value,previous_close:prev},sig=evaluate(stock).status==='match'?'500B':evaluate150(stock).status==='match'?'150B':'';
 if(sig)all.push({i,day,sig,value,volume,open,close,high,low,partial:!isSame&&!!proof?.[3]});
 });
 const fives=all.filter(t=>t.sig==='500B').reverse(),alt=all.filter(t=>t.sig==='150B').at(-1);
 const ref=fives.find(t=>t.day===kPicks[id])||fives[0]||alt;
 let available=windows9.filter(x=>x<=b.length);
 if(!available.includes(b.length)&&b.length>0)available.push(b.length);
 const wanted=preview9?.id===id?preview9.days:kWindow;
 let length=available.find(x=>x>=wanted)||available.at(-1);
 const pre=prior5(c,m,saved,b,end),cs=[0];
 for(let v of pre.concat(b.map(r=>r[4])))cs.push(cs.at(-1)+v);
 const q={id,c,m,end,d,b,ref,all,fives,boxChart,available,length,latest:b.at(-1),start:b.length-length,pre,cs};
 q.box=levels6(q);return q;
}
function kPanel(code,market,date,boxChart=false){
 const q=kChart=kContext(code,market,date,boxChart);kActive=-1;
 if(preview9&&preview9.id!==q?.id)preview9=null;
 if(!q)return '<div class="kblank muted">주가와 거래량을 대조할 일봉이 부족해요.</div>';
 const {ref,b,latest,available,fives}=q,real=ref?.sig==='500B',last=b.length-1;
 const multiple=fives.length>1,info=real?(multiple?`<select aria-label="500억 기준봉 날짜" onchange="selectK(this.value)">${fives.map(z=>'<option value="'+z.day+'" '+(ref.day===z.day?'selected':'')+'>'+kDate(z.day)+' · 500억봉</option>').join('')}</select>`:kDate(ref.day)+' · 500억봉'):ref?kDate(ref.day)+' · 150억봉 참고':'500억봉 미확인';
 const avg=kVolume(b,last-1),ratio=avg>0?latest[5]/avg:log3.days[date]?.items[code]?.[market]?.volumeRatio;
 q.ratio=ratio;
 const color=real?'':ref?'alt':'none';
 const simpleH=view==='r'&&!kZoom&&!boxChart;
 const title=kZoom?esc(log3.days[date]?.items[code]?.name||q.d?.name||code)+' · 일봉':boxChart?'일봉':'차트 · 일봉';
 return `<section data-depth="${bands&&q.box?bandCount6:0}" class="krpanel ${simpleH?'quickH'+(labTweak?' unfoldedH':''):''} ${kZoom&&!boxChart?'kfull':''}" aria-label="한국식 일봉과 거래량">
 <div class="khead"><div><h3>${simpleH?'일봉 · '+q.length+'일':title}</h3>${simpleH?labChartControl(q):''}<span class="kscope">${market==='KRX'?'정규장':'통합시장'} · ${kDate(date)}</span></div>
 <div class="picked ${color}">${real?'기준봉 ':''}${info}</div></div>
 <div class="ksettings"><div class="klegend">${maButtons5(q)}</div>
 <div class="kterms">${available.map(z=>`<button aria-label="최근 ${z}거래일" aria-pressed="${q.length===z}" onclick="rangeK(${z})">${z}일</button>`).join('')}${boxChart?'':`<button class="ic" aria-label="${kZoom?'확대 닫기':'일봉 확대'}" onclick="magnifyK()">${icon(kZoom?'x':'max')}</button>`}</div></div>
 ${key5(q)}${simpleH&&bands&&q.box&&!labTweak?`<div class="nearH"><b class="sup">지지 ${n(q.box.lo)}</b><b class="res">저항 ${n(q.box.hi)}</b><button onclick="priceTable6()">전체 가격표 ${icon('next')}</button></div>`:''}<div class="krdata" id="kohlc"></div><div class="avglist5" id="avgvalues5"></div>
 <div id="kplot" role="img" aria-label="일봉. 좌우 방향키로 날짜 선택" tabindex="0"><div class="kpricepane" id="kpane"></div>
 <div class="kvolhead" id="kvhead"></div><div id="kvpane" class="kvolpane"></div></div>
 <div class="kstats"><span>${kDate(date)} 거래량 <b>${n(latest[5])}주</b></span>
 ${ratio!=null?'<span>직전 5일 평균 대비 <b>'+ratio.toFixed(2)+'배</b></span>':''}
 ${real&&ref.i!==last?'<span>기준봉 거래량 <b>'+n(ref.volume)+'주</b></span><span class="noteK">기준봉 대비 '+(latest[5]*100/ref.volume).toFixed(1)+'%</span>':''}
 ${real&&ref.i===last?'<span class="noteK">당일이 기준봉</span>':''}
 </div>
 <div class="kfoot"><span>${real?('기준봉 시가 '+n(ref.open)+' · 저가 '+n(ref.low)+' · 고가 '+n(ref.high)):(ref?'확인된 500억봉이 없어 150억봉을 참고로 표시해요.':'확인된 500억봉이 없어요.')}</span>
 ${ref&&ref.i<q.start?'<button onclick="showRefK()">기준일 포함해서 보기 ›</button>':''}
 ${real&&fives.length>1&&ref!==fives[0]?'<button onclick="selectK(\''+fives[0].day+'\')">최근 기준봉 복원</button>':''}</div>
 ${market==='KRX'?'<div class="tiny muted">정규장 과거 기준봉은 거래대금과 전일 종가까지 확인한 날만 표시해요.'+(ref?.partial?' 선택한 날짜는 일부 종목만 수집됐어요.':'')+'</div>':''}
 ${b.length===1?'<div class="tiny muted">이 날짜에 저장된 일봉은 한 개예요.</div>':''}
 </section>`
}
// Only explicit chart controls belong to this browser preference.
// Temporary reference previews and the amount of history available belong to a single chart.
const chartKey9='kimilcheong.500b.chart.v1', windows9=[20,60,120];
let preview9=null, storageNotice9=false;
function readChart9(){
 let obj;
 try{obj=JSON.parse(localStorage.getItem(chartKey9))}catch{return {}}
 if(!obj||typeof obj!=='object'||Array.isArray(obj))return {};
 const saved={};
 if(Array.isArray(obj.averages)&&obj.averages.length<=periods5.length&&obj.averages.every(p=>periods5.includes(p))){
   saved.averages=periods5.filter(p=>obj.averages.includes(p))
 }
 if(windows9.includes(obj.days))saved.days=obj.days;
 if(typeof obj.box==='boolean')saved.box=obj.box;
 if([1,3,5].includes(obj.depth))saved.depth=obj.depth;
 return saved
}
function restoreChart9(){
 const saved=readChart9();
 if(saved.averages!==undefined)kMarks=new Set(saved.averages);
 if(saved.days!==undefined)kWindow=saved.days;
 if(saved.depth!==undefined)bandCount6=saved.depth;
 if(saved.box!==undefined){bandTouched6=true;bands=saved.box}
}
function saveChart9(change){
 try{
   // Merge just the changed fields so separate open tabs do not overwrite other preferences.
   localStorage.setItem(chartKey9,JSON.stringify({...readChart9(),...change}))
 }catch{
   if(!storageNotice9){
     storageNotice9=true;
     const note=document.getElementById('chartStorageNote');
     if(note)note.textContent='브라우저 저장이 제한되어 차트 설정은 이 창에서만 유지돼요.';
     notify('브라우저 저장이 제한되어 차트 설정은 이 창에서만 유지돼요.')
   }
 }
}
function rangeK(v){
 if(!kChart?.available.includes(v))return;
 if(windows9.includes(v)){
   kWindow=v;preview9=null;
   saveChart9({days:kWindow})
 }else{
   // A short listing may have a special 7-, 41- or 68-day button.
   preview9={id:kChart.id,days:v}
 }
 render()
}
function toggleK(p){
 if(!periods5.includes(p))return;
 if(kMarks.has(p))kMarks.delete(p);else kMarks.add(p);
 saveChart9({averages:periods5.filter(v=>kMarks.has(v))});
 render()
}
function selectK(day){
 if(!kChart)return;
 const target=kChart.fives.find(z=>z.day===day);
 if(!target)return;
 kPicks[kChart.id]=day;
 const days=kChart.b.length-target.i;
 preview9=days>kWindow?{id:kChart.id,days}:null;
 render()
}
function showRefK(){
 if(!kChart?.ref)return;
 preview9={id:kChart.id,days:kChart.b.length-kChart.ref.i};
 render()
}
function magnifyK(){kZoom=!kZoom;render()}
function kWire(){
 let el=$('kplot');if(!el||!kChart)return;
 const hover=e=>{let q=kChart;if(!q||!q.dx)return;let xx=e.clientX-el.getBoundingClientRect().left;const next=Math.min(q.b.length-1,Math.max(q.start,q.start+Math.floor((xx-5)/q.dx)));if(next!==kActive){kActive=next;kPaint()}};
 for(let id of ['kpane','kvpane']){
 const node=$(id);node.onpointermove=hover;node.onpointerdown=hover;
 }
 el.onpointerleave=e=>{if(e.pointerType==='mouse'){kActive=-1;kPaint()}};
 el.onkeydown=e=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;e.preventDefault();const q=kChart;let i=kActive<0?q.b.length-1:kActive;
 kActive=e.key==='Home'?q.start:e.key==='End'?q.b.length-1:Math.min(q.b.length-1,Math.max(q.start,i+(e.key==='ArrowLeft'?-1:1)));kPaint()};
 kPaint()
}
function kPaint(){
 const pane=$('kpane'),vp=$('kvpane'),q=kChart;
 if(!pane||!q||!vp)return;
 const {start,b,ref,latest,d,boxChart}=q,a=b.slice(start),last=b.length-1;
 const index=kActive<start?last:kActive,[date,o,hi,lo,c,v]=b[index],w=pane.clientWidth,h=pane.clientHeight,vh=vp.clientHeight;
 if(!w||!h)return;
 const fs=document.documentElement.classList.contains('big')?14:w<450?11.5:12.5;
 const z=bands?q.box:null,visible6=visibleLevels6(z);
 const largest6=Math.max(...a.map(r=>r[2]),...visible6.map(t=>t.p));
 const labelWidth6=Math.ceil((largest6>=1000000?5.85:largest6>=100000?4.75:4.15)*fs)+(z?13:2);
 const link6=z?(w<420?10:15):1;
 const right=w-labelWidth6-link6,dx=(right-10)/a.length,bw=Math.max(.9,Math.min(28,dx*.66)),x=i=>5+(i+.5)*dx;q.dx=dx;
 const gray='var(--muted)',grid='var(--kgrid)',red='var(--sun)',blue='var(--sea)',gold='var(--ref)';
 const col=(v,p)=>v>p?red:v<p?blue:gray;
 const layers=periods5.filter(p=>kMarks.has(p)&&p<=b.length+q.pre.length).map(p=>[p,a.map((r,i)=>avg5(q,p,i+start))]);
 const values=layers.flatMap(x=>x[1]).concat(visible6.map(t=>t.p)).filter(v=>v!=null),max=Math.max(...a.map(r=>r[2]),...values),min=Math.min(...a.map(r=>r[3]),...values);
 const y=v=>26+(h-42)*(max-v)/Math.max(1,max-min);
 const vmas=a.map((r,i)=>kVolume(b,i+start)),topVol=Math.max(1,...a.map(r=>r[5]),...vmas.filter(v=>v!=null));
 const yvol=v=>vh-22-(vh-29)*v/topVol;
 const text=(x,y,s,fill=gray,anchor='start',size=fs,bold=false)=>`<text x="${x}" y="${y}" text-anchor="${anchor}" fill="${fill}" font-size="${size}" font-weight="${bold?700:500}">${s}</text>`;
 const line=(x,y,xx,yy,color,dash='',width=1)=>`<line x1="${x}" y1="${y}" x2="${xx}" y2="${yy}" stroke="${color}" stroke-width="${width}" stroke-dasharray="${dash}"/>`;
 const rect=(x,y,w,h,fill,opacity=1)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" opacity="${opacity}"/>`;
 const poly=(ar,f,fill,sw)=>{let pts=ar.map((v,i)=>v==null?'':x(i)+','+f(v)).filter(Boolean);return pts.length>1?`<polyline points="${pts.join(' ')}" stroke="${fill}" stroke-width="${sw}" fill="none" stroke-linejoin="round"/>`:''};
 const badge=l=>{
   let x0=right+link6,tone=l.current?'var(--priceInk)':l.color;
   const font=l.current?fs:fs-.4;
   return `<g class="price6" data-side="${l.side||'close'}" data-price="${l.p}" data-level="${l.rank||0}">`+
     rect(x0,l.at-9.5,labelWidth6,19,l.current?l.color:l.fill,l.current||l.rank===1?1:.68)+
     (l.rank?text(x0+3,l.at+fs*.29,String(l.rank),tone,'start',fs-2,true):'')+
     text(w-3,l.at+fs*.33,n(l.p),tone,'end',font,l.current||l.rank===1)+'</g>'
 };
 let g=background5(q,x,dx,rect,17,h),vol=background5(q,x,dx,rect,0,vh-22),fg='';
 const points=ref&&ref.i>=start?ref.i-start:-1;
 if(points>=0){
 let bx=x(points),color=ref.sig==='500B'?gold:'var(--ink150)';
 let ex=Math.max(38,Math.min(bx,right-38));
 fg+=line(bx,17,bx,Math.max(y(ref.high)-3,17),color,'2 2',1.4)+`<path d="M${bx-4} 15h8l-4 5z" fill="${color}"/>`+text(ex,12,ref.sig==='500B'?'500억봉':'150억봉',color,'middle',fs,true)
 }
 const close=latest[4],lastP=b.at(-2)?.[4]??latest[1],closeCol=col(close,lastP);
 const labels=labels5(z,close,y,h,closeCol);
 const rough=Math.max(1,(max-min)/4.7),exp=10**Math.floor(Math.log10(rough)),tick=Math.ceil([1,1.5,2,2.5,3,4,5,7.5,10].find(j=>j*exp>=rough)*exp);
 for(let p=Math.ceil(min/tick)*tick;p<=max;p+=tick){
 if(!z||!visible6.some(t=>Math.abs(y(p)-y(t.p))<10))g+=line(0,y(p),right,y(p),grid);if(labels.every(l=>Math.abs(y(p)-l.at)>18))g+=text(w-3,y(p)+4,n(p),gray,'end')
 }
 const ticks=Math.min(a.length,w<420?3:5);
 for(let i=0;i<ticks;i++){let k=ticks===1?0:Math.round(i*(a.length-1)/(ticks-1)),cx=x(k);
 g+=line(cx,19,cx,h,grid,'3 4');vol+=line(cx,0,cx,vh-22,grid,'3 4')+text(ticks===1?cx:i===0?2:i===ticks-1?right-1:cx,vh-5,kDate(a[k][0]),gray,ticks===1?'middle':i===0?'start':i===ticks-1?'end':'middle')}
 g+=line(right,18,right,h,grid);vol+=line(right,0,right,vh-21,grid)+line(0,vh-21,right,vh-21,grid)+line(0,yvol(topVol/2),right,yvol(topVol/2),grid,'3 4');
 for(const l of visible6){
   const primary=l.rank===1;
   if(primary&&q.boxChart){const band=proof08(z.piv,l.p);const top08=y(band.hi),bot08=y(band.lo);
   g+='<rect x="0" width="'+right+'" y="'+top08+'" height="'+Math.max(1,bot08-top08)+'" fill="'+l.color+'" opacity=".11"/>'}
   g+=`<g class="level6" data-price="${l.p}" data-side="${l.side}" data-level="${l.rank}" opacity="${primary?1:l.rank<=3 ? .74:.53}">`+
    line(0,y(l.p),right,y(l.p),l.color,primary?'7 4':'4 4',primary?1.6:1.15)+'</g>'
 }
 a.forEach(([t,op,high,low,end,qty],i)=>{
 let tone=col(end,op),xm=x(i);
 g+=line(xm,y(high),xm,y(low),tone,'',Math.min(1.3,bw))+rect(xm-bw/2,y(Math.max(end,op)),bw,Math.max(1.2,Math.abs(y(op)-y(end))),tone);
 vol+=rect(xm-bw/2,yvol(qty),bw,Math.max(0,vh-22-yvol(qty)),tone,.84)
 });
 layers.forEach(([p,ar])=>{
   let color='var(--t'+p+')',pts=ar.filter(t=>t!=null);
   g+='<g data-ma="'+p+'">'+poly(ar,y,color,p===3?1.75:1.55)+(pts.length===1?`<circle cx="${x(ar.length-1)}" cy="${y(pts[0])}" r="3.5" fill="${color}"/>`:'')+'</g>'
 });
 $('avgvalues5').innerHTML=layers.map(([p,ar])=>`<span style="color:var(--t${p})">${p}일 ${n(ar[index-start])}</span>`).join('');
 vol+=poly(vmas,yvol,'var(--volma)',1.6);
 let top=Math.max(...a.map(r=>r[2])),ki=a.findIndex(r=>r[2]===top),isRight=x(ki)>right/2;
 let tx=isRight?4:right-4,align=isRight?'start':'end';
 if(points<0||Math.abs(tx-x(points))>fs*11)fg+=text(tx,12,'고가 '+n(top),red,align,fs,true);
 fg+=line(0,y(close),right,y(close),closeCol,'3 3');
 for(let l of labels){
   fg+=line(right,y(l.p),right+link6,l.at,l.color,'',l.current?1.45:1.05)+badge(l)
 }
 const numShort=v=>v>=10000?(v/1e4).toFixed(v>=1000000?0:1)+'만':n(v);
 vol+=text(w-2,fs,numShort(topVol),gray,'end',fs-1)+text(w-2,yvol(topVol/2)+3,numShort(topVol/2),gray,'end',fs-1);
 if(kActive>=start){
 let cx=x(index-start);fg+=line(cx,16,cx,h,gray,'3 3')+`<circle cx="${cx}" cy="${y(c)}" r="3.8" stroke="var(--fg)" stroke-width="1.4" fill="var(--card)"/>`;vol+=line(cx,0,cx,vh-22,gray,'3 3')
 }
 const wrap=(str,height)=>`<svg width="${w}" height="${height}" viewBox="0 0 ${w} ${height}" aria-hidden="true">${str}</svg>`;
 pane.innerHTML=wrap(g+fg,h);vp.innerHTML=wrap(vol,vh);
 const base=b[index-1]?.[4]??o;
 $('kohlc').innerHTML='<b>'+kDate(date)+'</b>'+['시','고','저','종'].map((t,i)=>'<span>'+t+' <b style="color:'+col([o,hi,lo,c][i],base)+'">'+n([o,hi,lo,c][i])+'</b></span>').join('');
 const avg=kVolume(b,index);
 $('kvhead').innerHTML='<span>거래량 <b>'+n(v)+'주</b></span><small>'+(avg==null?'5일 평균 미확인':'━ 5일 평균 '+n(avg)+'주')+'</small>'
}
window.addEventListener('resize',kPaint);
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('modal').open){if(kZoom)magnifyK();else if(zoom){zoom=false;render()}else{kActive=-1;kPaint()}}});
function spark(d){return L04.mini23(d.b)}
const pre5=live.pre5;

const periods5=[3,5,10,20,60,120];
const avg5=(q,len,i)=>{
 const j=q.pre.length+i+1;
 if(j<len)return null;
 return (q.cs[j]-q.cs[j-len])/len
};
// A moving average may use pre-window closes, never future or cross-market prices.
function prior5(code,market,saved,rows,end){
 let old=market==='UN'&&saved?.[0]?.[0]==='2026-07-07' ? pre5[code]||[]:[];
 if(rows===saved)return old.map(r=>r[1]);
 let current=rows.map(r=>[r[0],r[4]]);
 const extend=prior=>{
   const j=prior.findIndex(r=>r[0]===current[0][0]);
   if(j<=0)return;
   const overlap=prior.slice(j).filter(t=>t[0]<=current.at(-1)[0]);
   if(!overlap.length||!overlap.every((t,i)=>t[0]===current[i]?.[0]&&t[1]===current[i][1]))return;
   current=prior.slice(0,j).concat(current)
 };
 const days=Object.keys(log3.days).filter(k=>k<=end).sort().reverse();
 for(let day of days){
   if(current.length>=rows.length+119)break;
   let series=log3.days[day]?.items[code]?.[market]?.bars;
   if(Array.isArray(series)&&series.length&&series.every((r,i)=>kValid(r)&&r[0]<=day&&(!i||series[i-1][0]<r[0])))extend(series.map(t=>[t[0],t[4]]))
 }
 if(saved)extend(old.concat(saved.map(t=>[t[0],t[4]])));
 return current.slice(0,current.length-rows.length).slice(-119).map(t=>t[1])
}
function rolling5(b){
 let ar=b.slice(-100);
 if(ar.length<2)return null;
 if(ar.length<100){let top=ar.reduce((a,t)=>t[2]>a[2]?t:a);return [top[2],top[0],ar.at(-1)[0],true]}
 for(let i=94;i>=5;--i){
   const before=ar.slice(i-5,i).map(t=>t[2]),after=ar.slice(i+1,i+6).map(t=>t[2]),p=ar[i][2];
   if(p>=Math.max(...before)&&p>Math.min(...before)&&p>Math.max(...after))return [p,ar[i][0],ar.at(-1)[0],false]
 }
 return null
}
function levels5(q){
 const isSaved=q.m==='UN'&&q.d?.b===q.b;
 if(isSaved){let z=levels(q.d);return {...z,source:manual[q.c]?'수동 고점':q.d.anchor[3]?'기간 최고가':'기준 고점',day:!manual[q.c]&&q.d.anchor[1],full:true}}
 const anchor=rolling5(q.b);
 if(!anchor)return null;
 const p=anchor[0],values=boxPrices(p),close=q.latest[4];
 return {anchor:p,lo:values.filter(x=>x<close).at(-1),hi:values.find(x=>x>close),source:anchor[3]?'기간 최고가':'기준 고점',day:anchor[1]}
}
const badge5=(s)=>s==='500B'?'v500':'v150';
const boxToggle5=()=>`<label class="boxcheck"><input type="checkbox" aria-label="박스 지지·저항" onchange="toggleBoxes5(this.checked)" ${bands?'checked':''}><span>박스 지지·저항</span></label>`;
function toggleBoxes5(on){
 bandTouched6=true;bands=on;
 saveChart9({box:bands,depth:bandCount6});
 let keep=zoom?document.querySelector('.lens'):kZoom?document.querySelector('.kfull'):null,top=keep?.scrollTop;
 render();
 if(keep){let refreshed=document.querySelector(zoom?'.lens':'.kfull');if(refreshed)refreshed.scrollTop=top}
}
function maButtons5(q){
 const total=q.b.length+q.pre.length;
 return periods5.map(p=>{
  let ready=total>=p,on=ready&&kMarks.has(p);
  return `<button aria-pressed="${on}" data-ma="${p}" aria-label="${p}일 이동평균선" title="${ready?p+'거래일 종가 평균':'종가 '+total+'개 확보 · '+p+'개 필요'}" ${ready?'onclick="toggleK('+p+')"':'disabled'}><i style="background:var(--t${p})"></i>${p}일선</button>`
 }).join('')
}
function key5(q){
 const count=s=>q.all.filter(t=>t.i>=q.start&&t.sig===s).length;
 return `<div class="key5"><div class="signals5"><span><i class="v500"></i>500억봉 <b>${count('500B')}</b></span><span><i class="v150"></i>150억봉 <b>${count('150B')}</b></span></div>${boxToggle5()}</div>
 ${strip5(q)}
 ${q.b.length+q.pre.length<120?'<div class="maLimit5">종가 '+(q.b.length+q.pre.length)+'개 확보 · 이력이 부족한 이평선은 비활성화돼요.</div>':''}`
}
function background5(q,x,dx,rect,top,bottom){
 return q.all.filter(t=>t.i>=q.start).map(t=>{
   const mid=x(t.i-q.start),w=Math.min(dx*.94,44);
   return `<g class="shade-${t.sig}" data-day="${t.day}">${rect(mid-w/2,top,w,bottom-top,'var(--bg'+t.sig.slice(0,3)+')')}</g>`
 }).join('')
}

let bandCount6=3, bandTouched6=false;
function levels6(q){
 const z=levels5(q);if(!z)return null;
 const a=calc08(q.b,z.anchor,q.latest[4]);
 return {...z,...a,...(a.used==='half'?{source:'60일 고점',day:null}:{})}
}
function visibleLevels6(z){
 if(!z)return [];
 return ['res','sup'].flatMap(key=>(key==='sup'?z.supports:z.resists).slice(0,bandCount6).map((p,j)=>({
   p,rank:j+1,side:key,color:'var(--'+key+')',fill:'var(--'+key+'bg)'
 })))
}
// Keep each price tag close to its actual level, with ordered, non-overlapping axis labels.
function labels5(z,close,y,h,closeCol){
 const arr=[...visibleLevels6(z),{p:close,color:closeCol,current:true}].sort((a,b)=>b.p-a.p);
 const top=18,bottom=h-12,gap=Math.min(22,(bottom-top)/Math.max(1,arr.length-1));
 const pool=[];
 arr.forEach((t,i)=>{
  let v=y(t.p)-gap*i;
  pool.push({v,n:1});
  while(pool.length>1&&pool.at(-2).v>pool.at(-1).v){
   let b=pool.pop(),a=pool.pop();
   pool.push({v:(a.v*a.n+b.v*b.n)/(a.n+b.n),n:a.n+b.n})
  }
 });
 let i=0;
 for(const g of pool){
  let offset=Math.max(top,Math.min(bottom-(arr.length-1)*gap,g.v));
  for(let j=0;j<g.n;j++){arr[i].at=offset+i*gap;i++}
 }
 return arr
}
function bandControls6(){
 return `<div class="levelCount6" role="group" aria-label="지지와 저항 각각 표시할 단계">${[1,3,5].map(v=>`<button type="button" aria-pressed="${v===bandCount6}" onclick="setBandCount6(${v})">${v}단</button>`).join('')}</div>`
}
function setBandCount6(n){
 if(![1,3,5].includes(n))return;
 bandCount6=n;toggleBoxes5(true)
}
function strip5(q){
 if(!bands)return '';
 const z=q.box;
 if(!z)return '<p class="muted small">해당 시장에서 박스 기준 고점을 확인할 수 없어요.</p>';
 const note=[];
 if(z.supports.length<bandCount6)note.push('지지 '+z.supports.length+'개');
 if(z.resists.length<bandCount6)note.push('저항 '+z.resists.length+'개');
 return `<div class="levels5 levels6" aria-label="박스권 가격">
 ${bandControls6()}
 <span class="two6"><span class="sup">지지 <b>${z.lo?n(z.lo)+'원':'범위 밖'}</b></span><span class="res">저항 <b>${z.hi?n(z.hi)+'원':'범위 밖'}</b></span></span>
 <span class="origin5">${methods08[z.used]} · ${z.source} ${n(z.used==="half"?z.top:z.anchor)}원${z.day?' · '+kDate(z.day):''}</span>
 <button class="table6" onclick="priceTable6()">전체 가격표 ›</button></div>
 ${note.length?'<div class="maLimit5">박스 범위 안에 '+note.join(' · ')+'만 있어요.</div>':''}`
}
function priceTable6(){
 const q=kChart;if(!q?.box)return;
 const z=q.box,c=q.latest[4],title=log3.days[q.end]?.items[q.c]?.name||q.d?.name||q.c;
 if(z.full)priceIndex5=q.d.i;
 const all=Math.max(z.supports.length,z.resists.length);
 const pair=(p,k)=>p?`<span class="${k}"><b>${n(p)}</b><small>${distPct(p,c)}</small></span>`:'<span class="muted">—</span>';
 popup(esc(title)+' · 전체 가격표',`<div class="copy ladder6">
 <small>${q.m==='UN'?'통합시장':'정규장'} · ${q.end} · 종가 ${n(c)}원</small>
 <p>${methods08[z.used]} · ${z.source} <b>${n(z.used==="half"?z.top:z.anchor)}원</b> ${z.day?kDate(z.day):''}${z.hit?' · 종가가 박스선과 일치':''}</p>
 ${z.full&&z.used!=="half"?`<form class="manual" onsubmit="event.preventDefault();setAnchor(this.elements.p.value)"><input name="p" type="number" min="1" max="999999999" inputmode="numeric" required value="${z.anchor}" aria-label="기준 고점"><button class="act">적용</button><button type="button" class="pill" onclick="setAnchor(0)">자동 복원</button></form>`:''}
 <div class="rung6 header6"><b class="sup">지지 (원)</b><span>차수</span><b class="res">저항 (원)</b></div>
 ${Array.from({length:all},(_,i)=>`<div class="rung6 ${i<bandCount6?'shown6':''}">${pair(z.supports[i],'sup')}<b>${i+1}차</b>${pair(z.resists[i],'res')}</div>`).join('')}
 <p>종가에 가까운 순서예요. 각 가격의 등락률은 종가와의 거리를 뜻해요. 선택한 방식의 가격을 호가에 맞춰 반올림해요.</p></div>`)
}

const annual15=live.annual15,compare15={"bigallRheld": ["3922", "65.48", "67.37", "-1.89"], "bigallRreact": ["3922", "47.09", "47.43", "-0.34"], "bigallRturn": ["3922", "14.23", "15.86", "-1.63"], "bigallSheld": ["4267", "57.11", "59.99", "-2.87"], "bigallSreact": ["4267", "36.0", "35.69", "0.31"], "bigallSturn": ["4267", "10.9", "12.82", "-1.93"], "bigearlyRheld": ["2468", "65.24", "67.65", "-2.41"], "bigearlyRreact": ["2468", "47.57", "47.87", "-0.3"], "bigearlyRturn": ["2468", "14.42", "16.78", "-2.36"], "bigearlySheld": ["2639", "57.98", "59.67", "-1.69"], "bigearlySreact": ["2639", "36.15", "34.67", "1.48"], "bigearlySturn": ["2639", "11.25", "12.71", "-1.46"], "biglateRheld": ["1454", "65.89", "66.9", "-1.02"], "biglateRreact": ["1454", "46.29", "46.69", "-0.4"], "biglateRturn": ["1454", "13.89", "14.3", "-0.41"], "biglateSheld": ["1628", "55.71", "60.5", "-4.79"], "biglateSreact": ["1628", "35.75", "37.33", "-1.58"], "biglateSturn": ["1628", "10.32", "13.01", "-2.69"], "topallRheld": ["5485", "63.77", "65.51", "-1.74"], "topallRreact": ["5485", "43.21", "45.42", "-2.21"], "topallRturn": ["5485", "14.6", "14.15", "0.45"], "topallSheld": ["5859", "58.85", "58.28", "0.57"], "topallSreact": ["5859", "35.47", "35.37", "0.09"], "topallSturn": ["5859", "11.32", "12.38", "-1.06"], "topearlyRheld": ["2711", "63.74", "66.29", "-2.55"], "topearlyRreact": ["2711", "44.3", "47.1", "-2.8"], "topearlyRturn": ["2711", "14.72", "15.08", "-0.36"], "topearlySheld": ["2896", "59.91", "57.35", "2.56"], "topearlySreact": ["2896", "36.71", "34.38", "2.32"], "topearlySturn": ["2896", "11.64", "12.11", "-0.48"], "toplateRheld": ["2774", "63.81", "64.74", "-0.94"], "toplateRreact": ["2774", "42.14", "43.78", "-1.64"], "toplateRturn": ["2774", "14.49", "13.24", "1.25"], "toplateSheld": ["2963", "57.81", "59.18", "-1.37"], "toplateSreact": ["2963", "34.26", "36.34", "-2.08"], "toplateSturn": ["2963", "11.0", "12.64", "-1.64"], "leaderallRheld": ["2918", "64.7", "64.61", "0.09"], "leaderallRreact": ["2918", "45.13", "44.44", "0.7"], "leaderallRturn": ["2918", "14.74", "14.74", "-0.0"], "leaderallSheld": ["3011", "57.49", "59.64", "-2.15"], "leaderallSreact": ["3011", "36.17", "35.28", "0.89"], "leaderallSturn": ["3011", "12.32", "11.76", "0.56"], "leaderearlyRheld": ["1432", "63.62", "63.9", "-0.28"], "leaderearlyRreact": ["1432", "44.27", "44.8", "-0.52"], "leaderearlyRturn": ["1432", "14.04", "14.99", "-0.96"], "leaderearlySheld": ["1490", "58.12", "59.16", "-1.04"], "leaderearlySreact": ["1490", "36.51", "35.74", "0.77"], "leaderearlySturn": ["1490", "13.02", "11.17", "1.85"], "leaderlateRheld": ["1486", "65.75", "65.3", "0.45"], "leaderlateRreact": ["1486", "45.96", "44.09", "1.87"], "leaderlateRturn": ["1486", "15.41", "14.5", "0.91"], "leaderlateSheld": ["1521", "56.87", "60.1", "-3.23"], "leaderlateSreact": ["1521", "35.83", "34.83", "1.0"], "leaderlateSturn": ["1521", "11.64", "12.34", "-0.7"]};
let factor15='leader',period15='all',effect15='react',isOpen15=false;
function update15(){
 factor15=$('factor15').value;period15=$('period15').value;effect15=$('effect15').value;
 $('result15').innerHTML=result15()
}
function result15(){
 return ['S','R'].map((k,i)=>{
 const [count,a,b,d]=compare15[factor15+period15+k+effect15];
 return '<div class="row15"><div><strong>'+(i?'저항':'지지')+'</strong> · '+n(+count)+'건</div><b>'+Number(a).toFixed(2)+'%</b><span>'+Number(b).toFixed(2)+'%</span><b style="color:#107568">'+(+d>0?'+':'')+Number(d).toFixed(2)+'%p</b></div>'
 }).join('')
}
function annualBox15(d){
 const stat=annual15[d.code];
 const pick=(id,key,options)=>'<select aria-label="'+id+'" id="'+id+'" onchange="update15()">'+Object.entries(options).map(([k,t])=>'<option value="'+k+'" '+(key===k?'selected':'')+'>'+t+'</option>').join('')+'</select>';
 const cell=(v,t)=>'<div><small>'+t+' · '+v[0]+'건</small><br><strong>'+(v[0]?(v[1]*100/v[0]).toFixed(1)+'%':'—')+'</strong></div>';
 return `<details class="annual15" ${isOpen15?'open':''} ontoggle="if(this.isConnected)isOpen15=this.open"><summary><span>2026 연간 연구</span> 거래대금·대장주 비교</summary>
 <div class="body15"><h3>${esc(d.name)} · 기존 6.25% 박스</h3>
 ${stat?'<div class="cells15"><div><small>일봉</small><br><strong>'+stat[0]+'일</strong></div>'+cell(stat[1],'지지 반등')+cell(stat[2],'저항 반락')+'</div><p>연간 선 접촉 후 안쪽으로 1% 이상 되돌아 마감한 비율입니다. 차트 기간이나 수동 고점과 별개로 계산했습니다.</p>':'<p>393종목 연구 표본에 없는 종목입니다.</p>'}
 <h3>전체 표본 비교 · 393종목</h3><p>2026년 1월 2일~12월 30일 · 376종목에서 62,917건 접촉</p>
 <div class="filters15">${pick('factor15',factor15,{leader:'테마 거래대금 1위',big:'전일 거래대금 1천억 이상',top:'20일 평균 상위 20%'})}${pick('period15',period15,{all:'연간',early:'상반기',late:'하반기'})}${pick('effect15',effect15,{react:'1% 반응',turn:'정밀 반전',held:'이탈 방어'})}</div>
 <div class="row15"><span>방향 · 접촉</span><span>조건 충족</span><span>비교군</span><span>차이</span></div><div id="result15">${result15()}</div>
 <p>정밀 반전은 선을 넘은 폭이 0.75% 이내이면서 1% 이상 되돌아 마감한 경우입니다. 이탈 방어는 선 밖으로 1% 이상 넘어 마감하지 않은 경우입니다.</p>
 <p><b>추가 가중치 보류</b>　대장은 표본 안에서 전일 거래 종목이 5개 이상인 테마의 거래대금 1위로 추정했습니다. 같은 날 변동성이 비슷한 종목 중 대장 분석은 평균 거래대금 구간을, 거래대금 분석은 대장 여부를 맞췄습니다. 기존 전환일 점수는 유지합니다.</p></div></details>`
}
function chart(){
 const d=P[sel];
 return `<div class="dedicated6"><div class="box chart ${zoom?'lens':''}">
 ${backStock>=0&&!zoom?`<button class="backlink" onclick="previousStock()">${icon('prev')}${esc(P[backStock].name)} 돌아가기</button>`:''}
 <div class="between topBox6"><div class="flex"><button class="swap" aria-label="${esc(d.name)} 종목 변경" onclick="search()">${esc(d.name)}${icon('down')}</button><small>${d.code} · ${esc(d.market)}</small></div>
 <div class="tools">${pin(sel)}<button class="ic" onclick="step(-1)" aria-label="이전 종목">${icon('prev')}</button><button class="ic" onclick="step(1)" aria-label="다음 종목">${icon('next')}</button><button class="ic" onclick="zoom=!zoom;render()" aria-label="${zoom?'닫기':'차트 확대'}">${icon(zoom?'x':'max')}</button></div></div>
 <div class="boxhead6"><div class="quote"><b class="price">${n(d.c)}<span class="small"> 원</span></b><span class="change ${d.pct>=0?'red':'blue'}">${pc(d.pct)}</span><span class="small muted">${d.v==null?'일봉 기준':'거래대금 <b>'+n(d.v)+'억</b>'}</span></div>
 ${zoom?'':`<div class="jump"><button onclick="search()">종목 찾기 ${icon('search')}</button><button onclick="studyStock6(${d.i})">종목 연구 ${icon('next')}</button></div>`}</div>
 
 ${kPanel(d.code,'UN',d.b.at(-1)[0],true)}
 ${!zoom&&bands&&kChart?.box?panel08(kChart):''}
 ${zoom?'':annualBox15(d)}
 </div>
 ${bands&&kChart?.box&&!zoom?priceRows6(kChart):''}</div>`
}
function priceRows6(q){
 const z=q.box,c=q.latest[4];
 return `<section class="box priceRows6"><div class="between"><h3>박스 가격</h3><button class="under" onclick="priceTable6()">전체 가격표 ›</button></div>
 ${['sup','res'].map(key=>`<div class="grid6" style="--depth:${bandCount6}"><b class="${key}">${key==='sup'?'지지':'저항'}</b>${Array.from({length:bandCount6},(_,i)=>{
 let v=(key==='sup'?z.supports:z.resists)[i];
 return `<div><small>${i+1}차</small><b class="${key}">${n(v)}</b><small>${v?distPct(v,c):'범위 밖'}</small></div>`
 }).join('')}</div>`).join('')}</section>`
}



const tabs5=[['r','시장요약'],['a','500/150억봉 추적'],['leaders','주도주 후보'],['u','종목 연구']];
const tools6=[['u','종목별 보기'],['s','유사차트'],['h','재료 이력']];
const screen5=()=>view==='r'&&hist3?'h':view;
const parent6=()=>tools6.some(([k])=>k===screen5())?'u':view;
let route5=false,theme6='';
// Market summary and security detail share one tab but have independent history entries.
let detail10=false, savedList10=null, lastRead10='', returning10=false;
const page10=()=>screen5()==='r'&&detail10?'stock':screen5();
function marketState10(){
 return {dt,market3,sig3,theme6,code3,open12,expanded11,labMacro,tuckedH,lastRead10}
}
function loadState10(s){
 if(!s||!Object.hasOwn(log3.days,s.dt)||!['UN','KRX'].includes(s.market3))return false;
 dt=s.dt;market3=s.market3;sig3=['500B','150B'].includes(s.sig3)?s.sig3:'';
 theme6=typeof s.theme6==='string'?s.theme6:'';
 code3=Object.hasOwn(day3().items,s.code3)?s.code3:'';
 open12=s.open12!==false;
 expanded11=!!s.expanded11;labMacro=!!s.labMacro;tuckedH=!!s.tuckedH;
 lastRead10=s.lastRead10||'';return true
}
function record10(){
 if(screen5()!=='r'||typeof history==='undefined')return;
 try{
  const state={mode10:page10(),values:marketState10(),origin:detail10?savedList10:null,back:detail10&&returning10};
  if(!detail10)state.y=Math.max(0,window.scrollY||0);
  history.replaceState(state,'')
 }catch{}
}
function keepList10(c){
 lastRead10=c||'';
 savedList10={...marketState10(),y:Math.max(0,window.scrollY||0)};
 record10()
}
function showList10(){
 if(detail10&&returning10&&history.state?.mode10==='stock'&&history.state.back){
  history.back();return
 }
 const s=savedList10;
 detail10=false;returning10=false;hist3=false;
 const restore=loadState10(s);
 go('r');
 if(restore)scrollTo(0,s.y||0);
 record10()
}
function openTab5(id,restore=false){
 if(id==='500B'||id==='150B'){sig3=id;theme6='';id='r'}
 if(id!=='b'&&id!=='c'&&![...tabs5,...tools6].some(([k])=>k===id))id='r';
 const prev=screen5();
 if(!restore&&id==='r'&&prev==='r'&&detail10){showList10();return}
 if(!restore&&prev==='r'&&id!=='r'){
   if(!detail10)keepList10(lastRead10);
   else record10()
 }
 let next=sel;
 if(prev==='r'&&indexMap.has(code3))next=indexMap.get(code3);
 if(id==='r'&&!restore){
   if(prev!=='r'&&savedList10)loadState10(savedList10);
   detail10=false;returning10=false;
 }
 if(id==='u'&&!restore){current26='';filter26='all';match26=''}
 if(id==='c'&&prev!=='c'){tid=-1;category=query='';processIdx=-1;sub='dict'}
 if(id==='h'&&prev!=='h')word3=catalog28.get(current26)?.name||P[next]?.name||'';
 hist3=id==='h';
 go(hist3?'r':id,next);
}

function studyStock6(i){
 if(!P[i])return;
 chosen=0;wide=false;select26(P[i].code)
}
function sub6(){
 if(parent6()!=='u'||view==='u')return '';
 return `<div class="sub6"><div class="subtools6" role="group" aria-label="종목 연구 도구">${tools6.map(([k,t])=>`<button type="button" aria-pressed="${k===screen5()}" onclick="openTab5('${k}')">${t}</button>`).join('')}</div>
 ${screen5()!=='u'?`<button class="return6" onclick="openTab5('u')">${esc(catalog28.get(current26)?.name||P[sel].name)} 연구 ›</button>`:''}</div>`
}
function drawTabs5(){
 const current=parent6(),utility=['b','c'].includes(current),tabs=$('tabs');
 $('nav-b').setAttribute('aria-pressed',String(current==='b'));
 $('nav-c').setAttribute('aria-pressed',String(current==='c'));
 $('view').setAttribute('role',utility?'region':'tabpanel');
 tabs.innerHTML=tabs5.map(([k,name])=>`<button class="tab ${current===k?'active':''}" role="tab" aria-controls="view" aria-selected="${current===k}" id="nav-${k}" tabindex="${(current===k||utility&&k==='r')?'0':'-1'}" onclick="openTab5('${k}')">${name}</button>`).join('');
 $('view').setAttribute('aria-labelledby','nav-'+current);
 if(!utility&&tabs.scrollWidth>tabs.clientWidth){const btn=$('nav-'+current);if(btn)tabs.scrollLeft=btn.offsetLeft-tabs.offsetLeft-(tabs.clientWidth-btn.offsetWidth)/2}
 tabs.onkeydown=e=>{
  if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
  e.preventDefault();let i=tabs5.findIndex(t=>t[0]===(utility?'r':current));
  i=e.key==='Home'?0:e.key==='End'?tabs5.length-1:(i+(e.key==='ArrowRight'?1:-1)+tabs5.length)%tabs5.length;
  openTab5(tabs5[i][0]);$('nav-'+tabs5[i][0]).focus()
 };
 document.body.classList.toggle('study6',current==='u');
 if(route5&&(location.hash.slice(1)||'r')!==page10()){
  const page=page10();
  try{
    history.pushState(null,'','#'+page)
  }catch{
    returning10=false;
    location.hash=page
  }
 }
}
function changeRoute5(){
 const next=location.hash.slice(1)||'r';
 if(next===page10()&&route5)return;
 const entry=history.state;
 let y=0;
 if(next==='r'||next==='stock'||next==='500B'||next==='150B'){
  const have=entry?.mode10===next&&loadState10(entry.values);
  detail10=next==='stock'&&!!have&&!!day3().items[code3]?.[market3];
  returning10=detail10&&!!entry.back;
  if(detail10)savedList10=entry.origin||null;
  else if(have)y=entry.y||0;
  else if(next==='r'&&savedList10&&loadState10(savedList10))y=savedList10.y||0
 }
 route5=false;openTab5(next==='stock'?'r':next,true);route5=true;
 if(y>0)scrollTo(0,y);
 record10()
}
function start5(){
 restoreChart9();
 if(!location.hash){try{history.replaceState(null,'','#r')}catch{};bands=true;mode08='legacy'}
 try{history.scrollRestoration='manual'}catch{}
 window.addEventListener('hashchange',changeRoute5);
 changeRoute5()
}

function changeMarket5(m){if(dt===live.latest[market3])dt=live.latest[m];market3=m;render()}
function setSig6(k){sig3=k;theme6='';render()}
function changeTheme6(t){theme6=t;render()}
let tuckedH=false,labTweak=false,labMacro=false;
const labList=()=>rows3().filter(([,r])=>!theme6||r.theme===theme6);
// Theme weights use only the candidates in the active session and signal.
let expanded11=false;
const baseDay11=log3.days['2026-12-30'];
const pec11=(part,all)=>all>0?(100*part/all).toFixed(1)+'%':'—';
const amt11=v=>n(v/1e8)+'억';
function fullAmt11(v){
 const x=Math.round(v/1e8);
 return x>=10000?n(Math.floor(x/10000))+'조'+(x%10000?' '+n(x%10000)+'억':'')+' 원':amt11(v)+' 원'
}
const sum11=arr=>arr.reduce((a,t)=>a+t[1].sum,0);
function choose11(index){
 if($('modal').open)$('modal').close();
 labTopics(index);
 const panel=$('candidates11');
 if(panel){if(open12)panel.scrollIntoView({block:'start'});else scrollTo(0,0);panel.focus({preventScroll:true})}
 record10()
}
function showAll11(){
 const themes=themeSumsH(rows3()),total=sum11(themes);
 const h=themes.map(([name,q],i)=>`<button onclick="choose11(${i})" aria-pressed="${theme6===name}"><span class="rank12" style="background:var(--ring${Math.min(i,rankLimit12)})">${i+1}</span><b>${esc(name)} <small>${q.count}종목</small></b><strong>${amt11(q.sum)}</strong><span>${pec11(q.sum,total)}</span></button>`).join('');
 popup('전체 테마',`<div class="list11"><button onclick="choose11(-1)" aria-pressed="${!theme6}">${icon('bars')}<b>전체 후보 <small>${rows3().length}종목</small></b><strong>${amt11(total)}</strong><span>${total?'100%':'—'}</span></button>${h}</div>`,`<small>${mname3()} · ${labCode(sig3)||'전체'} · 후보 거래대금순</small>`)
}
function macro11(day){
 const known=day===baseDay11;
 const indexes=Object.entries(day.index||{}).map(([k,v])=>{
  const movement=Number.isFinite(v)?pc(v):'—';
  return `<div class="idx11"><span>${esc(k)}</span><strong class="${v>0?'red':v<0?'blue':''}">${movement}</strong></div>`
 }).join('');
 const indices=`<div class="tape11">${indexes||'<small>지수 자료 없음</small>'}</div>`;
 const sun=`<svg viewBox="0 0 24 24" aria-hidden="true" class="sun11"><circle cx="12" cy="12" r="4.5" fill="currentColor"/><path d="M12 2v2.5m0 15V22M2 12h2.5m15 0H22M5 5l1.8 1.8m10.4 10.4L19 19M5 19l1.8-1.8M17.2 6.8 19 5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`;
 const head=`<div class="eye11">${sun}마감 시황<button aria-expanded="${expanded11}" aria-controls="full11" onclick="expanded11=!expanded11;render()">${expanded11?'접기':'자세히'} ${icon('down')}</button></div>`;
 const title=`<h2>${esc(day.headline)}</h2>`;
 const excerpt=known?'미국 기술주 약세가 국내 반도체로 이어졌고, 보안·배터리 소재·의료 AI에 매수세가 몰렸다.':day.summary;
 const summary=`<p class="excerpt11">${esc(excerpt)}</p>`;
 const full=`<div id="full11" ${expanded11?'':'hidden'}>${esc(day.summary)} ${source3(day.source,'시황 원문')}</div>`;
 const flow=known?'<p class="flow11">외국인·기관, 코스피 동반 매도 · 코스닥 동반 매수</p>':'';
 return `<article class="pulse11 box">${head}${indices}${title}${expanded11?'':flow+summary}${full}</article>`
}
const rankLimit12=4;
function ranked12(topics){
 const total=sum11(topics),top=topics.slice(0,rankLimit12),part=sum11(top),rest=topics.length-top.length;
 const cells=top.slice();
 if(rest)cells.push(['기타 '+rest+'개',{sum:total-part}]);
 return {total,top,part,cells}
}
function split11(topics){
 const {total,top,part,cells}=ranked12(topics);
 let acc=0;
 const arcs=cells.map(([,q],i)=>{
   const size=total?q.sum/total*100:0,start=acc;acc+=size;
   if(size<=0)return '';
   const gap=size>=100?0:Math.min(.48,size/5);
   return `<circle onclick="${i===rankLimit12?'showAll11()':'choose11('+i+')'}" cx="65" cy="65" r="55" pathLength="100" fill="none" stroke="var(--ring${i})" stroke-width="16" stroke-dasharray="${size-gap} ${100-size+gap}" stroke-dashoffset="${-start}" transform="rotate(-90 65 65)"/>`
 }).join('');
 return `<div class="split11">
 <div class="ring11" role="img" aria-label="상위 ${top.length}개 테마의 후보 거래대금 비중 ${pec11(part,total)}">
 <svg viewBox="0 0 130 130" aria-hidden="true">${arcs}</svg>
 <div><small>상위 ${top.length}개</small><b>${pec11(part,total)}</b></div></div>
 <div class="legend11">${cells.map(([name,q],i)=>`<button aria-label="${i===rankLimit12?'':(i+1)+'위 '}${esc(name)} ${pec11(q.sum,total)} ${amt11(q.sum)}" class="${i===rankLimit12?'other11':''}" onclick="${i===rankLimit12?'showAll11()':'choose11('+i+')'}" ${i===rankLimit12?'aria-haspopup="dialog"':'aria-pressed="'+(theme6===name)+'"'}><i class="rank12" aria-hidden="true" style="background:var(--ring${i})">${i===rankLimit12?'':i+1}</i><b>${esc(name)}</b><strong>${pec11(q.sum,total)}</strong><small>${amt11(q.sum)}</small></button>`).join('')}</div></div>
 <div class="total11"><span>후보 ${rows3().length}종목 거래대금</span><b>${fullAmt11(total)}</b></div>`
}
function summary11(day,topics,filters){
 const header=`<div class="top11"><h2>주도 테마</h2><span>후보 거래대금순</span><button onclick="showAll11()" aria-haspopup="dialog">테마 ${topics.length}개 ${icon('next')}</button></div>`;
 const tabs=`<div class="filter6" role="group" aria-label="거래대금 기준봉 필터">${filters}</div>`;
 const body=topics.length?split11(topics):'<p class="none11">조건에 맞는 종목이 없어요.</p>';
 return `<div id="summary11" role="region" aria-label="시장 요약" class="dB"><div class="dash11">${macro11(day)}
 <section class="theme11 box"><div class="cap11">${header}${tabs}</div>${body}</section></div></div>`
}


function labTopics(index){
 const topics=themeSumsH(rows3());
 theme6=index===-1?'':topics[index]?.[0]||'';
 render()
}
function labOpen(c){
 if($('modal').open)$('modal').close();
 if(!detail10){
   keepList10(c);
   returning10=true;detail10=true;tuckedH=true;labMacro=false;
 }
 pickCode(c);window.scrollTo(0,0)
}
function themeSumsH(list){
 const sums=new Map();
 for(const [,r] of list){
   const t=sums.get(r.theme)||{count:0,sum:0};
   t.count++;t.sum+=r[market3].value;sums.set(r.theme,t)
 }
 return [...sums].sort((a,b)=>b[1].sum-a[1].sum)
}
function marketHeading10(){
 return detail10?`<button class="returnMarket10" onclick="showList10()" aria-label="시장 요약으로 돌아가기">${icon('prev')} 시장 요약</button>`:`<h1 class="marketTitle10"><button id="briefButton12" aria-controls="whole12" onclick="toggleSummary12()" aria-expanded="${open12}">시장 요약 ${icon('down')}</button></h1>`
}
function labCode(t){return t==='500B'?'500억봉':t==='150B'?'150억봉':t}
function labSignal(s){return `<span class="xmark ${badge5(s)}">${esc(labCode(s))}</span>`}
function labRow([c,r],dialog=false){
 const v=r[market3];
 return `<button class="tickerH ${c===code3?'active':''}" aria-pressed="${c===code3}" onclick="${dialog?'labOpen':'pickCode'}('${c}')">
 <span class="labNM"><b>${esc(r.name)}</b><small><i class="${badge5(v.signal)}" aria-label="${labCode(v.signal)}"></i>${esc(r.theme)}</small></span><strong class="red">${pc(v.change)}</strong><span class="labVal">${n(v.value/1e8)}억</span></button>`
}
function labAll(){
 const a=labList();
 popup('후보 '+a.length+'종목',`<div class="allH">${a.map(x=>labRow(x,true)).join('')}</div>`,`<small>${esc(theme6||'전체 테마')} · ${mname3()} · 거래대금순</small>`)
}
function foldH(btn){
 tuckedH=!tuckedH;
 btn.setAttribute('aria-expanded',String(!tuckedH));
 btn.setAttribute('aria-label',tuckedH?'후보 목록 펼치기':'후보 목록 접기');
 btn.closest('.stockH').classList.toggle('tuckedH',tuckedH);if(!tuckedH)reveal3()
}
function labStock(list){
 return `<div class="issuewrap">
 <aside class="box stockH ${tuckedH?'tuckedH':''}"><div class="titleH"><b>후보 ${list.length}종목</b><button class="foldH" aria-controls="listH" aria-label="${tuckedH?'후보 목록 펼치기':'후보 목록 접기'}" aria-expanded="${!tuckedH}" onclick="foldH(this)"><strong>후보 ${list.length}종목</strong><span class="orderH">거래대금순</span>${icon('down')}</button><button onclick="labAll()">전체 보기 ${icon('next')}</button></div>
 <div class="tickerHeadH"><span>종목</span><span>등락률</span><span>거래대금 ↓</span></div>
 <div id="listH" class="candidates6 listH" role="group" aria-label="거래대금순 후보 목록">${list.map(x=>labRow(x)).join('')}</div></aside>
 <div class="issMain">${detailIssue(code3)}</div></div>`
}
// Captions are tied to the embedded day's actual records. Imported entries use their own text.
const captions12={
 '263860':['구글 AI 코드 유출 보도','에 보안주 강세','구글 AI 모델 코드 유출 보도'],
 '480200':['제조 AI 플랫폼 공개','와 CES 기대 거론','제조 AI 데이터 전처리 플랫폼 공개'],
 '054920':['양자내성암호 특허','와 구글 코드 유출 이슈 부각','양자내성암호 웹 보안 특허'],
 '100790':['스페이스X 달 통신망 신청','·컬리 재평가 기대'],
 '0015S0':['자동차 보안 강화 법안',' 발의 보도','자동차 사이버보안 강화 법안'],
 '058970':['AI 공급망 관리','와 기존 수주잔고 거론'],
 '450080':['중국 배터리 생산 조절','로 경쟁 완화 기대','배터리 과잉생산 조절'],
 '114190':['자회사 강원이솔루션 흡수합병',' 결정 공시','강원이솔루션 흡수합병 결정'],
 '476830':['RNA 편집 기술','·릴리 기술이전 이력 부각'],
 '095500':['중국 리튬 배터리 공급과잉',' 완화 기대','중국 리튬 배터리 공급과잉 완화'],
 '338220':['의료 AI 건보 등재',' 논의 재부각','건강보험 정식 등재 방안'],
 '445680':['실험실 자동화주 강세','·개별 원인 미확인','실험실 자동화 종목의 동반 강세'],
 '053030':['오송공장 FDA 실사 종료',' 보도','오송공장 FDA cGMP 실사 종료'],
 '0161M0':['AI 음성 합성','과 상장 초기 수급 거론','타입캐스트 음성 합성·더빙'],
 '950200':['암 백신 우선심사','로 분석 수요 증가 기대','맞춤형 암 백신 병용 요법 우선심사'],
 '0147B0':['GPU 추론 플랫폼','·매출 성장 재조명','GPU 운영·추론 플랫폼'],
 '208370':['건보 등재 논의','에 의료기기주 동반 강세'],
 '0007C0':['국립암센터 AI 실증 계약',' 8.5억 재조명','국립암센터 AI 인프라·임상 실증 계약'],
 '434480':['구글 코드 유출 보도','에 웹 보안주 강세'],
 '273940':['AI 전력·ESS','와 신규 상장주 수급 거론']
};
let open12=true;
const shown12=new Set();
const glyph12={
 '사이버보안':'<path d="M12 2.5 20 6v5.8c0 4.6-3.9 8.3-8 9.9-4.1-1.6-8-5.3-8-9.9V6Z"/><path d="m8.5 12 2.3 2.3 4.8-5"/>',
 '산업 AI':'<rect x="5" y="5" width="14" height="14" rx="3"/><path d="M9 2v3m6-3v3m0 14v3m-6-3v3M2 9h3m-3 6h3m14 0h3m-3-6h3"/><rect x="9" y="9" width="6" height="6" rx="1"/>',
 '2차전지·리튬':'<rect x="5.5" y="5" width="13" height="16" rx="2.4"/><path d="M10 2h4m-1.2 6.5L9.5 13h5l-3.3 4.5"/>',
 '벤처투자':'<path d="M3 19h18M5 16v-3m6 3v-5m6 5V9M3 10l6-5 5 2 6-5m-5 0h5v5"/>',
 '바이오시밀러':'<path d="M8 3h8m-6 0v6l-6 9q-1.5 3 2 3h12q3.5 0 2-3l-6-9V3M7 14h10"/>',
 '전력·ESS':'<path d="m13 2-9 12h7l-1 8 10-13h-8z"/>',
 '생성형 AI':'<path d="M10 4C9 10 8 11 2 12c6 1 7 2 8 8 1-6 2-7 8-8-6-1-7-2-8-8ZM19 3v5m-2.5-2.5h5"/>',
 '의료 AI':'<path d="M4 6a5 5 0 0 1 8 0 5 5 0 0 1 8 8l-8 7-8-7a5.5 5.5 0 0 1 0-8ZM2 12h6l2-3 3 6 2-3h7"/>',
 '유전체 진단':'<path d="M5 3c0 11 14 7 14 18M19 3c0 11-14 7-14 18M6 6h12m-9 3h6m-6 6h6m-9 3h12"/>',
 '바이오·실험실 자동화':'<path d="m10 3 4 1-3 9-4-1zm3 5a6 6 0 0 1 0 12M4 16h8m-8 5h16"/>'
};
glyph12['RNA 치료제']=glyph12['유전체 진단'];
function mark12(t){
 const shape=Object.hasOwn(glyph12,t)?glyph12[t]:paths.bars;
 const k=['사이버보안','2차전지·리튬','산업 AI','의료 AI','벤처투자','전력·ESS','생성형 AI','바이오시밀러','유전체 진단','바이오·실험실 자동화','RNA 치료제'].indexOf(t);
 return `<span class="sym12 s12-${Math.max(k,0)%4}" aria-hidden="true"><svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8">${shape}</svg></span>`
}
function toggleSummary12(){
 open12=!open12;render();$('briefButton12').focus({preventScroll:true})
}
function mini12(topics){
 const {total,top:a,part}=ranked12(topics),share=pec11(part,total);
 let start=0;
 const pieces=total?a.map(([,q],i)=>{
  const percent=100*q.sum/total,old=start;start+=percent;
  return `<circle cx="18" cy="18" r="14" stroke="var(--ring${i})" stroke-dasharray="${percent} ${100-percent}" stroke-dashoffset="${-old}" pathLength="100"/>`
 }).join(''):'';
 return `<svg class="mini12" viewBox="0 0 36 36" width="25" height="25" fill="none" stroke-width="6" aria-hidden="true"><circle cx="18" cy="18" r="14" stroke="var(--ring4)"/><g transform="rotate(-90 18 18)">${pieces}</g></svg><strong>시장 요약</strong>${total?`<span>상위 ${a.length}개 테마 <b>${share}</b></span>`:''}`
}
function heading12(day,topics,filters){
 if(open12)return `<div id="whole12">${summary11(day,topics,filters)}</div>`;
 return `<div class="pick12"><div class="brief12"><button class="fold12" aria-expanded="false" aria-controls="whole12" onclick="toggleSummary12()">${mini12(topics)}<em>펼치기</em>${icon('down')}</button>
 <div id="whole12" hidden></div></div>
 <div class="choose12"><div class="filter6" role="group" aria-label="거래대금 기준봉 필터">${filters}</div><button class="by12" onclick="showAll11()" aria-haspopup="dialog">테마 ${topics.length}개 ${icon('down')}</button></div></div>`
}
function cause13(c,r,open){
 const builtIn=day3()===baseDay11&&r===baseDay11.items[c]&&Object.hasOwn(captions12,c);
 const [core,tail,focus=core]=builtIn?captions12[c]:['',''];
 if(builtIn&&(!open||!r.reason))return '<mark>'+esc(core)+'</mark>'+esc(tail);
 const note=String(r.reason||'재료 확인 중');
 const i=focus?note.indexOf(focus):-1;
 return i<0?esc(note):esc(note.slice(0,i))+'<mark>'+esc(focus)+'</mark>'+esc(note.slice(i+focus.length))
}
function reveal12(c,btn){
 const will=btn.getAttribute('aria-expanded')!=='true';
 if(will)shown12.add(dt+'|'+market3+'|'+c);else shown12.delete(dt+'|'+market3+'|'+c);
 btn.setAttribute('aria-expanded',String(will));$('more12-'+c).hidden=!will;
 $('cause13-'+c).innerHTML=cause13(c,day3().items[c],will);
 const all=labList().every(([code])=>shown12.has(dt+'|'+market3+'|'+code)),toggle=document.querySelector('.read12 > button');
 toggle.setAttribute('aria-expanded',String(all));toggle.innerHTML=(all?'상세 접기':'상세 펼치기')+' '+icon('down');
}
function story12(c,r){
 const v=r[market3],open=shown12.has(dt+'|'+market3+'|'+c);
 const name=esc(r.name),status=esc(r.status||'미분류');
 const amount=amt11(v.value),theme=esc(r.theme),gain=`<strong class="gain12 ${v.change>0?'red':v.change<0?'blue':''}">${pc(v.change)}</strong>`;
 const label=`<b class="name12">${name.replace("미래에셋벤처투자","미래에셋<wbr>벤처투자").replace("큐리옥스바이오시스템즈","큐리옥스<wbr>바이오<wbr>시스템즈")}</b>`;
 const title=`<span class="cause12" id="cause13-${c}">${cause13(c,r,open)}</span>`;
 const kind=`<span class="kind12" data-kind="${status}">${status}</span>`;
 const money=`<span class="amt12">${amount}</span>`;
 const meta=`<span class="meta12">${kind}<span class="topic12">${theme}</span>${money}</span>`;
 const body=`<span class="line12">${mark12(r.theme)}<span class="chartLink13">${label}${icon('next')}</span>${gain}</span>${title}${meta}`;
 const full=`<div class="evidence12" id="more12-${c}" ${open?'':'hidden'}>
 <div class="quant12">${labSignal(v.signal)}<span>거래량 <b>${n(v.volume)}주</b></span>
 ${r.time?'<span>'+esc(r.time)+'</span>':''}${source3(r.source,'근거 보기')}</div>
 ${r.after?`<div class="after12"><b>정규장 이후</b> ${esc(r.after)} ${source3(r.afterSource,'공시 보기')}</div>`:''}</div>`;
 return `<article class="item12" data-read="${lastRead10===c}">
 <button class="go12" onclick="labOpen('${c}')" title="일봉 보기">${body}<span class="chartHint13">일봉 보기</span></button>
 <button aria-label="${name} 재료 상세" aria-controls="more12-${c} cause13-${c}" aria-expanded="${open}" class="expand12" onclick="reveal12('${c}',this)">${icon('down')}</button>
 ${full}</article>`
}
function labMarket(list){
 const isAll=list.every(([c])=>shown12.has(dt+'|'+market3+'|'+c));
 const header=`<div class="read12"><div>${theme6?`<button class="sel12" aria-label="${esc(theme6)} 테마 해제" onclick="choose11(-1)">${esc(theme6)} ${icon('x')}</button>`:'<h2>종목별 재료</h2>'}<b>${list.length}종목</b> <span>거래대금순</span></div><button onclick="allDetails12()" aria-expanded="${isAll}">${isAll?'상세 접기':'상세 펼치기'} ${icon('down')}</button></div>`;
 const body=`<div class="unit12">${list.map(([c,r])=>story12(c,r)).join('')}</div>`;
 return `<section id="candidates11" tabindex="-1" aria-label="종목별 재료" class="reasons12 modeB">${header}${body}</section>`
}
function allDetails12(){
 const keys=labList().map(([c])=>dt+'|'+market3+'|'+c);
 const collapse=keys.every(k=>shown12.has(k));
 for(const k of keys)if(collapse)shown12.delete(k);else shown12.add(k);
 render();document.querySelector('.read12 > button')?.focus({preventScroll:true})
}

function labFocus(c,r,v,q){
 const ma3=q?avg5(q,3,q.b.length-1):null,ratio=q?.ratio??v.volumeRatio;
 return `<div class="keyH">
 <div class="causeH"><div><strong>${esc(r.status)}</strong> ${source3(r.source,'출처')}</div>
 <p>${esc(r.reason)}</p></div>
 <div class="metricsH"><div><span>거래대금</span><b>${n(v.value/1e8)}억</b><small class="labUnitsH">${mname3()}</small></div>
 <div><span>거래량</span><b>${n(v.volume)}주</b><small class="labUnitsH">${ratio==null?'5일 평균 미확인':'5일 평균의 '+ratio.toFixed(2)+'배'}</small></div>
 <div><span>3일선 이격</span><b>${ma3?pc((v.close/ma3-1)*100,1):'—'}</b><small class="labUnitsH">${ma3?'3일선 '+n(ma3)+'원':'자료 부족'}</small></div></div></div>`
}
function labChartControl(q){
 return `<button class="tweakH" aria-expanded="${labTweak}" onclick="labTweak=!labTweak;render()">
 ${icon('down')}차트 설정</button>`
}
function labMacroBox(day){
 const open=labMacro;
 return `<details class="macro compact6 macroH" data-tone="A" ${open?'open':''} ontoggle="if(this.isConnected)labMacro=this.open">
 <summary class="eyeline"><h2>${esc(day.headline)}</h2><div class="indices">${Object.entries(day.index||{}).map(([k,v])=>'<span>'+esc(k)+'<b class="'+(v>=0?'red':'blue')+'">'+(Number.isFinite(v)?pc(v):'미확인')+'</b></span>').join('')}</div>${icon('down')}</summary>
 <p>${esc(day.summary)} ${source3(day.source,'시황 원문')}</p></details>`
}
function dailyPanel(day){
 const list=rows3(),available=Object.values(day.items).map(d=>d[market3]).filter(Boolean);
 const topics=themeSumsH(list);
 if(!topics.some(([k])=>k===theme6))theme6='';
 const current=labList();
 if(!current.some(([c])=>c===code3))code3=current[0]?.[0]||'';
 topic3=day.items[code3]?.theme||'';
 const filters=[['','전체'],['500B','500억봉'],['150B','150억봉']].map(([s,l])=>`<button onclick="setSig6('${s}')" aria-pressed="${s===sig3}">${s?'<i class="'+badge5(s)+'"></i>':''}${l} <b>${available.filter(r=>!s||r.signal===s).length}</b></button>`).join('');
 return `<section class="market6 labH">
 ${!detail10?heading12(day,topics,filters):`${labMacroBox(day)}
 <div class="marketHead6"><div class="filter6" role="group" aria-label="거래대금 기준봉 필터">${filters}</div>
 <div class="theme6"><select aria-label="테마 선택" onchange="changeTheme6(this.value)"><option value="">전체 테마 · ${topics.length}개</option>${topics.map(([t,a])=>`<option value="${esc(t)}" ${t===theme6?'selected':''}>${esc(t)} · ${a.count}종목 · ${n(a.sum/1e8)}억</option>`).join('')}</select></div></div>`}
 ${!current.length?(detail10?'<div class="box empty">이 날짜와 시장에 해당하는 후보가 없어요.</div>':''):detail10?labStock(current):labMarket(current)}
 <p class="rp">${dt} 마감 · ${mname3()} · ${esc(day.asof?.[market3]?.replace('T',' ').slice(0,19)||'시각 미확인')} KST<br>테마별 금액과 비중은 선택한 시장과 기준봉 조건을 통과한 종목의 거래대금으로 계산해요. 금액과 비중은 각각 반올림하므로 표시값을 더하면 합계와 차이가 날 수 있어요. ${esc(day.coverage)}</p></section>`
}
function reveal3(){
 const el=document.querySelector('.listH'),it=el?.querySelector('button.active');if(!it)return;
 const y=it.offsetTop,h=it.offsetHeight;
 if(y<el.scrollTop||y+h>el.scrollTop+el.clientHeight)el.scrollTop=Math.max(0,y-(el.clientHeight-h)/2)
}


let current26='',filter26='all',match26='';
const notebooks26=new Map(),universe26=new Map();
const reports29={"101730": ["2026-11-13", "분기보고서 (2026.09)", "https://www.awakeplus.co.kr/data/view/20261113000664", "기존 공시 기록 · 분기보고서"], "108860": ["2026-11-13", "분기보고서 (2026.09)", "https://www.awakeplus.co.kr/data/view/20261113000744", "기존 공시 기록 · 분기보고서"], "115440": ["2026-11-16", "분기보고서 (2026.09)", "https://www.awakeplus.co.kr/data/view/20261116002128", "기존 공시 기록 · 분기보고서"], "126730": ["2026-11-06", "분기보고서 (2026.09)", "https://www.awakeplus.co.kr/data/view/20261106000210", "기존 공시 기록 · 분기보고서"], "128820": ["2026-11-16", "대성산업 · 분기보고서 (2026.09) · 매출액 4,089억 · 영업익 117억", "https://www.awakeplus.co.kr/data/view/20261116000553", "기존 공시 기록 · 분기보고서"], "128940": ["2026-11-13", "분기보고서", "https://kind.krx.co.kr/external/2026/11/13/001970/20261113004233/11013.htm", "기존 공시 기록 · 분기보고서"], "130660": ["2026-11-16", "분기보고서 (2026.09)", "https://www.awakeplus.co.kr/data/view/20261116000394", "기존 공시 기록 · 분기보고서"], "131290": ["2026-11-16", "분기보고서 (2026.09)", "https://www.awakeplus.co.kr/data/view/20261116001006", "기존 공시 기록 · 분기보고서"], "131970": ["2026-11-13", "분기보고서 (2026.09)", "https://www.awakeplus.co.kr/data/view/20261113001307", "기존 공시 기록 · 분기보고서"], "138360": ["2026-11-13", "분기보고서 (2026.09)", "https://www.awakeplus.co.kr/data/view/20261113001564", "기존 공시 기록 · 분기보고서"], "153890": ["2026-11-12", "분기보고서 (2026.09)", "https://www.awakeplus.co.kr/data/view/20261112000430", "기존 공시 기록 · 분기보고서"], "161580": ["2026-11-13", "분기보고서 (2026.09)", "https://www.awakeplus.co.kr/data/view/20261113001296", "기존 공시 기록 · 분기보고서"], "162300": ["2026-11-16", "분기보고서 (2026.09)", "https://www.awakeplus.co.kr/data/view/20261116000548", "기존 공시 기록 · 분기보고서"], "176750": ["2026-11-16", "분기보고서 (2026.09) · 매출액 110억 · 영업익 19억", "https://www.awakeplus.co.kr/data/view/20261116001165", "기존 공시 기록 · 분기보고서"], "180640": ["2026-11-13", "분기보고서 (2026.09)", "https://www.awakeplus.co.kr/data/view/20261113001385", "기존 공시 기록 · 분기보고서"], "198440": ["2026-11-16", "분기보고서 (2026.09)", "https://www.awakeplus.co.kr/data/view/20261116000499", "기존 공시 기록 · 분기보고서"], "199430": ["2026-11-13", "분기보고서 (2026.09)", "https://www.awakeplus.co.kr/data/view/20261113001308", "기존 공시 기록 · 분기보고서"], "201490": ["2026-11-13", "분기보고서 (2026.09)", "https://www.awakeplus.co.kr/data/view/20261113001601", "기존 공시 기록 · 분기보고서"], "232680": ["2026-11-13", "라온로보틱스 · 분기보고서 (2026.09) · 매출액 259억 · 영업익 37억", "https://www.awakeplus.co.kr/data/view/20261113001044", "기존 공시 기록 · 분기보고서"], "240810": ["2026-11-16", "분기보고서 (2026.09)", "https://www.awakeplus.co.kr/data/view/20261116000900", "기존 공시 기록 · 분기보고서"], "256840": ["2026-11-16", "한국비엔씨 · 분기보고서 (2026.09) · 매출액 296억 · 영업익 32억", "https://www.awakeplus.co.kr/data/view/20261116000333", "기존 공시 기록 · 분기보고서"], "264850": ["2026-11-16", "분기보고서 (2026.09)", "https://www.awakeplus.co.kr/data/view/20261116000410", "기존 공시 기록 · 분기보고서"], "270660": ["2026-11-16", "분기보고서 (2026.09)", "https://www.awakeplus.co.kr/data/view/20261116000864", "기존 공시 기록 · 분기보고서"], "274090": ["2026-11-13", "분기보고서 (2026.09)", "https://www.awakeplus.co.kr/data/view/20261113001438", "기존 공시 기록 · 분기보고서"], "277810": ["2026-11-16", "분기보고서 (2026.09)", "https://www.awakeplus.co.kr/data/view/20261116001655", "기존 공시 기록 · 분기보고서"], "279570": ["2026-11-16", "분기보고서 (2026.09)", "https://www.awakeplus.co.kr/data/view/20261116001321", "기존 공시 기록 · 분기보고서"], "290690": ["2026-11-13", "분기보고서 (2026.09)", "https://www.awakeplus.co.kr/data/view/20261113001693", "기존 공시 기록 · 분기보고서"], "298000": ["2026-11-13", "분기보고서 (2026.09)", "https://www.awakeplus.co.kr/data/view/20261113001419", "기존 공시 기록 · 분기보고서"], "304100": ["2026-11-13", "분기보고서 (2026.09)", "https://www.awakeplus.co.kr/data/view/20261113000525", "기존 공시 기록 · 분기보고서"], "319400": ["2026-11-16", "분기보고서 (2026.09)", "https://www.awakeplus.co.kr/data/view/20261116001213", "기존 공시 기록 · 분기보고서"], "330350": ["2026-11-16", "분기보고서 (2026.09)", "https://www.awakeplus.co.kr/data/view/20261116000617", "기존 공시 기록 · 분기보고서"], "338220": ["2026-11-16", "분기보고서 (2026.09) · 매출액 57억 · 영업익 -20억", "https://www.awakeplus.co.kr/data/view/20261116001230", "기존 공시 기록 · 분기보고서"], "353200": ["2026-11-13", "분기보고서 (2026.09)", "https://www.awakeplus.co.kr/data/view/20261113001465", "기존 공시 기록 · 분기보고서"], "356680": ["2026-11-16", "분기보고서 (2026.09)", "https://www.awakeplus.co.kr/data/view/20261116001052", "기존 공시 기록 · 분기보고서"], "361610": ["2026-11-16", "분기보고서 (2026.09)", "https://www.awakeplus.co.kr/data/view/20261116001121", "기존 공시 기록 · 분기보고서"], "376900": ["2026-11-13", "분기보고서 (2026.09)", "https://www.awakeplus.co.kr/data/view/20261113001071", "기존 공시 기록 · 분기보고서"], "386380": ["2026-11-16", "분기보고서 (2026.09)", "https://www.awakeplus.co.kr/data/view/20261116002258", "기존 공시 기록 · 분기보고서"], "387690": ["2026-11-16", "분기보고서 (2026.09)", "https://www.awakeplus.co.kr/data/view/20261116000314", "기존 공시 기록 · 분기보고서"], "389260": ["2026-11-13", "분기보고서 (2026.09)", "https://www.awakeplus.co.kr/data/view/20261113000833", "기존 공시 기록 · 분기보고서"], "396300": ["2026-11-13", "분기보고서 (2026.09)", "https://www.awakeplus.co.kr/data/view/20261113001194", "기존 공시 기록 · 분기보고서"], "411080": ["2026-11-16", "분기보고서 (2026.09)", "https://www.awakeplus.co.kr/data/view/20261116000632", "기존 공시 기록 · 분기보고서"], "413630": ["2026-11-11", "분기보고서 (2026.09)", "https://www.awakeplus.co.kr/data/view/20261111000017", "기존 공시 기록 · 분기보고서"], "417030": ["2026-11-13", "분기보고서 (2026.09)", "https://www.awakeplus.co.kr/data/view/20261113001670", "기존 공시 기록 · 분기보고서"], "420770": ["2026-11-16", "분기보고서 (2026.09)", "https://www.awakeplus.co.kr/data/view/20261116000783", "기존 공시 기록 · 분기보고서"], "437730": ["2026-11-13", "분기보고서 (2026.09)", "https://www.awakeplus.co.kr/data/view/20261113001572", "기존 공시 기록 · 분기보고서"], "439090": ["2026-11-16", "분기보고서 (2026.09)", "https://www.awakeplus.co.kr/data/view/20261116001172", "기존 공시 기록 · 분기보고서"], "439960": ["2026-11-13", "분기보고서 (2026.09)", "https://www.awakeplus.co.kr/data/view/20261113001376", "기존 공시 기록 · 분기보고서"], "441270": ["2026-11-16", "분기보고서 (2026.09)", "https://www.awakeplus.co.kr/data/view/20261116000373", "기존 공시 기록 · 분기보고서"], "452190": ["2026-11-13", "분기보고서 (2026.09)", "https://www.awakeplus.co.kr/data/view/20261113000466", "기존 공시 기록 · 분기보고서"], "452280": ["2026-11-13", "분기보고서 (2026.09)", "https://www.awakeplus.co.kr/data/view/20261113001336", "기존 공시 기록 · 분기보고서"], "455900": ["2026-11-16", "분기보고서 (2026.09)", "https://www.awakeplus.co.kr/data/view/20261116001749", "기존 공시 기록 · 분기보고서"], "457370": ["2026-11-13", "분기보고서 (2026.09)", "https://www.awakeplus.co.kr/data/view/20261113001384", "기존 공시 기록 · 분기보고서"], "458870": ["2026-11-13", "분기보고서 (2026.09) · 매출액 98억 · 영업익 -19억", "https://www.awakeplus.co.kr/data/view/20261113001542", "기존 공시 기록 · 분기보고서"], "460930": ["2026-11-16", "분기보고서 (2026.09)", "https://www.awakeplus.co.kr/data/view/20261116000185", "기존 공시 기록 · 분기보고서"], "469610": ["2026-11-16", "분기보고서 (2026.09)", "https://www.awakeplus.co.kr/data/view/20261116000828", "기존 공시 기록 · 분기보고서"], "475560": ["2026-11-13", "분기보고서 (2026.09)", "https://www.awakeplus.co.kr/data/view/20261113001544", "기존 공시 기록 · 분기보고서"], "484810": ["2026-11-13", "분기보고서 (2026.09)", "https://www.awakeplus.co.kr/data/view/20261113000687", "기존 공시 기록 · 분기보고서"], "950260": ["2026-11-16", "인제니아테라퓨틱스 · 분기보고서 (2026.09) · 원문 실적 별도 확인 필요", "https://www.awakeplus.co.kr/data/view/20261116000370", "기존 공시 기록 · 분기보고서"], "095500": ["2026-11-16", "분기보고서 (2026.09)", "https://www.awakeplus.co.kr/data/view/20261116000766", "기존 공시 기록 · 분기보고서"], "064550": ["2026-11-13", "분기보고서 (2026.09)", "https://www.awakeplus.co.kr/data/view/20261113001348", "기존 공시 기록 · 분기보고서"], "024060": ["2026-11-12", "흥구석유 · 분기보고서 (2026.09) · 매출액 276억 · 영업익 3억", "https://www.awakeplus.co.kr/data/view/20261112000311", "기존 공시 기록 · 분기보고서"], "052690": ["2026-11-16", "분기보고서 (2026.09)", "https://www.awakeplus.co.kr/data/view/20261116000524", "기존 공시 기록 · 분기보고서"], "059090": ["2026-11-16", "분기보고서 (2026.09)", "https://www.awakeplus.co.kr/data/view/20261116002159", "기존 공시 기록 · 분기보고서"], "0147B0": ["2026-11-19", "분기보고서 (2026.09) · 매출액 22억 · 영업익 3억", "https://www.awakeplus.co.kr/data/view/20261119000039", "기존 공시 기록 · 분기보고서"], "036540": ["2026-11-12", "분기보고서 (2026.09)", "https://www.awakeplus.co.kr/data/view/20261112000221", "기존 공시 기록 · 분기보고서"], "0035S0": ["2026-11-16", "분기보고서 (2026.09)", "https://www.awakeplus.co.kr/data/view/20261116000905", "기존 공시 기록 · 분기보고서"], "004310": ["2026-10-15", "분기보고서 (2026.08)", "https://www.awakeplus.co.kr/data/view/20261015000435", "기존 공시 기록 · 분기보고서"], "078930": ["2026-11-16", "분기보고서 (2026.09)", "https://www.awakeplus.co.kr/data/view/20261116001026", "기존 공시 기록 · 분기보고서"], "010120": ["2026-11-16", "분기보고서", "https://kind.krx.co.kr/external/2026/11/16/002306/20261116005504/11013.htm", "기존 공시 기록 · 분기보고서"], "006340": ["2026-11-09", "분기보고서 (2026.09)", "https://www.awakeplus.co.kr/data/view/20261109000022", "기존 공시 기록 · 분기보고서"], "042370": ["2026-11-16", "분기보고서 (2026.09) · 매출액 1,138억 · 영업익 180억", "https://www.awakeplus.co.kr/data/view/20261116000800", "기존 공시 기록 · 분기보고서"], "0053F0": ["2026-11-16", "분기보고서 (2026.09)", "https://www.awakeplus.co.kr/data/view/20261116001817", "기존 공시 기록 · 분기보고서"], "078600": ["2026-11-16", "분기보고서 (2026.09)", "https://www.awakeplus.co.kr/data/view/20261116000711", "기존 공시 기록 · 분기보고서"], "069540": ["2026-11-16", "분기보고서 (2026.09)", "https://www.awakeplus.co.kr/data/view/20261116001755", "기존 공시 기록 · 분기보고서"], "006800": ["2026-11-16", "분기보고서 (2026.09)", "https://www.awakeplus.co.kr/data/view/20261116002051", "기존 공시 기록 · 분기보고서"], "032500": ["2026-11-13", "분기보고서 (2026.09) · 매출액 207억 · 영업익 -52억", "https://www.awakeplus.co.kr/data/view/20261113001154", "기존 공시 기록 · 분기보고서"], "058610": ["2026-11-13", "분기보고서", "https://kind.krx.co.kr/external/2026/11/13/000186/20261113000247/11013.htm", "기존 공시 기록 · 분기보고서"], "079900": ["2026-11-13", "분기보고서 (2026.09)", "https://www.awakeplus.co.kr/data/view/20261113001318", "기존 공시 기록 · 분기보고서"], "024840": ["2026-11-13", "분기보고서 (2026.09)", "https://www.awakeplus.co.kr/data/view/20261113000180", "기존 공시 기록 · 분기보고서"], "001210": ["2026-11-16", "분기보고서 (2026.09)", "https://www.awakeplus.co.kr/data/view/20261116001489", "기존 공시 기록 · 분기보고서"], "007810": ["2026-11-13", "분기보고서 (2026.09)", "https://www.awakeplus.co.kr/data/view/20261113000913", "기존 공시 기록 · 분기보고서"], "0162D0": ["2026-11-16", "분기보고서 (2026.09)", "https://www.awakeplus.co.kr/data/view/20261116000131", "기존 공시 기록 · 분기보고서"], "067290": ["2026-11-16", "분기보고서 (2026.09)", "https://www.awakeplus.co.kr/data/view/20261116000398", "기존 공시 기록 · 분기보고서"], "0013Y0": ["2026-11-16", "분기보고서 (2026.09)", "https://www.awakeplus.co.kr/data/view/20261116002255", "기존 공시 기록 · 분기보고서"], "030530": ["2026-11-16", "분기보고서 (2026.09)", "https://www.awakeplus.co.kr/data/view/20261116001785", "기존 공시 기록 · 분기보고서"], "017900": ["2026-11-13", "분기보고서 (2026.09)", "https://www.awakeplus.co.kr/data/view/20261113000390", "기존 공시 기록 · 분기보고서"], "030960": ["2026-11-13", "분기보고서 (2026.09)", "https://www.awakeplus.co.kr/data/view/20261113000176", "기존 공시 기록 · 분기보고서"], "071970": ["2026-11-16", "HD현대마린엔진 · 분기보고서 (2026.09) · 매출액 2,114억 · 영업익 603억", "https://www.awakeplus.co.kr/data/view/20261116001343", "기존 공시 기록 · 분기보고서"], "072950": ["2026-11-13", "분기보고서 (2026.09)", "https://www.awakeplus.co.kr/data/view/20261113000120", "기존 공시 기록 · 분기보고서"], "009900": ["2026-11-13", "분기보고서 (2026.09) · 매출액 4,033억 · 영업익 348억", "https://www.awakeplus.co.kr/data/view/20261113001523", "기존 공시 기록 · 분기보고서"], "046970": ["2026-11-16", "분기보고서 (2026.09)", "https://www.awakeplus.co.kr/data/view/20261116000338", "기존 공시 기록 · 분기보고서"], "079650": ["2026-11-13", "분기보고서 (2026.09)", "https://www.awakeplus.co.kr/data/view/20261113000402", "기존 공시 기록 · 분기보고서"], "084670": ["2026-11-16", "분기보고서 (2026.09) · 매출액 326억 · 영업익 -1억", "https://www.awakeplus.co.kr/data/view/20261116001372", "기존 공시 기록 · 분기보고서"], "002720": ["2026-11-16", "분기보고서 (2026.09)", "https://www.awakeplus.co.kr/data/view/20261116000143", "기존 공시 기록 · 분기보고서"], "005160": ["2026-11-13", "분기보고서 (2026.09) · 매출액 1,687억 · 영업익 -11억", "https://www.awakeplus.co.kr/data/view/20261113001382", "기존 공시 기록 · 분기보고서"], "033790": ["2026-11-13", "분기보고서 (2026.09)", "https://www.awakeplus.co.kr/data/view/20261113001309", "기존 공시 기록 · 분기보고서"], "003350": ["2026-11-16", "분기보고서 (2026.09)", "https://www.awakeplus.co.kr/data/view/20261116000760", "기존 공시 기록 · 분기보고서"], "008930": ["2026-11-13", "분기보고서 (2026.09)", "https://www.awakeplus.co.kr/data/view/20261113001619", "기존 공시 기록 · 분기보고서"], "047920": ["2026-11-12", "분기보고서 (2026.09)", "https://www.awakeplus.co.kr/data/view/20261112000530", "기존 공시 기록 · 분기보고서"], "002710": ["2026-11-16", "분기보고서 (2026.09)", "https://www.awakeplus.co.kr/data/view/20261116001135", "기존 공시 기록 · 분기보고서"], "053260": ["2026-11-16", "분기보고서 (2026.09)", "https://www.awakeplus.co.kr/data/view/20261116001401", "기존 공시 기록 · 분기보고서"], "078350": ["2026-11-12", "분기보고서 (2026.09)", "https://www.awakeplus.co.kr/data/view/20261112000320", "기존 공시 기록 · 분기보고서"], "062970": ["2026-11-16", "분기보고서 (2026.09)", "https://www.awakeplus.co.kr/data/view/20261116001293", "기존 공시 기록 · 분기보고서"], "0011A0": ["2026-11-13", "분기보고서 (2026.09)", "https://www.awakeplus.co.kr/data/view/20261113001168", "기존 공시 기록 · 분기보고서"], "032820": ["2026-11-13", "분기보고서 (2026.09)", "https://www.awakeplus.co.kr/data/view/20261113001561", "기존 공시 기록 · 분기보고서"], "048410": ["2026-11-16", "분기보고서 (2026.09)", "https://www.awakeplus.co.kr/data/view/20261116001745", "기존 공시 기록 · 분기보고서"], "032940": ["2026-11-16", "분기보고서 (2026.09)", "https://www.awakeplus.co.kr/data/view/20261116001220", "기존 공시 기록 · 분기보고서"], "059120": ["2026-11-12", "분기보고서 (2026.09)", "https://www.awakeplus.co.kr/data/view/20261112000290", "기존 공시 기록 · 분기보고서"], "047770": ["2026-11-13", "분기보고서 (2026.09)", "https://www.awakeplus.co.kr/data/view/20261113001633", "기존 공시 기록 · 분기보고서"], "019170": ["2026-11-16", "분기보고서 (2026.09)", "https://www.awakeplus.co.kr/data/view/20261116001161", "기존 공시 기록 · 분기보고서"], "041190": ["2026-11-16", "분기보고서 (2026.09)", "https://www.awakeplus.co.kr/data/view/20261116000631", "기존 공시 기록 · 분기보고서"], "001550": ["2026-11-13", "분기보고서 (2026.09)", "https://www.awakeplus.co.kr/data/view/20261113000554", "기존 공시 기록 · 분기보고서"], "003280": ["2026-11-16", "분기보고서 (2026.09)", "https://www.awakeplus.co.kr/data/view/20261116000550", "기존 공시 기록 · 분기보고서"], "005180": ["2026-11-16", "분기보고서 (2026.09)", "https://www.awakeplus.co.kr/data/view/20261116000556", "기존 공시 기록 · 분기보고서"], "017960": ["2026-11-13", "분기보고서", "https://kind.krx.co.kr/external/2026/11/13/001260/20261113002671/11013.htm", "기존 공시 기록 · 분기보고서"], "025320": ["2026-11-13", "분기보고서 (2026.09)", "https://www.awakeplus.co.kr/data/view/20261113001005", "기존 공시 기록 · 분기보고서"], "080220": ["2026-11-13", "분기보고서 (2026.09)", "https://www.awakeplus.co.kr/data/view/20261113000183", "기존 공시 기록 · 분기보고서"], "041830": ["2026-11-16", "분기보고서 (2026.09)", "https://www.awakeplus.co.kr/data/view/20261116000587", "기존 공시 기록 · 분기보고서"], "000660": ["2026-11-16", "분기보고서 (2026.09)", "https://www.awakeplus.co.kr/data/view/20261116001715", "기존 공시 기록 · 분기보고서"], "009150": ["2026-11-16", "분기보고서 (2026.09)", "https://www.awakeplus.co.kr/data/view/20261116001915", "기존 공시 기록 · 분기보고서"], "006260": ["2026-11-16", "분기보고서 (2026.09)", "https://www.awakeplus.co.kr/data/view/20261116000922", "기존 공시 기록 · 분기보고서"], "039030": ["2026-11-13", "분기보고서 (2026.09)", "https://www.awakeplus.co.kr/data/view/20261113000455", "기존 공시 기록 · 분기보고서"], "093370": ["2026-11-16", "분기보고서 (2026.09)", "https://www.awakeplus.co.kr/data/view/20261116001782", "기존 공시 기록 · 분기보고서"], "084370": ["2026-11-13", "분기보고서 (2026.09)", "https://www.awakeplus.co.kr/data/view/20261113001222", "기존 공시 기록 · 분기보고서"], "037070": ["2026-11-13", "분기보고서 (2026.09)", "https://www.awakeplus.co.kr/data/view/20261113000331", "기존 공시 기록 · 분기보고서"], "064260": ["2026-11-13", "분기보고서 (2026.09)", "https://www.awakeplus.co.kr/data/view/20261113001524", "기존 공시 기록 · 분기보고서"], "049080": ["2026-11-16", "분기보고서 (2026.09)", "https://www.awakeplus.co.kr/data/view/20261116001187", "기존 공시 기록 · 분기보고서"], "005860": ["2026-11-13", "분기보고서 (2026.09)", "https://www.awakeplus.co.kr/data/view/20261113000956", "기존 공시 기록 · 분기보고서"], "006660": ["2026-11-16", "분기보고서 (2026.09)", "https://www.awakeplus.co.kr/data/view/20261116001870", "기존 공시 기록 · 분기보고서"], "037710": ["2026-11-16", "분기보고서 (2026.09)", "https://www.awakeplus.co.kr/data/view/20261116001413", "기존 공시 기록 · 분기보고서"], "019210": ["2026-11-16", "분기보고서 (2026.09)", "https://www.awakeplus.co.kr/data/view/20261116000953", "기존 공시 기록 · 분기보고서"], "091590": ["2026-11-13", "분기보고서 (2026.09)", "https://www.awakeplus.co.kr/data/view/20261113001579", "기존 공시 기록 · 분기보고서"], "007610": ["2026-11-12", "분기보고서 (2026.09)", "https://www.awakeplus.co.kr/data/view/20261112000597", "기존 공시 기록 · 분기보고서"], "045100": ["2026-11-13", "분기보고서 (2026.09)", "https://www.awakeplus.co.kr/data/view/20261113000901", "기존 공시 기록 · 분기보고서"], "023410": ["2026-11-16", "분기보고서 (2026.09)", "https://www.awakeplus.co.kr/data/view/20261116001879", "기존 공시 기록 · 분기보고서"], "006400": ["2026-11-16", "분기보고서 (2026.09)", "https://www.awakeplus.co.kr/data/view/20261116002248", "기존 공시 기록 · 분기보고서"], "009420": ["2026-11-13", "분기보고서 (2026.09)", "https://www.awakeplus.co.kr/data/view/20261113000637", "기존 공시 기록 · 분기보고서"], "090430": ["2026-11-16", "분기보고서 (2026.09)", "https://www.awakeplus.co.kr/data/view/20261116001414", "기존 공시 기록 · 분기보고서"], "003200": ["2026-11-16", "분기보고서 (2026.09)", "https://www.awakeplus.co.kr/data/view/20261116000681", "기존 공시 기록 · 분기보고서"], "090360": ["2026-11-16", "분기보고서 (2026.09)", "https://www.awakeplus.co.kr/data/view/20261116001572", "기존 공시 기록 · 분기보고서"], "004710": ["2026-11-13", "분기보고서 (2026.09)", "https://www.awakeplus.co.kr/data/view/20261113000666", "기존 공시 기록 · 분기보고서"], "009470": ["2026-11-16", "분기보고서 (2026.09)", "https://www.awakeplus.co.kr/data/view/20261116000537", "기존 공시 기록 · 분기보고서"]};
let syncStarted29=false,asof29='',counts29={},groups29=new Map(),extraNews29={},period29=60;
const toBar29=b=>Array.isArray(b)&&b.length>=6&&/^20\d\d-\d\d-\d\d$/.test(b[0])&&b.slice(1).every(Number.isFinite)&&b[3]>0&&b[5]>=0&&b[3]<=Math.min(b[1],b[4])&&Math.max(b[1],b[4])<=b[2];
function vector29(d){
 const a=d.b.slice(-20);
 if(a.length!==20||a[19][0]!==asof29)return;
 const v=a.map(z=>Math.log1p(z[5])),avg=v.reduce((p,q)=>p+q,0)/20;
 function unit(x){const h=Math.hypot(...x);return h<1e-10?null:x.map(i=>i/h)}
 const key=a.map(r=>r[0]).join('|');
 d.vec29={p:unit(a.map(r=>r[4]/a[0][4]-1)),v:unit(v.map(x=>x-avg)),key};
 if(!groups29.has(key))groups29.set(key,[]);
 groups29.get(key).push(d)
}
function score29(a,b){
 function dot(x,y){if(!x||!y)return !x&&!y?100:0;let v=0;for(let i=0;i<20;i++)v+=x[i]*y[i];return Math.max(0,Math.min(100,v*100))}
 const price=dot(a.p,b.p),volume=dot(a.v,b.v);
 return {price,volume,total:.7*price+.3*volume}
}
function use29(data){
 if(!data||!/^20\d\d-\d\d-\d\d$/.test(data.date)||data.date<asof29||!data.stocks||Object.keys(data.stocks).length<2400)throw Error('명부 불완전');
 const tmp=new Map(),themes=new Map();
 T.forEach(([group,,members],i)=>{if(group==='미분류')return;for(const [c] of members){if(!themes.has(c))themes.set(c,[]);themes.get(c).push(i)}});
 for(const [c,x] of Object.entries(data.stocks)){
 if(!/^[0-9A-Z]{6}$/.test(c)||typeof x.name!=='string'||!['KOSPI','KOSDAQ'].includes(x.market)||!Array.isArray(x.b)||!x.b.every((b,i)=>toBar29(b)&&b[0]<=data.date&&(!i||x.b[i-1][0]<b[0])))throw Error('자료 형식 오류');
 if(x.titles!=null&&(!Array.isArray(x.titles)||x.titles.some(v=>!Array.isArray(v)||typeof v[0]!=='string'||!/^20\d{6}$/.test(v[0])||v[0]>data.date.replaceAll('-','')||typeof v[2]!=='string')))throw Error('제목 형식 오류');
 tmp.set(c,{code:c,name:x.name,market28:x.market,b:x.b,ids:themes.get(c)||[],company:x.company||{},companyDate:x.company_date||data.date,basic:x.basic||{},titles:x.titles,source29:x.source||'한국투자증권 UN',news29:[]})
 }
 for(const [c,rec] of Object.entries(reports29))if(tmp.has(c)&&rec[0]<=data.date)tmp.get(c).news29.push(rec);
 const values=[...tmp.values()];
 for(const d of values){
 if(d.titles?.length||d.code.endsWith('0'))continue;
 const issuer=tmp.get(d.code.slice(0,5)+'0'),prefix=issuer?.company?.prdt_name?.split('보통주')[0],name=d.company?.prdt_name||'';
 if(prefix&&name.startsWith(prefix)&&name.slice(prefix.length).includes('우')&&issuer.market28===d.market28&&issuer.titles?.length)d.issuer29={code:issuer.code,name:issuer.name,titles:issuer.titles}
 }
 if(asof29&&values.filter(v=>Object.keys(v.company).length).length<.98*counts29.profile)throw Error('기업 정보 누락');
 if(values.filter(x=>x.b.at(-1)?.[0]===data.date).length<.90*tmp.size)throw Error('일봉 수집 미완료');
 for(const [t,items] of Object.entries(data.news||{})){
 if(!/^20\d\d-\d\d-\d\d$/.test(t)||t>data.date)continue;
 for(const [code,r] of Object.entries(items))if(tmp.has(code)&&Array.isArray(r)&&typeof r[1]==='string')tmp.get(code).news29.push([t,r[1],r[2],r[0]])
 }
 asof29=data.date;universe26.clear();catalog28.clear();groups29.clear();aliases28.clear();
 const aliases=new Map();
 for(const [c,n] of [...extra28,...idx])if(tmp.has(c)&&n!==tmp.get(c).name)aliases.set(c,[...new Set([...(aliases.get(c)||[]),n])]);
 for(const d of values){
 if(aliases.has(d.code))aliases28.set(d.code,aliases.get(d.code));
 universe26.set(d.code,d);register28(d.code,d.name,d.market28);
 const z=catalog28.get(d.code);if(z.source29==='한국투자증권 UN')vector29(z)
 }
 counts29={count:values.length,day:values.filter(v=>v.b.at(-1)?.[0]===asof29).length,profile:values.filter(v=>Object.keys(v.company).length||v.basic.marketValue||v.basic.listedSharesCount).length,issuer:values.filter(v=>v.issuer29).length,news:values.filter(v=>v.titles?.length).length,reports:values.filter(v=>!v.titles?.length&&!v.issuer29&&v.news29.length).length,comparable:Math.max(0,...[...groups29.values()].map(v=>v.length))};
 try{for(const [c,n,m] of JSON.parse(localStorage.getItem('list28')||'[]'))if(!catalog28.has(c)){register28(c,n,m,true);catalog28.get(c).import28=true}}catch{}
}
function coverage29(){
 const x=counts29;
 return `<div class="audit29"><div><b>${asof29} 마감</b> · 코스피 + 코스닥</div><div>일봉 ${n(x.day)}　기업 기본정보 ${n(x.profile)}　재료 기록 ${n([...universe26.values()].filter(d=>d.news29.length).length)}종목　20일 비교 ${n(x.comparable)}</div></div>`
}
function profile29(d){
 const c=d.company||{},b=d.basic||{},iso=t=>/^20\d{6}$|^19\d{6}$/.test(t||'')?t.slice(0,4)+'.'+t.slice(4,6)+'.'+t.slice(6):'';
 const shares=Number(c.lstg_stqt||String(b.listedSharesCount||'').replaceAll(',','')),price=d.b.at(-1)?.[4],cap=shares&&price?Math.round(price*shares/1e8):0;
 const listing=iso(d.market28==='KOSPI'?c.scts_mket_lstg_dt:c.kosdaq_mket_lstg_dt);
 const entries=[['시장',d.market28],['시가총액',b.marketValue&&/^[0-9,]+$/.test(b.marketValue)?b.marketValue+'억 원':''],['업종',c.std_idst_clsf_cd_name||c.idx_bztp_scls_cd_name||c.idx_bztp_mcls_cd_name||b.industryName],['상장일',listing],['상장주수',shares>0?n(shares)+'주':''],['시가총액 추정',cap>0?n(cap)+'억 원':''],['액면가',+c.papr>0?n(+c.papr)+'원':'']].filter(x=>x[1]);
 return `<section class="box firm29"><div class="title27"><h2>기업 기본정보</h2><small>${Object.keys(c).length?'한국투자증권 · '+esc(d.companyDate) :b.marketValue?'네이버 증권 · '+esc((b.localTradedAt||'').slice(0,10)):'종목 명부'}</small></div>
 ${c.prdt_name&&c.prdt_name!==d.name?'<div class="legal29">'+esc(c.prdt_name)+'</div>':''}
 <dl>${entries.map(([k,v])=>'<div><dt>'+k+'</dt><dd>'+esc(v)+'</dd></div>').join('')}</dl>
 <small>${cap?'시가총액은 종가 × 해당 종목 상장주수 기준입니다.':!Object.keys(c).length&&!b.marketValue?'상세 기업정보 미수신':''}</small>
 <div class="links29"><a href="https://finance.naver.com/item/main.naver?code=${d.code}" target="_blank" rel="noopener noreferrer">네이버 증권 ↗</a><a href="https://finance.naver.com/item/news.naver?code=${d.code}" target="_blank" rel="noopener noreferrer">종목 뉴스·공시 ↗</a></div></section>`
}
function plot29(d){
 if(!d.b.length)return '<p>해당 종목의 일봉이 없습니다.</p>';
 return `<div class="title27"><h2>일봉 <small>${esc(d.source29)} · ${d.b.length}일</small></h2><div class="period29">${[20,60,120].map(k=>'<button aria-pressed="'+(period29===k)+'" onclick="period29='+k+';document.getElementById(&quot;plot29&quot;).innerHTML=plot29(catalog28.get(current26))">'+k+'일</button>').join('')}</div></div>${L04.chart26(d.b,period29)}<small>미수정주가 · 최근 최대 ${period29}거래일 · 봉을 누르면 시세와 거래량이 표시됩니다.</small>`
}
async function refresh29(file){
 const state=$('sync29');
 if(!state)return;
 try{
 state.textContent='새 명부와 일봉 확인 중…';
 let obj;let loading=false;
 if(file)obj=JSON.parse(await file.text());
 else {const r=await fetch('./study29/study.json',{cache:'no-store',credentials:'same-origin'});if(!r.ok)throw Error();
 loading=r.status===202||r.headers.get('X-Study-State')==='updating';
 if(loading){state.textContent='시장 자료 갱신 중 · 현재 저장본을 먼저 표시합니다.';setTimeout(()=>{if(view==='u'&&!current26)refresh29();else syncStarted29=false},60000);return}
 obj=await r.json()}
 if(!file&&(view!=='u'||current26)){syncStarted29=false;return}
 if(!file&&obj.date===asof29&&obj.version&&obj.version===embedded29.version){state.textContent='저장된 기준일과 일치합니다.';return}
 use29(obj);restore27();
 if(view==='u'&&!current26){const q=$('q28')?.value||'';render();$('q28').value=q;$('matches27').innerHTML=show27(q);$('sync29').textContent=asof29+' 자료 연결 완료'}
 }catch{syncStarted29=false;state.textContent='새 자료를 확인할 수 없어 기존 자료를 유지합니다.'}
}

function cat29(headline){
 const types=[['공급·수주',/공급계약|수주|납품계약|판매계약/],['자금·주식',/유상증자|무상증자|전환사채|교환사채|주식분할|감자|자기주식|신주인수권/],['실적',/잠정실적|영업이익|매출액|분기보고서|사업보고서|실적발표/],['주주·지분',/보유상황|지분|최대주주|배당/],['제품·기술',/특허|승인|허가|임상|출시|개발/],['거래소',/거래정지|투자경고|투자주의|상장폐지|거래재개|조회공시/]];
 return types.find(([k,r])=>r.test(headline))?.[0]||'뉴스·공시';
}

function select26(code){
 if(!catalog28.has(code))return;
 remember27(code);current26=code;match26='';filter26='all';hist3=false;
 go('u',indexMap.get(code)??sel)
}
function note26(code){
 if(notebooks26.has(code))return notebooks26.get(code);
 try{return localStorage.getItem('study26.'+code)||''}catch{return ''}
}
function write26(code,v){
 notebooks26.set(code,v);
 try{localStorage.setItem('study26.'+code,v);$('save26').textContent='이 브라우저에 저장됨'}
 catch{$('save26').textContent='임시 보관 중 · 닫기 전에 복사해 주세요'}
}
function change26(f,c=''){
 filter26=f;match26=c;
 $('compare26').innerHTML=compare26(catalog28.get(current26))
}
function compare26(d){
 if(!d.b.length)return `<h2>차트 자료</h2><p>저장된 일봉이 없어 유사도 계산을 보류했어요.</p><a class="next27" style="display:block;text-align:center" href="https://finance.naver.com/item/main.naver?code=${d.code}" target="_blank" rel="noopener noreferrer">네이버 증권에서 ${esc(d.name)} 보기 ↗</a><small>관련 테마와 재료가 있으면 여기서 확인하고 내 공부 노트에 기록할 수 있어요.</small>`;
 const last=d.b.at(-1),a=[];
 const width=Math.min(20,d.b.length);
 const brief=width<20&&width>=4&&last[0]===asof29;
 const options=brief?catalog28.values():(groups29.get(d.vec29?.key)||[]);
 for(const z of options){
 if(z.source29!==d.source29||z.b.at(-1)?.[0]!==asof29)continue;
 if(d.code===z.code)continue;
 const score=brief?compareBars(d.b,z.b,width):score29(d.vec29,z.vec29);if(!score)continue;
 const shared=filter26.startsWith('t:')?(z.ids.includes(+filter26.slice(2))?+filter26.slice(2):undefined):z.ids.find(i=>d.ids.includes(i));a.push({z,score,shared})
 }
 a.sort((x,y)=>y.score.total-x.score.total||x.z.code.localeCompare(y.z.code));
 const same=a.filter(v=>v.shared!=null),local=filter26==='auto'?same.length>0:filter26!=='all',list=local?same:a;
 const top=list.slice(0,3),pick=list.find(v=>v.z.code===match26)||top[0];
 const mode=filter26==='auto'?(same.length?'same':'all'):filter26;
 return `<div class="title27"><h2>유사차트</h2><small>최근 ${width}거래일</small></div>
 ${brief?'<p class="audit29">단기 참고 · '+width+'일만 비교합니다. 표본이 짧아 20일 점수와 직접 비교할 수 없습니다.'+(d.source29==='한국투자증권 UN'?'':' 동일 정규장 자료끼리만 비교합니다.')+'</p>':''}
 <div class="chips27"><button aria-pressed="${local}" onclick="change26('same')">같은 테마</button><button aria-pressed="${!local}" onclick="change26('all')">전 종목</button>
 ${d.ids.length>1?`<select aria-label="비교 테마" onchange="change26(this.value)"><option value="same">테마 선택</option>${d.ids.map(i=>`<option value="t:${i}" ${mode==='t:'+i?'selected':''}>${esc(T[i][1])}</option>`).join('')}</select>`:''}</div>
 ${!pick?'<p>'+(d.b.length<20?'비교에 필요한 일봉 20개가 부족해요.':d.source29!=='한국투자증권 UN'?'정규장 보완 자료는 통합 일봉과 분리합니다.':'동일 기간을 갖춘 비교 종목이 없습니다.')+'</p>'+L04.chart26(d.b):`
 <div class="graph27"><div class="title27"><small>유사도 · ${list.indexOf(pick)+1}위</small><b>${pick.score.total.toFixed(1)}점</b></div><div class="title27"><b style="color:var(--compareA)">━ ${esc(d.name)}</b><b style="color:var(--compareB)">━ ${esc(pick.z.name)}</b></div>${overlay(d,pick.z)}</div>
 <div class="title27"><small>동일 ${width}거래일 · ${n(list.length)}개</small><small>상위 ${top.length}개</small></div>
 ${top.map(({z,score,shared},i)=>`<button class="choice27" aria-pressed="${z===pick.z}" onclick="change26('${mode}','${z.code}')"><b>${i+1}. ${esc(z.name)}</b><b>${score.total.toFixed(1)}점</b><small>${esc(T[shared]?.[1]||'다른 테마')}</small><small>가격 ${Math.round(score.price)} · 거래량 ${Math.round(score.volume)}</small></button>`).join('')}
 <button class="next27" onclick="select26('${pick.z.code}')">${esc(pick.z.name)} 연구 열기 ›</button>
 <small>종가 70% · 거래량 30% · 동일 거래일 기준, 본인 제외. 상승 확률이 아닙니다.</small>
 <details><summary class="more27">다른 종목과 직접 비교</summary><select class="field" style="width:100%;max-width:100%" aria-label="비교 종목 선택" onchange="if(this.value)change26('${mode}',this.value)"><option value="">비교할 종목 고르기</option>${list.slice().sort((a,b)=>a.z.name.localeCompare(b.z.name,'ko')).map(x=>`<option value="${x.z.code}" ${x===pick?'selected':''}>${esc(x.z.name)} · ${x.z.code}</option>`).join('')}</select></details>
 <details><summary class="more27">두 종목 일봉과 거래량 보기</summary><h3>${esc(d.name)}</h3>${L04.chart26(d.b)}<h3>${esc(pick.z.name)}</h3>${L04.chart26(pick.z.b,width)}</details>`}`
}
let recent27=[];function restore27(){
try{recent27=JSON.parse(localStorage.getItem('recent27')||'[]').filter(c=>catalog28.has(c)).slice(0,5)}catch{}
}
function remember27(c){
 recent27=[c,...recent27.filter(k=>k!==c)].slice(0,5);
 try{localStorage.setItem('recent27',JSON.stringify(recent27))}catch{}
}
const extra28=live.extra28
;
const catalog28=new Map(),aliases28=new Map();
function key28(v){return norm(v).replace(/[-·.()&]/g,'')}
function register28(c,name,market='',override=false){
 if(!/^[0-9A-Z]{6}$/.test(c)||typeof name!=='string'||!name.trim())return;
 const old=catalog28.get(c),z=universe26.get(c);
 if(old&&old.name!==name)aliases28.set(c,[...new Set([...(aliases28.get(c)||[]),override?old.name:name])]);
 const d={...(old||z||{code:c,b:[],ids:topics(c)}),name:override?name:old?.name||name,market28:market||old?.market28||''};
 d.keys=[d.name,...(aliases28.get(c)||[])].map(key28);
 d.initial=d.name.split('').map(x=>{const k=x.charCodeAt(0)-44032;return k>=0&&k<11172?'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'[Math.floor(k/588)]:x}).join('').toLowerCase();
 catalog28.set(c,d)
}
function results27(q){
 const k=key28(q).replace(/^a(?=[0-9]{5}[a-z0-9]$)/,'');
 if(!k)return (recent27.length?recent27:['263860','053800','042510','307950']).map(c=>catalog28.get(c)).filter(Boolean);
 const hits=[];
 for(const d of catalog28.values()){
 const c=d.code.toLowerCase(),a=d.keys;
 const rank=c===k?6:a[0]===k?5:a.includes(k)?4:c.startsWith(k)||a.some(s=>s.startsWith(k))?3:a.some(s=>s.includes(k))||c.includes(k)?2:d.initial.includes(k)?1:0;
 if(rank)hits.push([rank,d])
 }
 return hits.sort((a,b)=>b[0]-a[0]||a[1].name.localeCompare(b[1].name,'ko')).map(v=>v[1])
}
function show27(q='',count=25){
 const a=results27(q);
 return '<div class="title27"><b>'+(norm(q)?'검색 결과 '+a.length:recent27.length?'최근 공부한 종목':'바로 열어보기')+'</b><small>'+(!norm(q)?'종목을 누르면 연구 화면이 열려요':'')+'</small></div>'+ (a.slice(0,count).map(z=>`<button class="hit27" onclick="select26('${z.code}')"><b>${esc(z.name)}</b><small>${z.code}</small><span>${esc(z.market28||T[z.ids[0]]?.[1]||'')}</span> ›</button>`).join('')||'<p>저장된 명부에서 찾지 못했어요. 종목코드 또는 다른 이름으로 검색해 보세요.</p>')+(a.length>count?`<button class="next27" onclick="$('matches27').innerHTML=show27($('q28').value,${count+50})">결과 더 보기 · ${count} / ${a.length}</button>`:'')
}
function parse28(t){
 const lines=t.replace(/^\uFEFF/,'').split(/\r?\n/).filter(x=>x.trim());
 const fields=s=>s.split(/,(?=(?:[^"]*"[^"]*")*[^"]*$)/).map(v=>v.trim().replace(/^"|"$/g,'').replace(/""/g,'"').trim());
 const h=fields(lines[0]),ix=(...keys)=>keys.map(k=>h.indexOf(k)).find(i=>i>=0);
 const c=ix('단축코드','종목코드','코드'),n=ix('한글 종목약명','종목명','한글 종목명','회사명'),m=ix('시장구분','시장');
 if(c==null||n==null)throw Error();
 const a=[];
 for(const l of lines.slice(1)){
 const f=fields(l),s=(f[c]||'').toUpperCase(),k=(f[m]||'').toUpperCase();
 if(!/^[A-Z0-9]{6}$/.test(s)||!f[n]||k&&!/^(KOSPI|KOSDAQ|코스피|코스닥|유가증권)/.test(k))continue;
 a.push([s,f[n],k])
 }
 if(!a.length)throw Error();return a
}
async function import28(el){
 const file=el.files[0];if(!file)return;
 try{
 const buf=await file.arrayBuffer();let a;
 try{a=parse28(new TextDecoder('utf-8',{fatal:true}).decode(buf))}catch{a=parse28(new TextDecoder('euc-kr').decode(buf))}
 const prev=[...catalog28.values()].filter(d=>d.import28).map(d=>[d.code,d.name,d.market28]);
 const merged=[...new Map([...prev,...a].map(r=>[r[0],r])).values()];
 for(const [c,n,m] of merged){register28(c,n,m,true);catalog28.get(c).import28=true}
 let msg=a.length+'건 반영';
 try{localStorage.setItem('list28',JSON.stringify(merged))}catch{msg+=' · 이번 화면에서만 유지'}
 $('count28').textContent=n(catalog28.size);$('matches27').innerHTML=show27($('q28').value);$('notice28').textContent=msg
 }catch{$('notice28').textContent='종목코드와 종목명 열이 있는 CSV를 확인해 주세요.'}
}
function search27(){
 return `<section class="desk27 box find27"><small>코스피 · 코스닥　|　검색 가능 <b id="count28">${n(catalog28.size)}</b>종목</small><h1>어떤 종목을 공부할까요?</h1>
 <form onsubmit="event.preventDefault();const a=results27(this.elements.stock.value);if(a.length&&this.elements.stock.value.trim())select26(a[0].code)"><input id="q28" name="stock" type="search" placeholder="종목명 · 코드 · 초성 검색" aria-label="연구 종목 검색" oninput="$('matches27').innerHTML=show27(this.value)" autocomplete="off" required><button>검색</button></form>${coverage29()}<small id="sync29" class="sync29"></small><div id="matches27" aria-live="polite">${show27()}</div>
 <details><summary class="more27">자료 갱신 · 검색 범위</summary><div class="links29"><label>새 연구 자료 열기 <input type="file" style="max-width:100%" accept=".json" onchange="if(this.files[0])refresh29(this.files[0])"></label></div><p>${asof29} 기준 종목 명부입니다. 실시간 시세가 아닙니다. 등록된 거래일과 일치하는 최근 20일을 비교합니다. 자료가 짧은 종목은 동일 시장 구분에서 4~19일을 단기 비교합니다.</p><p>신규 상장과 이름 변경은 종목코드·종목명이 있는 코스피·코스닥 CSV로 추가할 수 있습니다. 기존 노트는 종목코드로 유지됩니다.</p><input style="max-width:100%" type="file" accept=".csv" onchange="import28(this)"><p id="notice28" role="status"></p></details></section>`
}
function history26(d){
 const days=new Map();
 function put(t,s,u,status){
 if(!s||t>asof29)return;
 if(!days.has(t))days.set(t,{list:[],status});
 const a=days.get(t).list,hit=a.find(v=>norm(v.s)===norm(s));
 if(!hit)a.push({s,u,status});else if(!hit.u)hit.u=u
 }
 for(const {date,d:v,old} of records3('',d.code)){
 put(date,v?.reason,v?.source,v?.status);if(v?.after)put(date,'장후 · '+v.after,v.afterSource);put(date,old?.[1],old?.[2],old?.[0])
 }
 for(const [date,s,u] of L04.news26(d.code))put(date,s,u,'연구 기록');
 for(const [t,s,u,k] of d.news29||[])put(t,s,u,k||'자료 기록');
 for(const [t,h,s] of d.titles||[]){const day=t.slice(0,4)+'-'+t.slice(4,6)+'-'+t.slice(6);put(day,s,'','한국투자증권 · '+cat29(s)+' '+(h?String(h).slice(0,2)+':'+String(h).slice(2,4):''))}
 if(d.issuer29)for(const [t,h,s] of d.issuer29.titles)put(t.slice(0,4)+'-'+t.slice(4,6)+'-'+t.slice(6),s,'','발행사 참고 · '+d.issuer29.name+' '+d.issuer29.code+' · 한국투자증권');
 const list=[...days].sort((a,b)=>b[0].localeCompare(a[0])).map(([date,{list,status}])=>{
 let short=list[0].s.replace(/^\d{1,2}\/\d{1,2}\s*/,'').split(/(?<=다[.])\s/)[0];
 if(/기사.*검색.*(미확보|특정하지 못|확인되지)/.test(short))short='새로운 개별 재료 확인 보류';
 return `<details class="event27"><summary><time>${date.slice(5).replace('-','.')}</time><span>${esc(short)}</span><i>⌄</i></summary><div><small>${date}</small>${list.map(v=>'<p><small>'+esc(v.status||'')+'</small>'+esc(v.s)+' '+source3(v.u)+'</p>').join('')}</div></details>`
 });
 return `<div class="box"><div class="title27"><h2>재료 이력 <small>${list.length}일</small></h2><small>날짜별 근거 펼치기</small></div><div class="newsinfo29">${d.titles?.length?'한국투자증권 뉴스·공시 제목 '+d.titles.length+'건 · 제목 기준 분류, 상승 원인 미확인':d.issuer29?'발행사 참고 · '+esc(d.issuer29.name)+'('+d.issuer29.code+') 보통주 연결 제목입니다. 우선주 자체 재료는 미확인입니다.':d.titles?'이번 조회에서 연결된 뉴스 제목 없음':'뉴스 응답 미확인'} · 기존 연구 기록 포함</div>${list.slice(0,4).join('')||'<small>저장된 재료가 없어요.</small>'}${list.length>4?'<details><summary class="more27">이전 '+(list.length-4)+'일 더 보기</summary>'+list.slice(4).join('')+'</details>':''}</div>`
}
function themes27(d){
 const items=log3.days[d.b.at(-1)?.[0]]?.items||{},theme=items[d.code]?.theme;
 const peers=Object.entries(items).filter(([c,v])=>theme&&v.UN&&v.theme===theme&&c!==d.code&&catalog28.has(c)).sort((a,b)=>b[1].UN.value-a[1].UN.value);
 const tags=d.ids.map(i=>{const t=T[i],r=t[3].filter(z=>z[2].some(x=>x[0]===d.code)).map(z=>z[1]);return `<button onclick="openTheme(${i})">${esc(t[1])} <small>${esc([...new Set(r)].join(' · '))}</small> ›</button>`});
 return `<div class="box"><div class="title27"><h2>관련 테마 <small>${tags.length}</small></h2><small>테마별 사업·공정</small></div><div class="chips27">${tags.join('')||'<small>등록된 테마가 없습니다.</small>'}</div>
 ${peers.length?`<div class="peers27"><b>${esc(theme)}</b>　<small>같은 날 조건 통과</small><div class="chips27">${peers.map(([c,v])=>`<button onclick="select26('${c}')">${esc(v.name)} <b class="${v.UN.change>=0?'red':'blue'}">${pc(v.UN.change)}</b> ›</button>`).join('')}</div></div>`:''}</div>`
}
function research6(){
 const d=catalog28.get(current26);if(!d)return search27();
 const last=d.b.at(-1),prev=d.b.at(-2),pct=prev?.[4]?(last[4]/prev[4]-1)*100:null,amt=last?.[6]??d.v*1e8;
 return `<section class="desk27">
 <div class="box who27"><button onclick="openTab5('u')" aria-label="다른 종목 검색">${esc(d.name)} <small>${d.code}</small>　${icon('search')}</button>${last?`<div><b>${n(last[4])}원</b> <strong class="${pct>=0?'red':'blue'}">${pct==null?'':pc(pct)}</strong></div><small>${esc(d.market28)} · ${last[0]} 마감</small><small>거래량 ${n(last[5])}주${Number.isFinite(amt)?' · '+n(Math.round(amt/1e8))+'억 원':''}</small>
 ${indexMap.has(d.code)?'<button class="level27" onclick="bands=true;focusBox('+indexMap.get(d.code)+')">박스 차트 ›</button>':'<a class="level27" target="_blank" rel="noopener noreferrer" href="'+urls(d.code)+'">박스 차트 ↗</a>'}`:`<div><small>${esc(d.market28||'종목 연구')}</small></div><small>내장 일봉 미수록</small><small></small>` }</div>
 <div class="body27"><div class="stack29">
 ${d.b.length?'<section class="box" id="plot29">'+plot29(d)+'</section>':''}
 ${profile29(d)}${themes27(d)}<div class="hist27">${history26(d)}</div>
 <div class="box notes27"><div class="title27"><h2>내 공부 노트</h2><small id="save26">이 브라우저에만 저장</small></div>
 <textarea aria-label="종목별 공부 노트" placeholder="오늘 발견한 점과 다음에 확인할 내용을 적어두세요." oninput="write26('${d.code}',this.value)">${esc(note26(d.code))}</textarea></div></div><aside class="box side27" id="compare26">${compare26(d)}</aside></div></section>`
}
function context5(){
 return `<div class="tagline labTagH ${detail10?'':'matBar12'}">${marketHeading10()}
 <div class="flex dateH"><select aria-label="마감일" onchange="dt=this.value;reset3()">${Object.keys(log3.days).sort().reverse().map(k=>'<option value="'+k+'" '+(k===dt?'selected':'')+'>'+k+'</option>').join('')}</select></div>
 <select class="tinyMarketH" aria-label="시장 구분" onchange="changeMarket5(this.value)"><option value="UN" ${market3==='UN'?'selected':''}>통합시장</option><option value="KRX" ${market3==='KRX'?'selected':''}>정규장</option></select><div class="menu2 markets5">${['UN','KRX'].map(m=>`<button class="${m===market3?'active':''}" aria-pressed="${m===market3}" onclick="changeMarket5('${m}')">${m==='UN'?'통합시장':'정규장'}</button>`).join('')}</div>
 </div>`
}
function similarPage5(){
 const d=P[sel];
 return `<div class="between title"><div><h1>유사차트</h1><p class="subtitle">최근 20거래일 · 종가와 거래량을 함께 비교해요.</p></div><button class="pill" onclick="search()">종목 찾기 ${icon('search')}</button></div>
 <div class="shell similarity5"><div><section class="box chart"><div class="between"><h2>${esc(d.name)} <small>${d.code}</small></h2><div class="tools"><button aria-label="이전 종목" class="ic" onclick="step(-1)">${icon('prev')}</button><button aria-label="다음 종목" class="ic" onclick="step(1)">${icon('next')}</button></div></div>
 <p class="subtitle">${esc(d.theme)} · ${n(d.c)}원</p>${kPanel(d.code,'UN',d.b.at(-1)[0])}</section></div>
 <aside class="box rail" id="similar">${similar(d)}</aside></div>`
}


const L04=(()=>{
const rows=live.rows,lab=false;
let filter='전체 이력',q='',more='',show=true;
const esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const tests={'가격 충족':x=>x.group.startsWith('가격'),'계속 추적':x=>!['종료','원장 밖'].includes(x.group),'종료':x=>x.group==='종료','전체 이력':x=>true};
function spark(v){
 const lo=Math.min(...v),span=Math.max(1,Math.max(...v)-lo);
 return '<svg viewBox="0 0 100 36" aria-label="최근 최대 20거래일 종가"><polyline fill="none" stroke="var(--a)" stroke-width="2" points="'+v.map((p,i)=>[2+96*i/Math.max(1,v.length-1),33-30*(p-lo)/span].join(',')).join(' ')+'"/></svg>'
}
const changed=x=>x.path.length>1&&x.path.at(-2)[1]!==x.state;
const bars16=live.bars16;
const groups16={'핵심':['3일선 ±2%','거래량 감소','이평 눌림','고가놀이','재돌파 준비','테마 과반 강세','지지선 접근','당일 선정'],'가격·추세':['3일선 ±2%','3일선 이상','5일선 이상','20일선 이상','13~20일선 사이','양봉','전일 고가 돌파','저점 상승','윗꼬리 3%↑'],'수급':['거래량 감소','거래량 절반 이하','거래량 2배 이상','500억 이상','1천억 이상','3천억 이상','대금 2배 이상','최근 20봉에 500억봉','500억봉 반복'],'차트':['이평 눌림','고가놀이','기간 조정','재돌파 준비','첫 돌파','재돌파','상승 진행','지지선 접근','저항선 접근','박스선 일치'],'테마·재료':['테마 과반 강세','테마 ⅔ 이상 강세','상관 0.3 이상','상관 0.5 이상','테마 동료 부족','후속 본문 있음','사건 종료 확인','동일 사건 미확인'],'추적 이력':['당일 선정','이전 선정','반복 선정','상태 변경','신규 발굴','이전 종료 기록','원장 밖','분봉 부분 수집']};
let cat16='핵심',all16=true,chosen16=new Set();
const tags16=new Map();
for(const x of rows){
 const b=bars16[x.code],t=b.at(-1),p=b.at(-2),[,o,h,l,c,v,m]=t;
 const a=new Set(),add=(k,f)=>{if(f)a.add(k)},ma=i=>b.length<i?NaN:b.slice(-i).reduce((s,y)=>s+y[4],0)/i;
 add('3일선 ±2%',Math.abs(c/ma(3)-1)<=.02000001);
 for(let i of [3,5,20])add(i+'일선 이상',c>=ma(i));
 add('13~20일선 사이',(c-ma(13))*(c-ma(20))<=0);
 add('양봉',c>o);add('전일 고가 돌파',h>p[2]);add('저점 상승',l>p[3]);add('윗꼬리 3%↑',100*h>=103*Math.max(o,c));
 add('거래량 감소',v>0&&v<p[5]);add('거래량 절반 이하',v>0&&2*v<=p[5]);add('거래량 2배 이상',p[5]>0&&v>=2*p[5]);
 for(let [k,y] of [['500억 이상',500],['1천억 이상',1000],['3천억 이상',3000]])add(k,m>=y*1e8);
 add('대금 2배 이상',p[6]>0&&m>=2*p[6]);
 const hits=b.slice(-20).filter((y,i,w)=>{const prev=b[b.length-w.length+i-1];return prev&&prev[4]>0&&y[6]>=5e10&&100*y[2]>=115*y[3]&&100*y[2]>=115*prev[4]&&100*y[4]>=109*y[1]}).length;
 add('최근 20봉에 500억봉',hits);add('500억봉 반복',hits>=2);
 const anchor=rolling5(b)?.[0],prices=anchor?boxPrices(anchor):[];
 add('지지선 접근',prices.some(y=>y<c&&c/y<=1.0075));add('저항선 접근',prices.some(y=>y>c&&c/y>=.9925));add('박스선 일치',prices.includes(c));
 let [u,w]=x.specific.split('/').map(Number);
 add('테마 과반 강세',2*u>w);add('테마 ⅔ 이상 강세',3*u>=2*w);add('테마 동료 부족',!w);
 for(let j of [.3,.5])add('상관 '+j+' 이상',+x.corr60>=j);
 add('후속 본문 있음',x.later);add('사건 종료 확인',x.event_date);add('동일 사건 미확인',x.issue==='동일 사건 미확인');
 a.add(x.picked==='True'?'당일 선정':'이전 선정');add('반복 선정',x.first!==x.last);add('상태 변경',changed(x));add('이전 종료 기록',x.pastExit);add('원장 밖',x.group==='원장 밖');add('분봉 부분 수집',x.minute==='partial');a.add(x.state);
 tags16.set(x.code,[...new Set(Object.values(groups16).flat())].filter(k=>a.has(k)))
}
const fits16=x=>!chosen16.size||[...chosen16][all16?'every':'some'](k=>tags16.get(x.code).includes(k));
function panel16(){
 let btn=(k,action,on,extra='')=>`<button type="button" aria-pressed="${on}" onclick="L04.change16('${action}','${k}')">${k}${extra}</button>`;
 return `<div class="head16"><strong>토큰 검색 · ${new Set(Object.values(groups16).flat()).size}개</strong><div>${btn('모두 충족','mode',all16)}${btn('하나 이상','mode',!all16)}</div></div>
 <div class="nav16">${Object.keys(groups16).map(k=>btn(k,'cat',cat16)).join('')}</div>
 <div class="chips16">${groups16[cat16].map(k=>btn(k,'tag',chosen16.has(k),'<b>'+rows.filter(x=>tests[filter](x)&&tags16.get(x.code).includes(k)).length+'</b>')).join('')}</div>
 ${chosen16.size?'<div class="picked16">'+[...chosen16].map(k=>btn(k,'tag',true,' ×')).join('')+'<button onclick="L04.change16(\'clear\',\'\')">선택 해제</button></div>':''}
 <details><summary>개수와 판정 기준</summary>숫자는 위에서 고른 상태 안의 개별 토큰 종목 수입니다. 아래 목록은 토큰과 검색 조건을 함께 적용합니다. 12월 30일 통합 일봉 기준이며 거래량·대금은 전일과 비교합니다. 500억봉은 기존 네 조건을 충족한 최근 최대 20봉에서 셉니다. 지지·저항 접근은 자동 고점의 1/16 간격 선에서 0.75% 이내입니다. 100봉 미만이면 확보 기간 최고가를 씁니다. 재료의 지속 여부는 미확인입니다.</details>`
}
function change16(action,k){
 if(action==='cat')cat16=k;
 if(action==='mode')all16=k==='모두 충족';
 if(action==='tag'){if(chosen16.has(k))chosen16.delete(k);else chosen16.add(k)}
 if(action==='clear')chosen16.clear();
 refresh()
}

function item(x){
 const pct=x.specific.includes('/')&&+x.specific.split('/')[1]>0?Math.round(100*x.specific.split('/')[0]/x.specific.split('/')[1]):null;
 const detail=!lab&&indexMap.has(x.code)?'<button onclick="studyStock6(indexMap.get(\''+x.code+'\'))">종목 연구 열기 ›</button>':'';
 const source=k=>(x[k+'url']||'').startsWith('https://')?'<p><a target="_blank" rel="noopener noreferrer" href="'+esc(x[k+'url'])+'">'+esc(x[k+'date'])+' ↗</a>　'+esc(x[k+'title'])+'</p>':'';
 return `<details ontoggle="L04.load23(this)"><summary class="row04"><span><b>${esc(x.name)}</b><small>${x.code} · ${esc(x.theme)}${changed(x)?' · 변경':''}</small></span><span><b>${Number(x.close).toLocaleString('ko-KR')}원</b><small>3일선 ${x.ma3gap?(+x.ma3gap>0?'+':'')+(+x.ma3gap).toFixed(2)+'%':'미산출'}</small></span>
 <span class="spark04"></span><span><b>${pct===null?'동료 부족':esc(x.specific)+' 강세'}</b><span class="fill04"><i style="width:${pct||0}%"></i></span><small>상관 ${x.corr60||'미산출'}</small></span>
 <span><b class="blue04">${x.group==='원장 밖'?'판정 보류':esc(x.state)}</b><small>${x.event_date?'사건별 종료 확인':x.later?'후속 자료만 확인':x.group==='원장 밖'?'재료 미연결':'동일 사건 미확인'}</small></span><em>›</em></summary>
 <div class="body04"><b>${esc(x.name)} · ${esc(x.theme)} · 3일선 ${x.ma3gap?Number(x.ma3gap).toFixed(2)+'%':'—'}</b>${lazy23({x,bars:bars16[x.code],last:x.path.at(-1)?.[1],path:x.path})}<div class="badges16">${tags16.get(x.code).map(k=>'<span>'+k+'</span>').join('')}</div><b>선정부터 현재까지</b>${changed(x)?'<p class="blue04">전일 '+esc(x.path.at(-2)[1])+' → '+esc(x.state)+'</p>':''}<p>첫 선정 ${x.first} · 최근 선정 ${x.last} · ${x.picked==='True'?'당일 선정':'이전 선정'} · 분봉 ${x.minute==='partial'?'부분 수집':'대사 완료'}</p>
 <div class="seq04">${x.path.map(([date,state])=>'<span>'+date.slice(5)+'　'+esc(state)+'</span>').join('')}</div>
 <p>기존 분류 ${esc(x.old)} · 최초 500억봉 ${x.anchor||'연구 원장 밖'} · 최초 기술 종료 ${x.pastExit||'기록 없음'}</p>
 <b>선정 근거와 재료 이력</b><p>${esc(x.reason)}</p>${source('')}${source('event_')}<p class="mut04">${x.event_date?'해당 공개매수 회차에 한정된 종료입니다.':x.group==='원장 밖'?'03차 재료 원장에 없는 종목입니다.':'자료 날짜만으로 최초 재료의 유지나 소멸을 판정하지 않습니다.'}</p>
 <b>동반 강세 비교</b><p>선정 테마 ${esc(x.theme)} · ${esc(x.specific)}${pct===null?'':' ('+pct+'%)'} · 모든 공유 테마 ${+x.peers>=3?x.positive+'/'+x.peers:'표본 부족'}<br>60일 시장 보정 상관 ${x.corr60||'미산출'} · 비교 가능 ${x.corr60?Number(x.pairN||0):"—"}종목</p>${detail}</div></details>`
}
const options={'추가 조건 전체':x=>true,'전일 상태 변경':changed,'당일 선정':x=>x.picked==='True','이전 선정만':x=>x.picked!=='True','조정·재돌파 준비':x=>x.group.startsWith('가격')||x.group==='조정 관찰','분봉 부분 수집':x=>x.minute==='partial','500억봉 원장 밖':x=>x.group==='원장 밖','선정 후 본문 있음':x=>x.later,'선정 테마 과반 강세':x=>x.specific.includes('/')&&+x.specific.split('/')[0]*2>+x.specific.split('/')[1]};
let layout17=0,advanced17=false;
const cash17=x=>bars16[x.code].at(-1)[6], state17=x=>x.group==='원장 밖'?'판정 보류':x.state;
function line17(x){
 let b=bars16[x.code],pct=(x.close/b.at(-2)[4]-1)*100,gap=x.ma3gap?(+x.ma3gap>0?'+':'')+(+x.ma3gap).toFixed(1)+'%':'—';
 let name='<b>'+esc(x.name)+'</b>',price='<b>'+Number(x.close).toLocaleString('ko-KR')+'</b>',rate='<span class="'+(pct>0?'red':pct<0?'blue':'')+'">'+(pct>0?'+':'')+pct.toFixed(2)+'%</span>',state='<strong>'+esc(state17(x))+'</strong>';
 let values=layout17===0?[name,esc(x.theme),price,rate,gap,state]:layout17===1?[name,price,rate,Math.round(cash17(x)/1e8).toLocaleString('ko-KR')+'억',esc(x.specific),state]:[name,esc(x.theme),esc(x.path.at(-2)?.[1]||'첫 기록'),changed(x)?'→':'·',state];
 let original=item(x);
 return '<details ontoggle="L04.load23(this)"><summary class="row04">'+values.map(v=>'<span>'+v+'</span>').join('')+'<i>›</i></summary>'+original.slice(original.indexOf('<div class="body04">'))
}
function summary17(){return '필터'+(chosen16.size||more?' · '+(chosen16.size+Number(!!more)):'')}
function list(){
 const a=rows.filter(x=>fits16(x)&&tests[filter](x)&&(!more||options[more](x))&&[x.code,x.name,x.theme].join(' ').toLowerCase().includes(q.trim().toLowerCase()));
 const cols=[['종목','테마','종가','등락률','3일선 거리','현재 상태'],['종목','종가','등락률','거래대금','동료 강세','현재 상태'],['종목','테마','직전 상태','','현재 상태']][layout17];
 let active=[...chosen16].map(k=>`<button onclick="L04.change16('tag','${k}')">${k} ×</button>`).join('');
 let info=['','선정 테마별 거래대금순 · 동일 재료 여부 미확인','직전 기록과 비교 · 변경 '+a.filter(changed).length+'개'][layout17];
 let top=`<div class="note17"><b>${a.length}종목</b> ${info} ${active?'<span>'+(all16?'모두':'하나 이상')+'</span>'+active:''}${more?esc(more):''}${more||q||chosen16.size||filter!=='전체 이력'?'<button onclick="L04.reset16()">초기화</button>':''}</div>`;
 if(!a.length)return top+'<p class="empty17">조건에 맞는 종목이 없어. 필터를 줄여봐.</p>';
 const header='<div class="head17">'+cols.map(c=>'<span>'+c+'</span>').join('')+'</div>';
 let body='';
 if(layout17===1){
 let groups=new Map();
 for(let x of a){if(!groups.has(x.theme))groups.set(x.theme,[]);groups.get(x.theme).push(x)}
 for(let [k,v] of [...groups].sort((a,b)=>b[1].length-a[1].length)){
 body+='<div class="label17">'+esc(k)+'　'+v.length+'종목</div>'+v.sort((l,r)=>cash17(r)-cash17(l)).map(line17).join('')
 }
 }else if(layout17===2){
 for(let [label,arr] of [['상태 변경',a.filter(changed)],['첫 기록',a.filter(x=>x.path.length<2)],['유지',a.filter(x=>x.path.length>1&&!changed(x))]])if(arr.length)body+='<div class="label17">'+label+'　'+arr.length+'</div>'+arr.map(line17).join('')
 }else body=a.map(line17).join('');
 return top+'<div class="group04 mode17'+layout17+'">'+header+body+'</div>'
}
function board(){return `<section class="lt04 slim17"><div class="switch17">${['간단 목록','테마 비교','상태 변화'].map((k,i)=>'<button aria-pressed="'+(layout17===i)+'" onclick="L04.layout('+i+')">'+k+'</button>').join('')}<small>${live.study.date} 마감</small></div>
<div class="bar17"><select aria-label="추적 상태" onchange="L04.scope(this.value)">${[3,1,0,2].map(i=>{let k=Object.keys(tests)[i];return '<option value="'+i+'" '+(filter===k?'selected':'')+'>'+k+' '+rows.filter(tests[k]).length+'</option>'}).join('')}</select>
<input type="search" aria-label="종목 검색" placeholder="종목·테마 검색" value="${esc(q)}" oninput="L04.find(this.value)">
<button id="filter17" aria-expanded="${advanced17}" onclick="L04.toggle17()">${summary17()}</button></div>
<div id="drawer17" ${advanced17?'':'hidden'}><div id="token16">${panel16()}</div><div class="tools04"><select aria-label="추가 조건" onchange="L04.extra(this.value)">${Object.keys(options).map(k=>'<option '+(more===k?'selected':'')+'>'+k+'</option>').join('')}</select><button onclick="L04.reset16()">초기화</button><button onclick="L04.toggle17()">닫기</button></div></div>
<div id="ltlist04">${list()}</div>
<details class="guide04"><summary>판정 기준과 갱신 상태 보기</summary><p>가격 충족은 눌림·조정·고가놀이·재돌파 준비 중 3일선 ±2%, 20일선 이상, 거래량이 전일보다 적고 최초 봉의 60% 이하인 경우입니다. 기술 종료 뒤 다시 선정된 경우 이전 이탈일도 보존합니다.</p>
<p>강세는 선정 테마의 다른 종목 중 소속 지수보다 강한 수입니다. 첫 500억봉 연구 표본 안에서 유효 동료가 3개 이상일 때만 표시합니다. 상관은 최근 60거래일 중 공통 45일 이상에서 코스피·코스닥 영향을 제거한 상관계수의 평균입니다. 당일의 강세 비율과는 다릅니다.</p>
<p>2026년 12월 이후 일봉 패턴은 새 마감 자료로 다시 계산합니다. 동료 강세와 시장 보정 상관은 12월 30일 연구치만 사용하며 이후에는 미산출로 표시합니다.</p></details></section>`}
function refresh(){document.getElementById("filter17").textContent=summary17();document.getElementById("token16").innerHTML=panel16();document.querySelectorAll('.lt04 .tiles04 button').forEach((b,i)=>b.setAttribute('aria-pressed',Object.keys(tests)[i]===filter));document.getElementById('ltlist04').innerHTML=list()}
function redraw(){lab?paint():render()}
const dates18=[...new Set([...rows.flatMap(x=>x.path.map(v=>v[0])),live.study.date])].sort();
let day18=dates18.length-1,archive18=false,inspect18='';
const fmt18=t=>t.slice(5).replace('-','/');
function evaluate18(x,i){
 if(i<0)return null;
 const date=dates18[i],path=x.path.filter(v=>v[0]<=date),bars=bars16[x.code].filter(v=>v[0]<=date);
 if(path.at(-1)?.[0]!==date||bars.at(-1)?.[0]!==date)return null;
 const last=path.at(-1)[1],p=bars.at(-1),c=p[4],avg=j=>bars.length>=j?bars.slice(-j).reduce((a,t)=>a+t[4],0)/j:NaN;
 let runs=[];
 for(let [d,s] of path){if(s===runs.at(-1)?.s)runs.at(-1).days++;else runs.push({d,s,days:1})}
 const prev=runs.at(-2)?.s,gap=(c/avg(3)-1)*100,vol=bars.at(-2)?.[5]?p[5]/bars.at(-2)[5]:NaN;
 let ok=last==='재돌파 준비'&&['이평 눌림','기간 조정','고가놀이'].includes(prev)||['이평 눌림','고가놀이'].includes(last)&&['상승 진행','첫 돌파','재돌파'].includes(prev);
 const why=last==='추적 종료'?'추적 종료':last==='500억봉 원장 밖'?'패턴 기록 없음':path.length<3?'기록 3일 미만':!ok?'관찰할 흐름 대기':bars.length<20?'20일선 미산출':c<avg(20)?'20일선 아래':Math.abs(gap)>2.000001?'3일선 범위 밖':!(vol>0&&vol<1)?'거래량 감소 미충족':'';
 return {x,date,path,bars,runs,last,c,gap,vol,ok,why,days:runs.at(-1).days}
}
function focus18(i){return rows.map(x=>evaluate18(x,i)).filter(r=>r&&!r.why).sort((a,b)=>a.days-b.days||Math.abs(a.gap)-Math.abs(b.gap)||a.x.code.localeCompare(b.x.code)).slice(0,5)}
function card18(r,prior,extra=false){
 const {x,c,last,runs,days,gap,vol,bars}=r,old=prior.find(z=>z.x.code===x.code),status=extra?(r.why||'조건 충족'):!old?'새로 포착':old.last!==last?'단계 변경':'유지';
 let seq=runs.slice(-3).map(v=>esc(v.s)).join(' → ');
 let reason=r.why?'':last==='재돌파 준비'?'조정 후 다시 고점에 접근했어.':last==='고가놀이'?'상승 후 고점 부근에서 횡보 중이야.':'상승 후 이동평균선 근처로 눌렸어.';
 const ma=Number.isFinite(gap)?'3일선 '+(gap>0?'+':'')+gap.toFixed(2)+'%':'3일선 미산출';
 const volume=Number.isFinite(vol)?'거래량 전일 대비 '+(vol>1?'+':'')+Math.round(100*(vol-1))+'%':'거래량 비교 불가';
 return `<details class="stock18" ${extra?'open':''}><summary><div><div class="title18"><b>${esc(x.name)}</b><small>${esc(x.theme)}</small></div><div class="seq18">${seq} <strong>· ${days}일째</strong></div></div><div class="wave18">${draw23(bars,pattern23(r),false,20)}</div><div class="right18"><b>${n(c)}원</b><small>${esc(status)}</small></div><span>⌄</span></summary>
 <div class="story18"><button onclick="select26('${x.code}')">종목 연구 ›</button>${full23(r)}<b>${reason}</b> ${ma} · ${volume}
 <div class="trail18">${runs.map(y=>'<div><small>'+fmt18(y.d)+'</small>'+esc(y.s)+(y.days>1?' · '+y.days+'일':'')+'</div>').join('')}</div>
 <small>최초 선정 ${fmt18(x.first)} · 선택일 종가 기준 · 상세 차트는 최근 최대 30거래일</small></div></details>`
}
let find19='',scope19=0,order19='group';
const labels19=['전체','집중','관찰 중','종료','판정 보류'];
const fmt19=v=>Number.isFinite(v)?(v>0?'+':'')+v.toFixed(2)+'%':'—';
function data19(){
 const f=focus18(day18).map(r=>r.x.code);
 return rows.map(x=>evaluate18(x,day18)).filter(Boolean).map(r=>{
 const b=r.bars,t=b.at(-1),p=b.at(-2),g=f.includes(r.x.code)?1:r.last==='추적 종료'?3:r.last==='500억봉 원장 밖'?4:2;
 return {...r,g,delta:p?.[4]?(r.c/p[4]-1)*100:NaN,value:t[6],reason:g===1?'조건 충족':r.why||'표시 순위 밖',rank:f.indexOf(r.x.code)}
 })
}
function detail19(r,withChart=true){
 const b=r.bars,ma=b.length>=20?b.slice(-20).reduce((a,v)=>a+v[4],0)/20:NaN,amt=r.value;
 let checks=[[r.path.length>=3,'기록 '+r.path.length+'일'],[r.ok,'패턴 순서'],[Math.abs(r.gap)<=2.000001,'3일선 '+fmt19(r.gap)],[r.c>=ma,'20일선 '+(Number.isFinite(ma)?n(Math.round(ma))+'원':'미산출')],[r.vol>0&&r.vol<1,'거래량 '+fmt19((r.vol-1)*100)]];
 return `<div class="sub19"><button onclick="select26('${r.x.code}')">종목 연구 ›</button>${withChart?lazy23(r):""}<b>${esc(r.x.name)} · ${r.x.code} · ${esc(r.x.theme)}</b><p>거래대금 ${n(Math.round(amt/1e8))}억 원　·　${esc(r.reason)}</p>
 ${r.g===4?'500억봉 연구 원장에 연결되지 않아 패턴 판정을 보류했습니다.':`<div class="checks19">${checks.map(([ok,t])=>'<span class="'+(ok?'yes19':'no19')+'">'+(ok?'✓ ':'– ')+t+'</span>').join('')}</div>`}
 <div class="day19"><small>날짜</small><small>진행 상태</small><small>종가</small><small>3일선 거리</small><small>거래량 변화</small></div>
 ${r.path.slice().reverse().map(([t,s])=>{let u=evaluate18(r.x,dates18.indexOf(t));return '<div class="day19"><span>'+fmt18(t)+'</span><span>'+esc(s==='500억봉 원장 밖'?'판정 보류':s)+'</span><span>'+n(u.c)+'</span><span>'+fmt19(u.gap)+'</span><span>'+fmt19((u.vol-1)*100)+'</span></div>'}).join('')}
 </div>`
}
function table19(){
 let a=data19(),needle=find19.toLowerCase().trim();
 const list=a.filter(r=>(!scope19||scope19===r.g)&&(!needle||[r.x.name,r.x.code,r.x.theme,r.last,r.reason].join(' ').toLowerCase().includes(needle)));
 const cmp={group:(a,b)=>a.g-b.g||a.rank-b.rank||Number(b.ok)-Number(a.ok)||a.days-b.days||Math.abs(a.gap)-Math.abs(b.gap),money:(a,b)=>b.value-a.value,move:(a,b)=>b.delta-a.delta,ma:(a,b)=>Math.abs(a.gap)-Math.abs(b.gap),name:(a,b)=>a.x.name.localeCompare(b.x.name,'ko')};
 list.sort(cmp[order19]);
 return `<div class="scopes19">${labels19.map((t,i)=>'<button aria-pressed="'+(scope19===i)+'" onclick="L04.group19('+i+')">'+t+' '+a.filter(r=>!i||r.g===i).length+'</button>').join('')}</div>
 ${needle?'<small>검색 결과 '+list.length+'개</small>':''}
 <div class="deck18"><div class="line19 heading19"><span>종목</span><span>현재 단계</span><span>종가 · 등락률</span><span>3일선 거리</span><span>거래대금</span><span>판정 근거</span></div>
 ${list.map(r=>`<details class="record19" ontoggle="L04.load23(this)"><summary class="line19"><span><b>${esc(r.x.name)}</b><small>${esc(r.x.theme)}</small></span><span>${r.g===4?'판정 보류':esc(r.last)}<small>${r.g===4?'원장 밖':r.days+'일째'}</small></span><span>${n(r.c)}<small class="${r.delta>0?'up19':'down19'}">${fmt19(r.delta)}</small></span><span>${fmt19(r.gap)}</span><span>${n(Math.round(r.value/1e8))}억</span><span class="${r.g===1?'yes19':''}">${esc(r.reason)}</span><i>›</i><small class="mobile19">${esc(r.reason)} · 3일선 ${fmt19(r.gap)} · ${n(Math.round(r.value/1e8))}억</small></summary>${detail19(r)}</details>`).join('')||'<p style="padding:15px">해당 종목이 없습니다. <button onclick="L04.clear19()">전체 보기</button></p>'}</div>`
}
function review19(){
 return `<section class="review19"><div class="top18"><h2>전체 추적 내역</h2><small>${fmt18(dates18[day18])} 기준 · ${data19().length}종목</small></div>
 <div class="tools19"><input id="search19" type="search" aria-label="추적 내역 검색" value="${esc(find19)}" oninput="L04.find19(this.value)" placeholder="종목·테마·상태 검색"><select aria-label="정렬" onchange="L04.sort19(this.value)">${Object.entries({group:'관찰 순서',money:'거래대금순',move:'등락률순',ma:'3일선 가까운 순',name:'이름순'}).map(([k,t])=>'<option value="'+k+'" '+(k===order19?'selected':'')+'>'+t+'</option>').join('')}</select></div>
 <small>종목을 누르면 날짜별 변화와 선정·제외 근거가 열립니다.</small><div id="table19">${table19()}</div></section>`
}
function refresh19(){document.getElementById('table19').innerHTML=table19()}

const patterns20=[
 ['고가놀이','상승 뒤 윗단 횡보','#0a907c',r=>r.last==='고가놀이'],
 ['재돌파 임박','전고점까지 2% 이내','#cf721a',r=>r.last==='상승 진행'&&r.path.slice(0,-1).some(v=>v[1]==='첫 돌파'||v[1]==='재돌파')&&r.dist>0&&r.dist<=2&&r.hi<r.ref&&r.c>r.bars.at(-2)[4]],
 ['재돌파 준비','눌림 뒤 회복 관찰','#426ad7',r=>r.last==='재돌파 준비'],
 ['이평 눌림','이동평균선 부근 조정','#0b8a9a',r=>r.last==='이평 눌림'],
 ['기간 조정','횡보 구간 관찰','#8460b4',r=>r.last==='기간 조정'],
 ['재돌파 확인','전고점 위 종가 마감','#cd455d',r=>r.last==='재돌파'&&r.c>r.ref],
 ['첫 돌파','처음 포착된 돌파','#4578ce',r=>r.last==='첫 돌파'],
 ['돌파 실패','전고점 위에서 마감 실패','#a86b41',r=>r.hi>r.ref&&r.c<=r.ref],
 ['저점 상승','3거래일 연속 높아진 저점','#35886a',r=>r.bars.length>=3&&r.bars.at(-1)[3]>r.bars.at(-2)[3]&&r.bars.at(-2)[3]>r.bars.at(-3)[3]]
];
let show20=false,selection20=-1,code20='';
function get20(i){
 const a=data19().filter(r=>r.g<3);
 for(let r of a){r.hi=r.bars.at(-1)[2];r.ref=r.bars.length>=6?Math.max(...r.bars.slice(-6,-1).map(z=>z[2])):null;r.dist=r.ref?(r.ref/r.c-1)*100:NaN}
 return a.filter(patterns20[i][3]).sort((l,r)=>l.g-r.g||r.value-l.value)
}
const colors23={3:'var(--t3)',5:'var(--t5)',20:'var(--t20)'},support23='var(--sup)',resist23='var(--res)';
const ma23=(b,j,n)=>j<n-1?null:b.slice(j+1-n,j+1).reduce((s,v)=>s+v[4],0)/n;
function pattern23(r){
 const b=r.bars,t=b.at(-1),p=b.at(-2),ref=b.length>=6?Math.max(...b.slice(-6,-1).map(v=>v[2])):0;
 if(r.last==='고가놀이')return 0;
 if(['재돌파 준비','이평 눌림','기간 조정','첫 돌파'].includes(r.last))return ({'재돌파 준비':2,'이평 눌림':3,'기간 조정':4,'첫 돌파':6})[r.last];
 if(ref&&t[2]>ref&&t[4]<=ref)return 7;
 if(ref&&r.last==='상승 진행'&&r.path?.slice(0,-1).some(v=>['첫 돌파','재돌파'].includes(v[1]))&&t[2]<ref&&t[4]>p[4]&&ref/t[4]<=1.02)return 1;
 return ({'재돌파 준비':2,'이평 눌림':3,'기간 조정':4,'재돌파':5,'첫 돌파':6})[r.last]??(b.length>=3&&b.at(-3)[3]<p[3]&&p[3]<t[3]?8:-1)
}
function lines23(b,i){
 let j=b.length-1,t=b[j],out=[],base=-1,note='';
 const extreme=(a,z,k)=>{if(a>z||a<0)return -1;let q=a;for(let u=a+1;u<=z;u++)if(k===2?b[u][k]>=b[q][k]:b[u][k]<=b[q][k])q=u;return q};
 const add=(label,k,u,v,color,end=v,finish=j)=>{if(u>=0&&Number.isFinite(v))out.push({label,k,u,v,color,end,finish})};
 const high=(a,z,l)=>{let u=extreme(a,z,2);if(u>=0)add(l,2,u,b[u][2],resist23)};
 const low=(a,z,l)=>{let u=extreme(a,z,3);if(u>=0)add(l,3,u,b[u][3],support23)};
 if(i===0){
  for(let u=j-1;u>=Math.max(1,j-20);u--){let [,o,h,l,c,,m]=b[u];if(m>=5e10&&100*h>=115*Math.max(l,b[u-1][4])&&100*c>=109*o){base=u;break}}
  if(base>=0){
   let m=b[base],mid=(m[1]+m[4])/2,from=base+1;
   for(let u=from;u<=j;u++)if(b[u][4]<mid||b[u][3]<=m[1])from=u+1;
   low(from,j,'윗단 지지');note=fmt18(m[0])+' 기준봉 다음 날부터 종가가 몸통 중간 이상이고 저가가 기준봉 시가보다 높은 연속 구간의 최저가'
  }else note='최근 20일에 확인 가능한 선행 500억봉 없음'
 }else if(i===2){
  let u=extreme(j-5,j-1,2);if(u>=0){low(u+1,j,'눌림 저점');high(j-5,j-1,'회복 기준')};note='직전 5일 최고가 이후의 눌림 저점과 회복 기준'
 }else if(i===1){high(j-5,j-1,'돌파 문턱');note='직전 5거래일 고가까지 '+(out.length?((out[0].v/t[4]-1)*100).toFixed(2)+'%':'미산출')}
 else if(i===3){let n=[3,5,20].filter(n=>n<=b.length).sort((x,y)=>Math.abs(ma23(b,j,x)-t[4])-Math.abs(ma23(b,j,y)-t[4]))[0];if(n)add(n+'일선 눌림',n,Math.max(n-1,j-4),ma23(b,j,n),colors23[n]);note='종가와 가장 가까운 이동평균선의 최근 5일 구간 강조'}
 else if(i===4){let u=Math.max(0,j-4);low(u,j,'횡보 하단');high(u,j,'횡보 상단');note='조회일 포함 최근 최대 5일의 저가와 고가'}
 else if(i===5){let u=extreme(j-5,j-1,2);if(u>=0&&t[4]>b[u][2])add('지지 전환 후보',3,u,b[u][2],support23);note='종가가 넘은 직전 5일 고가 · 재지지 여부는 미확인'}
 else if(i===6){let u=j;while(u>0&&u>j-5&&b[u-1][2]<t[4])u--;
 if(u<j){high(u,j-1,'돌파한 '+(j-u)+'일 고가');note='종가가 넘어선 직전 연속 구간의 최고가 · 최대 5일'}
 else {high(j-1,j-1,'전일 고가');note='기록상 첫 돌파 · 현재 종가는 전일 고가 이하'}}
 else if(i===7){high(j-5,j-1,'돌파 실패선');if(!out.length||t[2]<=out[0].v||t[4]>out[0].v)out=[];note='장중 넘었다가 종가가 다시 내려온 직전 5일 고가'}
 else if(i===8){if(j>=2)add('상승 저점',3,j-2,b[j-2][3],support23,t[3]);note='최근 3봉의 첫 저가와 마지막 저가를 이은 잠정 추세선'}
 return {out,base,note}
}
const val23=v=>n(Math.round(v));
function mark22(r,i){
 const {out}=lines23(r.bars,i);
 return '<div class="mark22">'+(out.length?out.map(z=>'<span>'+z.label+' '+val23(z.end)+'원</span>').join('')+(i===1?'<span>+'+r.dist.toFixed(2)+'%</span>':''):'기준 미확인')+'</div>'
}
function draw23(b,i,wide=false,period=20){
 const j=b.length-1,{out,base,note}=lines23(b,i),a=Math.max(0,b.length-period),bars=b.slice(a),w=wide?620:224,h=wide?318:128,L=wide?8:3,R=wide?88:4,W=w-L-R-(wide?24:14),top=wide?23:10,bottom=wide?215:89,voltop=bottom+(wide?16:7),volend=h-(wide?28:3),dx=W/bars.length,X=u=>L+(u-a+.5)*dx;
 const periods=wide?[3,5,20]:[...new Set([3,20,...out.filter(z=>z.k!==2&&z.k!==3).map(z=>z.k)])],values=bars.flatMap(v=>[v[2],v[3]]);
 for(let p of periods)for(let u=a;u<=j;u++){let m=ma23(b,u,p);if(m)values.push(m)}
 out.forEach(z=>values.push(z.v,z.end));
 const hi=Math.max(...values),lo=Math.min(...values),Y=v=>top+(bottom-top)*(hi-v)/(hi-lo||1),max=Math.max(1,...bars.map(v=>v[5]));
 const path=(pts,color,sw=1.6,dash='')=>'<path d="M'+pts.join(' L')+'" stroke="'+color+'" stroke-width="'+sw+'" fill="none" stroke-linejoin="round" stroke-linecap="round" stroke-dasharray="'+dash+'"/>';
 const txt=(x,y,t,align='start')=>'<text x="'+x+'" y="'+y+'" fill="currentColor" opacity=".8" font-size="15" text-anchor="'+align+'">'+t+'</text>';
 let s='<svg class="svg23" viewBox="0 0 '+w+' '+h+'" role="img" aria-label="일봉, 이동평균선과 거래량 '+out.map(z=>z.label).join(' ')+'">';
 if(wide){for(let f of [0,.5,1]){let v=lo+(hi-lo)*f;s+=path([[L,Y(v)],[w-R,Y(v)]],'var(--line)',1)+txt(w-2,Y(v)+5,val23(v),'end')}
 s+=txt(L,h-6,fmt18(b[a][0]))+txt(w-R,h-6,fmt18(b[j][0]),'end')+txt(w-3,voltop+10,'거래량','end')}
 s+=path([[L,voltop-3],[w-R,voltop-3]],'var(--line)',1);
 if(base>=a)s+='<rect x="'+(X(base)-dx/2)+'" y="2" width="'+dx+'" height="'+volend+'" fill="#dc9c22" opacity=".14"/>';
 bars.forEach(([,o,h,l,c,v],k)=>{
 const x=X(a+k),color=c>o?'#e34756':c<o?'#407ce1':'#8894aa',bw=Math.max(1,dx*.61),vh=v?Math.max(1,(volend-voltop)*v/max):0;
 s+='<g fill="'+color+'"><path d="M'+x+' '+Y(h)+'V'+Y(l)+'" stroke="'+color+'" stroke-width="1.3"/><rect x="'+(x-bw/2)+'" y="'+Math.min(Y(o),Y(c))+'" width="'+bw+'" height="'+Math.max(1.4,Math.abs(Y(c)-Y(o)))+'"/><rect class="vol23" x="'+(x-bw/2)+'" y="'+(volend-vh)+'" width="'+bw+'" height="'+vh+'" opacity=".76"/></g>'
 });
 for(let p of periods){
 let pts=[];for(let u=a;u<=j;u++){let v=ma23(b,u,p);if(v)pts.push([X(u),Y(v)])}
 if(pts.length>1)s+=path(pts,colors23[p],wide?2.25:1.8);
 else if(pts.length)s+='<circle cx="'+pts[0][0]+'" cy="'+pts[0][1]+'" r="2" fill="'+colors23[p]+'"/>'
 }
 for(let z of out){
 let pts=i===3?Array.from({length:j-z.u+1},(_,k)=>[X(z.u+k),Y(ma23(b,z.u+k,z.k))]):[[Math.max(L,X(z.u)),Y(z.v)],[X(j),Y(z.end)]];
 if(i!==3&&i!==8)pts.push([w-R,Y(z.end)]);
 if(pts.length>1){s+=path(pts,'var(--card)',wide?5:3.4,i===3?'':'5 4')+path(pts,z.color,wide?3:2.1,'5 4')}
 if(z.u>=a)s+='<circle cx="'+pts[0][0]+'" cy="'+pts[0][1]+'" r="'+(wide?4:2.7)+'" fill="'+z.color+'"/>'
 }
 if(out.length&&(i===7||i===5)){const x=X(j),y=Y(b[j][2])-3;s+='<polygon points="'+[x+','+y,(x-5)+','+(y-7),(x+5)+','+(y-7)].join(' ')+'" fill="'+(i===7?'#db7834':support23)+'"/>'}
 if(wide)bars.forEach((v,k)=>{s+='<rect class="hit23" x="'+(L+k*dx)+'" width="'+dx+'" y="0" height="'+volend+'" fill="transparent" onpointerenter="L04.hover23(this)" onclick="L04.hover23(this)" data-read="'+fmt18(v[0])+'　시 '+n(v[1])+'　고 '+n(v[2])+'　저 '+n(v[3])+'　종 '+n(v[4])+'　거래량 '+n(v[5])+'주"/>'});
 s+='</svg>';
 if(!wide)return s;
 return '<div class="legend23">'+periods.map(p=>'<span style="border-color:'+colors23[p]+'">'+p+'일 '+(ma23(b,j,p)?val23(ma23(b,j,p)):'자료 부족')+'</span>').join('')+'</div>'+s+'<div class="read23">'+fmt18(b[j][0])+'　종가 '+n(b[j][4])+'원　거래량 '+n(b[j][5])+'주 · 봉을 눌러 확인</div><div class="refs23">'+out.map(z=>'<b>'+z.label+' '+val23(z.end)+'원</b> '+fmt18(b[i===3||i===8?j:z.u][0])).join('　')+'</div><small>'+note+'</small>'
}

function full23(r,i=pattern23(r)){return '<div class="frame23">'+draw23(r.bars,i,true,30)+'</div>'}
function lazy23(r){return '<div class="pending23" data-key="'+r.x.code+'" data-day="'+r.bars.at(-1)[0]+'" data-kind="'+pattern23(r)+'"></div>'}
const hist23=live.hist23;
const events22=live.events22;
const rules22={
'고가놀이':'최근 세 종가가 기준봉 이후 전날까지 최고가의 92% 이상이고 최고 종가와 최저 종가의 차이가 최저 종가의 6% 이내. 당일 고가는 저항선 미만.',
'재돌파 준비':'기준봉 다음 날부터 어제 사이 종가 중 하나가 기준봉~전일 고점보다 3% 이상 낮고 오늘 종가 상승. 당일 고가는 저항선 미만, 남은 거리 8% 이하.',
'재돌파 임박':'전일보다 종가가 높고 장중 고가가 저항선 미만이며 종가에서 저항선까지 2% 이내.',
'돌파 실패':'장중 저항선을 넘었지만 종가는 그 선 이하. 아래 확인율은 이후 다시 넘은 비율.'};
function study22(){
 return `<details class="research22"><summary>2026년 패턴 검증　·　성공과 실패 비교</summary>
 <p>393종목 · 500억봉 1,935개 · 포착 당시 직전 5일 고가를 고정해 그 다음 5거래일을 확인했습니다. 카드의 저장된 상태와 연간 연구용 조건은 다릅니다.</p>
 <select aria-label="연구 패턴" id="kind22" onchange="L04.read22()">${Object.keys(rules22).map(k=>'<option '+(k==='재돌파 임박'?'selected':'')+'>'+k+'</option>').join('')}</select>
 <select aria-label="결과" id="out22" onchange="L04.read22()"><option>전체</option><option>5일째 위</option><option>넘고 밀림</option><option>미돌파</option></select>
 <input id="query22" type="search" placeholder="종목명·코드" aria-label="사례 검색" oninput="L04.read22()">
 <div id="matches22">${cases22('재돌파 임박','전체','')}</div></details>`
}
function cases22(k,mode,q){
 let a=events22.filter(x=>x[0]===k),win=a.filter(x=>x[6]).length,hold=a.filter(x=>+x[7]).length;
 const desc=x=>+x[7]?'5일째 위':x[6]?'넘고 밀림':'미돌파';
 let b=a.filter(x=>(mode==='전체'||desc(x)===mode)&&(x[1]+x[2]).toLowerCase().includes(q.trim().toLowerCase()));
 return `<p>${rules22[k]}</p><b>전체 ${a.length}건　·　5일 내 종가 돌파 ${win}건 (${(100*win/a.length).toFixed(1)}%)　·　5일째 위 ${hold}건</b>
 <p>검색 결과 ${b.length}건 · 종목을 누르면 포착일 차트와 최초 돌파일을 볼 수 있습니다.</p><div class="scroll22">${b.map(x=>'<details ontoggle="L04.case23(this,'+events22.indexOf(x)+')"><summary>'+x[3].slice(5)+'　'+esc(x[1])+'　<b>'+desc(x)+'</b></summary>종가 '+n(+x[4])+'원 · 저항 '+n(+x[5])+'원 · 최초 종가 돌파 '+(x[6]||'없음')+'</details>').join('')}</div>`
}
function panel20(){
 const a=patterns20.map((_,i)=>get20(i));
 let html='<div class="cap20"><h2>패턴별 보기</h2><button onclick="L04.expand20()">'+(show20?'기본 6개':'3개 더 보기')+'</button></div><small><b style="color:var(--t3)">━ 3일</b>　<b style="color:var(--t20)">━ 20일</b>　▥ 거래량　┄ 패턴별 기준선 · 카드를 눌러 확대</small><div class="grid20">';
 [0,2,1,7,5,3,4,6,8].slice(0,show20?9:6).forEach(i=>{let [k,t,color]=patterns20[i];
 let v=a[i],r=v[0];
 html+=`<button class="tile20" style="--tone20:${color}" aria-expanded="${selection20===i}" onclick="L04.select20(${i})"><span><b>${k}</b><strong>${v.length}</strong></span><small>${t}</small>${r?draw23(r.bars,i,false,15)+'<span><b>'+esc(r.x.name)+'</b><small>'+n(r.c)+'원</small></span>'+mark22(r,i):'<div class="none20">해당 종목 없음</div>'}</button>`
 });
 html+='</div>';
 if(selection20>=0){
 const i=selection20,[k,t,color]=patterns20[i],v=a[i],r=v.find(z=>z.x.code===code20)||v[0];
 const rule=['기존 고가놀이 단계로 분류된 종목','앞서 첫 돌파 또는 재돌파가 기록된 상승 진행 종목 중 전일보다 종가가 올랐고, 오늘 고가가 직전 5일 최고가 미만이며 종가에서 해당 가격까지 2% 이내인 경우. 임박은 가격 거리 기준입니다.','기존 재돌파 준비 단계로 분류된 종목','기존 이평 눌림 단계로 분류된 종목','기존 기간 조정 단계로 분류된 종목','기존 재돌파 상태 중 종가가 직전 5거래일 최고가를 넘은 경우','기존 첫 돌파 단계로 분류된 종목','오늘 고가가 직전 5거래일 최고가를 넘었지만 종가가 그 가격 이하인 경우','최근 세 일봉의 저가가 차례로 상승한 경우'][i];
 html+=`<div class="open20" id="detail20"><div class="cap20"><b>${k} · ${v.length}종목</b><button onclick="L04.select20(-1)">닫기 ×</button></div><small>${rule}</small>
 <div class="names20">${v.map(z=>'<button aria-pressed="'+(z===r)+'" onclick="L04.stock20(\''+z.x.code+'\')">'+esc(z.x.name)+'</button>').join('')}</div>
 ${r?`<b>${esc(r.x.name)}　${n(r.c)}원</b>　<small>${r.runs.slice(-3).map(v=>esc(v.s)).join(' → ')}</small>${full23(r,i)}<details><summary>날짜별 기록과 조건 확인</summary>${detail19(r,false)}</details>`:''}</div>`
 }
 return html+'<p class="hint20">집중·관찰 중인 종목만 분류하며 한 종목이 여러 패턴에 들어갈 수 있어요. 집중 종목을 먼저, 그다음 거래대금순으로 표시해요. 임박·확인은 가격 조건이며 예측 신호가 아닙니다.</p>'
}
function refresh20(){document.getElementById('panel20').innerHTML=panel20()}

function flow18(){
 const f=focus18(day18),p=focus18(day18-1),date=dates18[day18],left=p.filter(r=>!f.some(v=>v.x.code===r.x.code)),one=rows.find(x=>x.code===inspect18),rec=one&&evaluate18(one,day18);
 return `<section class="flow18"><div class="top18"><h2>500/150억봉 추적</h2><div><button aria-label="이전 거래일" onclick="L04.move18(-1)" ${day18===0?'disabled':''}>‹</button><select aria-label="기준 거래일" onchange="L04.day18(+this.value)">${dates18.map((d,i)=>'<option value="'+i+'" '+(i===day18?'selected':'')+'>'+d.replaceAll('-','.')+'</option>').join('')}</select><button aria-label="다음 거래일" onclick="L04.move18(1)" ${day18===dates18.length-1?'disabled':''}>›</button></div></div>
 <section id="panel20">${panel20()}</section><div class="note18">집중 관찰 <b>${f.length}</b>　·　새로 포착 ${f.filter(r=>!p.some(t=>t.x.code===r.x.code)).length}　·　목록 이탈 ${left.length}</div>
 <div class="deck18">${f.map(r=>card18(r,p)).join('')||'<p style="padding:20px">이날 조건에 맞는 종목은 없어. 다음 거래일로 넘겨봐.</p>'}</div>
 ${left.length?'<details class="foot18"><summary>목록에서 빠진 종목 '+left.length+'개</summary>'+left.map(z=>'<p>'+esc(z.x.name)+' · '+esc(evaluate18(z.x,day18)?.why||'표시 순위 밖')+'</p>').join('')+'</details>':''}
 <details class="foot18"><summary>어떤 종목이 남을까?</summary><p>선정 후 기록이 3일 이상이고, 상승·돌파에서 눌림 또는 고가놀이로 이어지거나 조정·고가놀이에서 재돌파 준비로 바뀐 종목을 봅니다. 같은 상태가 이어지면 기간을 합칩니다.</p><p>종가가 3일선 ±2% 이내이면서 20일선 이상이고 거래량이 전일보다 줄어야 합니다. 현재 단계가 최근에 시작된 순서로 최대 5개를 표시하고 동률이면 3일선에 가까운 순입니다. 조건이 깨지면 목록에서 빠지고 다시 맞으면 돌아옵니다.</p><p>통합시장 선정 이력과 마감 일봉을 반영합니다. 2026년 패턴 검증은 고정 연구 표본입니다. 재료 지속 여부는 미확인이며 매매 신호가 아닙니다.</p></details>${study22()}${review19()}<div class="lookup18"><button onclick="L04.archive18(true)">전체 이력 · 상세 필터 ›</button></div></section>`
}
const news24=live.news24;
function pool24(i){
 if(i<0)return [];
 const day=dates18[i],recent=dates18[Math.max(0,i-4)],fresh=dates18[Math.max(0,i-2)];
 return rows.map(x=>evaluate18(x,i)).filter(Boolean).flatMap(r=>{
 const {x,bars,path,c,last}=r,k=Math.min(5,path.length-1),up=path.slice(-5).filter(v=>['상승 진행','고가놀이','첫 돌파','재돌파'].includes(v[1])).length;
 if(k<3||bars.length<6||up<3||['약화','추적 종료','500억봉 원장 밖'].includes(last)||c<=ma23(bars,bars.length-1,5)||c<=bars.at(-1-k)[4])return [];
 const entries=(news24[x.code]||[]).filter(z=>z[0]>=path[0][0]&&z[0]<=day),active=entries.filter(z=>z[0]>=recent&&z[3]),direct=active.find(z=>z[3]===2),latest=active.at(-1),ok=!!direct&&new Set(active.map(z=>z[0])).size>=2&&latest[0]>=fresh;
 const why=!direct?'최근 기업 재료 확인 필요':active.length<2?'다른 날짜의 후속 근거 필요':'최근 3일 후속 근거 필요';
 return [{...r,entries,active,latest,direct,ok,why,k,up,gain:100*(c/bars.at(-1-k)[4]-1)}]
 }).sort((a,b)=>b.days-a.days||b.gain-a.gain)
}
function leaders24(){
 const date=dates18[day18],history=dates18.slice(0,day18+1).map((_,i)=>pool24(i));
 const all=history.at(-1),yes=all.filter(r=>r.ok),wait=all.filter(r=>!r.ok);
 const sets=history.map(a=>new Set(a.filter(r=>r.ok).map(r=>r.x.code)));
 const gone=(history.at(-2)||[]).filter(r=>r.ok&&!sets.at(-1).has(r.x.code));
 const prior=sets.slice(0,-1).findLastIndex(a=>a.size);
 function missing(c,i){
  const q=history[i]?.find(r=>r.x.code===c);
  if(!q)return evaluate18(rows.find(x=>x.code===c),i)?'상승 지속 조건 미충족':'당일 추적 기록 없음';
  if(!q.direct)return '최근 5일 기업 재료 미확인';
  return new Set(q.active.map(x=>x[0])).size<2?'다른 날짜의 관련 근거 필요':'최근 3일 관련 근거 없음'
 }
 function state(c){
  let entered=-1,events=[],streak=0,first=-1;
  sets.forEach((a,i)=>{
   if(a.has(c)){
    if(!streak){events.push([i,first<0?'첫 선정':'재진입']);entered=i;if(first<0)first=i}
    streak++
   }else if(streak){events.push([i,'이탈 · '+missing(c,i)]);streak=0}
  });
  return {events,streak,entered,label:streak>1?'유지 '+streak+'일째':entered===first?'첫 선정':'재진입'}
 }
 const link=z=>/^https?:\/\//i.test(z?.[2]||'')?'<a href="'+esc(z[2])+'" target="_blank" rel="noopener noreferrer">출처 ↗</a>':'';
 function news(z,label){
  return z?'<div class="news47"><small>'+label+' '+fmt18(z[0])+'</small><span>'+esc(z[4]||z[1])+'</span>'+link(z)+'</div>':''
 }
 function card(r,waiting=false){
  const {x,bars,c,gap,last,entries,active}=r,code=x.code,st=state(code),prev=bars.at(-2)[4],change=100*(c/prev-1);
  const direct=active.filter(v=>v[3]===2).at(-1),other=active.filter(v=>v[3]===1).at(-1);
  const risk=entries.filter(z=>z[0]>=dates18[Math.max(0,day18-4)]&&/투자경고 지정[,，. ]/.test(z[1])&&!/지정예고/.test(z[1])).at(-1);
  const recent=st.events.filter(([i])=>i<st.entered).at(-1);
  const lead=st.label==='재진입'&&recent&&direct?(direct[0]>dates18[recent[0]]?'이탈 후 기업 소식':'기존 기업 소식'):'기업 소식';
  const notes=[news(direct,lead),news(other,other&&direct&&other[0]>direct[0]?'후속 동향':'관련 동향')].join('');
  return `<article class="card47">
   <div class="line47"><h3>${esc(x.name)} <small>${esc(x.theme)}</small></h3><strong class="tag47">${waiting?'검토 대기':st.label}</strong></div>
   <div class="line47 quote47"><div><b>${n(c)}원</b> <strong style="color:var(--${change>0?'up':change<0?'down':'fg'})">${fmt19(change)}</strong></div><span>3일선 대비 ${fmt19(gap)}</span></div>
   <div class="hint47">${waiting?missing(code,day18):fmt18(dates18[st.entered])+' 선정 · '+esc(last)+' '+r.days+'일째'}${risk?' <strong>투자경고 기록 '+fmt18(risk[0])+'</strong>':''}</div>
   ${full23(r)}
   <div class="basis47">${notes||'최근 5거래일 관련 근거 미확인'}</div>
   <div class="links47"><button onclick="select26('${code}')">종목 연구 ›</button>${indexMap.has(code)?'<button onclick="focusBox('+indexMap.get(code)+')">박스 차트 ›</button>':''}</div>
   <details class="history47"><summary>선정 이력 · 재료 근거</summary>
   ${st.events.map(([i,t])=>'<button onclick="L04.day18('+i+')">'+fmt18(dates18[i])+' '+esc(t)+'</button>').join('')}
   <p>최근 강세 ${r.up}일 · ${r.k}거래일 ${fmt19(r.gain)} · 근거 ${new Set(active.map(x=>x[0])).size}일</p>
   <p>${r.runs.map(z=>fmt18(z.d)+' '+esc(z.s)).join(' → ')}</p>
   ${entries.slice().reverse().map(z=>'<div class="note47"><b>'+fmt18(z[0])+' · '+(z[3]===2?'기업 소식':z[3]===1?'관련 동향':'집계 제외')+'</b> '+link(z)+'<p>'+esc(z[1])+'</p></div>').join('')||'저장된 뉴스 없음'}
   </details>
  </article>`
 }
 return `<section class="watch47">
 <style>
 .watch47{max-width:1160px;margin:10px auto 30px;color:var(--fg);font-size:14px;line-height:1.55}
 .watch47 .line47,.watch47 .nav47,.watch47 .links47{display:flex;align-items:center;gap:9px;flex-wrap:wrap}
 .watch47 .line47{justify-content:space-between}
 .watch47 h2,.watch47 h3{margin:0;letter-spacing:-.5px;font-size:21px}
 .watch47 h2 b,.watch47 a,.watch47 button{color:var(--accent)}
 .watch47 small,.watch47 .sub47,.watch47 .hint47,.watch47 .quote47 span{color:var(--muted);font-size:13px;font-weight:400;letter-spacing:0}
 .watch47 .nav47{gap:4px}.watch47 .nav47 :is(button,select){background:var(--card);color:var(--fg);border:1px solid var(--line);padding:0 9px;height:38px;border-radius:9px;font-size:14px}
 .watch47 .nav47 button{font-size:20px;width:36px}.watch47 button:disabled{opacity:.35}
 .watch47 .sub47{margin:7px 0 14px}
 .watch47 .grid47{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));align-items:start;gap:15px;margin-bottom:14px}
 .watch47 .card47,.watch47 .fold47,.watch47 .empty47{min-width:0;padding:18px 20px;background:var(--card);border:1px solid var(--line);border-radius:17px;overflow-wrap:anywhere}
 .watch47 .card47:only-child{grid-column:1/-1;width:100%;max-width:790px;margin:auto}
 .watch47 .tag47,.watch47 .links47 button,.watch47 .history47 button,.watch47 .empty47 button{background:color-mix(in srgb,var(--accent) 9%,var(--card));border-radius:8px;color:var(--accent);padding:6px 10px;font-size:13px;font-weight:700}
 .watch47 .quote47{margin:6px 0 1px}.watch47 .quote47 b{font-size:24px;letter-spacing:-.6px;margin-right:4px}
 .watch47 .hint47 strong{color:var(--res,#ad5800);padding-left:6px}
 .watch47 .frame23{margin:12px 0 8px;border:0;padding:0;box-shadow:none}
 .watch47 .frame23 svg.svg23{margin:4px 0;max-height:335px}
 .watch47 .frame23 .legend23,.watch47 .frame23 .read23,.watch47 .frame23 .refs23,.watch47 .frame23 small{font-size:12px;line-height:1.5}
 .watch47 .frame23 .refs23:empty,.watch47 .frame23 small:empty{display:none}
 .watch47 .basis47{padding:8px 0;border-top:1px solid var(--line)}
 .watch47 .news47{display:grid;grid-template-columns:auto minmax(0,1fr) auto;align-items:baseline;gap:10px;padding:4px 0}
 .watch47 .news47 span{font-weight:600}.watch47 .news47 a{font-size:12px;white-space:nowrap}
 .watch47 .links47{margin:5px 0 14px}.watch47 .links47 button{flex:1;padding:9px}
 .watch47 summary{font-weight:650;cursor:pointer}.watch47 .history47{border-top:1px solid var(--line);padding-top:11px}
 .watch47 .history47 button{margin:8px 4px 0 0}.watch47 .note47{border-top:1px solid var(--line);padding:10px 0}
 .watch47 p{margin:6px 0 9px}.watch47 .fold47{margin:10px 0;padding:14px 18px}
 .watch47 .empty47{text-align:center;padding:35px 14px}.watch47 .empty47 button{margin-top:12px}
 .watch47 .waiting47{border-top:1px solid var(--line);margin-top:10px;padding-top:10px}
 .watch47 .waiting47 summary small{margin-left:10px}.watch47 .waiting47 .card47{margin-top:10px}
 .watch47 .exit47{padding:10px 13px;background:var(--soft);border-radius:10px;margin-bottom:10px}
 @media(max-width:860px){.watch47 .grid47{grid-template-columns:minmax(0,1fr)}.watch47 .card47{padding:14px}.watch47 .fold47{padding:12px}.watch47 .waiting47 .card47{border:0;padding:7px 0}.watch47 .news47{gap:7px;font-size:13px}.watch47 .news47 small{font-size:11px}.watch47 .card47 h3{font-size:19px}.watch47 .quote47 b{font-size:21px}.watch47 .quote47 span{font-size:12px}.watch47 h2{font-size:18px}.watch47 .nav47 :is(button,select){padding:0 6px;font-size:13px}.watch47 .nav47 button{width:30px;font-size:17px}}
 </style>
 <div class="line47"><h2>주도주 후보 <b>${yes.length}</b></h2><div class="nav47">
 <button aria-label="이전 후보 거래일" onclick="L04.move18(-1)" ${day18?'':'disabled'}>‹</button>
 <select aria-label="후보 기준 거래일" onchange="L04.day18(+this.value)">${dates18.map((d,i)=>'<option value="'+i+'" '+(day18===i?'selected':'')+'>'+d.replaceAll('-','.')+'</option>').join('')}</select>
 <button aria-label="다음 후보 거래일" onclick="L04.move18(1)" ${day18===dates18.length-1?'disabled':''}>›</button></div></div>
 <div class="sub47">추적 ${data19().length}종목　›　상승 지속 ${all.length}종목　›　재료 동반 ${yes.length}종목</div>
 ${gone.map(r=>'<div class="exit47"><b>후보 이탈　'+esc(r.x.name)+'</b> · '+missing(r.x.code,day18)+'</div>').join('')}
 ${yes.length?'<div class="grid47">'+yes.map(r=>card(r)).join('')+'</div>':'<div class="empty47"><h3>'+fmt18(date)+' 후보 없음</h3><p>'+(day18<3?'추적 기록이 4거래일 미만이에요.':'상승 지속과 재료 조건을 함께 충족한 종목이 없어요.')+'</p>'+(prior>=0?'<button onclick="L04.day18('+prior+')">'+fmt18(dates18[prior])+' 직전 후보 보기 ›</button>':'')+'</div>'}
 <details class="fold47"><summary>상승 지속 · 재료 검토 대기　${wait.length}</summary>${wait.map(r=>'<details class="waiting47"><summary>'+esc(r.x.name)+'<small>'+missing(r.x.code,day18)+'</small></summary>'+card(r,true)+'</details>').join('')||'<p>대기 종목 없음</p>'}</details>
 <details class="fold47"><summary>후보 선정 기준과 자료 범위</summary>
 <p>첫 선정과 재진입은 ${dates18[0]} 이후의 추적 기록 기준입니다. 후보 유지 일수와 주가 패턴이 이어진 일수는 별도로 계산합니다. 3일선 이격은 참고 지표이며 가격 조건에는 5일선을 씁니다. 종목 연구와 박스 차트는 최신 마감 자료로 열립니다.</p>
 <p>추적 기록이 4일 이상이고 최근 최대 5일 중 3일 이상 상승 진행·고가놀이·첫 돌파·재돌파에 해당해야 합니다. 종가가 5일선과 5거래일 전 종가(기록이 짧으면 추적 첫날 종가)를 모두 넘어야 합니다. 약화·추적 종료·원장 밖은 제외합니다.</p>
 <p>최근 5거래일 중 서로 다른 2일 이상 해당 종목 관련 근거가 있고, 그중 한 번 이상 기업의 제품 출시·계약·기술 검증 등이 있어야 합니다. 마지막 관련 기록은 최근 3거래일 이내여야 합니다. 업종 기대는 보조 근거로만 사용합니다.</p>
 <p>2026년 12월 이후 신규 자료는 종목별 뉴스 요약에서 기업 이벤트와 후속 동향을 자동 분류합니다. 원문을 확인하세요.  뉴스 날짜는 일자 기준으로 장후 보도가 포함될 수 있습니다. 동일 사건의 지속이나 주가 상승 원인을 확정하지 않습니다.</p></details>
 <button onclick="openTab5('a')">← 500/150억봉 추적 보기</button></section>`
}

return {board,flow18,leaders24,
tracked26(){return rows.map(x=>({code:x.code,name:x.name,b:bars16[x.code]}))},
news26(c){return news24[c]||[]},
chart26(b,period=20){return '<div class="frame23">'+draw23(b,-1,true,period)+'</div>'},
 hover23(el){let f=el.closest('.frame23');f.querySelector('.read23').textContent=el.dataset.read;f.querySelector('.active23')?.classList.remove('active23');el.classList.add('active23')},
 load23(el){let p=el.querySelector('.pending23');if(el.open&&p){let q=p.dataset;p.outerHTML=full23({bars:bars16[q.key].filter(z=>z[0]<=q.day)},+q.kind)}},
 case23(el,j){if(!el.open||el.querySelector('.frame23'))return;let [k,,c,t]=events22[j];if(!hist23[c]?.some(v=>v[0]===t)){el.insertAdjacentHTML('beforeend','<p>공개 일봉 범위를 벗어난 사례입니다.</p>');return}el.insertAdjacentHTML('beforeend',full23({bars:(hist23[c]||[]).filter(z=>z[0]<=t).slice(-49)},patterns20.findIndex(z=>z[0]===k)))},
 mini23(b){return draw23(b,-1,false,20).replace('class="svg23"','class="spark svg23"')},
 read22(){document.getElementById('matches22').innerHTML=cases22(...['kind22','out22','query22'].map(k=>document.getElementById(k).value))},expand20(){show20=!show20;if(!show20&&[4,6,8].includes(selection20))selection20=-1;refresh20()},select20(i){selection20=i===selection20?-1:i;code20='';refresh20();document.getElementById(selection20<0?'panel20':'detail20')?.scrollIntoView?.({block:'nearest'})},stock20(c){code20=c;refresh20()},group19(i){scope19=i;refresh19()},find19(v){find19=v;refresh19()},sort19(v){order19=v;refresh19()},clear19(){scope19=0;find19='';document.getElementById('search19').value='';refresh19()},move18(v){this.day18(day18+v)},day18(i){day18=Math.min(dates18.length-1,Math.max(0,i));redraw()},inspect18(c){inspect18=c;redraw()},archive18(v){archive18=v;redraw()},change16,layout(i){layout17=i;redraw()},scope(i){filter=Object.keys(tests)[+i];refresh()},toggle17(){advanced17=!advanced17;document.getElementById('drawer17').hidden=!advanced17;document.getElementById('filter17').setAttribute('aria-expanded',advanced17)},reset16(){advanced17=false;cat16="핵심";all16=true;chosen16.clear();this.pick(3)},pick(i){filter=Object.keys(tests)[i];more=q='';redraw()},find(v){q=v;refresh()},extra(v){more=v==='추가 조건 전체'?'':v;refresh()},switch(v){show=v;redraw()},market(){if(!archive18)return flow18();return '<div class="lt04nav"><button onclick="L04.archive18(false)">‹ 500/150억봉 추적</button><button aria-pressed="'+show+'" onclick="L04.switch(true)">누적 추적 82</button><button aria-pressed="'+(!show)+'" onclick="L04.switch(false)">당일 포착 11</button></div>'+(show?board():home())}}
})();


let cleanup43=null;
function mount43(){
 const host=document.getElementById('box43');
 if(typeof ResizeObserver==='undefined')return;
 const root=host.attachShadow({mode:'open'});
 root.innerHTML=`<style>
*{box-sizing:border-box}:host{display:block;margin:0;font:15px Arial,'Noto Sans CJK KR',sans-serif;color:#15243e;--s:#007969;--r:#ac5000;--blue:#244cdb}header{background:white;border-bottom:1px solid #dde5f1}nav,main{max-width:1020px;margin:auto}nav,.row{display:flex;align-items:center;justify-content:space-between}nav{padding:12px 0}img{width:114px}nav b,button,select{font:inherit;font-weight:600;background:#edf3ff;border:none;border-radius:9px;color:var(--blue);padding:10px 14px}nav b{background:var(--blue);color:white}small,footer{color:#596c86;font-size:13px;font-weight:400}main{margin:24px auto;background:white;border:1px solid #dfe6f2;border-radius:20px;padding:25px 32px 0}strong{font-size:22px}section{display:grid;grid-template-columns:repeat(3,1fr);background:#f1f6ff;text-align:center;border-radius:14px;padding:20px 0;margin:20px 0 22px;font-weight:bold}section div+div{border-left:1px solid #d9e4f6}section b{display:block;font-size:32px;letter-spacing:-1px;margin:5px auto}section b:after{content:'원';font-size:15px;margin-left:3px}.s{color:var(--s)}.r{color:var(--r)}button,select,summary{cursor:pointer}button{padding:8px 12px;color:#566880;background:white;font-size:14px}button.on{background:#e9f0ff;color:var(--blue)}canvas{display:block;width:100%;height:337px;margin-top:8px}details{border-top:1px solid #e2e8f1;margin-top:10px;padding:17px 0}summary{color:var(--blue);font-weight:bold;list-style:none}summary:after{content:'＋';float:right}details[open] summary:after{content:'−'}summary small{margin-left:10px}table{width:100%;text-align:center;font-size:14px;border-collapse:collapse}td,th{padding:10px 0;border-bottom:1px solid #eef2f7}p{line-height:1.7;font-size:14px}footer{text-align:center;margin:16px}i{display:inline-block;width:14px;vertical-align:middle;border-top:2px solid;margin:0 4px 0 9px}
@media(max-width:1060px){nav{padding:10px 4%}main{margin:16px 2%}}@media(max-width:600px){:host{font-size:14px}main{padding:18px 12px 0}strong{font-size:18px}small{font-size:12px}section{padding:14px 0;margin:15px 0}section b{font-size:clamp(18px,5.6vw,26px)}section b:after{font-size:11px;margin-left:1px}canvas{height:300px}button{padding:9px}img{width:94px}table{font-size:12px}.code{display:none}select{max-width:57%}footer{font-size:12px}}
main{padding-top:17px}.find{position:relative;margin-bottom:18px}input{border:1px solid #b9ccef;background:#f7faff;padding:12px 15px;width:100%;font:inherit;font-size:16px;border-radius:10px;outline-color:var(--blue);color:inherit}
#results{position:absolute;top:100%;z-index:3;background:white;width:100%;border-radius:10px;box-shadow:0 6px 20px #16265826;max-height:280px;overflow:auto}#results button{display:flex;justify-content:space-between;width:100%;padding:13px;text-align:left;color:inherit}#results button:hover,#results button:focus{background:#edf4ff}
section{margin:14px 0;padding:13px 0}section b{font-size:clamp(18px,5.5vw,30px)}#anchor{background:none;padding:0;color:#244cdb;font-size:inherit;font-weight:bold}#anchor b{color:#15243e}#anchor:before{content:"";display:inline-block;border:2px solid #244cdb;border-radius:50%;width:9px;height:9px;margin-right:5px}#hint{color:#4a6280;font-size:13px;line-height:1.6}#hint button{color:#244cdb;padding:3px}canvas{cursor:crosshair}#meta{font-size:12px}#hint{margin:0 0 10px}summary small{font-size:12px}td{padding:10px 2px}button{touch-action:manipulation}#price{font-size:18px}#nm{overflow-wrap:anywhere}#top{gap:8px;flex-wrap:wrap}
@media(max-width:600px){section b{font-size:clamp(16px,5vw,23px)}#anchor:before{width:7px;height:7px;margin-right:3px}#hint{font-size:12px}#price{font-size:16px}.find{margin-bottom:12px}#meta{display:block;margin-top:4px}section{font-size:13px}section small{font-size:11px}}
main{max-width:1160px;padding:20px 25px 0}nav{max-width:1160px}.find{max-width:340px;margin:0;flex:1}.find input{font-size:16px}#nm{font-size:24px}#price{font-size:29px;font-weight:700}#chg{font-size:18px;margin:0 12px 0 6px}#quote{margin:10px 0 16px}.controls,.levels,.switch,.legend{display:flex;flex-wrap:wrap;align-items:center;gap:8px}.controls,.levels{padding:11px 0;border-top:1px solid #e2e8f1;justify-content:space-between}.switch{gap:3px}button{padding:8px 11px;background:#f6f8fc}button.on{color:white;background:#244cdb}#mas button{font-size:13px;padding:7px}#mas button i{margin-left:0}#mas button.off{opacity:.45;text-decoration:line-through}.legend{font-size:13px;margin-bottom:10px}.legend span:before{content:"";display:inline-block;width:10px;height:10px;border:1px solid #b697ec;background:#eee6ff;border-radius:3px;margin-right:4px}.legend span+span:before{background:#ffecd2;border-color:#efb574}#pair{font-size:17px;display:flex;gap:16px}#ref{color:#566880;font-size:13px}#ref button{font-size:12px;padding:5px}canvas{height:565px}#read{font-size:13px;line-height:1.8;margin:4px 0}#hint{margin:8px 0}#period{display:flex;gap:4px}#top{gap:16px}#hint:empty{display:none}
@media(max-width:680px){main{padding:12px 10px 0}#top{gap:8px}.find{order:-1;max-width:100%;flex-basis:100%}#nm{font-size:20px}#price{font-size:22px}#chg{font-size:15px}#quote{margin:5px 0 10px}#pair{font-size:14px;gap:10px}#mas button{font-size:12px;padding:6px 5px}#mas i{width:9px}canvas{height:420px}button{padding:7px 9px}#read{font-size:12px}.levels{gap:10px}#meta{display:inline}#money{white-space:nowrap}#ref{font-size:12px}}

main{margin:0 auto;max-width:100%;border-color:var(--border,#dfe6f2)}
:host-context(.big) main{font-size:17px}
:host-context([data-theme=dark]){color:#eaf1ff;--s:#5ed6ba;--r:#ffb977}
:host-context([data-theme=dark]) :is(main,input,#results,button){background:#182336;color:#eaf1ff;border-color:#41516b}
:host-context([data-theme=dark]) :is(small,#hint,#ref){color:#becde2}
:host-context([data-theme=dark]) :is(button.on,#results button:hover){background:#244cdb}
:host-context([data-theme=dark]) canvas{background:white;border-radius:6px}
:host-context([data-theme=dark]) summary{color:#a6c5ff}
#results{z-index:20}#query{min-height:44px}#period button,#steps button{min-height:36px}
@media(max-width:680px){main{padding:12px 9px 0}#top{gap:8px}.find{min-width:100%}#meta{font-size:11px}#pair{flex-wrap:wrap}#mas{gap:4px}#read{min-height:44px}}
</style><main><div class=row id=top><div><strong id=nm></strong>　<small id=meta></small></div><div class=find><input type=search aria-label="종목 검색" id=query placeholder="종목명 또는 종목코드 검색" autocomplete=off><div id=results></div></div></div>
<div id=quote><b id=price></b><b id=chg></b><small id=money></small></div>
<div class=controls><div class=switch id=mas></div><div id=period><button>20일</button><button>60일</button><button>120일</button></div></div>
<div class=legend><span>500억봉 <b id=five></b></span><span>150억봉 <b id=one></b></span><small id=range></small></div>
<div class=levels><div class=switch id=steps><button>1단</button><button>3단</button><button>5단</button></div><div id=pair><b class=s id=lo></b><b class=r id=hi></b></div><div id=ref><button id=anchor title="자동 고점으로 복원">기준고점 <span id=base></span>원 · <span id=day></span></button></div></div>
<div id=read></div><canvas aria-label="기준고점과 종가 기준 박스 지지저항, 이동평균선, 거래대금 봉, 거래량"></canvas>
<p id=hint></p><details><summary>전체 가격표<small>종가 기준 위아래 5단</small></summary><table id=ladder></table><p id=desc></p></details></main>`;
 const data=Object.fromEntries(Object.entries(live.study.stocks).map(([c,r])=>[c,[r.name,r.source?.includes('정규장'),r.b]]));
 const initial=P[sel]?.code||D[0]?.code;
 const $=s=>root.getElementById(s),fmt=x=>x.toLocaleString('ko-KR'),canvas=root.querySelector('canvas'),ctx=canvas.getContext('2d'),q=$('query'),out=$('results'),codes=Object.keys(data);
let b=[],idx=0,auto=0,n=120,start=0,step=1,manual=false,code='';
function pick(a){
 const k=Math.max(0,a.length-100);
 if(a.length>=100)for(let i=a.length-6;i>=k+5;i--){
 let v=a[i][2];if(a.slice(i-5,i).every(x=>x[2]<=v)&&a.slice(i+1,i+6).every(x=>x[2]<v))return i}
 return a.reduce((i,x,j)=>j>=k&&x[2]>=a[i][2]?j:i,k)
}
function load(c){

 out.replaceChildren();q.value='';q.blur();
 const arr=data[c]?.[2];
 if(!arr?.length){out.textContent='해당 종목의 일봉이 없습니다.';return}
 code=c;b=arr;manual=false;auto=idx=pick(b);n=120;root.querySelector('details').open=false;
 if(indexMap.has(c))sel=indexMap.get(c);
 draw()
}
function search(){
 const v=q.value.toUpperCase().replace(/\s/g,'');out.replaceChildren();
 let list=v?codes.filter(c=>c.includes(v)||data[c][0].toUpperCase().replace(/\s/g,'').includes(v)).sort((a,b)=>rank(a)-rank(b)):[...new Set([code,...D.map(x=>x.code),'005930','000660','053800','005380'])].slice(0,10);
 function rank(c){let name=data[c][0].toUpperCase();return c===v||name===v?0:name.startsWith(v)||c.startsWith(v)?1:2}
 for(let c of list.slice(0,60)){if(!data[c])continue;let el=document.createElement('button'),small=document.createElement('small');el.textContent=data[c][0];small.textContent=c;el.append(small);el.onclick=()=>load(c);out.append(el)}
 if(!out.children.length)out.textContent='검색 결과가 없어요.'
}
q.oninput=q.onfocus=search;
root.addEventListener('click',e=>{if(!e.target.closest('.find'))out.replaceChildren()});
root.querySelector('.find').onkeydown=e=>{e.stopPropagation();if(e.isComposing)return;if(e.key==='Escape'){out.replaceChildren();q.blur()}if(e.key==='Enter'&&e.target===q)out.firstElementChild?.click();if(e.key==='ArrowDown'){e.preventDefault();(e.target===q?out.firstElementChild:e.target.nextElementSibling)?.focus()}if(e.key==='ArrowUp'){e.preventDefault();(e.target.previousElementSibling||q).focus()}};
let depth=5,visible=new Set([5,10,20,60,120]),colors={3:'#c462a5',5:'#b17c04',10:'#1874c0',20:'#138570',60:'#bd580d',120:'#454858'};
for(const m of [3,5,10,20,60,120]){
 let el=document.createElement('button');el.innerHTML='<i style="color:'+colors[m]+'"></i>'+m+'일';el.className=visible.has(m)?'':'off';el.onclick=()=>{if(visible.has(m))visible.delete(m);else visible.add(m);el.className=visible.has(m)?'':'off';draw()};$('mas').append(el)
}
function levels(A,C){
 let s=[],r=[],k=Math.max(1,Math.floor(16*C/A)),p=i=>roundToStockTick(A*i/16);
 while(k>1&&p(k)>C)--k;while(p(k+1)<C)++k;
 for(let i=k;i>=1&&s.length<5;--i){let v=p(i);if(v<C&&v!==s.at(-1))s.push(v)}
 for(let i=k;r.length<5;++i){let v=p(i);if(v>C&&v!==r.at(-1))r.push(v)}
 return [s,r]
}
function signal(i){if(!i)return 0;let [,o,h,l,c,v,m]=b[i],p=b[i-1][4];return o>0&&p>0&&v>0&&l>0&&m>=15e9&&h*100>=115*Math.max(l,p)&&c*100>=109*o?(m>=5e10?500:150):0}
const avg=(i,m,j=4)=>i+1<m?null:b.slice(i+1-m,i+1).reduce((v,x)=>v+x[j],0)/m;
function read(i){
 const [day,o,h,l,c,v,m]=b[i],sig=signal(i);
 $('read').innerHTML='<b>'+day.slice(5).replace('-','/')+'</b>　시 '+fmt(o)+'　고 '+fmt(h)+'　저 '+fmt(l)+'　종 '+fmt(c)+'　<small>거래량 '+fmt(v)+'주</small>'+(sig?'　<b style="color:'+(sig===500?'#7846bf':'#ad5500')+'">'+sig+'억봉</b>':'')
}
function draw(){
 if(!b.length)return;
 let last=b.at(-1),A=b[idx][2],C=last[4],prev=b.at(-2)?.[4],pct=prev?(C/prev-1)*100:null,[s,r]=levels(A,C),up='#da334a',dn='#316aca',col=C>prev?up:C<prev?dn:'#465065';
 $('nm').textContent=data[code][0];$('price').textContent=fmt(C)+'원';$('chg').textContent=pct===null?'—':(pct>0?'+':'')+pct.toFixed(2)+'%';$('chg').style.color=col;
 $('money').textContent=last[6]!=null?'거래대금 '+fmt(Math.round(last[6]/1e8))+'억':'거래대금 미확인';
 $('meta').textContent=code+' · '+(data[code][1]?'정규장':'통합시장')+' · '+last[0].replaceAll('-','.')+' 종가';
 $('lo').textContent='지지 '+(s.length?fmt(s[0])+'원':'없음');$('hi').textContent='저항 '+fmt(r[0])+'원';$('base').textContent=fmt(A);$('day').textContent=b[idx][0].slice(5).replace('-','/')+(manual?' 직접 선택':'');
 $('hint').innerHTML=manual?'<button id=reset>자동 고점 복원</button>':'캔들을 누르면 해당 고가로 기준고점을 변경할 수 있어요.';
 if(manual)$('reset').onclick=()=>{manual=false;idx=auto;draw()};
 $('desc').textContent='한 칸은 '+fmt(A)+'원 ÷ 16 = '+String(A/16)+'원입니다. 각 선을 호가 단위로 반올림하고 종가와 같은 선을 제외해 가까운 순서로 표시합니다.';
 $('ladder').innerHTML='<tr><th>단계</th><th class=s>지지</th><th class=r>저항</th></tr>'+r.map((v,i)=>'<tr><td>'+(i+1)+'차</td><td class=s>'+(s[i]?fmt(s[i]):'—')+'</td><td class=r>'+fmt(v)+'</td></tr>').join('');
 for(let el of $('period').children)el.className=parseInt(el.textContent)===n?'on':'';
 for(let el of $('steps').children)el.className=parseInt(el.textContent)===depth?'on':'';
 start=Math.max(0,Math.min(b.length-n,idx));const a=b.slice(start),w=canvas.clientWidth,H=canvas.clientHeight,d=devicePixelRatio;
 const flags=a.map((v,i)=>signal(start+i));$('five').textContent=flags.filter(x=>x===500).length;$('one').textContent=flags.filter(x=>x===150).length;
 $('range').textContent='일봉 '+a.length+'일'+(a.length>n?' · 기준고점 포함':'')+(a.some(x=>x[6]==null)?' · 일부 거래대금 미확인':'');read(b.length-1);
 canvas.width=w*d;canvas.height=H*d;ctx.scale(d,d);
 let marks=[{v:C,c:col,j:0,i:0}];
 for(let j of [-1,1])(j<0?s:r).slice(0,depth).forEach((v,i)=>marks.push({v,c:j<0?'#007969':'#ac5000',i:i+1,j}));
 const W=w-(w<510?77:90),S=step=(W-18)/a.length,X=i=>9+(i+.5)*S,B=H-Math.round(H*.25),max=Math.max(...marks.map(m=>m.v),...a.map(x=>x[2])),min=Math.min(...marks.map(m=>m.v),...a.map(x=>x[3])),Y=v=>24+(max-v)/(max-min||1)*(B-42),V=Math.max(1,...a.map(x=>x[5])),vy=v=>H-25-v/V*(H-B-60);
 function line(x,y,u,z,c,t=1){ctx.beginPath();ctx.strokeStyle=c;ctx.lineWidth=t;ctx.moveTo(x,y);ctx.lineTo(u,z);ctx.stroke()}
 function txt(t,x,y,c='#69788e',bold=false){ctx.fillStyle=c;ctx.font=(bold?'bold ':'')+(w<510?11:12)+'px Arial,sans-serif';ctx.fillText(t,x,y)}
 for(let i=0;i<6;i++)line(0,10+i*(B-10)/5,W,10+i*(B-10)/5,'#edf1f7');
 flags.forEach((f,i)=>{if(f){ctx.fillStyle=f===500?'#ede4fc':'#ffebcf';let w0=Math.max(1.6,S*.94);for(let [y,t] of [[5,B-5],[B+30,H-B-55]])ctx.fillRect(X(i)-w0/2,y,w0,t)}});
 for(let m of marks){m.y=Y(m.v);ctx.setLineDash(m.j?(m.i===1?[7,3]:[3,4]):[2,3]);line(0,m.y,W,m.y,m.c+(m.i>1?'99':'ff'),m.i===1?1.45:1);ctx.setLineDash([])}
 a.forEach(([date,o,u,z,c,v],i)=>{let x=X(i),color=c>=o?up:dn,t=Math.max(1,Math.min(S*.65,18));line(x,Y(u),x,Y(z),color);ctx.fillStyle=color;ctx.fillRect(x-t/2,Math.min(Y(o),Y(c)),t,Math.max(1,Math.abs(Y(o)-Y(c))));ctx.fillStyle=color+'d8';ctx.fillRect(x-t/2,vy(v),t,H-25-vy(v))});
 for(let i of new Set([0,Math.floor(a.length/2),a.length-1]))txt(a[i][0].slice(5).replace('-','/'),Math.max(0,Math.min(W-32,X(i)-15)),H-6);
 line(0,B,W,B,'#dee6f0');txt('거래량',0,B+19);txt('5일 평균 '+(avg(b.length-1,5,5)==null?'—':fmt(Math.round(avg(b.length-1,5,5)))),Math.max(55,W-125),B+19,'#7a52b2');
 function ma(m,j,c){let prev;ctx.save();ctx.beginPath();ctx.rect(0,j===4?0:B+30,W,j===4?B:H-B-55);ctx.clip();a.forEach((_,i)=>{let v=avg(start+i,m,j);if(v==null)return;let y=j===4?Y(v):vy(v);if(prev!==undefined)line(X(i-1),prev,X(i),y,c,1.35);prev=y});ctx.restore()}
 visible.forEach(m=>ma(m,4,colors[m]));ma(5,5,'#7a52b2');
 marks.sort((a,b)=>b.v-a.v);let py=-10;for(let m of marks){m.ty=py=Math.max(m.y,py+19)}
 py=B+9;for(let m of marks.slice().reverse()){m.ty=py=Math.min(m.ty,py-19);line(W,m.y,W+10,m.ty,m.c);ctx.fillStyle=m.j?(m.j<0?'#e6f8f4':'#fff3e4'):m.c;ctx.fillRect(W+10,m.ty-8.5,w-W-10,17);txt((m.i?m.i+'  ':'')+fmt(m.v),W+13,m.ty+4,m.j?m.c:'white',m.i<2)}
 let x=X(idx-start),y=Y(A);for(let [c,t] of [['white',5],['#244cdb',2.6]]){ctx.strokeStyle=c;ctx.lineWidth=t;ctx.beginPath();ctx.arc(x,y,8,0,Math.PI*2);ctx.stroke()}
}
function point(e){return Math.floor((e.clientX-canvas.getBoundingClientRect().left-9)/step)+start}
canvas.onpointermove=e=>{let i=point(e);if(i>=start&&i<b.length)read(i)};
canvas.onpointerleave=()=>{if(b.length)read(b.length-1)};
$('steps').onclick=e=>{if(e.target.tagName==='BUTTON'){depth=parseInt(e.target.textContent);draw()}};
canvas.onclick=e=>{if(!b.length)return;let i=Math.floor((e.clientX-canvas.getBoundingClientRect().left-9)/step)+start;if(i<start||i>=b.length)return;manual=true;idx=i;draw()};
$('anchor').onclick=()=>{manual=false;idx=auto;draw()};
$('period').onclick=e=>{if(e.target.tagName==='BUTTON'){n=parseInt(e.target.textContent);draw()}};
load(initial);
 const observer=new ResizeObserver(()=>{if(host.isConnected)draw()});
 observer.observe(canvas);
 cleanup43=()=>observer.disconnect();

}


let cleanup46=null;
function theme46(){
 const host=document.getElementById('theme46');
 if(typeof ResizeObserver==='undefined')return;
 const root=host.attachShadow({mode:'open'}),initial=tid;
 const fullDays=[...new Set(Object.values(live.study.stocks).flatMap(r=>r.source?[]:r.b.slice(-17).map(x=>x[0])))].sort().slice(-16);
const dates=fullDays.slice(-6), D=Object.create(null), history46={};
for(const [g,t,m] of T)for(const [c,name] of m){
 if(D[c])continue;
 const bars=new Map((live.study.stocks[c]?.b||[]).filter(x=>x.length>6).map(x=>[x[0],x.slice(1,7)]));
 history46[c]=fullDays.map(d=>bars.get(d));D[c]=[name,history46[c].slice(-6)]
}

 root.innerHTML="<style>\n*{box-sizing:border-box}:host{margin:0;color:#142339;font:15px/1.5 Arial,\"Noto Sans CJK KR\",sans-serif;--b:#244cdb;--mut:#61728b;--line:#e2e9f2;--up:#ca2d47;--dn:#235ebd}button,input{font:inherit;color:inherit}button{border:0;background:none;cursor:pointer;padding:0;font-weight:600}button:hover{filter:brightness(.96)}button:focus-visible{outline:3px solid #819aff;outline-offset:-3px}small{font-size:12px;color:var(--mut)}header{background:white;border-bottom:1px solid var(--line)}nav,main{width:min(1200px,95%);margin:auto}nav,.row,.flex{display:flex;align-items:center;gap:10px}.row,nav{justify-content:space-between}nav{height:70px}nav img{width:115px}nav b,.soft,.primary{padding:9px 14px;border-radius:9px;color:white;background:var(--b);font-size:14px}.soft{background:#edf3ff;color:var(--b)}.tools{margin:23px 0 16px;gap:16px}h1,h2,p{margin:0}h1{font-size:25px;letter-spacing:-1px}h2{font-size:21px}input{width:100%;min-width:0;background:white;border:1px solid #dbe4f3;padding:12px 14px 12px 43px;outline-color:var(--b);font-size:16px;border-radius:12px}label{display:flex;position:relative;flex:1;max-width:460px}label svg{position:absolute;left:14px;top:13px;color:var(--mut)}.panel{background:white;border:1px solid var(--line);border-radius:18px;padding:20px;min-width:0;box-shadow:0 3px 10px #40578406}.layout{display:grid;grid-template-columns:minmax(0,1fr) 365px;gap:15px}.date{font-weight:bold;font-size:16px}.date:before{content:\"\";display:inline-block;width:8px;height:8px;border-radius:50%;background:var(--b);margin-right:8px}.key{font-size:12px;color:var(--mut)}.grad{display:inline-block;vertical-align:middle;background:linear-gradient(90deg,#346ace,#eaf0f7,#da3650);width:72px;height:9px;border-radius:3px;margin:0 5px}\n#map{display:flex;gap:5px;height:490px;margin:16px 0}.group{display:flex;flex-direction:column;min-width:0;gap:5px}.tile{display:flex;align-items:center;justify-content:center;flex-direction:column;position:relative;min-width:0;min-height:0;border-radius:11px;overflow:hidden;transition:background .32s,transform .22s,opacity .25s;color:var(--ink);background:var(--bg);line-height:1.28;letter-spacing:-.3px}.tile:hover{transform:translateY(-2px)}.tile.selected{box-shadow:inset 0 0 0 2px white,0 0 0 2px #193975;z-index:1}.tile b{font-size:clamp(13px,1.2vw,17px);padding:0 3px;word-break:keep-all;overflow-wrap:anywhere}.tile strong{font-size:19px;margin-top:5px}.tile.major b{font-size:21px}.tile.major strong{font-size:28px}.tile svg{width:66%;height:36px;margin:9px 0 0}.dim{opacity:.27}.time{display:flex;align-items:center;gap:9px}.time button{min-height:41px;border-radius:9px;color:var(--mut);flex:1;font-size:14px}.time button.current{background:#e9f0ff;color:var(--b)}.time #play{background:var(--b);color:white;max-width:92px}.time button:hover,.stock:hover,.item:hover{background:#f0f5ff}.caption{margin-top:13px;color:var(--mut);font-size:12px}#info{display:flex;flex-direction:column;height:658px}.up{color:var(--up)}.dn{color:var(--dn)}#stats{font-size:13px;color:var(--mut);padding:7px 0 15px}#rate{font-size:22px}#rows{overflow:auto;flex:1;scrollbar-width:thin}.stock,.listhead{width:100%;display:grid;grid-template-columns:1fr 70px 71px;align-items:center;text-align:right;gap:4px;border-bottom:1px solid var(--line);padding:13px 3px;font-size:14px}.stock span:first-child,.listhead span:first-child{text-align:left;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.stock small{display:block;font-size:11px;font-weight:400;text-overflow:ellipsis;overflow:hidden}.stock span:last-child{font-size:13px;font-weight:400}.listhead{color:var(--mut);font-size:12px;padding:9px 4px;background:#f6f9fd}.more{padding:12px;background:#f5f8fe;font-size:13px}.more button,#filter button{color:var(--b);font-size:13px;margin:7px 9px 0 0}.more svg{display:block;width:100%;height:70px}.more p{margin:5px 0;overflow-wrap:anywhere}#filter:empty{display:none}#filter{padding-bottom:12px}#filter button{margin:0;padding:6px 12px;border-radius:8px;background:#e3ebff}.foot{color:var(--mut);font-size:12px;margin:16px 0 30px}summary{cursor:pointer}.foot p{max-width:780px;margin:9px 0;line-height:1.8}dialog{width:min(520px,95%);max-height:86dvh;border:0;border-radius:18px;padding:18px;color:inherit}dialog::backdrop,#veil{background:#13233e55;backdrop-filter:blur(3px)}#choices{height:55dvh;overflow:auto;margin-top:10px}.item{display:flex;width:100%;justify-content:space-between;text-align:left;gap:15px;padding:12px;border-bottom:1px solid var(--line)}.item small{font-weight:400;text-align:right}#close,#veil{display:none}.cross{font-size:23px;width:36px;height:36px}.stamp{color:#61728b;font-size:13px}#mobileDetail{display:none}\n@media(max-width:1020px){.layout{grid-template-columns:minmax(0,1fr) 305px}.panel{padding:13px}.tile.major b{font-size:16px}.tile.major strong{font-size:22px}.tile b{font-size:13px}.tile strong{font-size:16px}.tile svg{height:25px}.stock{font-size:13px}}\n@media(max-width:850px){nav{height:57px}nav img{width:91px}.layout{display:block}.tools{flex-wrap:wrap;margin:13px 0;gap:10px}h1{font-size:21px}.tools label{order:3;flex-basis:100%;max-width:none}.date{font-size:13px}.key{font-size:11px}.grad{width:46px}#map{flex-direction:column;height:clamp(380px,52dvh,515px);gap:4px;margin:12px 0}.group{flex-direction:row;min-height:0;gap:4px}.tile{border-radius:8px}.tile b,.tile.major b{font-size:13px;line-height:1.15}.tile strong,.tile.major strong{font-size:16px;margin-top:3px}.tile svg{display:none}.time{gap:3px}.time button{font-size:12px;min-height:38px}.time #play{max-width:52px}.caption{margin-top:9px;font-size:11px}#info{display:none;position:fixed;bottom:0;left:0;right:0;height:min(72dvh,670px);border-radius:20px 20px 0 0;z-index:5;padding:20px 18px calc(15px + env(safe-area-inset-bottom))}.sheet #info{display:flex;animation:rise .22s ease-out}.sheet #veil{display:block;position:fixed;inset:0;z-index:4}.sheet{overflow:hidden}#close{display:block}.stamp{font-size:12px}.soft,nav b{font-size:13px;padding:8px 10px}.stock{font-size:14px}#mobileDetail{display:flex;margin-top:10px;background:white;padding:13px 16px;width:100%;border-radius:12px}#filter{padding-bottom:8px}.foot{margin:10px 0}.panel>.row{gap:4px}}\n@keyframes rise{from{transform:translateY(25px);opacity:.2}}\n@media(prefers-reduced-motion:reduce){*{transition:none!important;animation:none!important}}\n:host{display:block;width:100%;min-width:0}main{width:100%;max-width:100%}.tools{margin-top:0}#info{height:660px}.tile em{font-size:11px;font-weight:700;font-style:normal;line-height:1.6;letter-spacing:0;margin-bottom:4px}.tile em:empty{display:none}.tile b{max-width:98%}.tile.major svg{height:29px}\n.path46{display:flex;gap:3px}.path46 button{flex:1;padding:6px 0;font-size:12px;border-radius:7px;background:#f1f5fb;white-space:nowrap}.path46 button:last-child{color:#244cdb;background:#e3ecff}.path46 small{font-size:11px;color:inherit;font-weight:400}.why46{font-size:12px;color:var(--mut);margin:7px 0 10px}#stats{padding:3px 0 9px}#rows{min-height:0;overscroll-behavior:contain}.more a{color:#244cdb}#rows .more button{min-height:28px}#choices{overscroll-behavior:contain}#choices small{max-width:55%}.item{overflow-wrap:anywhere}#group{overflow-wrap:anywhere}#name{overflow-wrap:anywhere}#rate{white-space:nowrap}#mobileDetail{font-size:14px}.panel{overflow:hidden}\n:host-context([data-theme=dark]){color:#e6efff;--mut:#afbed5;--line:#384661;--b:#6e97ff;--up:#ff8393;--dn:#83baff}\n:host-context([data-theme=dark]) :is(.panel,input,dialog,#mobileDetail){background:#162337;color:#e6efff;border-color:#364560}\n:host-context([data-theme=dark]) :is(.path46 button,.listhead,.more,.item:hover,.stock:hover,.time button:hover){background:#263850;color:#d9e8ff}\n:host-context([data-theme=dark]) .path46 button:last-child,:host-context([data-theme=dark]) #play{background:#2852c6;color:white}\n:host-context([data-theme=dark]) .tile.selected{box-shadow:inset 0 0 0 2px #162337,0 0 0 2px white}\n:host-context([data-theme=dark]) :is(.more a,.more button){color:#9bbdff}\n@media(max-width:850px){#info{height:min(77dvh,695px);z-index:10001}#veil{z-index:10000}.tile em{font-size:10px;margin:0}.tile.major b,.tile b{line-height:1.2}.tile.major strong,.tile strong{margin-top:1px}.panel{padding:11px}.time #play{white-space:nowrap}.tools{margin-bottom:10px}.path46 button{font-size:11px}.map46.sheet{overflow:visible}.date{white-space:nowrap}.grad{width:36px}#map{height:clamp(390px,51dvh,495px)}}\n@media(max-width:400px){.tile b,.tile.major b{font-size:12px;word-break:normal}.tile strong,.tile.major strong{font-size:14px}.tile em{font-size:10px}.time button{font-size:11px}.map46 .key{font-size:10px}.stock{grid-template-columns:minmax(0,1fr) 62px 63px}.listhead{grid-template-columns:minmax(0,1fr) 62px 63px}}\n</style><main class=\"map46\"><div class=\"row tools\"><h1>테마지도</h1><label><svg width=\"21\" height=\"21\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\"><circle cx=\"10\" cy=\"10\" r=\"7\"/><path d=\"m15 15 6 6\"/></svg><input type=search id=q placeholder=\"테마 · 종목명 · 코드 · 공정 검색\" aria-label=\"테마사전 검색\" readonly></label><button class=soft id=all>전체 사전 COUNT ›</button></div>\n<div id=filter></div>\n<div class=layout><div class=panel><div class=row><span class=date id=date></span><span class=key>등락률　−5%<i class=grad></i>+5%</span></div><div id=map></div><div id=time class=time><button id=play>▶ 재생</button></div><div class=caption id=caption></div></div>\n<div id=veil></div><aside class=panel id=info><div class=row><div><small id=group></small><h2 id=name></h2></div><b id=rate></b><button id=close class=cross aria-label=\"목록 닫기\">×</button></div><div id=stats></div><div id=life></div><div class=listhead><span>종목 · 공정</span><span>등락률</span><span>거래대금</span></div><div id=rows></div></aside></div>\n<button class=row id=mobileDetail></button>\n<details class=foot><summary>집계 기준 · ASOF 마감 자료</summary><p>선택일 평균 등락률 순위 60%와 배분 거래대금 순위 40%를 합산합니다. 비교 가능한 종목과 거래대금이 있는 테마만 집계하며 동점이면 등락률, 거래대금 순으로 정렬합니다. 한 종목이 여러 테마에 속하면 거래대금을 테마 수로 나눕니다. ‘소속 테마 없음’과 ‘추가 연관 검토’는 사전에서만 볼 수 있습니다. 왼쪽 위부터 PC는 세로로, 모바일은 가로로 읽으세요. 순위가 높을수록 크게 표시하며 날짜마다 다시 배치합니다.</p><p><b>테마 생애주기</b>는 시세를 이용한 관찰 기준이며 재료의 발생·소멸 여부와 구분합니다. 당일과 직전 5거래일에 각각 비교 가능한 3종목 이상이 필요합니다. 대금 배수는 직전 5일 평균 대비 배분액입니다.</p><p>평균 +2% 이상·상승 60% 이상인 날을 기준으로, 직전 5일간 이런 날이 없고 오늘 대금 1.5배 이상이면 신규 포착, 앞서 이런 날이 있었고 전일 평균이 0% 이하인 뒤 오늘 대금 1.2배 이상이면 재점화입니다. 평균 +1% 이상, 상승 70% 이상이면서 전일보다 상승 비율이 15%p 이상 늘면 확산입니다.</p><p>배분액 1위가 45% 이상을 차지하고 +3% 이상 오르며 상승 종목이 절반 미만이면 집중, 평균 +2% 이상·상승 50% 이상·대금 1.2배 이상이면 강세입니다. 직전 2~5거래일 중 기준 충족 후 대금 0.7배 이하·평균 +1% 미만이면 소강입니다. 나머지는 관찰로 표시합니다. 개별 종목의 당일 재료는 종목을 누르면 확인할 수 있습니다.</p><p>색과 등락률은 거래대금이 있고 직전 거래일 종가가 확인된 종목의 단순 평균입니다. ±5%부터 가장 진한 색으로 표시합니다. 선은 해당 테마의 5일 등락률 변화입니다. 종목 목록은 선택일 실제 거래대금 순입니다. 대금이 없거나 비교할 수 없는 종목은 아래에 표시합니다. 마감 자료에 따른 분류이며 실시간 수급이나 순매수 금액을 의미하지 않습니다.</p></details></main><dialog id=dialog><div class=row><input type=search id=word placeholder=\"테마 · 종목명 · 코드 · 공정 검색\" aria-label=\"검색어\"><button class=cross id=cancel aria-label=\"검색 닫기\">×</button></div><div id=choices></div></dialog>\n".replace('COUNT',T.length).replace('ASOF',dates[5].replaceAll('-','.')).replace('LATEST',dates[5].slice(5).replace('-','/'));
 const $=id=>root.getElementById(id),short=d=>dates[d].slice(5).replace('-','/'),esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;'),pct=v=>v==null?'—':(v>0?'+':'')+v.toFixed(2)+'%',cc=v=>v>0?'up':v<0?'dn':'',num=v=>v.toLocaleString('ko-KR'),money=v=>v?num(Math.round(v/1e8))+'억':'—',mobile=matchMedia('(max-width:850px)');
let day=5,selected=initial,focusCode='',expanded='',timer=null,ids=[];
const dict={},roles=[],sets=T.map(([g,t,m,p],i)=>{
 const a=[...new Set(m.map(x=>x[0]))];roles[i]={};for(let [st,l,items]of p)for(let [c,r]of items)(roles[i][c]??=[]).push([l,r]);
 for(let c of a)(dict[c]??=[]).push(i);return a
}),valid=i=>!['소속 테마 없음','추가 연관 검토'].includes(T[i][1])&&T[i][0]!=='미분류',shares=Object.fromEntries(Object.entries(dict).map(([c,v])=>[c,v.filter(valid).length||1]));
const historyStats=fullDays.map((d,i)=>sets.map((codes,k)=>{
 const rows=codes.map(c=>{
  const bars=history46[c],v=bars[i]?.[5]||0,p=bars[i-1]?.[3];
  return {c,v,r:v&&p?100*(bars[i][3]/p-1):null}
 }).sort((a,b)=>b.v-a.v);
 const ok=rows.filter(x=>x.r!=null),n=ok.length,up=ok.filter(x=>x.r>0).length;
 return {rows,amt:rows.reduce((s,x)=>s+x.v/shares[x.c],0),avg:n?ok.reduce((s,x)=>s+x.r,0)/n:null,up,n,breadth:n?up/n:0}
}));
const days=historyStats.slice(-6);
function phase(k,i){
 const j=fullDays.length-6+i,z=days[i][k],prior=historyStats.slice(Math.max(1,j-5),j).map(x=>x[k]);
 if(!valid(k)||z.n<3||prior.length!==5||prior.some(x=>x.n<3||x.amt<=0))return {tag:'',reason:'비교 자료 부족'};
 const avg=prior.reduce((s,x)=>s+x.amt,0)/5,m=z.amt/avg,p=prior[4];
 const earlier=prior.slice(0,4).some(x=>x.avg>=2&&x.breadth>=.6);
 const ratio=m.toFixed(2)+'배', leader=z.rows.reduce((a,b)=>a.v/shares[a.c]>=b.v/shares[b.c]?a:b), share=leader.v/shares[leader.c]/z.amt;
 let tag='';
 if(earlier&&p.avg<=0&&z.avg>=2&&z.breadth>=.6&&m>=1.2)tag='재점화';
 else if(z.avg>=2&&m>=1.5&&z.breadth>=.6&&!prior.some(x=>x.avg>=2&&x.breadth>=.6))tag='신규 포착';
 else if(z.avg>=1&&z.breadth>=.7&&z.breadth-p.breadth>=.15)tag='확산';
 else if(share>=.45&&leader.r>=3&&z.breadth<.5)tag='집중';
 else if(z.avg>=2&&m>=1.2&&z.breadth>=.5)tag='강세';
 else if(earlier&&m<=.7&&z.avg<1)tag='소강';
 return {tag,reason:'대금 '+ratio+' · 상승 '+Math.round(z.breadth*100)+'%'+(tag==='집중'?' · 1위 비중 '+Math.round(share*100)+'%':'')};
}
function summary46(k,z){
 const a=phase(k,day);
 $('life').innerHTML=valid(k)?'<div class="path46">'+dates.slice(1,day+1).map((d,i)=>{let x=phase(k,i+1);return '<button data-day="'+(i+1)+'" title="'+x.reason+'"><small>'+short(i+1)+'</small><br>'+(x.tag||(x.reason==='비교 자료 부족'?'자료 부족':'관찰'))+'</button>'}).join('')+'</div><div class="why46">'+a.reason+'</div>':'';
 $('life').querySelectorAll('button').forEach(el=>el.onclick=()=>{stop();setDay(+el.dataset.day,true)});
}
function note46(c){
 const a=live.study.news?.[dates[day]]?.[c];if(!a?.[1])return '';
 const fresh=/^(신규 계약|신규 공급계약|정규장 중 신규 공급계약|신제품 출시)$/.test(a[0])&&!/미확인|예정|취소|해지|정정|부인|기존|추정/.test(a[1])&&/^https:\/\//.test(a[2]);
 const jump=/^https:\/\//.test(a[2])?'<a target="_blank" rel="noopener noreferrer" href="'+esc(a[2]).replaceAll('"','&quot;')+'">근거 ↗</a>':'';
 return '<p><b>'+(fresh?'신규 재료 · ':'')+esc(a[0])+'</b> '+jump+'<br>'+esc(a[1])+'</p>'
}
// Daily percentile ranks. Ties share their average rank.
const indexes=sets.map((_,i)=>i);
const ranks48=days.map(data=>{
 const eligible=indexes.filter(k=>valid(k)&&data[k].avg!=null&&data[k].amt>0);
 const score=indexes.map(()=>0);
 for(const [key,weight] of [['avg',60],['amt',40]]){
  const sorted=eligible.slice().sort((a,b)=>data[a][key]-data[b][key]);
  for(let i=0,j;i<sorted.length;i=j){
   j=i+1;
   while(j<sorted.length&&data[sorted[j]][key]===data[sorted[i]][key])j++;
   for(let p=i;p<j;p++)score[sorted[p]]+=weight*(i+j-1)/2;
  }
 }
 return eligible.sort((a,b)=>score[b]-score[a]||data[b].avg-data[a].avg||data[b].amt-data[a].amt||a-b);
});
let topIds,ranked;
function rankDay(){
 topIds=ranks48[day];
 ranked=topIds.concat(indexes.filter(k=>!topIds.includes(k)));
}
rankDay();
if(!T[selected])selected=ranked[0];
function paint(v){let f=Math.pow(Math.min(1,Math.abs(v||0)/5),.77),a=[238,243,250],b=v>=0?[213,46,72]:[41,98,196];return ['rgb('+a.map((n,j)=>Math.round(n+(b[j]-n)*f)).join(',')+')',f>.62?'white':f>.37?'#1b1c36':v>0?'#93213a':v<0?'#164992':'#4a5f7d']}
function line(k){let seq=days.slice(1).map(z=>z[k].avg);if(seq.includes(null))return '';let lo=Math.min(...seq),delta=Math.max(.01,Math.max(...seq)-lo),y=x=>(30-24*(x-lo)/delta).toFixed(1);return '<svg aria-hidden="true" viewBox="0 0 116 36"><polyline fill="none" stroke="currentColor" opacity=".73" stroke-linejoin="round" stroke-width="2.2" points="'+seq.map((x,i)=>[4+27*i,y(x)].join(',')).join(' ')+'"/><circle cx="'+(4+(day-1)*27)+'" cy="'+y(seq[day-1])+'" r="3.7" fill="currentColor"/></svg>'}
root.addEventListener('click',e=>{
 const btn=e.target.closest('button');if(!btn)return;
 const {action,args,box,study}=btn.dataset;
 if(box){closeSheet();focusBox(indexMap.get(box));return}
 if(study){closeSheet();select26(study);return}
 if(!action)return;
 const [c,i]=args.split(',');
 if(action==='related')related(c,+i);else if(action==='stock')stock(c);else if(action==='chooseStock')chooseStock(c);else if(action==='pick')pick(+c);else if(action==='chooseTheme')chooseTheme(+c);else if(action==='resetMap')resetMap();
});
function layout(){
 let sizes=mobile.matches?[2,2,2,3,3]:[2,3,3,4,4],count=sizes.reduce((a,b)=>a+b);
 ids=topIds.slice(0,count);
 const related=focusCode?dict[focusCode].filter(valid):[];
 if(focusCode)ids=[...new Set([selected,...related,...ids])].slice(0,count);
 if(!ids.includes(selected))ids[Math.min(ids.length,count-1)]=selected;
 sizes=sizes.map((n,i)=>Math.min(n,Math.max(0,ids.length-sizes.slice(0,i).reduce((a,b)=>a+b,0)))).filter(Boolean);
 let start=0,html='';
 for(let size of sizes){
 let chunk=ids.slice(start,start+size),weights=chunk.map((k,j)=>100+Math.round((mobile.matches?105:210)*Math.pow(1-(start+j)/count,2))),total=weights.reduce((a,b)=>a+b);
 html+='<div class="group" style="flex:'+ (total)+'">'+chunk.map((k,j)=>'<button id="t'+k+'" class="tile '+(start+j<5?'major':'')+'" style="flex:'+weights[j]+'" data-action="pick" data-args="'+k+'"><em></em><b>'+esc(T[k][1].replace('2026년 하반기 신규주','하반기 신규주'))+'</b><strong></strong><span style="display:contents"></span></button>').join('')+'</div>';start+=size
 }
 $('map').innerHTML=html;update()
}
function update(){
 $('date').textContent=short(day)+' 마감';
 for(let k of ids){
 let tile=$('t'+k),v=days[day][k].avg,[bg,fg]=paint(v);
 tile.querySelector('em').textContent=phase(k,day).tag;tile.style.setProperty('--bg',bg);tile.style.setProperty('--ink',fg);tile.classList.toggle('selected',selected===k);tile.classList.toggle('dim',!!focusCode&&!dict[focusCode].includes(k));tile.setAttribute('aria-pressed',String(k===selected));tile.querySelector('strong').textContent=pct(v);tile.lastElementChild.innerHTML=tile.classList.contains('major')?line(k):'';tile.title=T[k][1]+' · 배분 거래대금 '+money(days[day][k].amt)
 }
 $('caption').textContent='크기  등락률 60% + 거래대금 40%　·　색  등락률';
 $('filter').innerHTML=focusCode?'<button data-action="resetMap" data-args="">'+esc(D[focusCode][0])+' · 연결 테마 '+dict[focusCode].filter(valid).length+'개　×</button>':!topIds.slice(0,ids.length).includes(selected)?'<button data-action="resetMap" data-args="">상위 테마로 돌아가기 ×</button>':'';
 for(let i=1;i<=5;i++)$('d'+i).className=day===i?'current':'';
 detail()
}
function candles(c){
 let a=D[c][1].slice(1,day+1),ok=a.filter(Boolean);if(!ok.length)return '';
 let hi=Math.max(...ok.map(x=>x[1])),lo=Math.min(...ok.map(x=>x[2])),y=v=>48-43*(v-lo)/(hi-lo||1);
 return '<svg viewBox="0 0 265 72" aria-label="선택일까지 일봉">'+a.map((x,i)=>{if(!x)return '';let [o,h,l,k]=x,t=26+i*53,color=k>=o?'#df3b50':'#2962c4';return '<path d="M'+t+' '+y(h)+' V'+y(l)+'" stroke="'+color+'"/><rect x="'+(t-7)+'" y="'+Math.min(y(o),y(k))+'" width="14" height="'+Math.max(1,Math.abs(y(o)-y(k)))+'" fill="'+color+'"/><text x="'+t+'" y="65" fill="#607088" text-anchor="middle" font-size="11">'+short(i+1)+'</text>'}).join('')+'</svg>'
}
function detail(){
 let k=selected,z=days[day][k],c=expanded;summary46(k,z);
 $('name').textContent=T[k][1];$('group').textContent=T[k][0]+' · '+short(day);$('rate').className=cc(z.avg);$('rate').textContent=pct(z.avg);
 $('stats').textContent='상승 '+z.up+' / '+z.n+'종목'+(valid(k)?'　·　배분 '+money(z.amt):'');
 $('mobileDetail').innerHTML='<span>'+esc(T[k][1])+'　<b class="'+cc(z.avg)+'">'+pct(z.avg)+'</b></span><span>종목 보기 ›</span>';
 let a=z.rows.slice();if(c&&sets[k].includes(c))a.sort((x,y)=>Number(y.c===c)-Number(x.c===c));
 $('rows').innerHTML=a.map(({c:x,r,v})=>{
 let tags=roles[k][x]||[],n=D[x][0],extra=tags.map(([l,r])=>esc(l)+(r&&l!==r?' · '+esc(r):'')).join('<br>');
 let html='<button class="stock" data-action="stock" data-args="'+x+'"><span>'+esc(n)+'<small>'+esc(tags[0]?.[0]||x)+'</small></span><b class="'+cc(r)+'">'+pct(r)+'</b><span>'+money(v)+'</span></button>';
 if(c===x)html+='<div class=more><b>'+x+'　'+(D[x][1][day]?num(D[x][1][day][3])+'원':'시세 미확인')+'</b><p>'+extra+'</p>'+candles(x)+note46(x)+(catalog28.has(x)?'<button data-study="'+x+'">종목 연구 ›</button>':'')+(indexMap.has(x)?'<button data-box="'+x+'">박스 차트 ›</button>':'')+dict[x].filter(valid).map(j=>'<button data-action="related" data-args="'+x+','+j+'">#'+esc(T[j][1])+'</button>').join('')+'</div>';
 return html
 }).join('');$('rows').scrollTop=0
}
function stop(){clearInterval(timer);timer=null;$('play').textContent='▶ 재생'}
function setDay(i,keep=false){
 const before=new Map();
 if(i!==day&&!matchMedia('(prefers-reduced-motion: reduce)').matches)
  for(const k of ids)before.set(k,$('t'+k).getBoundingClientRect());
 day=i;rankDay();
 if(!keep&&!focusCode){selected=ranked[0];expanded=''}
 layout();
 if(before.size)for(const k of ids){
  const el=$('t'+k),r=el.getBoundingClientRect(),p=before.get(k);
  if(!el.animate||!r.width||!r.height)continue;
  const dx=p?p.left-r.left+(p.width-r.width)/2:0,dy=p?p.top-r.top+(p.height-r.height)/2:0;
  el.animate([p?{transform:'translate('+dx+'px,'+dy+'px) scale('+p.width/r.width+','+p.height/r.height+')'}:{opacity:0,transform:'scale(.9)'},{opacity:1,transform:'none'}],{duration:350,easing:'ease-out'});
 }
}
function show(){stop();if(mobile.matches)root.querySelector('main').classList.add('sheet')}
function closeSheet(){root.querySelector('main').classList.remove('sheet')}
function pick(k){stop();selected=k;expanded=focusCode&&sets[k].includes(focusCode)?focusCode:'';if(!expanded)focusCode='';layout();show()}
function stock(c){stop();if(expanded===c){expanded=focusCode='';layout();return}related(c,selected)}
function related(c,k){stop();focusCode=expanded=c;selected=k;layout();show()}
function resetMap(){stop();focusCode=expanded='';selected=ranked[0];layout()}
$('mobileDetail').onclick=show;$('veil').onclick=$('close').onclick=closeSheet;
for(let i=1;i<=5;i++){let el=document.createElement('button');el.textContent=short(i);el.id='d'+i;el.onclick=()=>{stop();setDay(i)};$('time').append(el)}
$('play').onclick=()=>{if(timer){stop();return}focusCode=expanded='';setDay(day===5?1:day);$('play').textContent='Ⅱ 정지';timer=setInterval(()=>{setDay(day+1);if(day===5)stop()},1550)};
const norm=s=>s.toUpperCase().replace(/\s/g,''),terms=T.map(([g,t,m,p])=>norm(g+t+JSON.stringify(p)));
function search(){
 let key=norm($('word').value),found=Object.keys(dict).filter(c=>key&&norm(D[c][0]+c).includes(key)).sort((a,b)=>Number(norm(D[b][0])===key)-Number(norm(D[a][0])===key));
 let matched=ranked.filter(k=>!key||norm(T[k][1]).includes(key)||terms[k].includes(key)).sort((a,b)=>Number(norm(T[b][1]).includes(key))-Number(norm(T[a][1]).includes(key)));
 const stockItems=found.map(c=>'<button class=item data-action="chooseStock" data-args="'+c+'">'+esc(D[c][0])+'<small>'+c+' · '+dict[c].length+'개 항목</small></button>');
 const themes=matched.map(k=>'<button class=item data-action="chooseTheme" data-args="'+k+'">'+esc(T[k][1])+'<small>'+esc(T[k][0])+' · '+sets[k].length+'종목</small></button>');
 $('choices').innerHTML=[...themes.slice(0,key?3:0),...stockItems,...themes.slice(key?3:0)].join('')||'<p>검색 결과가 없어요.</p>';$('choices').scrollTop=0
}
function chooseTheme(k){$('dialog').close();focusCode=expanded='';selected=k;layout();show()}
function chooseStock(c){$('dialog').close();related(c,ranked.find(k=>dict[c].includes(k)&&valid(k))??dict[c][0])}
function find(){stop();$('word').value='';search();$('dialog').showModal();$('word').focus()}
$('q').onclick=$('all').onclick=find;$('q').onkeydown=e=>{if(e.key==='Enter')find()};$('cancel').onclick=()=>$('dialog').close();$('word').oninput=search;$('word').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)$('choices').querySelector('button')?.click()};
root.addEventListener('keydown',e=>{if(e.key==='Escape')closeSheet()});const resize46=()=>{closeSheet();layout()};mobile.addEventListener('change',resize46);cleanup46=()=>{stop();mobile.removeEventListener('change',resize46)};layout();if(initial>=0)show()

}

const embedded29=live.study;use29(embedded29);restore27();start5();
