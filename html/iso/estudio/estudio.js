(() => {
  'use strict';
  const ventana = document.createElement('dialog');
  ventana.id = 'estudio';
  ventana.setAttribute('aria-labelledby', 'estudio-titulo');
  ventana.innerHTML = `
    <div class="titulo" tabindex="0" role="group" aria-label="Mover ventana con las flechas. Inicio para centrar." title="Arrastra para mover la ventana"><span id="estudio-titulo">Estudio</span><button type="button" class="act-cerrar" aria-label="Cerrar Estudio" title="Cerrar">✕</button></div>
    <section class="est-menu">
      <h2>¿Qué quieres estudiar?</h2>
      <div class="est-temas"></div>
    </section>
    <section class="est-leccion" hidden>
      <nav class="est-nav" aria-label="Navegación de estudio">
        <button type="button" class="est-volver">‹ Temas</button>
        <select aria-label="Elegir lección"></select>
      </nav>
      <div class="est-cuerpo">
        <article class="est-guia">
          <small class="est-paginas"></small>
          <h2 tabindex="-1"></h2>
          <p class="est-texto"></p>
          <div class="est-lectura" hidden></div>
          <div class="est-practica"><h3>Prueba en la terminal</h3>
          <p class="est-ayuda">Pulsa un comando para ejecutarlo o escríbelo en la terminal.</p>
          <ol class="est-ejemplos"></ol>
          <section class="est-reto"><h3>Por tu cuenta</h3><p></p><details>
            <summary>Ver respuesta</summary><div></div>
          </details></section></div>
        </article>
        <section class="terminal" aria-label="Terminal de práctica">
          <div class="est-terminal-bar"><strong>Terminal simulada</strong><button type="button" class="est-reset">Reiniciar práctica</button></div>
          <div class="pantalla"><div class="est-log" role="log" aria-label="Historial de la terminal" aria-live="polite"></div></div>
          <form class="est-form"><label for="est-orden" class="est-prompt"></label><input id="est-orden" aria-label="Comando de la terminal" autocomplete="off" autocapitalize="off" spellcheck="false"><button type="submit">Ejecutar</button></form>
        </section>
      </div>
      <div class="pie"><button type="button" class="est-anterior">Anterior</button><span class="contador"></span><button type="button" class="est-siguiente">Siguiente</button></div>
    </section>`;
  document.body.append(ventana);
  const el = selector => ventana.querySelector(selector);
  const menu = el('.est-menu'), leccion = el('.est-leccion'), selector = el('select');
  const log = el('.est-log'), entrada = el('input'), pantalla = el('.pantalla');
  const titulo = el('#estudio-titulo');
  let tema, indice, lab, historial, posicion, borrador;

  function nodo(tag, texto, clase) {
    const n = document.createElement(tag);
    n.textContent = texto;
    if (clase) n.className = clase;
    return n;
  }
  function mostrarMenu(foco) {
    menu.hidden = false;
    leccion.hidden = true;
    titulo.textContent = 'Estudio';
    colocarVista();
    foco?.focus();
  }
  function botonTema(t) {
    const boton = nodo('button', '', 'est-tema');
    const icono = nodo('span', '', 'est-icono');
    icono.innerHTML = iconoDock(t.icono);
    const ficha = nodo('span', '', 'est-ficha');
    ficha.append(nodo('strong', t.nombre), nodo('span', t.descripcion));
    const flecha = nodo('span', '›', 'est-flecha');
    flecha.setAttribute('aria-hidden', 'true');
    boton.append(icono, ficha, flecha);
    boton.onclick = () => {
      tema = t;
      selector.replaceChildren(...t.lecciones.map((p, i) => new Option((p.apartados ? 'Lectura · ' : 'Práctica · ') + p.titulo, i)));
      el('.est-volver').onclick = () => cambiarVista(() => mostrarMenu(boton));
      cambiarVista(() => abrirLeccion(0));
    };
    return boton;
  }
  el('.est-temas').append(...ESTUDIO_TEMAS.map(botonTema));

  function prompt() {
    const p = lab.prompt();
    const span = nodo('span', '');
    if (p) span.append(nodo('span', p[0], 'u'), ':', nodo('span', p[1], 'r'), '$ ');
    else span.textContent = '> ';
    return span;
  }
  function iniciarTerminal() {
    lab = EstudioLabs[tema.id](tema.lecciones[indice].escenario);
    historial = []; posicion = 0; borrador = '';
    entrada.value = '';
    log.replaceChildren(nodo('div', '# ' + tema.lecciones[indice].titulo, 'c'));
    el('.est-prompt').replaceChildren(prompt());
    pantalla.scrollTop = 0;
  }
  function ejecutar(orden) {
    orden = orden.trim();
    if (!orden) return;
    historial.push(orden);
    if (historial.length > 200) historial.shift();
    posicion = historial.length; borrador = '';
    if (orden === 'clear') log.replaceChildren();
    else {
      const bloque = nodo('div', '');
      bloque.append(prompt(), document.createTextNode(orden));
      const p = tema.lecciones[indice];
      let salida;
      try {
        salida = orden === 'help' ? [...p.ejemplos.map(([c]) => c), p.solucion, 'clear'].filter(Boolean).join('\n') : lab.ejecutar(orden);
      } catch (error) {
        salida = 'No se pudo interpretar la orden: ' + error.message;
      }
      if (salida) bloque.append(nodo('div', salida));
      log.append(bloque);
      if (log.childElementCount > 200) log.firstElementChild.remove();
    }
    el('.est-prompt').replaceChildren(prompt());
    pantalla.scrollTop = pantalla.scrollHeight;
  }
  function botonComando(comando) {
    const boton = nodo('button', comando, 'est-comando');
    boton.title = 'Ejecutar en la terminal';
    boton.onclick = () => ejecutar(comando);
    return boton;
  }
  function abrirLeccion(i) {
    indice = i;
    const practica = tema.lecciones[i], total = tema.lecciones.length;
    menu.hidden = true; leccion.hidden = false;
    titulo.textContent = 'Estudio · ' + tema.nombre;
    selector.value = String(i);
    el('.est-guia h2').textContent = practica.titulo;
    el('.est-paginas').textContent = 'Apuntes · ' + practica.paginas;
    el('.est-texto').textContent = practica.texto;
    const lectura = !!practica.apartados;
    leccion.classList.toggle('est-leyendo', lectura);
    el('.est-lectura').hidden = !lectura;
    el('.est-practica').hidden = lectura;
    el('.terminal').hidden = lectura;
    if (lectura) {
      el('.est-lectura').replaceChildren(...practica.apartados.map(([nombre, texto, ejemplo]) => {
        const seccion = nodo('section', '');
        seccion.append(nodo('h3', nombre), nodo('p', texto));
        if (ejemplo) {
          const pre = nodo('pre', '');
          pre.append(nodo('code', ejemplo));
          seccion.append(pre);
        }
        return seccion;
      }));
      if (practica.fuente) {
        const [nombre, url] = practica.fuente;
        const enlace = nodo('a', nombre, 'est-fuente');
        enlace.href = url;
        enlace.target = '_blank';
        enlace.rel = 'noopener noreferrer';
        el('.est-lectura').append(enlace);
      }
    } else prepararPractica(practica);
    el('.contador').textContent = 'Lección ' + (i + 1) + ' de ' + total;
    el('.est-anterior').disabled = i === 0;
    el('.est-siguiente').textContent = i + 1 === total ? 'Volver a temas' : 'Siguiente';
    colocarVista();
    el('.est-guia').scrollTop = 0;
    el('.est-cuerpo').scrollTop = 0;
    el('.est-guia h2').focus({preventScroll: true});
  }
  function prepararPractica(practica) {
    el('.est-ejemplos').replaceChildren(...practica.ejemplos.map(([cmd, ayuda]) => {
      const li = nodo('li', '');
      li.append(botonComando(cmd), nodo('p', ayuda));
      return li;
    }));
    el('.est-reto p').textContent = practica.reto;
    const respuesta = el('.est-reto details div');
    respuesta.replaceChildren();
    if (practica.solucion) respuesta.append(botonComando(practica.solucion));
    respuesta.append(nodo('p', practica.respuesta));
    el('.est-reto details').open = false;
    iniciarTerminal();
  }
  selector.onchange = () => abrirLeccion(Number(selector.value));
  el('.est-anterior').onclick = () => abrirLeccion(indice - 1);
  el('.est-siguiente').onclick = () => {
    if (indice + 1 < tema.lecciones.length) abrirLeccion(indice + 1);
    else el('.est-volver').click();
  };
  el('.est-reset').onclick = () => { iniciarTerminal(); entrada.focus(); };
  el('form').onsubmit = evento => {
    evento.preventDefault();
    ejecutar(entrada.value);
    entrada.value = ''; entrada.focus();
  };
  entrada.onkeydown = evento => {
    if (!['ArrowUp', 'ArrowDown'].includes(evento.key) || !historial.length) return;
    evento.preventDefault();
    if (posicion === historial.length) borrador = entrada.value;
    posicion = Math.max(0, Math.min(historial.length, posicion + (evento.key === 'ArrowUp' ? -1 : 1)));
    entrada.value = historial[posicion] ?? borrador;
  };
  ventana.addEventListener('keydown', evento => evento.stopPropagation());
  const barra = el('.titulo');
  const posiciones = {menu: null, leccion: null};
  const vista = () => menu.hidden ? 'leccion' : 'menu';
  let gesto = null, animacion = null, cerrando = false;

  function mover(x, y) {
    // Deja siempre un tramo del título accesible para recuperar la ventana.
    x = Math.max(100 - ventana.offsetWidth, Math.min(innerWidth - 100, x));
    y = Math.max(0, Math.min(innerHeight - barra.offsetHeight, y));
    posiciones[vista()] = {x, y, ancho: innerWidth, alto: innerHeight};
    ventana.style.setProperty('--est-x', x + 'px');
    ventana.style.setProperty('--est-y', y + 'px');
    ventana.classList.add('est-movida');
  }
  function colocarVista() {
    const pos = posiciones[vista()];
    if (!pos || !ventana.open) {
      ventana.classList.remove('est-movida');
      return;
    }
    if (pos.ancho !== innerWidth || pos.alto !== innerHeight) {
      mover(Math.max(0, Math.min(pos.x, innerWidth - ventana.offsetWidth)),
        Math.max(0, Math.min(pos.y, innerHeight - ventana.offsetHeight)));
    } else mover(pos.x, pos.y);
  }
  function centrar() {
    posiciones[vista()] = null;
    colocarVista();
  }
  barra.onpointerdown = e => {
    if (!e.isPrimary || e.button !== 0 || e.target.closest('button') || cerrando) return;
    const rect = ventana.getBoundingClientRect();
    gesto = {id: e.pointerId, dx: e.clientX - rect.left, dy: e.clientY - rect.top};
    barra.setPointerCapture(e.pointerId);
  };
  barra.onpointermove = e => {
    if (gesto?.id === e.pointerId) mover(e.clientX - gesto.dx, e.clientY - gesto.dy);
  };
  barra.onlostpointercapture = barra.onpointercancel = barra.onpointerup = () => { gesto = null; };
  barra.ondblclick = e => { if (!e.target.closest('button')) centrar(); };
  barra.onkeydown = e => {
    if (e.target !== barra) return;
    if (e.key === 'Home') { e.preventDefault(); centrar(); return; }
    const paso = {ArrowLeft: [-24, 0], ArrowRight: [24, 0], ArrowUp: [0, -24], ArrowDown: [0, 24]}[e.key];
    if (!paso) return;
    e.preventDefault();
    const rect = ventana.getBoundingClientRect();
    mover(rect.left + paso[0], rect.top + paso[1]);
  };
  window.addEventListener('resize', () => { if (ventana.open) colocarVista(); });

  function animar(entrada, alTerminar) {
    animacion?.cancel();
    animacion = null;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      alTerminar?.();
      return;
    }
    const velado = {opacity: 0, transform: 'translateY(6px) scale(.99)'};
    const visible = {opacity: 1, transform: 'none'};
    animacion = ventana.animate(entrada ? [velado, visible] : [visible, velado],
      {duration: entrada ? 180 : 140, easing: entrada ? 'ease-out' : 'ease-in'});
    animacion.onfinish = () => { animacion = null; alTerminar?.(); };
  }
  function cambiarVista(cambiar) {
    if (cerrando) return;
    animar(false, () => { cambiar(); animar(true); });
  }
  function cerrar() {
    if (cerrando) return;
    cerrando = true;
    ventana.classList.add('est-cerrando');
    animar(false, () => {
      ventana.close();
      ventana.classList.remove('est-cerrando');
      cerrando = false;
    });
  }
  ventana.addEventListener('cancel', e => { e.preventDefault(); cerrar(); });
  el('.act-cerrar').onclick = cerrar;
  document.getElementById('btn-estudio').onclick = () => {
    if (ventana.open) return;
    mostrarMenu();
    ventana.showModal();
    colocarVista();
    animar(true);
    el('.est-tema').focus();
  };
})();
