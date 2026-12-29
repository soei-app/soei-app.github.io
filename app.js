'use strict';
// SOEI · app instalable (P5). Aquí no van claves ni datos de empresas: todo se pide al SOEI con la sesión de cada persona.
const SITIO='https://script.google.com/macros/s/AKfycbwR1l_eDUrDcr47mlDynJInl90Gm9SIZTMTJwd6YYT71vS-3_ID93mJNGb9VUCYBnokJQ/exec';
const API=window.SOEI_API||SITIO,$=i=>document.getElementById(i);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const lee=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))||d}catch(e){return d}},pon=(k,v)=>{try{v==null?localStorage.removeItem(k):localStorage.setItem(k,JSON.stringify(v));return true}catch(e){return false}};
const K_SES='soei-app-ses',K_COLA='soei-app-cola';
const TITULO={ventas:'Una venta',gastos:'Un gasto',clientes:'Un cliente',agenda:'Una cita',encargos:'Un pedido',cotizaciones:'Una cotización',insumos:'Un insumo',catalogo:'Un producto con precio',meta:'La meta del mes'},NO_DIA=['catalogo','meta'],diario=()=>S.kits.filter(k=>!NO_DIA.includes(k.id));
let S=lee(K_SES,null),INSTALA=null,ENVIANDO=false,VISTA='',AVISO='';
const cola=()=>lee(K_COLA,[]),mia=()=>S?cola().filter(x=>x.u===S.usuario):[];
const nid=()=>'R-'+[...crypto.getRandomValues(new Uint8Array(4))].map(b=>b.toString(16).padStart(2,'0')).join('');
const hoy=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const plural=(n,a,b)=>n+' '+(n===1?a:b);

async function pide(f,d){
  const c=new AbortController(),t=setTimeout(()=>c.abort(),40000);let r;
  try{const x=await fetch(API,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({f,...d}),signal:c.signal,credentials:'omit'});r=await x.json()}
  catch(e){const z=new Error('No hay conexión con el SOEI. Revisa tu internet e intenta de nuevo.');z.red=true;throw z}
  finally{clearTimeout(t)}
  if(r&&r.ok)return r.r;
  const z=new Error(r&&r.e||'No se pudo. Intenta de nuevo.');z.red=!!(r&&r.reintentar);z.sesion=!!(r&&r.sesion);throw z;
}
// ----- «atrás» del celular (tarea 34): cada pantalla deja su marca en el historial y vuelve a la de antes. En el inicio, sale. -----
let NIV=(history.state||{}).n||0,IGN=0;
const esSrv=()=>VISTA==='srv'||VISTA==='esrv',esVta=()=>VISTA==='vtas'||VISTA==='nvta',esDoc=()=>VISTA==='docs'; // tareas 58, 59 y 60
const DE_MAS=['archivos','mensajes','guias','cuenta','ultimos','problema','mis'],BASE=['inicio','entrar'];
const CV=['clis','cli','ecli','cmsg','cmov'],deCli=()=>!!DC&&(VISTA==='forma'||VISTA==='editar'); // tarea 59a: DC = forma abierta desde una ficha
const padre=()=>!S?'entrar':deCli()||VISTA==='cmsg'||VISTA==='cmov'?'cli':VISTA==='cli'?'clis':VISTA==='ecli'?ECL.de:VISTA==='esrv'?'srv':VISTA==='nvta'||esDoc()&&DOCD?'vtas':esDoc()?conMenu()?'mas':'inicio':VISTA==='srv'||VISTA==='vtas'?conMenu()?'negocio':'inicio':VISTA==='clis'?conMenu()?'negocio':'inicio':VISTA==='preg'&&PMIS?'mis':VISTA==='lista'?conMenu()?deBoton(DE):'inicio':VISTA==='editar'?DE?'lista':'ultimos':VISTA==='forma'&&DE?'lista':VISTA==='calendario'&&conMenu()?'negocio':VISTA==='forma'&&conMenu()&&diario().length>1?'anotar':DE_MAS.includes(VISTA)&&conMenu()?'mas':'inicio';
const hondo=()=>BASE.includes(VISTA)?0:CV.includes(VISTA)||deCli()?(conMenu()?1:0)+(VISTA==='clis'?1:VISTA==='cli'||VISTA==='ecli'&&ECL.de==='clis'?2:3):VISTA==='preg'&&PMIS?conMenu()?3:2:VISTA==='esrv'||VISTA==='nvta'||esDoc()&&DOCD||VISTA==='editar'||(VISTA==='forma'&&DE)?conMenu()?3:2:S&&padre()!=='inicio'&&conMenu()?2:1;
function nivel(){const d=hondo();while(NIV<d)history.pushState({n:++NIV},'');if(NIV>d&&!IGN){IGN=1;history.go(d-NIV);NIV=d}}
function vuelve(){const p=padre();if(p==='entrar')return vEntrar();if(p==='mis')return vMis();if(p==='ultimos')return vUltimos();if(p==='lista')return vLista(DE);if(p==='clis')return vClis();if(p==='srv')return vSrv();if(p==='vtas')return vVtas(esDoc()?{ver:DOCD}:{});if(p==='cli')return vFicha(FIC.id);return p==='inicio'?vInicio():vMenu(p)}
addEventListener('popstate',e=>{const n=(e.state||{}).n||0;if(IGN){IGN=0;NIV=n;return nivel()}
  if(n>=NIV){NIV=n;return nivel()}NIV=n;if(sucio()&&!confirm('Tienes algo escrito sin guardar. ¿Volver y perderlo?'))return nivel();vuelve()});
function cab(t,s){if(VISTA!=='forma'&&VISTA!=='editar')DC='';barra();nivel();$('tit').textContent=t;$('sub').textContent=s||'';campana()}
function msg(t,c){const m=$('msg');if(m){m.textContent=t||'';m.className='msg '+(c||'')}}
function guardaSes(r){S=r;pon(K_SES,r)}

// ----- entrar -----
function vEntrar(aviso){
  VISTA='entrar';cab('Entra a tu negocio','El mismo usuario y contraseña del sitio del SOEI.');
  const n=cola().length;
  $('main').innerHTML=`${n?`<div class="caja aviso"><p>Hay ${plural(n,'registro guardado','registros guardados')} en este celular. Se envían cuando entre la persona que los escribió.</p></div>`:''}
  <form class="caja" id="fEntrar"><label>WhatsApp o correo<input id="usuario" autocomplete="username" autocapitalize="none" maxlength="120" required aria-describedby="uAy"></label><p class="suave" id="uAy">Usa el WhatsApp o el correo con el que te registraste en el SOEI.</p>
  <label>Contraseña<input id="clave" type="password" autocomplete="current-password" maxlength="200" required></label>
  <button class="btn">Entrar</button><span class="msg" id="msg" role="status"></span></form>
  <button type="button" class="btn g" id="bOlvide">Olvidé mi contraseña</button>${htmlInstalar()}`;
  if(aviso)msg(aviso,'mal');
}
function vCambiar(t){
  VISTA='cambiar';cab('Crea tu contraseña','La que te dieron era temporal.');
  $('main').innerHTML=`<form class="caja" id="fCambiar"><p class="suave">Mínimo 8 caracteres, con letras y números.</p><label>Contraseña nueva<input id="c1" type="password" autocomplete="new-password" maxlength="100" required></label><label>Escríbela otra vez<input id="c2" type="password" autocomplete="new-password" maxlength="100" required></label><button class="btn">Guardar y entrar</button><span class="msg" id="msg" role="status"></span></form>`;
  $('fCambiar').dataset.t=t;
}
// ----- recuperar la contraseña con un código al correo -----
const F_COD='<label>Código de 6 números<input id="cod" inputmode="numeric" autocomplete="one-time-code" maxlength="10" required></label>',F_MSG='<span class="msg" id="msg" role="status"></span></form>',F_VOL='<button type="button" class="btn g" id="bVolver">Volver</button>';
function vOlvide(u){
  VISTA='olvide';cab('Recupera tu contraseña','Te enviamos un código al correo de tu usuario.');
  $('main').innerHTML=`<form class="caja" id="fOlvide"><label>WhatsApp o correo<input id="usuario" autocomplete="username" autocapitalize="none" maxlength="120" required value="${esc(u||'')}"></label><button class="btn">Enviarme un código</button>${F_MSG}${F_VOL}`;
}
function vCodigo(u,t){
  VISTA='codigo';cab('Recupera tu contraseña','Escribe el código y crea una contraseña nueva.');
  $('main').innerHTML=`<form class="caja" id="fCodigo"><p>${esc(t)}</p><p class="suave">El código vence en 15 minutos.</p>${F_COD}<label>Contraseña nueva<input id="c1" type="password" autocomplete="new-password" maxlength="100" required></label><label>Escríbela otra vez<input id="c2" type="password" autocomplete="new-password" maxlength="100" required></label><p class="suave">Mínimo 8 caracteres, con letras y números.</p><button class="btn">Guardar y entrar</button>${F_MSG}<button type="button" class="btn g" id="bOlvide">Pedir otro código</button>${F_VOL}`;
  $('fCodigo').dataset.u=u;
}
// ----- agregar el correo -----
const K_NO=()=>'soei-app-correo-no|'+S.usuario;
const htmlCorreo=()=>S.sinCorreo&&Date.now()-lee(K_NO(),0)>7*864e5?'<div class="caja"><p><b>Agrega tu correo</b></p><p class="suave">Si olvidas tu contraseña, te enviamos un código y entras sin esperar a nadie.</p><button type="button" class="btn g" id="bCorreo">Agregar mi correo</button><button type="button" class="btn g" id="bCorreoNo">Ahora no</button></div>':'';
function vCorreo(t){
  VISTA='correo';cab('Agrega tu correo',t?'Escribe el código que te llegó.':'Para que puedas recuperar tu contraseña.');
  $('main').innerHTML=t?`<form class="caja" id="fConfirma"><p>${esc(t)}</p>${F_COD}<button class="btn">Confirmar mi correo</button>${F_MSG}<button type="button" class="btn g" id="bCorreo">Cambiar el correo</button>${F_VOL}`
  :`<form class="caja" id="fCorreo"><label>Tu correo<input id="mail" type="email" autocomplete="email" maxlength="120" required></label><label>Tu contraseña actual<input id="clave" type="password" autocomplete="current-password" maxlength="200" required></label><button class="btn">Enviarme un código</button>${F_MSG}${F_VOL}`;
}
function dentro(r){if(r.cambiar)return vCambiar(r.ticket);guardaSes(r);if(AV&&AV.u!==S.usuario)ponAV(null);vInicio();entrada()}
function sinSesion(){if(S)pon(K_SES,null);S=null;ponAV(null);pinCero();vEntrar('Tu sesión terminó. Entra de nuevo.')}

// ----- menú de cinco botones (tarea 35): mismos nombres e íconos del sitio -----
const MNU=[['inicio','Inicio','M3 11l9-8 9 8v10h-6v-6H9v6H3z'],['vender','Vender','M4 9v6h4l8 5V4L8 9zM19 9a4 4 0 0 1 0 6'],['anotar','Anotar','M4 20l1-5L16 4l4 4L9 19z'],['negocio','Negocio','M3 8h18v12H3zM9 8V5h6v3M3 13h18'],['mas','Más','M4 7h16M4 12h16M4 17h16']];
const K_VIEJO=()=>'soei-app-menu-viejo|'+S.usuario,K_AVISO=()=>'soei-app-menu-aviso|'+S.usuario,conMenu=()=>!!(S&&S.menu)&&!lee(K_VIEJO(),0);
function barra(){
  let n=$('mnu');const on=conMenu()&&(['forma','preg','rev','editar','lista','avisos','calendario',...DE_MAS,...CV].includes(VISTA)||esSrv()||esVta()||esDoc()||MNU.some(b=>b[0]===VISTA));document.body.classList.toggle('con-mnu',on);if(!on){if(n)n.remove();return}
  if(!n){n=document.createElement('nav');n.id='mnu';n.setAttribute('aria-label','Menú');$('main').after(n)}
  const a=CV.includes(VISTA)||esSrv()||esVta()||esDoc()&&DOCD||deCli()?'negocio':VISTA==='lista'||(DE&&(VISTA==='forma'||VISTA==='editar'))?deBoton(DE):VISTA==='forma'?'anotar':['preg','rev','avisos'].includes(VISTA)?'inicio':VISTA==='calendario'?'negocio':DE_MAS.includes(VISTA)||esDoc()||VISTA==='editar'?'mas':VISTA;n.innerHTML=MNU.map(b=>`<button type="button" data-mnu="${b[0]}"${a===b[0]?' aria-current="page"':''}><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${b[2]}"/></svg><span>${b[1]}</span></button>`).join('')}
const alSitio=(t,g)=>`<a class="mop" href="${esc(SITIO)}" target="_blank" rel="noopener noreferrer"><span>${esc(t)}<small>${g||'Se abre en el sitio completo'}</small></span></a>`;
const mBot=(a,t)=>`<button type="button" class="btn g" data-mnu="${a}">${t}</button>`;
const enApp_=k=>S.kits.some(x=>x.id===k),deBoton=k=>k==='clientes'&&S.clis?'negocio':['vender','negocio'].find(b=>((S.menu||{})[b]||[]).some(x=>x[0]===k))||'negocio';
const alKit=x=>enApp_(x[0])?`<button type="button" class="mop" data-lis="${esc(x[0])}"><span>${esc(x[1])}<small>Ver y anotar aquí</small></span></button>`:x[0]==='calendario'?aqui('calendario',x[1],'Citas, entregas, cobros y seguimientos'):alSitio(x[1]);
const aqui=(a,t,g)=>`<button type="button" class="mop" data-mnu="${a}"><span>${esc(t)}<small>${esc(g)}</small></span></button>`;
const SALIR='<button type="button" class="btn g" id="salir">Salir</button>';
function vMenu(v){DE='';
  if(v==='inicio')return vInicio();
  if(v==='anotar'&&diario().length===1)return vForma(diario()[0].id);
  VISTA=v;const M=S.menu,L=M[v]||[];let h='';
  if(v==='anotar'){cab('Anotar','¿Qué pasó hoy?');h=diario().length?`<div class="rejilla">${diario().map(k=>`<button type="button" class="btn" data-kit="${esc(k.id)}">${esc(TITULO[k.id]||k.n)}</button>`).join('')}</div>`:'<div class="caja"><p>Todavía no tienes herramientas para anotar desde aquí.</p></div>'}
  else if(v==='mas'){cab('Más','Tu cuenta y ayuda');h=alSitio('Mi avance')+(M.mensajes?aqui('mensajes','Mensajes con Daniel','Leer y responder aquí'):'')+(pin()?mBot('mis','Mis respuestas'):'')+(S.doc?aqui('docs','Mis documentos','Cotización, orden y recibo con tu imagen'):'')+mBot('ultimos','Lo último que guardé')+mBot('problema','Tengo un problema')+(M.guias?mBot('guias','Guías de uso'):'')+(M.arc!==undefined?aqui('archivos','Mi carpeta y mis archivos',M.arc?(M.arc===1?'Falta decir qué es 1':'Falta decir qué son '+M.arc):'Practica cómo compartirla'):'')+(S.sinCorreo?'<button type="button" class="btn g" id="bCorreo">Agregar mi correo</button>':'')+htmlInstalar()+(M.volver?mBot('viejo','Volver al menú anterior'):'')+mBot('cuenta','Mi cuenta')+SALIR}
  else{cab(v==='vender'?'Vender':'Negocio',v==='vender'?'Para conseguir clientes':'Todo en orden');h=L.length?L.map(alKit).join(''):`<div class="caja"><p>${v==='vender'?'Aquí van tu marca, tus publicaciones, tus precios y tus clientes.':'Aquí van tu agenda, tu inventario, tus gastos y quién te debe.'}</p><p class="suave">Todavía no tienes una herramienta aquí. Se abren según tu plan y lo que nos cuentas de tu negocio.</p></div>`+alSitio('Contar más de mi negocio');if(v==='vender')h=crpCaja()+h}
  $('main').innerHTML=h;scrollTo(0,0)}
// Tarea 50 · Conectar la carpeta de fotos. Solo llega si Daniel la encendió. La guía está en el sitio y aquí se dice.
const CRP_PASOS=['Toca «Conectar». Se abre el sitio completo: entra a «Mis herramientas» y luego a «Mi contenido».','Crea la carpeta en tu Google Drive con el nombre que te damos.','Compártela solo con el correo del SOEI y toca «Ya la compartí».'];
let CRPV=false;
function crpCaja(){const c=S.menu&&S.menu.crp;if(!c)return '';if(c.on&&c.arc)return aqui('archivos','Mi carpeta y mis archivos',c.arc===1?'Falta decir qué es 1':'Falta decir qué son '+c.arc);if(c.on)return `<p class="suave">${c.cel?'Tus fotos ya están llegando.':'Carpeta conectada.'} Para cambiarla, abre «Mi contenido» en el sitio.</p>`;
  if(!CRPV){CRPV=true;crpDice('tarjeta')}
  return `<div class="caja" id="crp"><h2>Mejores publicaciones con tus propias fotos</h2><p>Para crear mejor, conecta tu carpeta de fotos y videos de Google Drive al SOEI. Sigue los pasos o toca el botón azul «Conectar». El SOEI solo ve la carpeta que tú compartes, nada más.</p><button type="button" class="btn" data-crp="conectar">Conectar</button><details data-crp="pasos"><summary>Ver los pasos</summary><ol>${CRP_PASOS.map(x=>`<li>${x}</li>`).join('')}</ol></details><button type="button" class="btn g" data-crp="ahorano">Ahora no</button>${c.arc!==undefined?mBot('archivos','Practicar sin guardar'):''}<p class="suave">La guía se abre en el sitio completo.</p></div>`}
// Tarea 57 · documentos en la carpeta: un archivo a la vez, la práctica y qué no subir. Los textos llegan del servidor.
let ARC=null,ARP=-1,ARCC='';
const arB=(a,t,g,v)=>`<button type="button" class="btn${g?' g':''}" data-arc="${a}"${v===undefined?'':` data-v="${esc(v)}"`}>${t}</button>`;
async function vArc(){VISTA='archivos';ARP=-1;ARCC='';cab('Mi carpeta','Tus fotos y documentos, en un espacio tuyo');$('main').innerHTML='<span class="msg" id="msg" role="status">Cargando…</span>';
  try{ARC=await pide('archivos',{tok:S.tok});if(VISTA==='archivos')arPinta()}catch(e){if(e.sesion)return sinSesion();if(VISTA==='archivos'){msg(e.message,'mal');$('main').insertAdjacentHTML('beforeend',mBot('archivos','Intentar otra vez'))}}}
const arPieza=x=>{const t=esc(x[1]);return x[0]==='t'?`<small>${t}</small>`:x[0]==='v'?`<div><small>${t}</small><div class="arV">${esc(x[2])}</div></div>`:x[0]==='c'||x[0]==='f'?`<div class="arF"><svg viewBox="0 0 32 32" width="30" height="30" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round" aria-hidden="true"><path d="${x[0]==='c'?'M3 8h10l3 4h13v14H3z':'M7 3h12l6 6v20H7zM19 3v6h6'}"/></svg><span>${t}</span></div>`:x[0]==='x'?`<button type="button" class="arX" disabled>${t}</button>`:`<button type="button" class="arX arHoy" data-arc="toca"${x[2]?` aria-label="${esc(x[2])}"`:''}>${t}</button>`};
function arPinta(t,c){const a=ARC,x=a.pr[ARP],n=x&&x[0],p=a.pend,E=Object.keys(a.es),ops=(y,g)=>`<div class="ops">${E.filter(k=>k!=='logo'||y.img).map(k=>arB('es',esc(a.es[k])+(y.sug===k?' (¿es este?)':''),y.sug!==k,k)).join('')}</div>`;let h=`<span class="msg ${c||'ok'}" id="msg" role="status">${esc(t||'')}</span>`;
  if(ARP>=0)h+=x?`<div class="caja" id="arPr"><p class="arAv"><b>Práctica: no se guarda</b></p><p class="suave">Paso ${n+1} de ${a.pasos.length}</p><h2 id="arT" tabindex="-1">${esc(a.pasos[n])}</h2><p>${esc(x[1])}</p><div class="arDr"><b>${esc(x[2])}</b>${x[3].map(arPieza).join('')}</div><p class="suave">Toca lo que está en amarillo.</p>${arB('atras',ARP?'Atrás':'Salir de la práctica',1)}</div>`:`<div class="caja" id="arPr"><h2 id="arT" tabindex="-1">¡Así queda conectada tu carpeta!</h2><p>Esta práctica no creó nada en tu Drive.</p>${arB('cierra','Terminar')}${arB('practica','Repetir la práctica',1)}</div>`;
  else h+=(p?`<div class="caja" data-arcid="${esc(p.id)}"><p class="suave">${a.falta===1?'Falta 1 archivo':'Faltan '+a.falta+' archivos'}</p>${p.es?`<h2>¿«${esc(p.n)}» trae el nombre, la dirección o la cédula de un cliente?</h2>${arB('datos','No',1,'No')+arB('datos','Sí',1,'Sí')}`:`<h2>¿Qué es este archivo?</h2><p class="largo">${esc(p.n)}${p.sub?` <span class="suave">en «${esc(p.sub)}»</span>`:''}</p>${ops(p)}`}</div>`:'')
    +(a.precios?`<div class="caja"><h2>Confirma tus precios</h2><p>Subiste un archivo de precios. Revísalos una vez para no publicar uno equivocado.</p>${alSitio('Revisar mis precios')}</div>`:'')
    +(a.L.length?`<details class="caja"${ARCC?' open':''}><summary>Archivos que ya reconocimos (${a.L.length})</summary>${a.L.map(y=>`<div class="arR" data-arcid="${esc(y.id)}"><span><b>${esc(y.n)}</b><small>${esc(a.es[y.es]||'')}${y.solo?' · por su subcarpeta':''}${y.datos==='Sí'?' · no se usa: trae datos de un cliente':''}</small></span>${ARCC===y.id?ops(y)+(y.pdf?`<span>¿Trae el nombre, la dirección o la cédula de un cliente?</span>${arB('datos','No',1,'No')}${arB('datos','Sí',1,'Sí')}`:''):arB('cambia','Cambiar',1)}</div>`).join('')}</details>`:'')
    +`<div class="caja"><h2>${a.con||a.cel?'Cómo subir y ordenar':'Comparte tu carpeta'}</h2>${arB('practica','Practicar sin guardar',a.con)}<p><b>Para ordenar, si quieres.</b> Usa solo las que necesites:</p>${a.dirs.map(d=>`<div class="arR"><span>${esc(d)}</span>${arB('copia','Copiar',1,d)}</div>`).join('')}<p>Si no sabes dónde va algo, déjalo en «5 Por clasificar» y te preguntamos después.</p><p><b>Qué puedes subir.</b> ${esc(a.tipos)}</p><p><b>No subas.</b> ${esc(a.no)}</p></div>`+alSitio(a.con?'Buscar lo nuevo de mi carpeta':'Conectar mi carpeta');
  $('main').innerHTML=h;const f=$('arT');scrollTo(0,0);if(f){f.focus({preventScroll:true});$('arPr').scrollIntoView({block:'start'})}}
document.addEventListener('click',async e=>{const b=e.target.closest('[data-arc]');if(!b||b.disabled||!S||!ARC||VISTA!=='archivos')return;const a=b.dataset.arc,i=b.closest('[data-arcid]'),dice=()=>{const x=ARC.pr[ARP],y=ARC.pr[ARP-1];if(!x)crpDice('prfin');else if(!y||y[0]!==x[0])crpDice('pr'+(x[0]+1))};
  if(a==='practica'){ARP=0;dice();return arPinta()}if(a==='toca'){ARP++;dice();return arPinta()}if(a==='atras'){ARP--;return arPinta()}if(a==='cierra'){ARP=-1;return arPinta()}
  if(a==='copia'){crpDice('subcarpeta');try{await navigator.clipboard.writeText(b.dataset.v);b.textContent='Copiado'}catch(x){msg('No se pudo copiar. Escribe este nombre: '+b.dataset.v,'mal');scrollTo(0,0)}return}
  if(a==='cambia'){ARCC=i.dataset.arcid;return arPinta()}
  if(navigator.onLine===false){msg('Esto necesita internet.','mal');return scrollTo(0,0)}
  $('main').querySelectorAll('button').forEach(x=>{x.disabled=true});msg('Un momento…');
  try{const r=await pide('archivo',{tok:S.tok,id:i.dataset.arcid,[a]:b.dataset.v});if(VISTA!=='archivos')return;ARC=r;ARCC='';if(S.menu){S.menu.arc=r.falta;if(S.menu.crp)S.menu.crp.arc=r.falta;guardaSes(S)}arPinta(r.nota)}catch(x){if(x.sesion)return sinSesion();if(VISTA==='archivos')arPinta(x.message,'mal')}});
const crpDice=k=>pide('carpeta',{tok:S.tok,k}).catch(()=>{});
document.addEventListener('click',e=>{const b=e.target.closest('button[data-crp]');if(!b||!S)return;const k=b.dataset.crp;if(navigator.onLine===false)return msg('Esto necesita internet.','mal');crpDice(k);if(k==='conectar')return abreSitio();delete S.menu.crp;guardaSes(S);$('crp').remove()});
document.addEventListener('toggle',e=>{if(e.target.dataset&&e.target.dataset.crp==='pasos'&&e.target.open&&S)crpDice('pasos')},true);
const htmlAvisoMenu=()=>lee(K_AVISO(),0)?'':`<div class="caja aviso"><p><b>Cambiamos el orden.</b> Ahora todo está en los cinco botones de abajo. Tus datos siguen iguales.</p>${mBot('visto','Entendido')}${S.menu.volver?mBot('viejo','Volver al menú anterior'):''}</div>`;

// ----- «Mi avance» (tarea 37): el SOEI calcula, la app solo muestra. Lo último queda en el celular para verlo sin internet. -----
const K_AV='soei-app-av',VISITA=6*36e5;let AV=lee(K_AV,null),VIO=0,TURNO=Promise.resolve();
const ponAV=v=>{AV=v;pon(K_AV,v)},plata=n=>'$'+Math.round(Number(n)||0).toString().replace(/\B(?=(\d{3})+(?!\d))/g,'.');
const miAV=()=>AV&&S&&AV.u===S.usuario?AV:null,ponQ=q=>{if(miAV())ponAV({...AV,q:q})};
let CLQ={q:'',falta:false,p:1},FIC=null,ECL=null,CLIOP=null,DC='',PRE=null;
const enCola=pid=>mia().some(x=>x.d&&x.d.pid===pid);
/** Trae el avance, de uno en uno. «entra»: es una visita nueva y puede venir una pregunta. */
function trae(entra,tras){return TURNO=TURNO.then(()=>traeYa(entra,tras)).catch(()=>{})}
async function traeYa(entra,tras){
  if(!S)return;const yo=S.usuario,a=miAV(),id=a&&a.q?a.q.id:'';
  try{const r=await pide('avance',{tok:S.tok,entra:!!entra,pin:true,q:a&&a.pin?a.pin.q?a.pin.q.id:'':id,salta:enviando()});if(!S||S.usuario!==yo)return;
    const b=miAV(),q=r.q&&!enCola(r.q.id)?r.q:b&&b.q&&(r.viva||b.q.id!==id)&&!enCola(b.q.id)?b.q:null;ponAV({u:yo,h:Date.now(),pct:r.pct,paso:r.paso,meta:r.meta,q,guia:r.guia||null,cam:r.cam||null,av:r.av||[],pin:r.pin||null,cli:r.cli||undefined});campana();if(VISTA==='avisos')vAvisos();
    if(tras){const t=subio(b?b.pct:null);if(VISTA==='inicio')vInicio(tras+' '+t,'ok');else if(VISTA==='forma'&&$('msg').classList.contains('ok'))msg(tras+' '+t,'ok')}else repinta()}
  catch(e){if(e.sesion){if(!['forma','preg','rev','editar','cuenta','problema','mensajes','ecli','cmsg','cmov','esrv','nvta'].includes(VISTA))sinSesion()}else if(miAV()){ponAV({...AV,viejo:true});if(!tras)repinta()}}
}
/** Lo que cambió al guardar, sin prometer. */
function subio(de){const a=miAV(),n=a.pct;if(de!=null&&n>de)return `Tu avance subió de ${de} % a ${n} %.`;return `Tu avance va en ${n} %.`+(a.paso.k==='fal'?' Sigue: '+a.paso.t+'.':'')}
function repinta(){if(VISTA==='inicio'){const m=AVISO?null:$('msg');vInicio(m&&m.textContent,m&&m.className.replace('msg','').trim())}}
function entrada(){VIO=Date.now();PH=null;enviar();trae(true)}
const aBot=(a,t,g)=>`<button type="button" class="btn${g?' g':''}" data-av="${esc(a)}">${esc(t)}</button>`,aSitio=t=>`<a class="btn g" href="${esc(SITIO)}" target="_blank" rel="noopener noreferrer">${esc(t)}</a>`;
const barraPct=(n,t)=>`<progress max="100" value="${Math.max(0,Math.min(100,n))}" aria-label="${esc(t)}"></progress>`;
function htmlPaso(){
  const a=miAV(),p=a&&a.paso||{k:'anotar'},c=(t,s,b)=>`<div class="caja" id="paso"><h2>Tu siguiente paso</h2><p><b>${esc(t)}</b></p>${s?`<p class="suave">${esc(s)}</p>`:''}${b}</div>`;
  if(p.k==='mensajes')return c(p.n>1?`Daniel te escribió ${p.n} mensajes`:'Daniel te escribió','','<button type="button" class="btn" data-mnu="mensajes">Leer</button>');
  if(p.k==='rev'&&!mia().some(x=>x.f==='revision'))return c('Cuéntanos cómo te fue esta semana','Son tres preguntas cortas.',aBot('rev','Hacer mi revisión'));
  if(p.k==='fal'){const k=!p.r&&S.kits.some(x=>x.id===p.kit);return c(p.t,(p.por||'Para mejorar en '+p.a+'.')+(k?'':' Se hace en el sitio completo.'),k?`<button type="button" class="btn" data-kit="${esc(p.kit)}">Anotar</button>`:aSitio('Abrir el sitio'))}
  return conMenu()&&diario().length?c('Anota lo que pasó hoy','Con eso sube tu avance.','<button type="button" class="btn" data-mnu="anotar">Anotar</button>'):'';
}
/** Lo que se toca de una vez va en el inicio; lo que se escribe abre su pantalla. */
function htmlPreg(){return pin()?htmlPin():htmlTarjeta(miAV()&&AV.q)}
function htmlTarjeta(q,id){
  if(!q)return '';let b='';const aBot=(a,t,g)=>`<button type="button" class="btn${g?' g':''}" data-av="${esc(a)}"${id?` data-id="${esc(q.id)}"`:''}>${esc(t)}</button>`,I=id?` data-id="${esc(q.id)}"`:'';
  if(q.tipo==='sitio')b=id?`<p class="suave">Esta todavía no se puede responder en la app.</p><button type="button" class="btn g" data-pin="sitio"${I}>Responder en el sitio</button>`:aSitio('Responder en el sitio');
  else if(q.otro)b=q.otro.map((o,i)=>aBot(i===1?'c':'v|'+o[0],o[1],1)).join('');
  else if(q.ya)b=`<p>Ya lo tenemos: <b>${esc(q.ya)}</b>. ¿Sigue igual?</p>`+aBot('c','Sí',1)+aBot('abre','Cambiar',1);
  else if(q.tipo==='op')b=q.ops.map(o=>aBot('v|'+o,o,1)).join('');
  else b=aBot('abre','Responder',1);
  return `<div class="caja" id="preg"><h2>Una pregunta corta</h2><p><b>${esc(q.t)}</b></p>${q.para?`<p class="suave">Para qué sirve: ${esc(q.para)}</p>`:''}${q.nota?`<p class="suave">${esc(q.nota)}</p>`:''}<div class="ops">${b}</div>${htmlSaltar(q,I)}</div>`;
}
const htmlSaltar=(q,I)=>`<div class="fila">${q.nose?`<button type="button" class="lnk" data-av="nose"${I}>No sé</button>`:''}${q.corrige?'':`<button type="button" class="lnk" data-av="ahorano"${I}>Ahora no</button>`}${q.no?`<button type="button" class="lnk" data-av="noaplica"${I}>${esc(q.no)}</button>`:''}</div>`;
// ----- tarea 56: las preguntas se responden en Inicio (la enciende Daniel por empresa; si no llega «pin», todo sigue como antes) -----
let PH=null,PMIS=false,PQA=null,MIS=null,MISP=1,LOGOSEL=null;const VOY=new Set();
const pin=()=>miAV()&&AV.pin||null,pinCero=()=>{CLQ={q:'',falta:false,p:1};FIC=ECL=CLIOP=PRE=null;DC='';PH=null;PMIS=false;PQA=null;MIS=null;MISP=1;LOGOSEL=null;SRQ={q:'',lin:'',p:1,fuera:false,abre:''};SRR=ESR=null};
const enviando=()=>mia().map(x=>x.d&&x.d.pid).filter(Boolean);
const qDe=id=>{const p=pin();return [p&&p.q].concat(p?p.falta:[],MIS?MIS.L:[],PQA).find(q=>q&&q.id===id)};
/** Inicio: la pregunta más importante; al responder, la siguiente sale solo si la pide. Abajo, lo que quedó a medias. */
function htmlPin(){
  const p=pin();let h='';
  if(PH){if(!PH.luego)h=`<div class="caja" id="preg"><p role="status"><b>${esc(PH.t)}</b></p>${PH.espera||PH.fin?'':'<button type="button" class="btn" data-pin="otra">Otra pregunta</button><button type="button" class="btn g" data-pin="luego">Seguir después</button>'}</div>`}
  else if(p.q&&!enCola(p.q.id))h=htmlTarjeta(p.q,true);
  const F=p.falta.filter(q=>!enCola(q.id));
  if(F.length)h+=`<div class="caja" id="falta"><h2>Te falta terminar</h2>${F.map(q=>`<button type="button" class="mop" data-av="abre" data-id="${esc(q.id)}"><span>${esc(q.t)}<small>Toca para terminar</small></span></button>`).join('')}${p.nf>p.falta.length?`<p class="suave">Hay ${p.nf-p.falta.length} más: salen al terminar estas.</p>`:''}</div>`;
  return h;
}
async function otraPreg(b){
  if(b.disabled)return;b.disabled=true;msg('Buscando.');const yo=S.usuario;
  try{const r=await pide('preguntas',{tok:S.tok,salta:enviando()});if(!S||S.usuario!==yo||!miAV())return;
    if(!r.on){PH=null;ponAV({...AV,pin:null});trae(false);return vInicio()}
    ponAV({...AV,pin:{q:r.q,falta:r.falta,nf:r.nf,mas:r.mas}});PH=r.q?null:{fin:true,t:r.nf?'No hay más preguntas nuevas. Termina las de abajo cuando puedas.':'Por ahora no hay más preguntas. ¡Gracias!'};
    if(VISTA==='inicio'){vInicio();const e=$('preg');if(e)e.scrollIntoView({block:'center'})}}
  catch(e){if(e.sesion)return sinSesion();b.disabled=false;msg(e.red?'La siguiente sale cuando vuelva la conexión.':e.message,'mal')}
}
// ----- Mis respuestas: ver y corregir -----
async function vMis(t){
  VISTA='mis';DE='';PMIS=false;cab('Mis respuestas','Para verlas y corregirlas.');$('main').innerHTML='<span class="msg" id="msg" role="status">Cargando.</span>'+VOLVER;const yo=S.usuario;
  try{const r=await pide('preguntas',{tok:S.tok,op:'mis',p:MISP});if(!S||S.usuario!==yo||VISTA!=='mis')return;MIS=r.on?r:{L:[],pags:1,p:1,off:true};MISP=MIS.p;misPinta(t)}
  catch(e){if(e.sesion)return sinSesion();if(VISTA==='mis')msg(e.message,'mal')}
}
const MIS_EST={'no aplica':'No aplica','por revisar':'Por revisar'};
function misPinta(t){
  const r=MIS;
  $('main').innerHTML=`<span class="msg" id="msg" role="status"></span><div id="cola">${htmlCola()}</div>${r.L.map(q=>`<div class="caja"><p><b>${esc(q.t)}</b></p><p class="largo">${esc(q.r)}</p>${MIS_EST[q.est]?`<p class="suave">${MIS_EST[q.est]}</p>`:''}${q.tipo==='sitio'?`<button type="button" class="btn g" data-pin="sitio" data-id="${esc(q.id)}">Corregir en el sitio</button>`:enCola(q.id)?'<p class="suave">Tu cambio está por enviarse.</p>':`<button type="button" class="btn g" data-pin="corregir" data-id="${esc(q.id)}">Corregir</button>`}</div>`).join('')||`<div class="caja"><p>${r.off?'Esta sección no está disponible.':'Todavía no has respondido preguntas. Salen en Inicio.'}</p></div>`}
  ${r.pags>1?`<div class="pags"><button type="button" class="btn g" data-mp="${r.p-1}"${r.p>1?'':' disabled'}>Anterior</button><span>${r.p} de ${r.pags}</span><button type="button" class="btn g" data-mp="${r.p+1}"${r.p<r.pags?'':' disabled'}>Siguiente</button></div>`:''}${VOLVER}`;msg(t,'ok');scrollTo(0,0);
}
// ----- precios, videos y logo dentro de la app -----
const NUM=/^\s*\$?\s*\d[\d.,\s]*$/;
const toggle=(a,t,on,v)=>`<button type="button" class="btn g" data-pin="${a}"${v===undefined?'':` data-v="${esc(v)}"`} aria-pressed="${!!on}">${esc(t)}</button>`;
const parNuevo=i=>`<div class="grupo" data-nuevo><label>Producto o servicio<input name="ni${i}" maxlength="120" autocomplete="off"></label><label>Precio<input name="np${i}" maxlength="15" inputmode="decimal" autocomplete="off"></label></div>`;
const parVideo=(v,i)=>`<div class="grupo" data-video><label>¿Cuál video? (de qué trata o su fecha)<input name="vn${i}" maxlength="120" autocomplete="off" value="${esc(v.video||'')}"></label><div class="ops"><b>¿Autorizaron publicarlo?</b>${toggle('si','Sí',v.si==='Sí','Sí')}${toggle('si','No',v.si==='No','No')}</div><input type="hidden" name="vs${i}" value="${esc(v.si||'')}"></div>`;
function cuerpoPin(q){
  if(q.tipo==='precios'){const M={};(q.marcas||[]).forEach(m=>M[m.rid]=m);
    return `<p class="suave">${q.cat.length?'Toca «Está bien» o escribe el precio correcto. Puedes guardar lo que alcances y terminar después.':'Escribe tus productos o servicios y cuánto valen.'}</p>${q.cat.map((c,i)=>{const m=M[c.rid]||{},cambia=m.accion==='corregir'&&Number(m.precio)!==Number(c.precio),ok=!!m.accion&&!cambia;
      return `<div class="grupo prec" data-rid="${esc(c.rid)}"><p><b>${esc(c.item)}</b> <span class="suave">${c.precio>0?plata(c.precio):'sin precio'}</span></p>${c.precio>0?toggle('ok','Está bien',ok):''}<input type="hidden" name="k${i}" value="${ok?1:''}"><input name="c${i}" aria-label="Precio correcto de ${esc(c.item)}" placeholder="${c.precio>0?'Nuevo precio':'Escribe el precio'}" maxlength="15" inputmode="decimal" autocomplete="off" value="${cambia?esc(m.precio):''}"></div>`}).join('')}<div id="nuevos">${q.cat.length?'':parNuevo(0)}</div><button type="button" class="btn g" data-pin="masp">${q.cat.length?'Agregar uno que falta':'Agregar otro'}</button>`}
  if(q.tipo==='videos')return `<div id="videos">${(q.vids.length?q.vids:[{}]).map(parVideo).join('')}</div><button type="button" class="btn g" data-pin="masv">Agregar otro video</button>`;
  return `${q.tieneLogo?'<p class="suave">Ya tenemos un logo guardado. Sube otro solo si ese no es el tuyo.</p>':''}<label>Escoge tu logo (PNG o JPG)<input type="file" id="lgf" accept="image/png,image/jpeg"></label><canvas id="lgv" class="lgv" hidden></canvas><input type="hidden" name="logo">${q.tieneLogo||q.corrige?'':'<button type="button" class="btn g" data-pin="notengo">No tengo logo</button>'}`;
}
const LG_TOPE=2*1024*1024;
/** El logo se achica en el celular para que quepa en la cola si no hay internet. */
async function lgLee(i){
  const x=i.files&&i.files[0],f=$('fPreg');LOGOSEL=null;if(!x||!f)return;f.querySelector('[name=logo]').value='';$('lgv').hidden=true;
  if(!/^image\/(png|jpeg)$/.test(x.type))return msg('El logo debe ser una imagen PNG o JPG.','mal');
  msg('Preparando la imagen.');let datos='';
  try{const im=await createImageBitmap(x),c=$('lgv');for(const lado of [1200,800,500]){const k=Math.min(1,lado/Math.max(im.width,im.height));c.width=Math.max(1,Math.round(im.width*k));c.height=Math.max(1,Math.round(im.height*k));c.getContext('2d').drawImage(im,0,0,c.width,c.height);datos=c.toDataURL(x.type,.9);if(datos.length<700000)break}c.hidden=false}
  catch(e){datos='';if(x.size<=LG_TOPE)try{datos=await new Promise((si,no)=>{const r=new FileReader();r.onload=()=>si(r.result);r.onerror=no;r.readAsDataURL(x)})}catch(z){}}
  if(!f.isConnected)return;if(!datos||datos.length>LG_TOPE*1.37)return msg('No se pudo preparar esa imagen. Escoge otra de menos de 2 MB.','mal');
  LOGOSEL=datos;f.querySelector('[name=logo]').value='1';msg('Revisa que sea tu logo y toca «Guardar».','ok');
}
document.addEventListener('change',e=>{if(e.target.id==='lgf')lgLee(e.target)});
/** Lo que se manda según la pregunta; con un aviso si algo no sirve (así no se pierde al enviarse después). */
function armaPin(f,q){
  const v=leeForma(f),val=n=>{const i=f.querySelector('[name="'+n+'"]');return i?i.value.trim():''};
  if(q.tipo==='precios'){const items=[],nuevos=[];let mal='';
    [...f.querySelectorAll('.prec')].forEach((r,i)=>{const p=val('c'+i);if(p){if(!NUM.test(p))mal=p;items.push({rid:r.dataset.rid,accion:'corregir',precio:p})}else if(val('k'+i))items.push({rid:r.dataset.rid,accion:'ok'})});
    f.querySelectorAll('[data-nuevo]').forEach((r,i)=>{const item=val('ni'+i),precio=val('np'+i);if(!item&&!precio)return;if(!item||!precio)mal=mal||'-';else if(!NUM.test(precio))mal=precio;nuevos.push({item,precio})});
    if(mal)return {error:mal==='-'?'Cada producto nuevo necesita nombre y precio.':'Escribe el precio solo con números, por ejemplo 45000.'};
    return items.length||nuevos.length?{d:{items,nuevos}}:{error:'Toca «Está bien» o escribe al menos un precio.'}}
  if(q.tipo==='videos'){const videos=[...f.querySelectorAll('[data-video]')].map((r,i)=>({video:val('vn'+i),si:val('vs'+i)})).filter(x=>x.video||x.si);
    return !videos.length||videos.some(x=>!x.video)?{error:'Escribe cuál es el video y toca Sí o No.'}:{d:{videos}}}
  if(q.tipo==='logo')return LOGOSEL?{d:{datos:LOGOSEL},f:'logo'}:{error:'Escoge la imagen de tu logo.'};
  if(!v.valor)return {error:'Escribe o toca una respuesta antes de guardar.'};
  if(q.tipo==='numero'&&!NUM.test(v.valor))return {error:'Escribe solo el número, sin letras.'};
  return {d:{...v,...(q.saldo!=null?{saldo:q.saldo}:{})}};
}
function clicPin(b){
  const a=b.dataset.pin,f=$('fPreg');
  if(a==='otra')return otraPreg(b);
  if(a==='luego'){PH={luego:true};return vInicio()}
  if(a==='sitio'){if(navigator.onLine===false)return msg('Esto se hace en el sitio y necesita internet.','mal');abreSitio();return pide('preguntas',{tok:S.tok,op:'sitio',pid:b.dataset.id}).catch(()=>{})}
  if(a==='corregir'){const q=qDe(b.dataset.id);if(!q)return;PMIS=true;return vPreg(q)}
  if(!f)return;
  if(a==='ok'){const on=b.getAttribute('aria-pressed')!=='true',r=b.closest('.prec');b.setAttribute('aria-pressed',on);r.querySelector('input[type=hidden]').value=on?1:'';if(on)r.querySelector('input:not([type=hidden])').value='';return}
  if(a==='si'){const r=b.closest('[data-video]');r.querySelectorAll('[data-pin=si]').forEach(x=>x.setAttribute('aria-pressed',x===b));r.querySelector('input[type=hidden]').value=b.dataset.v;return}
  if(a==='masp')return $('nuevos').insertAdjacentHTML('beforeend',parNuevo(f.querySelectorAll('[data-nuevo]').length));
  if(a==='masv')return $('videos').insertAdjacentHTML('beforeend',parVideo({},f.querySelectorAll('[data-video]').length));
  if(a==='notengo')return contesta({valor:'No tengo'},PQA);
}
document.addEventListener('input',e=>{const r=e.target.closest&&e.target.closest('.prec');if(r&&e.target.value&&e.target.type!=='hidden'){const b=r.querySelector('[data-pin=ok]');if(b){b.setAttribute('aria-pressed','false');r.querySelector('input[type=hidden]').value=''}}});

function htmlMeta(){
  const a=miAV();if(!a)return '';const m=a.meta,v=n=>/^Ventas/.test(m.ind)?plata(n):Number(n).toLocaleString('es-CO');
  return `<div class="caja" id="avance">${a.viejo?`<p class="suave">Sin conexión. Esto es del ${esc(new Date(a.h).toLocaleString('es-CO',{day:'numeric',month:'long',hour:'numeric',minute:'2-digit'}))}</p>`:''}${m&&m.ind?`<h2>Tu meta</h2><p>${esc(m.ind)}: <b>${m.hoy==null?m.base==null?'sin dato todavía':'empezaste en '+esc(v(m.base)):esc(v(m.hoy))}</b>${m.meta==null?'':m.hoy==null&&m.base!=null?'. Tu meta es '+esc(v(m.meta)):' de '+esc(v(m.meta))}</p>${m.hoy==null&&m.base!=null?'<p class="suave">Cuando anotes tu semana, aquí ves cuánto avanzas.</p>':''}${m.hoy==null||m.pct==null?'':barraPct(m.pct,'Tu meta')}`:m?`<h2>Tu meta</h2><p>${m.t?esc(m.t):'Todavía no tienes una meta escrita. Ponla en el sitio completo.'}</p>`:''}<h2>Tu avance: ${a.pct} %</h2>${barraPct(a.pct,'Tu avance')}</div>`;
}
const htmlAvance=()=>htmlPreg()+htmlMeta()+htmlRuta();
/** Ruta de avance (tarea 40): lo que ganó sale una vez; después, en qué va. */
function htmlLogro(){const c=miAV()&&AV.cam,g=c&&c.logro;if(!g)return '';ponAV({...AV,cam:{...c,logro:null}});pide('camino',{tok:S.tok}).catch(()=>{});setTimeout(()=>scrollTo(0,0));return `<div class="caja aviso" id="logro"><p><b>${esc(g.t)}</b></p><p>${esc(g.q)}</p><p class="suave">Ahora vas en: ${esc(g.et)}.</p></div>`}
function htmlRuta(){const c=miAV()&&AV.cam;if(!c||!c.mar.length)return '';return `<div class="caja" id="ruta"><h2>Tu ruta</h2>${c.meta?`<p>Tu meta: <b>${esc(c.meta)}</b></p>`:''}${c.mar.map(m=>`<p><b>${esc(m.m)}</b>: vas en ${esc(m.et)}</p>${barraPct(m.pct,'Lo básico de '+m.m)}`).join('')}${c.cerradas.length?`<details><summary>Lo que se abre después</summary>${c.cerradas.map(x=>`<p><b>${esc(x.n)}</b><br><span class="suave">${esc(x.t)}</span></p>`).join('')}</details>`:''}</div>`}
// ----- primer día y guías cortas (tarea 36): el texto y el paso los decide el SOEI. Una a la vez y sin otra pregunta al lado. -----
const guiaYa=()=>{const g=miAV()&&AV.guia;return g&&(g.k!=='dia'||conMenu())?g:null},gBot=(a,t,g)=>`<button type="button" class="btn${g?' g':''}" data-gd="${esc(a)}">${esc(t)}</button>`;
function htmlGuia(G){
  const dia=G.k==='dia',b=G.fin?gBot('fin',dia&&G.de===1?'Entendido':'Listo'):G.p===1?gBot('2','Siguiente'):G.ops.map((x,i)=>gBot('ir|'+x[0],G.ops.length>1?x[1]:'Abrir «'+x[1]+'»',i>0)).join('');
  if(G.nueva){ponAV({...AV,guia:{...G,nueva:false}});pon(K_AVISO(),1);pide('guia',{tok:S.tok,k:G.k,que:'ini'}).catch(()=>{})}
  return `<div class="caja" id="guia"><p class="suave">${dia?'Primer día':'Guía corta'}${G.de>1?` · Paso ${G.p} de ${G.de}`:''}</p><h2>${dia?'Conoce tu SOEI':esc(G.n)}</h2><p>${esc(G.t)}</p>${G.bot?`<ul>${G.bot.map(x=>`<li><b>${esc(x[0])}:</b> ${esc(x[1])}</li>`).join('')}</ul>`:''}${b}${G.fin?'':gBot('sin',dia&&G.p===2?'Dejarlo para después':'Saltar',1)}</div>`}
async function guiaClic(b){
  const [a,k]=b.dataset.gd.split('|'),G=miAV()&&AV.guia,yo=S.usuario,va=q=>pide('guia',{tok:S.tok,k:a==='rep'?k:G.k,que:q});if(!G&&a!=='rep')return;
  if(a==='ir'&&k!=='calendario'){if(S.kits.some(x=>x.id===k))return vForma(k);return navigator.onLine===false?msg('Esto se hace en el sitio y necesita internet.','mal'):abreSitio()}
  if(a==='ir')abreSitio();
  const B=[...document.querySelectorAll('[data-gd]')];B.forEach(x=>x.disabled=true);
  try{const r=await va(a==='ir'?'fin':a);if(!S||S.usuario!==yo)return;if(miAV())ponAV({...AV,guia:r||null});if(['inicio','guias'].includes(VISTA)){vInicio();scrollTo(0,0)}}
  catch(e){if(e.sesion)return sinSesion();B.forEach(x=>x.disabled=false);msg(e.message,'mal')}}
async function vGuias(){
  VISTA='guias';cab('Guías de uso','Toca una para verla otra vez.');$('main').innerHTML='<span class="msg" id="msg" role="status">Cargando…</span>';
  try{const L=await pide('guias',{tok:S.tok});if(VISTA!=='guias')return;$('main').innerHTML='<span class="msg" id="msg" role="status"></span>'+L.map(x=>gBot('rep|'+x.k,x.n+(x.fin?' · vista':''),1)).join('');scrollTo(0,0)}
  catch(e){if(e.sesion)return sinSesion();if(VISTA==='guias')msg(e.message,'mal')}}
/** La pregunta que se escribe, con varias opciones o un cobro. */
function vPreg(q){
  const P=!!pin();if(P){PQA=q;LOGOSEL=null}
  VISTA='preg';cab(q.corrige?'Corregir respuesta':'Una pregunta corta',q.para||'');const txt=(n,t,x)=>`<label>${t}<input name="${n}" ${x||''} maxlength="300" autocomplete="off"></label>`,ops=(L,cl)=>`<div class="ops">${L.map(o=>`<button type="button" class="btn g" data-op="${esc(o)}" aria-pressed="false">${esc(o)}</button>`).join('')}</div>`;
  const c=q.tipo==='sitio'?`<p>Esta todavía no se puede responder en la app.</p><button type="button" class="btn g" data-pin="sitio" data-id="${esc(q.id)}">Responder en el sitio</button>`:['precios','videos','logo'].includes(q.tipo)?cuerpoPin(q):q.tipo==='varias'?'<p class="suave">Toca todas las que quieras.</p>'+ops(q.ops)+'<input type="hidden" name="valor">':q.tipo==='op'?ops(q.ops)+'<input type="hidden" name="valor">'
   :q.tipo==='cobro'?`<p>${q.cuota?'Tocaba':'Debe'}: <b>${plata(q.saldo)}</b></p>${ops(q.ops)}<input type="hidden" name="valor">${txt('monto','¿Cuánto te pagó? (si fue una parte)','inputmode="decimal"')}${txt('fecha','¿Qué día paga lo que falta?',`type="date" min="${esc(q.desde)}"`)}`
   :txt('valor',q.tipo==='numero'?'Escribe solo el número':'Tu respuesta',q.tipo==='numero'?'inputmode="decimal"':'');
  $('main').innerHTML=`<form class="caja" id="fPreg"><h2>${esc(q.t)}</h2>${q.corrige?`<p class="suave">Ahora dice: ${esc(q.r)}</p>`:''}${q.nota?`<p class="suave">${esc(q.nota)}</p>`:''}${c}${q.tipo==='sitio'?'':'<button class="btn guarda">Guardar</button>'}<span class="msg" id="msg" role="status"></span>${P?htmlSaltar(q,` data-id="${esc(q.id)}"`):''}</form><button type="button" class="btn g" id="bVolver">Volver</button>`;
  const f=$('fPreg');f.dataset.multi=q.tipo==='varias'?1:'';f.dataset.ini=JSON.stringify(leeForma(f));scrollTo(0,0)}
const HIZO=['Atendí clientes','Vendí','Publiqué','Organicé el negocio'];
function vRev(){
  VISTA='rev';cab('Tu revisión de la semana','Tres preguntas cortas.');const op=(L)=>`<div class="ops">${L.map(o=>`<button type="button" class="btn g" data-op="${o}" aria-pressed="false">${o}</button>`).join('')}</div>`;
  $('main').innerHTML=`<form class="caja" id="fRev"><label>1. ¿Cuántas ventas o clientes nuevos lograste? (puede ser 0)<input name="logros" inputmode="decimal" maxlength="15" autocomplete="off"></label>
  <div class="grupo" role="group" aria-labelledby="rH" data-multi="1"><b id="rH">2. ¿Qué hiciste esta semana?</b>${op(HIZO)}<input type="hidden" name="hizo"><label>Otra cosa (opcional)<input name="otra" maxlength="300" autocomplete="off"></label></div>
  <div class="grupo" role="group" aria-labelledby="rA"><b id="rA">3. ¿Necesitas ayuda con algo?</b>${op(['No','Sí'])}<input type="hidden" name="pide"><label id="rAy" hidden>¿Con qué?<input name="ayuda" maxlength="300" autocomplete="off"></label></div>
  <button class="btn">Guardar</button><span class="msg" id="msg" role="status"></span></form><button type="button" class="btn g" id="bVolver">Volver</button>`;
  const f=$('fRev');f.dataset.ini=JSON.stringify(leeForma(f));scrollTo(0,0)}
/** Respuestas y revisión: primero quedan en el celular, con su número, y salen cuando haya conexión. */
async function manda(f,d,t){
  const n=nid(),x={u:S.usuario,nid:n,f,d,t},en=pon(K_COLA,cola().concat({...x,enviando:Date.now()}));
  try{const r=await pide(f,{tok:S.tok,...d,nid:n});sacaCola(n);return r}
  catch(e){if((e.red||e.sesion)&&en){pon(K_COLA,cola().map(y=>y.nid===n?x:y));if(e.sesion){sinSesion();return null}return {cola:true,g:'Quedó guardado en este celular. Se envía cuando vuelva la conexión.'}}sacaCola(n);throw e}
}
async function contesta(d,qq){
  if(pin())return contestaPin(d,qq);
  const a=miAV(),q=a&&a.q;if(!q)return;const yo=S.usuario,f=$('fPreg'),b=f&&f.querySelector('button.btn:not([data-op])');
  if(f){if(b.disabled)return;b.disabled=true;msg('Guardando…')}else{ponQ(null);vInicio('Guardando…')}
  try{const r=await manda('responder',{pid:q.id,...d},q.t);if(!r||!S||S.usuario!==yo)return;
    ponQ(r.q||null);if(VISTA==='inicio'||(f&&f.isConnected))vInicio(r.g+(r.ya?' Quedó la respuesta que estaba.':''),'ok');if(!r.cola&&!r.q&&!['ahorano','nose'].includes(d.accion))trae(false,r.g)}
  catch(e){if(!S||S.usuario!==yo)return;if(f){if(f.isConnected){b.disabled=false;msg(e.message,'mal')}}else{ponQ(q);if(VISTA==='inicio')vInicio(e.message,'mal')}}
}
/** Igual que arriba, con la tarea 56 encendida: después de responder no sale otra sola. */
async function contestaPin(d,q,fn){
  q=q||pin().q;if(!q||VOY.has(q.id))return;const yo=S.usuario,f=$('fPreg'),B=f?[...f.querySelectorAll('button')]:[],antes=PH;
  if(enCola(q.id))return msg('Esa respuesta ya está guardada y por enviarse.','ok');
  VOY.add(q.id);if(f){B.forEach(x=>x.disabled=true);msg('Guardando.')}else{PH={espera:true,t:'Guardando.'};vInicio()}
  try{const r=await manda(fn||'responder',{pid:q.id,pin:true,...(q.corrige?{corrige:true,antes:q.r}:{}),...d},q.t);if(!r||!S||S.usuario!==yo)return;
    const p=pin(),t=r.g+(r.ya&&!q.corrige?' Quedó la respuesta que estaba.':'');
    if(p)ponAV({...AV,pin:{...p,q:r.q||(p.q&&p.q.id===q.id?null:p.q),falta:p.falta.filter(x=>x.id!==q.id),nf:Math.max(0,p.nf-(p.falta.some(x=>x.id===q.id)?1:0))}});
    const desde=PMIS;PH=r.q?null:{t};
    if(f&&!f.isConnected)return;if(desde&&!r.q)return vMis(t);PMIS=false;vInicio(r.q?r.g:'','ok');scrollTo(0,0);if(!r.cola)trae(false)}
  catch(e){if(!S||S.usuario!==yo)return;PH=antes&&antes.espera?null:antes;if(f){if(f.isConnected){B.forEach(x=>x.disabled=false);msg(e.message,'mal')}}else{PH=null;if(VISTA==='inicio')vInicio(e.message,'mal')}}
  finally{VOY.delete(q.id)}
}
async function revisa(f){
  const v=leeForma(f),b=f.querySelector('button.btn:not([data-op])'),hizo=[v.hizo,v.otra].filter(Boolean).join(', ');if(b.disabled)return;
  if(!v.logros)return msg('Falta la 1: escribe un número. Puede ser 0.','mal');if(!hizo)return msg('Falta la 2: toca o escribe qué hiciste.','mal');if(!v.pide||(v.pide==='Sí'&&!v.ayuda))return msg(v.pide?'Escribe con qué necesitas ayuda.':'Falta la 3: toca Sí o No.','mal');
  b.disabled=true;msg('Guardando…');const yo=S.usuario;
  try{const r=await manda('revision',{logros:v.logros,hizo,ayuda:v.pide==='Sí'?v.ayuda:''},'Tu revisión de la semana');if(!r||!S||S.usuario!==yo)return;if(f.isConnected)vInicio(r.g,'ok');if(!r.cola)trae(false,r.g)}
  catch(e){if(f.isConnected){b.disabled=false;msg(e.message,'mal')}}
}
/** Los botones de respuesta: uno o varios, según la pregunta. */
function toca(b){const f=b.form,g=b.closest('.ops'),h=(b.closest('.grupo')||f),v=h.querySelector('input[type=hidden]'),m=h.dataset.multi;
  if(!m)g.querySelectorAll('[data-op]').forEach(x=>x!==b&&x.setAttribute('aria-pressed','false'));b.setAttribute('aria-pressed',b.getAttribute('aria-pressed')!=='true');
  v.value=[...g.querySelectorAll('[aria-pressed=true]')].map(x=>x.dataset.op).join(', ');if(v.name==='pide')$('rAy').hidden=v.value!=='Sí'}
const sucio=()=>{if(esVta())return VT.sucio();if(esDoc())return DV.sucio();const f=$('fReg')||$('fMsj')||$('fPreg')||$('fRev')||$('fProb')||$('fClave')||$('fEcli')||$('fEsrv')||$('fCmsg')||$('fCmov');return !!f&&(JSON.stringify(leeForma(f))!==f.dataset.ini||!!($('srvF')&&$('srvF').files.length))};

// ----- inicio -----
const enApp=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
function htmlInstalar(){
  if(enApp())return '';
  if(INSTALA)return '<div class="caja"><p><b>Ponla en tu celular</b></p><p class="suave">Queda con su ícono, como las demás apps.</p><button type="button" class="btn g" id="bInstala">Instalar</button></div>';
  return /iphone|ipad/i.test(navigator.userAgent)?'<div class="caja"><p><b>Ponla en tu iPhone</b></p><p class="suave">En Safari toca Compartir y luego «Agregar a inicio».</p></div>':'';
}
function htmlCola(){
  const L=mia();if(!L.length)return '';const mal=L.filter(x=>x.error),n=L.length-mal.length;
  return `<div class="caja aviso">${n?`<p><b>${plural(n,'registro sin enviar','registros sin enviar')}</b></p><p class="suave">${n===1?'Está guardado':'Están guardados'} en este celular. Se ${n===1?'envía solo':'envían solos'} cuando haya internet y la app esté abierta.</p><button type="button" class="btn g" id="bEnviar">Enviar ahora</button>`:''}
  ${mal.map(x=>`<p><b>${esc(TITULO[x.kit]||x.kit)}</b>: ${esc(resumen(x))}</p><p class="msg mal">${esc(x.error)}</p><button type="button" class="btn g" data-corrige="${esc(x.nid)}">Corregir</button><button type="button" class="lnk" data-quita="${esc(x.nid)}">Borrar este registro</button>`).join('')}</div>`;
}
const resumen=x=>Object.values(x.v).filter(Boolean).slice(0,3).join(' · ');
function vInicio(t,c){if(!t&&AVISO){t=AVISO;c='mal';AVISO=''}
  VISTA='inicio';DE='';
  if(conMenu()){cab(S.negocio||'Tu negocio','Hola, '+(S.nombre||'')+'.');
    $('main').innerHTML=`<span class="msg" id="msg" role="status"></span><div id="cola">${htmlCola()}</div>${guiaYa()?htmlGuia(guiaYa())+htmlMeta():htmlAvisoMenu()+htmlLogro()+htmlPaso()+htmlCliFalta()+htmlVtaFalta()+htmlAvance()+htmlCorreo()}${htmlInstalar()}`;return msg(t,c)}
  cab(S.negocio||'Tu negocio','Hola, '+(S.nombre||'')+'. ¿Qué vas a registrar?');
  $('main').innerHTML=`<span class="msg" id="msg" role="status"></span><div id="cola">${htmlCola()}</div>
  ${diario().length?`<div class="rejilla">${diario().map(k=>`<button type="button" class="btn" data-kit="${esc(k.id)}">${esc(TITULO[k.id]||k.n)}</button>`).join('')}</div>`:'<div class="caja"><p>Todavía no tienes herramientas para registrar desde aquí. Entra al sitio completo.</p></div>'}
  ${guiaYa()?htmlGuia(guiaYa())+htmlMeta():(miAV()?htmlLogro()+htmlPaso():'')+htmlCliFalta()+htmlVtaFalta()+htmlAvance()}
  <a class="btn g" href="${esc(SITIO)}" target="_blank" rel="noopener noreferrer">Abrir el sitio completo</a>${htmlCorreo()}${S.clis?mBot('clis','Mis clientes'):''}${S.vta?mBot('vtas','Mis ventas'):''}${S.doc?mBot('docs','Mis documentos'):''}${S.srv?mBot('srv','Mis servicios'):''}${pin()?mBot('mis','Mis respuestas'):''}${mBot('ultimos','Lo último que guardé')}${mBot('cuenta','Mi cuenta')}${mBot('problema','Tengo un problema')}${S.menu?mBot('nuevo','Usar el menú nuevo'):''}${htmlInstalar()}${SALIR}`;
  msg(t,c);
}
function pintaCola(){const b=$('cola');if(b&&VISTA==='inicio')b.innerHTML=htmlCola()}

// ----- registrar -----
function vForma(kit,item,t){
  const pre=PRE;PRE=null;if(S.vta&&!item&&!SUELTA&&VT_K.includes(kit)){DC='';return vVtas({},{cli:pre&&pre.id,serv:pre&&pre.s,e:pre?'0':''})}
  const k=S.kits.find(x=>x.id===kit);if(!k)return vInicio();
  VISTA='forma';cab(TITULO[kit]||k.n,item&&!item.error?'':'Llena lo que tengas a la mano.');
  const v=item?item.v:{...(['ventas','gastos','cotizaciones'].includes(kit)?{fecha:hoy()}:{}),...(pre&&pre.n?{cliente:pre.n}:{}),...(pre&&pre.v||{})};
  const uno=c=>{const x=v[c[0]]==null?'':v[c[0]];if(c[2].startsWith('select:'))return `<label>${esc(c[1])}<select name="${esc(c[0])}"><option value=""></option>${c[2].slice(7).split('|').map(o=>`<option${o===x?' selected':''}>${esc(o)}</option>`).join('')}</select></label>`;
    return `<label>${esc(c[1])}<input name="${esc(c[0])}" type="${c[2]==='number'?'text':esc(c[2])}" value="${esc(x)}"${c[2]==='number'?' inputmode="decimal"':''} maxlength="2000" autocomplete="off"></label>`};
  $('main').innerHTML=`<form class="caja" id="fReg"><div class="campos">${k.campos.slice(0,5).map(uno).join('')}</div>${k.campos.length>5?`<details${item?' open':''}><summary>Más datos (si los tienes)</summary><div class="campos">${k.campos.slice(5).map(uno).join('')}</div></details>`:''}
  <button class="btn">Guardar</button><span class="msg" id="msg" role="status"></span></form><button type="button" class="btn g" id="bVolver">Volver</button>`;
  const f=$('fReg');f.dataset.kit=kit;f.dataset.nid=item?item.nid:nid();f.dataset.ini=JSON.stringify(leeForma(f));const q=pre&&pre.id?{cli:pre.id}:item;if(q&&q.cli){f.dataset.qcli=q.cli;f.dataset.qcliw=q.cliw||'';f.dataset.qn=v.cliente||''}cliSel(f,item,pre);srvSel(f,item,pre);if(item)msg(item.error,'mal');else msg(t,'ok');scrollTo(0,0);if(t)$('msg').scrollIntoView({block:'center'});
}
const leeForma=f=>{const o={};f.querySelectorAll('[name]').forEach(i=>o[i.name]=i.value.trim());return o};
const sacaCola=n=>pon(K_COLA,cola().filter(x=>x.nid!==n));
async function guardar(f){
  const v=leeForma(f),kit=f.dataset.kit,n=f.dataset.nid,b=f.querySelector('button.btn'),cl=cliDe(f,v),de=DC;
  if(b.disabled)return;if(cl.error)return msg(cl.error,'mal');
  if(!Object.keys(v).some(c=>v[c]&&c!=='fecha'))return msg('Escribe al menos un dato antes de guardar.','mal');
  b.disabled=true;msg('Guardando…');
  // Primero queda en el celular: si se cae la conexión o se cierra la app, no se pierde.
  const enCel=pon(K_COLA,cola().filter(x=>x.nid!==n).concat({u:S.usuario,kit,v,...cl,nid:n,enviando:Date.now()}));
  try{await pide('guardar',{tok:S.tok,kit,v,...cl,nid:n});sacaCola(n);if(CLIOP)CLIOP.v=1;if(f.isConnected&&de)cliVuelve(de,'Guardado.');else if(f.isConnected){vForma(kit,null,'Guardado. Puedes registrar otro.');srvOfrece(kit,v)}trae(false,'Guardado.')}
  catch(e){
    if((e.red||e.sesion)&&enCel){pon(K_COLA,cola().map(x=>x.nid===n?{...x,enviando:undefined}:x));if(e.sesion)return sinSesion();if(f.isConnected)vInicio('Quedó guardado en este celular. Se envía cuando vuelva la conexión.','ok');return}
    sacaCola(n);b.disabled=false;if(f.isConnected)msg(e.message,'mal');
  }
}
async function enviar(){
  if(ENVIANDO||!S)return;ENVIANDO=true;const yo=S.usuario;let N=0;
  try{for(const x of mia()){
    if(x.error||Date.now()-(x.enviando||0)<45000)continue;if(!S||S.usuario!==yo)break;
    try{const r=await(x.f?pide(x.f,{tok:S.tok,...x.d,nid:x.nid}):pide('guardar',{tok:S.tok,kit:x.kit,v:x.v,cli:x.cli,cliw:x.cliw,nid:x.nid}));sacaCola(x.nid);if(CLIOP)CLIOP.v=1;N++;if(r&&r.ya)AVISO=`«${x.t}»: ${r.g} Quedó la que estaba.`}
    catch(e){if(e.sesion){sinSesion();break}if(e.red)break;if(x.f){sacaCola(x.nid);AVISO=`No quedó guardado «${x.t}»: ${e.message}`;N++}else pon(K_COLA,cola().map(y=>y.nid===x.nid?{...y,error:e.message}:y))}
    pintaCola();
  }}finally{ENVIANDO=false;pintaCola();if(N&&S){if(AVISO)repinta();trae(false);if($('fReg')&&$('fReg').querySelector('[name=_cli]'))cliOps()}}
}
async function refrescar(){
  if(!S)return;const yo=S.usuario;
  try{const r=await pide('inicio',{tok:S.tok});if(!S||S.usuario!==yo)return;const cambio=JSON.stringify(r)!==JSON.stringify(S);guardaSes(r);if(cambio&&VISTA==='inicio')repinta();else if(cambio&&conMenu()&&['vender','negocio','mas'].includes(VISTA))vMenu(VISTA);else if(cambio&&!conMenu()&&['vender','anotar','negocio','mas'].includes(VISTA))vInicio()}
  catch(e){if(e.sesion&&!['forma','preg','rev','editar','cuenta','problema','mensajes','ecli','cmsg','cmov','esrv','nvta'].includes(VISTA))sinSesion();else if(!e.red&&!e.sesion&&VISTA==='inicio')msg(e.message,'mal')}
}

document.addEventListener('submit',async e=>{
  e.preventDefault();const f=e.target,b=f.querySelector('button.btn');
  if(f.id==='fCli'){CLQ.q=$('cbusca').value.trim();CLQ.p=1;return vClis()}if(f.id==='fEcli')return ecliGuarda();if(f.id==='fCmov')return cmovGuarda(f);
  if(f.id==='fBusca'){LIS.q=$('busca').value.trim();LIS.p=1;LIS.est='';return vLista(DE)}
  if(f.id==='fMsj')return msjManda(f);if(f.id==='fEsrv')return srvGuarda(f);if(f.id==='fSrv'){SRQ={...SRQ,q:$('srvQ').value.trim(),lin:'',p:1};return vSrv()}if(f.id==='fReg')return f.dataset.ed?corrige(f):guardar(f);if(f.id==='fProb')return problema(f);if(f.id==='fClave')return cambiaClave(f);if(f.id==='fRev')return revisa(f);
  if(f.id==='fPreg'&&pin()){const x=armaPin(f,PQA);return x.error?msg(x.error,'mal'):contestaPin(x.d,PQA,x.f)}
  if(f.id==='fPreg'){const v=leeForma(f),q=miAV()&&AV.q;if(!q)return vInicio('Esa pregunta ya se había respondido. Quedó la respuesta que estaba.','ok');if(!v.valor)return msg('Escribe o toca una respuesta antes de guardar.','mal');return contesta({...v,...(q.saldo!=null?{saldo:q.saldo}:{})})}
  if((f.id==='fCambiar'||f.id==='fCodigo')&&$('c1').value!==$('c2').value)return msg('Las contraseñas no coinciden.','mal');
  if(b.disabled)return;b.disabled=true;msg(f.id==='fOlvide'||f.id==='fCorreo'?'Enviando…':f.id==='fEntrar'?'Entrando…':'Revisando…');
  try{
    if(f.id==='fOlvide'){const u=$('usuario').value,r=await pide('olvide',{usuario:u});if(f.isConnected)vCodigo(u,r.msg);return}
    if(f.id==='fCorreo'){const r=await pide('correo',{tok:S.tok,correo:$('mail').value,clave:$('clave').value});if(f.isConnected)vCorreo(r.msg);return}
    if(f.id==='fConfirma'){await pide('confirmar',{tok:S.tok,codigo:$('cod').value});if(S)guardaSes({...S,sinCorreo:false});if(f.isConnected)vInicio('Listo. Tu correo quedó guardado y también te sirve para entrar.','ok');return}
    if(f.id==='fCodigo')return dentro(await pide('recuperar',{usuario:f.dataset.u,codigo:$('cod').value,clave:$('c1').value}));
    dentro(await(f.id==='fEntrar'?pide('entrar',{usuario:$('usuario').value,clave:$('clave').value}):pide('cambiar',{ticket:f.dataset.t,clave:$('c1').value})))}
  catch(err){if(err.sesion&&S)return sinSesion();if(f.isConnected){b.disabled=false;msg(err.message,'mal')}}
});
// Abrir el sitio sin entrar otra vez: un pase de un solo uso y un minuto. La sesión nunca va en el enlace. Si algo falla, abre normal y pide entrar.
let ABRE=false,FUERA=false; // FUERA: fue al sitio; al volver se mira otra vez qué quedó pendiente
async function abreSitio(){
  if(ABRE)return;ABRE=FUERA=true;const w=open('about:blank','_blank');let u=SITIO;
  try{if(w){w.opener=null;w.document.title='SOEI';w.document.body.textContent='Abriendo tu SOEI…'}}catch(e){}
  try{const r=await pide('pase',{tok:S.tok});if(/^[0-9a-f]{64}$/.test(r.pase))u+='?pase='+r.pase}catch(e){}
  ABRE=false;if(w&&!w.closed)w.location.replace(u);else if(!w)location.href=u;
}
document.addEventListener('click',async e=>{
  const s=e.target.closest('a[href="'+SITIO+'"]');if(s&&S&&navigator.onLine!==false){e.preventDefault();return abreSitio()}
  if(e.target.closest('a[data-wa]')){$('wasi').hidden=false;return}
  const b=e.target.closest('button');if(!b)return;
  if(b.dataset.cl)return S&&cliClic(b);
  if(b.dataset.op)return toca(b);if(b.dataset.gd)return S&&guiaClic(b);
  if(b.dataset.pin)return S&&clicPin(b);
  if(b.dataset.mp){MISP=+b.dataset.mp;return vMis()}
  if(b.dataset.av){const a=b.dataset.av;if(!S)return;const q=b.dataset.id?qDe(b.dataset.id):miAV()&&AV.q;if(a==='rev')return vRev();if(!q)return;if(a==='abre'){PMIS=false;return vPreg(q)}return contesta(a==='c'?{accion:'confirmar'}:a.startsWith('v|')?{valor:a.slice(2)}:{accion:a},b.dataset.id?q:undefined)}
  if(b.dataset.mnu){const a=b.dataset.mnu;if(!S)return;
    if(a==='visto'){pon(K_AVISO(),1);return vInicio()}if(a==='viejo'||a==='nuevo'){pon(K_VIEJO(),a==='viejo'?1:null);pon(K_AVISO(),1);return vInicio()}
    if(sucio()&&!confirm('Tienes algo escrito sin guardar. ¿Salir y perderlo?'))return;if(a==='mis')MISP=1;const o={calendario:vCal,mensajes:vMsj,guias:vGuias,cuenta:vCuenta,ultimos:vUltimos,archivos:()=>vArc(),problema:vProblema,mis:()=>vMis(),clis:()=>vClis(),srv:()=>vSrv(),vtas:()=>vVtas(),docs:()=>vDocs()}[a];return o?o():vMenu(a)}
  if(b.id==='camp'){if(!S||VISTA==='avisos')return;if(sucio()&&!confirm('Tienes algo escrito sin guardar. ¿Salir y perderlo?'))return;return vAvisos()}
  if(b.dataset.avi)return S&&avisoVa(b.dataset.avi);
  if(b.dataset.cp){CALP=+b.dataset.cp;return calPinta()}if(b.dataset.ck)return aKit(b.dataset.ck);if(b.id==='msjMas'){MSJN+=8;return msjPinta()}
  if(b.dataset.lis){LIS=null;return vLista(b.dataset.lis)}
  if(b.dataset.lp){LIS.p=+b.dataset.lp;return vLista(DE)}
  if(b.dataset.le!==undefined){LIS.est=LIS.est===b.dataset.le?'':b.dataset.le;LIS.p=1;return vLista(DE)}
  if(b.dataset.kit){SUELTA=!!b.dataset.suelta;if(VISTA!=='lista')DE='';return vForma(b.dataset.kit)}
  if(b.id==='bOlvide')return vOlvide(($('usuario')||{}).value||(($('fCodigo')||{dataset:{}}).dataset.u));
  if(b.id==='bCorreo')return vCorreo();if(b.id==='bCorreoNo'){pon(K_NO(),Date.now());return vInicio()}
  if(b.id==='bVolver'&&!S)return vEntrar();
  if(b.id==='bVolver'){const f=$('fReg');if(sucio()&&!confirm('Tienes algo escrito sin guardar. ¿Volver y perderlo?'))return;return VISTA==='preg'&&!PMIS||VISTA==='rev'?vInicio():vuelve()}
  if(b.dataset.ed){const x=filas().find(y=>y.id===b.dataset.ed);return x&&vEditar(x)}
  if(b.dataset.ub){const x=filas().find(y=>y.id===b.dataset.ub);if(x&&x.nv&&S.vta)return vVtas({f:'',q:'',ver:x.nv});if(x&&confirm('¿Borrar este registro? Queda 30 días en la papelera y lo puedes recuperar.'))ultHace(b,'borrar',{id:x.id,h:x.h},VISTA==='lista'?'Borrado. Lo puedes recuperar en «Lo último que guardé».':'Borrado. Lo puedes recuperar abajo.');return}
  if(b.dataset.ur)return ultHace(b,'recuperarReg',{id:b.dataset.ur},'Recuperado.');
  if(b.dataset.ojo){const i=$(b.dataset.ojo),v=i.type==='password';i.type=v?'text':'password';b.textContent=v?'Ocultar contraseña':'Ver contraseña';return i.focus()}
  if(b.id==='bEnviar'){b.disabled=true;await enviar();if($('msg')&&$('msg').textContent)return;const q=mia().filter(x=>!x.error).length;if(VISTA==='inicio')msg(q?'Todavía no se pudo enviar. Quedan guardados aquí.':'Listo, todo enviado.',q?'mal':'ok');return}
  if(b.dataset.corrige){const x=mia().find(y=>y.nid===b.dataset.corrige);if(x)vForma(x.kit,x);return}
  if(b.dataset.quita){if(confirm('¿Borrar este registro del celular? No se ha enviado.')){sacaCola(b.dataset.quita);pintaCola()}return}
  if(b.id==='bInstala'&&INSTALA){const i=INSTALA;INSTALA=null;i.prompt();b.closest('.caja').remove();return}
  if(b.id==='salir'){if(!confirm(mia().length?'Tienes registros sin enviar. Se quedan en este celular y se envían cuando vuelvas a entrar. ¿Salir?':'¿Salir de tu cuenta en este celular?'))return;const t=S&&S.tok;pon(K_SES,null);S=null;ponAV(null);pinCero();vEntrar();if(t)pide('salir',{tok:t}).catch(()=>{})}
});
// ----- lo básico (tarea 34) -----
// Ver u ocultar: toda casilla de contraseña trae su botón.
let OJO=0;new MutationObserver(()=>document.querySelectorAll('input[type=password]:not([data-con])').forEach(i=>{i.dataset.con='1';if(!i.id)i.id='pw'+(++OJO);i.closest('label').insertAdjacentHTML('afterend',`<button type="button" class="lnk" data-ojo="${i.id}">Ver contraseña</button>`)})).observe($('main'),{childList:true,subtree:true});
const VOLVER='<button type="button" class="btn g" id="bVolver">Volver</button>',cuando=f=>new Date(f).toLocaleString('es-CO',{day:'numeric',month:'short',hour:'numeric',minute:'2-digit'});
async function vCuenta(){
  VISTA='cuenta';cab('Mi cuenta',S.negocio||'');const yo=S.usuario;
  $('main').innerHTML=`<div class="caja" id="datos"><p><b>${esc(S.nombre)}</b></p><p class="suave">Cargando…</p></div><button type="button" class="btn g" id="bCorreo">${S.sinCorreo?'Agregar mi correo':'Cambiar mi correo'}</button>
  <form class="caja" id="fClave"><h2>Cambiar mi contraseña</h2><label>Contraseña de ahora<input id="c0" name="c0" type="password" autocomplete="current-password" maxlength="200" required></label><label>Contraseña nueva<input id="c1" name="c1" type="password" autocomplete="new-password" maxlength="100" required></label><p class="suave">Mínimo 8 caracteres, con letras y números. Se cierran tus sesiones en otros aparatos.</p><button class="btn">Cambiar contraseña</button><span class="msg" id="msg" role="status"></span></form>${VOLVER}`;
  $('fClave').dataset.ini=JSON.stringify(leeForma($('fClave')));scrollTo(0,0);
  try{const r=await pide('cuenta',{tok:S.tok});if(!S||S.usuario!==yo||!$('datos'))return;$('datos').innerHTML=`<p><b>${esc(r.nombre)}</b></p><p>${esc(r.negocio)}</p><p>WhatsApp: ${esc(r.wa||'sin anotar')}</p><p>Correo: ${esc(r.correo||'sin anotar')}</p>`}
  catch(e){if(e.sesion)return sinSesion();if($('datos'))$('datos').querySelector('.suave').textContent=e.message}}
async function cambiaClave(f){const b=f.querySelector('button.btn');if(b.disabled)return;b.disabled=true;msg('Revisando…');const yo=S.usuario;
  try{const r=await pide('clave',{tok:S.tok,actual:$('c0').value,nueva:$('c1').value});if(!S||S.usuario!==yo)return;guardaSes(r);if(f.isConnected){f.reset();b.disabled=false;msg('Listo. Cambiaste tu contraseña.','ok')}}
  catch(e){if(e.sesion)return sinSesion();if(f.isConnected){b.disabled=false;msg(e.message,'mal')}}}
let ULT=null;
const ultTx=x=>{const k=S.kits.find(y=>y.id===x.kit);return (k?k.campos:[]).filter(c=>x.v[c[0]]!=='').slice(0,3).map(c=>c[2]==='date'?String(x.v[c[0]]).split('-').reverse().join('/'):c[2]==='number'&&/valor|precio|monto|total|anticipo/i.test(c[0])?plata(x.v[c[0]]):x.v[c[0]]).join(' · ')};
async function vUltimos(t){
  VISTA='ultimos';DE='';cab('Lo último que guardé','Los 10 más recientes de lo que anotas aquí.');$('main').innerHTML='<span class="msg" id="msg" role="status">Cargando…</span>'+VOLVER;const yo=S.usuario;
  try{const r=await pide('ultimos',{tok:S.tok});if(!S||S.usuario!==yo||VISTA!=='ultimos')return;ULT=r;ultPinta(t)}catch(e){if(e.sesion)return sinSesion();if(VISTA==='ultimos'){$('main').insertAdjacentHTML('afterbegin',`<div id="cola">${htmlCola()}</div>`);msg(e.message,'mal')}}}
function ultPinta(t){const n=x=>esc(TITULO[x.kit]||x.kit);
  $('main').innerHTML=`<span class="msg" id="msg" role="status"></span><div id="cola">${htmlCola()}</div>${ULT.L.map(x=>fichaHTML(x,n(x),cuando(x.f),ultTx(x))).join('')||'<div class="caja"><p>Todavía no has guardado nada. Lo que anotes sale aquí.</p></div>'}
  ${ULT.P.length?`<details class="caja"><summary>Papelera (${ULT.P.length})</summary><p class="suave">Se pueden recuperar durante 30 días.</p>${ULT.P.map(x=>`<div><p><b>${n(x)}</b> ${esc(ultTx(x))}</p><p class="suave">Lo borró ${esc(x.quien)}, ${esc(cuando(x.f))}</p><button type="button" class="btn g" data-ur="${esc(x.id)}">Recuperar</button></div>`).join('')}</details>`:''}${VOLVER}`;msg(t,'ok');scrollTo(0,0)}
async function ultHace(b,f,d,t){if(b.disabled)return;document.querySelectorAll('[data-ed],[data-ub],[data-ur]').forEach(x=>x.disabled=true);msg('Un momento…');const yo=S.usuario;
  try{const r=await pide(f,{tok:S.tok,...d});if(!S||S.usuario!==yo)return;ULT=r;if(VISTA==='ultimos')ultPinta(t);else if(VISTA==='lista')vLista(DE,t);trae(false)}
  catch(e){if(e.sesion)return sinSesion();if(['ultimos','lista'].includes(VISTA)){document.querySelectorAll('[data-ed],[data-ub],[data-ur]').forEach(x=>x.disabled=false);msg(e.message,'mal');$('msg').scrollIntoView({block:'center'})}}}
function vEditar(x){if(x.nv&&S.vta)return vVtas({f:'',q:'',ver:x.nv});vForma(x.kit,{v:x.v,nid:x.id,error:''});VISTA='editar';cab('Corregir: '+(TITULO[x.kit]||''),'Cambia lo que haga falta.');$('fReg').dataset.ed=x.h}
async function corrige(f){const v=leeForma(f),b=f.querySelector('button.btn'),de=DC;if(b.disabled)return;if(!sucio())return msg('No has cambiado nada.','mal');const cl=cliDe(f,v);if(cl.error)return msg(cl.error,'mal');b.disabled=true;msg('Guardando…');const yo=S.usuario;
  try{const r=await pide('corregir',{tok:S.tok,kit:f.dataset.kit,id:f.dataset.nid,h:f.dataset.ed,v,...cl});if(CLIOP)CLIOP.v=1;if(!S||S.usuario!==yo)return;ULT=r;if(f.isConnected&&de)vFicha(de,'Corregido.');else if(f.isConnected&&DE)vLista(DE,'Corregido.');else if(f.isConnected){VISTA='ultimos';cab('Lo último que guardé','Los 10 más recientes de lo que anotas aquí.');ultPinta('Corregido.')}trae(false)}
  catch(e){if(e.sesion)return sinSesion();if(f.isConnected){b.disabled=false;msg(e.message,'mal')}}}
// ----- lista corta de cada herramienta (tarea 42): de a 8, con buscador y filtros desde 10. El SOEI busca; aquí solo se muestra. -----
let DE='',LIS=null;const filas=()=>VISTA==='lista'?LIS&&LIS.L||[]:ULT&&ULT.L||[];
const fichaHTML=(x,t,s,d)=>`<div class="caja"><p><b>${t}</b> <span class="suave">${esc(s)}</span></p>${d?`<p>${esc(d)}</p>`:''}<div class="fila"><button type="button" class="lnk" data-ed="${esc(x.id)}">Corregir</button><button type="button" class="lnk" data-ub="${esc(x.id)}">Borrar</button></div></div>`;
const dia=f=>f===hoy()?'Hoy':f===diaMas(1)?'Mañana':String(f).split('-').reverse().join('/'),diaMas=n=>{const d=new Date();d.setDate(d.getDate()+n);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
/** Un renglón: quién o qué, el dato que más importa y su señal. */
function lisFila(x){const v=x.v,n={ventas:v.que||v.cliente,gastos:v.concepto,clientes:v.nombre,insumos:v.insumo,catalogo:v.item,meta:v.mes}[x.kit]||v.cliente||'Sin nombre',s={ventas:[v.valor!==''&&plata(v.valor),v.pago],gastos:[v.valor!==''&&plata(v.valor),v.tipo],clientes:[v.compro,v.estado],agenda:[v.fecha&&dia(v.fecha)+(v.hora?', '+v.hora:''),v.servicio,v.estado],encargos:[v.pedido,v.entrega&&'Entrega: '+dia(v.entrega),v.estado],cotizaciones:[v.trabajo,v.valor!==''&&plata(v.valor),v.estado],insumos:[v.hay!==''&&'Hay '+v.hay+(v.unidad?' '+v.unidad:''),v.minimo!==''&&'Mínimo '+v.minimo,v.hay!==''&&v.minimo!==''&&+v.hay<=+v.minimo&&'Hay que comprar'],catalogo:[v.precio!==''&&plata(v.precio),v.detalle,v.tiempo],meta:[v.indicador,v.meta!==''&&(/^Ventas/.test(v.indicador)?plata(v.meta):Number(v.meta).toLocaleString('es-CO')),v.resultado!==''&&'Resultado: '+(/^Ventas/.test(v.indicador)?plata(v.resultado):Number(v.resultado).toLocaleString('es-CO'))]}[x.kit]||[];
  return fichaHTML(x,esc(n),v.fecha&&x.kit!=='agenda'?dia(v.fecha):'',s.filter(Boolean).join(' · '))}
async function vLista(kit,t){
  const k=S.kits.find(x=>x.id===kit);if(!k)return vInicio();if(kit==='clientes'&&S.clis)return vClis();if(kit==='catalogo'&&S.srv)return vSrv(t);if(kit==='ventas'&&S.vta&&!SUELTA)return vVtas();if(!LIS||LIS.kit!==kit)LIS={kit,q:'',est:'',p:1,L:null};const yo=S.usuario,Q=LIS,turno=Q.n_=(Q.n_||0)+1;
  VISTA='lista';DE=kit;cab(k.n,kit==='agenda'?'Primero lo que viene.':'Primero lo último que anotaste.');if(Q.L)lisPinta(t);else $('main').innerHTML='<span class="msg" id="msg" role="status">Cargando…</span>'+`<button type="button" class="btn" data-kit="${esc(kit)}">Anotar</button>`+VOLVER;
  try{const r=await pide('lista',{tok:S.tok,kit,q:Q.q,est:Q.est,p:Q.p});if(!S||S.usuario!==yo||LIS!==Q||Q.n_!==turno)return;Object.assign(Q,{L:r.L,total:r.total,n:r.n,p:r.p,pags:r.pags,E:r.est});if(VISTA==='lista'&&DE===kit)lisPinta(t)}
  catch(e){if(e.sesion)return VISTA==='lista'&&sinSesion();if(VISTA==='lista'&&LIS===Q&&Q.n_===turno)msg(e.message+(e.red?' Puedes anotar: queda guardado en este celular.':''),'mal')}}
function lisPinta(t){const Q=LIS,y=scrollY,largo=Q.total>10;
  $('main').innerHTML=`<span class="msg" id="msg" role="status"></span><button type="button" class="btn" data-kit="${esc(Q.kit)}">Anotar</button><div id="cola">${htmlCola()}</div>
  ${largo||Q.q?`<form class="caja" id="fBusca" role="search"><label>Buscar<input id="busca" type="search" maxlength="60" autocomplete="off" value="${esc(Q.q)}"></label><button class="btn g">Buscar</button></form>`:''}${largo&&Q.E.length>1||Q.est?`<div class="chips">${Q.E.map(e=>`<button type="button" data-le="${esc(e[0])}" aria-pressed="${Q.est===e[0]}">${esc(e[0])} (${e[1]})</button>`).join('')}</div>`:''}
  ${Q.L.map(lisFila).join('')||`<div class="caja"><p>${Q.q||Q.est?'No encontramos nada así. Prueba con otra palabra.':'Todavía no has anotado nada aquí. Toca «Anotar» para empezar.'}</p></div>`}
  ${Q.pags>1?`<div class="pags"><button type="button" class="btn g" data-lp="${Q.p-1}"${Q.p>1?'':' disabled'}>Anterior</button><span>${Q.p} de ${Q.pags}</span><button type="button" class="btn g" data-lp="${Q.p+1}"${Q.p<Q.pags?'':' disabled'}>Siguiente</button></div>`:''}${VOLVER}`;msg(t,'ok');if(t)scrollTo(0,0);else scrollTo(0,Q.vio===Q.p?y:0);Q.vio=Q.p}
// ----- Mis clientes con su historial (tarea 59a). Solo si el SOEI manda «clis». Nada de clientes queda guardado en el celular. -----
const CLI_K={cot:['Cotización','Cotizaste'],ped:['Pedido','Hizo un pedido'],ven:['Venta','Compró'],deb:['Quedó debiendo','Quedó debiendo'],abo:['Abono','Abonó'],cit:['Cita','Cita'],msg:['Le escribiste','Le escribiste']};
const fecha=f=>String(f).split('-').reverse().join('/'),cbot=(a,t,c,x)=>`<button type="button" class="${c||'btn g'}" data-cl="${a}"${x||''}>${t}</button>`;
const ICO='<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><path d="M12 3L2 21h20zM12 10v5M12 17.5v1"/></svg>';
function htmlObs(x){const o=x.o;if(!o)return '';const i=` data-id="${esc(x.id)}" data-n="${esc(x.n)}"`;
  return `<div class="obs"><p>${ICO}<span>${o.k==='numero'?'Falta el número':`¿Es ${esc(o.con.n)}${o.con.w?', el que termina en '+esc(o.con.w):''}?`}</span></p>${o.k==='numero'?cbot('num','Agregarlo','btn g',i):cbot('si','Sí, es la misma persona','btn g',i+` data-con="${esc(o.con.id)}"`)+cbot('no','No, es otra','btn g',i+` data-con="${esc(o.con.id)}"`)}</div>`}
const htmlCliFalta=()=>{const a=miAV();return S.clis&&a&&a.cli?`<div class="caja aviso" id="cfalta"><p><b>Te falta terminar: ${plural(a.cli,'cliente','clientes')}</b></p>${cbot('faltan','Ver cuáles')}</div>`:''};
function cliFaltan(){CLQ={q:'',falta:true,p:1};return vClis()}
// ----- Mis ventas (tarea 59). Solo si el SOEI manda «vta». Nada de esto se guarda en el celular. -----
/*<vta>*/
// ---------- Tarea 59 · «Mis ventas»: la misma pantalla en el sitio y en la app. Se edita en carga/vta_ui.js y se copia con vta_pone.py ----------
// X: pide(que, datos) · caja() · nid() · hoy() · lee() solo mirar · vista(nueva) · sesion(error) · cambio() · doc(venta) y docs(): los documentos de la tarea 60 · sinRed (texto y botón si no hay internet)
function hazVentas(X){
  const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),P=n=>(n<0?'-':'')+'$'+Math.abs(Number(n)||0).toLocaleString('es-CO',{useGrouping:'always',maximumFractionDigits:2}),N=n=>n===''||n==null?'':Number(n).toLocaleString('es-CO',{useGrouping:'always',maximumFractionDigits:2});
  const pn=(t,cant)=>{t=String(t==null?'':t).replace(/[\s$]/g,'');if(t==='')return '';if(cant&&/^(0\.\d+|\d+\.\d{1,2})$/.test(t))return Number(t);if(!/^\d{1,3}(\.\d{3})+(,\d+)?$|^\d+(,\d+)?$/.test(t))return NaN;return Number(t.replace(/\./g,'').replace(',','.'))};
  const Q=n=>Number(n).toLocaleString('es-CO',{useGrouping:'always',maximumFractionDigits:6}); // la cantidad no se redondea
  const llano=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim(),r2=n=>Math.round(n*100)/100,mas=n=>{const d=new Date(X.hoy()+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10)},dia=f=>!f?'':f===X.hoy()?'hoy':f===mas(1)?'mañana':f.split('-').reverse().join('/');
  const pasos=s=>['Cotizada','Aceptada',s?'Atendida':'Entregada','Pagada'],B=(a,t,cl,x)=>`<button type="button" class="${cl||'btn'}" data-vt="${a}"${x||''}>${t}</button>`,bus=()=>X.caja()&&X.caja().querySelector('.vtS');
  let ses=0,rep='',c={q:'',f:'',p:1},R=null,O=null,F=null,D=null,av=null,turno=0,ocup=false;
  const que=x=>x.r.map(y=>(y.c===1?'':Q(y.c)+' × ')+y.n).join(' + ');
  const op=(k,L,sel,cl)=>`<div class="vtO ${cl||''}">${L.map(o=>`<button type="button" data-vt="set" data-k="${k}" data-v="${E(o[0])}" aria-pressed="${sel===o[0]}">${E(o[1])}${o[2]?`<small>${E(o[2])}</small>`:''}</button>`).join('')}</div>`,eti=t=>`<p class="vtE">${t}</p>`;
  const inp=(k,t,v,x)=>`<label>${t}<input data-vi="${k}" autocomplete="off" value="${E(v)}"${x||''}></label>`,DIN=' inputmode="decimal" maxlength="20"';
  // ----- pedazos que se repiten: qué es, para quién, cuándo y cuánto pagó -----
  const tot=T=>{const L=T.r.map(x=>[pn(x.c,1),pn(x.p)]);return L.length&&L.every(y=>y[0]>0&&y[1]!==''&&y[1]>=0)?r2(L.reduce((t,y)=>t+y[0]*y[1],0)):''},serv=T=>T.r.length>0&&T.r.every(x=>x.i&&x.s)||T.r.some(x=>!x.i)&&T.tp==='s';
  const bServ=T=>{const q=llano(T.bq),L=O.serv.filter(x=>!q||llano(x.n).includes(q)),V=L.slice(0,8);return V.map(x=>`<button type="button" data-vt="serv" data-v="${E(x.id)}" aria-pressed="${T.r.some(y=>y.i===x.id)}">${E(x.n)}<small>${x.p===''?'Sin precio':P(x.p)}</small></button>`).join('')+(L.length>8?`<p class="vtM">Hay ${L.length-8} más. Escribe para encontrarlos.</p>`:q&&!L.length?'<p class="vtM">No está en tu lista. Toca «Otro».</p>':'')};
  /** Tarea 60: entre cuánto y cuánto cobrar, según su costo y la ganancia que escogió. Solo le llega a la dueña o el dueño. */
  const sug=x=>{const s=x.i&&O.serv.find(y=>y.id===x.i);if(!s||s.su===undefined)return '';if(!s.su)return 'Falta el costo para sugerirte un precio.';const n=pn(x.p);return (s.su[0]===s.su[1]?'Sugerido: '+P(s.su[0]):`Sugerido: entre ${P(s.su[0])} y ${P(s.su[1])}`)+(n!==''&&n<s.su[0]?'. <b>Está por debajo de tu mínimo.</b>':'')};
  const cRen=T=>`${eti('¿Qué es?')}${O.serv.length>8?inp('bq','Buscar en Mis servicios',T.bq,' type="search"'):''}<div class="vtO" data-vl="serv">${bServ(T)}</div>${B('otro',O.serv.length?'Otro: lo escribo':'+ Agregar',O.serv.length||T.r.length?'btn g':'btn')}
    ${T.r.map((x,i)=>`<div class="vtR">${x.i?`<b>${E(x.n)}</b>`:inp('n','Qué es',x.n,` data-n="${i}" maxlength="120"`)}<div>${inp('c','Cantidad',x.c,DIN+` data-n="${i}"`)}${inp('p','Precio de cada uno',x.p,DIN+` data-n="${i}"`)}</div><p class="vtM" data-vl="su${i}">${sug(x)}</p>${B('sale','Quitar','vtL',` data-n="${i}" aria-label="Quitar ${E(x.n||'este renglón')}"`)}</div>`).join('')}`;
  const nomC=x=>[x.id,x.n,x.w?'Termina en '+x.w:''],bCli=T=>{const q=llano(T.cb),L=O.cli.filter(x=>!q||llano(x.n).includes(q)||String(x.w).includes(q)),V=L.slice(0,6),s=O.cli.find(x=>x.id===T.cli);if(s&&!V.includes(s))V.unshift(s);return op('cli',V.map(nomC).concat([['nuevo','Agregar otro'],['','Lo agrego después']]),T.cli)+(L.length>6?`<p class="vtM">Hay ${L.length-6} más. Escribe para encontrarlos.</p>`:'')};
  const sinNum=T=>{const x=O.cli.find(y=>y.id===T.cli);return !!x&&!x.w};
  const cCli=T=>`${eti('¿Para quién?')}${O.cli.length>6?inp('cb','Buscar un cliente',T.cb,' type="search"'):''}<div data-vl="cli">${bCli(T)}</div>${T.cli==='nuevo'?`<div class="vtG">${inp('cn','Nombre',T.cn,' maxlength="120"')}${inp('cw','Celular (si lo tienes)',T.cw,' type="tel" inputmode="tel" maxlength="30"')}</div>`:sinNum(T)?inp('cw','Celular (si lo tienes)',T.cw,' type="tel" inputmode="tel" maxlength="30"'):''}`;
  const cCuando=(T,s,t)=>`${eti(t||(s?'¿Cuándo lo atiendes?':'¿Cuándo lo entregas?'))}${op('f',[['hoy','Hoy'],['man','Mañana'],['otro','Otro día'],['luego','Aún no sé']],T.f)}${T.f==='otro'?inp('fd','Escoge el día',T.fd,` type="date" min="${X.hoy()}"`):''}${s&&T.f&&T.f!=='luego'?`<div class="vtG">${inp('hora','Hora',T.hora,' maxlength="20" placeholder="3:00 pm"')}${inp('lug','Lugar',T.lug,' maxlength="120"')}${inp('tip','Tipo de cita (si quieres)',T.tip,' maxlength="40" list="vtTip"')}<datalist id="vtTip">${O.tipos.map(x=>`<option value="${E(x)}">`).join('')}</datalist></div>`:''}`;
  const cMed=T=>eti('¿Cómo te pagó?')+op('med',O.medios.map(x=>[x,x]),T.med);
  const cAbono=(T,v)=>v===''?'':`${eti('¿Te dio abono?')}${op('ab',[['no','No'],['mitad','La mitad',P(r2(v/2))],['todo','Pagó todo',P(v)],['otro','Otro valor']],T.ab)}${T.ab==='otro'?inp('abv','¿Cuánto?',T.abv,DIN):''}${T.ab&&T.ab!=='no'?cMed(T):''}`;
  const cPago=(T,v)=>`${eti('¿Te pagó '+P(v)+'?')}${op('pg',[['Efectivo','Sí, en efectivo'],['Transferencia','Sí, por transferencia'],['Tarjeta','Sí, con tarjeta'],['parte','Pagó una parte'],['debe','Todavía me debe']],T.pg,'u')}${T.pg==='parte'?inp('abv','¿Cuánto pagó?',T.abv,DIN)+cMed(T):''}${T.pg==='parte'||T.pg==='debe'?inp('ven','¿Cuándo te paga lo que falta? (si lo sabes)',T.ven,' type="date"'):''}`;
  const cSeg=T=>`${eti('¿Cuándo te recordamos preguntarle?')}${op('sg',[['3','En 3 días'],['1','Mañana'],['otro','Otro día']],T.sg,'t')}${T.sg==='otro'?inp('sd','Escoge el día',T.sd,` type="date" min="${X.hoy()}"`):''}`;
  // ----- de lo que se tocó a lo que se envía. Devuelven el aviso si falta algo. -----
  const lFecha=(T,o)=>{if(!T.f)return 'Falta decir cuándo.';if(T.f==='otro'&&!T.fd)return 'Escoge el día.';o.f=T.f==='hoy'?X.hoy():T.f==='man'?mas(1):T.f==='otro'?T.fd:'';o.hora=o.f?T.hora:'';o.lug=o.f?T.lug:'';o.tip=o.f?T.tip:''};
  const lValor=(T,v,o)=>{const n=pn(T.abv);if(!(n>0))return 'Escribe cuánto te pagó, solo con números.';if(n>v)return 'Es más de lo que falta: '+P(v)+'.';o.abono=n};
  const lAbono=(T,v,o)=>{if(v==='')return;if(!T.ab)return 'Falta decir si te dio abono.';if(T.ab==='no')return;if(T.ab==='otro'){const e=lValor(T,v,o);if(e)return e}else o.abono=T.ab==='mitad'?r2(v/2):v;if(!T.med)return 'Falta decir cómo te pagó.';o.medio=T.med};
  const lPago=(T,v,o)=>{if(!T.pg)return 'Falta decir si te pagó.';o.ven=T.pg==='parte'||T.pg==='debe'?T.ven:'';if(T.pg==='debe')return;if(T.pg==='parte'){const e=lValor(T,v,o);if(e)return e;if(!T.med)return 'Falta decir cómo te pagó.';o.medio=T.med}else o.medio=T.pg};
  const lSeg=(T,o)=>{if(T.sg==='otro'&&!T.sd)return 'Escoge el día.';o.seg=T.sg==='otro'?T.sd:mas(Number(T.sg))};
  const lRen=(T,o)=>{if(!T.r.length)return 'Falta decir qué es.';for(const x of T.r){if(!String(x.n).trim())return 'Escribe qué es en cada renglón, o quítalo.';if(!(pn(x.c,1)>0))return 'Revisa la cantidad de «'+x.n+'».';if(Number.isNaN(pn(x.p)))return 'Revisa el precio de «'+x.n+'»: solo números.'}o.r=T.r.map(x=>({i:x.i||'',n:String(x.n).trim(),c:pn(x.c,1),p:pn(x.p)}))};
  const lCli=(T,o)=>{o.cli=T.cli;if(T.cli==='nuevo'){if(!T.cn.trim())return 'Escribe el nombre del cliente.';o.cn=T.cn;o.cw=T.cw}else if(sinNum(T)&&T.cw.trim())o.cw=T.cw};
  const base=()=>({nid:X.nid(),r:[],bq:'',cb:'',cli:null,cn:'',cw:'',tp:'p',e:'',f:'',fd:'',hora:'',lug:'',tip:'',ab:'',abv:'',med:'',pg:'',ven:'',sg:'3',sd:'',er:''});
  const dep=T=>{const v=tot(T);return T.e==='0'?cSeg(T):T.e==='1'?cCuando(T,serv(T))+cAbono(T,v):T.e==='2'?(v===''?'<p class="vtX">Para una venta hecha falta el precio.</p>':cPago(T,v)):''};
  function fNueva(){const s=serv(F),v=tot(F),x=O.cli.find(y=>y.id===F.cli),n=F.cli==='nuevo'?F.cn:x?x.n:'';return `<h2 tabindex="-1" id="vtT">Nueva venta</h2><p class="vtM">La anotas una sola vez.</p>${cRen(F)}
    ${F.r.some(x=>!x.i)?eti('¿Qué vendes aquí?')+op('tp',[['p','Un producto','Se entrega'],['s','Un servicio','Se atiende']],F.tp):''}${cCli(F)}${eti('¿En qué va?')}${op('e',[['0','Me pidió precio','Todavía no responde'],['1','Ya aceptó',s?'Falta atenderlo':'Falta entregar'],['2',s?'Ya lo atendí':'Ya lo entregué','Es una venta hecha']],F.e,'u')}
    <div class="vt" data-vl="dep">${dep(F)}</div><div class="vtT"><div><span data-vl="nom">${E(n||'Sin cliente todavía')}</span><b data-vl="tot">${v===''?'Falta el precio':P(v)}</b></div></div><p class="vtX" role="alert" data-vl="er">${E(F.er)}</p>${B('guarda','Confirmar y guardar')}${B('cancela','Cancelar','btn g')}`}
  function lNueva(){const o={nid:F.nid,dup:F.dup,s:serv(F)?1:0,e:F.e===''?'':Number(F.e)},v=tot(F),e=lRen(F,o)||(F.cli===null?'Falta decir para quién. Si no lo sabes, toca «Lo agrego después».':lCli(F,o))||(F.e===''?'Falta decir en qué va.':F.e==='0'?lSeg(F,o):F.e==='1'?lFecha(F,o)||lAbono(F,v,o):v===''?'Para una venta hecha falta el precio.':lPago(F,v,o));return {e:e,o:o}}
  // ----- la lista -----
  function ficha(x){const p=pasos(x.s),ver=X.lee(),l=x.no?`<p class="vtX">${E((x.no==='Anotada por error'?'':'Dijo que no: ')+x.no)}</p>`:x.va===0?(x.seg?`<p class="vtM">${x.seg<=X.hoy()?'Ya toca preguntarle':'Te recordamos '+(x.seg===mas(1)?'':'el ')+E(dia(x.seg))}</p>`:''):x.va===1?`<p class="vtM">${x.f?(x.s?'La cita es ':'La entrega es ')+(/\//.test(dia(x.f))?'el ':'')+E(dia(x.f)+(x.hora?', '+x.hora:'')+(x.lug?' · '+x.lug:'')):''}${x.abo?(x.f?' · a':'A')+'bonó '+P(x.abo):''}</p>`:x.va===2?`<p class="vtX">Te debe ${P(x.deb)}${x.ven?(x.ven<X.hoy()?' desde el ':' · paga el ')+E(x.ven.split('-').reverse().join('/')):''}</p>`:'',g=x.gan?`<p class="vtM">${x.gan.f?'Falta el costo':(x.gan.q<0?'Perdiste '+P(-x.gan.q):'Te quedan '+P(x.gan.q)+' ('+x.gan.p+' %)')+(x.gan.bajo?'. <b>Por debajo de tu mínimo de '+N(x.gan.bajo)+' %.</b>':'')}</p>`:'',T=['cot','ord','rec','rec'][x.va],dd=R.doc?R.doc.usa.includes(T)?'Ver '+E((R.doc.nom||{})[T]||['cotización','orden','recibo','recibo'][x.va]):R.doc.usa.length?'Ver documentos':'Enviar mensaje':['Ver cotización','Ver orden','Ver recibo','Ver recibo'][x.va];
    return `<article class="vtA" data-id="${E(x.id)}"><div class="vtH"><b>${E(x.cl||'Sin cliente')}</b><b>${x.v===''?'Sin precio':P(x.v)}</b></div><p>${E(que(x))}</p>${l}${g}<ol class="vtP" aria-label="Va en: ${p[x.va]}">${p.map((t,i)=>`<li class="${i<=x.va?'h':''}${i===x.va?' y':''}">${t}</li>`).join('')}</ol>${x.falta.length&&!ver?B('falta','Te falta: '+x.falta.join(' y '),'vtL'):''}
      <div class="vtB">${ver?'':x.no?B('deshacer','Volver a ponerla'):x.va<3?B('sigue',['¿Qué respondió?',x.s?'Ya lo atendí':'Ya lo entregué','Ya me pagó'][x.va]):''}${x.no?'':B('doc',dd,'btn g')}${ver||x.no?'':B('mas','Más','btn g',` aria-label="Más opciones de ${E(x.cl||'esta venta')}"`)}</div></article>`}
  function fLista(){const r=R,f=c.f,ti=['Por responder','Por entregar','Por cobrar','Pagadas'][f];return `<div class="vtC"><span class="msg ok" role="status">${av?E(av.t):''}</span>${X.lee()?'':B('nueva','+ Nueva')}</div>${av&&av.id&&!X.lee()?B(av.err?'error':'deshacer','Deshacer','btn g',` data-id="${E(av.id)}"`):''}${r.mide?`<p class="vtM">Solo lo ves tú: ${r.mide.bien} de ${r.mide.de} ventas sin nada por completar.</p>`:''}
    <div class="vtN">${['por responder','por entregar','por cobrar'].map((t,i)=>B('f',`<b>${r.nu[i]}</b>${t}`,' ',` data-v="${i}" aria-pressed="${f===String(i)}"`)).join('')}</div>
    ${r.total>8||c.q?`<form class="vtF" role="search">${inp('q','Buscar por cliente o por lo que vendiste',c.q,' type="search" maxlength="60"')}<button class="btn g">Buscar</button></form>`:''}
    ${r.falta&&f!=='falta'?B('f',`Te falta terminar (${r.falta})`,'btn g',' data-v="falta"'):''}${f!==''||c.q?`<p class="vtE">${E(f==='no'?'Archivadas':f==='falta'?'Te falta terminar':ti||'Lo que buscaste')}</p>`:''}
    ${r.L.map(ficha).join('')||`<p class="vtM">${r.total||r.no?'No hay nada aquí.':'Aquí verás tus ventas, desde que te piden precio hasta que te pagan. Toca «+ Nueva».'}</p>`}
    ${r.pags>1?`<div class="vtB">${B('p','Anterior','btn g',` data-v="${r.p-1}"${r.p>1?'':' disabled'}`)}<span>${r.p} de ${r.pags}</span>${B('p','Siguiente','btn g',` data-v="${r.p+1}"${r.p<r.pags?'':' disabled'}`)}</div>`:''}${f!==''||c.q?B('f','Ver todas','btn g',' data-v=""'):r.no?B('f',`Archivadas (${r.no})`,'vtL',' data-v="no"'):''}${r.lin?`<details class="dcX"><summary>Lo vendido este mes, por línea</summary>${r.lin.map(y=>`<p class="vtH"><span>${E(y[0])}</span><b>${P(y[1])}</b></p>`).join('')}</details>`:''}${r.doc?B('docs','Mis documentos','btn g'):''}`}
  // ----- la hoja de abajo -----
  const xD=()=>R&&R.L.find(y=>y.id===D.id),renD=x=>x.r.map(y=>{const s=O.serv.find(z=>z.id===y.i);return {i:y.i&&s?y.i:'',s:s?s.s:0,n:y.n,c:Q(y.c),p:N(y.p)}});
  const doc=x=>{const t=['Cotización','Orden, sin precios','Recibo de venta','Recibo de venta'][x.va],L=x.r.map(y=>[(y.c===1?'':Q(y.c)+' × ')+y.n,x.va===1?'':y.p===''?'Sin precio':P(r2(y.c*y.p))]);if(x.va===1){if(x.f)L.push([x.s?'Cita':'Entrega',x.f.split('-').reverse().join('/')+(x.hora?', '+x.hora:'')]);if(x.lug)L.push(['Lugar',x.lug])}else{if(x.v!=='')L.push(['Total',P(x.v)]);if(x.va===2){L.push(['Pagado',P(x.abo)],['Falta',P(x.deb)])}}return {t:t,L:L}};
  function wa(x){const d=doc(x),yo=(x.cl||'').split(' ')[0],h=`Hola${yo?', '+yo:''}. Te escribe ${R.neg}.`,u=m=>{const n=x.w.replace(/\D/g,'');return `https://wa.me/${n.length===10&&n[0]==='3'?'57':''}${n}?text=${encodeURIComponent(m)}`},a=(t,m,cl)=>`<a class="${cl}" target="_blank" rel="noopener noreferrer" href="${E(u(m))}">${t}</a>`;
    if(!x.w)return X.lee()?'':B('falta','Agregar su número para enviarla','btn',' data-solo="cli"');if(x.per==='No')return '<p class="vtM">Dijo que no le escribas por WhatsApp.</p>'+(X.lee()?'':B('per','Ya me dio permiso','btn g',' data-v="Sí"'));if(!x.per)return X.lee()?'':eti('¿Te dio permiso de escribirle por WhatsApp?')+`<div class="vtB">${B('per','Sí','btn',' data-v="Sí"')}${B('per','No','btn g',' data-v="No"')}</div>`;
    return a('Enviar por WhatsApp',h+'\n\n'+d.t.split(',')[0]+'\n'+d.L.map(y=>y[0]+(y[1]?': '+y[1]:'')).join('\n'),'btn')+(x.va===0?a('Preguntarle qué decidió',h+' ¿Pudiste ver la cotización de '+que(x)+'?','btn g'):x.va===2?a('Recordarle lo que falta',h+' Te recuerdo que falta '+P(x.deb)+' de '+que(x)+'. ¡Gracias!','btn g'):'')+'<p class="vtM">Se abre tu WhatsApp y lo envías tú. El SOEI no le escribe.</p>'}
  const HOJA={
    resp:x=>[`¿Qué respondió ${E(x.cl||'tu cliente')}?`,B('hoja','Aceptó','btn',' data-v="acepta"')+B('hoja','Dijo que no','btn g',' data-v="no"')+B('hoja','Todavía no responde','btn g',' data-v="seg"')],
    acepta:x=>['¡Aceptó!',`<p class="vtM">Solo falta esto. Lo demás ya lo tenemos.</p>${cCuando(D,x.s)}${cAbono(D,x.v)}`,'Confirmar',(o)=>lFecha(D,o)||lAbono(D,x.v,o),'Aceptó. Quedó en «por entregar».'],
    error:x=>['¿La anotaste por error?',`<p>La venta de ${E(x.cl||'este cliente')} sale de tus cuentas y queda en «Archivadas». La puedes volver a poner.</p>`,'Sí, sacarla',()=>'','Salió de tus cuentas.'],
    no:x=>['¿Por qué no?',(x.abo>0?`<p class="vtM">Ya te había dado ${P(x.abo)}. Acuerda con tu cliente si se lo devuelves.</p>`:'')+op('mot',O.no.map(y=>[y,y]),D.mot,'u'),'Confirmar',o=>{if(!D.mot)return 'Escoge por qué no.';o.mot=D.mot},'Quedó archivada con su motivo.'],
    seg:x=>['Todavía no responde',cSeg(D),'Confirmar',o=>lSeg(D,o),'Te lo recordaremos.'],
    entrega:x=>[x.s?'Ya lo atendiste':'Ya lo entregaste',x.deb>0?cPago(D,x.deb):'<p>Ya estaba pagado.</p>','Confirmar',o=>x.deb>0?lPago(D,x.deb,o):'',o=>x.deb>0&&(!o.medio||o.abono<x.deb)?'Quedó en «por cobrar».':'Venta terminada: '+P(x.v)+'.'],
    abono:x=>[x.va===2?`Te falta ${P(x.deb)}`:'¿Cuánto te abonó?',op('ab',[['todo','Pagó todo',P(x.deb)],['otro','Otro valor']],D.ab)+(D.ab==='otro'?inp('abv','¿Cuánto?',D.abv,DIN):'')+(D.ab?cMed(D):''),'Confirmar',o=>D.ab?lAbono(D,x.deb,o):'Falta decir cuánto te pagó.',o=>o.abono<x.deb||x.va===1?'Abono anotado: '+P(o.abono)+'.':'Venta terminada: '+P(x.v)+'.'],
    precio:x=>['Qué es y cuánto vale',cRen(D)+`<div class="vtT"><div><span>Total</span><b data-vl="tot">${tot(D)===''?'Falta el precio':P(tot(D))}</b></div></div><p class="vtM">El cambio de precio queda anotado.</p>`,'Guardar',o=>lRen(D,o),'Guardado.'],
    datos:x=>[x.va===1&&!D.solo?'Cliente y fecha':'¿Quién es?',cCli(D)+(x.va===1&&!D.solo?cCuando(D,x.s):''),'Guardar',o=>{if(!D.cli&&(x.va!==1||D.solo))return 'Escoge el cliente.';return lCli(D,o)||(x.va===1&&!D.solo?lFecha(D,o):'')},'Guardado.'],
    gasto:x=>['¿Cuánto te costó?',inp('gv','Lo que gastaste en esta venta',D.gv,DIN)+'<p class="vtM">Queda en tus gastos, una sola vez. Solo lo ve quien puede ver los gastos.</p>','Anotar en mis gastos',o=>{o.v=pn(D.gv);return o.v>0?'':'Escribe cuánto te costó, solo con números.'},'Quedó en tus gastos.'],
    deshacer:x=>['¿Deshacer lo último?',`<p>La venta de ${E(x.cl||'este cliente')} vuelve a como estaba un paso antes. Nada se borra.</p>${x.no||x.va>1?'<p class="vtM">Si la deuda estaba en cuotas, tendrás que ponerlas otra vez.</p>':''}`,'Sí, deshacer',()=>'','Listo. Volvió a como estaba.'],
    doc:x=>{const d=doc(x);return [d.t,`<div class="vtT"><div><b>${E(x.cl||'Sin cliente')}</b></div>${d.L.map(y=>`<div><span>${E(y[0])}</span>${y[1]?`<b>${E(y[1])}</b>`:''}</div>`).join('')}</div>${wa(x)}`]},
    mas:x=>[E(x.cl||'Esta venta'),`${x.va===1&&x.deb>0?B('hoja','Me dio un abono','btn g',' data-v="abono"'):''}${B('hoja','Cambiar qué es o el precio','btn g',' data-v="precio"')}${R.doc?B('dup','Duplicar para otra venta','btn g'):''}${B('hoja',x.va===1?'Cambiar el cliente o la fecha':'Cambiar el cliente','btn g',' data-v="datos"')}${x.va>1&&x.cos!==undefined?B('hoja','Anotar lo que me costó','btn g',' data-v="gasto"'):''}${x.va===1?B('hoja','Ya no lo quiere','btn g',' data-v="no"'):''}${x.des?B('hoja','Deshacer lo último','btn g',' data-v="deshacer"'):''}${B('hoja','La anoté por error','btn g',' data-v="error"')}
      ${x.ab.length?eti('Lo que ha pagado')+x.ab.map(y=>`<p>${E(y.f.split('-').reverse().join('/'))} · ${P(y.v)} · ${E(y.m)}</p>`).join(''):''}${x.cam.length?eti('Cambios de precio')+x.cam.map(y=>`<p>${E(y.f.split('-').reverse().join('/'))} · de ${y.de===''?'sin precio':P(y.de)} a ${y.a===''?'sin precio':P(y.a)} · ${E(y.q)}</p>`).join(''):''}`]
  };
  function abreHoja(id,k,ex){const x=R.L.find(y=>y.id===id);if(!x)return;const viejo=D&&D.id===id;D=Object.assign(base(),{id:id,k:k,h:x.h,mot:'',gv:x.cos?N(x.cos):''},ex||{});if(k==='precio')D.r=renD(x);if(k==='datos'){D.cli=x.cid&&O.cli.some(y=>y.id===x.cid)?x.cid:D.solo?null:'';if(x.va===1)Object.assign(D,{f:x.f?(x.f===X.hoy()?'hoy':x.f===mas(1)?'man':'otro'):'luego',fd:x.f,hora:x.hora,lug:x.lug,tip:x.tip})}D.ini=JSON.stringify(D);hoja(!viejo)}
  function hoja(foco){const b=X.caja(),d=b&&b.querySelector('dialog'),x=D&&xD();if(!d)return;if(!x){D=null;if(d.open)d.close?d.close():d.removeAttribute('open');return}const h=HOJA[D.k](x);d.innerHTML=`<div class="vt"><h2 id="vtDt" tabindex="-1">${h[0]}</h2>${h[1]}<p class="vtX" role="alert" data-vl="er">${E(D.er)}</p>${h[2]?B('manda',h[2]):''}${B('cierra',h[2]||D.k==='resp'?'Ahora no':'Cerrar','btn g')}</div>`;
    if(!d.open){d.showModal?d.showModal():d.setAttribute('open','')}if(foco){d.scrollTop=0;d.querySelector('#vtDt').focus({preventScroll:true})}}
  function cierra(){D=null;const b=X.caja(),d=b&&b.querySelector('dialog');if(d&&d.open)d.close?d.close():d.removeAttribute('open')}
  function pinta(foco){const b=X.caja();if(!b)return;X.vista(!!F);b.innerHTML=`<div class="vt vtS">${F?fNueva():fLista()}</div><dialog class="vtD" aria-labelledby="vtDt"></dialog>`;const d=b.querySelector('dialog');d.addEventListener('close',()=>{if(d.isConnected&&!d.open)D=null});if(D)hoja();if(foco){const t=b.querySelector('#vtT');if(t){t.focus({preventScroll:true});if(t.scrollIntoView)t.scrollIntoView({block:'center'})}}}
  const T=e=>e.closest('dialog')?D:F,repinta=t=>t===D?hoja():(t.er='',pinta()),pon=(k,v,b)=>{const n=(b.closest('dialog')||bus()).querySelector(`[data-vl="${k}"]`);if(n)n.innerHTML=v};
  async function ops(){const s=ses,r=await X.pide('vtaOp',{});if(s!==ses)throw new Error('Vuelve a intentarlo.');O=r;return O} // si cambió la empresa o la persona, lo que llegue tarde no se usa
  async function trae(x,t){Object.assign(c,x);const n=++turno,b=X.caja();if(!b)return;if(!R||!bus())b.innerHTML='<p class="msg" role="status">Cargando…</p>';
    try{const r=await X.pide('vtas',{q:c.q,f:c.f,p:c.p,ver:x&&x.ver});if(n!==turno||!X.caja())return;if(r.pen&&!X.lee()&&rep!==ses+'|'+n){rep=ses+'|'+(n+1);try{await X.pide('vtaHace',{nid:X.nid(),que:'repara'})}catch(e){}if(n!==turno||!X.caja())return;return trae(x,t)}
      R=r;c.p=r.p;c.f=r.f;if(!O)await ops();if(n!==turno||!X.caja())return;av=t||null;if(!F||!bus())pinta()}
    catch(e){if(n!==turno||!X.caja()||X.sesion(e))return;R=null;X.caja().innerHTML=`<p class="msg err mal" role="status">${E((t?t.t+' ':'')+e.message)}</p>${B('lista','Intentar otra vez','btn g')}${X.sinRed||''}`}}
  async function manda(f,o,t){if(ocup)return;ocup=true;const b=X.caja(),d=D?b.querySelector('dialog'):bus(),L=[...d.querySelectorAll('button:not(:disabled)')],yo=D||F,er=d.querySelector('[data-vl=er]');L.forEach(y=>{y.disabled=true});if(er){er.className='vtM';er.textContent='Un momento…'}
    try{const r=await X.pide(f,o);ocup=false;if((D||F)!==yo){X.cambio();return}cierra();F=null;O=null;X.cambio();const va=r.no?'':r.id;await trae(c.f!==''||c.q?{f:'',q:'',ver:va}:{ver:va},r.ya?{t:'Ya había quedado guardada. Revisa que esté bien.'}:{t:t,id:o.que==='deshacer'||r.no?'':r.id,err:!r.des});if(typeof scrollTo==='function'&&bus()&&bus().scrollIntoView)bus().scrollIntoView({block:'start'});return r}
    catch(e){ocup=false;if((D||F)!==yo||X.sesion(e))return;if(!d.isConnected){yo.er=e.message;return pinta()}L.forEach(y=>{y.disabled=false});yo.er=e.message;if(er){er.className='vtX';er.textContent=e.message;if(er.scrollIntoView)er.scrollIntoView({block:'center'})}}}
  const falla=(b,t,m)=>{t.er=m;const n=(b.closest('dialog')||bus()).querySelector('[data-vl=er]');n.className='vtX';n.textContent=m;if(n.scrollIntoView)n.scrollIntoView({block:'center'})};
  async function nueva(pre){if(sucio()&&!confirm('Tienes una venta a medio escribir. ¿Perderla y empezar otra?'))return pinta();if(!O)await ops();cierra();F=base();if(pre){if(O.cli.some(y=>y.id===pre.cli))F.cli=pre.cli;const s=O.serv.find(y=>y.id===pre.serv);if(s)F.r.push({i:s.id,s:s.s,n:s.n,c:'1',p:N(s.p)});F.e=pre.e||'';if(pre.dup){F.r=renD(pre.dup);F.dup=pre.dup.id;if(O.cli.some(y=>y.id===pre.dup.cid))F.cli=pre.dup.cid;F.tp=pre.dup.s?'s':'p'}}F.ini=JSON.stringify(F);av=null;pinta(true)}
  document.addEventListener('click',async ev=>{const b=ev.target.closest&&ev.target.closest('[data-vt]'),cj=X.caja();if(!b||b.disabled||!cj||!cj.contains(b)||ocup)return;const a=b.dataset.vt,v=b.dataset.v,t=T(b),id=b.dataset.id||(b.closest('.vtA')||{dataset:{}}).dataset.id||(D&&D.id);
    if(a==='docs')return X.docs();if(a==='lista')return trae({});if(a==='f')return trae({f:c.f===v?'':v,q:v===''?'':c.q,p:1});if(a==='p')return trae({p:Number(v)});if(a==='cierra')return cierra();
    if(a==='nueva'){b.disabled=true;try{await nueva()}catch(e){b.disabled=false;if(!X.sesion(e)){const m=bus().querySelector('.msg');m.className='msg err mal';m.textContent=e.message}}return}
    if(a==='cancela'){if(sucio()&&!confirm('Tienes algo escrito sin guardar. ¿Salir y perderlo?'))return;F=null;return R?pinta():trae({})}
    if(a==='set'){t[b.dataset.k]=v;t.er='';return repinta(t)}if(a==='otro'){t.r.push({i:'',n:'',c:'1',p:''});repinta(t);const L=(t===D?cj.querySelector('dialog'):bus()).querySelectorAll('[data-vi=n]');if(L.length)L[L.length-1].focus();return}if(a==='sale'){t.r.splice(Number(b.dataset.n),1);return repinta(t)}
    if(a==='serv'){const i=t.r.findIndex(y=>y.i===v),s=O.serv.find(y=>y.id===v);if(i>=0)t.r.splice(i,1);else t.r.push({i:s.id,s:s.s,n:s.n,c:'1',p:N(s.p)});return repinta(t)}
    if(a==='guarda'){const r=lNueva();return r.e?falla(b,F,r.e):manda('vtaNueva',r.o,'Guardada. No tienes que volver a escribirla.')}
    const x=R&&R.L.find(y=>y.id===id);if(!x)return;
    if(!O){b.disabled=true;try{await ops()}catch(e){b.disabled=false;return X.sesion(e)}b.disabled=false}
    if(a==='sigue')return x.va===1&&x.v===''?abreHoja(id,'precio',{er:'Primero escribe el precio.'}):abreHoja(id,['resp','entrega','abono'][x.va]);if(a==='doc'&&R.doc&&R.doc.usa.length)return X.doc(id);if(a==='dup')return nueva({dup:x}).catch(()=>{});if(a==='doc'||a==='mas'||a==='deshacer'||a==='error')return abreHoja(id,a);if(a==='hoja')return abreHoja(id,v);
    if(a==='falta')return b.dataset.solo||x.falta[0]!=='precio'?abreHoja(id,'datos',{solo:b.dataset.solo||x.falta[0]!=='fecha'?1:0,ini:1}):abreHoja(id,'precio');
    if(a==='per'){ocup=true;b.disabled=true;try{await X.pide('vtaPer',{id:id,v:v});x.per=v}catch(e){if(!X.sesion(e)&&D)D.er=e.message}ocup=false;if(D)hoja();return}
    if(a==='manda'){const h=HOJA[D.k](x),o={id:id,h:D.h,nid:D.nid,que:D.k},e=h[3](o);if(e)return falla(b,D,e);return manda('vtaHace',o,typeof h[4]==='function'?h[4](o):h[4])}});
  document.addEventListener('input',ev=>{const i=ev.target,cj=X.caja(),k=i.dataset&&i.dataset.vi;if(!k||!cj||!cj.contains(i)||k==='q')return;const t=T(i);if(!t)return;if(i.dataset.n!==undefined)t.r[Number(i.dataset.n)][k]=i.value;else t[k]=i.value;
    if(k==='bq')pon('serv',bServ(t),i);if(k==='cb')pon('cli',bCli(t),i);if(k==='cn')pon('nom',E(i.value||'Sin cliente todavía'),i);if(k==='c'||k==='p'){const v=tot(t);pon('tot',v===''?'Falta el precio':P(v),i);if(t===F)pon('dep',dep(F),i);if(i.dataset.n!==undefined)pon('su'+i.dataset.n,sug(t.r[Number(i.dataset.n)]),i)}});
  document.addEventListener('change',ev=>{const i=ev.target,cj=X.caja(),k=i.dataset&&i.dataset.vi;if(!cj||!cj.contains(i)||!T(i))return;if(['p','abv','gv'].includes(k)){const n=pn(i.value);if(n!==''&&!Number.isNaN(n)){i.value=N(n);if(i.dataset.n!==undefined)T(i).r[Number(i.dataset.n)][k]=i.value;else T(i)[k]=i.value}}});
  document.addEventListener('submit',ev=>{const f=ev.target,cj=X.caja();if(!f.classList||!f.classList.contains('vtF')||!cj||!cj.contains(f))return;ev.preventDefault();trae({q:f.querySelector('input').value.trim(),f:'',p:1})});
  const sucio=()=>{const t=D||F;return !!t&&JSON.stringify(Object.assign({},t,{ini:undefined,er:''}))!==JSON.stringify(Object.assign(JSON.parse(t.ini||'{}'),{ini:undefined,er:''}))};
  return {olvida:()=>{O=null},mensaje:async id=>{if(!O)await ops();abreHoja(id,'doc')},trae:trae,nueva:nueva,sucio:sucio,enNueva:()=>!!F,sale:()=>{F=null;D=null},limpia:()=>{c={q:'',f:'',p:1};R=O=F=D=av=null;turno++;ses++;ocup=false},pinta:()=>R?pinta():trae({})};
}
// ---------- Tarea 60 · «Mis documentos»: la misma pantalla en el sitio y en la app. Se edita en carga/doc_ui.js y se copia con vta_pone.py ----------
/** Letras que ya trae cada celular: nada que descargar. Los datos van siempre en la primera. */
const DOC_FTE={moderna:'Montserrat,"Avenir Next","Segoe UI",Roboto,Arial,sans-serif',clasica:'Georgia,"Noto Serif","Times New Roman",serif',alta:'"Avenir Next Condensed","Roboto Condensed","Arial Narrow",sans-serif-condensed,Impact,sans-serif',mano:'"Snell Roundhand","Dancing Script","Segoe Script",cursive'};
const docLum=h=>{const f=i=>{const v=parseInt(h.substr(i,2),16)/255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4};return .2126*f(1)+.7152*f(3)+.0722*f(5)};
/** Oscurece un color hasta que se lea sobre blanco, o con letra blanca encima. */
const docOsc=h=>{let r=[1,3,5].map(i=>parseInt(h.substr(i,2),16)),x=h;while(1.05/(docLum(x)+.05)<5){r=r.map(v=>Math.floor(v*.92));x='#'+r.map(v=>v.toString(16).padStart(2,'0')).join('')}return x};
/** Dos colores del logo: los que más se notan. */
function docColores(im){const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d',{willReadFrequently:true});x.fillStyle='#fff';x.fillRect(0,0,64,64);x.drawImage(im,0,0,64,64);const d=x.getImageData(0,0,64,64).data,B={};
  for(let i=0;i<d.length;i+=4){const M=Math.max(d[i],d[i+1],d[i+2]),n=Math.min(d[i],d[i+1],d[i+2]);if(M-n<45)continue;const k=[0,1,2].map(j=>d[i+j]>>5).join('-'),o=B[k]||(B[k]=[0,0,0,0,0]);[0,1,2].forEach(j=>o[j]+=d[i+j]);o[3]++;o[4]+=(M-n)/255}
  const L=Object.values(B).filter(t=>t[3]>12).sort((a,b)=>b[4]-a[4]).map(t=>'#'+[0,1,2].map(i=>Math.round(t[i]/t[3]).toString(16).padStart(2,'0')).join('')),u=L[0]||'#22262f',dis=(a,b)=>[1,3,5].reduce((t,i)=>t+Math.abs(parseInt(a.substr(i,2),16)-parseInt(b.substr(i,2),16)),0);return [u,L.find(x=>dis(x,u)>130)||u]}
/** ¿Un logo claro y sin fondo? Sobre blanco no se vería. */
function docClaro(im){const c=document.createElement('canvas');c.width=c.height=48;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(im,0,0,48,48);const d=x.getImageData(0,0,48,48).data;let n=0,s=0,v=0;for(let i=0;i<d.length;i+=4){if(d[i+3]<128){v++;continue}n++;s+=(d[i]*.3+d[i+1]*.59+d[i+2]*.11)/255}return n>0&&v>230&&s/n>.8}
const docPesos=n=>(n<0?'-':'')+'$'+Math.abs(Number(n)||0).toLocaleString('es-CO',{useGrouping:'always',maximumFractionDigits:2}),docCant=n=>Number(n).toLocaleString('es-CO',{useGrouping:'always',maximumFractionDigits:6}),docFe=f=>String(f||'').split('-').reverse().join('/');
const DOC_NOE='No reemplaza la factura electrónica.';
/** Dibuja un documento. d: los datos que manda el servidor. lg: el logo ya abierto, o null. El dibujo es el mismo para la imagen y el PDF. */
function docPinta(cv,d,lg){
  const s=d.dis||{},W=1131,x=cv.getContext('2d'),hx=/^#[0-9a-f]{6}$/i,C=docOsc(hx.test(s.c)?s.c:'#1255d6'),C2=hx.test(s.c2)?s.c2:C,FT=DOC_FTE.moderna,FH=DOC_FTE[s.le]||FT,INK='#1b2233',GR='#50586b',O=[],V=s.ver||{},ord=d.t==='ord',rec=d.t==='rec',ob=s.lay==='obra',lgOk=lg&&s.lg==='logo',claro=lg?docClaro(lg):false,neg=d.neg||{},cl=d.cl||{},ti=String((s.nom&&s.nom[d.t])||d.ti);
  const F=(w,z,h)=>{const f=`${h&&s.le==='mano'?400:w} ${z}px ${h?FH:FT}`;x.font=f;return f};
  const parte=(t,w)=>{const o=[];String(t).split('\n').forEach(q=>{let l='';for(let p of q.split(/\s+/)){while(p.length>1&&x.measureText(p).width>w){let k=p.length;while(k>1&&x.measureText(p.slice(0,k)).width>w)k--;if(l){o.push(l);l=''}o.push(p.slice(0,k));p=p.slice(k)}const m=l?l+' '+p:p;if(l&&x.measureText(m).width>w){o.push(l);l=p}else l=m}o.push(l)});return o};
  const caja=(a,b,w,h,c)=>O.push(()=>{x.fillStyle=c;x.fillRect(a,b,w,h)});
  /** Texto que baja de renglón. Devuelve dónde sigue. */
  const T=(t,a,b,w,o)=>{o=o||{};const z=o.z||26,f=F(o.p||500,z,o.h),lh=Math.round(z*1.3),L=parte(t,w),al=o.al||'left',co=o.c||INK;L.forEach((l,i)=>O.push(()=>{x.font=f;x.fillStyle=co;x.textAlign=al;x.fillText(l,a,b+z+i*lh)}));return b+L.length*lh};
  const ajusta=(t,w,z,min,p,h)=>{F(p,z,h);while(z>min&&x.measureText(t).width>w){z-=2;F(p,z,h)}return z};
  const pon=(im,a,b,w,h,op)=>O.push(()=>{const k=Math.min(w/im.width,h/im.height),p=im.width*k,q=im.height*k;x.save();if(op){x.globalAlpha=op;x.translate(a+w/2,b+h/2);x.rotate(-14*Math.PI/180);x.drawImage(im,-p/2,-q/2,p,q)}else x.drawImage(im,a+(w-p)/2,b+(h-q)/2,p,q);x.restore()});
  const datos=[V.nit&&neg.nit?'NIT o C.C. '+neg.nit:'',V.dir?neg.dir:'',V.tel&&neg.tel?'Tel. '+neg.tel:'',V.red?neg.red:''].filter(Boolean),num='N.º '+d.n,q=d.ren||[],un=r=>docCant(r.c)+(r.u&&r.u!=='Global'?' '+(r.u==='Metro'?'m':r.u):''),M=70,A=W-2*M;let y=0,marca=0;
  const info=[];if(ord){info.push(['Para',cl.n]);if(d.ent)info.push([d.cita?'Fecha y hora':'Entregar',docFe(d.ent)+(d.hora?', '+d.hora:'')]);if(d.orq)info.push(['Lo hace o lo entrega',d.orq]);if(d.lug)info.push(['Lugar',d.lug]);if(cl.tel)info.push(['Celular',cl.tel]);if(cl.dir)info.push(['Dirección',cl.dir])}
  else{info.push(['Cliente',cl.n||'Sin nombre']);if(cl.tel)info.push(['Celular',cl.tel]);if(rec&&cl.id)info.push(['Identificación',cl.id]);if(rec&&cl.dir)info.push(['Dirección',cl.dir]);if(d.val)info.push(['Vale hasta',docFe(d.val)]);if(d.fv&&d.fv!==d.f)info.push(['Fecha de la venta',docFe(d.fv)]);if(d.fac)info.push(['Factura N.º',d.fac])}
  O.push(()=>{x.fillStyle='#fff';x.fillRect(0,0,cv.width,cv.height)});const fondo=O.length;O.push(()=>{});
  if(ob){ // Obra Express: su diseño aprobado
    caja(0,77,557,173,C);caja(1062,77,69,173,C);if(lgOk){if(claro)caja(560,77,498,173,C);pon(lg,566,84,486,166)}else if(s.lg!=='nada'){const z=ajusta(neg.n,480,44,24,800,1);T(neg.n,809,150-z/2,480,{z:z,p:800,h:1,al:'center',c:C})}
    {const L=ti.split(/ de /i).length===2&&ti.length>14?[ti.split(/ de /i)[0],'de '+ti.split(/ de /i)[1]]:[ti];L.forEach((l,k)=>{const z=ajusta(l,425,48,22,700,1);T(l,113,(L.length>1?98:133)+k*70+(48-z)/2,430,{z:z,p:700,h:1,c:'#fff'})})}
    y=T(num,113,295,900,{z:30,p:400,c:C});y=T('Fecha: '+docFe(d.f),113,y,900,{z:28,p:400});if(!ord&&d.sub)y=T('Tipo de venta: productos y servicios',113,y,900,{z:24});if(datos.length)y=T(datos.join(' · '),113,y+4,905,{z:22,c:GR});
    y=T('para:',113,y+10,905,{z:27,p:700,c:C});y=T((cl.n||'Sin nombre')+(cl.tel?' / CEL: '+cl.tel:''),113,y,905,{z:27,p:700});if(cl.dir)y=T(cl.dir,113,y,905,{z:26});
    info.filter(i=>['Cliente','Para','Celular','Dirección'].indexOf(i[0])<0).forEach(i=>{y=T(i[0]+': '+i[1],113,y,905,{z:24})});y+=14;
    const K=ord?[113,820,1018]:[113,418,629,820,1018],H=ord?['Detalle','Cantidad']:['Detalle','Precio','Cantidad','Total'];caja(113,y,905,104,C2);H.forEach((h,k)=>T(h,(K[k]+K[k+1])/2,y+33,300,{z:28,p:700,c:'#fff',al:'center'}));y+=127;
    q.forEach(r=>{const w=K[1]-K[0]-24,m=(K[0]+K[1])/2,b=y,at=O.length;O.push(()=>{});let g=T(r.n,m,b+20,w,{z:24,al:'center'});if(r.d)g=T(r.d,m,g+2,w,{z:20,al:'center',c:GR});const h=Math.max(86,g-b+20),c=b+h/2-16,C1=ord?[[un(r),K[1],K[2]]]:[[r.p===''?'Sin precio':docPesos(r.p),K[1],K[2]],[un(r),K[2],K[3]],[r.v===''?'':docPesos(r.v),K[3],K[4]]];
      C1.forEach(t=>{const z=ajusta(t[0],t[2]-t[1]-14,24,15,500);T(t[0],(t[1]+t[2])/2,c+(24-z)/2,t[2]-t[1],{z:z,al:'center'})});O[at]=()=>{x.fillStyle='#efefef';x.fillRect(113,b,905,h);x.strokeStyle='#ccc';x.lineWidth=1.5;for(let j=0;j<K.length-1;j++)x.strokeRect(K[j],b,K[j+1]-K[j],h)};y+=h});y+=60;const n0=y;
    if(!ord){const fila=(a,b,p)=>{T(a,644,y,200,{z:27,p:700});T(b,1017,y,300,{z:27,p:p||700,al:'right'});y+=43};if(d.sub){fila('Productos',docPesos(d.sub.P));fila('Servicios',docPesos(d.sub.S))}
      caja(644,y+8,140,64,'#4276dc');caja(784,y+8,234,64,C2);T('Total',656,y+24,120,{z:26,p:800,c:'#fff'});const tv=d.tot===''?'Sin precio':docPesos(d.tot),z=ajusta(tv,216,28,15,800);T(tv,1009,y+23+(28-z)/2,300,{z:z,p:800,c:'#fff',al:'right'});y+=100;if(d.abo>0){fila(rec?'Pagado':'Abono',docPesos(d.abo));if(rec&&d.deb<=0)T('Pagado completo',644,y,374,{z:26,p:700,c:C}),y+=43;else fila('Saldo',docPesos(d.deb))}else if(rec&&d.deb>0)fila('Saldo',docPesos(d.deb))}
    let g=n0;const N=(t,p)=>{g=T(t,113,g,500,{z:22,p:p||500})+8};if(rec)N('Este recibo no es una factura. '+DOC_NOE);if(d.mat)N('El cliente pone el material.');(d.pag||[]).forEach(b=>N('Abono del '+docFe(b.f)+': '+docPesos(b.v)+' · '+b.m));if(s.con)N(s.con);if(s.des)N(s.des,700);
    y=Math.max(y,g)+60;const pg=!ord&&s.pago;let h=90;if(pg){F(600,27);h=110+parte(s.pago,905).length*35}y=Math.max(y,1600-h);caja(0,y,W,h,C);if(pg){T('Método de pago:',113,y+28,905,{z:28,p:700,c:'#fff'});caja(113,y+66,242,2,'#fff');T(s.pago,113,y+76,905,{z:27,p:600,c:'#fff'})}y+=h;marca=700;
  }else{
    const fr=s.lay==='franja',mc=s.lay==='marco',B=mc?44:0,h0=O.length;O.push(()=>{});y=B+44;const co=fr?'#fff':INK,al=mc?'center':'left',X0=mc?W/2:M,cx={c:[190,90],m:[290,130],g:[360,190]}[s.lgt]||[290,130];let tx=M,ly=y,lw=0;
    if(lgOk){const k=Math.min(cx[0]/lg.width,cx[1]/lg.height);lw=lg.width*k;const lh=lg.height*k,a=mc?(W-lw)/2:M+(fr?12:0),b=y+(fr?12:0),pl=fr?!claro:claro;if(pl)caja(a-12,b-12,lw+24,lh+24,fr?'#fff':C);pon(lg,a,b,lw,lh);ly=b+lh+(pl?12:0);tx=a+lw+(pl?36:24)}
    let g=y;const tw=mc?A-60:W-M-330-tx,nom=()=>{const z=ajusta(neg.n,tw,lgOk?32:44,lgOk?24:28,800,1);g=T(neg.n,mc?X0:tx,g,tw,{z:z,p:800,h:1,c:mc||!fr?C:co,al:al})+4};if(mc&&lgOk)g=ly+14;if(s.lg!=='nada'&&tw>120)nom();if(tw>120)datos.forEach(t=>{g=T(t,mc?X0:tx,g,tw,{z:21,c:co,al:al})});
    if(mc){const z=ajusta(ti,A-60,46,24,800,1);g=T(ti,X0,g+18,A-60,{z:z,p:800,h:1,c:C,al:'center'});g=T(num+'  ·  '+docFe(d.f),X0,g+2,A,{z:24,al:'center'});y=Math.max(g,ly)+26;caja(M,y,A,8,C2);y+=8}
    else{const z=ajusta(ti,310,42,22,800,1);let b=T(ti,W-M,y,320,{z:z,p:800,h:1,c:fr?'#fff':C,al:'right'});b=T(num,W-M,b+4,320,{z:26,p:700,c:co,al:'right'});b=T(docFe(d.f),W-M,b,320,{z:24,c:co,al:'right'});y=Math.max(b,g,ly)+36;if(fr){const h=y;O[h0]=()=>{x.fillStyle=C;x.fillRect(0,0,W,h)}}caja(0,y,W,14,C2);y+=14}
    y+=30;for(let i=0;i<info.length;i+=2){let b=y;info.slice(i,i+2).forEach((t,j)=>{const a=M+j*(A/2+15),w=A/2-15;let e=T(t[0],a,y,w,{z:21,c:GR});e=T(t[1],a,e,w,{z:27,p:600});b=Math.max(b,e)});y=b+16}
    y+=14;q.forEach(r=>{caja(M,y,A,2,'#d9dde6');const v=ord?'':r.v===''?'Sin precio':docPesos(r.v),n0=y+18;F(700,27);const vw=v?x.measureText(v).width+30:0;let g=T((r.c===1&&!r.u&&!ord?'':un(r)+' × ')+r.n,M,n0,A-vw,{z:27,p:600});if(v)T(v,W-M,n0,400,{z:27,p:700,al:'right'});if(!ord&&r.c!==1&&r.p!=='')g=T(docPesos(r.p)+(r.u&&r.u!=='Global'?' por '+(r.u==='Metro'?'metro':r.u):' cada uno'),M,g,A-vw,{z:21,c:GR});if(r.d)g=T(r.d,M,g+2,A-vw,{z:22,c:GR});y=g+16});caja(M,y,A,2,'#d9dde6');y+=18;
    const fila=(a,b,p,z,c)=>{y=Math.max(T(a,M+A/2,y,A/2,{z:z||25,p:p||500,c:c}),T(b,W-M,y,A/2,{z:z||25,p:p||600,c:c,al:'right'}))+6};if(!ord){if(d.sub){fila('Productos',docPesos(d.sub.P));fila('Servicios',docPesos(d.sub.S))}y+=6;caja(M+A/2,y,A/2,5,C2);y+=14;fila('Total',d.tot===''?'Sin precio':docPesos(d.tot),800,36,C);if(d.abo>0){fila(rec?'Pagado':'Abono',docPesos(d.abo));if(rec&&d.deb<=0)fila('Pagado completo','',700,27,C);else fila('Falta',docPesos(d.deb),700)}else if(rec&&d.deb>0)fila('Falta',docPesos(d.deb),700)}
    y+=24;const N=(t,o)=>{y=T(t,M,y,A,Object.assign({z:23},o))+8};(d.pag||[]).forEach(b=>N('Abono del '+docFe(b.f)+': '+docPesos(b.v)+' · '+b.m));if(d.mat)N('El cliente pone el material.',{p:700});if(!ord&&s.pago){N('Cómo pagar',{p:700,c:C});N(s.pago)}if(s.con)N(s.con,{c:GR,z:21});if(s.des){y+=10;N(s.des,{p:700,c:C,z:26,h:1})}if(rec)N(DOC_NOE,{c:GR,z:21});
    y=Math.max(y+60+B,1200);if(mc)O.push(()=>{x.strokeStyle=C;x.lineWidth=18;x.strokeRect(22,22,W-44,y-44)});marca=y*.52;
  }
  const H=Math.round(y);cv.width=W;cv.height=H;const agua=()=>{if(!s.ag)return;const cy=Math.min(H-300,ob?marca+80:marca);x.save();if(lg&&!claro){const k=Math.min(560/lg.width,560/lg.height),a=lg.width*k,b=lg.height*k;x.globalAlpha=.09;x.translate(W/2,cy);x.rotate(-14*Math.PI/180);x.drawImage(lg,-a/2,-b/2,a,b)}else{let z=120;do{x.font=`800 ${z}px ${FH}`;z-=6}while(z>30&&x.measureText(neg.n).width>900);x.globalAlpha=.07;x.fillStyle=C;x.textAlign='center';x.translate(W/2,cy);x.rotate(-14*Math.PI/180);x.fillText(neg.n,0,0)}x.restore()};
  if(ob)O.push(agua);else O[fondo]=agua; // en Obra Express los renglones van con fondo gris: va encima, igual de suave
  O.forEach(f=>f());return cv}
/** Un PDF de una hoja con el mismo dibujo: la imagen y el PDF siempre son iguales. */
function docPdf(cv){const b=atob(cv.toDataURL('image/jpeg',.93).split(',')[1]),w=595.28,h=Math.round(w*cv.height/cv.width*100)/100,P=[],at=[];let n=0;const p=t=>{P.push(t);n+=t.length},o=(i,t)=>{at[i]=n;p(i+' 0 obj\n'+t+'\nendobj\n')},c=`q ${w} 0 0 ${h} 0 0 cm /I Do Q`;p('%PDF-1.4\n');o(1,'<</Type/Catalog/Pages 2 0 R>>');o(2,'<</Type/Pages/Kids[3 0 R]/Count 1>>');o(3,`<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${w} ${h}]/Resources<</XObject<</I 4 0 R>>>>/Contents 5 0 R>>`);o(4,`<</Type/XObject/Subtype/Image/Width ${cv.width}/Height ${cv.height}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${b.length}>>\nstream\n${b}\nendstream`);o(5,`<</Length ${c.length}>>\nstream\n${c}\nendstream`);const z=n;p('xref\n0 6\n0000000000 65535 f \n'+[1,2,3,4,5].map(i=>String(at[i]).padStart(10,'0')+' 00000 n \n').join('')+`trailer\n<</Size 6/Root 1 0 R>>\nstartxref\n${z}\n%%EOF`);const s=P.join('');return new Blob([Uint8Array.from(s,k=>k.charCodeAt(0))],{type:'application/pdf'})}
const docAbre=async u=>{if(!u)return null;const m=/^data:(image\/(?:png|jpeg));base64,([A-Za-z0-9+\/=]+)$/.exec(u);if(!m)return null;return createImageBitmap(new Blob([Uint8Array.from(atob(m[2]),c=>c.charCodeAt(0))],{type:m[1]}))};
/** Achica una imagen antes de subirla. Un PNG sigue siendo PNG: conserva el fondo transparente. */
async function docAchica(f,lado){let im;try{im=await createImageBitmap(f)}catch(e){throw new Error('Ese archivo no se pudo abrir. Prueba con una foto o una captura.')}for(const l of [lado,lado*.7,lado*.5]){const k=Math.min(1,l/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.max(1,Math.round(im.width*k));c.height=Math.max(1,Math.round(im.height*k));c.getContext('2d').drawImage(im,0,0,c.width,c.height);const t=f.type==='image/png'?'image/png':'image/jpeg',u=c.toDataURL(t,.88);if(u.length<1500000)return {datos:u,im:c}}throw new Error('Esa imagen es muy pesada. Prueba con una captura.')}

// X: pide(que, dato) · caja() · lee() solo mirar · sesion(error) · sale(venta) volver · wa(venta) su mensaje · cambio() cambiaron los ajustes · ventas() · nueva() · tit(texto)
function hazDocs(X){
  const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),B=(a,t,cl,x)=>`<button type="button" class="${cl||'btn'}" data-dc="${a}"${x||''}>${t}</button>`,eti=t=>`<p class="vtE">${t}</p>`;
  const DN={cot:'Cotización',ord:'Orden',rec:'Recibo'},DQ={cot:['Le dice al cliente cuánto cuesta, antes de aceptar.','Te sirve si el precio cambia según lo que pidan.'],ord:['Le dice a quien hace o entrega qué, cuánto, dónde y cuándo. Sin precios.','Te sirve si trabajas con proveedores, ayudantes o domicilios.'],rec:['Le muestra al cliente qué compró, cuánto pagó y cuánto falta.','Sirve para cualquier negocio, sobre todo si recibes abonos.']},DEJ={producto:{cot:'20 camisetas con logo',ord:'pedirle al taller las 20 camisetas',rec:'el cliente dejó la mitad y paga el resto al recibir'},servicio:{cot:'pintar un apartamento',ord:'lo que debe hacer tu ayudante en la visita',rec:'una cita que ya atendiste y te pagaron'},ambos:{cot:'un televisor con su instalación',ord:'qué llevar y qué instalar',rec:'el producto y la instalación en un solo pago'}},GU={producto:'¿Vendes con precio fijo y entregas de una vez? Puede bastarte el recibo.',servicio:'¿Atiendes con cita y precio fijo, como un spa o una barbería? Puede bastarte el recibo.',ambos:'¿Vendes e instalas, como en obras o muebles? Los tres te pueden servir.'};
  const VE=[['producto','Productos','Con cantidad y fecha de entrega'],['servicio','Servicios','Con quién lo hace, fecha y hora'],['ambos','Productos y servicios','Las dos cosas en el mismo documento']],LAY=[['franja','Franja'],['limpio','Limpio'],['marco','Marco']],LE=[['moderna','Moderna'],['clasica','Clásica'],['alta','Alta'],['mano','A mano']],COL=['#1255d6','#8a2f6b','#b3401f','#1f6b4a','#7a4a12','#22262f'],COLN=['Azul','Uva','Ladrillo','Verde','Café','Negro'];
  let ses=0,ocup=false,M='',R=null,A=null,Vv=null,P=null,W=null,big=false,er='',av='',ses2=0;const LG={}; // M: venta, hecho, ajustes o una pregunta · R: la venta · A: los ajustes · W: lo que se está cambiando
  const caja=()=>X.caja(),op=(k,L,sel,cl)=>`<div class="vtO ${cl||''}">${L.map(o=>`<button type="button" data-dc="set" data-k="${k}" data-v="${E(o[0])}" aria-pressed="${Array.isArray(sel)?sel.includes(o[0]):sel===o[0]}">${E(o[1])}${o[2]?`<small>${E(o[2])}</small>`:''}</button>`).join('')}</div>`,inp=(k,t,v,x)=>`<label>${t}<input data-di="${k}" autocomplete="off" value="${E(v)}"${x||''}></label>`,chk=(k,t,v)=>`<label class="dcC"><input type="checkbox" data-di="${k}"${v?' checked':''}>${t}</label>`,area=(k,t,v,m)=>`<label>${t}<textarea data-di="${k}" rows="2" maxlength="${m}">${E(v)}</textarea></label>`;
  const nomT=(c,t)=>(c&&c.nom&&c.nom[t])||DN[t],cab=(t,s)=>`<h2 tabindex="-1" id="dcT">${E(t)}</h2>${s?`<p class="vtM">${s}</p>`:''}`,msj=()=>`<p class="${er?'vtX':'msg ok'}" role="${er?'alert':'status'}" data-dl="er">${E(er||av)}</p>`,mesa=()=>`<div class="dcM${big?' big':''}"><canvas id="dcP" role="img" aria-label="Así se ve el documento"></canvas></div>${B('big',big?'Ver pequeño':'Ver grande','btn g')}`;
  async function logo(k){if(!k)return null;if(!LG[k]){const s=ses;LG[k]=X.pide('docLg',k).then(docAbre).then(im=>{if(s!==ses)return null;return im}).catch(e=>{delete LG[k];return null})}return LG[k]}
  async function dibuja(d,k){const n=++ses2,c=caja()&&caja().querySelector('#dcP');if(!c||!d)return;const im=await logo(k);if(n!==ses2||!c.isConnected)return;docPinta(c,d,im);c.classList.add('ya');const z=caja().querySelector('[data-dl=aviso]');if(z)z.textContent=k&&!im?'No se pudo abrir tu logo.':''}
  const act=()=>A?Object.assign({},A.c,W||{}):{};
  // ----- las preguntas: una cosa a la vez, y solo una vez -----
  const PR={
    ve:()=>[cab('¿Qué vendes?','Tu documento pide solo lo que necesitas.')+op('ve',VE,W.ve,'u'),()=>W.ve?'':'Escoge una opción.'],
    docs:()=>{const ve=act().ve||'ambos';return [cab('¿Qué documentos usas en tu negocio?','Escoge uno o varios. Los demás no te salen.')+`<p class="vtT">${GU[ve]} Después puedes agregar otros.</p><div class="vtO u">${['cot','ord','rec'].map(k=>`<button type="button" data-dc="doc1" data-v="${k}" aria-pressed="${W.docs.includes(k)}">${DN[k]}<small>${DQ[k][0]}</small><b>${DQ[k][1]}</b><small>Ejemplo: ${DEJ[ve][k]}.</small></button>`).join('')}</div>`,()=>'',W.docs.length?'Guardar':'Ninguno todavía']},
    pre:()=>[cab('¿Ya tienes un formato?','Siempre puedes cambiarlo en «Mis documentos».')+`<div class="vtO u">${B('soei','Usar el del SOEI<small>Con tu logo y tu color. Queda listo ya</small>',' ')}${B('ir','Subir el mío<small>Lo usamos de modelo y tú lo apruebas</small>',' ',' data-v="fmt"')}</div>`,null],
    reg:()=>[cab('Tus datos para el recibo','Se escriben una sola vez. Deja vacío lo que no quieras mostrar.')+inp('dat.nit','NIT o cédula',W.dat.nit,' maxlength="40"')+inp('dat.dir','Dirección',W.dat.dir,' maxlength="120"')+inp('dat.tel','Teléfono',W.dat.tel,' maxlength="40" type="tel"')+inp('dat.red','Instagram u otra red',W.dat.red,' maxlength="80"')+area('pago','¿Cómo te pagan? Sale en la cotización y el recibo',W.pago,200),()=>''],
    fmt:()=>[cab('Sube tu formato vacío','Lo usamos de modelo. No escribimos encima de tu imagen: preparamos tu diseño y tú lo apruebas.')+`<div class="dcV"><p>Que no tenga nombre, cédula, teléfono ni dirección de un cliente.</p>${chk('vacio','Está vacío',W.vacio)}</div><label>Una foto, una captura o un PDF<input type="file" id="dcF" accept="image/png,image/jpeg,application/pdf"></label>`,()=>!W.vacio?'Primero confirma que está vacío.':!caja().querySelector('#dcF').files.length?'Escoge el archivo.':'','Enviar para prepararlo'],
    gan:()=>[cab('Tu ganancia','Con esto te proponemos entre cuánto y cuánto cobrar. Solo lo ves tú y nunca sale en un documento.')+`<div class="vtG">${inp('min','Mínima (%)',W.min,' inputmode="decimal" maxlength="5"')}${inp('ide','Ideal (%)',W.ide,' inputmode="decimal" maxlength="5"')}</div><p class="vtM">Ejemplo: si algo te cuesta $50.000 y quieres ganar entre 25 % y 50 %, puedes cobrar entre $67.000 y $100.000.</p>`,()=>''],
    cambio:()=>[cab('¿Qué le cambiamos?','Cuéntanos con tus palabras: el color, el orden, un texto o algo que falte.')+area('nota','Lo que quieres cambiar',W.nota||'',400),()=>String(W.nota||'').trim()?'':'Escribe qué le cambiamos.','Enviar el cambio']
  };
  const DAT={ve:['ve'],docs:['docs'],reg:['dat','pago'],gan:['min','ide']};
  function fPreg(){const p=PR[P.k]();return `${p[0]}${msj()}${p[1]?B('preg',p[2]||'Guardar'):''}${P.k==='ve'||P.k==='docs'||P.k==='pre'?P.obl?B('sale','Volver a la venta','btn g'):B('volver','Ahora no','btn g'):B('volver',P.k==='reg'&&P.obl?'Ahora no':'Volver','btn g')}`}
  // ----- un documento -----
  function fVenta(){const r=R,c=r.c;if(!r.t)return `${cab('Documentos de esta venta')}<p>Dijiste que todavía no usas documentos. La venta sigue completa.</p>${r.due&&!X.lee()?B('ir','Escoger cuáles uso','btn',' data-v="docs"'):''}${B('sale','Volver a la venta','btn g')}`;
    const x=r.x,t=r.t,no=r.toca!==t&&!r.usa.includes(r.toca)?`<p class="vtT">Ahora tocaría ${DN[r.toca].toLowerCase()}, pero dijiste que no la usas.</p>`.replace('recibo, pero dijiste que no la usas','recibo, pero dijiste que no lo usas'):'';
    return `${cab(r.cl||'Sin cliente todavía')}${r.usa.length>1?`<div class="dcN" role="group" aria-label="Cuál documento">${r.usa.map(k=>B('cual',E(nomT(c,k)),' ',` data-v="${k}" aria-pressed="${k===t}"`)).join('')}</div>`:''}${no}${r.no?`<p class="vtX">${E(r.no)}</p>`:mesa()}<p class="vtM" data-dl="aviso"></p>${msj()}
    ${r.no||X.lee()?'':r.hecho?`<p class="vtM">Ya está hecho: N.º ${E(r.hecho.d.n)}.</p>`+bajar():B('hacer','Confirmar y hacer el documento')+'<p class="vtM">Al confirmar queda con su número y ya no cambia. Si después cambia la venta, haces otro.</p>'}
    ${r.no||X.lee()?'':`<details class="dcX"${Vv?' open':''}><summary>Completar o cambiar</summary><div class="vt">${fExtra(r,x,t)}${B('extra','Actualizar','btn g')}</div></details>`}
    ${r.hechos.length?`<details class="dcX"><summary>Los que ya hiciste (${r.hechos.length})</summary>${hechos(r.hechos)}</details>`:''}${X.lee()?'':B('wa','Mensaje de WhatsApp','btn g')}${r.due&&!X.lee()?B('aj','Cambiar el diseño o mis datos','vtL'):''}${B('sale','Volver a la venta','btn g')}`}
  const bajar=()=>`<div class="vtB">${B('img','Descargar imagen')}${B('pdf','Descargar PDF','btn g')}</div>${X.comparte?B('com','Compartir','btn g'):''}`,hechos=L=>`<div class="vt">${L.map(h=>B('uno',`${E(h.ti)} N.º ${E(h.n)}<small>${E((h.cl?h.cl+' · ':'')+docFe(h.f))}</small>`,'btn g dcH',` data-v="${E(h.id)}"`)).join('')}</div>`;
  function fExtra(r,x,t){const y=Vv||(Vv={ren:r.ren.map(z=>Object.assign({},z)),ci:x.ci,cd:x.cd,fac:x.fac,mat:x.mat,orq:x.orq,ent:x.ent,ini:1}),k=t==='ord'?'o':'d',L=(t==='rec'&&!r.c.drec)?'':y.ren.map((z,i)=>inp('r'+i+'.'+k,`${t==='ord'?'Cómo hacerlo o entregarlo':'Qué incluye'}: ${E(z.n)}`,z[k],' maxlength="120"')).join('');Vv=null;Ve=y;
    return L+(t==='ord'?inp('orq','¿Quién lo hace o lo entrega?',y.orq,' maxlength="80"')+chk('ent','Mostrar el celular y la dirección del cliente, si hacen falta para entregar',y.ent)+inp('cd','Dirección del cliente',y.cd,' maxlength="160"'):t==='rec'?inp('ci','Cédula o NIT del cliente (si te lo dio)',y.ci,' maxlength="40"')+inp('cd','Dirección del cliente',y.cd,' maxlength="160"')+inp('fac','Factura N.º (si hiciste factura electrónica)',y.fac,' maxlength="40"'):'')+chk('mat','El cliente pone el material',y.mat)}
  let Ve=null;
  function fHecho(){const h=R;return `${cab(((h.d.dis||{}).nom||{})[h.d.t]||h.d.ti,'N.º '+E(h.d.n)+' · '+E(docFe(h.d.f)))}${mesa()}<p class="vtM" data-dl="aviso"></p>${msj()}${bajar()}${B(P?'aj':'otra','Volver','btn g')}`}
  // ----- Mis documentos -----
  function fAj(){const a=A,c=a.c,ro=!a.due||X.lee()||a.adm,li=(t,v,k)=>`<div class="dcL"><span><b>${t}</b><small>${E(v)}</small></span>${ro?'':B('ir','Cambiar','btn g',` data-v="${k}" aria-label="Cambiar: ${t}"`)}</div>`,ve=VE.find(x=>x[0]===c.ve);
    return `${cab('Mis documentos')}${msj()}${a.mide?`<p class="vtM">Solo lo ves tú: ${a.mide.n} documentos en 30 días${a.mide.min===''?'':', '+a.mide.min+' minutos desde «Nueva» (la mitad tardó menos)'}.</p>`:''}
    ${a.prop&&a.due&&!X.lee()?`<div class="dcV"><p><b>Tu documento está listo.</b> Míralo y dinos si te gusta.</p>${B('ir','Verlo','btn',' data-v="prop"')}</div>`:a.fmt?`<div class="dcV"><p>${a.fmt.est==='Pidió cambio'?'Estamos haciendo el cambio que pediste.':'Estamos preparando tu diseño.'} Te avisamos en Inicio. Mientras tanto usas el actual.</p>${a.adm?(a.fmt.nota?`<p>Pidió: ${E(a.fmt.nota)}</p>`:'')+B('fmtve','Descargar lo que subió','btn g'):''}</div>`:''}
    ${li('Diseño',a.propio&&c.lay===a.propio?'El tuyo':'El del SOEI, con tus colores','dis')}${li('Documentos que uso',c.docs?c.docs.length?c.docs.map(k=>nomT(c,k)).join(', '):'Ninguno todavía':'Los tres','docs')}${li('Qué vendo',ve?ve[1]:'Sin decir','ve')}${li('Mis datos y cómo me pagan',[c.dat.nit,c.dat.tel,c.dat.dir].filter(Boolean).join(' · ')||'Sin llenar','reg')}${a.due?li('Mi ganancia',c.min===''&&c.ide===''?'Sin definir':`Mínima ${c.min===''?'—':c.min+' %'} · ideal ${c.ide===''?'—':c.ide+' %'}`,'gan'):''}
    ${a.adm&&!X.lee()?B('ir','Preparar un diseño para que lo apruebe','btn g',' data-v="dis"'):''}${!ro&&!a.propio?B('ir','Subir mi propio formato','btn g',' data-v="fmt"'):''}${a.adm?'':eti('Hacer uno')+`<div class="vtB">${B('ventas','De una venta que ya anoté','btn')}${X.lee()?'':B('nueva','De una venta nueva','btn g')}</div>`}
    ${a.hechos.length?eti('Los últimos')+hechos(a.hechos):''}${B('sale','Volver','btn g')}`}
  const pest=()=>`<div class="dcN" role="group" aria-label="Cuál ver">${['cot','ord','rec'].map(k=>B('ej',E(nomT(act(),k)),' ',` data-v="${k}" aria-pressed="${k===P.ej}"`)).join('')}</div>`;
  function fDis(){const c=act(),L=LAY.concat(A.propio?[[A.propio,'El mío']]:[]);return `${cab(A.adm?'Preparar su diseño':'Ponle tu estilo','Toca y mira cómo cambia. Es un ejemplo: no es una venta tuya.')}${pest()}${mesa()}<p class="vtM" data-dl="aviso"></p>${op('lay',L,c.lay,'t')}
    ${eti('Los colores de tu negocio')}<div class="dcK">${COL.map((k,i)=>`<button type="button" data-dc="set" data-k="c" data-v="${k}" aria-label="${COLN[i]}" aria-pressed="${c.c===k}"><svg viewBox="0 0 10 10" aria-hidden="true"><rect width="10" height="10" fill="${k}"/></svg></button>`).join('')}</div><div class="vtG"><label class="dcC"><input type="color" data-di="c" value="${E(c.c)}">Principal</label><label class="dcC"><input type="color" data-di="c2" value="${E(c.c2)}">Segundo</label></div><div class="vtB">${A.logos.length?B('dellogo','Tomarlos de mi logo','btn g'):''}${A.marca.length?B('demarca','Los de «Tu marca»','btn g'):''}</div>
    ${eti('La letra de los títulos')}${op('le',LE,c.le)}${eti('Tu logo')}${op('lg',[['logo','Con logo'],['texto','Solo el nombre'],['nada','Ninguno']],c.lg,'t')}${c.lg==='logo'?(A.logos.length?'':'<p class="vtM">Todavía no tienes logo guardado: sale el nombre.</p>')+op('lgt',[['c','Pequeño'],['m','Mediano'],['g','Grande']],c.lgt,'t'):''}${A.logos.length>1?op('lgid',A.logos.map((l,i)=>[l[0],l[0]===''?'El de «Tu marca»':'Otro '+(A.logos[0][0]===''?i:i+1)]),c.lgid):''}${A.adm||A.logos.filter(l=>l[0]).length>=4?'':`<label>Usar otro logo solo en mis documentos<input type="file" id="dcL" accept="image/png,image/jpeg"></label>`}${chk('ag','Marca de agua suave, detrás de los datos',c.ag)}
    <details class="dcX"${P.tx?' open':''}><summary>Textos y datos que salen</summary><div class="vt">${['cot','ord','rec'].map(k=>inp('nom.'+k,`Cómo se llama tu ${DN[k].toLowerCase()}`,(c.nom||{})[k]||'',` maxlength="40" placeholder="${k==='rec'?'Recibo de venta':DN[k]}"`)).join('')}${inp('des','Despedida',c.des,' maxlength="120" placeholder="Gracias por preferirnos"')}${area('con','Condiciones (en la cotización y el recibo)',c.con,400)}${A.adm?'':area('pago','Cómo pagar',c.pago,200)}${[['nit','NIT o cédula'],['dir','Dirección'],['tel','Teléfono'],['red','Redes']].map(k=>chk('ver.'+k[0],'Mostrar '+k[1],(c.ver||{})[k[0]])).join('')}${chk('drec','Mostrar qué incluye también en el recibo',c.drec)}${A.adm?'':inp('di','¿Cuántos días vale una cotización?',c.di,' inputmode="numeric" maxlength="3"')+`<p class="vtM">¿Ya venías numerando? Escribe desde qué número sigues.</p><div class="vtG">${['cot','ord','rec'].map(k=>inp('ini.'+k,DN[k],(c.ini||{})[k]||'',' inputmode="numeric" maxlength="7"')).join('')}</div>`}</div></details>
    <p class="vtM">Siempre salen el número, la fecha, el total y lo que falta, y que el recibo no reemplaza la factura electrónica. Los documentos que ya hiciste no cambian.</p>${msj()}${B('usa',A.adm?'Enviar para que lo apruebe':'Usar este')}${A.ant&&!A.adm?B('ante','Volver al anterior','btn g'):''}${A.adm?'':B('nuevo','Empezar de nuevo','btn g')}${B('volver','Cancelar','btn g')}`}
  const fProp=()=>`${cab('Tu documento está listo','Mira los tres. Los datos se llenan solos: esto es un ejemplo.')}${pest()}${mesa()}<p class="vtM" data-dl="aviso"></p>${msj()}${B('apr','Sí, usar este')}${B('ir','Cambiar algo','btn g',' data-v="cambio"')}${B('noapr','Quedarme con el que tengo','btn g')}${B('volver','Lo decido después','vtL')}`;
  function pinta(foco){const b=caja();if(!b)return;b.innerHTML=`<div class="vt vtS dc">${M==='venta'?fVenta():M==='hecho'?fHecho():M==='aj'?fAj():M==='dis'?fDis():M==='prop'?fProp():fPreg()}</div>`;verDoc();if(foco){const t=b.querySelector('#dcT');if(t){t.focus({preventScroll:true});if(b.scrollIntoView)b.scrollIntoView({block:'start'})}}}
  function verDoc(){if(M==='venta'&&!R.no&&R.t)return dibuja(R.hecho?R.hecho.d:R.d,R.hecho?R.hecho.lgk:R.lgk);if(M==='hecho')return dibuja(R.d,R.lgk);if(M==='dis'){const c=act();return dibuja(conDis(A.ej[P.ej],c),c.lg==='logo'||c.ag?c.lgid||(A.logos[0]&&A.logos[0][0]===''?A.logos[0][1]:''):'')}if(M==='prop')return dibuja(conDis(A.ej[P.ej],Object.assign({},A.c,A.prop.v)),A.prop.lgk)}
  const conDis=(d,c)=>{const s={};['lay','c','c2','le','lg','lgt','ag','nom','des','con','pago','ver','drec'].forEach(k=>{s[k]=c[k]});if(d.t==='ord'){delete s.pago;delete s.con;delete s.des}return Object.assign({},d,{dis:s})};
  // ----- lo que se pide al servidor -----
  const nada=(e,t)=>{if(X.sesion(e))return;er=(t||'')+e.message;if(!M||(!R&&!A)){const b=caja();if(b)b.innerHTML=`<div class="vt"><p class="vtX" role="alert">${E(er)}</p>${B('sale','Volver','btn g')}</div>`;return}pinta();const z=caja()&&caja().querySelector('[data-dl=er]');if(z&&z.scrollIntoView)z.scrollIntoView({block:'center'})};
  /** Una sola cosa a la vez. Si mientras tanto cambió la empresa o se salió, lo que llegue no se usa. */
  async function haz(f,b){if(ocup)return;ocup=true;const s=ses,L=caja()?[...caja().querySelectorAll('button:not(:disabled)')]:[];L.forEach(x=>{x.disabled=true});const z=caja()&&caja().querySelector('[data-dl=er]');if(z){z.className='vtM';z.textContent='Un momento…'}try{const r=await f();if(s!==ses)return;return r}catch(e){if(s===ses){ocup=false;nada(e)}return undefined}finally{if(s===ses){ocup=false;L.forEach(x=>{if(x.isConnected)x.disabled=false})}}}
  const listo=(r,t)=>{er='';av=t||'';return r};
  function abreP(k,obl){W={};if(k==='docs')W.docs=(act().docs||[]).slice();if(k==='ve')W.ve=act().ve;if(k==='reg'){W.dat=Object.assign({},A.c.dat);W.pago=A.c.pago}if(k==='gan'){W.min=A.c.min;W.ide=A.c.ide}P={k:k,obl:obl||'',ej:(P&&P.ej)||'cot'};M=k==='dis'?'dis':k==='prop'?'prop':'preg';if(k==='prop')W=null;er=av='';ini=JSON.stringify(W);big=false;pinta(true)}
  let ini='null';
  async function ajustes(t){const s=ses,r=await X.pide('docAj');if(s===ses)A=r;return r}
  /** Desde una venta. Si falta contestar algo, se pregunta antes, una cosa a la vez. */
  async function venta(id,t){const b=caja();M='';R=A=W=P=Vv=null;er=av='';if(b)b.innerHTML='<p class="msg" role="status">Cargando…</p>';const s=ses;try{const r=await X.pide('docVe',{id:id,t:t});if(s!==ses||!caja())return;R=r;if(r.falta&&!X.lee()){await ajustes();if(s!==ses||!caja())return;return abreP(r.falta,id)}M='venta';pinta(true)}catch(e){if(s===ses)nada(e)}}
  async function abre(){const b=caja();M='';R=A=W=P=null;er=av='';if(b)b.innerHTML='<p class="msg" role="status">Cargando…</p>';const s=ses;try{await ajustes();if(s!==ses||!caja())return;M='aj';pinta(true)}catch(e){if(s===ses)nada(e)}}
  /** Terminó una pregunta: sigue la venta que estaba haciendo, o vuelve a «Mis documentos». */
  const sigue=(t)=>{const o=P&&P.obl;W=null;if(o)return venta(o,R&&R.t).then(()=>{if(t&&M==='venta'){av=t;pinta()}});P=null;M='aj';er='';av=t||'';pinta(true)};
  const manda=(o,t)=>haz(()=>X.pide('docPon',o)).then(r=>{if(r){A=r;X.cambio();return sigue(t)}});
  const archivo=(tipo,cv,d)=>{const n=`${((d.dis||{}).nom||{})[d.t]||d.ti} ${d.n}`.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^\w .-]/g,'').trim();return tipo==='pdf'?Promise.resolve([docPdf(cv),n+'.pdf']):new Promise((si,no)=>cv.toBlob(b=>b?si([b,n+'.png']):no(new Error('No se pudo crear la imagen. Intenta otra vez.')),'image/png'))};
  const baja=(b,n)=>{const a=document.createElement('a'),u=URL.createObjectURL(b);a.href=u;a.download=n;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),60000)};
  document.addEventListener('click',async ev=>{const b=ev.target.closest&&ev.target.closest('[data-dc]'),cj=caja();if(!b||b.disabled||!cj||!cj.contains(b)||ocup)return;const a=b.dataset.dc,v=b.dataset.v,k=b.dataset.k;
    if(a==='big'){big=!big;const m=cj.querySelector('.dcM');m.classList.toggle('big',big);b.textContent=big?'Ver pequeño':'Ver grande';return}
    if((a==='sale'||a==='volver'||a==='aj'||a==='cual'||a==='uno'||a==='ventas'||a==='nueva'||a==='wa'||(a==='ir'&&M==='venta'))&&sucio()&&!confirm('Tienes algo escrito sin guardar. ¿Salir y perderlo?'))return;
    if(a==='sale')return X.sale(R&&R.id);if(a==='wa')return X.wa(R.id);if(a==='ventas')return X.ventas();if(a==='nueva')return X.nueva();if(a==='aj')return abre();
    if(a==='cual')return venta(R.id,v);if(a==='otra')return venta(R.de);
    if(a==='uno'){const de=R&&R.id,r=await haz(()=>X.pide('docUno',v));if(r){r.de=de;R=r;P=M==='aj'?{}:null;M='hecho';er=av='';pinta(true)}return}
    if(a==='hacer'){if(Ve&&Ve.toca){er='Primero toca «Actualizar» para que salga lo que escribiste.';Vv=Ve;return pinta()}const id=R.id,r=await haz(()=>X.pide('docHace',{id:id,t:R.t,v:R.v}));if(r){R.hecho=r;Vv=null;er='';av='Listo. Quedó con el N.º '+r.d.n+'.';pinta(true)}else if(/cambió/.test(er)&&R){const s=ses,t=er;await venta(id,R.t);if(s===ses&&M==='venta'){er=t;pinta()}}return}
    if(a==='img'||a==='pdf'||a==='com'){const c=cj.querySelector('#dcP'),d=M==='hecho'?R.d:R.hecho.d,z=cj.querySelector('[data-dl=er]'),di=(t,m)=>{z.className=m?'vtX':'msg ok';z.textContent=t};if(!c.classList.contains('ya'))return di('Espera a que se vea el documento.',1);try{const f=await archivo(a==='pdf'?'pdf':'img',c,d);if(a==='com'){const g=new File([f[0]],f[1],{type:f[0].type});if(!navigator.canShare||!navigator.canShare({files:[g]}))return di('Este celular no deja compartirlo desde aquí. Descarga la imagen y envíala.',1);await navigator.share({files:[g]});return}baja(f[0],f[1]);di('Quedó en tus descargas: '+f[1])}catch(e){if(e.name!=='AbortError')di('No se pudo. Descarga la imagen o intenta otra vez.',1)}return}
    if(a==='extra'){const y=Ve,o={id:R.id,t:R.t,ren:Ve.ren.map(z=>({k:z.k,d:z.d,o:z.o})),ci:Ve.ci,cd:Ve.cd,fac:Ve.fac,mat:Ve.mat?1:0,orq:Ve.orq,ent:Ve.ent?1:0},r=await haz(()=>X.pide('docExtra',o));if(r){R=r;Vv=null;Ve=null;er='';av='Actualizado.';pinta(true)}else if(R&&er){Vv=y;pinta()}return}
    if(a==='ir'){if(!A){const r=await haz(()=>ajustes());if(!r)return;return abreP(v,R&&R.id)}return abreP(v,P&&P.obl)}
    if(a==='volver'){if(P&&P.obl&&P.k==='fmt')return abreP('pre',P.obl);if(P&&P.obl&&P.k==='reg')return manda({v:{reg:1}});const o=P&&P.obl;W=null;if(o)return R&&R.t!==undefined&&!R.falta?venta(o):X.sale(o);P=null;M='aj';er=av='';return pinta(true)}
    if(a==='set'){W[k]=v;er='';pinta();const n=[...cj.querySelectorAll('[data-dc=set]')].find(y=>y.dataset.k===k&&y.dataset.v===v);if(n)n.focus({preventScroll:true});return}if(a==='doc1'){W.docs=W.docs.includes(v)?W.docs.filter(x=>x!==v):['cot','ord','rec'].filter(x=>x===v||W.docs.includes(x));er='';return pinta()}
    if(a==='soei')return manda({v:{pre:1}}).then(()=>{});if(a==='ej'){P.ej=v;return pinta()}
    if(a==='demarca'){W.c=A.marca[0].toLowerCase();W.c2=(A.marca[1]||A.marca[0]).toLowerCase();return pinta()}
    if(a==='dellogo'){const c=act(),im=await haz(()=>logo(c.lgid||A.logos[0][1]));if(im){[W.c,W.c2]=docColores(im);er=''}else er='No se pudo abrir tu logo.';return pinta()}
    if(a==='usa')return manda({v:Object.assign({},W)},A.adm?'Enviado. La empresa lo ve en Inicio y decide.':'Desde ahora sale así.');
    if(a==='ante')return manda({que:'anterior',vig:A.vig},'Volviste al diseño anterior.');if(a==='nuevo'){if(!confirm('¿Volver al diseño del comienzo? Tus datos y tus documentos hechos no se pierden.'))return;return manda({que:'nuevo'},'Quedó como al comienzo.')}
    if(a==='apr')return manda({que:'aprueba',id:A.prop.id},'Desde ahora sale con tu diseño.');if(a==='noapr')return manda({que:'no',id:A.prop.id},'Sigues con el que tenías.');
    if(a==='fmtve'){const u=await haz(()=>X.pide('docFmtVe'));if(u){const m=/^data:([^;]+);base64,(.+)$/.exec(u);baja(new Blob([Uint8Array.from(atob(m[2]),c=>c.charCodeAt(0))],{type:m[1]}),'formato'+(m[1]==='application/pdf'?'.pdf':m[1]==='image/png'?'.png':'.jpg'))}return}
    if(a==='preg'){const p=PR[P.k](),e=p[1]();if(e){er=e;const z=cj.querySelector('[data-dl=er]');z.className='vtX';z.textContent=e;return}
      if(P.k==='cambio')return manda({que:'cambio',id:A.prop.id,nota:W.nota},'Recibido. Te avisamos cuando esté el cambio.');
      if(P.k==='fmt'){const f=cj.querySelector('#dcF').files[0],r=await haz(async()=>{let d;if(f.type==='application/pdf'){if(f.size>2*1024*1024)throw new Error('El PDF pesa más de 2 MB. Sube una foto o una captura.');d=await new Promise((si,no)=>{const l=new FileReader();l.onload=()=>si(l.result);l.onerror=()=>no(new Error('No se pudo leer el archivo.'));l.readAsDataURL(f)})}else d=(await docAchica(f,1600)).datos;return X.pide('docFmt',{datos:d,vacio:true})});if(r){A=r;return sigue('Recibido. Lo preparamos y te avisamos.')}return}
      const o={};DAT[P.k].forEach(x=>{o[x]=W[x]});if(P.k==='reg')o.reg=1;return manda({v:o},'Guardado.')}});
  const pon=(i)=>{const k=i.dataset.di,v=i.type==='checkbox'?(i.checked?1:0):i.value;if(M==='venta'){const m=/^r(\d+)\.([do])$/.exec(k);if(m)Ve.ren[+m[1]][m[2]]=v;else Ve[k]=v;Ve.toca=1;return}if(!W)return;const p=k.split('.');if(p.length>1){W[p[0]]=Object.assign({},act()[p[0]],W[p[0]]);W[p[0]][p[1]]=v;if(M==='dis')P.tx=1}else W[k]=v;if(M==='dis')verDoc()};
  document.addEventListener('input',ev=>{const i=ev.target,cj=caja();if(!i.dataset||!i.dataset.di||!cj||!cj.contains(i))return;pon(i)});
  document.addEventListener('change',async ev=>{const i=ev.target,cj=caja();if(!cj||!cj.contains(i))return;if(i.id==='dcL'&&i.files[0]){const w=W,r=await haz(async()=>X.pide('docSube',{datos:(await docAchica(i.files[0],800)).datos}));if(r){A=r;W=Object.assign({},w,{lgid:r.sube,lg:'logo'});er='';av='Ya puedes verlo arriba. Toca «Usar este» para que quede.';pinta()}}});
  const sucio=()=>!caja()?false:M==='venta'?!!(Ve&&Ve.toca&&caja().querySelector('.dcX')):(M==='dis'||M==='preg')&&!!W&&JSON.stringify(W)!==ini;
  return {venta:venta,abre:abre,sucio:sucio,limpia:()=>{ses++;ses2++;ocup=false;M='';R=A=W=P=Vv=Ve=null;Object.keys(LG).forEach(k=>delete LG[k])},activo:()=>!!M};
}
/*</vta>*/
const VT=hazVentas({pide:(f,o)=>pide(f,f==='vtas'?{tok:S.tok,q:o.q,est:o.f,p:o.p,ver:o.ver}:{tok:S.tok,o}),caja:()=>S&&$('vtaC'),nid:()=>'A-'+nid().slice(2),hoy:()=>new Date(Date.now()-5*36e5).toISOString().slice(0,10),lee:()=>false,
  vista:n=>{const v=n?'nvta':'vtas';if(VISTA===v)return;VISTA=v;vtaCab();scrollTo(0,0)},sesion:e=>{if(!e.sesion)return false;VT_GUARDA=true;sinSesion();return true},cambio:()=>{if(S){CLIOP=null;trae(false)}},doc:id=>vDocs(id),docs:()=>vDocs(),sinRed:'<button type="button" class="btn g" data-kit="ventas" data-suelta="1">Anotar una venta sin internet</button>'});let VT_DE='',SUELTA=false,VT_GUARDA=false;const VT_K=['ventas','cotizaciones','encargos']; // SUELTA: sin internet se anota como siempre
const vtaCab=()=>{DE='';cab(VISTA==='nvta'?'Nueva venta':'Mis ventas',VISTA==='nvta'?'La anotas una sola vez.':'Desde que piden precio hasta que pagan.')};
async function vVtas(x,nueva){SUELTA=false;if(VT_DE!==S.usuario){VT.limpia();VT_DE=S.usuario}else if(!VT_GUARDA)VT.sale();VT_GUARDA=false;VISTA='vtas';vtaCab();$('main').innerHTML=`<div id="vtaC"></div>${S.kits.some(k=>k.id==='ventas')?'<button type="button" class="btn g" data-viejas="1">Todo lo vendido, como lista</button>':''}${VOLVER}`;scrollTo(0,0);const yo=S.usuario;await VT.trae(x||{});if(nueva&&S&&S.usuario===yo&&VISTA==='vtas'&&$('vtaC'))try{await VT.nueva(nueva)}catch(e){}}
// ----- Mis documentos (tarea 60). Solo si el SOEI manda «doc». DOCD: la venta de donde se abrió. -----
let DOCD='';
const DV=hazDocs({cambio:()=>VT.olvida(),pide:(f,o)=>pide(f,{tok:S.tok,o}),caja:()=>S&&$('docC'),lee:()=>false,comparte:true,sesion:e=>{if(!e.sesion)return false;sinSesion();return true},sale:id=>id||DOCD?vVtas({ver:id||DOCD}):vuelve(),wa:async id=>{await vVtas({ver:id});if(VISTA==='vtas')VT.mensaje(id).catch(()=>{})},ventas:()=>vVtas(),nueva:()=>vVtas({},{})});
function vDocs(id){DV.limpia();DOCD=id||'';VISTA='docs';DE='';cab('Mis documentos','Con la imagen de tu negocio.');$('main').innerHTML='<div id="docC"></div>';scrollTo(0,0);return id?DV.venta(id):DV.abre()}
document.addEventListener('click',e=>{const b=e.target.closest('[data-vtaf],[data-viejas]');if(!b||!S||b.disabled)return;if(b.dataset.viejas){SUELTA=true;LIS=null;return vLista('ventas')}vVtas({f:'falta',q:'',p:1})});
const htmlVtaFalta=()=>{const a=miAV();return S.vta&&a&&a.vta?`<div class="caja aviso" id="vfalta"><p><b>Te falta terminar: ${plural(a.vta,'venta','ventas')}</b></p><button type="button" class="btn g" data-vtaf="1">Ver cuáles</button></div>`:''};
// ----- Mis servicios (tarea 58). Solo si el SOEI manda «srv». El costo no se guarda en el celular. -----
const SV_I={caja:'M4 9l12-5 12 5v14l-12 5-12-5zM4 9l12 5 12-5M16 14v14',mano:'M20 5a7 7 0 0 0-7 9L4 23l5 5 9-9a7 7 0 0 0 9-9l-4 4-4-1-1-4z',plano:'M4 5h24v22H4zM4 15h11V5M20 27v-9h8M15 15v4',casa:'M3 16L16 4l13 12M7 13v15h18V13M13 28v-8h6v8',maceta:'M7 16h18l-3 12H10zM16 16V9M16 11c-6 0-7-4-7-7 5 0 7 3 7 7zM16 9c0-4 3-6 7-6 0 4-2 6-7 6'},SV_N={caja:'Caja',mano:'Herramienta',plano:'Plano',casa:'Casa',maceta:'Planta'},SV_USA={ventas:'que',cotizaciones:'trabajo',encargos:'pedido',agenda:'servicio'};
const svSvg=k=>`<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="${SV_I[k]||SV_I.caja}"/></svg>`,svImg=x=>`<span class="svI">${x.foto&&/^data:image\/jpeg;base64,[A-Za-z0-9+\/=]+$/.test(x.foto)?`<canvas width="104" height="104" data-foto="${x.foto}"></canvas>`:svSvg(x.img)}</span>`;
/** La app solo admite imágenes propias (regla de seguridad del index): la foto se dibuja en un lienzo. */
const svFotos=()=>document.querySelectorAll('canvas[data-foto]').forEach(async c=>{try{const b=Uint8Array.from(atob(c.dataset.foto.split(',')[1]),x=>x.charCodeAt(0)),im=await createImageBitmap(new Blob([b],{type:'image/jpeg'}));c.getContext('2d').drawImage(im,0,0,104,104)}catch(e){c.outerHTML=svSvg('caja')}});
const svIgual=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/\s+/g,' ').trim(),svEsta=(L,t)=>L.some(x=>{const n=svIgual(x.n);return n===svIgual(t)||svIgual(t).startsWith(n+' ')});
const svOps=(L,q)=>`<option value="">Otro: lo escribo</option>${L.filter(x=>!q||svIgual(x.n).includes(svIgual(q))).map(x=>`<option value="${esc(x.id)}">${esc(x.n)}</option>`).join('')}`;
/** La foto se achica aquí: una copia mediana para la carpeta privada y una pequeña para la lista. */
async function svFoto(f){if(!f)return null;let im;try{im=await createImageBitmap(f)}catch(e){throw new Error('No se pudo leer la foto. Usa una imagen JPG o PNG.')}
  const h=(w,g,cuad,cal)=>{const c=document.createElement('canvas');c.width=w;c.height=g;const x=c.getContext('2d'),k=cuad?Math.max(w/im.width,g/im.height):Math.min(w/im.width,g/im.height),a=im.width*k,b=im.height*k;x.fillStyle='#fff';x.fillRect(0,0,w,g);x.drawImage(im,(w-a)/2,(g-b)/2,a,b);return c.toDataURL('image/jpeg',cal)},k=Math.min(1,1200/Math.max(im.width,im.height));
  return {datos:h(Math.max(1,Math.round(im.width*k)),Math.max(1,Math.round(im.height*k)),false,.85),mini:h(104,104,true,.7)}}
const svMas=(x,r,pl)=>{const L=[[x.cobra,x.cobra==='Global'?'Precio global':'Se cobra por '+String(x.cobra).toLowerCase()],[x.med,'Medida: '+x.med],[x.dias,'Entrega: '+x.dias]].filter(y=>y[0]).map(y=>y[1]);return (L.length?`<p>${esc(L.join(' · '))}</p>`:'')+(r.costo?`<p><small>${x.c===''?'Falta cuánto te cuesta':x.p===''?'Te cuesta '+pl(x.c):x.queda<0?`Te cuesta ${pl(x.c)}: pierdes ${pl(-x.queda)}`:`Te cuesta ${pl(x.c)} · te quedan ${pl(x.queda)}${x.pct===undefined?'':` (${x.pct} %)`}`}</small></p>`:'')};
let SRQ={q:'',lin:'',p:1,fuera:false,abre:''},SRR=null,ESR=null;
const sbot=(a,t,c,x)=>`<button type="button" class="${c||'btn g'}" data-sv="${a}"${x||''}>${t}</button>`,numP=x=>x===''||x==null?'':Number(x).toLocaleString('es-CO',{useGrouping:'always',maximumFractionDigits:2}),opsS=(L,v)=>'<option value=""></option>'+L.map(o=>`<option${o===v?' selected':''}>${esc(o)}</option>`).join('');
async function vSrv(t,c){
  const ya=VISTA==='srv'&&SRR;VISTA='srv';DE='';cab(SRQ.fuera?'Quitados':'Mis servicios',SRQ.fuera?'Lo que sacaste de tu lista.':'Lo que vendes, con su precio.');if(!ya)$('main').innerHTML=cargando();const yo=S.usuario,Q=SRQ,n=Q.n_=(Q.n_||0)+1;
  try{const r=await pide('srvs',{tok:S.tok,q:Q.q,lin:Q.lin,p:Q.p,fuera:Q.fuera});if(!S||S.usuario!==yo||VISTA!=='srv'||SRQ!==Q||Q.n_!==n)return;SRR=r;Q.p=r.p;srvPinta(t,c)}
  catch(e){if(!S||S.usuario!==yo||VISTA!=='srv'||SRQ!==Q||Q.n_!==n)return;if(e.sesion)return sinSesion();SRR=null;$('main').innerHTML='<span class="msg" id="msg" role="status"></span>'+sbot('lista','Intentar otra vez')+VOLVER;msg((t?t+' ':'')+e.message,'mal')}}
function srvPinta(t,c){const r=SRR,Q=SRQ,y=scrollY;let li=null;
  $('main').innerHTML=`<div class="svC"><span class="msg" id="msg" role="status"></span>${Q.fuera?sbot('todos','Volver a la lista'):sbot('nuevo','+ Agregar')}</div>${r.total>10||Q.q?`<form class="caja" id="fSrv" role="search"><label>Buscar<input id="srvQ" type="search" maxlength="60" autocomplete="off" value="${esc(Q.q)}"></label><button class="btn g">Buscar</button></form>`:''}${r.lins.length>1||Q.lin?`<div class="chips">${r.lins.map(x=>sbot('lin',`${esc(x[0])} (${x[1]})`,' ',` data-v="${esc(x[0])}" aria-pressed="${svIgual(Q.lin)===svIgual(x[0])}"`)).join('')}${Q.lin?sbot('lin','Ver todos',' ',` data-v="${esc(Q.lin)}"`):''}</div>`:''}
  ${r.L.length?`<div class="caja svT">${r.L.map(x=>{const h=x.lin!==li&&!Q.lin&&r.lins.length?`<h2>${esc(x.lin||'Sin línea')}</h2>`:'',ab=Q.abre===x.id,id=` data-id="${esc(x.id)}"`;li=x.lin;return h+`<div class="svR"><button type="button" class="svF" data-sv="abre"${id} aria-expanded="${ab}">${svImg(x)}<span><b>${esc(x.n)}</b>${x.t?`<small>${esc(x.t)}</small>`:''}</span><b>${x.p===''?'Sin precio':plata(x.p)}</b></button>${ab?`<div class="svD"><p>${esc(x.d||'Sin descripción')}</p>${svMas(x,r,plata)}<div class="svA">${Q.fuera?sbot('volver','Volver a ponerlo','btn',id):sbot('edita','Editar','btn g',id)+(r.cot&&enApp_('cotizaciones')?sbot('cot','Hacer cotización','btn',id):'')}</div></div>`:''}</div>`}).join('')}</div>`:`<div class="caja"><p>${Q.q||Q.lin?'No encontramos nada así.':Q.fuera?'No has quitado ninguno.':'Empieza con uno solo: lo que más vendes. Toca «+ Agregar».'}</p></div>`}
  ${r.pags>1?`<div class="pags">${sbot('pag','Anterior','btn g',` data-p="${r.p-1}"${r.p>1?'':' disabled'}`)}<span>${r.p} de ${r.pags}</span>${sbot('pag','Siguiente','btn g',` data-p="${r.p+1}"${r.p<r.pags?'':' disabled'}`)}</div>`:''}${!Q.fuera&&r.fuera?sbot('fuera',`Ver quitados (${r.fuera})`):''}${VOLVER}`;svFotos();msg(t,c||'ok');scrollTo(0,t?0:Q.vio===Q.p?y:0);Q.vio=Q.p}
function vEsrv(x){ESR=x;VISTA='esrv';DE='';cab(x.id?'Editar':'Agregar',x.id?x.n:'Con el nombre ya puedes guardar.');const r=SRR;
  $('main').innerHTML=`<form class="caja" id="fEsrv"><div class="svP">${svImg(x)}<label>Foto<input type="file" id="srvF" accept="image/jpeg,image/png"></label></div><label class="svK"><input type="checkbox" id="srvOk"><span>En la foto no sale nadie, o la persona autorizó. No salen menores de edad.</span></label>${x.foto?sbot('sinfoto','Quitar la foto'):''}<p class="suave">Si no tienes foto, escoge una imagen:</p><div class="svG">${Object.keys(SV_I).map(k=>`<button type="button" data-sv="img" data-v="${k}" aria-pressed="${x.img===k}" aria-label="${SV_N[k]}">${svSvg(k)}</button>`).join('')}</div><input type="hidden" name="img" value="${esc(x.img)}">
  <label>Nombre<input name="n" maxlength="120" autocomplete="off" value="${esc(x.n)}"></label><label>Tipo<select name="t">${opsS(r.tipos,x.t)}</select></label><label>Precio<input name="p" inputmode="decimal" autocomplete="off" value="${esc(numP(x.p))}"></label>${r.costo?`<label>Te cuesta (no sale en tus cotizaciones)<input name="c" inputmode="decimal" autocomplete="off" value="${esc(numP(x.c))}"></label>`:''}<label>Descripción corta<input name="d" maxlength="300" autocomplete="off" value="${esc(x.d)}"></label>
  <details${x.lin||x.cobra||x.med||x.dias?' open':''}><summary>Más datos (si los tienes)</summary><div class="campos"><label>Línea de negocio<input name="lin" maxlength="60" list="srvL" autocomplete="off" value="${esc(x.lin)}"></label><datalist id="srvL">${r.lins.map(l=>`<option value="${esc(l[0])}">`).join('')}</datalist><label>Cómo se cobra<select name="cobra">${opsS(r.cobra,x.cobra)}</select></label><label>Medida<input name="med" maxlength="60" autocomplete="off" value="${esc(x.med)}"></label><label>Días de entrega<input name="dias" maxlength="60" autocomplete="off" value="${esc(x.dias)}"></label></div></details>
  <button class="btn guarda">Guardar</button><span class="msg" id="msg" role="status"></span></form>${x.id?sbot('quita','Quitar de mi lista','btn g',` data-id="${esc(x.id)}"`):''}${VOLVER}`;svFotos();const f=$('fEsrv');f.dataset.ini=JSON.stringify(leeForma(f));scrollTo(0,0)}
/** Una petición a la vez. Al terminar vuelve a la lista. */
async function srvHace(f,t){const B=[...document.querySelectorAll('main button:not(:disabled)')],yo=S.usuario,m=$('msg');B.forEach(x=>x.disabled=true);msg('Un momento…');
  try{const r=await f();if(!S||S.usuario!==yo)return;if(r&&r.op){S.srv=r.op;guardaSes(S)}if(m.isConnected){SRR=null;SRQ.abre='';vSrv(t)}}
  catch(e){if(!S||S.usuario!==yo)return;if(e.sesion)return sinSesion();B.forEach(x=>x.disabled=false);if(m.isConnected){msg(e.message,'mal');m.scrollIntoView({block:'center'})}}}
function srvGuarda(f){if(f.querySelector('.guarda').disabled)return;const v=leeForma(f),x=ESR,a=$('srvF').files[0];if(!v.n)return msg('Escribe el nombre.','mal');if(v.c===numP(x.c))delete v.c;if(a&&!$('srvOk').checked)return msg('Marca que en la foto no sale nadie sin permiso ni menores de edad.','mal');
  srvHace(async()=>{const im=await svFoto(a),r=await pide('srvGuarda',{tok:S.tok,o:{...v,id:x.id||undefined,h:x.h,nid:x.nid}});x.id=r.id;x.h=r.h;if(v.c!==undefined)x.c=v.c;if(im)try{await pide('srvFoto',{tok:S.tok,id:r.id,a:{datos:im.datos,mini:im.mini,ok:true}})}catch(e){if(e.sesion)throw e;throw new Error('Se guardó, pero la foto no: '+e.message)}return r},'Guardado.')}
function srvClic(b){const a=b.dataset.sv,x=SRR&&SRR.L.find(y=>y.id===b.dataset.id);
  if(a==='of')return srvAcepta(b);if(a==='ofno')return $('srvOf').remove();if(a==='lista')return vSrv();
  if(a==='abre'){SRQ.abre=SRQ.abre===b.dataset.id?'':b.dataset.id;return srvPinta()}if(a==='pag'){SRQ.p=+b.dataset.p;SRQ.abre='';return vSrv()}if(a==='lin'){SRQ.lin=svIgual(SRQ.lin)===svIgual(b.dataset.v)?'':b.dataset.v;SRQ.p=1;return vSrv()}if(a==='fuera'||a==='todos'){SRQ={q:'',lin:'',p:1,fuera:a==='fuera',abre:''};SRR=null;return vSrv()}
  if(a==='nuevo')return SRR&&vEsrv({nid:nid(),n:'',t:'',p:'',c:'',d:'',lin:SRQ.lin,cobra:'',med:'',dias:'',img:'caja'});if(a==='edita')return x&&vEsrv(x);
  if(a==='img'){ESR.img=b.dataset.v;$('fEsrv').querySelector('[name=img]').value=b.dataset.v;document.querySelectorAll('.svG button').forEach(y=>y.setAttribute('aria-pressed',y===b));if(!ESR.foto)document.querySelector('.svP .svI').outerHTML=svImg(ESR);return}
  if(a==='sinfoto')return srvHace(()=>pide('srvFoto',{tok:S.tok,id:ESR.id,a:{quitar:true}}),'Foto quitada.');if(a==='quita'){if(confirm('Sale de tu lista. Lo que ya vendiste se conserva y lo puedes volver a poner.'))srvHace(()=>pide('srvQuita',{tok:S.tok,id:b.dataset.id}),'Quitado de tu lista.');return}if(a==='volver')return srvHace(()=>pide('srvQuita',{tok:S.tok,id:b.dataset.id,volver:true}),'Ya está otra vez en tu lista.');
  if(a==='cot'&&x){PRE={s:x.id,v:{trabajo:x.n+(x.d?' · '+x.d:''),valor:numP(x.p)}};DE='catalogo';VISTA='forma';return vForma('cotizaciones')}}
document.addEventListener('click',e=>{const b=e.target.closest('[data-sv]');if(b&&!b.disabled&&S)srvClic(b)});
const svValor=(v,t)=>{if(!v)return;if(t!=='')v.value=v.dataset.sv=t;else{if(v.dataset.sv&&v.value===v.dataset.sv)v.value='';v.dataset.sv=''}};
/** En una venta, cotización, pedido o cita: escoger de la lista, o «Otro». */
function srvSel(f,item,pre){const c=SV_USA[f.dataset.kit],i=c&&f.querySelector(`[name=${c}]`);if(!i||item||!S.srv||!S.srv.length)return;const g=S.srv.length>30;
  i.closest('label').insertAdjacentHTML('beforebegin',`${g?'<label>Buscar en Mis servicios<input type="search" data-svq autocomplete="off"></label>':''}<label>Escoge de Mis servicios<select data-svs>${svOps(S.srv)}</select></label>`);if(pre&&pre.s){f.querySelector('[data-svs]').value=pre.s;const v=f.querySelector('[name=valor]');if(v)v.dataset.sv=v.value}}
document.addEventListener('input',e=>{if(e.target.hasAttribute('data-svq')){const s=e.target.form.querySelector('[data-svs]');s.innerHTML=svOps(S.srv,e.target.value)}});
document.addEventListener('change',e=>{const s=e.target;if(!s.hasAttribute('data-svs'))return;const f=s.form,k=f.dataset.kit,x=S.srv.find(y=>y.id===s.value),i=f.querySelector(`[name=${SV_USA[k]}]`),v=f.querySelector('[name=valor]');if(x){i.value=x.n+(k==='cotizaciones'&&x.d?' · '+x.d:'');svValor(v,numP(x.p))}else{svValor(v,'');i.value='';i.placeholder='Escribe cuál y con qué detalle';i.focus()}});
function srvOfrece(k,v){const t=SV_USA[k]&&(v[SV_USA[k]]||'').trim(),m=$('msg');if(!S.srv||!t||t.length>120||svEsta(S.srv,t)||!m)return;m.insertAdjacentHTML('afterend',`<div class="caja" id="srvOf" data-n="${esc(t)}" data-nid="${nid()}"><p><b>¿Guardar «${esc(t)}» en Mis servicios?</b></p><p class="suave">Así la próxima vez solo lo escoges.</p><label>Precio<input data-ofp inputmode="decimal" autocomplete="off" value="${esc(v.valor||'')}"></label>${sbot('of','Guardarlo','btn')}${sbot('ofno','Ahora no')}<span class="msg" role="status"></span></div>`)}
async function srvAcepta(b){const c=$('srvOf'),m=c.querySelector('.msg'),yo=S.usuario;b.disabled=true;try{const r=await pide('srvGuarda',{tok:S.tok,o:{nid:c.dataset.nid,n:c.dataset.n,p:c.querySelector('[data-ofp]').value.trim()}});if(!S||S.usuario!==yo)return;S.srv=r.op;guardaSes(S);c.innerHTML='<p class="msg ok" role="status">Guardado en Mis servicios.</p>'}catch(e){if(!S||S.usuario!==yo)return;if(e.sesion)return sinSesion();b.disabled=false;m.className='msg mal';m.textContent=e.message}}
const cargando=()=>'<span class="msg" id="msg" role="status">Cargando…</span>'+VOLVER;
async function vClis(t){
  VISTA='clis';DE='';cab('Mis clientes','Primero lo último que pasó.');$('main').innerHTML=cargando();scrollTo(0,0);const yo=S.usuario,m=$('msg');
  try{const r=await pide('clis',{tok:S.tok,q:CLQ.q,p:CLQ.p,que:CLQ.falta?'falta':''});if(!S||S.usuario!==yo||!m.isConnected)return;CLQ.p=r.p;if(miAV()){ponAV({...AV,cli:r.falta||undefined});campana()}clisPinta(r,t)}
  catch(e){if(!S||S.usuario!==yo||!m.isConnected)return;if(e.sesion)return sinSesion();$('main').innerHTML=`<span class="msg" id="msg" role="status"></span><div id="cola">${htmlCola()}</div>${VOLVER}`;msg((t?t+' ':'')+e.message,'mal')}}
function clisPinta(r,t){
  const T=r.tot,n=(x,d)=>`<p><b>${x}</b>${d}</p>`,nu=(T.cot===undefined?'':n(T.cot,'cotizaciones')+n(T.ac,'aceptadas'+(T.pct===undefined?'':` (${T.pct} %)`)))+(T.ven===undefined?'':n(T.ven,'ventas: '+plata(T.tot)));
  $('main').innerHTML=`<span class="msg" id="msg" role="status"></span><div id="cola">${htmlCola()}</div>${cbot('nuevo','Agregar','btn')}${nu?`<div class="nu">${nu}</div>`:''}
  ${r.total>10||CLQ.q?`<form class="caja" id="fCli" role="search"><label>Buscar<input id="cbusca" type="search" maxlength="60" autocomplete="off" value="${esc(CLQ.q)}"></label><button class="btn g">Buscar</button></form>`:''}${r.falta>0||CLQ.falta?`<div class="chips">${cbot('falta',CLQ.falta?'Ver todos':`Te falta terminar (${r.falta})`,'',` aria-pressed="${CLQ.falta}"`)}</div>`:''}
  ${r.L.map(x=>`<div class="grupo"><button type="button" class="mop" data-cl="ver" data-id="${esc(x.id)}"><span>${esc(x.n)}<small>${x.u?CLI_K[x.u.k][1]+' el '+fecha(x.u.f):'Sin historial'}</small></span>${x.debe>0?`<b class="debe">Debe ${plata(x.debe)}</b>`:x.tot>0?`<b>${plata(x.tot)}</b>`:''}</button>${htmlObs(x)}</div>`).join('')||`<div class="caja"><p>${CLQ.q||CLQ.falta?'No encontramos nada así.':'Todavía no tienes clientes. Toca «Agregar».'}</p></div>`}
  ${r.pags>1?`<div class="pags">${cbot('pag','Anterior','btn g',` data-p="${r.p-1}"${r.p>1?'':' disabled'}`)}<span>${r.p} de ${r.pags}</span>${cbot('pag','Siguiente','btn g',` data-p="${r.p+1}"${r.p<r.pags?'':' disabled'}`)}</div>`:''}${VOLVER}`;msg(t,'ok')}
async function vFicha(id,t){
  VISTA='cli';DE='';if(!FIC||FIC.id!==id)FIC={id,n:'Cliente'};cab(FIC.n,'Tu cliente');$('main').innerHTML=cargando();const yo=S.usuario,m=$('msg');
  try{const r=await pide('cli',{tok:S.tok,id});if(S&&S.usuario===yo&&m.isConnected)fichaPinta(r,t)}
  catch(e){if(!S||S.usuario!==yo||!m.isConnected)return;if(e.sesion)return sinSesion();msg((t?t+' ':'')+e.message,'mal')}}
/** Después de anotar desde una ficha. Si el cliente apenas quedó en la lista, cambia su número interno: se busca por nombre. */
async function cliVuelve(id,t){
  if(!id.startsWith('N:'))return vFicha(id,t);const yo=S.usuario,n=FIC&&FIC.n,L=await cliOps(),M=(L||[]).filter(y=>y.n===n),x=M.length===1&&M[0];if(!S||S.usuario!==yo)return;return x?vFicha(x.id,t):vClis(t)}
function fichaPinta(r,t){
  FIC=r;VISTA='cli';DE='';cab(r.n,'Tu cliente');const n=(x,d)=>`<p><b>${x}</b>${d}</p>`;
  const nu=(r.cot===undefined?'':n(r.cot,`cotizaciones, ${r.ac} aceptadas`))+(r.ven===undefined?'':n(r.ven,'ventas')+n(plata(r.tot),'ha comprado'));
  $('main').innerHTML=`<span class="msg" id="msg" role="status"></span><div class="caja"><p>${r.w?esc(r.w):'Sin número'}</p>${htmlObs(r)}${nu?`<div class="nu">${nu}</div>`:''}${r.debe>0?`<p class="debe"><b>Te debe ${plata(r.debe)}</b></p>`:''}
  ${r.puede.includes('cotizaciones')&&enApp_('cotizaciones')?cbot('cot','Hacer cotización','btn'):''}${cbot('msj','Escribirle')}${cbot('edit','Editar datos')}</div><h2>Historial</h2>${r.total>100?`<p class="suave">Aquí salen los últimos 100 de ${r.total}.</p>`:''}
  ${r.H.map(x=>`<div class="caja ancho"><p><b>${CLI_K[x.k][0]}${x.v===''?'':' · '+plata(x.v)}</b></p><p class="suave">${fecha(x.f)}</p>${x.t?`<p class="largo">${esc(x.t)}</p>`:''}${x.e?`<p class="suave">${esc(x.e)}</p>`:''}${x.rid?cbot('mueve','No es de este cliente','lnk',` data-rid="${esc(x.rid)}"`):''}</div>`).join('')||'<div class="caja"><p>Aquí sale lo que le cotices, te compre o agendes.</p></div>'}
  ${r.con.map(c=>`<div class="caja ancho"><p>También anotado como: <b>${esc(c.n)}</b></p>${cbot('sep','Separar','btn g',` data-de="${esc(c.de)}" data-n="${esc(c.n)}"`)}</div>`).join('')}${cbot('quita','Quitar a este cliente')}${VOLVER}`;msg(t,'ok');scrollTo(0,0)}
/** Una sola petición a la vez: los botones quedan quietos hasta que el SOEI responda. */
async function cliHace(f,d,sigue){
  const B=[...document.querySelectorAll('main button:not(:disabled)')],yo=S.usuario,m=$('msg');B.forEach(x=>x.disabled=true);msg('Un momento…');
  try{const r=await pide(f,{tok:S.tok,...d});if(!S||S.usuario!==yo)return;if(CLIOP)CLIOP.v=1;trae(false);if(m.isConnected)sigue(r)}
  catch(e){if(!S||S.usuario!==yo)return;if(e.sesion)return sinSesion();B.forEach(x=>x.disabled=false);if(m.isConnected){msg(e.message,'mal');m.scrollIntoView({block:'center'})}}}
function vEcli(c,de,t){
  ECL={...c,de};VISTA='ecli';DE='';cab(c.id?'Editar datos':'Agregar cliente',c.id?c.n:'');
  $('main').innerHTML=`<form class="caja" id="fEcli"><label>Nombre<input name="nombre" maxlength="120" autocomplete="off" value="${esc(c.n)}"></label><label>Número de celular<input name="whatsapp" type="tel" inputmode="tel" maxlength="30" autocomplete="off" value="${esc(c.w)}"></label><button class="btn">Guardar</button><span class="msg" id="msg" role="status"></span></form>${c.reg?cbot('mas','Más datos'):''}${VOLVER}`;
  const f=$('fEcli');f.dataset.ini=JSON.stringify(leeForma(f));msg(t,'mal');scrollTo(0,0)}
function ecliGuarda(){const f=$('fEcli');if(f.querySelector('button').disabled)return;const v=leeForma(f);cliHace('cliGuarda',{id:ECL.id,nombre:v.nombre,whatsapp:v.whatsapp},r=>fichaPinta(r,'Guardado.'))}
function vCmsg(){
  if(!FIC.w)return vEcli(FIC,'cli','Primero agrega su número para escribirle.');
  const u=FIC.H.find(x=>x.k==='cot'),txt=`Hola, ${FIC.n.split(' ')[0]}. Te escribe ${FIC.neg}.`+(u&&u.e==='Enviada'?` ¿Pudiste ver la cotización${u.t?' de '+u.t:''}?`:'');
  VISTA='cmsg';cab('Escribirle',FIC.n);$('main').innerHTML=`<form class="caja" id="fCmsg"><label>Tu mensaje<textarea name="texto" rows="4" maxlength="600">${esc(txt)}</textarea></label><p class="suave">El SOEI no lee ni guarda tus conversaciones.</p><a class="btn" data-wa target="_blank" rel="noopener noreferrer">Abrir WhatsApp</a><div class="campos" id="wasi" hidden><p><b>¿Lo enviaste?</b></p>${cbot('wsi','Sí, anótalo','btn')}${cbot('wno','No')}</div><span class="msg" id="msg" role="status"></span></form>${VOLVER}`;
  const f=$('fCmsg');f.dataset.nid=nid();f.dataset.ini=JSON.stringify(leeForma(f));waPone();scrollTo(0,0)}
function waPone(){const f=$('fCmsg'),d=FIC.w.replace(/\D/g,'');f.querySelector('[data-wa]').href=`https://wa.me/${d.length===10&&d[0]==='3'?'57':''}${d}?text=${encodeURIComponent(f.querySelector('textarea').value)}`}
// ----- escoger el cliente en un formulario -----
async function cliOps(){
  if(CLIOP&&!CLIOP.v)return CLIOP.L;const yo=S.usuario;
  try{const L=await pide('cliOp',{tok:S.tok});if(!S||S.usuario!==yo)return null;CLIOP={L};cliLlena();return L}catch(e){return S&&S.usuario===yo&&CLIOP?CLIOP.L:null}}
/** La lista cambió con un formulario abierto: se vuelve a llenar. Si lo escogido ya no está, queda su nombre escrito. */
function cliLlena(){
  const f=$('fReg'),sel=f&&f.querySelector('[name=_cli]');if(!sel)return;const L=CLIOP.L,v=sel.value,d=f.dataset,q=f.querySelector('[data-cfil]');f.CL=L;
  if(!v||v==='='||v==='nuevo'||L.some(x=>x.id===v)){sel.innerHTML=opsCli(L,v,d.cli0==='='||v==='='?d.n0:'',q&&q.value);return}
  const i=f.querySelector('[name=cliente]'),lab=document.createElement('label');delete d.qcli;f.querySelector('[data-csel]').remove();i.type='text';i.maxLength=2000;i.autocomplete='off';i.before(lab);lab.append('Cliente',i);waCampo(f,false,v===d.cli0?d.w0:undefined)}
function opsCli(L,v,extra,q){
  const o=(id,t)=>`<option value="${esc(id)}"${id===v?' selected':''}>${esc(t)}</option>`,n={};L.forEach(x=>n[x.n]=(n[x.n]||0)+1);q=(q||'').toLowerCase();
  return o('','Escoge')+(extra?o('=',extra):'')+L.filter(x=>x.id===v||x.n.toLowerCase().includes(q)).map(x=>o(x.id,x.n+(n[x.n]>1&&x.w?' · '+x.w:''))).join('')+o('nuevo','Agregar otro')}
function htmlSel(L,v,extra){return `<div class="campos" data-csel>${L.length>30?'<label>Buscar en la lista<input type="search" data-cfil autocomplete="off"></label>':''}<label>Cliente<select name="_cli">${opsCli(L,v,extra)}</select></label><div class="campos" data-cnew${v==='nuevo'?'':' hidden'}><label>Nombre<input data-cn maxlength="120" autocomplete="off"></label><label>Número de celular<input name="_cliw" type="tel" inputmode="tel" maxlength="20" autocomplete="off"></label><p class="suave">Si no lo tienes, lo agregas después.</p></div></div>`}
const waCampo=(f,oculta,v)=>{const w=f.querySelector('[name=whatsapp]');if(!w)return;if(v!==undefined)w.value=v;w.closest('label').hidden=oculta};
/** Cambia el texto «Cliente» por la lista. Mientras carga, sin internet o si ya escribió algo, queda como siempre. */
async function cliSel(f,item,pre){
  const i=f.querySelector('input[name=cliente]');if(!S.clis||!i||f.dataset.kit==='clientes')return;const t0=i.value,L=await cliOps();if(!L||!f.isConnected||i.value!==t0)return;
  const w=f.querySelector('[name=whatsapp]'),w0=item&&w?w.value:'',q=f.dataset.qcli;let v='',cli0='';
  if(q&&(q==='nuevo'||L.some(x=>x.id===q)))v=q;else if(t0){let M=L.filter(x=>x.n===t0);if(M.length>1&&w0)M=M.filter(x=>x.w===w0.replace(/\D/g,'').slice(-4));v=M.length===1?M[0].id:'='}
  if(item)cli0=v;f.CL=L;Object.assign(f.dataset,{cli0,n0:t0,w0});
  const lab=i.closest('label');i.type='hidden';lab.replaceWith(i);i.insertAdjacentHTML('afterend',htmlSel(L,v,v==='='?t0:''));
  if(v==='nuevo'){f.querySelector('[data-cn]').value=t0;f.querySelector('[name=_cliw]').value=f.dataset.qcliw||''}
  if(v&&v!=='=')waCampo(f,true,v===cli0?undefined:'');
  const antes=JSON.parse(f.dataset.ini);f.dataset.ini=JSON.stringify(Object.fromEntries(Object.entries(leeForma(f)).map(([k,x])=>[k,k==='cliente'||!(k in antes)||k==='whatsapp'&&!x?x:antes[k]])))}
function cliCambia(f){
  const v=f.querySelector('[name=_cli]').value,i=f.querySelector('[name=cliente]'),cn=f.querySelector('[data-cn]'),d=f.dataset;f.querySelector('[data-cnew]').hidden=v!=='nuevo';if(!i)return;
  const x=(f.CL||[]).find(y=>y.id===v),igual=v===d.cli0||v==='=';
  i.value=v==='nuevo'?cn.value.trim():igual?v?d.n0:'':x?x.n:'';
  waCampo(f,!!v&&v!=='=',v!=='nuevo'&&igual?d.w0:'')}
/** Saca de lo escrito qué cliente se escogió. «cli» solo va si se escogió algo. */
function cliDe(f,v){
  const s=v._cli,w=v._cliw,d=f.dataset,q=d.qcli&&v.cliente===d.qn?{cli:d.qcli,cliw:d.qcliw||undefined}:{};delete v._cli;delete v._cliw;
  if(s===undefined)return q;if(s==='nuevo')return v.cliente?{cli:s,cliw:w||undefined}:w?{error:'Escribe el nombre del cliente.'}:{};
  return s===d.cli0||s==='='?q:s?{cli:s}:{}}
// ----- pasar un registro a otro cliente -----
async function vCmov(rid){
  VISTA='cmov';cab('¿De quién es?',FIC.n);$('main').innerHTML=cargando();const yo=S.usuario,m=$('msg'),L=await cliOps();if(!S||S.usuario!==yo||!m.isConnected)return;
  if(!L)return msg('No se pudo traer tu lista. Revisa tu internet e intenta de nuevo.','mal');const O=L.filter(x=>x.id!==FIC.id);
  $('main').innerHTML=`<form class="caja" id="fCmov">${htmlSel(O,'','')}<button class="btn">Pasarlo</button><span class="msg" id="msg" role="status"></span></form>${VOLVER}`;
  const f=$('fCmov');f.CL=O;f.dataset.rid=rid;f.dataset.ini=JSON.stringify(leeForma(f));scrollTo(0,0)}
function cmovGuarda(f){
  if(f.querySelector('button.btn').disabled)return;const v=leeForma(f),n=f.querySelector('[data-cn]').value.trim();if(!v._cli)return msg('Escoge un cliente.','mal');if(v._cli==='nuevo'&&!n)return msg('Escribe el nombre.','mal');
  cliHace('cliMueve',{id:FIC.id,rid:f.dataset.rid,...(v._cli==='nuevo'?{nombre:n,whatsapp:v._cliw}:{a:v._cli})},r=>r?fichaPinta(r,'Listo. Ya lo pasamos.'):vClis('Listo. Ya lo pasamos.'))}
function cliClic(b){
  const a=b.dataset.cl,id=b.dataset.id,enLista=VISTA==='clis';
  if(a==='ver')return vFicha(id);if(a==='pag'){CLQ.p=+b.dataset.p;return vClis()}if(a==='falta'){CLQ.falta=!CLQ.falta;CLQ.p=1;return vClis()}if(a==='faltan')return cliFaltan();
  if(a==='nuevo')return vEcli({n:'',w:''},'clis');if(a==='num')return enLista?vEcli({id,n:b.dataset.n,w:''},'clis'):vEcli(FIC,'cli');
  if(a==='si'||a==='no')return cliHace('cliDecide',{id,con:b.dataset.con,si:a==='si'},r=>enLista?vClis('Listo.'):fichaPinta(r,'Listo.'));
  if(a==='edit')return vEcli(FIC,'cli');
  if(a==='mas'){if(sucio()&&!confirm('Tienes algo escrito sin guardar. ¿Seguir y perderlo?'))return;DC=FIC.id;return vEditar({kit:'clientes',id:ECL.reg.id,h:ECL.reg.h,v:ECL.reg.v})}
  if(a==='cot'){PRE={id:FIC.id,n:FIC.n};DC=FIC.id;VISTA='forma';return vForma('cotizaciones')}
  if(a==='msj')return vCmsg();if(a==='wno')return fichaPinta(FIC);
  if(a==='wsi')return cliHace('cliMsj',{id:FIC.id,nid:$('fCmsg').dataset.nid},r=>fichaPinta(r,'Anotado.'));
  if(a==='mueve')return vCmov(b.dataset.rid);
  if(a==='sep'){if(confirm(`¿Separar «${b.dataset.n}»? Queda como otro cliente.`))cliHace('cliSepara',{id:FIC.id,de:b.dataset.de},r=>fichaPinta(r,'Separado.'));return}
  if(a==='quita'){if(confirm('Sale de tu lista. Sus ventas y cotizaciones se quedan en tus cuentas. Lo puedes recuperar 30 días en «Lo último que guardé».'))cliHace('cliQuita',{id:FIC.id},()=>vClis('Quitado.'))}}
document.addEventListener('change',e=>{if(e.target.name==='_cli')cliCambia(e.target.form)});
document.addEventListener('input',e=>{const x=e.target,f=x.form;if(!f)return;if(f.id==='fCmsg')return waPone();
  if(x.hasAttribute('data-cn')){const i=f.querySelector('[name=cliente]');if(i)i.value=x.value.trim()}
  if(x.hasAttribute('data-cfil')){const s=f.querySelector('[name=_cli]');s.innerHTML=opsCli(f.CL,s.value,f.dataset.cli0==='='||s.value==='='?f.dataset.n0:'',x.value)}});
// ----- campanita (tarea 42): junta lo que ya calcula el SOEI. Uno por asunto, máximo 5, y se va cuando se resuelve. -----
const K_VIO=()=>'soei-app-vio'+(S.menu?'-m':'')+'|'+S.usuario,misKits=()=>S.menu?S.menu.vender.concat(S.menu.negocio).filter((x,i,a)=>!S.clis||a.findIndex(y=>y[0]===x[0])===i):S.kits.filter(k=>!['insumos',...NO_DIA].includes(k.id)).map(k=>[k.id,k.n]);
function avisos(){
  if(!S)return [];const a=miAV(),p=a&&a.paso||{},M=diaMas(1);let vio=lee(K_VIO(),null);if(!vio){vio=misKits().map(x=>x[0]);pon(K_VIO(),vio)}
  const L=(a&&a.av||[]).filter(x=>x.k!=='cita'||x.f===hoy()||x.f===M).map(x=>x.k==='cita'?{...x,g:x.f===hoy()?2:5,id:'cita|'+x.f,t:(x.f===hoy()?'Hoy tienes ':'Mañana tienes ')+x.t}:{...x,id:x.k});
  if(p.k==='rev'&&!mia().some(x=>x.f==='revision'))L.push({g:4,id:'rev',t:'Cuéntanos cómo te fue esta semana',d:'Son tres preguntas cortas'});
  else if(p.k==='fal')L.push({g:7,id:'paso',t:p.t,d:'Tu siguiente paso'});else if(a&&a.q&&!guiaYa())L.push({g:7,id:'q',t:a.q.t,d:'Una pregunta corta'});
  if(a&&a.pin&&!guiaYa()){const F=a.pin.falta.filter(q=>!enCola(q.id)),q=a.pin.q&&!enCola(a.pin.q.id)?a.pin.q:null;if(F.length||q)L.push({g:7,id:'q',t:F.length?plural(F.length,'respuesta a medias','respuestas a medias'):q.t,d:F.length?'Te falta terminar':'Una pregunta corta'})}
  if(S.doc&&a&&a.doc)L.push({g:6,id:'docs',t:'Tu documento está listo',d:'Míralo y dinos si te gusta'});
  if(S.vta&&a&&a.vta)L.push({g:7,id:'vtas',t:'Te falta terminar: '+plural(a.vta,'venta','ventas'),d:'Mis ventas'});
  if(S.clis&&a&&a.cli)L.push({g:7,id:'clis',t:'Te falta terminar: '+plural(a.cli,'cliente','clientes'),d:'Mis clientes'});
  misKits().filter(x=>!vio.includes(x[0])).forEach(x=>L.push({g:8,id:'kit|'+x[0],t:'Herramienta nueva: '+x[1],d:'Tócala para conocerla'}));
  return L.sort((x,y)=>x.g-y.g)}
function campana(){const c=$('camp'),n=$('campN');c.hidden=!S;if(!S)return;const L=avisos().length;n.hidden=!L;n.textContent=L>9?'9+':L;c.setAttribute('aria-label',L?'Avisos: '+L:'Avisos: estás al día')}
function vAvisos(){
  VISTA='avisos';DE='';cab('Avisos','Lo que espera por ti.');const L=avisos(),a=miAV();
  $('main').innerHTML=`<span class="msg" id="msg" role="status"></span>${a&&a.viejo?'<p class="suave">Sin conexión. Puede faltar algo nuevo.</p>':''}${L.slice(0,5).map(x=>`<button type="button" class="mop" data-avi="${esc(x.id)}"><span>${esc(x.t)}<small>${esc(x.d)}</small></span></button>`).join('')||'<div class="caja"><p><b>Estás al día.</b></p><p class="suave">Cuando haya algo por hacer, sale aquí.</p></div>'}${L.length>5?`<p class="suave">Hay ${L.length-5} más. Salen cuando resuelvas estos.</p>`:''}${VOLVER}`;scrollTo(0,0)}
function aKit(k){if(k==='mensajes')return vMsj();if(k==='calendario')return vCal();if(enApp_(k)){LIS=null;return vLista(k)}return navigator.onLine===false?msg('Esto se abre en el sitio y necesita internet.','mal'):abreSitio()}
function avisoVa(id){const [a,k]=id.split('|'),x=avisos().find(y=>y.id===id);if(!x)return vAvisos();
  if(a==='clis')return cliFaltan();if(a==='vtas')return vVtas({f:'falta',q:'',p:1});if(a==='docs')return vDocs();if(a==='rev')return vRev();if(a==='q'){if(PH&&PH.luego)PH=null;vInicio();const e=pin()&&$('falta')||$('preg');return e&&e.scrollIntoView({block:'center'})}
  if(a==='paso'){const p=AV.paso;return !p.r&&enApp_(p.kit)?vForma(p.kit):aKit('')}
  if(a==='kit'){pon(K_VIO(),lee(K_VIO(),[]).concat(k));campana();return aKit(k)}return aKit(x.ir)}
// ----- calendario y mensajes dentro de la app (tarea 42, partes 2 y 3) -----
let CALD=null,CALP=1,MSJ=null,MSJN=8,MSJU='';
async function vCal(){VISTA='calendario';DE='';CALP=1;cab('Calendario','Los próximos 30 días y lo atrasado.');$('main').innerHTML='<span class="msg" id="msg" role="status">Cargando…</span>'+VOLVER;const yo=S.usuario;
  try{const r=await pide('calendario',{tok:S.tok});if(!S||S.usuario!==yo||VISTA!=='calendario')return;CALD=r;calPinta()}catch(e){if(e.sesion)return sinSesion();if(VISTA==='calendario')msg(e.message,'mal')}}
function calPinta(){const L=CALD.L,n=Math.max(1,Math.ceil(L.length/8));let u='';CALP=Math.min(n,Math.max(1,CALP));
  $('main').innerHTML=`<span class="msg" id="msg" role="status"></span>${L.slice((CALP-1)*8,CALP*8).map(x=>{const g=x.tarde?'Atrasado':dia(x.f),h=g===u?'':`<h2>${esc(g)}</h2>`;u=g;return h+`<button type="button" class="mop" data-ck="${esc(x.k)}"><span>${esc((x.h?x.h+' · ':'')+x.t)}<small>${esc([x.tipo,x.tarde&&dia(x.f),x.d].filter(Boolean).join(' · '))}</small></span></button>`}).join('')||'<div class="caja"><p><b>No tienes nada en los próximos 30 días.</b></p><p class="suave">Aquí salen tus citas, entregas, cobros y seguimientos cuando les pones fecha.</p></div>'}
  ${n>1?`<div class="pags"><button type="button" class="btn g" data-cp="${CALP-1}"${CALP>1?'':' disabled'}>Anterior</button><span>${CALP} de ${n}</span><button type="button" class="btn g" data-cp="${CALP+1}"${CALP<n?'':' disabled'}>Siguiente</button></div>`:''}${VOLVER}`;scrollTo(0,0)}
async function vMsj(){VISTA='mensajes';DE='';MSJN=8;cab('Mensajes con Daniel','Solo los ven tú y Daniel.');$('main').innerHTML='<span class="msg" id="msg" role="status">Cargando…</span>'+VOLVER;const yo=S.usuario;
  try{const r=await pide('mensajes',{tok:S.tok});if(!S||S.usuario!==yo||VISTA!=='mensajes')return;MSJ=r;MSJU='';msjPinta();if(miAV()&&AV.paso.k==='mensajes'||avisos().some(x=>x.id==='mensajes'))trae(false)}catch(e){if(e.sesion)return sinSesion();if(VISTA==='mensajes')msg(e.message,'mal')}}
function msjPinta(t){const L=MSJ.lista,x=$('fMsj')?$('fMsj').texto.value:'';
  $('main').innerHTML=`${L.length>MSJN?'<button type="button" class="btn g" id="msjMas">Ver anteriores</button>':''}${L.slice(-MSJN).map(m=>`<div class="caja${m.mio?' mio':''}"><p><b>${esc(m.mio?'Tú':m.quien)}</b> <span class="suave">${esc(m.f)}</span></p><p class="largo">${esc(m.t)}</p></div>`).join('')||'<div class="caja"><p>Todavía no hay mensajes. Escríbele a Daniel lo que necesites.</p></div>'}
  <form class="caja" id="fMsj"><label>Tu mensaje<textarea name="texto" rows="3" maxlength="1500"></textarea></label><p class="suave">No escribas contraseñas ni datos de tus clientes.</p><button class="btn">Enviar</button><span class="msg" id="msg" role="status"></span></form>${VOLVER}`;
  const f=$('fMsj');f.dataset.ini=JSON.stringify(leeForma(f));if(x&&!t)f.texto.value=x;if(t){msg(t,'ok');$('msg').scrollIntoView({block:'center'})}else if(!x)f.scrollIntoView({block:'end'})}
/** Sin internet no se envía ni se pierde: el texto queda escrito. El número evita que un reintento salga dos veces. */
async function msjManda(f){const t=f.texto.value.trim(),b=f.querySelector('button.btn');if(b.disabled)return;if(!t)return msg('Escribe el mensaje.','mal');b.disabled=true;msg('Enviando…');const yo=S.usuario,k=MSJU&&MSJU.t===t?MSJU:MSJU={t,n:nid()};
  try{const r=await pide('mensaje',{tok:S.tok,t,nid:k.n});if(!S||S.usuario!==yo)return;MSJ=r;MSJU='';if(f.isConnected)msjPinta('Enviado. Daniel te responde por aquí.')}
  catch(e){if(e.sesion)return sinSesion();if(f.isConnected){b.disabled=false;msg(e.message+(e.red?' Tu mensaje sigue aquí: intenta otra vez.':''),'mal')}}}
const PANT=['Inicio','Anotar','Lo último que guardé','Mi cuenta','El sitio completo','Otra'];
function vProblema(){
  VISTA='problema';cab('Tengo un problema','Le llega a Daniel.');
  $('main').innerHTML=`<form class="caja" id="fProb"><label>¿En qué pantalla?<select name="pantalla">${PANT.map(x=>`<option>${x}</option>`).join('')}</select></label><label>¿Qué pasó?<input name="texto" maxlength="400" autocomplete="off" required></label><p class="suave">No escribas contraseñas ni datos de tus clientes.</p><button class="btn">Enviar</button><span class="msg" id="msg" role="status"></span></form>${VOLVER}`;
  const f=$('fProb');f.dataset.ini=JSON.stringify(leeForma(f));scrollTo(0,0)}
async function problema(f){const v=leeForma(f),b=f.querySelector('button.btn');if(b.disabled)return;if(v.texto.length<5)return msg('Cuéntanos qué pasó, en una frase.','mal');b.disabled=true;msg('Enviando…');const yo=S.usuario;
  try{const r=await manda('problema',v,'Tu problema');if(!r||!S||S.usuario!==yo)return;if(f.isConnected)vInicio(r.g,'ok')}catch(e){if(f.isConnected){b.disabled=false;msg(e.message,'mal')}}}
addEventListener('beforeinstallprompt',e=>{e.preventDefault();INSTALA=e;if(VISTA==='inicio')repinta();else if(VISTA==='entrar'&&!$('usuario').value&&!$('clave').value)vEntrar()});
addEventListener('online',()=>enviar());
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&S){refrescar();if(Date.now()-VIO>VISITA)entrada();else{enviar();if(FUERA||!AV||Date.now()-AV.h>6e5){FUERA=false;trae(false)}}}});
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
if(S&&S.tok&&S.kits){vInicio();refrescar();entrada()}else{S=null;vEntrar()}
