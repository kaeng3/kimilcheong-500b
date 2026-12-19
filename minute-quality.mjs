// Independent consumer validation, matching minute_quality.py.
function minute(t){
  if(typeof t!=='string'||!/^[0-9]{6}$/.test(t))return null;
  const h=+t.slice(0,2),m=+t.slice(2,4),s=+t.slice(4);
  return h<24&&m<60&&s===0?h*60+m:null;
}
const int=(v,min=0)=>Number.isSafeInteger(v)&&v>=min;
export function minuteEligible(obj,code,date,daily){
  const c=obj?.coverage,bars=obj?.bars;
  if(!c||!Array.isArray(bars)||!bars.length||!daily||
    obj.code!==code||obj.date!==date||typeof obj.source!=='string'||!(obj.source.startsWith('KIS UN')||(obj.source==='KIS J+NX / UN daily reconciliation'&&int(obj.venueMinutes?.NX,1))||(obj.source==='KIS J extended / UN daily reconciliation'&&bars.some(b=>minute(b?.time)>=960)))||
    obj.probe!==false||obj.status!=='reconciled'||c.closeMatches!==true||
    !['close','volume','value'].every(k=>int(daily[k],1))||obj.close!==daily.close)return false;
  const n=c.minutes,first=minute(c.first),last=minute(c.last);
  if(!int(n,5)||first===null||last===null||first<480||last>1200||first>last||n>last-first+1)return false;
  let volume=0,value=0,count=0,estimated=0,prev=-1;
  for(const b of bars){
    if(!b||typeof b!=='object')return false;
    const t=minute(b.time);
    if(t===null||t%5||t<=prev||t<Math.floor(first/5)*5||t>Math.floor(last/5)*5)return false;
    if(!['open','high','low','close','minutes'].every(k=>int(b[k],1))||
       !['volume','value','estimatedMinutes'].every(k=>int(b[k])))return false;
    if(!(b.low<=Math.min(b.open,b.close)&&Math.max(b.open,b.close)<=b.high&&
      b.low*b.volume<=b.value&&b.value<=b.high*b.volume&&b.estimatedMinutes<=b.minutes&&
      b.minutes<=Math.min(t+4,last)-Math.max(t,first)+1))return false;
    prev=t;volume+=b.volume;value+=b.value;count+=b.minutes;estimated+=b.estimatedMinutes;
  }
  if(minute(bars[0].time)!==Math.floor(first/5)*5||prev!==Math.floor(last/5)*5||
     bars.at(-1).close!==daily.close||count!==n||c.estimatedMinutes!==estimated)return false;
  if(bars[0].open!==daily.open||Math.max(...bars.map(b=>b.high))!==daily.high||Math.min(...bars.map(b=>b.low))!==daily.low)return false;
  return [['volumeRatio',volume,daily.volume,.005],['valueRatio',value,daily.value,.01]].every(([k,total,denom,tol])=>
    Number.isFinite(c[k])&&Math.abs(c[k]-1)<=tol&&Math.abs(total/denom-1)<=tol&&Math.abs(c[k]-total/denom)<=1e-9);
}
