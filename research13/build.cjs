const fs=require('fs'),{rolling5,boxPrices}=new Function(fs.readFileSync('original.js','utf8')+';return {rolling5,boxPrices}')()
let data={},out=['code,date,side,level,fail,react,prior,standard']
for(let l of fs.readFileSync('daily.csv','utf8').trim().split(/\r?\n/).slice(1)){
 let [c,t,...x]=l.split(',');(data[c]??=[]).push([t,...x.map(Number)])
}
let dates=[...new Set(Object.values(data).flat().map(x=>x[0]))].sort()
for(let [code,a] of Object.entries(data)){
 a.sort((a,b)=>a[0].localeCompare(b[0]))
 for(let i=2;i<a.length;i++){
 let b=a.slice(Math.max(0,i-100),i),c=b.at(-1)[4],[day,o,h,l,k,v]=a[i],n=Math.min(60,i),anchor=rolling5(b)?.[0]
 if(!anchor||dates[dates.indexOf(day)-n]!==b.at(-n)[0]||b.slice(-n).some(x=>!x[5])||!v||Math.abs(k/c-1)>.3001)continue
 let p=boxPrices(anchor)
 for(let [side,y,s] of [['S',p.filter(x=>x<c).at(-1),1],['R',p.find(x=>x>c),-1]]){
 if(!y||s*(o-y)<0||l>y||h<y)continue
 out.push([code,day,side,y,+(s*(k-y)*100<=-y),+(s*(k-y)*100>=y),i,+(i>=60)].join(','))
 }
 }
}
fs.writeFileSync('extended.csv',out.join('\n'))
