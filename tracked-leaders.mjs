import {existsSync, readdirSync, readFileSync} from 'node:fs';

// Add follow-up rows to analysis only. Never reclassify them as today's picks.
export function previousLeaders(root,date,current){
  const dir=root+'leader-history';
  const previous=new Map();
  if(existsSync(dir))for(const file of readdirSync(dir).sort()){
    if(!/^\d{4}-\d\d-\d\d\.json$/.test(file)||file.slice(0,10)>date)continue;
    const snapshot=JSON.parse(readFileSync(dir+'/'+file,'utf8'));
    if(snapshot.date!==file.slice(0,10))throw Error('Leader date mismatch');
    if(snapshot.selectionMode==='automatic')continue;
    for(const row of snapshot.leaders)if(!current.has(row.code))previous.set(row.code,row);
  }
  return [...previous.values()];
}
