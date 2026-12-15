'use strict';

function actual() {
  return caso.pasos[part().paso];
}
function pendiente() {
  return actual().pruebas?.find(([key]) => !part().hechos.includes(key));
}
function salida(text, orden = false) {
  const p = part();
  p.log.push([text, orden]);
  if (p.log.length > 90) p.log.shift();
}
function historial() {
  const log = $('log');
  log.replaceChildren();
  if (!part().log.length) pieza(log, 'b', caso.cabecera + '\n');
  for (const [text, orden] of part().log) pieza(log, orden ? 'b' : 'span', text + '\n');
  log.scrollTop = log.scrollHeight;
}
function mensaje(text, ok = false) {
  $('feedback').textContent = text;
  $('feedback').classList.toggle('correct', ok);
}
function avanzar(text) {
  const p = part();
  p.pista = 0;
  p.cargada = false;
  if (text) {
    apuntar(text);
    salida(text);
  }
  do {
    if (p.paso === caso.pasos.length - 1) {
      scene('end');
      return;
    }
    p.paso++;
  } while (yaConsultado(actual()));
  guardar();
  $('hour').textContent = hora();
  renderPC();
  if (text) mensaje(text, true);
}
function renderPC() {
  const paso = actual(),
    prueba = pendiente(),
    p = part(),
    editor = paso.editor || paso.aplicar;
  $('companion').hidden = !paso.voz;
  $('whose').textContent = caso.nombre + ' ·';
  $('remark').textContent = paso.voz || '';
  const preview = $('preview'),
    propiedades = paso.panel;
  preview.replaceChildren();
  preview.hidden = !propiedades && !(paso.web && p.cargada);
  preview.classList.toggle('web', !!paso.web);
  if (propiedades) {
    pieza(preview, 'b', propiedades.titulo);
    pieza(preview, 'pre', propiedades.texto);
  }
  $('step').textContent = paso.editor ? 'Selecciona un bloque' : paso.titulo;
  $('question').textContent = prueba ? prueba[1] : paso.pregunta;
  $('answers').replaceChildren();
  $('code').replaceChildren();
  mensaje('');
  $('editor').hidden = !editor;
  $('form').hidden = !prueba;
  $('log').hidden = !!editor || !!paso.web || propiedades;
  $('free').hidden = !!prueba || !escenario.simular;
  $('free').textContent = 'Abrir terminal';
  $('free').onclick = () => {
    const abrir = $('form').hidden;
    $('form').hidden = !abrir;
    $('log').hidden = !abrir && (editor || paso.web || propiedades);
    $('free').textContent = abrir ? 'Cerrar terminal' : 'Abrir terminal';
    if (abrir) {
      historial();
      $('cmd').focus();
    }
  };
  $('screen').scrollTop = 0;
  historial();
  if (prueba) {
    const done = paso.pruebas.filter(([k]) => p.hechos.includes(k));
    if (done.length)
      pieza($('answers'), 'p', '✓ ' + done.map((a) => p.ordenes?.[a[0]] || a[3]).join('   ·   '), 'done');
    if (matchMedia('(pointer:fine)').matches) $('cmd').focus({ preventScroll: true });
  }
  if (editor) $('context').textContent = paso.editor || paso.aplicar.titulo;
  if (paso.aplicar) {
    pieza($('code'), 'pre', paso.aplicar.contenido);
    boton(
      $('answers'),
      paso.aplicar.accion,
      () => {
        fx('open');
        avanzar(paso.aplicar.mensaje);
        $('log').classList.add('boot');
        $('log').onanimationend = () => $('log').classList.remove('boot');
      },
      'action',
    );
  }
  if (paso.comparar) boton($('answers'), paso.accion, () => visitar(paso.comparar), 'action');
  if (paso.web) {
    if (!p.cargada)
      boton(
        $('answers'),
        paso.web.abrir,
        () => {
          fx('open');
          p.cargada = true;
          p.pista = 0;
          guardar();
          renderPC();
        },
        'action',
      );
    else {
      pieza(preview, 'b', paso.web.titulo);
      pieza(preview, 'p', paso.web.ruta);
      $('step').textContent = paso.web.sesion;
      $('question').textContent = paso.web.tarea;
      pieza($('answers'), 'p', paso.web.estado, 'done');
      boton(
        $('answers'),
        paso.web.accion,
        () => {
          fx('ok');
          avanzar(paso.web.mensaje);
        },
        'action',
      );
    }
  }
  if (paso.opciones)
    paso.opciones.forEach((op, i) => {
      const b = boton(editor ? $('code') : $('answers'), op, () => {
        if (i !== paso.ok) {
          b.classList.add('wrong');
          mensaje(paso.fallos[i]);
          fx('bad');
          return;
        }
        fx('ok');
        avanzar(paso.cambio || '');
      });
    });
  actualizarPista();
}
function actualizarPista() {
  const grado = part().pista,
    paso = actual(),
    prueba = pendiente();
  $('tip').hidden = !grado;
  $('solve').hidden = grado < 2;
  $('hint').textContent = grado === 0 ? 'Pedir pista' : grado === 1 ? 'Ver solución' : 'Ocultar pista';
  if (!grado) return;
  const opcion = paso.opciones?.[paso.ok],
    accion = $(paso.editor ? 'code' : 'answers').querySelectorAll('button')[paso.ok ?? 0];
  $('clue').textContent =
    grado === 1
      ? prueba
        ? prueba[2]
        : paso.pista
      : prueba
        ? 'Escribe «' + prueba[3] + '» y pulsa Ejecutar.'
        : 'Elige «' + (opcion || accion.textContent) + '».';
  $('solve').textContent = prueba ? 'Rellenar comando' : 'Usar esta respuesta';
  $('solve').onclick = () => {
    if (prueba) {
      $('cmd').value = part().draft = prueba[3];
      guardar();
      $('cmd').focus();
    } else accion.click();
  };
}
function ayudar() {
  const p = part();
  p.pista = (p.pista % 2) + 1;
  p.ayudas++;
  guardar();
  actualizarPista();
  $('tip').scrollIntoView({ block: 'nearest' });
  fx('talk');
}
$('hint').onclick = () => {
  if (part().pista !== 2) return ayudar();
  part().pista = 0;
  guardar();
  actualizarPista();
};
$('coach').onclick = () => {
  if (!part().pista) ayudar();
  abrir('El profesor');
  pieza(paper, 'p', '«' + (pendiente()?.[2] || actual().pista) + '»');
  boton(
    paper,
    'Verlo paso a paso',
    () => {
      sheet.close();
      part().pista = 1;
      ayudar();
    },
    'action',
  );
};
$('cmd').oninput = () => {
  part().draft = $('cmd').value;
  guardar();
  fx('key');
};
$('cmd').onkeydown = (e) => {
  const p = part();
  if (['ArrowUp', 'ArrowDown'].includes(e.key)) {
    e.preventDefault();
    cursor = clamp(cursor + (e.key === 'ArrowUp' ? -1 : 1), 0, p.hist.length);
    $('cmd').value = p.hist[cursor] ?? p.draft;
  }
};
$('form').onsubmit = (e) => {
  e.preventDefault();
  const p = part(),
    cmd = $('cmd').value.trim();
  if (!cmd) {
    mensaje('Escribe una orden o pulsa Pedir pista.');
    return;
  }
  p.hist.push(cmd);
  if (p.hist.length > 60) p.hist.shift();
  cursor = p.hist.length;
  $('cmd').value = p.draft = '';
  mensaje('');
  if (/^(cls|clear)$/i.test(cmd)) p.log = [];
  else {
    const [text, key, orientacion] = ejecutarOrden(escenario, caso, p, cmd);
    salida(caso.prompt + cmd, true);
    salida(text);
    const prueba = actual().pruebas?.find((a) => a[0] === key);
    if (prueba && !p.hechos.includes(key)) {
      p.hechos.push(key);
      p.ordenes ??= {};
      p.ordenes[key] = cmd;
      apuntar(prueba[4]);
      p.pista = 0;
      fx('ok');
      if (!pendiente()) avanzar();
      else renderPC();
      if (phase === 'pc') mensaje(prueba[4], true);
    } else if (orientacion) mensaje(orientacion);
    else if (prueba) mensaje('Prueba ya anotada. Puedes consultar el cuaderno.', true);
  }
  guardar();
  if (phase === 'pc') {
    historial();
    if (!$('form').hidden) $('cmd').focus({ preventScroll: true });
  }
};
