// Modo Usuario (vista resumida) y modo Contador (completa).
let modo='usuario';
const basico=()=>modo!=='contador';
const OCULTAS=['cuotas','seguros','alertas','archivos'];
const dmy=v=>v?v.split('-').reverse().join('/'):'';
// Abonos del mes por crédito, con la misma regla de las tablas de Libranza y Cooprofácil
function filasLib(){const hay=!!(D.gob||D.fom||D.fm);return LIB.map(x=>{const p=x.gob?D.gob.periodo:x.fom?D.fom.periodo:'',nom=p?`${p.slice(0,4)}-${p.slice(4,6)}-${p.slice(6)}`:'';
const[ab,ai,,mes,ant]=detalle(hoja('LIBRANZA')[x.row-1]||[],x,hay,25,27,21,[nom,ultimo(x.cc,['14110501','14040503'])].sort().pop());return{x,lin:'LIBRANZA',ab,ai,mes,ant,est:x.estado}})}
function filasCoop(d){return d.L.map(x=>{const[ab,ai,,mes,ant]=detalle(hoja(x.lin)[x.row-1]||[],x,!!D.fm,23,25,19,ultimo(x.cc,[LIN[x.lin][0]]));return{x,lin:x.lin,ab,ai,mes,ant,est:estado(x)}})}

function panelIngresos(d){const todas=[...filasLib(),...filasCoop(d)],pagaron=a=>new Set(a.filter(r=>r.ab+r.ai>0).map(r=>r.x.cc)).size,
dato=l=>{const a=todas.filter(r=>r.lin===l);return{l:l.replace('COOPRO ',''),v:sum(a,r=>r.ai),p:pagaron(a)}},
lib=dato('LIBRANZA'),coop=Object.keys(LIN).map(dato),vCoop=sum(coop,a=>a.v),max=Math.max(1,...coop.map(a=>a.v)),total=lib.v+vCoop,
pers=n=>`${n} persona${n===1?'':'s'}`,deCoop=pagaron(todas.filter(r=>r.lin!=='LIBRANZA'));
return`<div class="card ingresos"><div class="enc"><div><h2>Ingresos por intereses del mes</h2><b>${M(total)}</b></div><div><h2>Personas que abonaron</h2><b>${pagaron(todas)}</b></div><button data-informe>Descargar informe completo</button></div>
<div class="grupos"><section class="solo"><h3>Libranza</h3><b>${M(lib.v)}</b><p>${pers(lib.p)} · ${total?Math.round(100*lib.v/total):0}% del total</p></section>
<section><h3>Cooprofácil</h3><b>${M(vCoop)}</b><p>${pers(deCoop)} · ${total?Math.round(100*vCoop/total):0}% del total</p>
<div class="cols">${coop.map(a=>`<div class="col"><div class="alto"><span>${M(a.v)}</span><i style="height:${Math.max(0,100*a.v/max)}%"></i></div><strong>${a.l}</strong><small>${pers(a.p)}</small></div>`).join('')}</div></section></div></div>`}

function estadoPago(r){const debe=/^debe/i.test(r.est),est=r.est.charAt(0).toUpperCase()+r.est.slice(1).toLowerCase().replace('dia','día'),ult=r.mes||r.ant;
const pago=r.mes?`Pagó ${dmy(r.mes)}`:ult?`Sin pago este mes · último ${dmy(ult)}`:'Sin pagos registrados';
return{html:`<span class="chip${debe?' debe':''}">${esc(est)}</span> ${pago}`}}
const colsBasicas=r=>[r.x.cuota,r.x.sk,estadoPago(r)];
function tablaLibBasica(){const ver=filasLib().filter(r=>coincide(r.x)&&(!pagador||r.x.tipo.startsWith(pagador)));
return`<div class="tools"><select id="pag">${[['','Todos los pagadores'],['GOB','Gobernación'],['FOM','FOMAG']].map(([v,t])=>`<option value="${v}" ${v===pagador?'selected':''}>${t}</option>`).join('')}</select></div>`+
tablaTot(['Cédula','Nombre','Pagador','Cuota','Saldo capital','Estado y último pago'],ver.map(r=>[r.x.cc,r.x.nom,r.x.tipo,...colsBasicas(r)]))}
function tablaCoopBasica(d){return tablaTot(['Cédula','Nombre','Línea','Cuota','Saldo capital','Estado y último pago'],filasCoop(d).filter(r=>ve(r.x)).map(r=>[r.x.cc,r.x.nom,r.lin,...colsBasicas(r)]))}
