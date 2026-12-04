/* Terminal libre. Reutiliza el motor y los colores de linux-terminal.html.
   La sesión se conserva al cerrar la ventana y termina al recargar la página. */
(() => {
  'use strict';

  let ventana, pantalla, entrada, prompt, salida, estado, origen;
  let historial = [], posicion = 0, borrador = '', heredoc = null;
  let visor, visorTexto, visorEstado, visorBuscar, pagina = null;

  function crear() {
    estado = PorLibreMotor.crear();
    const estilos = document.createElement('style');
    estilos.textContent = `
      .libre-ventana{position:fixed;inset:0;margin:auto;padding:0;border:0;border-radius:12px;
        width:min(1100px,calc(100% - 24px));height:calc(100% - 66px);max-width:100%;max-height:100%;
        background:var(--ventana);color:#fff;box-shadow:0 20px 60px rgba(0,0,0,.55);overflow:hidden}
      .libre-ventana[open]{display:flex;flex-direction:column}
      .libre-ventana::backdrop{background:rgba(0,0,0,.25)}
      .libre-ventana.maximizada{width:100%;height:100%;border-radius:0}
      .libre-ventana .titulo{flex:none;padding:0 90px}
      .libre-controles{position:absolute;right:12px;display:flex;gap:6px}
      .libre-controles button{width:26px;height:26px;padding:0;border:0;border-radius:50%;
        background:#4a4752;color:#fff;font:inherit;cursor:pointer}
      .libre-controles button:hover{background:var(--acento)}
      .libre-ventana .terminal{flex:1;min-height:0}
      .libre-ventana .pantalla{outline-offset:-3px;white-space:normal}
      .libre-salida{white-space:pre-wrap}
      .libre-visor{height:100%;display:flex;flex-direction:column;white-space:normal}
      .libre-visor[hidden],.libre-linea[hidden],.libre-salida[hidden]{display:none}
      .libre-visor-texto{flex:1;min-height:0;overflow:auto;white-space:pre;font:inherit}
      .libre-visor-pie{display:flex;flex-wrap:wrap;gap:8px;align-items:center;padding-top:8px}
      .libre-visor-pie input{min-width:80px;flex:1;width:120px}
      .libre-visor-pie input,.libre-visor-pie button{font:inherit;background:var(--term);color:var(--term-txt);border:1px solid currentColor;border-radius:4px;padding:3px 6px}
      .libre-visor-estado{font-size:12px;white-space:normal}
      .libre-linea{display:flex;align-items:baseline;white-space:normal}
      .libre-prompt{flex:none;white-space:pre-wrap;overflow-wrap:anywhere;max-width:70%}
      .libre-entrada{flex:1;min-width:40px;width:100%;padding:0;border:0;outline:none;
        background:transparent;color:var(--term-txt);caret-color:var(--term-txt);font:inherit;resize:none;overflow-y:auto;max-height:160px}
      .libre-entrada:focus-visible{outline:none}
      .libre-linea:focus-within{box-shadow:0 1px color-mix(in srgb,var(--term-txt) 20%,transparent)}
      @media(max-width:600px){.libre-ventana .pantalla{padding:12px;font-size:14px}}
    `;
    document.head.append(estilos);
    ventana = document.createElement('dialog');
    ventana.className = 'libre-ventana';
    ventana.setAttribute('aria-labelledby', 'libre-titulo');
    ventana.innerHTML = `
      <div class="titulo"><span id="libre-titulo">Por Libre · Terminal</span>
        <div class="libre-controles">
          <button type="button" class="libre-max" aria-label="Maximizar ventana" title="Maximizar">□</button>
          <button type="button" class="libre-cerrar" aria-label="Cerrar Por Libre" title="Cerrar">✕</button>
        </div>
      </div>
      <div class="terminal"><div class="pantalla" tabindex="0" aria-label="Terminal Por Libre">
        <div class="libre-salida" role="log" aria-label="Salida de la terminal" aria-live="polite" aria-relevant="additions"></div>
        <form class="libre-linea"><span class="libre-prompt"></span><textarea class="libre-entrada" rows="1"
          aria-label="Escribe un comando" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false"
          title="Enter ejecuta · Tab completa · ↑ ↓ historial · Ctrl+L limpia · Ctrl+C cancela"></textarea></form>
        <section class="libre-visor" tabindex="0" aria-label="Visor less" hidden>
          <pre class="libre-visor-texto"></pre>
          <div class="libre-visor-estado" role="status"></div>
          <form class="libre-visor-pie">
            <button type="button" data-pagina="-1" aria-label="Página anterior">↑</button>
            <button type="button" data-pagina="1" aria-label="Página siguiente">↓</button>
            <input aria-label="Buscar expresión regular" placeholder="/ Buscar ERE" autocomplete="off">
            <button type="submit">Buscar</button><button type="button" class="libre-visor-salir">Salir (q)</button>
          </form>
        </section>
      </div></div>`;
    document.body.append(ventana);
    pantalla = ventana.querySelector('.pantalla');
    salida = ventana.querySelector('.libre-salida');
    entrada = ventana.querySelector('textarea');
    prompt = ventana.querySelector('.libre-prompt');
    visor = ventana.querySelector('.libre-visor');
    visorTexto = ventana.querySelector('.libre-visor-texto');
    visorEstado = ventana.querySelector('.libre-visor-estado');
    visorBuscar = visor.querySelector('input');
    visor.querySelectorAll('[data-pagina]').forEach(b => b.onclick = () => moverPagina(Number(b.dataset.pagina) * pagina.tamano));
    visor.querySelector('.libre-visor-salir').onclick = cerrarVisor;
    visor.querySelector('form').onsubmit = evento => { evento.preventDefault(); buscarPagina(1, true); };
    visor.addEventListener('keydown', evento => {
      if (evento.target === visorBuscar) return;
      const movimientos = {ArrowDown:1,ArrowUp:-1,PageDown:pagina.tamano,PageUp:-pagina.tamano,' ':pagina.tamano,b:-pagina.tamano,g:-pagina.lineas.length,G:pagina.lineas.length};
      if (evento.key in movimientos) {evento.preventDefault();moverPagina(movimientos[evento.key]);}
      else if (evento.key === 'q') {evento.preventDefault();cerrarVisor();}
      else if (evento.key === '/') {evento.preventDefault();visorBuscar.focus();}
      else if (evento.key === 'n' || evento.key === 'N') {evento.preventDefault();buscarPagina(evento.key === 'n' ? 1 : -1);}
    });
    ventana.querySelector('form').addEventListener('submit', evento => {
      evento.preventDefault();
      enviar();
    });
    ventana.querySelector('.libre-cerrar').onclick = cerrar;
    const maximizar = ventana.querySelector('.libre-max');
    maximizar.onclick = () => {
      const maximizada = ventana.classList.toggle('maximizada');
      maximizar.setAttribute('aria-label', maximizada ? 'Restaurar ventana' : 'Maximizar ventana');
      maximizar.title = maximizada ? 'Restaurar' : 'Maximizar';
    };
    ventana.addEventListener('cancel', evento => { evento.preventDefault(); cerrar(); });
    // Escape pertenece a esta ventana mientras está abierta.
    ventana.addEventListener('keydown', evento => {
      if (evento.key === 'Escape') { evento.preventDefault(); evento.stopPropagation(); cerrar(); }
    });
    pantalla.addEventListener('click', evento => {
      if (!pagina && !getSelection().toString() && !evento.target.closest('button')) entrada.focus();
    });
    entrada.addEventListener('keydown', teclado);
    entrada.addEventListener('input', ajustarEntrada);
    escribir('Terminal Linux simulada · Escribe help para ver los comandos disponibles.\nLa sesión se conserva al cerrar esta ventana y se reinicia al recargar la página.\n\n');
    actualizar();
  }

  function escribir(texto, formato = false) {
    // Los saltos pertenecen a la salida del comando, no a bloques de maquetación.
    const bloque = document.createElement('span');
    if (formato) {
      // El motor usa b para los nombres de archivos y span para otros colores.
      // El resto de etiquetas se muestra literalmente, también en archivos del usuario.
      const plantilla = document.createElement('template');
      plantilla.innerHTML = texto;
      const copiar = (nodo, destino) => {
        if (nodo.nodeType === Node.TEXT_NODE) { destino.append(nodo.textContent); return; }
        if (nodo.nodeType === Node.ELEMENT_NODE && ['SPAN', 'B'].includes(nodo.tagName) && /^(u|r|d|x|c|k|s)$/.test(nodo.className)) {
          const span = document.createElement(nodo.tagName.toLowerCase());
          span.className = nodo.className;
          nodo.childNodes.forEach(hijo => copiar(hijo, span));
          destino.append(span);
        } else destino.append(nodo.outerHTML || nodo.textContent);
      };
      plantilla.content.childNodes.forEach(nodo => copiar(nodo, bloque));
    } else bloque.textContent = texto;
    salida.append(bloque);
    while (salida.childElementCount > 500) salida.firstElementChild.remove();
  }

  function ajustarEntrada() {
    entrada.style.height = 'auto';
    entrada.style.height = Math.min(160, entrada.scrollHeight) + 'px';
  }

  function actualizar() {
    ajustarEntrada();
    prompt.innerHTML = heredoc ? '&gt; ' : promptHtml(escapar(rutaVisible(estado.cwd)));
    pantalla.scrollTop = pantalla.scrollHeight;
  }

  function enviar() {
    let comando = entrada.value;
    entrada.value = '';
    escribir((heredoc ? '&gt; ' : prompt.innerHTML) + escapar(comando) + '\n', true);
    if (heredoc) {
      heredoc.lineas.push(comando);
      if (comando.trim() !== heredoc.delimitador) { actualizar(); return; }
      comando = [heredoc.orden, ...heredoc.lineas].join('\n');
      heredoc = null;
    } else {
      const delimitador = delimitadorHeredoc(comando);
      if (delimitador && !comando.includes('\n')) {
        heredoc = { orden: comando, delimitador, lineas: [] };
        actualizar();
        return;
      }
    }
    if (!comando.trim()) { actualizar(); return; }
    historial.push(comando);
    if (historial.length > 500) historial.shift();
    posicion = historial.length;
    borrador = '';
    const orden = comando.trim();
    if (['clear', 'exit', 'help'].includes(orden)) {
      estado.historial.push(comando);
      if (estado.historial.length > 500) estado.historial.shift();
      estado.ultimoCodigo = 0;
    }
    if (orden === 'clear') salida.replaceChildren();
    else if (orden === 'exit') { cerrar(); return; }
    else if (/^help(?:\s|$)/.test(orden)) {
      const tema = orden.slice(4).trim();
      if (tema) { escribir((PorLibreMotor.manuales[tema] || 'Tema desconocido. Usa help para consultar los temas.') + '\n'); actualizar(); return; }
      escribir('Comandos disponibles\n' + COMANDOS_TAB().filter(c => c !== 'mkcd').join('  ') + '  help  exit\n\n' +
        'Tab completa comandos y rutas. ↑ y ↓ recorren el historial.\n' +
        'Mayús+Enter añade una línea. Enter ejecuta todo el bloque.\n' +
        'Ctrl+L limpia. Ctrl+C cancela. Ctrl+A/E mueve el cursor.\n' +
        'Prueba: mkdir pruebas && cd pruebas\n' +
        '        echo hola > nota.txt\n' +
        '        cat nota.txt | grep hola\n\n' +
        'Los archivos son virtuales. Se admiten los comandos del simulador, con tuberías y redirecciones.\n' +
        'Instalar programas, acceder a Internet y ejecutar aplicaciones del sistema requiere una terminal del equipo.\n' +
        'Ayuda: man awk, man grep, man sed, man rsync, man cat, man less, man regex y man rutas.\n' +
        'Datos: ~/Documentos/practicas y /var/log/aplicacion.log. Ocultos: ls -la ~ y ls -la ~/.ssh.\n');
    } else {
      try {
        const resultado = PorLibreMotor.ejecutar(estado, comando);
        if (resultado.paginador && !resultado.err) { abrirVisor(resultado.visor || {texto:quitarHtml(resultado.out)}); return; }
        if (resultado.out) escribir(resultado.out + (resultado.out.endsWith('\n') ? '' : '\n'), true);
        if (resultado.err) escribir(resultado.err + (resultado.err.endsWith('\n') ? '' : '\n'));
      } catch (error) {
        estado.ultimoCodigo = 1;
        escribir('No se pudo completar el comando: ' + error.message + '\n');
      }
    }
    actualizar();
  }

  function abrirVisor({texto, numerar = false, primera = 1}) {
    const lineas = texto.replace(/\n$/, '').split('\n');
    pagina = {lineas, numerar, primera, inicio:0, tamano:Math.max(3, Math.floor(pantalla.clientHeight / 24) - 5)};
    salida.hidden = true;
    entrada.closest('form').hidden = true;
    visor.hidden = false;
    visorBuscar.value = '';
    pintarPagina();
    visor.focus();
  }

  function pintarPagina() {
    visorTexto.textContent = pagina.lineas.slice(pagina.inicio, pagina.inicio + pagina.tamano)
      .map((linea,i) => (pagina.numerar ? String(pagina.primera + pagina.inicio + i).padStart(6) + ' ' : '') + linea).join('\n');
    const fin = Math.min(pagina.lineas.length, pagina.inicio + pagina.tamano);
    visorEstado.textContent = (pagina.inicio + 1) + '–' + fin + ' / ' + pagina.lineas.length +
      (fin === pagina.lineas.length ? ' (END)' : '') + ' · Espacio/b · g/G · / buscar · n/N · q salir';
  }

  function moverPagina(delta) {
    pagina.inicio = Math.max(0, Math.min(Math.max(0,pagina.lineas.length - pagina.tamano), pagina.inicio + delta));
    pintarPagina();
  }

  function buscarPagina(direccion, nueva = false) {
    try {
      const re = regexPosix(visorBuscar.value, true, false);
      let i = pagina.inicio + (nueva ? 0 : direccion);
      for (; i >= 0 && i < pagina.lineas.length; i += direccion) {
        if (re.test(pagina.lineas[i])) {pagina.inicio=i;pintarPagina();visor.focus();return;}
      }
      visorEstado.textContent = 'Patrón no encontrado';
    } catch (error) {visorEstado.textContent = error.message;}
  }

  function cerrarVisor() {
    pagina = null;
    visor.hidden = true;
    salida.hidden = false;
    entrada.closest('form').hidden = false;
    actualizar();
    entrada.focus();
  }

  function teclado(evento) {
    const tecla = evento.key.toLowerCase();
    const inicio = entrada.selectionStart;
    if (evento.isComposing) return;
    if (evento.key === 'Enter' && !evento.shiftKey) {
      evento.preventDefault();
      enviar();
    } else if (evento.key === 'Tab' && !evento.shiftKey) {
      evento.preventDefault();
      completarInput(entrada, estado, html => { escribir(html, true); actualizar(); });
    } else if (evento.key === 'ArrowUp' || evento.key === 'ArrowDown') {
      evento.preventDefault();
      if (posicion === historial.length) borrador = entrada.value;
      posicion = Math.max(0, Math.min(historial.length, posicion + (evento.key === 'ArrowUp' ? -1 : 1)));
      entrada.value = historial[posicion] ?? borrador;
      entrada.setSelectionRange(entrada.value.length, entrada.value.length);
      ajustarEntrada();
    } else if (evento.ctrlKey || evento.metaKey) {
      if (tecla === 'l') { evento.preventDefault(); salida.replaceChildren(); actualizar(); }
      else if (tecla === 'c' && inicio === entrada.selectionEnd && !getSelection().toString()) {
        evento.preventDefault();
        escribir(prompt.innerHTML + escapar(entrada.value) + '^C\n', true);
        entrada.value = ''; heredoc = null; posicion = historial.length; borrador = ''; actualizar();
      } else if (tecla === 'a' || tecla === 'e') {
        evento.preventDefault();
        const posicionCursor = tecla === 'a' ? 0 : entrada.value.length;
        entrada.setSelectionRange(posicionCursor, posicionCursor);
      } else if (tecla === 'u' || tecla === 'w') {
        evento.preventDefault();
        const antes = tecla === 'u' ? '' : entrada.value.slice(0, inicio).replace(/\S+\s*$/, '');
        entrada.value = antes + entrada.value.slice(inicio);
        entrada.setSelectionRange(antes.length, antes.length);
      }
    }
  }

  function abrir() {
    if (!ventana) crear();
    if (ventana.open) { entrada.focus(); return; }
    origen = document.activeElement;
    alternarAct(false);
    alternarOtras(false);
    ventana.showModal();
    (pagina ? visor : entrada).focus();
    actualizar();
  }

  function cerrar() {
    ventana.close();
    if (origen?.isConnected) origen.focus();
  }

  window.PorLibre = { abrir };
})();
