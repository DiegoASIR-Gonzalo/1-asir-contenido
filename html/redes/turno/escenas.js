'use strict';

let typingTimer,
  fullLine = '',
  writing = false,
  turn = 0,
  cursor = 0;
const speaking = () => writing && Math.floor(t * 9) % 2 === 0;
function finishText() {
  clearInterval(typingTimer);
  $('line').textContent = fullLine;
  writing = false;
}
function say(text, button) {
  fullLine = text;
  clearInterval(typingTimer);
  $('line').textContent = '';
  $('next').firstElementChild.textContent = button;
  if (quiet) {
    finishText();
    return;
  }
  let pos = 0;
  writing = true;
  typingTimer = setInterval(() => {
    if (menu.open || sheet.open) return;
    pos += 2;
    $('line').textContent = text.slice(0, pos);
    if (pos % 8 === 0) fx('letter');
    if (pos >= text.length) finishText();
  }, 26);
}
function scene(state) {
  phase = state;
  aim();
  volumes();
  const map = state === 'map',
    lobby = state === 'lobby',
    pc = state === 'pc';
  $('campus').hidden = $('mapActions').hidden = $('campusRoute').hidden = !map;
  $('room').hidden = map || state === 'tablero';
  $('tablero').hidden = state !== 'tablero';
  $('pins').hidden = $('pick').hidden = $('camera').hidden = !lobby;
  $('goMap').hidden = !lobby;
  $('backCampus').hidden = map;
  $('backRoom').hidden = map || lobby;
  $('reset').hidden = map || lobby;
  $('choose').hidden = map;
  $('help').textContent = map
    ? 'Arrastra el mapa para explorar el campus. Toca el tren junto al aula 01 o pulsa T para ir a la ciudad.'
    : 'Arrastra para mover la cámara. Usa H o el ojo para descubrir objetos. Pulsa Esc para levantarte y N para abrir el cuaderno.';
  document.body.classList.toggle('map', map);
  document.body.classList.toggle('case', !map && !lobby);
  $('talk').hidden = !['intro', 'detail', 'end'].includes(state);
  $('bubble').hidden = $('talk').hidden;
  $('computer').hidden = !pc;
  $('finish').hidden = state !== 'finish';
  $('note').hidden = true;
  $('hour').textContent = hora();
  $('chatChoices').replaceChildren();
  if (enCiudad && map) $('help').textContent = 'Arrastra para recorrer el puerto. Toca una sede para entrar. Toca el tren del muelle o pulsa T para volver al campus.';
  if (state === 'tablero') {
    $('backRoom').hidden = true;
    $('help').textContent = 'N abre tus apuntes. Esc vuelve a la ciudad. El progreso se guarda con cada paso.';
    return;
  }
  if (index < 0) return;
  const p = part();
  p.fase = state;
  guardar();
  if (state === 'intro') {
    active().wave = t - 0.55;
    const saludo = casos.some(saved) ? caso.saludo || '' : '';
    say(p.charla.length ? caso.charla[p.charla.at(-1)][1] : saludo + caso.inicio, 'Ver equipo');
    caso.charla.forEach(([q, a], i) => {
      if (p.charla.includes(i)) return;
      const b = boton($('chatChoices'), q, () => {
        p.charla.push(i);
        guardar();
        fx('talk');
        say(a, 'Ver equipo');
        b.remove();
      });
    });
  }
  if (state === 'detail') say(caso.detalle, 'Sentarme');
  if (state === 'end') {
    solvedAt = t;
    active().wave = t;
    say(caso.desenlace, caso.defensa ? 'Hablar con el profe' : 'Terminar');
  }
  if (state === 'finish') {
    $('summary').textContent = caso.resumen;
    $('other').textContent = completos()
      ? juego.fin
        ? 'Ver informe'
        : 'Hablar con el profesor'
      : 'Ir con ' + casos[siguiente()].nombre;
    $('other').focus({ preventScroll: true });
  }
  if (pc) {
    cursor = p.hist.length;
    $('cmd').value = p.draft;
    renderPC();
  }
}
function next() {
  if (writing) {
    finishText();
    return;
  }
  if (phase === 'intro') {
    fx('next');
    scene('detail');
  } else if (phase === 'detail') {
    fx('open');
    scene('pc');
  } else if (phase === 'end') {
    if (caso.defensa) preguntarPrueba();
    else terminarCaso();
  }
}
function start(i) {
  if (escenario.tablero) return abrirTablero(i);
  index = i;
  caso = casos[i];
  turn++;
  finishText();
  drag = null;
  if (!saved(caso)) juego.ultimo = caso.id;
  part().iniciado = true;
  document.body.classList.toggle('debian', caso.so === 'debian');
  $('place').title = 'Volver al aula';
  $('system').textContent = caso.sistema;
  $('shellIcon').innerHTML = icon(caso.so === 'debian' ? 'bash' : 'terminal');
  $('prompt').textContent = caso.so === 'debian' ? '$' : 'PS >';
  $('aula').textContent = 'Puesto de ' + caso.nombre;
  $('number').textContent = 'NIVEL ' + escenario.numero + ' · ' + caso.sistema.split(' ')[0];
  $('speaker').textContent = caso.nombre;
  $('bubble').setAttribute('aria-label', 'Hablar con ' + caso.nombre);
  $('choose').value = i;
  active().goal = 0;
  active().off = false;
  buildRoom();
  scene(part().fase);
}
function terminarCaso() {
  fx('finish');
  scene('finish');
}

function confirmarReinicio() {
  menu.close();
  abrir('Reiniciar nivel');
  pieza(paper, 'p', 'Volverás al principio de ' + escenario.nombre + '. Se borrarán las pruebas, el repaso y los apuntes de este nivel.');
  boton(paper, 'Conservar mi partida', () => sheet.close(), 'action');
  boton(paper, 'Borrar y empezar de nuevo', () => {
    sheet.close();
    juego = reiniciarNivel(escenario, juego);
    guardar();
    navigate(-1, { reemplazar: true });
  }, 'option danger');
}

function restart() {
  abrir('Repetir caso');
  pieza(
    paper,
    'p',
    '¿Empezar de nuevo con ' +
      caso.nombre +
      '? Se reiniciarán sus pruebas y el repaso final. Conservarás tus apuntes y los demás casos.',
  );
  boton(paper, 'Seguir como estaba', () => sheet.close(), 'action');
  boton(paper, 'Reiniciar este caso', () => {
    sheet.close();
    juego.puestos[index] = nuevo();
    juego.fin = false;
    juego.quiz = 0;
    start(index);
  });
}
