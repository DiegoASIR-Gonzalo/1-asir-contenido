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
let enCiudad = escenario.mundo === 'ciudad';
const edificiosCampus = {
  centro: { x: 579, centroY: 145, pin: 195 },
  rutas: { x: 320, centroY: 150, puerta: 170, pin: 195 },
  vecinos: { x: 838, centroY: 150, puerta: 170, pin: 195 },
  aula: { x: 320, centroY: 145, puerta: 137, pin: 235 },
  oficina: { x: 1510, centroY: 105, puerta: 158, pin: 201 },
  guardia: { x: 2070, centroY: 120, puerta: 156, pin: 204 },
  taller: { x: 934, centroY: 135, puerta: 145, pin: 192 },
};
const destinoCentro = { id: 'centro', numero: '07', nombre: 'Centro de exámenes' };
const accesos = [];
function colocarAccesos(dx, dy) {
  for (const { nodo, flecha, sitio, numero } of accesos) {
    const x = (sitio.x + dx) * innerWidth / campus.width;
    const y = (sitio.pin + dy) * innerHeight / campus.height;
    const margen = nodo.offsetWidth / 2 + 6;
    const fuera = x < margen || x > innerWidth - margen;
    nodo.style.visibility = fuera ? 'hidden' : 'visible';
    nodo.style.left = x + 'px';
    const alto=nodo.offsetHeight;
    // Deja el cartel del tren y la llamada del maquinista fuera de las fichas.
    const ancla=sitio===edificiosCampus.centro && !viaInferior()
      ? Math.max(innerWidth<620?100:90,(38+dy)*innerHeight/campus.height-alto) : y;
    nodo.style.top = clamp(ancla, 65, innerHeight - alto - 12) + 'px';
    flecha.hidden = !fuera || !!desplazamiento;
    if (!flecha.hidden) {
      const izquierda = x < innerWidth / 2;
      flecha.classList.toggle('izquierda', izquierda);
      const lado = accesos.filter(a => izquierda ? a.sitio.x < mapX : a.sitio.x > mapX);
      const fila = lado.filter(a => Math.abs(a.sitio.x-mapX) < Math.abs(sitio.x-mapX)).length;
      flecha.style.top = 'calc(50% + ' + ((fila-(lado.length-1)/2)*54-22) + 'px)';
      const texto = izquierda ? '◀  ' + numero : numero + '  ▶';
      if (flecha.textContent !== texto) flecha.textContent = texto;
    }
  }
}
const edificioActual = () => edificiosCampus[escenario.id] ?? edificiosCampus.aula;

function accederNivel(id, accion = 'entrar') {
  if (viajeActivo || phase !== 'map') return;
  if (id === escenario.id) {
    if (accion === 'examen') abrirExamenCorto();
    else if (accion === 'resumen') resumenNivel();
    else enterRoom();
    return;
  }
  const url = new URL(location.href);
  url.searchParams.set('nivel', id);
  url.hash = accion;
  location.assign(url.href);
}

function mostrarDestinos() {
  const ruta = $('campusRoute');
  ruta.replaceChildren();
  for (const nivel of niveles.values()) {
    if (nivel.mundo !== escenario.mundo || nivel === escenario || !edificiosCampus[nivel.id]) continue;
    let datos;
    try { datos = JSON.parse(localStorage.getItem(clavePartida(nivel))); } catch {}
    const partida = restaurar(nivel, datos);
    const hechos = partida.puestos.filter((p) => p.fase === 'finish').length;
    const destino = $('mapActions').cloneNode(true);
    destino.removeAttribute('id');
    destino.dataset.nivel = nivel.id;
    destino.removeAttribute('style');
    for (const nodo of destino.querySelectorAll('[id]')) {
      nodo.classList.add(nodo.id);
      nodo.removeAttribute('id');
    }
    const pin = destino.querySelector('.campusPin');
    pin.removeAttribute('aria-label');
    pin.classList.toggle('solved', partida.fin);
    destino.querySelector('.medal').textContent = nivel.numero;
    destino.querySelector('.mapTitle').textContent = nivel.nombre;
    destino.querySelector('.mapCount').textContent = hechos + ' / ' + nivel.casos.length;
    destino.querySelector('.mapInfo').textContent = partida.fin ? 'Ver informe' :
      hechos === nivel.casos.length ? 'Continuar repaso' :
      partida.puestos.some((p) => p.iniciado) ? 'Continuar' : 'Empezar nivel';
    pin.onclick = () => accederNivel(nivel.id);
    destino.querySelector('.shortExam').onclick = () => accederNivel(nivel.id, 'examen');
    const guia = destino.querySelector('.levelGuide');
    guia.hidden = !partida.fin;
    guia.onclick = () => accederNivel(nivel.id, 'resumen');
    ruta.append(destino);
  }
  if (enCiudad) {
    const nodo = pieza(ruta, 'div', '', 'mapActions');
    nodo.dataset.nivel = destinoCentro.id;
    const pin = boton(nodo, '', () => centroExamen.entrar(), 'campusPin');
    pin.setAttribute('aria-label', 'Abrir ' + destinoCentro.nombre + ' · ' + destinoCentro.numero);
    pieza(pin, 'span', destinoCentro.numero, 'medal');
    const etiqueta = pieza(pin, 'span', '', 'plate mapLabel');
    pieza(etiqueta, 'span', destinoCentro.nombre, 'mapTitle');
  }
  $('mapActions').dataset.nivel = escenario.id;
  accesos.length = 0;
  for (const nodo of document.querySelectorAll('.mapActions')) {
    const id = nodo.dataset.nivel;
    const nivel = id === destinoCentro.id ? destinoCentro : niveles.get(id);
    const flecha = document.createElement('button');
    flecha.className = 'action rumbo';
    flecha.setAttribute('aria-label', 'Centrar mapa en ' + nivel.nombre);
    flecha.onclick = () => centrarEdificio(id);
    ruta.append(flecha);
    accesos.push({ nodo, flecha, sitio: edificiosCampus[id] ?? edificioActual(), numero: nivel.numero });
  }
}
function showCampus() {
  prepararAnden();
  turn++;
  finishText();
  index = -1;
  drag = null;
  scene('map');
  sizeMap();
  document.body.classList.remove('debian');
  $('number').textContent = enCiudad ? 'REDES · MUNDO 02' : 'REDES · MAPA';
  $('campusRoute').ariaLabel = enCiudad ? 'Edificios de la ciudad' : 'Edificios del instituto';
  $('campus').ariaLabel = enCiudad
    ? 'Ciudad del Río. Toca el tren o pulsa T para volver al campus.'
    : 'Mapa del instituto. Toca el tren junto al aula 01 o pulsa T para ir a la ciudad.';
  $('aula').textContent = enCiudad ? 'Ciudad del Río' : 'Menú principal';
  $('hour').textContent = enCiudad || juego.puestos.some((p) => p.iniciado) ? hora() : '08:00';
  $('place').title = 'Centrar mapa';
  const count = casos.filter((n) => saved(n)).length;
  $('medal').textContent = escenario.numero;
  $('mapTitle').textContent = escenario.nombre;
  $('mapCount').textContent = count + ' / ' + casos.length;
  $('campusPin').classList.toggle('solved', juego.fin);
  const pendiente = puestoPendiente(escenario, juego);
  const etiqueta = juego.fin
    ? 'Ver informe'
    : completos()
      ? 'Continuar repaso'
      : pendiente >= 0
        ? (enCiudad ? 'Retomar · ' : 'Continuar con ') + casos[pendiente].nombre
        : juego.puestos.some((p) => p.iniciado)
          ? 'Continuar nivel'
          : 'Empezar nivel';
  $('mapInfo').textContent = etiqueta;
  $('levelGuide').hidden = !juego.fin;
  $('campusPin').setAttribute(
    'aria-label',
    etiqueta + ' · ' + escenario.nombre + ' · ' + count + ' de ' + casos.length + ' incidencias resueltas',
  );
  mostrarDestinos();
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
    if (bloqueado(n)) {
      system.textContent = 'Final · ' + casos.filter(saved).length + '/' + (casos.length - 1);
      button.classList.add('locked');
    } else if (n.final && !saved(n)) system.textContent = 'Caso final';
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
    if (escenario.diagnostico) aside(escenario.bienvenida, 'prof');
    else if (escenario.id !== 'taller') aside('«Buenos días. Hoy os toca investigar. Si os perdéis, aquí estoy.»', 'prof');
  }
}
function enterRoom() {
  if (viajeActivo || phase !== 'map') return;
  const pendiente = puestoPendiente(escenario, juego);
  const retomandoDefensa = pendiente >= 0 && part(pendiente).fase === 'end' && part(pendiente).defensaIniciada;
  navigate(pendiente >= 0 ? pendiente : -2, {
    alLlegar: completos() ? examen : retomandoDefensa ? preguntarPrueba : undefined,
  });
}

let viajeActivo = false;
function navigate(i, { historial = true, reemplazar = false, alLlegar } = {}) {
  if (viajeActivo) return;
  if (i === -2 && escenario.tablero) i = etapaActual();
  if (i >= 0 && bloqueado(casos[i])) {
    note(escenario.tablero ? 'Termina primero el encargo pendiente.' : 'Termina las otras mesas para abrir el caso final.');
    return;
  }
  const cambiar = () => {
    const hash = i === -1 ? 'mapa' : i === -2 ? 'aula' : casos[i].id;
    if (historial && location.hash !== '#' + hash) {
      if (reemplazar) history.replaceState(null, '', '#' + hash);
      else location.hash = hash;
    }
    if (i === -1) showCampus();
    else if (i === -2) showRoom();
    else start(i);
  };
  if ((phase === 'map') === (i === -1)) {
    cambiar();
    alLlegar?.();
    return;
  }
  guardar();
  fx(i === -1 ? 'patio' : 'open');
  if (quiet) {
    cambiar();
    alLlegar?.();
    return;
  }
  return cruzarPuerta(i === -1, cambiar, alLlegar);
}

// La cámara cruza la entrada mientras la oscuridad tapa el cambio de escena.
async function cruzarPuerta(alPatio, cambiar, alLlegar) {
  viajeActivo = true;
  const telon = $('doorway');
  const lienzo = telon.getContext('2d');
  const interior = escenario.tablero ? $('tablero') : room;
  const salida = alPatio ? interior : campus;
  const llegada = alPatio ? campus : interior;
  const interfaz = $('mapActions');
  const edificio = edificioActual();
  const origenPatio = () =>
    (0.5 + (edificio.x - mapX) / campus.width) * 100 + '% ' + (0.5 + (edificio.puerta - mapY) / campus.height) * 100 + '%';
  const suave = (p) => p * p * (3 - 2 * p);
  const esperar = (ms, frame) =>
    new Promise((resolve) => {
      const inicio = performance.now();
      function tick(ahora) {
        const p = clamp((ahora - inicio) / ms, 0, 1);
        frame(p);
        if (p === 1) resolve();
        else requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
    });
  const pintar = (abertura, x, y) => {
    const tam = Math.max(5, Math.round(innerWidth / 140));
    const w = Math.ceil(innerWidth / tam);
    const h = Math.ceil(innerHeight / tam);
    if (telon.width !== w || telon.height !== h) {
      telon.width = w;
      telon.height = h;
    }
    const cx = Math.round(x * w), cy = Math.round(y * h);
    const max = Math.hypot(w, h);
    const radio = abertura * max;
    lienzo.fillStyle = '#191932';
    lienzo.fillRect(0, 0, w, h);
    if (radio >= 1) {
      // Un círculo por filas de píxeles deja ver el lienzo real en movimiento.
      const borde = radio + 1.6;
      for (let fila = Math.max(0, cy - Math.floor(borde)); fila <= Math.min(h - 1, cy + borde); fila++) {
        const delta = fila - cy;
        const ancho = Math.floor(Math.sqrt(borde ** 2 - delta ** 2));
        lienzo.fillStyle = '#6e5367';
        lienzo.fillRect(cx - ancho, fila, 2 * ancho + 1, 1);
        if (Math.abs(delta) < radio) {
          const hueco = Math.floor(Math.sqrt(radio ** 2 - delta ** 2));
          lienzo.clearRect(cx - hueco, fila, 2 * hueco + 1, 1);
        }
      }
    } else {
      lienzo.fillStyle = '#ffcb46';
      lienzo.fillRect(cx - 2, cy, 5, 1);
      lienzo.fillRect(cx, cy - 2, 1, 5);
    }
  };
  const xPatio = () => clamp(0.5 + (edificio.x - mapX) / campus.width, 0.18, 0.82);
  const centroPatio = () => clamp(0.5 + (edificio.puerta - mapY) / campus.height, 0.18, 0.52);

  telon.hidden = false;
  document.body.classList.add('crossing');
  salida.style.transformOrigin = alPatio ? '50% 49%' : origenPatio();
  const primerX = alPatio ? 0.5 : xPatio();
  const primerY = alPatio ? 0.49 : centroPatio();
  try {
    await esperar(415, (p) => {
      salida.style.transform = 'scale(' + (1 + suave(p) * (alPatio ? 0.24 : 1.25)) + ')';
      interfaz.style.opacity = String(Math.max(0, 1 - p * 3));
      pintar(1 - suave(p), primerX, primerY);
    });
    salida.style.transform = '';
    cambiar();
    if (!alPatio) cam = { ...target };
    const ultimoY = alPatio ? centroPatio() : 0.49;
    llegada.style.transformOrigin = alPatio ? origenPatio() : '50% 49%';
    await esperar(525, (p) => {
      llegada.style.transform = 'scale(' + (1 + (1 - suave(p)) * (alPatio ? 1.1 : 0.16)) + ')';
      interfaz.style.opacity = String(suave(p));
      pintar(suave(p), alPatio ? xPatio() : 0.5, ultimoY);
    });
  } finally {
    for (const canvas of [salida, llegada]) {
      canvas.style.transform = '';
      canvas.style.transformOrigin = '';
    }
    interfaz.style.opacity = '';
    telon.hidden = true;
    document.body.classList.remove('crossing');
    viajeActivo = false;
  }
  alLlegar?.();
  if (fromHash() !== index) recuperarRuta();
}

// Se conserva el documento y el contexto de audio durante todo el viaje.
// El mapa de destino ya está pintado antes de que se abra el túnel.
function cambiarMundo(nivel) {
  cargarNivel(nivel);
  enCiudad = escenario.mundo === 'ciudad';
  prepararSelector();
  buildCampus();
  showCampus();
}

async function viajarMundo(parada=enCiudad ? paradaCercana() : 0) {
  if (viajeActivo || phase !== 'map') return;
  viajeActivo = true;
  desplazamiento = mapDrag = null;
  guardar();
  const destino = niveles.get(enCiudad ? 'aula' : 'rutas');
  const url = new URL(location.href);
  url.searchParams.set('nivel', destino.id);
  url.hash = 'mapa';
  const cambiar = () => {
    history.pushState(null, '', url.href);
    cambiarMundo(destino);
  };
  try {
    if (quiet) {
      fx('tren');
      cambiar();
    } else {
      campanaAnden();
      anden.parada=parada;
      await recorridoTren(cambiar);
    }
  } finally {
    viajeActivo = false;
    if (nivelDeURL() !== escenario) recuperarRuta();
  }
}
