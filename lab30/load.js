async function unpack30(buf){return new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).json()}
async function open30(raw,key){
 const k=await crypto.subtle.importKey('pkcs8',key,{name:'RSA-OAEP',hash:'SHA-256'},false,['unwrapKey']);
 const a=await crypto.subtle.unwrapKey('raw',raw.slice(12,396),k,'RSA-OAEP','AES-GCM',false,['decrypt']);
 return unpack30(await crypto.subtle.decrypt({name:'AES-GCM',iv:raw.slice(0,12)},a,raw.slice(396)))
}
async function read30(path){
 const r=await fetch(path,{cache:'no-store',signal:AbortSignal.timeout(18000)});
 if(!r.ok)throw Error('자료 조회 실패');return r.arrayBuffer()
}
async function run30(){
 const $=id=>document.getElementById(id),url='https://raw.githubusercontent.com/kaeng3/kimilcheong-500b/refs/heads/research/stock-study-29/lab30/latest.bin';
 const get=()=>read30(url+'?t='+Math.floor(Date.now()/300000));
 const [key,seed,base,remote]=await Promise.all([read30('reader.der'),read30('seed.bin'),read30('base.bin'),get().catch(()=>null)]);
 const cache=window.caches?await caches.open('market-lab-v1').catch(()=>null):null;
 const saved=await (await cache?.match('cached.bin'))?.arrayBuffer();
 const states=await Promise.all([remote,saved,base].map(async(raw,i)=>{try{if(raw)return {f:await open30(raw,key),raw,i}}catch{}}));
 for(const {f,raw,i} of states.filter(Boolean).sort((a,b)=>b.f.version.localeCompare(a.f.version))){
  try{
   window.live=combine30(await unpack30(seed),f);
   $('asof30').textContent=f.date.replaceAll('-','.')+' 마감';
   $('state30').textContent=(i?'연결 지연 · 저장본 사용':'연구실 · GitHub 연결')+'　'+f.date+'　통합 '+Object.keys(f.markets.UN.items).length+' · 정규장 '+Object.keys(f.markets.KRX.items).length+'　'+(f.selections[f.date]?'선정 이력 반영':'선정 이력 대기')+(f.news[f.date]?'':' · 뉴스 대기');
   $('source30').textContent='운영 자료 '+f.main.slice(0,7)+' · '+f.themes.length+'개 테마 · '+Object.keys(live.study.stocks).length.toLocaleString('ko-KR')+'종목';
   const s=document.createElement('script');s.src='app.js';document.body.appendChild(s);
   if(!i)await cache?.put('cached.bin',new Response(raw)).catch(()=>{});
   setInterval(async()=>{if(document.hidden)return;try{const q=JSON.parse(new TextDecoder().decode(await read30(url.replace('latest.bin','version.json')+'?t='+Date.now())));if(q.version>f.version||q.version===f.version&&q.main!==f.main){if(!document.querySelector('textarea:focus,input:focus,dialog[open]')&&!location.hash.includes('u'))return location.reload();$('state30').textContent='새 마감 자료 도착 · 눌러서 갱신';$('state30').onclick=()=>location.reload();$('state30').style.cursor='pointer'}}catch{}},900000);
   return
  }catch{}
 }
 throw Error('마감 자료 없음')
}
run30().catch(()=>document.getElementById('state30').textContent='자료 검증 실패 · 새로고침해 주세요.')
