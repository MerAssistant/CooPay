// Descargar actualización: un solo archivo cifrado con todo lo que se ve en la app, para subir al repositorio
const LOCALES=['creditos','autorizados','nlibranza'];
function estadoActual(){const local={};for(const k of LOCALES){try{local[k]=localStorage.getItem(k)}catch(e){local[k]=null}}
 return{version:new Date().toISOString(),corte,D,asig,marcas,nota,local}}
function restaurar(e){if(!e)return;corte=e.corte;nota=e.nota;Object.assign(D,e.D);Object.assign(asig,e.asig);Object.assign(marcas,e.marcas)}
async function publicar(){const msg=document.getElementById('msg'),boton=document.getElementById('pub');boton.disabled=true;msg.textContent='Generando…';
 try{const estado=estadoActual(),c=await cifrar({tpl:TPL,altcc:window.ALTCC||[],estado},window.LLAVES),u=document.createElement('a');
  u.href=URL.createObjectURL(new Blob(['window.CIFRADO='+JSON.stringify(c)+';'],{type:'text/javascript'}));u.download='datos.cifrado.js';u.click();
  try{localStorage.setItem('version',estado.version)}catch(e){}msg.textContent='Actualización descargada. Sube datos.cifrado.js al repositorio.'}
 catch(e){msg.textContent='No se pudo generar: '+e.message}boton.disabled=false}
