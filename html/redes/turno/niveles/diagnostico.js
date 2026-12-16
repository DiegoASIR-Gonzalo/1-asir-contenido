'use strict';

// Cada fila describe una prueba, sus variantes y la salida observada en ese puesto.
function registrarGuardia(nivel) {
  const windows = nivel.id === 'oficina';
  function normalizar(texto) {
    const limpio = texto.trim().replace(/\s+/g, ' ');
    if (windows) {
      return limpio.toLowerCase().replace(/^netstat -([ano]+)$/, (_, flags) => 'netstat -' + [...flags].sort().join(''));
    }
    return limpio.replace(/^sudo /, '').replace(/^ss -([tulnap]+)$/, (_, flags) => 'ss -' + [...flags].sort().join(''));
  }
  const casos = nivel.mesas.map((mesa, puesto) => {
    const pruebas = mesa.pruebas.map(([pregunta, comando, pista, salida, nota, ...variantes], i) => ({
      clave: mesa.id + '-' + i, pregunta, comando, pista, salida, nota,
      acepta: [comando, ...variantes].map(normalizar),
    }));
    const [pregunta, opciones, ok, razon] = mesa.decision;
    return {
      id: mesa.id, nombre: mesa.nombre, puesto, final: puesto === nivel.mesas.length - 1,
      so: windows ? 'windows' : 'debian', sistema: windows ? 'Windows 11 · PowerShell' : 'Debian 13 · Bash',
      prompt: windows ? 'PS C:\\Aula> ' : mesa.id + '@guardia:~$ ',
      cabecera: mesa.titulo, inicio: mesa.inicio, detalle: mesa.detalle, ayuda: pruebas[0].pista,
      charla: [['¿Qué has probado ya?', mesa.antecedente]],
      desenlace: mesa.cierre, resumen: razon, pruebas,
      guia: { ordenes: Object.fromEntries(pruebas.map(p => [p.comando, p.nota])) },
      pasos: [
        { id: 'terminal', titulo: mesa.titulo, pruebas: pruebas.map(p => [p.clave, p.pregunta, p.pista, p.comando, p.nota]) },
        { id: 'decision', titulo: 'Tu diagnóstico', pregunta, opciones, ok, pista: mesa.pista,
          fallos: opciones.map(() => razon), cambio: razon },
      ],
      defensa: { pregunta: mesa.evidencia, pruebas: pruebas.map(p => p.clave),
        correcta: pruebas[mesa.indice].clave, acierto: pruebas[mesa.indice].nota, fallo: mesa.pista },
    };
  });
  registrarNivel({
    ...nivel, casos, diagnostico: true,
    simular(entrada, { caso, progreso }) {
      const texto = normalizar(entrada);
      const pruebas = caso.pruebas;
      const hechos = progreso?.hechos ?? [];
      const siguiente = pruebas.find(p => !hechos.includes(p.clave));
      const prueba = siguiente?.acepta.includes(texto)
        ? siguiente
        : pruebas.findLast(p => p.acepta.includes(texto) && hechos.includes(p.clave))
          ?? pruebas.find(p => p.acepta.includes(texto));
      if (!prueba) return ['Orden no reconocida en este puesto.', null, 'Revisa la orden, sus opciones y el destino.', true];
      if (prueba !== siguiente && !hechos.includes(prueba.clave))
        return ['Antes de seguir, completa la comprobación pendiente.', null, siguiente.pregunta];
      return [prueba.salida, prueba.clave];
    },
    sugerir(caso, anteriores) {
      const inicio = normalizar(anteriores.join(' '));
      return [...new Set(caso.pruebas.map(p => p.comando.split(' '))
        .filter(tokens => normalizar(tokens.slice(0, anteriores.length).join(' ')) === inicio)
        .map(tokens => tokens[anteriores.length]).filter(Boolean))];
    },
  });
}

// El examen utiliza una prueba independiente por mesa, sin alterar la partida.
function examenGuardia() {
  const preguntas = escenario.examen.map(([mesa, indice]) => casos[mesa].pruebas[indice]);
  const respuestas = [];
  function preguntar() {
    const i = respuestas.length;
    const prueba = preguntas[i];
    abrir('Examen corto · ' + (i + 1) + ' de ' + preguntas.length);
    pieza(paper, 'small', casos[0].sistema);
    pieza(paper, 'p', prueba.pregunta);
    const form = pieza(paper, 'form', '', 'labForm');
    const entrada = pieza(form, 'input', '');
    entrada.placeholder = 'Escribe el comando';
    entrada.setAttribute('aria-label', 'Comando');
    entrada.autocomplete = 'off';
    entrada.required = true;
    pieza(form, 'button', i + 1 === preguntas.length ? 'Entregar examen' : 'Siguiente', 'action');
    form.onsubmit = e => {
      e.preventDefault();
      const caso = casos[escenario.examen[i][0]];
      const hechos = caso.pruebas.slice(0, escenario.examen[i][1]).map(p => p.clave);
      const [, clave] = escenario.simular(entrada.value, { caso, progreso: { hechos } });
      respuestas.push({ texto: entrada.value, bien: clave === prueba.clave });
      if (respuestas.length < preguntas.length) return preguntar();
      abrir('Corrección · ' + respuestas.filter(r => r.bien).length + ' de ' + preguntas.length);
      respuestas.forEach(({ texto, bien }, j) => {
        pieza(paper, 'h3', preguntas[j].pregunta);
        pieza(paper, 'pre', (bien ? '✓ ' : '✗ ') + texto);
        if (!bien) pieza(paper, 'pre', preguntas[j].comando, 'evidence');
        pieza(paper, 'p', preguntas[j].nota);
      });
      boton(paper, 'Repetir examen', examenGuardia, 'action');
      boton(paper, 'Volver al mapa', () => sheet.close());
    };
    entrada.focus();
  }
  preguntar();
}
