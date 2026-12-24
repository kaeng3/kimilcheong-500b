import {evaluate,evaluate150} from './engine.js';
const integrated=new URLSearchParams(location.search).get('session')==='integrated';
const prefix=integrated?'./integrated/':'./';
const market=integrated?'통합시장':'정규장';
const dialog=document.getElementById('market-brief'), live=document.getElementById('marketBriefLive');
const title=document.getElementById('market-brief-title');
const button=document.getElementById('openMarketBrief');
if(button)button.textContent='오늘의 시장 요약';
const el=(tag,text,cls)=>{const e=document.createElement(tag);if(text)e.textContent=text;if(cls)e.className=cls;return e;};
async function json(path){const r=await fetch(path,{cache:'no-store'});if(!r.ok)throw Error(path+' '+r.status);return r.json();}
const optional=path=>json(path).catch(()=>null);
function link(url,label='기사·공시 열기 ↗'){try{const u=new URL(url);if(u.protocol!=='https:')return null;const a=el('a',label);a.href=u.href;a.target='_blank';a.rel='noopener noreferrer';return a;}catch{return null;}}
const eok=v=>Math.round(v/1e8).toLocaleString('ko-KR')+'억';
const pct=r=>{const p=(r.close/r.previous_close-1)*100;return (p>=0?'+':'')+p.toFixed(2)+'%';};
async function showIssues(seq,priceDay){
 const archive=await optional('./leader-issues.json');
 if(seq!==revision||!Array.isArray(archive?.rows))return;
 const day=archive.rows.flatMap(r=>(r.checks||[]).map(c=>c[0])).sort().at(-1);
 if(!day||day<priceDay)return;
 const section=el('section','','brief-theme');
 section.append(el('h3',day+' · 주도주 후속 이슈'));
 if(day>priceDay){
  title.textContent='통합시장 · 이슈 '+day+' / 일봉 '+priceDay;
  section.append(el('p','통합 시세 갱신 대기 중입니다. 아래 시세와 종목 선정은 '+priceDay+' 기준입니다.','brief-method'));
 }
 const list=el('ul'), groups=new Map();
 for(const row of archive.rows)for(const event of row.events||[]){
  if(event.day!==day||event.checked!==day)continue;
  const key=event.url;
  if(!groups.has(key))groups.set(key,[]);
  groups.get(key).push([row.name,event]);
 }
 for(const [url,items] of groups){
  const item=el('li');
  item.append(el('strong',items.map(x=>x[0]).join(' · ')+' ｜ '+items[0][1].kind));
  item.append(el('p',items[0][1].summary));
  if(items.length>1){
   const details=el('details');details.append(el('summary','종목별 영향'));
   for(const [name,event] of items.slice(1))details.append(el('p',name+' · '+event.summary));
   item.append(details);
  }
  const a=link(url);if(a)item.append(a);list.append(item);
 }
 if(groups.size)section.append(list);
 else section.append(el('p','해당 날짜에 공개된 새 사건은 아직 등록되지 않았습니다.'));
 const more=el('a','이슈 연대기 전체 보기 ↗');more.href='./leaders.html?session=integrated#issues';section.append(more);
 live.append(section);
}
let revision=0;
async function render(){
 const seq=++revision;
 live.replaceChildren(el('p',market+' 시장 요약을 불러오는 중입니다.'));
 try{
  const [big,small,selection,daily,catalog]=await Promise.all([json(prefix+'latest.json'),json(prefix+'150b.json'),optional(prefix+'leaders.json'),optional('./daily-news.json'),optional('./themes.json')]);
  if(seq!==revision)return;
  const date=big.date;
  if(!date||small.date!==date||!Array.isArray(big.rows)||!Array.isArray(small.rows))throw Error('500B와 150B의 거래일 또는 데이터가 일치하지 않습니다.');
  title.textContent=date+' · '+market+' 시장 요약';
  const rows=(data,fn,band)=>data.rows.filter(r=>!r.date||r.date===date).map(fn).filter(r=>r.status==='match').map(r=>({...r,band}));
  const b=rows(big,evaluate,'500B'),s=rows(small,evaluate150,'150B'),all=[...b,...s].sort((a,z)=>z.value-a.value);
  const chosen=selection?.date===date?selection:null, news=daily?.[date]||{};
  const map=new Map();
  for(const theme of catalog?.themes||[])for(const [code] of theme.members||[]){if(!map.has(code))map.set(code,[]);map.get(code).push(theme.name);}
  const byTheme=new Map();
  for(const r of all){
   const names=map.get(r.code)||[], member=chosen?.leaders?.find(x=>x.code===r.code)?.theme;
   const theme=[news[r.code]?.[3],member,...names].find(n=>names.includes(n))||member||'테마 미분류';
   if(!byTheme.has(theme))byTheme.set(theme,[]);byTheme.get(theme).push(r);
  }
  const count=all.filter(r=>Array.isArray(news[r.code])&&news[r.code][1]).length;
  live.replaceChildren();
  live.append(el('p',market+' · '+(big.provisional||small.provisional||big.complete===false||small.complete===false?'잠정·미완료 시세':'수집 데이터')+' · 500B '+b.length+'종목 / 150B '+s.length+'종목 · 뉴스 정리 '+count+'/'+all.length+'종목','brief-method'));
  if(chosen?.newsDate===date && chosen?.recap?.points?.length){
   const summary=el('section','','brief-theme');
   summary.append(el('h3','마감 흐름 · '+chosen.recap.cutoff));
   for(const line of chosen.recap.points)summary.append(el('p',line));
   const links=el('p');
   for(const [href,label] of [['./leader-roles.html','테마별 주도주'],['./?session='+(integrated?'regular':'integrated')+'&brief=1',integrated?'정규장 요약':'통합시장 요약']]){
    const a=el('a',label+' ↗');a.href=href;links.append(a,document.createTextNode('　'));
   }
   summary.append(links);live.append(summary);
  }
  if(integrated)void showIssues(seq,date);
  const current=new Map(all.map(r=>[r.code,r]));
  live.append(el('h3','오늘의 주도주 후보'));
  if(chosen?.leaders?.length){
   const cards=el('div','','brief-leaders');
   for(const leader of chosen.leaders){const r=current.get(leader.code);if(!r)continue;const card=el('article','','brief-leader');card.append(el('small',leader.theme),el('strong',r.name),el('b',eok(r.value)+' · '+pct(r)),el('span',leader.classification||'관찰 후보'));cards.append(card);}
   live.append(cards);
   if(chosen.method)live.append(el('p',chosen.method,'brief-method'));
  }else live.append(el('p','당일 수동 주도주 선정 미완료. 탐지 목록과 뉴스는 아래에서 확인할 수 있습니다.'));
  live.append(el('h3','시장 주도 테마'));
  if(chosen?.themes?.length){const ul=el('ul');for(const t of chosen.themes)ul.append(el('li',t.name+' · '+(t.state||'관찰')));live.append(ul);}
  else live.append(el('p','당일 주도 테마 선정 미완료.'));
  live.append(el('h3','500B · 150B 상승이유 및 종목별 뉴스'));
  if(!daily)live.append(el('p','뉴스 데이터 로드 실패. 재접속하여 확인하세요.'));
  if(!catalog)live.append(el('p','테마사전 로드 실패.'));
  if(!all.length)live.append(el('p','조건 충족 종목이 없습니다.'));
  for(const [theme,list] of byTheme){
   const section=el('section','','brief-theme');
   section.append(el('h4',theme+' · '+list.length+'종목'));
   const ul=el('ul');
   for(const r of list){const item=el('li');item.append(el('strong',r.name+' · '+r.band+' · '+pct(r)+' · '+eok(r.value)));const entry=news[r.code];const p=el('p',entry?.[1]?entry[0]+' · '+entry[1]:'미확인 · 당일 개별 뉴스 정리 대기');const source=link(entry?.[2]);if(source){p.append(' ',source);}item.append(p);ul.append(item);}
   section.append(ul);live.append(section);
  }
  if(chosen?.newsDate===date&&chosen.news?.length){
   live.append(el('h3','시장 주요 뉴스'));const ul=el('ul');
   for(const n of chosen.news){const li=el('li');const a=link(n.url,n.title);li.append(a||el('strong',n.title));if(n.summary)li.append(' — '+n.summary);if(n.source)li.append(' ('+n.source+')');ul.append(li);}live.append(ul);
  }
  live.append(el('p','뉴스·공시와 주가의 인과관계가 확인되지 않은 경우 추정 또는 미확인으로 표시합니다. 장후 공시는 정규장 상승 원인과 구분합니다.','brief-method'));
 }catch(e){if(seq===revision)live.replaceChildren(el('p',market+' 시장 요약 불러오기 실패: '+e.message));}
}
button?.addEventListener('click',()=>{button.textContent='오늘의 시장 요약';render();});
if(dialog?.open)render();
