
const LIN={'COOPRO ESMERALDA':['1412050101','16553201','41501002'],'COOPRO ARAUQUITA':['1412050102','16553202','41501003'],'COOPROHOGAR':['1412050103','16553203','41501005'],'UNIVERSITARIOS':['1412050105','16553205','41501007']};
const N=v=>typeof v==='number'?v:Number(v)||0,S=v=>String(v??'').trim(),R=Math.round,TOL=2,sum=(a,f)=>a.reduce((t,x)=>t+f(x),0);
function base(hojas){const L=[];for(const l in LIN){const rows=hojas[l]||[],h=rows.findIndex(r=>r&&S(r[2])==='C.C.');if(h<0)throw Error('No encuentro la hoja '+l);
for(const[i,r]of rows.entries()){if(i<=h||!r)continue;if(!N(r[2])||!N(r[6]))continue;L.push({lin:l,cc:S(r[2]),nom:S(r[3]),fecha:r[4],cred:N(r[5]),cuota:N(r[6]),n:N(r[7]),ref:S(r[8]),row:i+1,sk:N(r[20]),si:N(r[21]),ab:0,ai:0,rev:0})}}return L}
const col=n=>(n>25?'A':'')+String.fromCharCode(65+n%26);
function poner(xml,ref,v){return xml.replace(new RegExp('<c r="'+ref+'"([^>]*?)(/>|>[\\s\\S]*?</c>)'),(m,at)=>{at=at.replace(/ t="[^"]*"/,'');return typeof v==='number'?`<c r="${ref}"${at}><v>${v}</v></c>`:`<c r="${ref}"${at} t="inlineStr"><is><t>${v}</t></is></c>`})}
function llenar(xml,L,corte){for(const x of L){const pag=(x.cuota*x.n-x.sk-x.si)/x.cuota,ex=exigibles(x,corte),debe=Math.max(0,Math.ceil(ex-pag-0.01)),mora=(ex-pag)*x.cuota>100;
const v={9:x.sk+x.ab,10:x.si+x.ai+x.rev,11:x.sk+x.si+x.ab+x.ai+x.rev,12:0,13:0,14:0,15:x.ab,16:x.ai,17:x.ab+x.ai,18:0,19:x.rev,20:x.sk,21:x.si,22:x.sk+x.si,26:Math.floor((x.ab+x.ai)/x.cuota),28:x.sk+x.si<=100?'PAGADO':mora?`DEBE ${Math.max(1,debe)} CUOTA${debe>1?'S':''}`:'AL DIA',31:ex,32:pag,33:x.n-pag};
for(const c in v)xml=poner(xml,col(+c)+x.row,v[c])}return xml}
function tabla(rows){const h=rows[0].map(S);return rows.slice(1).map(r=>Object.fromEntries(h.map((k,i)=>[k,r[i]])))}
function sumas(mov){const m={};for(const r of mov){const k=S(r.Tercero)+'|'+S(r.Cuenta),a=m[k]||(m[k]={c:0,d:0,nom:S(r['Nombre tercero']),doc:S(r['No. docum.'])});a.c+=N(r['Créditos']);a.d+=N(r['Débitos'])}return m}
function procesar(base,mov,saldos,asig){const L=base.map(x=>({...x})),m=sumas(mov),al=[],g={};for(const x of L)(g[x.cc+'|'+x.lin]||(g[x.cc+'|'+x.lin]=[])).push(x);
const claves=new Set(Object.keys(g));for(const k in m){const[cc,cta]=k.split('|');for(const l in LIN)if(LIN[l].includes(cta))claves.add(cc+'|'+l)}
for(const key of claves){const[cc,l]=key.split('|'),[ck,c16,c41]=LIN[l],v=c=>m[cc+'|'+c]||{c:0,d:0},cap=v(ck).c,int=v(c41).c,d16=v(c16).c,G=g[key]||[],nom=G[0]?.nom||(v(ck).nom||v(c41).nom||v(c16).nom);
const add=(tipo,det,extra)=>al.push({lin:l,cc,nom,tipo,det,...extra});
if(v(ck).d>0)add('Posible desembolso nuevo',`Débito en capital por ${f(v(ck).d)} (doc. ${v(ck).doc}). Falta agregarlo a la cartera.`);
if(!(cap||int||d16))continue;
if(!G.length){const otras=L.filter(x=>x.cc===cc).map(x=>x.lin+' cuota '+f(x.cuota));add('Abono sin crédito en la línea',`Capital ${f(cap)}, interés ${f(int)}. ${otras.length?'Tiene: '+otras.join('; '):'No aparece en estas carteras.'}`);continue}
if(int-d16>TOL)add('Interés en 41 mayor que en 16',`41: ${f(int)} / 16: ${f(d16)}`);
const rev=Math.max(0,d16-int);let dest=G;
if(G.length>1){const tot=cap+int,ok=Math.abs(tot-sum(G,x=>x.cuota))<=TOL,el=asig[key];
if(el!==undefined&&G[el])dest=[G[el]];else if(!ok){add('Elegir crédito',`Recibido ${f(tot)}; no coincide con la suma de cuotas ${f(sum(G,x=>x.cuota))}. Sin aplicar.`,{key,op:G.map(x=>`${x.ref||'sin ref.'} (cuota ${f(x.cuota)})`)});continue}}
else if(Math.abs(cap+int-G[0].cuota)>TOL)add(cap+int<G[0].cuota?'Pago inferior a la cuota':'Pago superior a la cuota',`Recibido ${f(cap+int)}, cuota ${f(G[0].cuota)}`);
const tk=x=>x.cred/x.n,ti=x=>Math.max(0,(x.cuota*x.n-x.cred)/x.n),pk=x=>tk(x)/sum(dest,tk),sti=sum(dest,ti);
for(const x of dest){const pi=sti?ti(x)/sti:pk(x);x.ab=cap*pk(x);x.ai=int*pi;x.rev=rev*pi}
const ie=sum(dest,ti);if(int&&int<ie-TOL&&!rev)add('Interés incompleto',`Recibido ${f(int)}, esperado ${f(ie)}`)}
for(const x of L){x.sk-=x.ab;x.si-=x.ai+x.rev;if(x.sk<-TOL)al.push({lin:x.lin,cc:x.cc,nom:x.nom,tipo:'Capital abonado mayor que el saldo',det:f(-x.sk)})}
if(saldos){const s={};for(const r of saldos){const k=S(r.Tercero)+'|'+S(r.Cuenta);s[k]=(s[k]||0)+N(r['Saldo actual'])}
for(const k in g){const[cc,l]=k.split('|');[['capital','sk',0],['interés','si',1]].forEach(([n,p,i])=>{const c=sum(g[k],x=>x[p]),b=s[cc+'|'+LIN[l][i]]||0;if(Math.abs(c-b)>TOL)al.push({lin:l,cc,nom:g[k][0].nom,tipo:'Saldo de '+n+' no cuadra',det:`Cartera ${f(c)}, contabilidad ${f(b)}`})})}}
return{L,al}}
function f(v){return R(v).toLocaleString('es-CO')}
function exigibles(x,corte){const d=new Date(x.fecha);if(isNaN(d))return 0;const c=new Date(corte+'T00:00:00Z');let m=(c.getUTCFullYear()-d.getUTCFullYear())*12+c.getUTCMonth()-d.getUTCMonth();if(c.getUTCDate()<d.getUTCDate())m--;return Math.max(0,Math.min(x.n,m))}
function deudores(L,corte,post){const D={};for(const x of L){const pag=(x.cuota*x.n-x.sk-x.si)/x.cuota,debe=Math.min((exigibles(x,corte)-pag)*x.cuota,x.sk+x.si);if(debe<=100)continue;const k=x.cc+'|'+x.lin,d=D[k]||(D[k]={cc:x.cc,nom:x.nom,lin:x.lin,debe:0,cuota:0});d.debe+=debe;d.cuota+=x.cuota}
const m=post?sumas(post):{};return Object.values(D).map(d=>{const[ck,,c41]=LIN[d.lin],pago=(m[d.cc+'|'+ck]?.c||0)+(m[d.cc+'|'+c41]?.c||0),queda=Math.max(0,d.debe-pago);return{...d,cuotas:d.debe/d.cuota,pago,queda,estado:!post?'Debe':queda<=100?'Ya pagó':pago?'Pagó y aún debe':'No ha pagado'}})}
