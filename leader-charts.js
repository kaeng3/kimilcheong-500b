import {loadBars} from './chart-similarity.js?v=20261208';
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
function draw(canvas,bars,stock,full=false){
 if(!bars.length)return;
 const w=Math.max(1,canvas.clientWidth),h=Math.max(1,canvas.clientHeight),dpr=Math.min(devicePixelRatio||1,2);
 canvas.width=w*dpr;canvas.height=h*dpr;
 const c=canvas.getContext('2d');c.scale(dpr,dpr);
 const text=getComputedStyle(canvas).color,plot=w-(full?88:58),top=12,bottom=h-52;
 const marks=levels?.date===bars.at(-1)[0]?candidates(stock.code,full):[];
 const values=bars.flatMap(b=>[b[2],b[3],...b.slice(6)].filter(Number.isFinite));
 const lo=Math.min(...values)*.99,hi=Math.max(...values)*1.01;
 const y=v=>top+(hi-v)/(hi-lo||1)*(bottom-top),step=plot/bars.length;
 c.font=(full?'13':'10')+'px system-ui';c.textBaseline='middle';
 for(let i=0;i<=4;i++){const p=lo+(hi-lo)*i/4,yy=y(p);c.strokeStyle=text;c.globalAlpha=.15;c.beginPath();c.moveTo(0,yy);c.lineTo(plot,yy);c.stroke();c.globalAlpha=1;c.fillStyle=text;c.fillText(fmt(p),plot+4,yy);}
 const maxV=Math.max(1,...bars.map(b=>b[5]));
 bars.forEach((b,i)=>{const x=(i+.5)*step;if(b[0]===stock.selectedDate){c.fillStyle='#0aa76d28';c.fillRect(i*step,0,step,h);}c.strokeStyle=c.fillStyle=b[4]>=b[1]?'#e26068':'#5c8fdf';c.lineWidth=1;c.beginPath();c.moveTo(x,y(b[2]));c.lineTo(x,y(b[3]));c.stroke();c.fillRect(x-step*.28,y(Math.max(b[1],b[4])),Math.max(1,step*.56),Math.max(1,Math.abs(y(b[1])-y(b[4]))));c.globalAlpha=.55;c.fillRect(x-step*.28,h-15-35*b[5]/maxV,Math.max(1,step*.56),35*b[5]/maxV);c.globalAlpha=1;});
 periods.forEach((n,k)=>{c.strokeStyle=colors[k];c.lineWidth=1.3;c.beginPath();let connected=false;bars.forEach((b,i)=>{if(!Number.isFinite(b[6+k])){connected=false;return;}const x=(i+.5)*step;if(connected)c.lineTo(x,y(b[6+k]));else c.moveTo(x,y(b[6+k]));connected=true;});c.stroke();});
 const used=[];
 for(const z of marks){const price=z.boxOverlap?.[0]??z.maOverlap?.[0]?.price??z.price;if(price<lo||price>hi)continue;const yy=y(price),triple=z.boxOverlap?.length&&z.maOverlap?.length;c.strokeStyle=triple?'#0eaa70':price>bars.at(-1)[4]?'#e26068':'#3883cd';c.lineWidth=triple?2:1;c.setLineDash(triple?[]:[4,3]);c.beginPath();c.moveTo(0,yy);c.lineTo(plot,yy);c.stroke();c.setLineDash([]);if(full&&!used.some(v=>Math.abs(v-yy)<14)){c.fillStyle=c.strokeStyle;c.fillText((triple?'★ ':'')+fmt(price),plot+4,yy);used.push(yy);}}
 c.fillStyle=text;c.font='10px system-ui';c.fillText(bars[0][0].slice(5),2,h-6);c.textAlign='right';c.fillText(bars.at(-1)[0].slice(5),plot,h-6);c.textAlign='left';
}
function redrawZoom(){if(!opened||!$('leaderChartZoom').open)return;const bars=opened.bars.slice(-Number($('leaderChartRange').value));draw($('leaderZoomCanvas'),bars,opened.stock,true);const last=bars.at(-1);$('leaderZoomMeta').textContent=last[0]+' 종가 '+fmt(last[4])+'원 · '+bars.length+'거래일';const valid=levels?.date===last[0];$('leaderZoomLevels').replaceChildren();if(!valid){$('leaderZoomLevels').textContent='차트 기준일과 일치하는 가격대 자료 없음';return;}for(const z of candidates(opened.stock.code,true).sort((a,b)=>b.price-a.price)){const p=document.createElement('p');p.textContent=(z.boxOverlap?.length&&z.maOverlap?.length?'★★★ ':'')+fmt(z.price)+'원 · '+z.labels.join(' · ');$('leaderZoomLevels').append(p);}}
async function paint(){
 const id=++revision;
 for(const el of document.querySelectorAll('[data-leader-chart]')){
 const stock=selection?.leaders.find(r=>r.code===el.dataset.leaderChart);if(!stock)continue;
 void history(stock.code).then(bars=>{if(id!==revision||!el.isConnected)return;const note=el.querySelector('small'),btn=el.querySelector('button');if(!bars.length){note.textContent='일봉 자료 없음';btn.disabled=true;return;}btn.disabled=false;draw(el.querySelector('canvas'),bars.slice(-30),stock);note.textContent=bars.at(-1)[0]+' 종가 '+fmt(bars.at(-1)[4])+'원 · 클릭 확대'+(levels?.date&&levels.date!==bars.at(-1)[0]?' · 가격대 기준일 불일치':'');btn.onclick=()=>{opened={stock,bars};$('leaderZoomTitle').textContent=stock.name+' · 일봉 차트';$('leaderChartZoom').showModal();redrawZoom();};});
 }
 redrawZoom();
}
window.leaderChartsUpdate=(s,l)=>{selection=s;levels=l;void paint();};
$('leaderZoomClose').onclick=()=>$('leaderChartZoom').close();
$('leaderChartRange').onchange=redrawZoom;
$('leaderChartZoom').addEventListener('close',()=>{opened=null;});
let timer;window.addEventListener('resize',()=>{clearTimeout(timer);timer=setTimeout(()=>void paint(),100);});
if(window.leaderChartInputs)window.leaderChartsUpdate(...window.leaderChartInputs);
