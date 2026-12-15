(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const { groups, engines, list, syntax, solution } = labCatalog;
  const icons = {
    db:'M4 5c0-4 16-4 16 0s-16 4-16 0v14c0 4 16 4 16 0V5M4 12c0 4 16 4 16 0',
    down:'m6 9 6 6 6-6', left:'m14 6-6 6 6 6M8 12h12', right:'m12 6 6 6-6 6M4 12h14',
    tables:'M3 4h18v16H3zM3 10h18M10 10v10M3 15h18',
    book:'M12 6Q8 3 2 5v15q6-2 10 1 4-3 10-1V5q-6-2-10 1v15',
    list:'M9 5h12M9 12h12M9 19h12M2 5l1 1 2-2M2 12l1 1 2-2M2 19l1 1 2-2',
    folder:'M2 7V5q0-1 1-1h6l3 3h9q1 0 1 1v11q0 1-1 1H3q-1 0-1-1zM2 10h20',
    bulb:'M9 17c0-4-4-4-4-9a7 7 0 1 1 14 0c0 5-4 5-4 9zM10 21h4',
    eye:'M2 12q10-15 20 0-10 15-20 0zM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
    check:'m5 12 4 4L19 6', close:'M6 6l12 12M6 18 18 6',
    reset:'M4 4v6h6M4 10a8.5 8.5 0 1 1 1 7',
    expand:'M4 9V4h5m6 0h5v5M4 15v5h5m6 0h5v-5',
    shrink:'M9 4v5H4m11-5v5h5M4 15h5v5m6 0v-5h5',
    play:'M6 4v16l13-8z', terminal:'m4 6 6 6-6 6m9 0h7',
    target:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 12v.1',
    history:'M3 5v6h6M3 11a9 9 0 1 1 2 7m7-11v6l3 2',
    signal:'M4 20v-4m7 4V10m7 10V4',
    grid:'M3 3h18v18H3zM3 9h18M3 15h18M9 3v18M15 3v18',
    back:'M4 10h13a4 4 0 0 1 0 8h-4M9 5l-5 5 5 5'
  };
  function icon(name, fill = 'none') {
    return `<svg width="19" height="19" viewBox="0 0 24 24" fill="${fill}" stroke="currentColor" stroke-width="${name === 'signal' ? 3 : 1.85}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${icons[name]}"/></svg>`;
  }
  document.querySelectorAll('[data-i]').forEach(el => {
    el.outerHTML = icon(el.dataset.i, el.dataset.i === 'play' ? 'currentColor' : 'none');
  });
  const escape = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const two = n => String(n).padStart(2,'0');
  const storage = 'asir.sqlLab.v2';
  let state = {}, volatile = false;
  try { state = JSON.parse(localStorage.getItem(storage)) || {}; } catch { volatile = true; }
  let engine = engines.includes(state.engine) ? state.engine : engines[0];
  let current = list.find(c => c.id === state.current) || list[0];
  let opened = current.group, tab = 'actual', result, worker, timer, busy = false;
  const editor = $('editor');
  const session = () => state[engine] ??= { solved: [], drafts: {}, history: {} };
  const history = () => session().history[current.id] ??= [];
  const solved = c => session().solved.includes(c.id);
  const starter = () => current.starter ?? '';
  function applyTheme() {
    const root = document.documentElement;
    root.dataset.engine = engine;
    document.querySelector('meta[name="theme-color"]').content =
      getComputedStyle(root).getPropertyValue('--theme-color').trim();
  }
  function save() {
    state.engine = engine;
    state.current = current.id;
    try { localStorage.setItem(storage, JSON.stringify(state)); }
    catch { volatile = true; $('connection').title = 'Los cambios solo se guardan en esta pestaña.'; }
  }
  function navigation() {
    const n = list.filter(solved).length;
    $('score').innerHTML = '<strong>' + n + '</strong> / ' + list.length;
    $('progress').value = n;
    $('openList').querySelector('span').textContent = groups[current.group] + ' · ' + n + '/' + list.length + ' retos';
    const colors = { mensajeria:'#ffd05d', streaming:'#b9a2ed', scott:'#86daba' };
    $('groups').innerHTML = Object.entries(groups).map(([id,name]) => {
      const tasks = list.filter(c => c.group === id);
      return `<div class="group">
        <button class="folder" data-group="${id}" aria-expanded="${id === opened}">
        ${icon('folder', colors[id])}${name}<small>${tasks.filter(solved).length}/${tasks.length}</small>${icon('down')}</button>
        ${id === opened ? '<div class="challenges">' + tasks.map(c =>
          `<button class="exercise" data-id="${c.id}" ${c === current ? 'aria-current="step"' : ''}>
            <span class="num">${two(c.number)}</span>${escape(c.title)}
            <span class="status ${solved(c) ? 'done' : ''}" aria-label="${solved(c) ? 'Resuelto' : 'Pendiente'}">${solved(c) ? icon('check') : ''}</span>
          </button>`).join('') + '</div>' : ''}
      </div>`;
    }).join('');
    const active = $('groups').querySelector('[aria-current]');
    if (active) {
      const box = active.parentElement;
      if (active.offsetTop - box.offsetTop + active.offsetHeight > box.clientHeight) {
        box.scrollTop = active.offsetTop - box.offsetTop - box.clientHeight/2;
      }
    }
    $('completed').hidden = !solved(current);
  }
  function load(c) {
    if (busy) stop();
    current = c;
    opened = c.group;
    result = null;
    tab = 'actual';
    $('engine').value = engine;
    $('connection').querySelector('span').textContent = engine + ' · Local';
    $('connection').title = 'Simulación local de ' + engine;
    $('number').textContent = 'RETO ' + two(c.number);
    $('level').dataset.n = c.level;
    $('level').innerHTML = icon('signal') + ['','Fácil','Intermedio','Avanzado'][c.level];
    $('title').textContent = c.title;
    $('statement').innerHTML = escape(c.statement).replace(/`([^`]+)`/g,'<code>$1</code>');
    $('advice').textContent = c.hint + (c.date ? ' Hoy es 15/12/2026 en la simulación. En ' + engine + ' usa ' + syntax.today[engine] + '.' : '');
    $('advice').hidden = true;
    $('hint').setAttribute('aria-expanded', 'false');
    $('art').style.backgroundImage = 'url("js/sql-lab/' + c.group + '.svg")';
    $('prev').disabled = c === list[0];
    $('next').disabled = c === list.at(-1);
    $('openList').setAttribute('aria-expanded', 'false');
    editor.value = session().drafts[c.id] ?? starter();
    editor.placeholder = c.action ? '-- Escribe tu ' + c.action + ' sobre emp' :
      c.view ? '-- Crea la vista ' + c.view : '-- Escribe tu consulta aquí';
    editor.setSelectionRange(0,0);
    editor.scrollTop = editor.scrollLeft = 0;
    navigation();
    paint();
    output();
    save();
  }
  function selectTask(c) {
    load(c);
    if ($('title').getBoundingClientRect().top < 0 || matchMedia('(max-width:890px)').matches) window.scrollTo(0,0);
  }
  $('openList').onclick = () => $('openList').setAttribute('aria-expanded', $('openList').getAttribute('aria-expanded') !== 'true');
  $('groups').onclick = e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.group) {
      opened = opened === b.dataset.group ? null : b.dataset.group;
      navigation();
      $('groups').querySelector('[data-group="' + b.dataset.group + '"]').focus({preventScroll:true});
    } else selectTask(list.find(c => c.id === b.dataset.id));
  };
  $('prev').onclick = () => selectTask(list[list.indexOf(current)-1]);
  $('next').onclick = () => selectTask(list[list.indexOf(current)+1]);
  $('engine').onchange = e => {
    engine = e.target.value;
    document.documentElement.classList.add('theme-motion');
    applyTheme();
    load(current);
  };
  $('hint').onclick = () => {
    $('advice').hidden = !$('advice').hidden;
    $('hint').setAttribute('aria-expanded', !$('advice').hidden);
  };
  function highlight(sql) {
    const parts = sql.match(/--[^\n]*|\/\*[\s\S]*?(?:\*\/|$)|'(?:''|[^'])*(?:'|$)|"(?:""|[^"])*(?:"|$)"|\b\w+\b|[^\w'"\/-]+|./g) || [];
    return parts.map(part => {
      const key = part.toUpperCase();
      let type;
      if (/^(--|\/\*)/.test(part)) type = 'comment';
      else if (/^['"]/.test(part)) type = 'str';
      else if (/^\d/.test(part)) type = 'digit';
      else if (/^(SELECT|FROM|JOIN|LEFT|RIGHT|FULL|INNER|OUTER|CROSS|ON|USING|AS|IN|IS|LIKE|ILIKE|AND|OR|NOT|NULL|WHERE|EXISTS|GROUP|BY|ORDER|DISTINCT|HAVING|LIMIT|FETCH|FIRST|ROWS|ONLY|ASC|DESC|UNION|ALL|MINUS|INTERSECT|EXCEPT|VIEW|CREATE|INSERT|INTO|VALUES|UPDATE|DELETE|SET|WITH|BETWEEN|CASE|WHEN|THEN|ELSE|END|INTERVAL)$/.test(key)) type = 'kw';
      else if (/^(SUM|COUNT|AVG|MIN|MAX|IFNULL|COALESCE|ROUND|UPPER|LOWER|NVL|EXTRACT|MONTH|CURRENT_DATE|CURDATE|SYSDATE|TRUNC|ADD_MONTHS|DATE_SUB|DATEDIFF)$/.test(key)) type = 'func';
      return type ? '<span class="' + type + '">' + escape(part) + '</span>' : escape(part);
    }).join('');
  }
  function position() {
    const lines = editor.value.slice(0,editor.selectionStart).split('\n');
    $('position').textContent = 'Ln ' + lines.length + ', Col ' + (lines.at(-1).length + 1);
  }
  function sync() {
    // Compensa el ancho de las barras de desplazamiento no flotantes.
    $('paint').style.width = editor.clientWidth + 'px';
    $('paint').style.height = $('lines').style.height = editor.clientHeight + 'px';
    $('paint').scrollTop = $('lines').scrollTop = editor.scrollTop;
    $('paint').scrollLeft = editor.scrollLeft;
  }
  function paint() {
    $('paint').innerHTML = highlight(editor.value) + '\n';
    $('lines').textContent = Array.from({length: Math.max(5, editor.value.split('\n').length)},(_,i)=>i+1).join('\n') + '\n';
    sync();
    position();
  }
  function changed() {
    if (busy) { stop(); tab = 'actual'; output(); }
    session().drafts[current.id] = editor.value;
    paint();
    save();
    if (result?.actual || result?.error) { result = result.expected ? { expected: result.expected } : null; output(); }
  }
  new ResizeObserver(sync).observe(editor);
  editor.oninput = changed;
  editor.onscroll = sync;
  editor.onclick = editor.onkeyup = editor.onselect = position;
  editor.onkeydown = e => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); run(); }
    if (e.key === 'Tab' && !e.shiftKey && !e.ctrlKey) {
      e.preventDefault();
      editor.setRangeText('  ', editor.selectionStart, editor.selectionEnd, 'end');
      changed();
    }
  };
  function replace(sql) {
    editor.value = sql;
    editor.scrollTop = editor.scrollLeft = 0;
    changed();
    tab = 'actual';
    output();
    editor.focus();
  }
  $('reset').onclick = () => {
    if (editor.value && editor.value !== starter() && !confirm('¿Restaurar el borrador inicial de este reto? Se sustituirá el texto del editor.')) return;
    replace(starter());
  };
  function expand(value) {
    $('expand').closest('.terminal').classList.toggle('expanded',value);
    $('expand').setAttribute('aria-pressed',value);
    $('expand').innerHTML = icon(value ? 'shrink':'expand');
    $('expand').title = value ? 'Reducir editor (Esc)' : 'Ampliar editor';
    $('expand').setAttribute('aria-label',$('expand').title);
    editor.focus();
  }
  $('expand').onclick = () => expand(!document.querySelector('.expanded'));
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && document.querySelector('.expanded')) expand(false);
  });

  function table({columns, rows}) {
    const headers = columns.map(c => '<th>' + escape(c) + '</th>').join('');
    const body = rows.map(row => '<tr>' + row.map(value => '<td>' +
      (value === null ? '<em>NULL</em>' : escape(typeof value === 'number' ? +value.toFixed(8) : value)) + '</td>').join('') + '</tr>').join('');
    return '<table><thead><tr>' + headers + '</tr></thead><tbody>' + body + '</tbody></table>';
  }
  function friendly(error) {
    return error.replace(/no such table: (.+)/i,'No existe la tabla «$1». Consulta el esquema.')
      .replace(/no such column: (.+)/i,'No se encuentra la columna «$1». Revisa su nombre y su tabla.')
      .replace(/ambiguous column name: (.+)/i,'La columna «$1» es ambigua. Añade el nombre o alias de su tabla.')
      .replace(/no such function: (.+)/i,'El simulador no reconoce la función «$1». Revisa la guía del gestor.')
      .replace(/near "(.+)": syntax error/i,'Error de sintaxis cerca de «$1».')
      .replace(/incomplete input/i,'Consulta incompleta. Revisa los paréntesis y las cláusulas.')
      .replace(/UNIQUE constraint failed: (.+)/i,'Ya existe ese valor para la clave $1.')
      .replace(/FOREIGN KEY constraint failed/i,'La clave ajena no tiene una fila correspondiente.')
      .replace(/attempt to write a readonly database/i,'Solo se permiten cambios en los retos de modificación.');
  }
  function output() {
    document.querySelectorAll('[data-tab]').forEach(b => b.setAttribute('aria-pressed', b.dataset.tab === tab));
    const box = $('output');
    const empty = (name,msg) => '<div class="empty">' + icon(name) + '<span>' + msg + '</span></div>';
    const notice = (style,msg) => '<div class="notice ' + style + '">' + escape(msg) + '</div>';
    $('count').textContent = '';
    box.scrollTop = box.scrollLeft = 0;
    if (tab === 'history') {
      box.innerHTML = history().map((h,i) => `<button class="historyItem" data-at="${i}" title="Cargar consulta en el editor">
        ${icon(h.ok ? 'check':'back')}<span>${escape(h.sql)}</span></button>`).join('') ||
        empty('history','Aquí aparecerán tus últimos intentos en este reto.');
      return;
    }
    const data = result?.[tab];
    if (busy) box.innerHTML = empty('terminal','Ejecutando en la base de datos simulada…');
    else if (result?.error && !data) box.innerHTML = notice('error', friendly(result.error));
    else if (!data) box.innerHTML = empty('terminal','Ejecuta tu consulta para ver el resultado.');
    else {
      $('count').textContent = data.rows.length + (data.rows.length === 1 ? ' fila' : ' filas');
      let html = '';
      if (tab === 'actual') html = result.message ? notice('warn',result.message) :
        notice('success','¡Reto superado! El resultado coincide con la solución.');
      if (data.changes != null) html += notice('',data.changes + (data.changes === 1 ? ' fila afectada' : ' filas afectadas') + ' · Estado final de emp');
      if (data.kind === 'VIEW') html += notice('', 'Contenido de la vista ' + current.view);
      box.innerHTML = html + table(data) + (data.rows.length ? '' : empty('grid','La consulta no ha devuelto filas.'));
    }
  }
  $('output').onclick = e => {
    const item = e.target.closest('[data-at]');
    if (item) replace(history()[item.dataset.at].sql);
  };
  document.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => {
    tab = b.dataset.tab;
    if (tab === 'expected' && !result?.expected && !busy) run(true);
    else output();
  });

  // El Worker también funciona al abrir el HTML directamente desde el disco.
  function stop() {
    clearTimeout(timer);
    worker?.terminate();
    worker = null;
    busy = false;
    $('run').disabled = false;
  }
  function run(preview = false) {
    if (busy) return;
    if (document.querySelector('.expanded')) expand(false);
    const input = editor.value.trim();
    tab = preview ? 'expected' : 'actual';
    if (!preview && !input) {
      result = {error:'Escribe una consulta para empezar.'};
      output(); editor.focus(); return;
    }
    busy = true;
    $('run').disabled = true;
    output();
    function finish(reply) {
      clearTimeout(timer);
      busy = false;
      $('run').disabled = false;
      if (preview) result = { ...result, ...reply };
      else {
        result = reply;
        const ok = !!reply.actual && !reply.message;
        if (ok && !solved(current)) session().solved.push(current.id);
        const entries = history().filter(h => h.sql !== input);
        session().history[current.id] = [{sql:input,ok},...entries].slice(0,8);
        save();
        navigation();
        if (tab === 'expected' && !reply.expected) { run(true); return; }
      }
      output();
      if (!preview && $('output').getBoundingClientRect().top > innerHeight - 80) {
        $('output').scrollIntoView({block:'nearest'});
      }
    }
    function abort(error) { stop(); finish({error}); }
    try {
      if (!worker) {
        const source = ['var initSqlJsPromise; var initSqlJs = ', initSqlJs.toString(), ';\n',
          createLabEngine.toString(), '\n(', startLabWorker.toString(), ')().catch(e=>self.postMessage({error:e.message}));'];
        const url = URL.createObjectURL(new Blob(source,{type:'text/javascript'}));
        try { worker = new Worker(url); } finally { URL.revokeObjectURL(url); }
      }
      worker.onmessage = e => finish(e.data);
      worker.onerror = () => abort('No se pudo ejecutar el motor local. Comprueba los archivos de SQL Lab y vuelve a intentarlo.');
      timer = setTimeout(() => abort('Tiempo de ejecución agotado. Revisa las uniones y las consultas recursivas.'), 5500);
      worker.postMessage({challenge: current, engine, schema: labData.schema(current), today:labData.today,
        input, preview, reference: solution(current,engine)});
    } catch (e) { abort('No se pudo iniciar el simulador local. ' + e.message); }
  }
  $('run').onclick = () => run();

  function modal(title,html) {
    $('modalTitle').textContent = title;
    $('content').innerHTML = html;
    $('dialog').showModal();
    $('dialog').scrollTop = 0;
  }
  $('close').onclick = () => $('dialog').close();
  $('dialog').onclick = e => {
    if (e.target !== $('dialog')) return;
    const rect = $('dialog').getBoundingClientRect();
    if (e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom) $('dialog').close();
  };
  $('schema').onclick = () => {
    const schema = labData.schema(current);
    const rows = Object.entries(schema).map(([name,t],i) => {
      const fields = t.columns.map(c => [c.name,c.type.split(' ')[0],
        c.type.includes('PRIMARY KEY') ? 'Clave primaria' : c.type.includes('REFERENCES') ?
          '→ ' + c.type.split('REFERENCES ')[1] : c.type.includes('NOT NULL') ? 'No nulo' : '']);
      return `<details ${i === 0 ? 'open':''}><summary>${name}<small>${t.rows.length} filas</small></summary>
        <div class="scroll">${table({columns:['Columna','Tipo','Restricción'],rows:fields})}</div>
        <button data-table="${name}" class="outlined" aria-expanded="false">Ver datos</button>
        <div class="scroll" hidden>${table({ columns:t.columns.map(c=>c.name),rows:t.rows })}</div></details>`;
    }).join('');
    modal('Esquema · ' + groups[current.group], '<p>Datos iniciales de cada intento. El laboratorio simula el día <code>15/12/2026</code>.</p>' + rows);
    document.querySelectorAll('[data-table]').forEach(b => b.onclick = () => {
      const data = b.nextElementSibling;
      data.hidden = !data.hidden;
      b.setAttribute('aria-expanded',!data.hidden);
      b.textContent = data.hidden ? 'Ver datos':'Ocultar datos';
      if (!data.hidden) data.scrollIntoView({block:'nearest'});
    });
  };
  $('solution').onclick = () => {
    const sql = solution(current,engine);
    modal('Solución · ' + engine, `<p>${escape(current.hint)}</p><pre>${highlight(sql)}</pre>
      <p><small>${groups[current.group] === 'SCOTT' ? 'Consultas avanzadas SCOTT' : 'Práctica DML · ' + groups[current.group]} · Ejercicio ${current.source}</small></p>
      <button class="primary" id="use">Cargar en el editor</button>`);
    $('use').onclick = () => { $('dialog').close(); replace(sql); };
  };
  $('help').onclick = () => {
    const examples = [['Fecha de hoy','today'],['Hace un mes','month'],['Mes de una fecha','monthNumber'],['Diferencia en días','days'],['Primeras cinco filas','limit'],['Sustituir nulos','nullFn']];
    modal('Guía de SQL Lab', `<p>Elige un gestor y un reto. Abre <b>Esquema</b> para consultar las tablas y sus datos. Escribe tu consulta y pulsa <b>Ejecutar</b> o <kbd>Ctrl + Enter</kbd> para comprobarla.</p>
      <p>Comparamos valores, columnas en el orden solicitado, nulos y duplicados. Puedes usar otros alias y otra estrategia. Solo se exige el orden de las filas cuando lo pide el reto. La pestaña <b>Esperado</b> muestra el objetivo y <b>Historial</b> recupera los últimos ocho intentos.</p>
      <p>En los retos de vistas se evalúa el contenido de la vista con el nombre indicado. En las modificaciones se comprueba toda la tabla emp. Cada intento empieza con los datos originales.</p>
      <h3>Sintaxis de ${engine}</h3>
      <div class="scroll">${table({columns:['Operación','Ejemplo'],rows:examples.map(([name,key]) => [name,syntax[key][engine] + (key === 'nullFn' ? '(comm, 0)' : '')])})}</div>
      <h3>Alcance de la simulación</h3>
      <p>El laboratorio usa SQLite (sql.js) en tu navegador y adapta la sintaxis de los retos de ${engine}. Algunas funciones, tipos, reglas de agrupación y mensajes de error pueden diferir del gestor real. La fecha de referencia es el 15 de diciembre de 2026.</p>
      <p>Mensajería y Streaming usan datos ficticios. SCOTT usa los datos de clase, con dos casos adicionales indicados en sus retos.</p>
      <p>${volatile ? 'El almacenamiento local no está disponible. Los cambios solo duran en esta pestaña.' : 'El progreso, los borradores y el historial de cada gestor se guardan por separado en este navegador.'}</p>
      <button class="outlined" id="clear">Borrar progreso de ${engine}</button>`);
    $('clear').onclick = () => {
      if (!confirm('¿Borrar los retos resueltos, los borradores y el historial de ' + engine + '?')) return;
      delete state[engine];
      $('dialog').close();
      load(list[0]);
    };
  };
  applyTheme();
  load(current);
})();
