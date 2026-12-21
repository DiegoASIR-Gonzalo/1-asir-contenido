'use strict';

// Las conexiones confirmadas se guardan en la partida. El cable que se está
// arrastrando y los efectos de cámara son transitorios.
let pulsoRed = null, puntaRed = null;
const siguienteOrden = () => caso.consultas[part().log.length];
const tareaRed = () => caso.acciones[part().hechos.length];
const tomaY = i => 45 + i * 55;
const esMuelle = () => escenario.id === 'rutas';

function abrirTablero(i) {
  turn++;
  finishText();
  index = i;
  caso = casos[i];
  pulsoRed = puntaRed = null;
  const p = part();
  if (!saved(caso)) {
    juego.ultimo = caso.id;
    p.iniciado = true;
    p.fase = 'pc';
  }
  $('number').textContent = 'NIVEL ' + escenario.numero + ' · ' + (esMuelle() ? 'CENTRAL' : 'PUERTO');
  $('aula').textContent = escenario.nombre;
  $('place').title = 'Volver a la ciudad';
  $('choose').value = i;
  for (const [j,n] of casos.entries()) $('choose').options[j+1].disabled = bloqueado(n);
  $('tablero').classList.toggle('armario', !esMuelle());
  scene('tablero');
  guardar();
  refrescarRed();
  $('tablero').scrollTop = 0;
  animarTablero();
}
$('volverCiudad').onclick = () => navigate(-1);
$('profeRed').onclick = () => {
  const orden = siguienteOrden(), tarea = orden || tareaRed();
  abrir('El profesor');
  pieza(paper,'small',caso.nombre);
  if (!tarea) {
    pieza(paper,'p',caso.resumen);
    return;
  }
  part().ayudas++;
  guardar();
  pieza(paper,'p',tarea.texto);
  pieza(paper,'p',tarea.pista,'evidence');
  boton(paper,'Ver la solución explicada',e=>{
    e.currentTarget.hidden = true;
    pieza(paper,'pre',orden ? orden.comandos[0] : tarea.opciones[tarea.ok]);
    pieza(paper,'p',orden ? orden.explicacion : tarea.razon);
    if (orden) boton(paper,'Copiar en la terminal',()=>{
      sheet.close();
      const input=$('ordenRed');
      input.value=orden.comandos[0];
      input.focus();
    },'action');
  });
  boton(paper,'Seguir por mi cuenta',()=>sheet.close(),'link');
};
function lanzarConsulta(valor) {
  const q = siguienteOrden(), p = part();
  if (!valor.trim() || !q) return;
  const orden = valor.trim();
  const cmd = q.comandos.find(c=>redCiudad.acepta(orden,[c],caso.so==='debian'));
  if (!cmd) {
    anotarFallo(p,q.texto,orden,q.pista,'orden');
    fx('bad');
    $('avisoRed').textContent = 'Esa orden no da el dato que buscamos. '+q.pista;
    $('ordenRed').select();
    return;
  }
  p.hist.push(cmd);
  p.log.push(q.salida);
  p.draft='';
  apuntar(cmd+' · '+q.explicacion);
  guardar();
  fx('boot');
  refrescarRed();
  $('ordenRed')?.focus({preventScroll:true});
}

function probarToma(i) {
  if (pulsoRed || siguienteOrden() || !tareaRed() || phase!=='tablero') return;
  const a=tareaRed(), p=part(), acierto=i===a.ok;
  puntaRed=null;
  const msg = acierto ? a.razon : a.tipo==='ruta'
    ? 'Revisa la ruta elegida. '+a.pista : a.pista;
  if (!acierto) anotarFallo(p,a.texto,a.opciones[i],msg);
  else {
    p.hechos.push(i);
    apuntar(a.razon);
    if (!tareaRed()) p.fase='finish';
    guardar();
  }
  pulsoRed={inicio:t, i, acierto, a, msg, fila:p.hechos.length-Number(acierto), duracion:a.tipo==='ruta' || a.tipo==='sello' ? .92 : .48};
  fx(a.tipo==='cable'?'click':'slide');
  $('avisoRed').textContent=acierto?'Comprobando…':'Revisando el enlace…';
  for (const b of $('tablero').querySelectorAll('[data-toma]')) b.disabled=true;
  if(quiet) resolverPulso();
}
function resolverPulso() {
  const {acierto,msg}=pulsoRed;
  pulsoRed=null;
  fx(acierto ? saved(caso)?'finish':'ok' : 'bad');
  refrescarRed(msg, !acierto);
}

function mandoRed(box, i, titulo, clase) {
  const b=boton(box,titulo,()=>probarToma(i),clase);
  b.dataset.toma=i;
  b.setAttribute('aria-label',tareaRed().opciones[i]);
  if(box===$('mandos')) b.style.top=tomaY(i)/2+'%';
  return b;
}
// Se puede arrastrar la dirección al sobre, o seleccionarla y confirmar con teclado.
function prepararSellos(lateral,mandos,botones) {
  let elegido = -1;
  const confirmar = boton(lateral,'Confirmar IP',()=>probarToma(elegido),'action sellarRed');
  confirmar.disabled=true;
  const seleccionar = i => {
    elegido=i;
    botones.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
    confirmar.disabled=false;
  };
  botones.forEach((b,i)=>{
    b.setAttribute('aria-pressed','false');
    b.onclick=()=>seleccionar(i);
    b.draggable=true;
    b.ondragstart=e=>{
      e.dataTransfer.setData('text/plain',b.textContent);
      seleccionar(i);
      mandos.classList.add('recibirSello');
    };
    b.ondragend=()=>mandos.classList.remove('recibirSello');
  });
  mandos.ondragover=e=>{if(mandos.classList.contains('recibirSello')) e.preventDefault();};
  mandos.ondrop=e=>{
    e.preventDefault();
    if(elegido>=0 && mandos.classList.contains('recibirSello')) {
      mandos.classList.remove('recibirSello');
      probarToma(elegido);
    }
  };
}
function prepararCable(fila) {
  const clavija=boton($('mandos'),'↔',()=>{
    $('avisoRed').textContent='Puedes arrastrar desde aquí o pulsar directamente una de las tres tomas.';
  },'clavija');
  clavija.style.top=tomaY(fila)/2+'%';
  clavija.setAttribute('aria-label','Arrastrar el cable a una toma');
  const posicion=e=>{
    const rect=$('maqueta').getBoundingClientRect();
    return {x:(e.clientX-rect.left)*432/rect.width,y:(e.clientY-rect.top)*200/rect.height};
  };
  clavija.onpointerdown=e=>{
    clavija.setPointerCapture(e.pointerId);
    puntaRed=posicion(e);
    fx('click');
  };
  clavija.onpointermove=e=>{if(puntaRed) puntaRed=posicion(e);};
  clavija.onpointercancel=()=>{puntaRed=null;};
  clavija.onpointerup=e=>{
    if(!puntaRed) return;
    const {x,y}=posicion(e);
    puntaRed=null;
    const i=round((y-45)/55);
    if (x>292 && x<432 && i>=0 && i<3 && Math.abs(y-tomaY(i))<25) probarToma(i);
  };
}
function refrescarRed(mensaje='',error=false) {
  const p=part(), q=siguienteOrden(), a=tareaRed();
  const lateral=$('encargo'), mandos=$('mandos'), consola=$('consola');
  for(const el of [lateral,mandos,consola]) el.replaceChildren();
  mandos.classList.remove('recibirSello');
  mandos.ondrop=mandos.ondragover=null;
  $('hour').textContent=hora();
  const cab=pieza(lateral,'div','','pasosRed');
  pieza(cab,'span',(index===casos.length-1?'CASO FINAL':'ENCARGO '+(index+1))+' / '+casos.length);
  for (const [i,n] of casos.entries()) {
    const b=boton(cab,saved(n)?'✓':String(i+1),()=>navigate(i),i===index?'actual':'');
    b.disabled=bloqueado(n);
    b.title=n.nombre;
    b.setAttribute('aria-label',n.nombre);
  }
  pieza(lateral,'h2',caso.nombre);
  pieza(lateral,'p',caso.inicio);
  if(caso.datos) pieza(lateral,'pre',caso.datos,'datosRed');
  const objetivo=pieza(lateral,'div','','objetivoRed');
  const numero=q?p.log.length:p.hechos.length;
  pieza(objetivo,'small',!a?'COMPLETADO':q?'TERMINAL · '+(numero+1)+' / '+caso.consultas.length:
    (a.tipo==='ruta'?'ENVÍO':a.tipo==='cable'?'CABLE':a.tipo==='sello'?'SELLO':'PRUEBA')+' · '+(numero+1)+' / '+caso.acciones.length);
  pieza(objetivo,'strong',q?.texto || a?.texto || caso.resumen);
  if(caso.tramos) {
    const sellos=pieza(mandos,'div','','direccionRed');
    for (const [j,nombre] of caso.tramos.entries()) {
      const nodo=pieza(sellos,'span',nombre);
      if (j===p.hechos.length && a?.tipo==='sello' && !q) nodo.className='pendiente';
    }
    const registro=pieza(mandos,'span','','registroRed');
    const ultima=Math.min(p.hechos.length,caso.acciones.filter(a=>a.tipo==='sello').length)-1;
    registro.textContent=ultima<0?'Sobre sin sellar':
      (index===3 && ultima===2?'Vuelta a ':'Origen · ')+caso.acciones[ultima].opciones[p.hechos[ultima]];
  }
  if(!q && a) {
    if(a.tipo==='cable') prepararCable(numero);
    if(a.tipo==='ruta' || a.tipo==='cable') {
      pieza(objetivo,'p',a.tipo==='cable'?'Elige A, B o C en la lista o arrastra el cable a la toma correspondiente.':'Selecciona la fila A, B o C de la tabla en el mapa o en la lista.');
      a.opciones.forEach((op,i)=>mandoRed(mandos,i,redCiudad.letras[i],'tomaRed'));
    }
    const lista=pieza(lateral,'div','','opcionesRed');
    if(a.tipo==='sello') {
      lista.classList.add('sellosRed');
      pieza(objetivo,'p','Arrastra la IP al sobre o selecciona una de la lista y pulsa «Confirmar IP».');
    }
    const botones=a.opciones.map((op,i)=>mandoRed(lista,i,(a.tipo==='cable'?redCiudad.letras[i]+'   ':'')+op,'option'));
    if(a.tipo==='sello') prepararSellos(lateral,mandos,botones);
  }
  const aviso=pieza(lateral,'p',mensaje,error?'errorRed':'');
  aviso.id='avisoRed';
  aviso.setAttribute('role','status');
  if(q && p.log.length===0) {
    const parte=pieza(lateral,'div','','parteRed');
    pieza(parte,'span',esMuelle()?'CENTRAL DE RUTAS':'CONTROL DEL MUELLE');
    pieza(parte,'span',caso.so==='debian'?'DEBIAN 13':'WINDOWS 11');
  }
  if(!a) {
    boton(lateral,completos()?juego.fin?'Ver resumen':'Hablar con el profe':'Siguiente encargo  →',()=>{
      fx('next');
      if(completos()) examen();
      else navigate(etapaActual());
    },'action');
  }
  const barra=pieza(consola,'div','','tituloRed');
  pieza(barra,'span',caso.so==='debian'?'Debian · enp2s0':'Windows 11 · '+(q?.comandos[0].startsWith('route')?'CMD':'PowerShell'));
  pieza(barra,'span','SIMULACIÓN');
  const log=pieza(consola,'div','','salidasRed');
  p.log.forEach((salida,i)=>{
    pieza(log,'code','› '+p.hist[i]);
    pieza(log,'pre',salida);
  });
  if(!p.log.length) pieza(log,'span','Escribe el comando y pulsa Intro.');
  if(q) {
    const form=pieza(consola,'form','');
    pieza(form,'label',caso.so==='debian'?'$':'›').htmlFor='ordenRed';
    const input=pieza(form,'input','');
    input.id='ordenRed';
    input.setAttribute('aria-label',q.texto);
    input.value=p.draft;
    input.maxLength=110;
    input.spellcheck=false;
    input.autocomplete='off';
    input.autocapitalize='none';
    input.oninput=()=>{p.draft=input.value; guardar();};
    let memoria=p.hist.length;
    input.onkeydown=e=>{
      if(!['ArrowUp','ArrowDown'].includes(e.key) || !p.hist.length) return;
      e.preventDefault();
      memoria=clamp(memoria+(e.key==='ArrowUp'?-1:1),0,p.hist.length);
      input.value=p.hist[memoria]??p.draft;
    };
    const enviar=pieza(form,'button','Ejecutar');
    enviar.type='submit';
    form.onsubmit=e=>{e.preventDefault();lanzarConsulta(input.value);};
  }
  log.scrollTop=log.scrollHeight;
  if (innerWidth<900 && !q && !viajeActivo) $('tablero').scrollTop=0;
  $('redPixel').ariaLabel=esMuelle()?'Panel de rutas de la central del puerto':'Armario de conexiones del muelle';
}

function examenCiudad() {
  abrir('Examen corto');
  pieza(paper,'small',escenario.nombre+' · 5 preguntas');
  pieza(paper,'p','Escribe las respuestas de memoria. El examen se corrige al final y no cambia tu partida.');
  const form=pieza(paper,'form','','pruebaRed');
  const campos=escenario.corto.map((q,i)=>{
    const label=pieza(form,'label',(i+1)+'. '+q.texto);
    const input=pieza(label,'input','');
    input.required=true;
    input.autocapitalize='none';
    input.autocomplete='off';
    input.spellcheck=false;
    return {q,input,valoracion:pieza(form,'p','')};
  });
  const corregir=pieza(form,'button','Corregir examen','action');
  form.onsubmit=e=>{
    e.preventDefault();
    let nota=0;
    for(const {q,input,valoracion} of campos) {
      const ok=redCiudad.acepta(input.value,q.respuestas,q.texto.startsWith('En Debian'));
      nota+=Number(ok);
      input.readOnly=true;
      valoracion.className=ok?'evidence':'errorRed';
      valoracion.textContent=(ok?'✓ Correcto. ':'Respuesta · '+q.respuestas[0]+'. ')+q.razon;
    }
    corregir.remove();
    const titulo=pieza(form,'h3',nota+' de '+campos.length+' aciertos');
    form.prepend(titulo);
    paper.scrollTop=0;
    fx(nota===campos.length?'finish':'talk');
    boton(paper,'Repetir examen',examenCiudad,'action');
  };
}
