// Sección Cuotas (solo Contador). Reglas verificadas contra las columnas del reporte de Excel.
const num2=v=>v.toLocaleString('es-CO',{maximumFractionDigits:2});
// La tasa no se calcula: es la del reporte, salvo que se haya escrito en el crédito
function teaDe(x,lin){if(x.tea!==undefined&&x.tea!=='')return x.tea;const v=(hoja(lin)[x.row-1]||[])[lin==='LIBRANZA'?37:35];return typeof v==='number'?v:''}
// Como en el reporte: desembolso más (N° cuotas + 1) meses
function vence(x){const d=new Date(x.fecha);if(isNaN(d))return'';const y=d.getUTCFullYear(),m=d.getUTCMonth()+x.n+1;return fd(new Date(Date.UTC(y,m,Math.min(d.getUTCDate(),new Date(Date.UTC(y,m+1,0)).getUTCDate()))))}
function vistaCuotas(d){const todos=[...LIB.map(x=>({...x,lin:'LIBRANZA',fecha:x.fecha??LIBASE.find(b=>b.row===x.row)?.fecha})),...d.L].filter(ve);
return filtro(true,['LIBRANZA'])+``+
tabla_(['Cédula','Nombre','Línea','Desembolso','N° cuotas','Cuotas exigibles','Cuotas pagas','Pendientes','% sobre pagos','Tasa efectiva anual','Vencimiento'],todos.map(x=>{const pag=(x.cuota*x.n-x.sk-x.si)/x.cuota,pen=x.n-pag,t=teaDe(x,x.lin);
return[x.cc,x.nom,x.lin,dmy(fd(x.fecha)),String(x.n),String(exigibles(x,corte)),num2(pag),num2(pen),num2(100*pen/x.n)+'%',t===''?'Sin dato':num2(t)+'%',dmy(vence(x))].map((v,i)=>i>3&&i<10?{html:`<span class="der">${v}</span>`}:v)}))}
