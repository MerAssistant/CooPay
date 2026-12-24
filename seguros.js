const TASA=0.00053;
const esTarifa=t=>['ESTANDAR','DIFERENCIAL','NS'].includes(t);
let HOJA,TARIFAS,AUT;
function iniciar(){if(HOJA)return;HOJA=XLSX.utils.sheet_to_json(WB.Sheets.LIBRANZA,{header:1,range:'A1:BB300'});
TARIFAS=Object.fromEntries(LIBASE.map(x=>{const r=HOJA[x.row-1]||[];return[x.row,{tar:S(r[41]).toUpperCase(),pct:N(r[44])}]}));
// Créditos pendientes de desembolso: solo valen para el corte de noviembre
AUT=leerLS('autorizados')||HOJA.slice(99).filter(r=>r&&N(r[2])>1e5&&esTarifa(S(r[13]))).map(r=>({cc:S(r[2]),nom:r[3],cap:N(r[10]),tar:S(r[13]),pct:N(r[14]),cred:N(r[5]),cuota:N(r[6]),n:N(r[7]),mes:S(r[4]),ref:S(r[8]),nl:S(r[9])}))}
function prima(tar,cap,pct){return tar==='NS'?0:tar==='DIFERENCIAL'?cap*TASA*(1+pct):cap*TASA}
function seguros(lib,corte){iniciar();const filas=[...lib.map(x=>{const t=x.tar?x:TARIFAS[x.row]||{};return{row:x.row,cc:x.cc,nom:x.nom,cap:x.sk,tar:t.tar,pct:t.pct}}),...AUT.map(a=>({cc:a.cc,nom:a.nom,cap:N(a.cap),tar:a.tar,pct:N(a.pct),pend:true}))].map(x=>({...x,valor:prima(x.tar,x.cap,x.pct)}));
const de=t=>filas.filter(x=>x.tar===t),total=sum(filas,x=>x.cap),ns=sum(de('NS'),x=>x.cap),dif=sum(de('DIFERENCIAL'),x=>x.cap),base=total-ns,std=base-dif,vStd=std*TASA,vDif=sum(de('DIFERENCIAL'),x=>x.valor);
return{filas,total,ns,dif,base,std,vStd,vDif,pagar:vStd+vDif,sinTarifa:filas.filter(x=>!esTarifa(x.tar)&&x.cap>0)}}
function llenarSeguros(xml,lib,corte){const s=seguros(lib,corte);for(const x of lib)if(NL[x.row])xml=poner(xml,'AO'+x.row,/^\d+$/.test(NL[x.row])?Number(NL[x.row]):esc(NL[x.row]));const P=s.filas.filter(x=>x.pend),de=t=>sum(P.filter(x=>x.tar===t),x=>x.cap);
for(const x of s.filas){if(x.pend)continue;const v={ESTANDAR:{42:x.cap,43:x.valor},DIFERENCIAL:{45:x.cap,46:x.valor},NS:{47:x.cap}}[x.tar]||{};for(const c in v)xml=poner(xml,col(+c)+x.row,v[c])}
const vals=[['SALDO DE CARTERA',s.total-de('ESTANDAR')-de('DIFERENCIAL')-de('NS')],['PEND DESEMBOLSO 53XMIL',de('ESTANDAR')],['PEND DESEMBOLSO VR. DIF',de('DIFERENCIAL')],['NO ASEGURADO PEND',de('NS')],['CREDITO NO ASEGURADOS',s.ns],['BASE PARA CALCULO',s.base],['53XMIL ESTANDAR',s.std,'VR BASE'],['SUB % DIFERENTES',s.dif,'VR.BASE'],['% DIF PEND',sum(P.filter(x=>x.tar==='DIFERENCIAL'),x=>x.valor)],['A PAGAR 53XMIL',s.vStd],['A PAGAR SUB',s.vDif],['TOTAL A PAGAR SEGURO',s.pagar]];
HOJA.forEach((r,i)=>{const t=S(r&&r[49]).replace(/\s+/g,' ');if(!t)return;const m=vals.find(([k,,pre])=>t.includes(k)&&(!pre||t.startsWith(pre)));if(m)xml=poner(xml,'AZ'+(i+1),m[1])});return xml}
const vistaSeguros=()=>{const s=seguros(LIB,corte),ver=s.filas.filter(x=>!buscar||(x.cc+' '+x.nom).toLowerCase().includes(buscar));
return`<div class="kpis">${[['Total a pagar',s.pagar],['Tarifa estándar',s.vStd],['Tarifa diferencial',s.vDif],['Capital no asegurado',s.ns]].map(k=>`<div class="card">${k[0]}<b>${M(k[1])}</b></div>`).join('')}</div>
${s.sinTarifa.length?`<p>${s.sinTarifa.length} crédito(s) sin tipo de tarifa: entran en la base estándar, revísalos.</p>`:''}<p>Incluye los créditos autorizados. No incluye desembolsos nuevos.</p>`+filtro(false)+`<div class="tools"><button id="xs">Descargar seguros</button></div>`+
tabla_(['Cédula','Nombre','Tarifa','Extraprima','Capital','Seguro'],ver.map(x=>[x.cc,x.nom+(x.pend?' (pendiente)':''),x.tar||'SIN TARIFA',x.pct?x.pct*100+'%':'',x.cap,x.valor]))};
function descargarSeguros(){const s=seguros(LIB,corte),wb=XLSX.utils.book_new(),h=XLSX.utils.book_append_sheet;
h(wb,XLSX.utils.aoa_to_sheet([['CÉDULA','NOMBRE','TARIFA','EXTRAPRIMA','CAPITAL','SEGURO'],...s.filas.map(x=>[N(x.cc),x.nom,x.tar,x.pct||'',Math.round(x.cap),Math.round(x.valor)])]),'DETALLE');
h(wb,XLSX.utils.aoa_to_sheet([['Base para cálculo',Math.round(s.base)],['Base estándar',Math.round(s.std)],['Base diferencial',Math.round(s.dif)],['Capital no asegurado',Math.round(s.ns)],['Seguro estándar',Math.round(s.vStd)],['Seguro diferencial',Math.round(s.vDif)],['TOTAL A PAGAR',Math.round(s.pagar)]]),'RESUMEN');
h(wb,XLSX.utils.aoa_to_sheet([['CÉDULA','NOMBRE','MES DESEMBOLSO','VR.CREDITO','VR.CUOTA','CUOTAS','CAPITAL','REF.','N° LIBRANZA','TARIFA','EXTRAPRIMA','SEGURO'],...AUT.map(a=>[N(a.cc),a.nom,a.mes,a.cred,a.cuota,a.n,a.cap,a.ref,a.nl,a.tar,a.pct||'',Math.round(prima(a.tar,N(a.cap),N(a.pct)))])]),'AUTORIZADOS');
XLSX.writeFile(wb,`SEGUROS_${corte}.xlsx`)}
