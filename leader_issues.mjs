import {existsSync,readFileSync,readdirSync,writeFileSync} from 'node:fs';
import {evaluate} from './engine.js';
const read=p=>JSON.parse(readFileSync(p,'utf8'));
const date=d=>/^20\d\d-\d\d-\d\d$/.test(d)&&new Date(d).toISOString().slice(0,10)===d;
const files=dir=>existsSync(dir)?readdirSync(dir).filter(f=>/^20\d\d-\d\d-\d\d\.json$/.test(f)).sort().map(f=>[f.slice(0,10),read(dir+'/'+f)]):[];
export function signals(raw,until,calendar=Object.keys(raw)){
  let previous=null;
  const hits=[];
  for(const day of [...calendar].sort()){
    if(day>until)break;
    const r=raw[day];
    if(!date(day)||!r||r.warning||!Number.isSafeInteger(r.close)||r.close<=0){previous=null;continue}
    if(previous && (!r.previous_close||r.previous_close===previous.close)){
      const row={...r,previous_close:previous.close};
      if(evaluate(row).status==='match')hits.push({day,previous:previous.day,...row});
    }
    previous={day,close:r.close};
  }
  return hits;
}
export function combine(events){
  const seen=new Set(),out=[];
  for(const e of events){
    if(!date(e.day)||!e.summary?.trim()||!e.kind?.trim()||new URL(e.url).protocol!=='https:')throw Error('Invalid issue '+JSON.stringify(e));
    const key=new URL(e.url);key.hash='';
    for(const k of [...key.searchParams.keys()])if(k.startsWith('utm_'))key.searchParams.delete(k);
    const id=key.href+'|'+e.summary.trim().replace(/\s+/g,' ');
    if(!seen.has(id)){seen.add(id);out.push(e)}
  }
  return out.sort((a,b)=>a.day.localeCompare(b.day));
}
export function build(){
  const rows=new Map(), sessions=new Set();
  function ensure(code,name){
    if(!/^[A-Z0-9]{6}$/.test(code)||!name)throw Error('Invalid candidate');
    if(!rows.has(code))rows.set(code,{code,name,selections:{},events:[],archive:[],checks:[]});
    return rows.get(code);
  }
  for(const [dir,current,market] of [['leader-history','leaders.json','KRX'],['integrated/leader-history','integrated/leader-selection.json','UN']]){
    const list=files(dir);
    if(existsSync(current)){const j=read(current);list.push([j.date,j])}
    for(const [day,j] of list){
      if(j.selectionMode==='automatic')continue;
      if(!date(day)||day!==j.date)throw Error('Selection date mismatch');
      for(const {code,name} of j.leaders){
        const s=ensure(code,name).selections;
        if(!s[market]||day<s[market])s[market]=day;
      }
    }
  }
  for(const [checked,batch] of files('issue-history')){
    if(!date(checked))throw Error('Bad archive date');
    for(const [code,x] of Object.entries(batch)){
      const r=ensure(code,x.name);
      if(x.watch)r.watch=x.watch;
      if(!['추가','신규 없음','확인 보류'].includes(x.status)||((x.events?.length>0)!==(x.status==='추가')))throw Error('Review status '+code);
      r.checks.push([checked,x.status]);
      for(const e of x.events||[]){
        if(e.day>checked)throw Error('Future issue');
        r.events.push({...e,checked});
      }
      if(x.first){
        if(!date(x.first.day)||!date(x.first.previous)||x.first.previous>=x.first.day||x.first.day>checked||evaluate(x.first).status!=='match')throw Error('Invalid archived bar');
        r.archive.push(x.first);
      }
    }
  }
  const data=[...rows.values()];
  for(const r of data){
    const p='integrated/box-history/'+r.code+'.json';
    r.raw=existsSync(p)?read(p).raw||{}:{};
    for(const day of Object.keys(r.raw))sessions.add(day);
  }
  const until=read('integrated/latest.json').date;
  for(const r of data){
    const days=Object.keys(r.raw).sort().filter(d=>d<=until);
    r.start=days[0];r.end=days.at(-1);
    const hits=signals(r.raw,until,sessions);
    r.first=[...hits,...r.archive].sort((a,b)=>a.day.localeCompare(b.day))[0]||null;
    r.selected=Object.values(r.selections).sort()[0];
    r.events=combine(r.events);
    r.anchor=r.first?.day||r.selected;
    r.before=r.events.filter(e=>e.day<r.anchor).length;
    delete r.raw;delete r.archive;
  }
  return {until,rows:data};
}
if(process.argv[1]?.endsWith('/leader_issues.mjs')){
  writeFileSync('_site/leader-issues.json',JSON.stringify(build()));
}
