const $=i=>document.getElementById(i),D={},asig={};let corte='2026-11-30',linea='',buscar='';
const esc=t=>S(t).replace(/[&<>"]/g,c=>`&#${c.charCodeAt(0)};`),M=v=>'$ '+f(v);
const filas=(wb,n)=>XLSX.utils.sheet_to_json(wb.Sheets[n],{header:1,range:'A1:AL300'});
const WB=XLSX.read(TPL,{type:'base64',cellDates:true}),BASE=base(Object.fromEntries(Object.keys(LIN).map(n=>[n,filas(WB,n)])));
const LIBFILAS=filas(WB,'LIBRANZA'),FINLIB=LIBFILAS.findIndex(r=>r&&S(r[1]).startsWith('CREDITOS AUTORIZADOS'));
const LIBASE=LIBFILAS.map((r,i)=>r&&i>=4&&(FINLIB<0||i<FINLIB)&&N(r[2])&&N(r[6])?({row:i+1,cc:S(r[2]),nom:r[3],fecha:r[4],cred:N(r[5]),n:N(r[7]),cuota:N(r[6]),sk:N(r[22]),si:N(r[23]),estado:S(r[30]),tipo:S(r[8])}):null).filter(Boolean);
let tipoDes='',LIB=LIBASE,LR={al:[],rein:[],aportes:[]},nota='';const marcas={};
const q=n=>String(Math.max(1,Math.ceil(n-0.01)));
const estado=x=>{if(x.sk+x.si<=100)return'Pagado';const m=exigibles(x,corte)-(x.cuota*x.n-x.sk-x.si)/x.cuota;return m*x.cuota>100?'Debe '+q(Math.min(m,(x.sk+x.si)/x.cuota))+' cuota(s)':'Al día'};
const morLib=()=>LIB.filter(x=>x.estado.startsWith('DEBE')).map(x=>{const c=parseInt(x.estado.replace(/\D/g,''))||0,debe=Math.min(c*x.cuota,x.sk+x.si);return{cc:x.cc,nom:x.nom,lin:'LIBRANZA',cuotas:c,cuota:x.cuota,debe,pago:null,queda:debe,estado:'Debe'}});
const DES=[];for(const r of filas(WB,'RESUMEN').slice(41)){if(!r||!S(r[20]))break;DES.push(r)}
const datos=()=>{LR=procLib(LIBASE,D,asig,marcas,corte);LIB=LR.L;const p=procesar(BASE,D.fm||[],D.fs,asig);return{...p,deu:[...morLib(),...deudores(p.L,corte,D.fp)]}};
const tabla_=(h,filasT)=>`<div class="w"><table><thead><tr>${h.map(x=>`<th>${x}</th>`).join('')}</tr></thead><tbody>${filasT.map(r=>'<tr>'+r.map((v,i)=>typeof v==='number'?`<td class="n" data-l="${h[i]}">${f(v)}</td>`:`<td data-l="${h[i]}">${v&&v.html||esc(v)}</td>`).join('')+'</tr>').join('')||`<tr><td colspan="${h.length}">Sin registros.</td></tr>`}</tbody></table></div>`;
const ve=x=>(!linea||x.lin===linea)&&(!buscar||(x.cc+' '+x.nom).toLowerCase().includes(buscar));
const filtro=(conLinea=true,extra=[])=>`<div class="tools">${conLinea?`<select id="lin"><option value="">Todas las líneas</option>${[...extra,...Object.keys(LIN)].map(l=>`<option ${l===linea?'selected':''}>${l}</option>`).join('')}</select>`:''}<input id="q" placeholder="Buscar cédula o nombre" value="${esc(buscar)}"></div>`;
const archivo=(id,t)=>`<label class="card"><h2>${t}</h2><input type="file" id="${id}" accept="${id==='fom'?'.pdf':'.xlsx,.xls'}">${D[id]?` ${(D[id].reg||D[id]).length} registros cargados`:''}</label>`;
const VISTAS={
inicio:['Inicio',d=>{const coop=Object.keys(LIN).map(l=>[l.replace('COOPRO ',''),d.L.filter(x=>x.lin===l)]),todas=[['LIBRANZA',LIB],...coop],cap=a=>sum(a,x=>x.sk),viv=a=>a.filter(x=>x.sk+x.si>100).length,
mora=d.deu.filter(x=>x.queda>100),totC=sum(coop,g=>cap(g[1])),max=Math.max(1,...coop.map(g=>cap(g[1]))),n=sum(todas,g=>g[1].length),
personas=new Set([...d.L.map(x=>x.lin+x.cc),...LIB.map(x=>'LIBRANZA'+x.cc)]).size,pct=Math.round(100*(1-new Set(mora.map(x=>x.lin+x.cc)).size/personas));
return`<div class="kpis">${[['Saldo de capital',M(cap(LIB)+totC)],['Saldo de interés',M(sum(todas,g=>sum(g[1],x=>x.si)))],['Créditos',n],['Mora total',M(sum(mora,x=>x.queda))]].map(k=>`<div class="card">${k[0]}<b>${k[1]}</b></div>`).join('')}</div>
${panelIngresos(d)}
<div class="dos"><div class="card"><h2>Créditos por línea</h2>${tabla_(['Línea','Con saldo','Pagados','Total'],[...todas.map(g=>[g[0],viv(g[1]),g[1].length-viv(g[1]),g[1].length]),['TOTAL',sum(todas,g=>viv(g[1])),n-sum(todas,g=>viv(g[1])),n]])}</div>
<div class="card"><h2>Créditos sin mora</h2><div class="donut" style="background:conic-gradient(var(--g) ${pct}%,#e2a33b 0)"><div>${pct}%</div></div></div></div>
<div class="dos"><div class="card"><h2>Saldo de capital: Libranza</h2><b>${M(cap(LIB))}</b>${(()=>{const g=[['GOBERNACIÓN','GOB'],['FOMAG','FOM'],['SIN PAGADOR','']].map(([t,k])=>[t,cap(LIB.filter(x=>k?x.tipo.startsWith(k):!/^(GOB|FOM)/.test(x.tipo)))]).filter(a=>a[1]>0),mx=Math.max(1,...g.map(a=>a[1]));return g.map(a=>`<div class="bar"><span>${a[0]}</span><span><i style="width:${100*a[1]/mx}%"></i></span><span>${M(a[1])}</span></div>`).join('')})()}<p>${LIB.length} créditos</p></div>
<div class="card"><h2>Saldo de capital: Cooprofácil</h2><b>${M(totC)}</b>${coop.map(g=>`<div class="bar"><span>${g[0]}</span><span><i style="width:${100*cap(g[1])/max}%"></i></span><span>${M(cap(g[1]))}</span></div>`).join('')}</div></div>
<div class="card"><h2>Mayores deudas</h2>${tabla_(['Nombre','Línea','Cuotas en mora','Debe'],[...mora].sort((a,b)=>b.queda-a.queda).slice(0,8).map(x=>[x.nom,x.lin,q(x.queda/x.cuota),x.queda]))}</div>`}],
datos:['Créditos',()=>vistaDatos()],
libranza:['Libranza',()=>basico()?filtro(false)+tablaLibBasica():(D.gob||D.fom?`<p>Con los descuentos cargados.</p>`:'<p>Saldos al 30 de noviembre. Carga los descuentos en Archivos.</p>')+
`<div class="card"><h2>Novedades (${LR.al.length})</h2>${tabla_(['Cédula','Nombre','Novedad','Detalle'],LR.al.map(a=>[a.cc,a.nom,a.tipo,{html:esc(a.det)+(a.op?` <select data-k="${a.key}"><option value="">Elegir</option>${a.op.map((o,i)=>`<option value="${i}" ${a.sel===i?'selected':''}>${esc(o)}</option>`).join('')}</select>`:'')}]))}</div><br>
<div class="card"><h2>Valores por reintegrar (${LR.rein.length})</h2>${tabla_(['Cédula','Nombre','Valor','Origen'],LR.rein.map(r=>[r.cc,r.nom,r.valor,r.origen]))}</div><br>
<div class="card"><h2>FOMAG tomado como aporte (${LR.aportes.length})</h2>${tabla_(['Cédula','Nombre','Valor','¿Es crédito?'],LR.aportes.map(r=>[r.cc,r.nom,r.val,{html:r.conCredito?`<input type="checkbox" data-m="${r.i}">`:'Sin crédito'}]))}</div><br>`+filtro(false)+tablaLib()],
cartera:['Cooprofácil',d=>filtro()+(basico()?tablaCoopBasica(d):tablaCoop(d))],
cuotas:['Cuotas',d=>vistaCuotas(d)],
deudores:['Deudores',d=>filtro(true,['LIBRANZA'])+(basico()?tablaTot(['Cédula','Nombre','Línea','Cuotas en mora','Total que debe'],d.deu.filter(x=>ve(x)&&x.queda>100).map(x=>[S(x.cc),x.nom,x.lin,q(x.queda/x.cuota),x.queda]),'Total que debe'):tablaTot(['Cédula','Nombre','Línea','Cuotas en mora','Debe al corte','Pagó después','Queda','Estado'],d.deu.filter(ve).map(x=>[S(x.cc),x.nom,x.lin,q(x.cuotas),x.debe,x.pago===null?'Sin cruzar':x.pago,x.queda,x.estado]),'Queda'))],
desembolsos:['Desembolsos',()=>'<p>Noviembre de 2026</p>'+filtro(false)+`<div class="tools"><select id="tdes"><option value="">Todos los tipos</option>${[...new Set(DES.map(r=>S(r[20])))].map(t=>`<option value="${esc(t)}" ${t===tipoDes?'selected':''}>${esc(t)}</option>`).join('')}</select></div>`+tablaTot(['Tipo','Cédula','Nombre','Valor','Cuota','Cuotas'],DES.filter(r=>(!tipoDes||S(r[20])===tipoDes)&&coincide({cc:S(r[21]),nom:r[22]})).map(r=>[r[20],S(r[21]),r[22],N(r[24]),N(r[25]),S(r[26])]),'Valor')],
seguros:['Seguros',()=>vistaSeguros()],
autorizados:['Autorizados',()=>vistaAut()],
alertas:['Alertas',d=>filtro()+tabla_(['Cédula','Nombre','Línea','Alerta','Detalle'],d.al.filter(ve).map(a=>[a.cc,a.nom,a.lin,a.tipo,{html:esc(a.det)+(a.op?` <select data-k="${esc(a.key)}"><option value="">Elegir crédito</option>${a.op.map((o,i)=>`<option value="${i}">${esc(o)}</option>`).join('')}</select>`:'')}]))],
archivos:['Archivos',()=>archivo('fm','Movimiento del mes')+archivo('fs','Saldos por tercero')+archivo('fp','Pagos posteriores')+archivo('gob','Descuentos Gobernación (.xls)')+archivo('fom','Descuentos FOMAG (.pdf)')+`<div class="tools"><label>Número de nota <input id="nt" value="${esc(nota)}"></label><button data-a="gob">Asiento Gobernación</button><button data-a="fom">Asiento FOMAG</button></div><div class="tools"><label>Fecha de corte <input type="date" id="fc" value="${corte}"></label><button id="x">Descargar reporte</button><button id="pub">Descargar actualización</button><button id="enl">Copiar enlace de asociados</button></div><p>El reporte actualiza las hojas de cartera. RESUMEN queda con los datos de noviembre. Los archivos cargados se pierden al cerrar: usa Descargar actualización para publicarlos.</p>`]};
function pintar(){let k=VISTAS[location.hash.slice(1)]?location.hash.slice(1):'inicio';if(basico()&&OCULTAS.includes(k))k='inicio';const d=datos();
$('nav').innerHTML=Object.entries(VISTAS).filter(([i])=>!basico()||!OCULTAS.includes(i)).map(([i,v])=>`<a href="#${i}" class="${i===k?'on':''}">${v[0]}</a>`).join('');$('tit').textContent=VISTAS[k][0];document.body.className=(basico()?'basico ':'')+'v-'+k;$('corte').textContent='Corte '+corte;$('vista').innerHTML=VISTAS[k][1](d);
if($('lin'))$('lin').onchange=e=>{linea=e.target.value;pintar()};
if($('q'))$('q').oninput=e=>{buscar=e.target.value.toLowerCase();const p=e.target.selectionStart;pintar();$('q').focus();$('q').setSelectionRange(p,p)};
document.querySelectorAll('select[data-k]').forEach(s=>s.onchange=()=>{asig[s.dataset.k]=+s.value;pintar()});
document.querySelectorAll('[data-m]').forEach(c=>c.onchange=()=>{marcas[c.dataset.m]=c.checked;pintar()});
enlazar();
const on=document.querySelector('#nav a.on');if(on&&on.parentNode.scrollTo)on.parentNode.scrollTo({left:on.offsetLeft-on.parentNode.offsetWidth/2+on.offsetWidth/2});
$('cambiar').textContent=`${basico()?'Asociado':'Contador'} · Cambiar`;$('cambiar').onclick=()=>entrar(true);
document.querySelectorAll('[data-informe]').forEach(b=>b.onclick=descargar);
if($('tdes'))$('tdes').onchange=e=>{tipoDes=e.target.value;pintar()};
if($('pub'))$('pub').onclick=publicar;
if($('enl'))$('enl').onclick=copiarEnlace;
if($('xs'))$('xs').onclick=descargarSeguros;
if($('nt'))$('nt').oninput=e=>{nota=e.target.value};
document.querySelectorAll('[data-a]').forEach(b=>b.onclick=()=>{const k=b.dataset.a;datos();if(!D[k])return $('msg').textContent='Primero carga ese archivo de descuentos.';const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(asiento(LIB,k,corte,nota)),'ASIENTO');XLSX.writeFile(wb,`ASIENTO_${k==='gob'?'GOBERNACION':'FOMAG'}_${corte}.xlsx`)});
for(const id of['fm','fs','fp','gob','fom'])if($(id))$(id).onchange=e=>cargar(id,e.target.files[0]);
if($('fc'))$('fc').onchange=e=>{corte=e.target.value;pintar()};if($('x'))$('x').onclick=descargar}
async function cargar(id,file){$('msg').textContent='';try{if(id==='gob'||id==='fom'){D[id]=id==='gob'?leerGob(XLSX.read(await file.arrayBuffer())):await leerFomag(file);for(const k in asig)if(k.startsWith('L'))delete asig[k];if(id==='fom')for(const k in marcas)delete marcas[k];pintar();if(D[id].periodo&&D[id].periodo<='20261130')$('msg').textContent='Atención: esta nómina ('+D[id].periodo+') ya está en la cartera. Úsala solo para probar.';return}
const wb=XLSX.read(await file.arrayBuffer(),{cellDates:true}),rows=XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]],{header:1}),need=id==='fs'?['Tercero','Cuenta','Saldo actual']:['Fecha','Tercero','Cuenta','Débitos','Créditos'];
if(!need.every(k=>rows[0].map(S).includes(k)))throw Error('Faltan columnas: '+need.join(', '));
const t=tabla(rows).filter(r=>id==='fs'||new Date(r.Fecha)>=new Date('2026-12-01'));if(!t.length)throw Error('No hay movimientos de diciembre en adelante.');D[id]=t;if(id==='fm')for(const k in asig)delete asig[k];pintar()}catch(e){$('msg').textContent=e.message}}
async function descargar(){try{const z=await JSZip.loadAsync(TPL,{base64:true});await generarReporte(z,datos().L);
const a=document.createElement('a');a.href=URL.createObjectURL(await z.generateAsync({type:'blob',compression:'DEFLATE'}));a.download='Reporte_'+corte+'.xlsx';a.click()}catch(e){$('msg').textContent='No se pudo generar el reporte: '+e.message}}
window.onhashchange=()=>{buscar='';pintar()};restaurar(window.ESTADO);aplicarCambios();pintar();entrar(false);
