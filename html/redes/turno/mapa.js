'use strict';

function updatePins(dx, dy) {
  const mobile = innerWidth < 620 && innerHeight > innerWidth;
  casos.forEach((n, i) => {
    const pin = $('pin' + i),
      s = students[n.puesto];
    const x = (dx + (s.x + 40 + s.roll) * cam.z) / scaleFactor('x');
    const y = (dy + (s.y - 69 + s.roll * 0.5) * cam.z) / scaleFactor('y');
    const margen = pin.offsetWidth / 2 + 6;
    pin.style.left = clamp(x, margen, innerWidth - margen) + 'px';
    pin.style.visibility = x < 0 || x > innerWidth || y < 0 || y > innerHeight ? 'hidden' : 'visible';
    pin.style.top = Math.max(mobile ? 148 : 106, y) + 'px';
  });
}
function showCampus() {
  turn++;
  finishText();
  index = -1;
  drag = null;
  scene('map');
  sizeMap();
  document.body.classList.remove('debian');
  $('number').textContent = 'REDES · MAPA';
  $('aula').textContent = 'Turno de mañana';
  $('hour').textContent = juego.puestos.some((p) => p.iniciado) ? hora() : '08:00';
  $('place').title = 'Centrar mapa';
  const count = casos.filter((n) => saved(n)).length;
  $('medal').textContent = escenario.numero;
  $('mapTitle').textContent = escenario.nombre;
  $('mapCount').textContent = count + ' / ' + casos.length;
  $('campusPin').classList.toggle('solved', juego.fin);
  $('mapInfo').textContent = juego.fin
    ? 'Recreo · Nivel completado'
    : completos()
      ? 'Habla con el profesor'
      : juego.puestos.some((p) => p.iniciado)
        ? 'Continuar la mañana'
        : 'Entra en el aula';
  $('campusPin').setAttribute(
    'aria-label',
    escenario.nombre + '. ' + count + ' de ' + casos.length + ' incidencias resueltas. Entrar',
  );
  mapFrame();
}
function showRoom() {
  turn++;
  finishText();
  index = -2;
  drag = null;
  caso = casos[0];
  buildRoom();
  document.body.classList.remove('debian');
  $('aula').textContent = escenario.nombre;
  $('number').textContent = 'NIVEL ' + escenario.numero;
  $('hour').textContent = hora();
  $('choose').value = '';
  $('place').title = 'Volver al mapa';
  $('pins').replaceChildren();
  casos.forEach((n, i) => {
    const button = document.createElement('button');
    button.id = 'pin' + i;
    button.className = 'pin plate' + (saved(n) ? ' solved' : part(i).iniciado ? ' paused' : '');
    const name = document.createElement('span'),
      system = document.createElement('span');
    name.textContent = n.nombre;
    system.textContent = saved(n) ? 'Resuelto' : part(i).iniciado ? 'Retomar' : n.sistema.split(' ')[0];
    button.append(name, system);
    button.setAttribute(
      'aria-label',
      n.nombre +
        ' · ' +
        n.sistema +
        (saved(n) ? ' · Resuelto' : part(i).iniciado ? ' · Retomar' : ' · Pendiente'),
    );
    button.onclick = () => {
      fx('talk');
      navigate(i);
    };
    $('pins').append(button);
  });
  students.forEach((s) => {
    s.goal = 0;
  });
  scene('lobby');
  $('pick').textContent = completos()
    ? juego.fin
      ? 'Ver informe'
      : 'Hablar con el profesor'
    : juego.puestos.some((p) => p.iniciado)
      ? '¿Con quién sigues?'
      : casos.length === 1
        ? 'Acércate al puesto'
        : '¿A quién ayudas primero?';
  $('pick').classList.toggle('ready', completos());
  $('pick').disabled = !completos();
  $('pick').onclick = examen;
  cam = quiet ? { ...target } : { ...target, z: target.z * 1.15 };
  if (!juego.bienvenida) {
    juego.bienvenida = true;
    guardar();
    teacherStop = t;
    aside('«Buenos días. Hoy os toca investigar. Si os perdéis, aquí estoy.»', 'prof');
  }
}
async function enterRoom() {
  if (entering || phase !== 'map') return;
  fx('open');
  const token = ++turn;
  entering = token;
  if (!quiet) {
    campus.style.transformOrigin =
      (0.5 + (320 - mapX) / campus.width) * 100 + '% ' + (0.5 + (145 - mapY) / campus.height) * 100 + '%';
    const zoom = campus.animate([{ transform: 'scale(1)' }, { transform: 'scale(2.45)' }], {
      duration: 665,
      easing: 'cubic-bezier(.42,0,.7,1)',
      fill: 'forwards',
    });
    $('campusPin').animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, fill: 'forwards' });
    await zoom.finished;
    zoom.cancel();
    $('campusPin')
      .getAnimations()
      .forEach((a) => a.cancel());
  }
  entering = 0;
  if (token === turn) navigate(-2);
}
function navigate(i) {
  const hash = i === -1 ? 'mapa' : i === -2 ? 'aula' : casos[i].id;
  if (location.hash !== '#' + hash) location.hash = hash;
  if (i === -1) showCampus();
  else if (i === -2) showRoom();
  else start(i);
}
