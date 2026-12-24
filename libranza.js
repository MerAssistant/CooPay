const ALT=new Set(window.ALTCC||[]); // créditos que usan 14040503 / 16550603 / 27209501
const esNom=(x,k)=>x.tipo.startsWith(k);
function leerGob(wb){const rows=XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]],{header:1});let periodo='';const reg=[];
for(const r of rows){const v=(r||[]).filter(c=>c!==''&&c!=null);if(S(v[0]).startsWith('Codigo de la'))periodo=S(v[1]);if(v.length===3&&typeof v[0]==='number'&&typeof v[2]==='number')reg.push({cc:S(v[0]),nom:S(v[1]),val:v[2]})}
if(!reg.length)throw Error('No encontré descuentos en el archivo de Gobernación.');return{periodo,reg}}
function leerFomagTexto(lineas){const reg=[];let total=0,periodo='';
for(const l of lineas){const t=l.match(/Total:\s*([\d,]+)/),p=l.match(/FECHA NOMINA\s+(\d{8})/),m=l.match(/^\s*([\d,]{6,})\s+(\D.*?)\s+(\S+)\s+([\d,]+)\s*$/);if(t)total=N(t[1].replace(/,/g,''));if(p)periodo=p[1];
if(m){const cc=m[1].replace(/,/g,'');if(N(cc)>1e6)reg.push({cc,nom:m[2].trim(),doc:m[3],val:N(m[4].replace(/,/g,''))})}}
if(!reg.length)throw Error('No pude leer registros en el PDF. Si es una imagen, necesita OCR.');
if(total&&sum(reg,r=>r.val)!==total)throw Error(`La suma leída (${f(sum(reg,r=>r.val))}) no coincide con el total del PDF (${f(total)}).`);return{periodo,reg}}
async function leerFomag(file){pdfjsLib.GlobalWorkerOptions.workerSrc='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
const pdf=await pdfjsLib.getDocument({data:await file.arrayBuffer()}).promise,lineas=[];
for(let i=1;i<=pdf.numPages;i++){const items=(await(await pdf.getPage(i)).getTextContent()).items.filter(t=>t.str.trim()),filas={};
for(const t of items){const y=Math.round(t.transform[5]/3);(filas[y]||(filas[y]=[])).push(t)}
for(const y of Object.keys(filas).sort((a,b)=>b-a))lineas.push(filas[y].sort((a,b)=>a.transform[4]-b.transform[4]).map(t=>t.str).join(' '))}
return leerFomagTexto(lineas)}

function procLib(base,D,asig,marcas,corte){const L=base.map(x=>({...x,ab:0,ai:0,rev:0,gob:0,fom:0,nomina:[]})),al=[],rein=[],aportes=[],by={};
for(const x of L)(by[x.cc]||(by[x.cc]=[])).push(x);
const add=(cc,nom,tipo,det,extra)=>al.push({cc,nom,tipo,det,...extra});
function aplicar(x,val,campo){const interes=Math.max(0,Math.round((x.cuota*x.n-x.cred)/x.n)),saldo=Math.round(x.sk-x.ab+x.si-x.ai-x.rev),usar=Math.min(val,Math.max(0,saldo));
if(val-usar>TOL)rein.push({cc:x.cc,nom:x.nom,valor:val-usar,origen:campo==='gob'?'Gobernación':'FOMAG'});if(usar<=0)return;
let ai=Math.min(usar,interes,Math.round(Math.max(0,x.si-x.ai-x.rev))),ab=Math.min(usar-ai,Math.round(x.sk-x.ab));ai=usar-ab;x.ab+=ab;x.ai+=ai;x[campo]+=usar;x.nomina.push({campo,ab,ai})}
for(const[campo,pref,src]of[['gob','GOB',D.gob],['fom','FOM',D.fom]]){if(!src)continue;const per={};
for(const[i,r]of src.reg.entries()){const G=(by[r.cc]||[]).filter(x=>esNom(x,pref));
if(campo==='fom'){const cuadra=G.some(x=>Math.abs(x.cuota-r.val)<=TOL)||(G.length&&Math.abs(sum(G,x=>x.cuota)-r.val)<=TOL);
if(!(marcas[i]??cuadra)){aportes.push({...r,i,conCredito:!!G.length});continue}}
(per[r.cc]||(per[r.cc]={val:0,nom:r.nom})).val+=r.val}
for(const cc in per){const{val,nom}=per[cc],G=(by[cc]||[]).filter(x=>esNom(x,pref)),tot=sum(G,x=>x.cuota);
if(!G.length){add(cc,nom,'Descuento sin crédito',`${f(val)} sin crédito con este pagador.`);rein.push({cc,nom,valor:val,origen:pref==='GOB'?'Gobernación':'FOMAG'});continue}
if(Math.abs(val-tot)<=TOL)G.forEach(x=>aplicar(x,x.cuota,campo));
else{const uno=G.filter(x=>Math.abs(x.cuota-val)<=TOL),el=asig['L'+campo+cc],dest=G.length===1?G[0]:el!==undefined?G[el]:uno.length===1?uno[0]:null;
add(cc,nom,val<tot?'Descuento menor a las cuotas':'Descuento mayor a las cuotas',`Descontado ${f(val)}, esperado ${f(tot)}.`,G.length>1?{key:'L'+campo+cc,sel:G.indexOf(dest),op:G.map(x=>'cuota '+f(x.cuota))}:{});
if(dest)aplicar(dest,val,campo)}}
for(const x of L)if(esNom(x,pref)&&x.sk+x.si>100&&!per[x.cc])add(x.cc,x.nom,'Sin descuento de nómina',`Cuota ${f(x.cuota)} (${x.tipo}).`)}
if(D.fm){const notas=new Set(D.fm.filter(r=>S(r.Cuenta)==='165005'&&N(r['Débitos'])>0).map(r=>S(r['No. docum.']))),dir={},reg={};
for(const r of D.fm){const c=S(r.Cuenta),cc=S(r.Tercero),cr=N(r['Créditos']),cap=c==='14110501'||c==='14040503';if(!by[cc]){if(cap&&N(r['Débitos'])>0)add(cc,S(r['Nombre tercero']),'Desembolso nuevo',`${f(N(r['Débitos']))}. Falta agregarlo a la cartera.`);continue}
if(cap&&N(r['Débitos'])>0)add(cc,by[cc][0].nom,'Desembolso nuevo',`${f(N(r['Débitos']))}. Falta agregarlo a la cartera.`);
if(notas.has(S(r['No. docum.']))){if(cap)reg[cc]=(reg[cc]||0)+cr;continue}
const k=cap?'cap':/^4150100[18]$/.test(c)?'int':/^(16551801|16550603)$/.test(c)?'d16':null;if(k&&cr){const d=dir[cc]||(dir[cc]={cap:0,int:0,d16:0});d[k]+=cr}}
for(const cc in dir){const d=dir[cc],G=by[cc],el=asig['Lpago'+cc],x=G.length===1?G[0]:G[el];
if(!x){add(cc,G[0].nom,'Elegir crédito del pago directo',`Capital ${f(d.cap)}, interés ${f(d.int)}.`,{key:'Lpago'+cc,op:G.map(y=>'cuota '+f(y.cuota))});continue}
const conNom=x.gob+x.fom;x.ab+=d.cap;x.ai+=d.int;x.rev+=Math.max(0,d.d16-d.int);
add(cc,x.nom,conNom?'Pago directo además de nómina':'Pago directo',`Capital ${f(d.cap)}, interés ${f(d.int)}.`);
if(x.sk-x.ab<-TOL)rein.push({cc,nom:x.nom,valor:x.ab-x.sk,origen:'Pago mayor que el saldo'})}
for(const cc in reg){const mio=sum(by[cc],x=>sum(x.nomina,n=>n.ab));if(mio&&Math.abs(mio-reg[cc])>TOL)add(cc,by[cc][0].nom,'Registro contable distinto',`Capital en la app ${f(mio)}, en contabilidad ${f(reg[cc])}.`)}}
const hay=D.gob||D.fom||D.fm;
for(const x of L){x.sk0=x.sk;x.si0=x.si;x.sk=Math.max(0,x.sk-x.ab);x.si=Math.max(0,x.si-x.ai-x.rev);
if(hay){const debe=Math.ceil(-0.01+exigibles(x,corte)-(x.cuota*x.n-x.sk-x.si)/x.cuota);x.estado=x.sk+x.si<=100?'PAGADO':debe>0?`DEBE ${debe} CUOTA${debe>1?'S':''}`:'AL DIA'}}
return{L,al,rein,aportes}}

function asiento(L,campo,fecha,nota){const g=campo==='gob',cap=[],ing=[],dif=[],cau=[];let tc=0,ti=0;
const mes=new Date(fecha+'T12:00:00').toLocaleDateString('es-CO',{month:'long',year:'numeric'}).toUpperCase(),fila=(cta,det,d,c,cc)=>[cta,'',det,d,c,'',cc,fecha,nota];
for(const x of L){const n=x.nomina.filter(y=>y.campo===campo),ab=sum(n,y=>y.ab),ai=sum(n,y=>y.ai),a=ALT.has(x.cc),cc=N(x.cc);tc+=ab;ti+=ai;
if(ab)cap.push(fila(a?14040503:14110501,'VALOR ABONO A CAPITAL MES '+mes,'',ab,cc));
if(ai){ing.push(fila(g?41501001:41501008,'VR.INTERES REC '+mes+' POR DES NOMINA','',ai,cc));dif.push(fila(a?27209501:27302001,'VR AMORTIZ.INTERESES '+mes,ai,'',cc));cau.push(fila(a?16550603:16551801,'VR AMORTIZ.INTERESES '+mes,'',ai,cc))}}
const tot=tc+ti+ti;return[['CUENTA','','DETALLE','DEBITO','CREDITO','','CEDULA','FECHA','NOTA'],fila(165005,'',tc+ti,'',''),...cap,...ing,...dif,...cau,['','','TOTALES',tc+ti+ti,tc+ti+ti,'','','','']]}
function llenarLib(xml,L){for(const x of L){const v={9:x.sk0,10:x.si0,11:x.sk0+x.si0,12:0,13:0,14:0,15:x.ab,16:x.ai,17:x.ab+x.ai,18:x.gob,19:x.fom,21:x.rev,22:x.sk,23:x.si,24:x.sk+x.si,30:x.estado};for(const c in v)xml=poner(xml,col(+c)+x.row,v[c])}return xml}
