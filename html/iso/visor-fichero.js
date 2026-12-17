/* =====================================================================
   visor-fichero.js — ejemplos que muestran el contenido de un fichero (sin teclear comandos)
   ---------------------------------------------------------------------
   En ejemplos.js:   { fichero:"ficheros/fstab.js", titulo:"/etc/fstab", exp:'<h3>…</h3>' }
   También vale en "mini". titulo y exp son opcionales.

   FORMATO (funciona con doble clic): un .js con el texto tal cual, con  FICHERO(function(){ / *
   en la primera línea y  * / });  en la última (escríbelos SIN los espacios entre barra y asterisco).
   Para convertir un .txt sin copiar nada a mano:
       { printf 'FICHERO(function(){/%s\n' '*'; cat fstab.txt; printf '\n%s/});\n' '*'; } > fstab.js
   El texto no puede contener un asterisco seguido de una barra (p. ej. las tareas "cada 5" de un crontab).
   Con servidor (Live Server, GitHub Pages…) también vale la ruta a un .txt.
   ===================================================================== */
(function () {
  'use strict';
  const estilos = document.createElement('style');
  estilos.textContent = `
  .pantalla.visor-marco,.mini-pantalla.visor-marco{display:flex;padding:0;background:#fff;overflow:hidden}
  .visor-marco iframe{flex:1;width:100%;min-height:0;border:0;color-scheme:light}
  .principal.con-fichero .terminal{flex-basis:62%}
  .principal.sin-exp .terminal{flex:1}
  .principal.sin-exp .explicacion{display:none}
  `;
  document.head.append(estilos);

  const nombre = ruta => ruta.split('/').pop().replace(/\.(js|txt)$/, '');

  // Cada .js de fichero llama a FICHERO() al cargarse
  const cargados = {};
  window.FICHERO = fn => {
    const t = fn.toString();
    cargados[document.currentScript.getAttribute('src')] =
      t.slice(t.indexOf('/*') + 2, t.lastIndexOf('*/')).replace(/^\uFEFF?\r?\n\uFEFF?/, '');
  };
  const cargarJs = ruta => new Promise((ok, mal) => {
    if (ruta in cargados) return ok(cargados[ruta]);
    const sc = document.createElement('script');
    sc.src = ruta;
    sc.onload = () => { sc.remove(); ruta in cargados ? ok(cargados[ruta]) : mal(new Error('formato incorrecto')); };
    sc.onerror = () => { sc.remove(); mal(new Error('no se encuentra')); };
    document.head.append(sc);
  });

  // Los comentarios (#) usan el mismo color que en el resto de la terminal
  function escribir(p, texto) {
    p.replaceChildren(...texto.split(/\r?\n/).map(linea => {
      const trozo = document.createElement('span');
      if (linea.trimStart().startsWith('#')) trozo.className = 'c';
      trozo.textContent = linea + '\n';
      return trozo;
    }));
    p.scrollTop = 0;
  }

  // Deja la pantalla como terminal normal
  function limpiar(p) {
    p.classList.remove('visor', 'visor-marco');
    p.removeAttribute('tabindex');
  }

  // vivo() evita pintar si mientras se leía se ha cambiado de diapositiva
  async function pintar(ruta, p, vivo) {
    limpiar(p);
    p.textContent = '';
    p.classList.add('visor');
    p.tabIndex = 0;
    const esJs = /\.js$/.test(ruta);
    try {
      let texto;
      if (esJs) texto = await cargarJs(ruta);
      else {
        const r = await fetch(ruta, { cache: 'no-cache' });
        if (!r.ok) throw new Error('error ' + r.status);
        texto = await r.text();
      }
      if (vivo()) escribir(p, texto);
    } catch (err) {
      if (!vivo()) return;
      if (esJs || location.protocol !== 'file:') { p.textContent = 'No se pudo abrir "' + ruta + '" (' + err.message + ').'; return; }
      const marco = document.createElement('iframe');
      marco.src = ruta;
      marco.title = nombre(ruta);
      p.classList.add('visor-marco');
      p.append(marco);
    }
  }

  window.VisorFichero = { pintar, limpiar, nombre };
})();
