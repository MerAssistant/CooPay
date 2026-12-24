const leerLS=k=>{try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}};
const guardar=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){document.getElementById('msg').textContent='No se pudo guardar en este navegador.'}};
const NL=leerLS('nlibranza')||{};
const fd=v=>{const d=new Date(v);return v&&!isNaN(d)?d.toISOString().slice(0,10):''};
const coincide=x=>!buscar||(x.cc+' '+x.nom).toLowerCase().includes(buscar);
const CAB=['Abono capital','Abono interés','Reversión','Pago del mes','Pago mes anterior'];
const hojas={};const hoja=n=>hojas[n]||(hojas[n]=XLSX.utils.sheet_to_json(WB.Sheets[n],{header:1,range:'A1:BB300'}));
// fecha más reciente en que la persona abonó a esas cuentas
const ultimo=(cc,ctas)=>(D.fm||[]).filter(r=>S(r.Tercero)===cc&&ctas.includes(S(r.Cuenta))&&N(r['Créditos'])>0).map(r=>fd(r.Fecha)).sort().pop()||'';
function detalle(r,x,nuevo,iu,im,irev,fecha){const mes=fd(r[im]),ant=fd(r[iu]);
return nuevo?[x.ab,x.ai,x.rev,fecha,mes||ant]:[N(r[15]),N(r[16]),N(r[irev]),mes,ant]}
// Saldo al inicio del mes: sin archivos cargados, el del reporte; con archivos, saldo final más lo abonado
function anterior(r,x,nuevo){if(x.manual&&fd(x.fecha).slice(0,7)===corte.slice(0,7))return[0,0];
return nuevo||x.manual?[x.sk+(x.ab||0),x.si+(x.ai||0)+(x.rev||0)]:[N(r[9]),N(r[10])]}
const COLS=['Cuota','Capital anterior','Interés anterior',...CAB.slice(0,3),'Saldo capital','Saldo interés',...CAB.slice(3),'Estado'];
function celdas(x,n,nuevo,iu,im,irev,fecha,est){const r=hoja(n)[x.row-1]||[],[ab,ai,rev,mes,ant]=detalle(r,x,nuevo,iu,im,irev,fecha);
return[x.cuota,...anterior(r,x,nuevo),ab,ai,rev,x.sk,x.si,mes,ant,est]}
function tablaTot(h,filasT,solo){const pie=h.map((t,i)=>i===0?`TOTAL (${filasT.length})`:(!solo||t===solo)&&filasT.length&&filasT.every(r=>typeof r[i]==='number')?f(sum(filasT,r=>r[i])):'');
return tabla_(h,filasT).replace('</tbody>',`</tbody><tfoot><tr>${pie.map((v,i)=>`<td${i?' class="n"':''} data-l="${h[i]}">${v}</td>`).join('')}</tr></tfoot>`)}
function tablaCoop(d){return tablaTot(['Cédula','Nombre','Línea',...COLS],d.L.filter(ve).map(x=>[x.cc,x.nom,x.lin,...celdas(x,x.lin,!!D.fm,23,25,19,ultimo(x.cc,[LIN[x.lin][0]]),estado(x))]))}
let pagador='';
function tablaLib(){const hay=D.gob||D.fom||D.fm,ver=LIB.filter(x=>coincide(x)&&(!pagador||x.tipo.startsWith(pagador)));
return`<div class="tools"><select id="pag">${[['','Todos los pagadores'],['GOB','Gobernación'],['FOM','FOMAG']].map(([v,t])=>`<option value="${v}" ${v===pagador?'selected':''}>${t}</option>`).join('')}</select></div>`+
tablaTot(['Cédula','Nombre','Pagador',...COLS],ver.map(x=>{const p=x.gob?D.gob.periodo:x.fom?D.fom.periodo:'',nom=p?`${p.slice(0,4)}-${p.slice(4,6)}-${p.slice(6)}`:'';
return[x.cc,x.nom,x.tipo,...celdas(x,'LIBRANZA',!!hay,25,27,21,[nom,ultimo(x.cc,['14110501','14040503'])].sort().pop(),x.estado)]}))}
function vistaDatos(){const todos=[...LIBASE,...BASE].filter(ve),N0=basico()?7:10;
return filtro(true,['LIBRANZA'])+(basico()?'':`<div class="tools"><button id="nuevo">Agregar crédito</button></div>`)+tabla_(['Cédula','Nombre','Línea','Desembolso','Valor crédito','Valor cuota','N° cuotas','Ref.','N° libranza',''].slice(0,N0),todos.map(x=>[x.cc,x.nom,x.lin,fd(x.fecha),x.cred,x.cuota,String(x.n),x.ref,x.lin==='LIBRANZA'?x.nl??NL[x.row]??S((hoja('LIBRANZA')[x.row-1]||[])[40]):'',{html:`<button data-ed="${esc(clave(x))}">Editar</button>`}].slice(0,N0)))}
const CAMPOS=[['cc','Cédula'],['nom','Nombre'],['mes','Mes de desembolso'],['cred','Valor crédito'],['cuota','Valor cuota'],['n','N° cuotas'],['cap','Capital a asegurar'],['ref','Ref.'],['nl','N° libranza'],['pct','Extraprima %']];
function vistaAut(){iniciar();if(basico())return tabla_(['Cédula','Nombre','Mes de desembolso','Valor crédito','Valor cuota','N° cuotas'],AUT.map(a=>[a.cc,a.nom,a.mes||'',N(a.cred),N(a.cuota),S(a.n)]));return`<p>Solo afectan el pago del seguro. Se guardan en este navegador.</p><div class="tools"><button id="add">Agregar autorizado</button></div>`+
tabla_([...CAMPOS.map(c=>c[1]),'Tarifa','Seguro',''],AUT.map((a,i)=>[a.cc,a.nom,a.mes||'',N(a.cred),N(a.cuota),S(a.n),N(a.cap),a.ref||'',a.nl||'',a.pct?a.pct*100+'%':'',a.tar,prima(a.tar,N(a.cap),N(a.pct)),{html:`<button data-ea="${i}">Editar</button> <button data-del="${i}">Quitar</button>`}]))}
function enlazar(){const nv=document.getElementById('nuevo');if(nv)nv.onclick=()=>formulario();
document.querySelectorAll('[data-ed]').forEach(e=>e.onclick=()=>formulario([...LIBASE,...BASE].find(x=>clave(x)===e.dataset.ed)));
document.querySelectorAll('[data-del]').forEach(b=>b.onclick=()=>{if(b.textContent==='Quitar'){b.textContent='¿Seguro?';return}AUT.splice(+b.dataset.del,1);guardar('autorizados',AUT);pintar()});
const pg=document.getElementById('pag');if(pg)pg.onchange=()=>{pagador=pg.value;pintar()};
const add=document.getElementById('add');if(add)add.onclick=()=>formAut();
document.querySelectorAll('[data-ea]').forEach(b=>b.onclick=()=>formAut(+b.dataset.ea))}
function formAut(i){const x=AUT[i],v=x?{...x,pct:x.pct?+(x.pct*100).toFixed(4):''}:{tar:'ESTANDAR'},d=document.createElement('dialog');
d.innerHTML=`<h2>${x?'Editar':'Agregar'} autorizado</h2><div class="campos">${CAMPOS.map(([k,t])=>`<label>${t}${k==='cap'?' (vacío = valor)':''}<input name="${k}" value="${esc(v[k])}"></label>`).join('')}<label>Tarifa<select name="tar">${['ESTANDAR','DIFERENCIAL','NS'].map(o=>`<option ${o===v.tar?'selected':''}>${o}</option>`).join('')}</select></label></div><p role="alert"></p><div class="tools"><button data-ok>Guardar</button><button data-no class="sec">Cancelar</button></div>`;
document.body.append(d);d.showModal();d.onclose=()=>d.remove();d.querySelector('[data-no]').onclick=()=>d.close();
d.querySelector('[data-ok]').onclick=()=>{const a={};d.querySelectorAll('[name]').forEach(e=>a[e.name]=e.value.trim());
for(const k of['cred','cuota','n','cap'])a[k]=N(a[k].replace(/[.$\s]/g,''));a.cap=a.cap||a.cred;a.pct=N(a.pct.replace('%','').replace(',','.'))/100;
if(!a.cc||!a.nom||!(a.cap>0))return d.querySelector('[role=alert]').textContent='Falta cédula, nombre o valor del crédito.';
if(x)AUT[i]=a;else AUT.push(a);guardar('autorizados',AUT);d.close();pintar()}}
