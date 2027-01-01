const fs=require('fs'),vm=require('vm'),A=require('assert');
process.chdir('_site/market31');
const [seed,f]=JSON.parse(require('zlib').gunzipSync(fs.readFileSync('market.bin')));
eval(fs.readFileSync('join.js','utf8')+';global.join=combine30');
for(let i=0;i<2;i++){
 if(i){f.markets.KRX.date='2099-01-01';for(const x of Object.values(f.markets.KRX.items))x.bars.at(-1)[0]=f.markets.KRX.date}
 const live=join(structuredClone(seed),f);
 let stub=()=>new Proxy(function(){},{get:(t,k)=>k in t?t[k]:k===Symbol.toPrimitive?()=>'':k==='classList'?stub():k==='open'?false:stub(),apply:()=>stub()})
 let dict={},el=k=>dict[k]??=(stub());
 let ctx={console,document:{getElementById:el,querySelector:s=>s==='.pick.on'?null:el(s),querySelectorAll:()=>[],body:stub(),documentElement:stub(),addEventListener(){}},history:{state:null,replaceState(){},pushState(){}},location:{hash:''},innerWidth:390,innerHeight:820,scrollTo(){},localStorage:{getItem(){return null},setItem(){}},addEventListener(){},setTimeout(){},requestAnimationFrame(){},matchMedia:()=>({matches:false,addEventListener(){}})};
 ctx.window=ctx;vm.createContext(ctx);let run=s=>vm.runInContext(s,ctx,{displayErrors:false});
ctx.live=live;ctx.location.hash='#r';vm.runInContext(fs.readFileSync('ui.js','utf8'),ctx);
run("changeMarket5('KRX')");A.equal(run('dt'),f.markets.KRX.date);run("changeMarket5('UN')");
for(let t of ['r','a','leaders','u','c','b','u']){
 run('openTab5("'+t+'")');let h=el('view').innerHTML;console.log(t,h.length,h.match(/.{0,20}(NaN|undefined).{0,20}/)?.[0]||'');A(h.length>100)
}
run("openTab5('a');L04.archive18(true)");A(!el('view').innerHTML.includes('NaN'));run("openTab5('u')");
run("select26('263860')");A(el('view').innerHTML.includes('기업 기본정보'));A.equal(run('asof29'),f.date);A.equal(run('dt'),f.date);console.log(run('counts29'))
}
