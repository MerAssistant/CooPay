// Ediciones y créditos manuales. Los datos originales no se tocan: se guardan aparte en el navegador.
const CR=leerLS('creditos')||{edit:{},nuevos:[]};
let ORIG;
const NUM=['cred','cuota','n','sk','si'];
const clave=x=>x.lin+'|'+x.row;
function aplicarCambios(){
 ORIG||(ORIG={b:BASE.map(x=>({...x})),l:LIBASE.map(x=>({...x,lin:'LIBRANZA',ref:S((hoja('LIBRANZA')[x.row-1]||[])[39])}))});
 const poner1=x=>{const e=CR.edit[clave(x)],r={...x,...e,ab:0,ai:0,rev:0};if(r.lin==='LIBRANZA'&&(e||x.manual)){const debe=Math.ceil(exigibles(r,corte)-(r.cuota*r.n-r.sk-r.si)/r.cuota-0.01);r.estado=r.sk+r.si<=100?'PAGADO':debe>0?`DEBE ${debe} CUOTA${debe>1?'S':''}`:'AL DIA'}return r};
 BASE.splice(0,BASE.length,...[...ORIG.b,...CR.nuevos.filter(x=>x.lin!=='LIBRANZA')].map(poner1));
 LIBASE.splice(0,LIBASE.length,...[...ORIG.l,...CR.nuevos.filter(x=>x.lin==='LIBRANZA')].map(poner1));
}
const FORM=[['cc','Cédula'],['nom','Nombre'],['fecha','Fecha de desembolso','date'],['cred','Valor crédito'],['cuota','Valor cuota'],['n','N° cuotas'],['ref','Ref.'],['tea','Tasa efectiva anual % (opcional)']];
const SOLOLIB=[['nl','N° libranza'],['tipo','Pagador',['GOBERNACION','FOMAG','']],['tar','Tarifa seguro',['ESTANDAR','DIFERENCIAL','NS']],['pct','Extraprima %']];
function formulario(x){
 iniciar();const nuevo=!x,d=document.createElement('dialog');
 const t=x&&x.lin==='LIBRANZA'?(x.tar?x:TARIFAS[x.row]||{}):{};
 const v=x?{...x,tea:teaDe(x,x.lin),fecha:fd(x.fecha),nl:x.nl??NL[x.row]??S((hoja('LIBRANZA')[x.row-1]||[])[40]),tar:t.tar,pct:t.pct?t.pct*100:''}:{tar:'ESTANDAR',tipo:'GOBERNACION'};
 const campo=([k,n,tipo],lib)=>`<label ${lib?'data-lib':''}>${n}${Array.isArray(tipo)?`<select name="${k}">${[...new Set([...tipo,v[k]??tipo[0]])].map(o=>`<option value="${esc(o)}" ${o===v[k]?'selected':''}>${esc(o)||'Sin pagador'}</option>`).join('')}</select>`:`<input name="${k}" type="${tipo||'text'}" value="${esc(v[k])}">`}</label>`;
 d.innerHTML=`<h2>${nuevo?'Agregar crédito':'Editar crédito'}</h2><div class="campos">${nuevo?`<label>Línea<select name="lin">${['LIBRANZA',...Object.keys(LIN)].map(l=>`<option>${l}</option>`).join('')}</select></label>`:''}${FORM.map(c=>campo(c)).join('')}${nuevo?campo(['sk','Saldo capital (vacío = valor)'])+campo(['si','Saldo interés (vacío = calculado)']):''}${SOLOLIB.map(c=>campo(c,1)).join('')}</div><p role="alert"></p><div class="tools"><button data-ok>Guardar</button><button data-no class="sec">Cancelar</button>${x&&x.manual?'<button data-el class="sec">Eliminar</button>':''}</div>`;
 document.body.append(d);d.showModal();d.onclose=()=>d.remove();
 const el=n=>d.querySelector(`[name="${n}"]`),linea_=()=>nuevo?el('lin').value:x.lin;
 const ver=()=>d.querySelectorAll('[data-lib]').forEach(e=>e.hidden=linea_()!=='LIBRANZA');ver();if(nuevo)el('lin').onchange=ver;
 const fin=()=>{guardar('creditos',CR);aplicarCambios();d.close();pintar()};
 d.querySelector('[data-no]').onclick=()=>d.close();
 const del=d.querySelector('[data-el]');if(del)del.onclick=()=>{if(del.textContent==='Eliminar'){del.textContent='¿Seguro?';return}CR.nuevos=CR.nuevos.filter(a=>a.row!==x.row);delete CR.edit[clave(x)];fin()};
 d.querySelector('[data-ok]').onclick=()=>{
  const lin=linea_(),a={};d.querySelectorAll('[name]').forEach(e=>a[e.name]=e.value.trim());
  const vacioSk=!a.sk,vacioSi=!a.si;
  for(const k of NUM)if(k in a)a[k]=N(a[k].replace(/[.$\s]/g,''));
  if(!a.cc||!a.nom||!a.fecha||!(a.cred>0&&a.cuota>0&&a.n>0))return d.querySelector('[role=alert]').textContent='Completa cédula, nombre, fecha, valor, cuota y número de cuotas.';
  if(lin==='LIBRANZA')a.pct=N(S(a.pct).replace(',','.'))/100;else for(const[k]of SOLOLIB)delete a[k];
  if(a.tea)a.tea=N(a.tea.replace('%','').replace(',','.'));else delete a.tea;
  if(nuevo){if(vacioSk)a.sk=a.cred;if(vacioSi)a.si=Math.max(0,a.cuota*a.n-a.cred);a.lin=lin;a.row='nuevo-'+Date.now();a.manual=true;CR.nuevos.push(a)}
  else{delete a.lin;CR.edit[clave(x)]=a;if(lin==='LIBRANZA'&&!x.manual){NL[x.row]=a.nl;guardar('nlibranza',NL)}}
  fin()};
}
