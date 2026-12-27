import {loadDailyNews,stockNews,paintStockNews} from './daily-news.js';
import {loadBars} from './chart-similarity.js?v=20261217-session';
const $=id=>document.getElementById(id);
const fmt=n=>Math.round(n).toLocaleString('ko-KR');
const periods=[5,10,20,60,120], colors=['#b17a00','#0eaa70','#b03a94','#008a91','#8061d0'];
const cache=new Map();
let levels=null,selection=null,opened=null,revision=0;
function history(code){
 if(!cache.has(code))cache.set(code,loadBars(code).then(rows=>{
 const sorted=[...new Map(rows.filter(b=>b.length>=6&&b.slice(1,6).every(Number.isFinite)&&b[3]>0).map(b=>[b[0],b])).values()].sort((a,b)=>a[0].localeCompare(b[0]));
 return sorted.map((b,i)=>[...b.slice(0,6),...periods.map(n=>{const old=[5,20,60,120].indexOf(n);return old>=0&&Number.isFinite(b[6+old])?b[6+old]:i+1>=n?sorted.slice(i+1-n,i+1).reduce((a,r)=>a+r[4],0)/n:null;})]);
 }).catch(()=>{cache.delete(code);return []}));
 return cache.get(code);
}
function candidates(code,full=false){
 if(!levels||!selection||(levels.selectionDate??levels.date)!==selection.date)return [];
 const r=levels.results.find(x=>x.code===code);
 if(!r||r.status==='missing')return [];
 const all=(r.ladder||[]).filter(x=>Number.isFinite(x.price));
 if(full)return all;
 const sorted=all.filter(x=>x.value).sort((a,b)=>(Number(!!b.boxOverlap?.length)+Number(!!b.maOverlap?.length))-(Number(!!a.boxOverlap?.length)+Number(!!a.maOverlap?.length))||Math.abs(a.price-r.close)-Math.abs(b.price-r.close)||b.value-a.value);
 return [...sorted.filter(x=>x.high<r.close).slice(0,2),...sorted.filter(x=>x.low>r.close).slice(0,2),...sorted.filter(x=>x.low<=r.close&&x.high>=r.close).slice(0,1)];
}
function levelRecord(code){
 if(!levels||!selection||(levels.selectionDate??levels.date)!==selection.date)return null;
 const r=levels.results.find(x=>x.code===code);return r&&r.status!=='missing'?r:null;
}
// Both the canvas and price list must show the full set of verified zones.
function volumeZones(r){
 if(r?.status==='restricted_exact')return [...r.support,...r.near,...r.resistance];
 return r?.topTurnover||[];
}
function chartMarks(code){
 const r=levelRecord(code);if(!r)return [];
 const enabled=k=>document.querySelector('[data-line-kind="'+k+'"]')?.checked;
 return [
 ...(enabled('box')?[...(r.nearestBoxSupport||[]),...(r.nearestBoxResistance||[])].map(price=>({price,kind:'box'})):[]),
 ...(enabled('volume')?volumeZones(r).map(z=>({price:z.center,kind:'volume',triple:z.box?.length&&z.ma?.length})):[]),
 ...(enabled('ma')?(r.mas||[]).map(m=>({price:m.price,kind:'ma'})):[])];
}
function draw(canvas,bars,stock,full=false){
 if(!bars.length)return;
 const w=Math.max(1,canvas.clientWidth),h=Math.max(1,canvas.clientHeight),dpr=Math.min(devicePixelRatio||1,2);
 canvas.width=w*dpr;canvas.height=h*dpr;
 const c=canvas.getContext('2d');c.scale(dpr,dpr);
 const text=getComputedStyle(canvas).color,plot=w-(full?88:58),top=12,bottom=h-52;
 const marks=levels?.date===bars.at(-1)[0]&&full?chartMarks(stock.code):[];
 const values=bars.flatMap(b=>[b[2],b[3],...b.slice(6)].filter(Number.isFinite));
 const lo=Math.min(...values)*.99,hi=Math.max(...values)*1.01;
 const y=v=>top+(hi-v)/(hi-lo||1)*(bottom-top),step=plot/bars.length;
 c.font=(full?'13':'10')+'px system-ui';c.textBaseline='middle';
 for(let i=0;i<=4;i++){const p=lo+(hi-lo)*i/4,yy=y(p);c.strokeStyle=text;c.globalAlpha=.15;c.beginPath();c.moveTo(0,yy);c.lineTo(plot,yy);c.stroke();c.globalAlpha=1;c.fillStyle=text;c.fillText(fmt(p),plot+4,yy);}
 const maxV=Math.max(1,...bars.map(b=>b[5]));
 bars.forEach((b,i)=>{const x=(i+.5)*step;if(b[0]===stock.selectedDate){c.fillStyle='#0aa76d28';c.fillRect(i*step,0,step,h);}c.strokeStyle=c.fillStyle=b[4]>=b[1]?'#e26068':'#5c8fdf';c.lineWidth=1;c.beginPath();c.moveTo(x,y(b[2]));c.lineTo(x,y(b[3]));c.stroke();c.fillRect(x-step*.28,y(Math.max(b[1],b[4])),Math.max(1,step*.56),Math.max(1,Math.abs(y(b[1])-y(b[4]))));c.globalAlpha=.55;c.fillRect(x-step*.28,h-15-35*b[5]/maxV,Math.max(1,step*.56),35*b[5]/maxV);c.globalAlpha=1;});
 periods.forEach((n,k)=>{c.strokeStyle=colors[k];c.lineWidth=1.3;c.beginPath();let connected=false;bars.forEach((b,i)=>{if(!Number.isFinite(b[6+k])){connected=false;return;}const x=(i+.5)*step;if(connected)c.lineTo(x,y(b[6+k]));else c.moveTo(x,y(b[6+k]));connected=true;});c.stroke();});
 const used=[];const axisY=Array.from({length:5},(_,i)=>y(lo+(hi-lo)*i/4));
 for(const z of marks){const price=z.price;if(price<lo||price>hi)continue;const yy=y(price),triple=z.triple;c.strokeStyle=z.kind==='box'?'#64748b':z.kind==='ma'?'#b17a00':'#087348';c.lineWidth=triple?2:1.2;c.setLineDash(z.kind==='volume'?[]:z.kind==='box'?[5,4]:[2,4]);c.beginPath();c.moveTo(0,yy);c.lineTo(plot,yy);c.stroke();c.setLineDash([]);if(full&&![...used,...axisY].some(v=>Math.abs(v-yy)<15)){c.fillStyle=c.strokeStyle;c.fillText((triple?'★ ':'')+fmt(price),plot+4,yy);used.push(yy);}}
 c.fillStyle=text;c.font='10px system-ui';c.fillText(bars[0][0].slice(5),2,h-6);c.textAlign='right';c.fillText(bars.at(-1)[0].slice(5),plot,h-6);c.textAlign='left';
}
function escape(s){return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function category(title,kind,items,close,extra=''){
 const row=x=>'<div class="zoom-price '+(x.price<close?'is-support':x.price>close?'is-resistance':'')+'"><strong>'+fmt(x.price)+'원</strong><small>'+escape(x.label)+'</small></div>';
 const sorted=items.filter(x=>Number.isFinite(x.price)).sort((a,b)=>b.price-a.price);
 const above=sorted.filter(x=>x.price>close),below=sorted.filter(x=>x.price<close),equal=sorted.filter(x=>x.price===close);
 const near=[...above.slice(-4),...equal,...below.slice(0,4)];
 const rest=sorted.filter(x=>!near.includes(x));
 return '<section class="zoom-category '+kind+'"><h3>'+title+'</h3>'+above.slice(-4).map(row).join('')+'<div class="zoom-current">종가 '+fmt(close)+'원</div>'+equal.map(row).join('')+below.slice(0,4).map(row).join('')+(!items.length?'<small>자료 없음</small>':'')+(rest.length?'<details><summary>나머지 '+rest.length+'개 가격</summary>'+rest.map(row).join('')+'</details>':'')+extra+'</section>';
}
function redrawZoom(){
 if(!opened||!$('leaderChartZoom').open)return;
 const bars=opened.bars.slice(-Number($('leaderChartRange').value));draw($('leaderZoomCanvas'),bars,opened.stock,true);
 const last=bars.at(-1),close=last[4],stock=opened.stock;
 $('leaderZoomMeta').textContent=last[0]+' 종가 '+fmt(close)+'원 · '+bars.length+'거래일';
 const r=levels?.date===last[0]?levelRecord(stock.code):null;
 const box=r?(r.boxPrices||[...(r.nearestBoxSupport||[]),...(r.nearestBoxResistance||[])]):[];
 const restricted=r?.status==='restricted_exact';
 const sideLabel={support:'지지',near:'종가 부근',resistance:'저항'};
 const top=volumeZones(r).map(z=>({price:z.center,label:(restricted?sideLabel[z.side]+' · ':'')+(z.value/1e8).toFixed(1)+'억'+(z.estimated?'*':'')+(z.box?.length&&z.ma?.length?' · ★★★':z.box?.length?' · 박스 중첩':'')}));
 const ma=(r?.mas||[]).map(m=>({price:m.price,label:'예상 '+m.period+'일선'}));
 const today=periods.flatMap((n,i)=>Number.isFinite(last[6+i])?[n+'일 '+fmt(last[6+i])+'원']:[]);
 $('leaderZoomLevels').innerHTML=category('① 박스 지지저항선','box',box.map(price=>({price,label:'박스'})),close,r?.boxDate?'<small>기준일 '+escape(r.boxDate)+'</small>':'')+category(restricted?'② 정규장 지지·저항':'② 분봉 거래대금 TOP 5','volume',top,close,restricted?'<small>거래 제한 종목 · 일봉 거래량·대금 정확히 일치 · 정규장 체결 기준</small>':'<small>5분봉 거래대금/거래량 대표가 · * 추정 포함'+(r?.status==='partial'?' · 부분 수집 / 일봉 대조 불일치':r?.status==='daily_only'?' · 분봉 미확보':r?.status==='reconciled'?' · 일봉 거래량/거래대금 대조 통과':'')+'</small>')+category('③ 일봉 이동평균선','ma',ma,close,'<small>다음 거래일 종가가 오늘과 같다고 가정</small><p>오늘 이평선<br>'+escape(today.join(' · ')||'자료 없음')+'</p>');
 $('leaderZoomInfo').innerHTML='<strong>선정 정보 · '+escape(stock.state)+'</strong><p>'+escape(stock.trackingBasis||'')+'</p><p>선정 당시 · '+escape(stock.reason)+'</p><p>선정일 '+escape(stock.selectedDate||'미선정')+' · 거래대금 '+fmt(stock.turnoverEok)+'억 · 선정일 고점 '+(Number.isFinite(stock.levels?.dayHigh)?fmt(stock.levels.dayHigh):'—')+'원</p><a class="button secondary" href="https://finance.naver.com/item/main.naver?code='+encodeURIComponent(stock.code)+'" target="_blank" rel="noopener noreferrer">종목 정보 ↗</a> <a class="button secondary" href="watchlist.html?code='+encodeURIComponent(stock.code)+'">관심 추가</a>';
 const info=$('leaderZoomInfo');const note=document.createElement('div');info.append(note);void loadDailyNews().then(data=>{if(note.isConnected)paintStockNews(note,stockNews(data,stock.selectedDate||selection?.date,stock.code),stock.selectedDate||selection?.date);});
 const research=$('leaderZoomResearch');research.innerHTML='<div class="research-card" data-research-code="'+escape(stock.code)+'"></div>';window.paintLeaderResearch?.();
}
window.leaderChartRefreshDetail=redrawZoom;
async function paint(){
 const id=++revision;
 for(const el of document.querySelectorAll('[data-leader-chart]')){
 const stock=selection?.leaders.find(r=>r.code===el.dataset.leaderChart);if(!stock)continue;
 void history(stock.code).then(bars=>{if(id!==revision||!el.isConnected)return;const note=el.querySelector('small'),btn=el.querySelector('button');if(!bars.length){note.textContent='일봉 자료 없음';btn.disabled=true;return;}btn.disabled=false;draw(el.querySelector('canvas'),bars.slice(-30),stock);note.textContent=bars.at(-1)[0]+' 종가 '+fmt(bars.at(-1)[4])+'원 · 클릭 확대'+(levels?.date&&levels.date!==bars.at(-1)[0]?' · 가격대 기준일 불일치':'');const open=()=>{opened={stock,bars};$('leaderZoomTitle').textContent=stock.name+' · 상세 분석';$('leaderChartZoom').showModal();redrawZoom();};btn.onclick=open;const detail=el.closest('.leader-card')?.querySelector('[data-open-leader]');if(detail)detail.onclick=open;});
 }
 redrawZoom();
}
window.leaderChartsUpdate=(s,l)=>{selection=s;levels=l;void paint();};
$('leaderZoomClose').onclick=()=>$('leaderChartZoom').close();
$('leaderChartRange').onchange=redrawZoom;document.querySelectorAll('[data-line-kind]').forEach(el=>el.onchange=redrawZoom);
$('leaderChartZoom').addEventListener('close',()=>{opened=null;});
let timer;window.addEventListener('resize',()=>{clearTimeout(timer);timer=setTimeout(()=>void paint(),100);});
if(window.leaderChartInputs)window.leaderChartsUpdate(...window.leaderChartInputs);
