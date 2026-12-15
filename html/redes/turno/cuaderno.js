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
  casos.forEach((n, i) => {
    const p = part(i);
    pieza(
      paper,
      'h3',
      n.nombre + ' · ' + (saved(n) ? 'Resuelto' : p.iniciado ? n.pasos[p.paso].titulo : 'Pendiente'),
    );
    if (!p.iniciado) pieza(paper, 'p', 'Acércate a su mesa para hablar.');
    else {
      const d = document.createElement('details');
      paper.append(d);
      pieza(d, 'summary', 'Conversación con ' + n.nombre);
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
      pieza(d, 'summary', 'Órdenes probadas');
      pieza(d, 'pre', [...new Set(p.hist)].join('\n'));
    }
    boton(
      paper,
      saved(n) ? 'Ver resumen de ' + n.nombre : (p.iniciado ? 'Retomar con ' : 'Hablar con ') + n.nombre,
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
