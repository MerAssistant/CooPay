// Descargar actualización: un solo archivo cifrado con todo lo que se ve en la app, para subir al repositorio
const LOCALES=['creditos','autorizados','nlibranza'];
function estadoActual(){const local={};for(const k of LOCALES){try{local[k]=localStorage.getItem(k)}catch(e){local[k]=null}}
 return{version:new Date().toISOString(),corte,D,asig,marcas,nota,local}}
function restaurar(e){if(!e)return;corte=e.corte;nota=e.nota;Object.assign(D,e.D);Object.assign(asig,e.asig);Object.assign(marcas,e.marcas)}
async function publicar(){const msg=document.getElementById('msg'),boton=document.getElementById('pub');boton.disabled=true;msg.textContent='Generando…';
 try{const estado=estadoActual(),c=await cifrar({tpl:TPL,altcc:window.ALTCC||[],estado},{maestra:window.LLAVES.maestra,cajas:{contador:window.LLAVES.cajas.contador}}),u=document.createElement('a');
  u.href=URL.createObjectURL(new Blob(['window.CIFRADO='+JSON.stringify(c)+';'],{type:'text/javascript'}));u.download='datos.cifrado.js';u.click();
  try{localStorage.setItem('version',estado.version)}catch(e){}msg.textContent='Actualización descargada. Sube datos.cifrado.js al repositorio.'}
 catch(e){msg.textContent='No se pudo generar: '+e.message}boton.disabled=false}
// Enlace privado que se envía a los asociados; el código sale de la llave maestra
const SITIO='https://merassistant.github.io/CooPay/';
async function enlaceAsociados(){const t=new TextEncoder().encode('coopay-enlace'),m=deB64(window.LLAVES.maestra),j=new Uint8Array(t.length+m.length);j.set(t);j.set(m,t.length);
 const h=b64(new Uint8Array(await crypto.subtle.digest('SHA-256',j))).replace(/\+/g,'-').replace(/\//g,'_').slice(0,22);
 return(location.protocol==='https:'?location.origin+location.pathname:SITIO)+'?k='+h}
async function copiarEnlace(){const u=await enlaceAsociados(),msg=document.getElementById('msg');try{await navigator.clipboard.writeText(u);msg.textContent='Enlace copiado: '+u}catch(e){msg.textContent='Copia este enlace: '+u}}
