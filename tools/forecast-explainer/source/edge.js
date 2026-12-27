const {E,cfgOf}=require('./t.js');
let ok=0,no=0;const t=(name,csv,f,more)=>{let r;try{const T=E.parseCSV(csv),{g,cfg}=cfgOf(T);Object.assign(cfg,more);const R=E.run(T,cfg);let bad=0;R.fc.forEach((a,i)=>a.forEach((v,t)=>{if(R.on[i][t]&&R.base[i][t]+R.val.reduce((s,p)=>s+p[i][t],0)!==v)bad++}));r={R,bad,tot:R.fc.flat().reduce((a,b)=>a+(b||0),0)/R.unit,finite:JSON.stringify([R.fc,R.base,R.val]).indexOf('null')<0}}catch(e){r={msg:e.friendly?e.message:'CRASH '+e.stack}}
 let p;try{p=f(r)}catch(e){p=false}p?ok++:no++;console.log(p?'ok  ':'FAIL',name,r.msg?String(r.msg).slice(0,160):`${r.R.freq} items ${r.R.items.length} link ${r.R.link} bad ${r.bad} tot ${r.tot.toFixed(1)} ${r.R.parts.map(p=>p.name)}`,p?'':r.R?r.R.notes.map(n=>n.t).join(' / '):'')};
const D=(n,s,st=7)=>Array.from({length:n},(_,i)=>{const d=new Date(Date.UTC(2023,0,2)+i*st*864e5);return s?s(d):d.toISOString().slice(0,10)});
const rows=(ds,items,o={})=>{let k=0,rn=()=>((k=(k*1103515245+12345)%2147483648)/2147483648),out=[],sum=0;for(const it of items)ds.forEach((d,i)=>{const s=+(20*Math.sin(i/8)).toFixed(2),dc=rn()<.2?20:0,p=dc?+(30+rn()*5).toFixed(2):-2,f=+(100+s+p).toFixed(2);sum+=f;out.push([d,it,Math.round(f+rn()*8-4),f,100,dc,p,i%52,s])});return{h:['date','item','actual','forecast','base_value','discount','shap_discount','week','shap_week'],out,sum}};
const csv=(r,sep=',',m=x=>x)=>[r.h,...r.out].map(a=>a.map(x=>typeof x==='number'?m(String(x)):x).join(sep)).join('\n');
const near=(a,b)=>Math.abs(a-b)<b*.0005+1;
let r=rows(D(120),['A','B']);
t('plain',csv(r),x=>!x.bad&&x.finite&&near(x.tot,r.sum)&&x.R.link==='sum');
t('semicolon, decimal comma',csv(r,';',x=>x.replace('.',',')),x=>!x.bad&&near(x.tot,r.sum));
t('tab, BOM, CRLF','\ufeff'+csv(r,'\t').replace(/\n/g,'\r\n')+'\r\n\r\n',x=>!x.bad&&near(x.tot,r.sum));
t('dd/mm/yyyy',csv(rows(D(120,d=>`${d.getUTCDate()}/${d.getUTCMonth()+1}/${d.getUTCFullYear()}`),['A'])),x=>!x.bad&&x.R.freq);
t('row number column',csv({h:['Unnamed: 0',...r.h],out:r.out.map((a,i)=>[i,...a])}),x=>!x.bad&&x.R.items.length===2&&near(x.tot,r.sum));
t('daily',csv(rows(D(500,null,1),['A','B'])),x=>!x.bad&&x.finite);
const mo=Array.from({length:40},(_,i)=>new Date(Date.UTC(2022,i,1)).toISOString().slice(0,10)),m=rows(mo,['A','B']);
t('monthly',csv(m),x=>!x.bad&&near(x.tot,m.sum));
t('single series',csv({h:r.h.filter((_,i)=>i!==1),out:r.out.slice(0,120).map(a=>a.filter((_,i)=>i!==1))}),x=>!x.bad&&x.R.items.length===1);
t('uneven items',csv({h:r.h,out:r.out.filter((a,i)=>i<120||i>170)}),x=>!x.bad&&x.finite);
t('gaps in dates',csv({h:r.h,out:r.out.filter((a,i)=>i%9!==4)}),x=>!x.bad&&x.finite);
t('blank actuals at end',csv({h:r.h,out:r.out.map((a,i)=>i%120>110?a.map((x,j)=>j===2?'':x):a)}),x=>!x.bad&&x.R.mode==='next');
t('blank contributions',csv({h:r.h,out:r.out.map((a,i)=>i%30===5?a.map((x,j)=>j===8?'':x):a)}),x=>!x.bad&&x.finite&&x.R.link==='sum'&&x.R.parts.some(p=>p.kind==='gap')&&x.R.notes.some(n=>n.bad));
t('gap in 2 rows only',csv({h:r.h,out:r.out.map((a,i)=>i<2?a.map((x,j)=>j===8?40:x):a)}),x=>!x.bad&&x.R.link==='sum'&&x.R.parts.some(p=>p.kind==='gap')&&x.R.notes.some(n=>/all but 2/.test(n.t)));
t('blank forecasts in history',csv({h:r.h,out:r.out.map((a,i)=>i%120<20?a.map((x,j)=>j===3||j===6||j===8||j===4?'':x):a)}),x=>!x.bad&&x.finite);
t('one date only',csv({h:r.h,out:[r.out[0],r.out[120]]}),x=>x.msg?!/CRASH/.test(x.msg):!x.bad);
t('duplicate rows',csv({h:r.h,out:[...r.out,...r.out]}),x=>!x.bad&&x.R.notes.some(n=>n.bad&&/repeated/.test(n.t)));
t('all zero driver',csv({h:[...r.h,'shap_zero'],out:r.out.map(a=>[...a,0])}),x=>!x.bad&&x.finite);
t('quoted names',csv({h:r.h,out:r.out.map(a=>[a[0],'"Tub, ""big"" <b>"',...a.slice(2)]).slice(0,120)}),x=>!x.bad&&x.R.items.length===1);
t('negative forecasts',csv({h:r.h,out:r.out.map(a=>[a[0],a[1],a[2]-150,+(a[3]-150).toFixed(2),-50,...a.slice(5)])}),x=>!x.bad&&x.finite);
t('tiny units',csv({h:r.h,out:r.out.map(a=>a.map((x,j)=>[2,3,4,6,8].includes(j)?+(x/1000).toFixed(5):x))}),x=>!x.bad&&Math.abs(x.tot-r.sum/1000)<.3);
t('empty file','',x=>x.msg&&!/CRASH/.test(x.msg));
t('header only',r.h.join(','),x=>x.msg&&!/CRASH/.test(x.msg));
t('no date',csv({h:r.h.slice(1),out:r.out.map(a=>a.slice(1))}),x=>x.msg&&!/CRASH/.test(x.msg));
t('no breakdown',csv({h:r.h.slice(0,4),out:r.out.map(a=>a.slice(0,4))}),x=>x.msg&&!/CRASH/.test(x.msg));
// past sales without a forecast, in the same file or a separate one
const all=(R)=>R.actAll.flat().reduce((a,b)=>a+(b||0),0)/R.unit,cut=(q)=>q.out.filter((a,i)=>i%120>=107),old=(q)=>q.out.filter((a,i)=>i%120<107),sumA=(q)=>q.reduce((a,x)=>a+x[2],0);
t('past sales in the same file',csv({h:r.h,out:r.out.map((a,i)=>i%120<107?a.map((x,j)=>j===3||j===4||j===6||j===8?'':x):a)}),x=>!x.bad&&x.finite&&x.R.fc[0].length===120&&near(all(x.R),sumA(r.out))&&x.R.H===13);
const two=(name,H,f,q=r)=>t(name,csv({h:q.h.filter((_,j)=>j!==2),out:cut(q).map(a=>a.filter((_,j)=>j!==2))}),f,{hist:{T:E.parseCSV(H),date:0,actual:2}});
const H=(rows,h='date,item,sold')=>[h,...rows.map(a=>a.slice(0,3).join(','))].join('\n');
two('past sales in a second file',H(old(r)),x=>!x.bad&&x.finite&&x.R.fc[0].length===120&&near(all(x.R),sumA(old(r)))&&x.R.H===13&&x.R.mode==='noact');
two('second file, names in another case',H(old(r)).toLowerCase(),x=>!x.bad&&near(all(x.R),sumA(old(r))));
two('second file with other items',H([...old(r),...old(r).map(a=>[a[0],'Z',a[2]])]),x=>!x.bad&&near(all(x.R),sumA(old(r)))&&x.R.notes.some(n=>/no forecast and were left out/.test(n.t)));
two('second file missing one item',H(old(r).filter(a=>a[1]==='A')),x=>!x.bad&&x.R.notes.some(n=>n.bad&&/1 of 2 items/.test(n.t)));
two('second file covers the forecast too',H(r.out),x=>!x.bad&&x.R.mode==='test'&&x.R.act.flat().filter(v=>v!==null).length===26);
two('second file without the item column',H(old(r),'date,sku,sold'),x=>/no column called/.test(x.msg));
two('second file, no matching names',H(old(r).map(a=>[a[0],'x'+a[1],a[2]])),x=>/None of the items/.test(x.msg));
{const d=D(749,null,1),day=['A','B'].flatMap(i=>d.map(x=>[x,i,10]));two('daily second file, weekly forecasts',H(day),x=>!x.bad&&x.R.actAll[0].filter(v=>v!==null).every(v=>v===70*x.R.unit))}
two('monthly second file, weekly forecasts',H(m.out),x=>/less detailed/.test(x.msg));
// lowest and highest forecast per driver
{const lh=(f,g)=>csv({h:[...r.h,'low_discount','high_discount'],out:r.out.map(a=>[...a,f(a[3]),g(a[3])])}),F=x=>x.R.feats.find(f=>f.name==='discount');
t('lowest and highest columns',lh(v=>(v-5).toFixed(2),v=>(v+30).toFixed(2)),x=>!x.bad&&F(x).low&&F(x).low[0].every((v,q)=>v<x.R.fc[0][q]&&F(x).high[0][q]>v)&&!x.R.notes.some(n=>n.bad)&&x.R.parts.length===2);
t('lowest and highest the wrong way round',lh(v=>(v+30).toFixed(2),v=>(v-5).toFixed(2)),x=>F(x).low[0].every((v,q)=>v<F(x).high[0][q]));
t('lowest and highest in other units',lh(()=>0.1,()=>0.9),x=>!x.bad&&x.R.notes.some(n=>n.bad&&/don't contain/.test(n.t)));
t('lowest and highest partly blank',lh(v=>v>100?'':v-5,v=>v+30),x=>!x.bad&&F(x).low[0].some(v=>v===null)&&F(x).low[0].some(v=>v!==null));
t('a driver really called low price',csv({h:[...r.h.slice(0,5),'low_price','shap_low_price','price','shap_price'],out:r.out}),x=>!x.bad&&x.R.feats.length===2&&x.R.feats.every(f=>!f.low&&f.raw));}
console.log(ok,'ok',no,'failed');
