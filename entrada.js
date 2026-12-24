// Cambio de modo. La pantalla de ingreso está en arranque.js.
function aplicarModo(m){modo=m;linea=buscar='';document.getElementById('msg').textContent='';if(basico()&&OCULTAS.includes(location.hash.slice(1)))history.replaceState(null,'','#inicio');pintar()}
function entrar(puedeVolver){
 if(!puedeVolver)return aplicarModo(window.MODO_INICIAL||'usuario');
 pantalla({volver:true,alEntrar:async(m,clave,cerrar)=>{if(m==='contador')await abrirCaja(window.LLAVES.cajas.contador,clave);cerrar();aplicarModo(m)}});
}
