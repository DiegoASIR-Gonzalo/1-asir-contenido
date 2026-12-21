'use strict';

function pintarANSI(elemento, texto) {
  const colores = ['#242331','#e87574','#7fd6a4','#f0c674','#78a8ff','#d29bff','#65d9df','#e8e4df'];
  let estilo = {}, posicion = 0;
  const secuencia = /\x1b\[([\d;]*)m/g;
  const tramo = (contenido) => {
    if (!contenido) return;
    const nodo = document.createElement('span');
    nodo.textContent = contenido;
    Object.assign(nodo.style, estilo);
    elemento.append(nodo);
  };
  elemento.replaceChildren();
  for (const match of texto.matchAll(secuencia)) {
    tramo(texto.slice(posicion, match.index));
    for (const codigo of (match[1] || '0').split(';').map(Number)) {
      if (codigo === 0) estilo = {};
      else if (codigo === 1) estilo.fontWeight = '700';
      else if (codigo >= 30 && codigo <= 37) estilo.color = colores[codigo - 30];
      else if (codigo >= 90 && codigo <= 97) estilo.color = colores[codigo - 90];
      else if (codigo === 39) delete estilo.color;
      else if (codigo === 4) estilo.textDecoration = 'underline';
      else if (codigo === 24) delete estilo.textDecoration;
    }
    posicion = match.index + match[0].length;
  }
  tramo(texto.slice(posicion));
}

function terminalPractica(box, prompt, historial, ejecutar, { borrador = '', alEscribir = () => {}, completar = null, ordenes = [] } = {}) {
  const salida = pieza(box, 'pre', '', 'labLog');
  salida.tabIndex = 0;
  salida.setAttribute('aria-label', 'Salida de la terminal');
  const pintar = () => {
    pintarANSI(salida, historial.slice(-45).join('\n\n') || 'Terminal del equipo');
    salida.scrollTop = salida.scrollHeight;
  };
  pintar();
  const form = pieza(box, 'form', '', 'labForm');
  const prefijo = pieza(form, 'span', '', 'labPrompt');
  function pintarPrefijo() {
    prefijo.replaceChildren();
    const texto = (typeof prompt === 'function' ? prompt() : prompt).trimEnd();
    const partes = texto.match(/^(.+@[^:]+):(.+?)([$#])$/);
    if (!partes) { prefijo.textContent = texto; return; }
    pieza(prefijo, 'span', partes[1], 'labPromptUser');
    pieza(prefijo, 'span', ':');
    pieza(prefijo, 'span', partes[2], 'labPromptPath');
    pieza(prefijo, 'span', partes[3], 'labPromptSymbol');
  }
  pintarPrefijo();
  const entrada = pieza(form, 'input', '');
  entrada.setAttribute('aria-label', 'Comando Linux');
  entrada.autocomplete = 'off';
  entrada.spellcheck = false;
  entrada.maxLength = 400;
  entrada.value = borrador;
  let posicionHistorial = ordenes.length;
  let borradorHistorial = entrada.value;
  entrada.oninput = () => {
    posicionHistorial = ordenes.length;
    borradorHistorial = entrada.value;
    alEscribir(entrada.value);
  };
  entrada.onkeydown = (e) => {
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault();
      if (posicionHistorial === ordenes.length) borradorHistorial = entrada.value;
      posicionHistorial = clamp(posicionHistorial + (e.key === 'ArrowUp' ? -1 : 1), 0, ordenes.length);
      entrada.value = ordenes[posicionHistorial] ?? borradorHistorial;
      entrada.setSelectionRange(entrada.value.length, entrada.value.length);
      return;
    }
    if (e.key !== 'Tab') return;
    if (e.shiftKey || e.altKey || e.ctrlKey || e.metaKey || !completar) return;
    e.preventDefault();
    posicionHistorial = ordenes.length;
    borradorHistorial = entrada.value;
    const cursor = entrada.selectionStart;
    const res = completar(entrada.value, cursor);
    if (!res.opciones.length) return;
    const sinCambio = res.texto === entrada.value;
    if (!sinCambio) {
      entrada.value = res.texto;
      entrada.setSelectionRange(res.cursor, res.cursor);
      alEscribir(entrada.value);
    }
    // Si Tab no puede alargar el prefijo, enseña las alternativas a la
    // primera pulsación. Si sí lo alargó, la siguiente Tab las muestra.
    if (res.opciones.length > 1 && sinCambio) {
      historial.push(res.opciones.join('   '));
      pintar();
    }
  };
  const enviar = pieza(form, 'button', 'Ejecutar', 'action');
  enviar.type = 'submit';
  form.onsubmit = (e) => {
    e.preventDefault();
    const comando = entrada.value.trim();
    if (!comando) return;
    ordenes.push(comando);
    if (ordenes.length > 60) ordenes.shift();
    posicionHistorial = ordenes.length;
    entrada.value = '';
    borradorHistorial = '';
    alEscribir('');
    entrada.disabled = true;
    enviar.disabled = true;
    const espera = Math.min(280, 65 + comando.length * 3);
    setTimeout(() => {
      if (comando === 'clear') historial.length = 0;
      else historial.push('\x1b[32m' + (typeof prompt === 'function' ? prompt() : prompt) + comando + '\x1b[0m');
      const resultado = ejecutar(comando);
      if (resultado && comando !== 'clear') historial.push(resultado);
      if (historial.length > 100) historial.splice(0, historial.length - 100);
      pintarPrefijo();
      entrada.disabled = false;
      enviar.disabled = false;
      pintar();
      entrada.focus();
    }, espera);
  };
  return { salida, entrada };
}

function puestoInteractivo(box, datos, paso, maquina, hooks) {
  const cabecera = pieza(box, 'div', '', 'labDesk');
  const contadores = pieza(cabecera, 'div', '', 'labLights');
  const luces = ['IPv4', 'Ruta', 'DNS'].map((nombre) => pieza(contadores, 'span', nombre, 'labLight'));
  function actualizarLuces() {
    const { fuera, nombres } = redTaller.aplicable(maquina);
    [!!maquina.activa.ip, fuera, nombres].forEach((activo, i) => {
      luces[i].classList.toggle('on', activo);
      luces[i].setAttribute('aria-label', luces[i].textContent + (activo ? ' disponible' : ' pendiente'));
    });
  }
  actualizarLuces();
  const hoja = pieza(cabecera, 'div', '', 'labTicket');
  pieza(hoja, 'h3', paso.pregunta);
  pieza(hoja, 'p', paso.ficha);
  const feedback = pieza(box, 'p', '', 'labFeedback');
  feedback.setAttribute('role', 'status');
  feedback.hidden = true;
  const avisar = (texto) => {
    feedback.textContent = texto;
    feedback.hidden = !texto;
  };
  const editor = pieza(box, 'div', '', 'labEditor');
  editor.hidden = true;
  const titulo = pieza(editor, 'label', '', 'labFile');
  const campo = pieza(titulo, 'textarea', '');
  campo.spellcheck = false;
  campo.maxLength = 3200;
  campo.rows = 7;
  const nombre = pieza(titulo, 'strong', '');
  titulo.prepend(nombre);
  let archivo = '';
  campo.oninput = () => {
    maquina.borradores[archivo] = campo.value;
    hooks.guardar();
  };
  const guardarArchivo = () => {
    maquina.archivos[archivo] = campo.value;
    delete maquina.borradores[archivo];
    maquina.eventos.push('Guardaste ' + archivo);
    hooks.guardar();
    avisar('Archivo guardado. La interfaz mantiene sus valores hasta aplicar la configuración.');
    fx('ok');
  };
  const salirEditor = () => {
    if (campo.value !== maquina.archivos[archivo] && window.confirm('¿Guardar los cambios antes de salir de Nano?')) guardarArchivo();
    maquina.ultima = '';
    editor.hidden = true;
    hooks.guardar();
    terminal.entrada.focus();
  };
  campo.onkeydown = (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
      e.preventDefault();
      guardarArchivo();
    }
    if (e.ctrlKey && e.key.toLowerCase() === 'o') {
      e.preventDefault();
      guardarArchivo();
    }
    if (e.ctrlKey && e.key.toLowerCase() === 'x') {
      e.preventDefault();
      salirEditor();
    }
  };
  pieza(editor, 'small', '^O Guardar · ^X Salir de Nano', 'labNanoHelp');
  function abrirArchivo(ruta) {
    if (!Object.hasOwn(maquina.archivos, ruta)) return;
    archivo = ruta;
    maquina.ultima = ruta;
    nombre.textContent = ruta;
    campo.value = maquina.borradores[ruta] ?? maquina.archivos[ruta];
    editor.hidden = false;
  }
  const consola = pieza(box, 'div', '', 'labConsole');
  maquina.historial ??= [];
  const terminal = terminalPractica(consola, () => redTaller.prompt(maquina, datos.prompt), maquina.historial, (cmd) => {
    hooks.orden(cmd);
    const [texto, accion, ruta] = redTaller.orden(maquina, cmd);
    actualizarLuces();
    if (accion === 'editor') {
      abrirArchivo(ruta);
      campo.focus({ preventScroll: true });
    }
    if (accion === 'error') hooks.fallo(cmd, texto);
    if (accion === 'reinicio') {
      maquina.eventos.push('Reiniciaste el equipo');
      if (!quiet) {
        const arranque = pieza(consola, 'div', '', 'arranqueDebian');
        for (const linea of ['Debian GNU/Linux 13', 'Iniciando la interfaz enp0s3…', maquina.arranqueRed === 'FAILED' ? 'FAILED · interfaz sin IPv4' : maquina.arranqueRed === 'DEGRADED' ? 'WARNING · conectividad parcial' : maquina.activa.ip || 'Sin dirección IPv4']) {
          pieza(arranque, 'span', linea);
        }
        setTimeout(() => arranque.remove(), 1500);
        consola.classList.remove('labBoot');
        void consola.offsetWidth;
        consola.classList.add('labBoot');
      }
      fx('boot');
    } else fx('key');
    avisar('');
    // El historial se añade después de esta devolución.
    queueMicrotask(hooks.guardar);
    return texto;
  }, {
    borrador: maquina.borrador ?? '',
    ordenes: maquina.ordenes ??= [],
    alEscribir: (valor) => { maquina.borrador = valor; hooks.guardar(); },
    completar: (texto, cursor) => completarOrden(escenario, datos, texto, cursor, maquina),
  });
  const herramientas = pieza(box, 'div', '', 'labButtons');
  pieza(herramientas, 'small', 'ls · cat · nano  |  ↑/↓ historial  ·  Tab completar', 'labNanoHelp');
  if (maquina.ultima) abrirArchivo(maquina.ultima);
  if (hooks.ayuda) {
    const panel = pieza(box, 'div', '', 'evidence');
    const pista = boton(herramientas, '', () => cambiarAyuda((hooks.ayuda.progreso.pista + 1) % 3), 'link');
    function pintarAyuda() {
      const grado = hooks.ayuda.progreso.pista;
      panel.hidden = !grado;
      pista.textContent = ['Pedir pista', 'Ver solución', 'Ocultar pista'][grado];
      panel.replaceChildren();
      if (!grado) return;
      pieza(panel, 'p', paso.pista);
      if (grado !== 2) return;
      pieza(panel, 'p', 'Ejecuta los comandos en orden. Si aparece una ruta de archivo, ábrela con sudo nano seguido de la ruta. Guarda con Ctrl+O y sal con Ctrl+X.');
      const lista = pieza(panel, 'ol', '');
      for (const { archivo, texto } of solucionTaller(datos.gestor, paso.laboratorio, maquina)) {
        const item = pieza(lista, 'li', '');
        if (archivo) pieza(item, 'strong', archivo);
        pieza(item, 'pre', texto);
      }
    }
    function cambiarAyuda(grado) {
      hooks.ayuda.progreso.pista = grado;
      if (grado) hooks.ayuda.progreso.ayudas++;
      hooks.guardar();
      pintarAyuda();
      if (grado) panel.scrollIntoView({ block: 'nearest' });
      fx('talk');
    }
    ayudaTaller = () => {
      if (!hooks.ayuda.progreso.pista) cambiarAyuda(1);
      abrir('El profesor');
      pieza(paper, 'p', '«' + paso.pista + '»');
      boton(paper, 'Verlo paso a paso', () => {
        sheet.close();
        cambiarAyuda(2);
      }, 'action');
    };
    boton(herramientas, 'Llamar al profe', ayudaTaller, 'link');
    boton(herramientas, 'Cuaderno', libro, 'link');
    pintarAyuda();
  }
  boton(herramientas, hooks.etiqueta, () => {
    const fallos = redTaller.comprobar(maquina, paso.laboratorio);
    if (!hooks.examen && fallos.length) {
      avisar(fallos.join('\n'));
      hooks.fallo('Entregar la configuración', fallos.join(' '));
      fx('bad');
      return;
    }
    hooks.entregar(fallos);
  }, 'action');
}

function solucionTaller(gestor, { modo, reinicio }, maquina) {
  const { ipFija, puerta, dns, rutas, textoNetwork, textoInterfaces } = redTaller;
  const manual = modo === 'manual';
  const orden = (texto) => ({ texto });
  const editar = (archivo, texto) => ({ archivo, texto });
  let pasos, estado;
  if (gestor === 'nm') {
    pasos = [
      orden('sudo nmcli connection modify Puesto ' + (manual
        ? 'ipv4.method manual ipv4.addresses ' + ipFija + ' ipv4.gateway ' + puerta + ' ipv4.dns ' + dns
        : 'ipv4.method auto ipv4.addresses "" ipv4.gateway "" ipv4.dns ""') + ' ipv4.ignore-auto-dns no'),
      orden('sudo nmcli connection up Puesto'),
    ];
    estado = 'nmcli connection show Puesto';
  } else if (gestor === 'networkd') {
    pasos = [];
    if (manual && maquina.archivos[rutas.archivoDHCP]) {
      pasos.push(orden('sudo mv ' + rutas.archivoDHCP + ' ' + rutas.archivoDHCP + '.bak'));
    }
    if (!manual && !maquina.archivos[rutas.archivoDHCP] && maquina.archivos[rutas.archivoDHCP + '.bak']) {
      pasos.push(orden('sudo mv ' + rutas.archivoDHCP + '.bak ' + rutas.archivoDHCP));
    }
    pasos.push(editar(manual ? rutas.archivoFijo : rutas.archivoDHCP, textoNetwork(manual)), orden('sudo networkctl reload'));
    estado = 'networkctl status enp0s3';
  } else {
    pasos = [editar(rutas.archivoInterfaces, textoInterfaces(manual))];
    if (manual) pasos.push(editar(rutas.archivoDNS, 'nameserver ' + dns + '\n'));
    pasos.push(orden('sudo systemctl restart networking'));
    estado = 'ip -br addr';
  }
  if (reinicio) pasos.push(orden('sudo reboot'));
  pasos.push(orden(estado), orden('ip route'), orden('dig taller.test'));
  return pasos;
}

let ayudaTaller;
function renderLaboratorio(paso, progreso) {
  for (const id of ['companion', 'preview', 'log', 'form', 'editor', 'task']) $(id).hidden = true;
  const box = $('labPanel');
  box.replaceChildren();
  progreso.maquina ??= redTaller.crear(caso.gestor, caso.inicial);
  const maquina = progreso.maquina;
  puestoInteractivo(box, caso, paso, maquina, {
    guardar,
    orden: (cmd) => {
      progreso.hist.push(cmd);
      if (progreso.hist.length > 90) progreso.hist.shift();
    },
    fallo: (cmd, motivo) => anotarFallo(progreso, paso.titulo, cmd, motivo),
    ayuda: { progreso },
    etiqueta: 'Entregar este encargo',
    entregar: () => {
      progreso.hechos.push(paso.id);
      maquina.reinicioInicial = maquina.reinicios;
      maquina.pruebas = {};
      fx('finish');
      avanzar('✓ ' + paso.titulo + ' comprobado.');
    },
  });
  $('screen').scrollTop = 0;
}

function abrirExamenCorto() {
  if (escenario.tablero) return examenCiudad();
  if (escenario.diagnostico) return examenGuardia();
  abrir('Examen corto');
  pieza(paper, 'small', 'PRÁCTICA INDEPENDIENTE · ' + escenario.nombre);
  pieza(paper, 'p', 'Elige un encargo. Verás la corrección al entregarlo.');
  const opciones = pieza(paper, 'div', '', 'examChoices');
  if (escenario.id === 'taller') {
    for (const alumno of casos) {
      for (const paso of alumno.pasos) {
        const { modo } = paso.laboratorio;
        const tipo = modo === 'auto' ? 'DHCP' : 'IP fija';
        const gestor = alumno.gestor === 'interfaces' ? 'ifupdown' : redTaller.nombres[alumno.gestor];
        boton(opciones, alumno.nombre + ' · ' + gestor + ' · ' + tipo, () => examenTaller(alumno, paso), 'option');
      }
    }
  } else {
    for (const alumno of casos) boton(opciones, alumno.sistema, () => examenAula(alumno), 'option');
  }
}

function examenTaller(alumno, clase) {
  const { modo } = clase.laboratorio;
  const paso = { ...clase, ficha: clase.requisitos + '\nComprueba la configuración activa, la ruta y el DNS de taller.test.', laboratorio: { modo } };
  const maquina = redTaller.crear(alumno.gestor, modo === 'auto' ? 'manual' : 'auto');
  const intentos = [];
  abrir(redTaller.nombres[alumno.gestor] + ' · ' + (modo === 'auto' ? 'DHCP' : 'IP fija'));
  puestoInteractivo(paper, alumno, paso, maquina, {
    guardar: () => {}, orden: (cmd) => intentos.push(cmd), fallo: () => {},
    etiqueta: 'Entregar examen', examen: true,
    entregar: (fallos) => corregirExamen(intentos, fallos, maquina.eventos),
  });
}

function examenAula(alumno) {
  const windows = alumno.so === 'windows';
  const objetivo = windows ? 'dns' : 'estado';
  const paso = alumno.pasos.findIndex((p) => p.pruebas?.some(([id]) => id === objetivo));
  const intentos = [];
  let acertado = false;
  abrir(alumno.sistema);
  pieza(paper, 'p', windows
    ? 'El router responde, pero el navegador no encuentra aula.test. Haz una consulta al DNS configurado.'
    : 'La tarjeta tiene IP. Comprueba qué estado le da NetworkManager a enp0s3.');
  terminalPractica(paper, alumno.prompt, [], (entrada) => {
    intentos.push(entrada);
    const [salida, prueba] = ejecutarOrden(escenario, alumno, { paso }, entrada);
    acertado ||= prueba === objetivo;
    return salida;
  });
  boton(paper, 'Entregar examen', () => corregirExamen(intentos, acertado ? [] : [
    windows ? 'Faltó consultar al DNS configurado por aula.test.' : 'Faltó consultar el estado de la tarjeta en NetworkManager.',
  ]), 'action');
}

function corregirExamen(intentos, fallos, eventos = []) {
  abrir('Corrección del examen');
  pieza(paper, 'h3', fallos.length ? 'Qué faltó' : 'Encargo comprobado');
  for (const fallo of fallos) pieza(paper, 'p', fallo, 'evidence');
  pieza(paper, 'h3', 'Lo que hiciste');
  pieza(paper, 'pre', [...intentos, ...eventos].join('\n') || 'Sin acciones.');
  boton(paper, 'Otro encargo', abrirExamenCorto, 'action');
  boton(paper, 'Volver al mapa', () => sheet.close());
}

$('shortExam').onclick = () => { fx('talk'); abrirExamenCorto(); };

