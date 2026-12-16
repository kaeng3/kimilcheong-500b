const mode=new URLSearchParams(location.search).get('session')==='integrated'?'integrated':'regular';
export const integrated=mode==='integrated';
export const marketPath=p=>integrated?'./integrated/'+p.replace(/^\.\//,''):p;
const root=document.querySelector('main');
if(root&&!document.body.classList.contains('theme-embed')){
 const bar=document.createElement('nav');bar.className='market-mode';bar.setAttribute('aria-label','시장 기준');
 for(const [m,label] of [['regular','정규장 15:30'],['integrated','통합시장 20:00']]){
  const a=document.createElement('a'),u=new URL(location.href);u.searchParams.set('session',m);a.href=u.href;a.textContent=label;a.className='button '+(m===mode?'primary':'secondary');if(m===mode)a.setAttribute('aria-current','page');bar.append(a);
 }
 const note=document.createElement('small');note.textContent=integrated?'KRX·NXT 통합 일봉 · 별도 수집 자료만 표시':'KRX 정규장 기준 · 기존 자료';bar.append(note);root.prepend(bar);
}
const style=document.createElement('style');style.textContent='.market-mode{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:0 0 14px;padding:10px;border:1px solid var(--border);border-radius:8px}.market-mode small{color:var(--muted)}';document.head.append(style);
for(const a of document.querySelectorAll('a[href]')){
 if(a.closest('.market-mode'))continue;
 const u=new URL(a.href,location.href);if(u.origin!==location.origin||!u.pathname.startsWith(location.pathname.slice(0,location.pathname.lastIndexOf('/')+1)))continue;
 if(/(?:\/|\.html)$/.test(u.pathname)&&(!integrated||/(?:\/|index\.html|box-levels\.html|leaders\.html)$/.test(u.pathname))){u.searchParams.set('session',mode);a.href=u.href;}
}

if(integrated){const tracking=document.querySelector('#trackingDialog');if(tracking){for(const e of document.querySelectorAll('button')){if(/3일 추적|3일간 추적|3거래일 추적/.test(e.textContent)){e.disabled=true;e.title='통합시장 추적 이력 준비 중';}}}const note=document.createElement('small');note.textContent='통합시장 분봉 및 3거래일 추적은 준비 중입니다.';document.querySelector('.market-mode')?.append(note);}
