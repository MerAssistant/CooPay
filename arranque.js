// Carga la app. Asociados: entran con el enlace privado (?k=código). Contador: con contraseña.
const codigoEnlace=()=>{const u=new URLSearchParams(location.search).get('k');if(u)return u;try{return localStorage.getItem('enlace')}catch(e){return null}};
const PARTES=['logica','libranza','seguros','vistas','editar','reporte','modos','entrada','cuotas','publicar','app'];
const b64=u=>{let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode(...u.subarray(i,i+32768));return btoa(s)};
const deB64=t=>Uint8Array.from(atob(t),c=>c.charCodeAt(0));
async function llave(clave,sal){const m=await crypto.subtle.importKey('raw',new TextEncoder().encode(clave),'PBKDF2',false,['deriveKey']);
 return crypto.subtle.deriveKey({name:'PBKDF2',salt:sal,iterations:600000,hash:'SHA-256'},m,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])}
const llaveMaestra=(raw,uso)=>crypto.subtle.importKey('raw',raw,'AES-GCM',false,[uso]);
async function abrirCaja(caja,clave){return new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv:deB64(caja.iv)},await llave(clave,deB64(caja.sal)),deB64(caja.k)))}
async function cifrar(obj,llaves){const iv=crypto.getRandomValues(new Uint8Array(12));
 const c=await crypto.subtle.encrypt({name:'AES-GCM',iv},await llaveMaestra(deB64(llaves.maestra),'encrypt'),new TextEncoder().encode(JSON.stringify(obj)));return{cajas:llaves.cajas,iv:b64(iv),datos:b64(new Uint8Array(c))}}
async function descifrar(c,maestra){return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:deB64(c.iv)},await llaveMaestra(maestra,'decrypt'),deB64(c.datos))))}
const script=src=>new Promise((ok,mal)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=()=>mal(Error('No se pudo cargar '+src));document.body.append(s)});
async function arrancar(){for(const p of PARTES)await script(p+'.js')}
// Lo publicado reemplaza lo guardado en el navegador solo cuando es una actualización distinta
function aplicarPublicado(e){try{if(!e||localStorage.getItem('version')===e.version)return;for(const k of['creditos','autorizados','nlibranza'])e.local[k]===null?localStorage.removeItem(k):localStorage.setItem(k,e.local[k]);localStorage.setItem('version',e.version)}catch(x){}}
// Pantalla única de ingreso: asociado en grande, sin contraseña, y contador en pequeño.
function pantalla({publicada,volver,alEntrar}){
 if(document.getElementById('entrada'))return;
 const d=document.createElement('div'),fondo=[...document.querySelectorAll('aside,main')];d.id='entrada';
 d.innerHTML=`<form class="caja" novalidate><img src="logo.png" alt="Cooprodes La Esmeralda"><h1>COOPAY</h1>
<label data-l><span></span><input type="password" autocomplete="off"></label>
<button class="grande"></button><p role="alert"></p>
<button type="button" class="enlace" data-cambio></button>${volver?'<button type="button" class="enlace" data-v>Volver</button>':''}</form>`;
 document.body.append(d);fondo.forEach(e=>e.inert=true);
 const q=s=>d.querySelector(s),al=q('[role=alert]'),boton=q('.grande'),cambio=q('[data-cambio]'),campo=q('[data-l]'),texto=q('[data-l] span'),i=q('input');let contador=false;
 const cerrar=()=>{d.remove();fondo.forEach(e=>e.inert=false)};
 const sinEnlace=publicada&&!codigoEnlace();
 const pintarRol=()=>{campo.hidden=!contador;texto.textContent='Contraseña de contador';i.value='';al.textContent=!contador&&sinEnlace?'Para entrar como asociado abre el enlace que te envió la cooperativa.':'';
  boton.hidden=!contador&&sinEnlace;boton.textContent=contador?'Entrar como contador':'Entrar como asociado';cambio.textContent=contador?'Volver a asociado':'Entrar como contador';(contador?i:boton).focus()};
 pintarRol();cambio.onclick=()=>{contador=!contador;pintarRol()};
 if(volver)q('[data-v]').onclick=cerrar;
 q('form').onsubmit=async ev=>{ev.preventDefault();
  if(boton.hidden)return;
  if(!campo.hidden&&!i.value){al.textContent='Escribe la contraseña.';return i.focus()}
  boton.disabled=true;al.textContent=campo.hidden?'':'Abriendo…';
  try{await alEntrar(contador?'contador':'usuario',i.value,cerrar)}
  catch(x){boton.disabled=false;al.textContent=x.name==='OperationError'?(contador?'Contraseña incorrecta.':'El enlace no es válido. Pide uno nuevo a la cooperativa.'):x.message;i.value='';i.focus()}}}
const publicada=()=>!!(window.CIFRADO&&window.CIFRADO.cajas);
async function abrir(m,clave,cerrar){
 if(publicada()){const maestra=m==='contador'?await abrirCaja(window.CIFRADO.cajas.contador,clave):await abrirCaja(window.ACCESO,codigoEnlace()),p=await descifrar(window.CIFRADO,maestra);
  if(m!=='contador')try{localStorage.setItem('enlace',codigoEnlace())}catch(e){}
  window.TPL=p.tpl;window.ALTCC=p.altcc;window.ESTADO=p.estado;window.LLAVES={maestra:b64(maestra),cajas:window.CIFRADO.cajas};aplicarPublicado(p.estado)}
 else{if(!window.LLAVES)await script('datos.js');if(m==='contador')await abrirCaja(window.LLAVES.cajas.contador,clave)}
 window.MODO_INICIAL=m;cerrar();try{await arrancar()}catch(x){document.getElementById('msg').textContent=x.message}}
(async()=>{try{await script('datos.cifrado.js?v='+Date.now());await script('acceso.js')}catch(e){}
 pantalla({publicada:publicada(),alEntrar:abrir})})();
