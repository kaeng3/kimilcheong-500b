import {readFileSync,writeFileSync,readdirSync,mkdirSync,copyFileSync} from 'node:fs';
const read=p=>JSON.parse(readFileSync(p,'utf8'));
const validDate=d=>/^20\d\d-\d\d-\d\d$/.test(d)&&new Date(d).toISOString().slice(0,10)===d;
const labels=['대장주','동반주','후발주','단독 관찰','판단 보류'];
function check(ok,field){if(!ok)throw Error('테마 분류 검증 실패 '+field)}
export function validate(doc,key,expected){
  check(validDate(doc.date)&&['am','init','pm'].includes(doc.session)&&doc.date+'-'+doc.session===key,key);
  check(doc.days.length===6&&doc.days.every((d,i)=>validDate(d)&&d<=doc.date&&(!i||d>doc.days[i-1])),'days');
  const seen=new Set(),themes=new Set();
  for(const group of doc.groups){
    check(group.theme.trim()&&!themes.has(group.theme)&&group.market.trim()&&group.rows.length,group.theme);
    themes.add(group.theme);
    const leaders=group.rows.filter(x=>x.role==='대장주').length;
    check(leaders<=1&&(group.rows.length>1?!group.rows.some(x=>x.role==='단독 관찰'):!leaders),group.theme);
    for(const x of group.rows){
      check(/^[A-Z0-9]{6}$/.test(x.code)&&!seen.has(x.code)&&x.name.trim()&&labels.includes(x.role),x.code);
      seen.add(x.code);
      check(x.issue.trim()&&x.reason.trim()&&new URL(x.url).protocol==='https:',x.code);
      check(x.first===null||(validDate(x.first)&&x.first<=doc.days.at(-1)),x.code);
      check(x.series.length===6&&x.series.every(b=>b===null||(b.length===3&&b.every(n=>Number.isSafeInteger(n)&&n>0))),x.code);
      if(!x.series.at(-1))check(x.role==='판단 보류',x.code);
      if(['동반주','후발주'].includes(x.role))check(leaders===1,group.theme);
    }
  }
  check(seen.size>0,'empty');
  if(expected)check(seen.size===expected.length&&expected.every(c=>seen.has(c)),'coverage');
  return seen.size;
}
// Capture immutable trading evidence once. Never reconstruct old reports with newer prices.
export function snapshot(input,universe,latest=read('integrated/latest.json')){
  check(latest.complete===true&&!latest.provisional&&!latest.stale&&!latest.errors?.length&&latest.date===universe.until,'market');
  const members=new Map(universe.rows.map(x=>[x.code,x])),calendar=new Set(),raw=new Map();
  for(const row of universe.rows){
    const bars=row.raw||{};
    raw.set(row.code,bars);
    for(const d of Object.keys(bars))if(d<=latest.date)calendar.add(d);
  }
  const days=[...calendar].sort().slice(-6);
  check(days.at(-1)===latest.date,'stale');
  const doc={...structuredClone(input),days};
  for(const g of doc.groups)for(const x of g.rows){
    const member=members.get(x.code);check(member,x.code);
    x.name=member.name;x.first=member.first?.day||null;
    x.series=days.map(day=>{
      const b=raw.get(x.code)[day];
      if(!b||b.warning||!(b.close>=b.low&&b.close<=b.high))return null;
      const triple=[b.close,b.volume,b.value];
      return triple.every(n=>Number.isSafeInteger(n)&&n>0)?triple:null;
    });
  }
  validate(doc,doc.date+'-'+doc.session,[...members.keys()]);
  return doc;
}
export function publishRoles(out='_site'){
  const dir=out+'/role-history';
  mkdirSync(dir,{recursive:true});
  const index=[];
  for(const file of readdirSync('role-history').filter(f=>f.endsWith('.json')).sort().reverse()){
    const doc=read('role-history/'+file),key=file.slice(0,-5);
    const count=validate(doc,key);
    index.push({key,count,date:doc.date,session:doc.session,until:doc.days.at(-1)});
    copyFileSync('role-history/'+file,dir+'/'+file);
  }
  writeFileSync(dir+'/index.json',JSON.stringify(index));
  copyFileSync('leader-roles.html',out+'/leader-roles.html');
}
if(process.argv[1]?.endsWith('/leader_roles.mjs')){
  const {build}=await import('./leader_issues.mjs');
  const data=build();
  for(const x of data.rows){
    const file='integrated/box-history/'+x.code+'.json';
    try{x.raw=read(file).raw}catch(err){if(err.code!=='ENOENT')throw err}
  }
  const doc=snapshot(read(process.argv[2]),data);
  const file='role-history/'+doc.date+'-'+doc.session+'.json';
  writeFileSync(file,JSON.stringify(doc,null,2)+'\n',{flag:'wx'});
  console.log(file,data.rows.length);
}
