'use strict';

const menu = $('settings'),
  sheet = $('sheet'),
  paper = $('paper');
function pieza(box, tag, text, clase = '') {
  const e = document.createElement(tag);
  e.className = clase;
  e.textContent = text;
  box.append(e);
  return e;
}
function boton(box, text, fn, clase = 'option') {
  const b = pieza(box, 'button', text, clase);
  b.onclick = fn;
  return b;
}
function abrir(titulo) {
  $('sheetTitle').textContent = titulo;
  paper.replaceChildren();
  if (!sheet.open) sheet.showModal();
  paper.scrollTop = 0;
}
$('closeSheet').onclick = () => sheet.close();
function apuntar(text, i = index) {
  if (!part(i).notas.includes(text)) part(i).notas.push(text);
}
function libro() {
  abrir('Mi cuaderno');
  pieza(paper, 'small', escenario.practica + '    ·    ' + hora());
  if (escenario.bienvenida) pieza(paper, 'p', escenario.bienvenida);
  casos.forEach((n, i) => {
    const p = part(i);
    pieza(
      paper,
      'h3',
      n.nombre + ' · ' + (saved(n) ? 'Resuelto' : p.iniciado ? n.pasos[p.paso].titulo : 'Pendiente'),
    );
    if (!p.iniciado) pieza(paper, 'p', escenario.tablero ? n.inicio : escenario.id === 'taller' ? n.pasos[0].pregunta + '. ' + n.nota : n.detalle);
    else {
      const d = document.createElement('details');
      paper.append(d);
      pieza(d, 'summary', escenario.tablero ? 'Objetivo y datos del encargo' : 'Conversación con ' + n.nombre);
      pieza(d, 'p', n.inicio);
      for (const k of p.charla) {
        pieza(d, 'strong', n.charla[k][0]);
        pieza(d, 'p', n.charla[k][1]);
      }
      if (p.fase !== 'intro') pieza(d, 'p', n.detalle);
      for (const paso of n.pasos.slice(0, p.paso + 1)) if (paso.voz) pieza(d, 'p', paso.voz);
      if (['end', 'finish'].includes(p.fase)) pieza(d, 'p', n.desenlace);
    }
    for (const texto of p.notas) pieza(paper, 'p', '✓ ' + texto, 'evidence');
    if (p.hist.length) {
      const d = pieza(paper, 'details', '');
      pieza(d, 'summary', 'Comandos utilizados');
      pieza(d, 'pre', [...new Set(p.hist)].join('\n'));
    }
    if (escenario.tablero && bloqueado(n)) return;
    boton(
      paper,
      escenario.tablero ? 'Abrir ' + n.nombre : saved(n) ? 'Ver resumen de ' + n.nombre : (p.iniciado ? 'Retomar con ' : 'Hablar con ') + n.nombre,
      () => {
        sheet.close();
        navigate(i);
      },
    );
  });
  if (juego.visitas.length) pieza(paper, 'p', juego.visitas.join('\n'), 'evidence');
  pieza(paper, 'h3', 'Mis apuntes');
  const area = pieza(paper, 'textarea', '');
  area.value = juego.apuntes;
  area.maxLength = 4000;
  area.placeholder = 'Anota aquí lo que quieras recordar…';
  area.setAttribute('aria-label', 'Mis apuntes');
  area.oninput = () => {
    juego.apuntes = area.value;
    guardar();
  };
  pieza(paper, 'small', sinGuardar ? 'Solo en esta pestaña' : 'Guardado automático en este navegador');
  if (completos()) boton(paper, juego.fin ? 'Informe del turno' : 'Hablar con el profesor', examen, 'action');
}
$('book').onclick = $('bookPC').onclick = libro;
function visitar(tipo) {
  const recurso = recursos[tipo];
  if (!recurso) return;
  const { titulo, dialogo, texto, indicio, nota } = recurso;
  abrir(titulo);
  if (dialogo) pieza(paper, 'p', dialogo);
  pieza(paper, 'pre', texto);
  if (!juego.visitas.includes(texto)) juego.visitas.push(texto);
  if (indicio && !juego.indicios.includes(indicio)) juego.indicios.push(indicio);
  const i = casos.findIndex((c) => c.id === recurso.caso);
  if (i >= 0) {
    const n = casos[i],
      p = part(i);
    if (nota) apuntar(nota, i);
    if (yaConsultado(n.pasos[p.paso])) {
      if (p.paso === n.pasos.length - 1) p.fase = 'end';
      else p.paso++;
      p.pista = 0;
      if (index === i && phase === 'pc') scene(p.fase);
    }
    boton(
      paper,
      (p.iniciado ? 'Volver con ' : 'Hablar con ') + n.nombre,
      () => {
        sheet.close();
        navigate(i);
      },
      'action',
    );
  }
  guardar();
  boton(paper, 'Cerrar', () => sheet.close());
}

function mostrarFallos(box, fallos) {
  if (!fallos?.length) {
    pieza(box, 'p', 'No hay fallos anotados.');
    return;
  }
  for (const fallo of fallos) {
    const fila = pieza(box, 'div', '', 'attempt');
    pieza(fila, 'small', fallo.contexto + (fallo.veces > 1 ? ' · ' + fallo.veces + ' intentos' : ''));
    pieza(fila, 'p', fallo.intento, 'attemptAnswer');
    pieza(fila, 'p', fallo.pista);
  }
}

function resumenNivel() {
  if (!juego.fin) return;
  abrir('Resumen del nivel');
  pieza(paper, 'small', 'NIVEL ' + escenario.numero + ' COMPLETADO · ' + hora());
  pieza(paper, 'p', escenario.despedida);
  for (const [i, alumno] of casos.entries()) {
    const progreso = part(i);
    const ficha = pieza(paper, 'details', '', 'guideCase ' + alumno.so);
    ficha.open = i === 0;
    const cabecera = pieza(ficha, 'summary', '');
    pieza(cabecera, 'strong', alumno.nombre);
    pieza(cabecera, 'small', alumno.sistema);
    const cuerpo = pieza(ficha, 'div', '', 'guideBody');
    pieza(cuerpo, 'p', alumno.resumen);
    pieza(cuerpo, 'h4', 'Fallos y pistas');
    mostrarFallos(cuerpo, progreso.fallos);
    if (progreso.ayudas) pieza(cuerpo, 'small', 'Pistas pedidas · ' + progreso.ayudas);
    pieza(cuerpo, 'h4', 'Comandos que usaste');
    const guia = guiaCaso(alumno);
    const equivalencias = new Map();
    for (const paso of alumno.pasos) {
      for (const [clave, , , comando] of paso.pruebas ?? []) {
        const usado = progreso.ordenes?.[clave];
        if (usado) equivalencias.set(usado, comando);
      }
    }
    const fallidos = new Set((progreso.fallos ?? []).filter((f) => f.tipo === 'orden').map((f) => f.intento));
    const ordenes = new Set([...progreso.hist.filter((cmd) => !fallidos.has(cmd)), ...equivalencias.keys()]);
    const lista = pieza(cuerpo, 'dl', '', 'guideCommands');
    for (const comando of ordenes) {
      pieza(pieza(lista, 'dt', ''), 'code', comando);
      const descripcion = guia.get(equivalencias.get(comando) ?? comando);
      if (descripcion) pieza(lista, 'dd', descripcion);
    }
    if (!ordenes.size) pieza(cuerpo, 'p', 'Sin comandos guardados.');

  }
  const repasoFinal = pieza(paper, 'details', '', 'guideCase');
  pieza(repasoFinal, 'summary', 'Repaso con el profe');
  mostrarFallos(pieza(repasoFinal, 'div', '', 'guideBody'), juego.fallos);
  pieza(paper, 'p', escenario.aprendizaje);
  if (phase !== 'map') boton(paper, 'Volver al mapa', () => {
    sheet.close();
    navigate(-1);
  }, 'action returnMap');
  boton(paper, 'Consultar el cuaderno', libro);
  boton(paper, 'Repetir preguntas', () => {
    if (phase === 'map') {
      sheet.close();
      navigate(-2, { alLlegar: repetirPreguntas });
    } else repetirPreguntas();
  });
}

function repetirPreguntas() {
  juego.quiz = 0;
  guardar();
  examen();
}

$('levelGuide').onclick = () => {
  fx('talk');
  resumenNivel();
};
