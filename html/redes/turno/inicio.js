'use strict';

// El selector solo aparece cuando hay más de un nivel registrado.
for (const nivel of niveles.values()) {
  if (nivel.casos.some((c) => !students[c.puesto])) throw new Error('Puesto fuera del aula: ' + nivel.id);
  $('level').add(new Option(nivel.numero + ' · ' + nivel.nombre, nivel.id));
}
$('level').add(new Option(destinoCentro.numero + ' · ' + destinoCentro.nombre, destinoCentro.id));
$('level').hidden = niveles.size < 2;
$('level').onchange = () => {
  if ($('level').value === destinoCentro.id) {
    $('level').value = escenario.id;
    centroExamen.entrar();
    return;
  }
  const url = new URL(location.href);
  url.searchParams.set('nivel', $('level').value);
  url.hash = 'mapa';
  location.assign(url.href);
};
function fromHash() {
  if (location.hash === '#aula') return escenario.tablero ? etapaActual() : -2;
  const i = casos.findIndex((n) => n.id === location.hash.slice(1));
  return i >= 0 && bloqueado(casos[i]) ? (escenario.tablero ? etapaActual() : -2) : i;
}
function recuperarRuta() {
  if (viajeActivo) return;
  if (nivelDeURL() !== escenario) {
    menu.close();
    sheet.close();
    cambiarMundo(nivelDeURL());
  }
  if (centroExamen.ruta()) return;
  const next = fromHash();
  if (index === next) return;
  menu.close();
  sheet.close();
  navigate(next, { historial: false });
}
window.addEventListener('hashchange', recuperarRuta);
window.addEventListener('popstate', recuperarRuta);
$('campusPin').onclick = enterRoom;
$('goMap').onclick = $('backCampus').onclick = () => {
  menu.close();
  fx('click');
  navigate(-1);
};
function levantarse() {
  menu.close();
  fx('click');
  navigate(escenario.tablero ? -1 : -2);
}
$('backRoom').onclick = $('toRoom').onclick = $('leave').onclick = $('stand').onclick = levantarse;
$('mini').onclick = () => {
  levantarse();
  note('Puesto en pausa. Toca su nombre para volver.');
};
$('maxi').onclick = () => {
  const grande = $('computer').classList.toggle('big');
  $('maxi').title = grande ? 'Restaurar' : 'Ampliar';
  $('maxi').setAttribute('aria-label', $('maxi').title);
  $('log').scrollTop = $('log').scrollHeight;
};
$('other').onclick = () => (completos() ? examen() : navigate(siguiente()));
$('next').onclick = $('bubble').onclick = next;
$('line').onclick = finishText;
$('replay').onclick = restart;
$('menu').onclick = () => {
  fx('click');
  menu.showModal();
};
$('place').onclick = () => {
  fx('click');
  if (phase === 'map') sizeMap();
  else navigate(phase === 'lobby' || escenario.tablero ? -1 : -2);
};
$('resume').onclick = () => menu.close();
$('resetLevel').onclick = confirmarReinicio;
$('reset').onclick = () => {
  menu.close();
  restart();
};
const alumnosIniciales = students.map(s => ({ ...s }));
function prepararSelector() {
  $('level').value = escenario.id;
  $('complete').hidden = !escenario.sugerir;
  $('choose').length = 1;
  $('choose').options[0].textContent = escenario.tablero ? 'Ir a un encargo…' : 'Ir a un puesto…';
  casos.forEach((n, i) => $('choose').add(new Option(n.nombre + ' · ' + n.sistema, i)));
  students.splice(0, students.length, ...alumnosIniciales.map(s => ({ ...s })));
}
prepararSelector();
$('choose').onchange = () => {
  menu.close();
  navigate(Number($('choose').value));
};
function motion() {
  document.body.classList.toggle('quiet', quiet);
  $('motion').textContent = 'Movimiento · ' + (quiet ? 'Reducido' : 'Normal');
  if (quiet) finishText();
}
$('motion').onclick = () => {
  quiet = !quiet;
  motion();
  guardar();
};
for (const id of ['music', 'effects']) $(id).addEventListener('click', guardar);
if (!document.fullscreenEnabled) $('full').hidden = true;
$('full').onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch {
    note('No se pudo cambiar a pantalla completa.');
  }
};
document.onkeydown = (e) => {
  if (!$('centro').hidden) {
    if (e.key === 'Escape' && !e.repeat) $('exVolver').click();
    return;
  }
  if (viajeActivo) {
    e.preventDefault();
    return;
  }
  if (menu.open || sheet.open) return;
  if (e.key === 'Escape') {
    e.preventDefault();
    if (!e.repeat) {
      if (index >= 0) levantarse();
      else menu.showModal();
    }
    return;
  }
  if (e.target.matches('input,select,textarea') || e.ctrlKey || e.altKey || e.metaKey || e.repeat) return;
  if (phase === 'map' && (e.key.toLowerCase() === 't' ||
      (e.target === campus && ['Enter', ' '].includes(e.key)))) {
    e.preventDefault();
    viajarMundo();
    return;
  }
  if (e.key.toLowerCase() === 'h') holding = true;
  if (e.key.toLowerCase() === 'n') libro();
  if (!e.target.matches('button') && ['Enter', ' '].includes(e.key) && !$('talk').hidden) {
    e.preventDefault();
    next();
  }
};
document.addEventListener('keyup', (e) => {
  if (e.key.toLowerCase() === 'h') holding = false;
});
window.addEventListener('blur', () => (holding = false));

motion();
audioUI();
resize();
buildCampus();
if (fromHash() === -1) showCampus();
else if (fromHash() === -2) showRoom();
else start(fromHash());
if (quiet) cam = { ...target };
else cam = { x: target.x - 22, y: target.y - 12, z: 1.13 };
centroExamen.ruta();
requestAnimationFrame(draw);

if (['#entrar', '#examen', '#resumen'].includes(location.hash)) {
  const accion = location.hash.slice(1);
  history.replaceState(null, '', '#mapa');
  accederNivel(escenario.id, accion);
}
