function roundToStockTick(price) {
  const tick = price < 2000 ? 1 : price < 5000 ? 5 : price < 20000 ? 10 :
    price < 50000 ? 50 : price < 200000 ? 100 : price < 500000 ? 500 : 1000;
  return Math.max(1, Math.round(price / tick) * tick);
}

function boxPrices(anchor) {
  if (!Number.isFinite(anchor) || anchor <= 0) return [];
  return [...new Set(Array.from({length: 31}, (_, i) => roundToStockTick(anchor * (i + 1) / 16)))];
}
function rolling5(b){
 let ar=b.slice(-100);
 if(ar.length<2)return null;
 if(ar.length<100){let top=ar.reduce((a,t)=>t[2]>a[2]?t:a);return [top[2],top[0],ar.at(-1)[0],true]}
 for(let i=94;i>=5;--i){
   const before=ar.slice(i-5,i).map(t=>t[2]),after=ar.slice(i+1,i+6).map(t=>t[2]),p=ar[i][2];
   if(p>=Math.max(...before)&&p>Math.min(...before)&&p>Math.max(...after))return [p,ar[i][0],ar.at(-1)[0],false]
 }
 return null
}
