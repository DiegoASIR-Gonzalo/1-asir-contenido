'use strict';

// Se carga antes de los niveles. Las definiciones solo contienen datos y funciones puras.
const niveles = new Map();

function registrarNivel(nivel) {
  const { id, casos, repaso, recursos = {} } = nivel;
  const exigir = (ok, mensaje) => {
    if (!ok) throw new Error('Nivel ' + id + ' · ' + mensaje);
  };
  exigir(/^[a-z0-9-]+$/.test(id || '') && !niveles.has(id), 'ID ausente o repetido');
  exigir(casos.length && repaso.length, 'Faltan casos o preguntas finales');
  const ids = new Set(['mapa', 'aula']);
  const puestos = new Set();
  for (const caso of casos) {
    exigir(/^[a-z0-9-]+$/.test(caso.id || '') && !ids.has(caso.id), 'Caso inválido o repetido: ' + caso.id);
    ids.add(caso.id);
    exigir(
      Number.isInteger(caso.puesto) && caso.puesto >= 0 && !puestos.has(caso.puesto),
      'Puesto inválido o duplicado: ' + caso.puesto,
    );
    puestos.add(caso.puesto);
    exigir(caso.pasos.length, 'Sin pasos: ' + caso.id);
    const claves = new Set(),
      pasos = new Set();
    for (const paso of caso.pasos) {
      exigir(paso.id && !pasos.has(paso.id), 'Paso sin ID o duplicado: ' + paso.titulo);
      pasos.add(paso.id);
      const tipo = [paso.pruebas, paso.opciones, paso.comparar, paso.aplicar, paso.web, paso.laboratorio].filter(Boolean);
      exigir(tipo.length === 1, 'Se espera una acción en ' + paso.titulo);
      if (paso.laboratorio) {
        exigir(nivel.laboratorio && paso.ficha && paso.pregunta && paso.pista, 'Encargo de red incompleto: ' + paso.id);
      } else if (paso.pruebas) {
        exigir(
          paso.pruebas.length && typeof nivel.simular === 'function',
          'Terminal incompleta: ' + paso.titulo,
        );
        for (const [clave, pregunta, pista, comando, nota] of paso.pruebas) {
          exigir(
            clave && pregunta && pista && comando && nota && !claves.has(clave),
            'Prueba incompleta o repetida: ' + clave,
          );
          claves.add(clave);
        }
      } else {
        exigir(paso.pregunta && paso.pista, 'Falta pregunta o pista en ' + paso.titulo);
        if (paso.opciones)
          exigir(
            paso.opciones[paso.ok] && paso.fallos?.length === paso.opciones.length,
            'Revisa opciones en ' + paso.titulo,
          );
        if (paso.comparar)
          exigir(
            paso.accion && recursos[paso.comparar]?.indicio && recursos[paso.comparar].caso === caso.id,
            'Referencia desconocida: ' + paso.comparar,
          );
      }
    }
    if (caso.defensa) {
      const { pregunta, pruebas, correcta, acierto, fallo } = caso.defensa;
      exigir(pregunta && acierto && fallo && pruebas?.length > 1 &&
        new Set(pruebas).size === pruebas.length && pruebas.includes(correcta) &&
        pruebas.every((clave) => claves.has(clave)), 'Revisa la pregunta final de ' + caso.id);
    }
  }
  for (const recurso of Object.values(recursos)) {
    if (recurso.puesto != null) {
      exigir(!puestos.has(recurso.puesto), 'Puesto ocupado: ' + recurso.puesto);
      puestos.add(recurso.puesto);
    }
    if (recurso.caso)
      exigir(
        casos.some((c) => c.id === recurso.caso),
        'Caso desconocido: ' + recurso.caso,
      );
  }
  for (const [pregunta, opciones, respuesta, motivo] of repaso) {
    exigir(pregunta && opciones[respuesta] && motivo, 'Pregunta de repaso incompleta');
  }
  niveles.set(id, nivel);
}

function guiaCaso(caso) {
  const ordenes = new Map(caso.pasos.some((p) => p.laboratorio) ? Object.entries(caso.guia?.ordenes ?? {}) : []);
  for (const paso of caso.pasos) {
    for (const [, pregunta, , comando] of paso.pruebas ?? []) {
      if (!ordenes.has(comando)) ordenes.set(comando, caso.guia?.ordenes?.[comando] ?? pregunta);
    }
  }
  return ordenes;
}

function clavePartida(nivel) {
  return 'turno-redes:' + nivel.id;
}

// Una reparación afecta al monitor y a los comandos a partir del paso siguiente.
function reparado(caso, progreso) {
  return (
    progreso.fase === 'finish' ||
    progreso.fase === 'end' ||
    caso.pasos.some((paso, i) => i < progreso.paso && paso.repara)
  );
}

function ejecutarOrden(nivel, caso, progreso, entrada) {
  return nivel.simular(entrada, {
    caso,
    paso: caso.pasos[progreso.paso],
    cambio: reparado(caso, progreso),
  });
}

// Completa únicamente la palabra bajo el cursor y conserva el resto de la orden.
function completarOrden(nivel, caso, texto, cursor) {
  const izquierda = texto.slice(0, cursor);
  const prefijo = izquierda.match(/\S*$/)[0];
  const inicio = cursor - prefijo.length;
  const derecha = texto.slice(cursor);
  // Si el cursor está justo entre dos palabras, la palabra de la derecha no
  // forma parte de lo que se está completando y debe conservarse intacta.
  const fin = cursor + (prefijo ? (derecha.match(/^\S*/) || [''])[0].length : 0);
  const anteriores = texto.slice(0, inicio).match(/\S+/g) ?? [];
  const normalizar = (s) => (caso.so === 'windows' ? s.toLowerCase() : s);
  const opciones = (nivel.sugerir?.(caso, anteriores) ?? [])
    .filter((s) => normalizar(s).startsWith(normalizar(prefijo)))
    .sort();
  if (!opciones.length) return { texto, cursor, opciones };
  let comun = opciones[0];
  while (!normalizar(opciones.at(-1)).startsWith(normalizar(comun))) comun = comun.slice(0, -1);
  if (opciones.length > 1 && comun.length <= prefijo.length) return { texto, cursor, opciones };
  const resto = texto.slice(fin);
  if (opciones.length === 1 && !resto) comun += ' ';
  return { texto: texto.slice(0, inicio) + comun + resto, cursor: inicio + comun.length, opciones };
}

function siguienteCaso(casos, actual, resuelto) {
  for (let salto = 1; salto <= casos.length; salto++) {
    const i = (actual + salto) % casos.length;
    if (!resuelto(casos[i])) return i;
  }
  return -1;
}

