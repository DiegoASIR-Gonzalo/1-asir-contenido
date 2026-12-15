'use strict';

function examen() {
  if (!completos()) return;
  if (juego.quiz >= repaso.length) {
    if (!juego.fin) {
      juego.fin = true;
      guardar();
      $('hour').textContent = hora();
      buildRoom();
      if (ac && effects && sound)
        for (const [i, n] of [81, 76, 81, 76].entries())
          tone(fxBus, n, ac.currentTime + i * 0.35, 0.85, 0.16, 'sine');
    }
    abrir('¡Recreo!');
    pieza(paper, 'small', hora() + '   ·   NIVEL ' + escenario.numero + ' COMPLETADO');
    pieza(paper, 'p', escenario.despedida);
    for (const n of casos) pieza(paper, 'p', n.resumen, 'evidence');
    pieza(
      paper,
      'h3',
      casos.length +
        ' ' +
        (casos.length === 1 ? 'incidencia' : 'incidencias') +
        ' · ' +
        repaso.length +
        '/' +
        repaso.length +
        ' aciertos',
    );
    const ordenes = new Set(juego.puestos.flatMap((p) => p.hist));
    pieza(
      paper,
      'small',
      ordenes.size +
        ' órdenes distintas   ·   ' +
        juego.puestos.reduce((s, p) => s + p.hechos.length, 0) +
        ' pruebas anotadas',
    );
    pieza(paper, 'p', escenario.aprendizaje);
    boton(
      paper,
      'Volver al mapa',
      () => {
        sheet.close();
        navigate(-1);
      },
      'action returnMap',
    );
    boton(paper, 'Consultar el cuaderno', libro);
    boton(paper, 'Repetir preguntas', () => {
      juego.quiz = 0;
      guardar();
      examen();
    });
    return;
  }
  const [pregunta, opciones, ok, razon] = repaso[juego.quiz];
  abrir('El profesor');
  pieza(paper, 'small', 'ANTES DEL RECREO   ·   ' + (juego.quiz + 1) + ' DE ' + repaso.length);
  pieza(paper, 'p', pregunta);
  const feedback = pieza(paper, 'p', '', 'evidence');
  feedback.hidden = true;
  const buttons = opciones.map((op, i) =>
    boton(paper, op, () => {
      feedback.hidden = false;
      feedback.textContent = razon;
      if (i !== ok) {
        buttons[i].classList.add('wrong');
        fx('bad');
        return;
      }
      fx('ok');
      buttons.forEach((b) => (b.disabled = true));
      buttons[i].classList.add('right');
      pista.hidden = true;
      juego.quiz++;
      guardar();
      seguir.hidden = false;
      seguir.focus();
    }),
  );
  const pista = boton(
    paper,
    'Pedir pista',
    () => {
      feedback.hidden = false;
      feedback.textContent = razon;
      pista.textContent = 'Mostrar respuesta';
      pista.onclick = () => {
        buttons[ok].classList.add('right');
        buttons[ok].focus();
        feedback.textContent = 'Elige «' + opciones[ok] + '». ' + razon;
      };
    },
    'link',
  );
  const seguir = boton(
    paper,
    juego.quiz === repaso.length - 1 ? 'Salir al recreo' : 'Siguiente pregunta',
    examen,
    'action',
  );
  seguir.hidden = true;
}
function profe() {
  teacherStop = t;
  fx('talk');
  if (completos()) return examen();
  abrir('El profesor');
  pieza(
    paper,
    'p',
    '«Haz una prueba cada vez. Si te pierdes, tu cuaderno guarda lo que ya sabes. ¿En qué mesa estamos?»',
  );
  casos.forEach((n, i) => {
    if (saved(n)) return;
    const p = part(i),
      paso = n.pasos[p.paso];
    boton(paper, n.nombre + ' · ' + paso.titulo, () => {
      sheet.close();
      navigate(i);
      if (phase === 'pc') ayudar();
      else if (phase !== 'end') aside(n.ayuda, 'prof');
    });
  });
}
