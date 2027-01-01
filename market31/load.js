(async()=>{
 const el=id=>document.getElementById(id),version='BUILD31',status=el('state30');
 const r=await fetch('market31/market.bin?v='+version);
 if(!r.ok)throw Error();
 const raw=await r.arrayBuffer(),[seed,f]=await new Response(new Uint8Array(raw)[0]===31?new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip')):raw).json();
 window.live=combine30(seed,f);
 const {UN,KRX}=f.markets;
 el('asof30').textContent=f.date.replaceAll('-','.')+' 마감';
 status.textContent='정규장 '+KRX.date+' · '+Object.keys(KRX.items).length+'종목'+(KRX.partial?' (일부 확인 중)':'')+'　｜　통합 '+UN.date+' · '+Object.keys(UN.items).length+'종목'+(UN.partial?' (일부 확인 중)':'')+(f.selections[f.date]?'':'　· 선정 이력 대기');
 el('source30').textContent='김일청 500B · '+f.themes.length+'개 테마 · '+Object.keys(live.study.stocks).length.toLocaleString('ko-KR')+'종목';
 const s=document.createElement('script');s.src='market31/ui.js?v='+version;
 s.onerror=()=>status.textContent='화면 로딩 실패 · 새로고침해 주세요.';document.body.appendChild(s);
 setInterval(async()=>{if(document.hidden)return;try{
 const info=await (await fetch('market31/version.json',{cache:'no-store'})).json();
 if(info.version!==version){status.innerHTML='<button onclick="location.reload()">새 마감 자료가 있습니다 · 새로고침</button>'}
 }catch{}},900000)
})().catch(()=>document.getElementById('state30').innerHTML='마감 자료를 불러오지 못했습니다. <button onclick="location.reload()">다시 시도</button> · <a href="scanner.html">기존 조회 화면</a>')
