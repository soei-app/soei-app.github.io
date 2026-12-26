'use strict';
// SOEI · app instalable (P5). Aquí no van claves ni datos de empresas: todo se pide al SOEI con la sesión de cada persona.
const SITIO='https://script.google.com/macros/s/AKfycbwR1l_eDUrDcr47mlDynJInl90Gm9SIZTMTJwd6YYT71vS-3_ID93mJNGb9VUCYBnokJQ/exec';
const API=window.SOEI_API||SITIO,$=i=>document.getElementById(i);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const lee=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))||d}catch(e){return d}},pon=(k,v)=>{try{v==null?localStorage.removeItem(k):localStorage.setItem(k,JSON.stringify(v));return true}catch(e){return false}};
const K_SES='soei-app-ses',K_COLA='soei-app-cola';
const TITULO={ventas:'Una venta',gastos:'Un gasto',clientes:'Un cliente',agenda:'Una cita',encargos:'Un pedido',cotizaciones:'Una cotización'};
let S=lee(K_SES,null),INSTALA=null,ENVIANDO=false,VISTA='';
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
function cab(t,s){$('tit').textContent=t;$('sub').textContent=s||'';$('salir').hidden=!S}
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
const htmlCorreo=()=>S.sinCorreo&&Date.now()-lee(K_NO(),0)>7*864e5?'<div class="caja"><p><b>Agrega tu correo</b></p><p class="suave">Si olvidas tu contraseña, te enviamos un código y entras sin esperar a nadie.</p><button type="button" class="btn" id="bCorreo">Agregar mi correo</button><button type="button" class="btn g" id="bCorreoNo">Ahora no</button></div>':'';
function vCorreo(t){
  VISTA='correo';cab('Agrega tu correo',t?'Escribe el código que te llegó.':'Para que puedas recuperar tu contraseña.');
  $('main').innerHTML=t?`<form class="caja" id="fConfirma"><p>${esc(t)}</p>${F_COD}<button class="btn">Confirmar mi correo</button>${F_MSG}<button type="button" class="btn g" id="bCorreo">Cambiar el correo</button>${F_VOL}`
  :`<form class="caja" id="fCorreo"><label>Tu correo<input id="mail" type="email" autocomplete="email" maxlength="120" required></label><label>Tu contraseña actual<input id="clave" type="password" autocomplete="current-password" maxlength="200" required></label><button class="btn">Enviarme un código</button>${F_MSG}${F_VOL}`;
}
function dentro(r){if(r.cambiar)return vCambiar(r.ticket);guardaSes(r);vInicio();enviar()}
function sinSesion(){if(S)pon(K_SES,null);S=null;vEntrar('Tu sesión terminó. Entra de nuevo.')}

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
function vInicio(t,c){
  VISTA='inicio';cab(S.negocio||'Tu negocio','Hola, '+(S.nombre||'')+'. ¿Qué vas a registrar?');
  $('main').innerHTML=`<span class="msg" id="msg" role="status"></span><div id="cola">${htmlCola()}</div>${htmlCorreo()}
  ${S.kits.length?`<div class="rejilla">${S.kits.map(k=>`<button type="button" class="btn" data-kit="${esc(k.id)}">${esc(TITULO[k.id]||k.n)}</button>`).join('')}</div>`:'<div class="caja"><p>Todavía no tienes herramientas para registrar desde aquí. Entra al sitio completo.</p></div>'}
  <a class="btn g" href="${esc(SITIO)}" target="_blank" rel="noopener noreferrer">Abrir el sitio completo</a>${htmlInstalar()}`;
  msg(t,c);
}
function pintaCola(){const b=$('cola');if(b&&VISTA==='inicio')b.innerHTML=htmlCola()}

// ----- registrar -----
function vForma(kit,item,t){
  const k=S.kits.find(x=>x.id===kit);if(!k)return vInicio();
  VISTA='forma';cab(TITULO[kit]||k.n,'Llena lo que tengas a la mano.');
  const v=item?item.v:(['ventas','gastos','cotizaciones'].includes(kit)?{fecha:hoy()}:{});
  const uno=c=>{const x=v[c[0]]==null?'':v[c[0]];if(c[2].startsWith('select:'))return `<label>${esc(c[1])}<select name="${esc(c[0])}"><option value=""></option>${c[2].slice(7).split('|').map(o=>`<option${o===x?' selected':''}>${esc(o)}</option>`).join('')}</select></label>`;
    return `<label>${esc(c[1])}<input name="${esc(c[0])}" type="${c[2]==='number'?'text':esc(c[2])}" value="${esc(x)}"${c[2]==='number'?' inputmode="decimal"':''} maxlength="2000" autocomplete="off"></label>`};
  $('main').innerHTML=`<form class="caja" id="fReg"><div class="campos">${k.campos.slice(0,5).map(uno).join('')}</div>${k.campos.length>5?`<details${item?' open':''}><summary>Más datos (si los tienes)</summary><div class="campos">${k.campos.slice(5).map(uno).join('')}</div></details>`:''}
  <button class="btn">Guardar</button><span class="msg" id="msg" role="status"></span></form><button type="button" class="btn g" id="bVolver">Volver</button>`;
  const f=$('fReg');f.dataset.kit=kit;f.dataset.nid=item?item.nid:nid();f.dataset.ini=JSON.stringify(leeForma(f));if(item)msg(item.error,'mal');else msg(t,'ok');scrollTo(0,0);
}
const leeForma=f=>{const o={};f.querySelectorAll('[name]').forEach(i=>o[i.name]=i.value.trim());return o};
const sacaCola=n=>pon(K_COLA,cola().filter(x=>x.nid!==n));
async function guardar(f){
  const v=leeForma(f),kit=f.dataset.kit,n=f.dataset.nid,b=f.querySelector('button.btn');
  if(!Object.keys(v).some(c=>v[c]&&c!=='fecha'))return msg('Escribe al menos un dato antes de guardar.','mal');
  b.disabled=true;msg('Guardando…');
  // Primero queda en el celular: si se cae la conexión o se cierra la app, no se pierde.
  const enCel=pon(K_COLA,cola().filter(x=>x.nid!==n).concat({u:S.usuario,kit,v,nid:n,enviando:Date.now()}));
  try{await pide('guardar',{tok:S.tok,kit,v,nid:n});sacaCola(n);if(f.isConnected)vForma(kit,null,'Guardado. Puedes registrar otro.')}
  catch(e){
    if((e.red||e.sesion)&&enCel){pon(K_COLA,cola().map(x=>x.nid===n?{u:x.u,kit:x.kit,v:x.v,nid:x.nid}:x));if(e.sesion)return sinSesion();if(f.isConnected)vInicio('Quedó guardado en este celular. Se envía cuando vuelva la conexión.','ok');return}
    sacaCola(n);b.disabled=false;if(f.isConnected)msg(e.message,'mal');
  }
}
async function enviar(){
  if(ENVIANDO||!S)return;ENVIANDO=true;const yo=S.usuario;
  try{for(const x of mia()){
    if(x.error||Date.now()-(x.enviando||0)<45000)continue;if(!S||S.usuario!==yo)break;
    try{await pide('guardar',{tok:S.tok,kit:x.kit,v:x.v,nid:x.nid});sacaCola(x.nid)}
    catch(e){if(e.sesion){sinSesion();break}if(e.red)break;pon(K_COLA,cola().map(y=>y.nid===x.nid?{...y,error:e.message}:y))}
    pintaCola();
  }}finally{ENVIANDO=false;pintaCola()}
}
async function refrescar(){
  if(!S)return;const yo=S.usuario;
  try{const r=await pide('inicio',{tok:S.tok});if(!S||S.usuario!==yo)return;const cambio=JSON.stringify(r)!==JSON.stringify(S);guardaSes(r);if(cambio&&VISTA==='inicio')vInicio()}
  catch(e){if(e.sesion&&VISTA!=='forma')sinSesion();else if(!e.red&&!e.sesion&&VISTA==='inicio')msg(e.message,'mal')}
}

document.addEventListener('submit',async e=>{
  e.preventDefault();const f=e.target,b=f.querySelector('button.btn');
  if(f.id==='fReg')return guardar(f);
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
document.addEventListener('click',async e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.dataset.kit)return vForma(b.dataset.kit);
  if(b.id==='bOlvide')return vOlvide(($('usuario')||{}).value||(($('fCodigo')||{dataset:{}}).dataset.u));
  if(b.id==='bCorreo')return vCorreo();if(b.id==='bCorreoNo'){pon(K_NO(),Date.now());return vInicio()}
  if(b.id==='bVolver'&&!S)return vEntrar();
  if(b.id==='bVolver'){const f=$('fReg');if(f&&JSON.stringify(leeForma(f))!==f.dataset.ini&&!confirm('Tienes algo escrito sin guardar. ¿Volver y perderlo?'))return;return vInicio()}
  if(b.id==='bEnviar'){b.disabled=true;await enviar();const q=mia().filter(x=>!x.error).length;if(VISTA==='inicio')msg(q?'Todavía no se pudo enviar. Quedan guardados aquí.':'Listo, todo enviado.',q?'mal':'ok');return}
  if(b.dataset.corrige){const x=mia().find(y=>y.nid===b.dataset.corrige);if(x)vForma(x.kit,x);return}
  if(b.dataset.quita){if(confirm('¿Borrar este registro del celular? No se ha enviado.')){sacaCola(b.dataset.quita);pintaCola()}return}
  if(b.id==='bInstala'&&INSTALA){const i=INSTALA;INSTALA=null;i.prompt();b.closest('.caja').remove();return}
  if(b.id==='salir'){if(mia().length&&!confirm('Tienes registros sin enviar. Se quedan en este celular y se envían cuando vuelvas a entrar. ¿Salir?'))return;const t=S&&S.tok;pon(K_SES,null);S=null;vEntrar();if(t)pide('salir',{tok:t}).catch(()=>{})}
});
addEventListener('beforeinstallprompt',e=>{e.preventDefault();INSTALA=e;if(VISTA==='inicio')vInicio();else if(VISTA==='entrar'&&!$('usuario').value&&!$('clave').value)vEntrar()});
addEventListener('online',()=>enviar());
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&S){enviar();refrescar()}});
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
if(S&&S.tok&&S.kits){vInicio();refrescar();enviar()}else{S=null;vEntrar()}
