// Pasa al reporte los créditos agregados y editados manualmente.
const HOJAS=[...Object.keys(LIN),'LIBRANZA'];
const serial=v=>Date.parse(fd(v))/864e5+25569;
const texto=v=>esc(v??'');
const cambiados=n=>[...(n==='LIBRANZA'?LIBASE:BASE)].filter(x=>x.lin===n&&(x.manual||CR.edit[clave(x)]));
// Desplaza las referencias desde la fila t; los rangos que terminan en t-1 se extienden
const mover=(s,t,k)=>s.replace(/(\$?[A-Z]{1,3}\$?)(\d+)(?::(\$?[A-Z]{1,3}\$?)(\d+))?/g,(m,a,r1,b,r2)=>{const f=(r,fin)=>+r>=t||(fin&&+r===t-1)?+r+k:+r;return a+f(r1)+(b?':'+b+f(r2,true):'')});
const moverXml=(x,t,k)=>x.replace(/( (?:r|ref|sqref)=")([^"]+)(")/g,(m,a,v,c)=>a+(/^\d+$/.test(v)?(+v>=t?+v+k:v):mover(v,t,k))+c).replace(/(<(f|formula)\b[^>]*(?<!\/)>)([^<]*)(<\/\2>)/g,(m,a,n,v,c)=>a+mover(v,t,k)+c);
const fila=(x,r)=>(x.match(new RegExp('<row r="'+r+'"[^>]*?(?:/>|>[\\s\\S]*?</row>)'))||[''])[0];
function valor(x,ref,ss){const m=x.match(new RegExp('<c r="'+ref+'"([^>]*?)(?:/>|>([\\s\\S]*?)</c>)'));if(!m||!m[2]||m[2].includes('<f'))return null;
 let v=(m[2].match(/<v>([^<]*)/)||m[2].match(/<t[^>]*>([^<]*)/)||[])[1];if(v===undefined)return null;if(m[1].includes('t="s"'))v=ss[+v];
 v=String(v).replace(/[$,\s]/g,'');return v&&!isNaN(v)?Number(v):null}
function datosBase(xml,r,x,lib){const v={2:N(x.cc),3:texto(x.nom),4:serial(x.fecha),5:x.cred,6:x.cuota,7:x.n};v[lib?39:8]=texto(x.ref);if(lib){v[8]=texto(x.tipo);const nl=x.nl??NL[x.row];if(nl!==undefined)v[40]=texto(nl)}
 if(typeof x.tea==='number')v[lib?37:35]=x.tea;
 for(const c in v)xml=poner(xml,col(+c)+r,v[c]);return xml}
function manuales(n,xml,xml0,lista,hayArchivos,tablas,ss){
 const lib=n==='LIBRANZA',est=lib?30:28;
 let T=0;for(const t of tablas){const m=t.xml.match(/<table [^>]*ref="B4:[A-Z]+(\d+)"/);if(m)T=+m[1]}
 if(!T)throw Error('No encontré la fila de totales de '+n);
 const todos=lista.filter(x=>x.lin===n||(lib&&x.lin==='LIBRANZA')),usados=new Set(),nuevos=[];
 const orig=(lib?ORIG.l:ORIG.b).filter(x=>x.lin===n);
 for(const x of todos){const e=CR.edit[clave(x)];if(!x.manual&&!e)continue;
  let r=x.row;
  if(x.manual){r=0;// desembolso que ya está en la hoja sin cuota: se completa esa fila
   for(let i=5;i<T;i++)if(!usados.has(i)&&!orig.some(o=>o.row===i)&&valor(xml0,'C'+i,ss)===N(x.cc)&&valor(xml0,'F'+i,ss)===x.cred){r=i;break}
   if(!r){nuevos.push(x);continue}usados.add(r)}
  xml=datosBase(xml,r,x,lib);
  if(x.manual)xml=calculados(xml,r,x,lib);
  else if(!hayArchivos){const d=Math.ceil(exigibles(x,corte)-(x.cuota*x.n-x.sk-x.si)/x.cuota-0.01);xml=poner(xml,col(est)+r,x.sk+x.si<=100?'PAGADO':d>0?`DEBE ${d} CUOTA${d>1?'S':''}`:'AL DIA')}
  if(lib)xml=seguroFila(xml,r,x)}
 const k=nuevos.length;
 if(k){const modelo=fila(xml,5).replace(/(<c r="[A-Z]+5"[^>]*?)(?:\/>|>[\s\S]*?<\/c>)/g,(m,a)=>a.replace(/ t="[^"]*"/,'')+'/>');
  let num=0;for(let i=5;i<T;i++)num=Math.max(num,valor(xml,'B'+i,ss)||0);
  xml=moverXml(xml,T,k);for(const t of tablas)t.xml=moverXml(t.xml,T,k);
  const filas=nuevos.map((x,i)=>{const r=T+i;let f=modelo.replace('<row r="5"',`<row r="${r}"`).replace(/(<c r="[A-Z]+)5"/g,`$1${r}"`);
   f=poner(f,'B'+r,num+i+1);f=datosBase(f,r,x,lib);f=calculados(f,r,x,lib);return lib?seguroFila(f,r,x):f}).join('');
  xml=xml.replace(new RegExp('<row r="'+(T+k)+'"'),m=>filas+m)}
 // Totales: se suma la diferencia entre la plantilla y las filas finales
 const tot=T+k;for(const[,c]of fila(xml,tot).matchAll(/<c r="([A-Z]+)\d+"/g)){const base=valor(xml0,c+T,ss);if(base===null||c==='B')continue;
  let d=0;for(let i=5;i<tot;i++)d+=(valor(xml,c+i,ss)||0)-(i<T?valor(xml0,c+i,ss)||0:0);
  if(d)xml=poner(xml,c+tot,base+d)}
 return xml}
function calculados(xml,r,x,lib){const y={...x,row:r};xml=lib?llenarLib(xml,[y]):llenar(xml,[y],corte);
 if(fd(x.fecha).slice(0,7)===corte.slice(0,7)){const c=x.sk+x.ab,i=x.si+x.ai+x.rev;[0,0,0,c,i,c+i].forEach((v,j)=>xml=poner(xml,col(9+j)+r,v))}return xml}
function seguroFila(xml,r,x){iniciar();const t=x.tar?x:TARIFAS[x.row]||{};xml=poner(xml,'AP'+r,t.tar||'');xml=poner(xml,'AS'+r,t.pct||0);
 const v={42:0,43:0,45:0,46:0,47:0},p=prima(t.tar,x.sk,t.pct||0);if(t.tar==='ESTANDAR'){v[42]=x.sk;v[43]=p}else if(t.tar==='DIFERENCIAL'){v[45]=x.sk;v[46]=p}else if(t.tar==='NS')v[47]=x.sk;
 for(const c in v)xml=poner(xml,col(+c)+r,v[c]);return xml}
async function generarReporte(z,L){
 const t=p=>z.file(p).async('string'),wx=await t('xl/workbook.xml'),rx=await t('xl/_rels/workbook.xml.rels');
 const ss=z.file('xl/sharedStrings.xml')?((await t('xl/sharedStrings.xml')).match(/<si>[\s\S]*?<\/si>/g)||[]).map(s=>[...s.matchAll(/<t[^>]*>([^<]*)<\/t>/g)].map(m=>m[1]).join('')):[];
 let insertado=false;
 for(const n of HOJAS){const lib=n==='LIBRANZA',hay=!!(lib?D.gob||D.fom||D.fm:D.fm),man=cambiados(n).length;const aut=lib&&!!leerLS('autorizados');if(!hay&&!man&&!aut)continue;
  const id=wx.match(new RegExp('<sheet [^>]*name="'+n+'"[^>]*r:id="([^"]+)"'))[1],rel=rx.match(/<Relationship [^>]*>/g).find(r=>r.includes('Id="'+id+'"')),p='xl/'+rel.match(/Target="\/?(?:xl\/)?([^"]+)"/)[1];
  const xml0=await t(p),lista=lib?LIB.map(x=>({...x,lin:'LIBRANZA'})):L;
  let xml=hay?(lib?llenarLib(xml0,LIB):llenar(xml0,L.filter(x=>x.lin===n),corte)):xml0;
  if(lib)xml=llenarSeguros(xml,LIB,corte);
  const tablas=[],rp=p.replace('worksheets/','worksheets/_rels/')+'.rels';
  if(z.file(rp))for(const m of(await t(rp)).matchAll(/Target="[^"]*(tables\/[^"]+)"/g))tablas.push({p:'xl/'+m[1],xml:await t('xl/'+m[1])});
  const antes=tablas.map(a=>a.xml).join();
  xml=manuales(n,xml,xml0,lista,hay,tablas,ss);
  if(lib)xml=bloqueAut(xml,tablas);
  if(tablas.map(a=>a.xml).join()!==antes)insertado=true;
  z.file(p,xml);for(const a of tablas)z.file(a.p,a.xml)}
 z.file('xl/workbook.xml',wx.replace('<calcPr ','<calcPr fullCalcOnLoad="1" '));
 if(insertado&&z.file('xl/calcChain.xml')){z.remove('xl/calcChain.xml');for(const p of['[Content_Types].xml','xl/_rels/workbook.xml.rels'])z.file(p,(await t(p)).replace(/<(Override|Relationship) [^>]*calcChain[^>]*\/>/,''))}
}
// Bloque CREDITOS AUTORIZADOS de la hoja Libranza
function bloqueAut(xml,tablas){iniciar();
 const t=tablas.find(a=>/ name="PEND"/.test(a.xml));if(!t)throw Error('No encontré el bloque de autorizados.');
 const[,h,fin]=t.xml.match(/ref="B(\d+):Q(\d+)"/).map(Number),ini=h+1,caben=fin-ini,k=Math.max(0,AUT.length-caben);
 const modelo=fila(xml,ini);
 if(k){xml=moverXml(xml,fin,k);for(const a of tablas)a.xml=moverXml(a.xml,fin,k)}
 let filas='';const tot={K:0,L:0,M:0};
 for(let i=0;i<caben+k;i++){const r=ini+i,a=AUT[i];let f=modelo.replace(`<row r="${ini}"`,`<row r="${r}"`).replace(new RegExp('(<c r="[A-Z]+)'+ini+'"','g'),`$1${r}"`);
  let v={B:'',C:'',D:'',E:'',F:'',G:'',H:'',I:'',J:'',K:'',L:0,M:0,N:'',O:'',P:0,Q:''};
  if(a){const cap=N(a.cap),int=Math.max(0,N(a.cuota)*N(a.n)-cap);tot.K+=cap;tot.L+=int;tot.M+=cap+int;
   v={B:i+1,C:N(a.cc),D:texto(a.nom),E:texto(a.mes),F:N(a.cred),G:N(a.cuota),H:N(a.n),I:texto(a.ref),J:texto(a.nl),K:cap,L:int,M:cap+int,N:texto(a.tar),O:N(a.pct)||'',P:cap,Q:prima(a.tar,cap,N(a.pct))}}
  for(const c in v)f=poner(f,c+r,v[c]);filas+=f}
 for(let i=0;i<caben;i++)xml=xml.replace(fila(xml,ini+i),'');
 const tr=fin+k;xml=xml.replace(new RegExp('<row r="'+tr+'"'),m=>filas+m);
 for(const c in tot)xml=poner(xml,c+tr,tot[c]);return xml}
