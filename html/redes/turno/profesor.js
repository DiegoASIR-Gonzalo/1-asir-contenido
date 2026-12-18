'use strict';

function examen() {
  if (!completos()) return;
  if (juego.quiz >= repaso.length) {
    if (!juego.fin) {
      juego.fin = true;
      guardar();
      $('hour').textContent = hora();
      if (!escenario.tablero) buildRoom();
      if (ac && effects && sound)
        for (const [i, n] of [81, 76, 81, 76].entries())
          tone(fxBus, n, ac.currentTime + i * 0.35, 0.85, 0.16, 'sine');
    }
    resumenNivel();
    return;
  }
  const [pregunta, opciones, ok, razon] = repaso[juego.quiz];
  abrir('El profesor');
  pieza(paper, 'small', (escenario.tablero ? 'FIN DE TURNO   ·   ' : 'ANTES DEL RECREO   ·   ') + (juego.quiz + 1) + ' DE ' + repaso.length);
  pieza(paper, 'p', pregunta);
  const feedback = pieza(paper, 'p', '', 'evidence');
  feedback.hidden = true;
  const buttons = opciones.map((op, i) =>
    boton(paper, op, () => {
      feedback.hidden = false;
      feedback.textContent = razon;
      if (i !== ok) {
        buttons[i].classList.add('wrong');
        anotarFallo(juego, pregunta, op, razon);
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
    juego.quiz === repaso.length - 1 ? (escenario.tablero ? 'Ver resumen' : 'Salir al recreo') : 'Siguiente pregunta',
    examen,
    'action',
  );
  seguir.hidden = true;
  boton(paper, 'Volver al mapa', () => {
    sheet.close();
    navigate(-1);
  }, 'link');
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
    if (saved(n) || bloqueado(n)) return;
    const p = part(i),
      paso = n.pasos[p.paso];
    boton(paper, n.nombre + ' · ' + paso.titulo, () => {
      sheet.close();
      navigate(i);
      if (phase === 'pc' && paso.laboratorio) ayudaTaller();
      else if (phase === 'pc') ayudar();
      else if (phase !== 'end') aside(n.ayuda, 'prof');
    });
  });
}

function preguntarPrueba() {
  const { defensa } = caso;
  const progreso = part();
  progreso.defensaIniciada = true;
  guardar();
  abrir('El profesor');
  fx('talk');
  pieza(paper, 'small', 'ANTES DE CERRAR EL CASO · ' + caso.nombre);
  pieza(paper, 'h3', defensa.pregunta);
  pieza(paper, 'p', 'Elige la prueba en tu terminal.');
  const opciones = pieza(paper, 'div', '', 'proofOptions');
  const aviso = pieza(paper, 'p', '', 'evidence');
  aviso.hidden = !progreso.pruebaExplicada;
  aviso.setAttribute('role', 'status');
  aviso.textContent = progreso.pruebaExplicada ? defensa.acierto : '';
  const seguir = boton(paper, 'Cerrar el caso', () => {
    sheet.close();
    terminarCaso();
  }, 'action');
  seguir.hidden = !progreso.pruebaExplicada;
  for (const clave of defensa.pruebas) {
    const paso = caso.pasos.find((p) => p.pruebas?.some(([id]) => id === clave));
    const prueba = paso.pruebas.find(([id]) => id === clave);
    const comando = progreso.ordenes?.[clave] || prueba[3];
    // Las partidas antiguas solo guardaban el comando. Reconstruimos su salida en el paso original.
    const salida = progreso.salidas?.[clave] ??
      ejecutarOrden(escenario, caso, { fase: 'pc', paso: caso.pasos.indexOf(paso) }, comando)[0];
    const correcta = clave === defensa.correcta;
    const botonPrueba = boton(opciones, '', () => {
      aviso.hidden = false;
      if (!correcta) {
        fx('bad');
        aviso.textContent = defensa.fallo;
        botonPrueba.classList.add('wrong');
        anotarFallo(progreso, defensa.pregunta, comando, defensa.fallo);
        return;
      }
      fx('ok');
      progreso.pruebaExplicada = true;
      guardar();
      aviso.textContent = defensa.acierto;
      botonPrueba.classList.add('right');
      opciones.querySelectorAll('button').forEach((b) => (b.disabled = true));
      seguir.hidden = false;
      seguir.focus();
    }, 'option proof');
    botonPrueba.disabled = !!progreso.pruebaExplicada;
    botonPrueba.classList.toggle('right', correcta && !!progreso.pruebaExplicada);
    const etiqueta = pieza(botonPrueba, 'code', caso.prompt + comando);
    const texto = pieza(botonPrueba, 'span', salida.trim(), 'proofOutput');
    etiqueta.id = 'orden-' + clave;
    texto.id = 'salida-' + clave;
    botonPrueba.setAttribute('aria-labelledby', etiqueta.id + ' ' + texto.id);
  }
  boton(paper, 'Volver al mapa', () => {
    sheet.close();
    navigate(-1);
  }, 'link');
}
