/* Intérprete acotado de AWK para la terminal "Por Libre".
   Analiza el programa y lo ejecuta sin eval ni Function.
   Soporta: BEGIN/END, patrones y rangos, if/else, while, do, for (C y "in"), break, continue,
   next, exit [código], ?:, in, ++/--, asignaciones como expresión, arrays (también a[i,j]),
   funciones de usuario, getline, print/printf con redirección > y >> a archivos virtuales,
   printf completo (%d %i %o %u %x %X %c %s %e %f %g), variables sin inicializar y campos
   numéricos con la semántica real de comparación, y las funciones habituales (gawk incluido). */
(() => {
  'use strict';

  /* ---------- Valores ---------- */
  // NumStr: texto con aspecto numérico (campos, -v, split…). Se compara como número.
  // Sin: variable sin inicializar (vale "" y 0).
  class NumStr extends String {}
  class Sin extends String {}
  const SIN = new Sin('');
  const RE_NUM = /^\s*[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?\s*$/;
  const RE_PREFIJO = /^\s*[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?/;
  const valorTexto = t => RE_NUM.test(t) ? new NumStr(t) : t;
  const numero = x => { if (typeof x === 'number') return x; const m = RE_PREFIJO.exec(String(x)); return m ? Number(m[0]) : 0; };
  const verdad = x => typeof x === 'number' ? x !== 0 : x instanceof Sin ? false : x instanceof NumStr ? numero(x) !== 0 : String(x) !== '';

  // Equivalente a printf("%.<p>g"): así imprime AWK los números no enteros.
  function formatoG(n, p = 6, alterno = false) {
    if (!isFinite(n)) return Number.isNaN(n) ? 'nan' : n < 0 ? '-inf' : 'inf';
    if (n === 0) return '0';
    if (p === 0) p = 1;
    const [m, ex] = n.toExponential(p - 1).split('e'), x = Number(ex);
    if (x < -4 || x >= p) return (alterno || !m.includes('.') ? m : m.replace(/\.?0+$/, '')) + 'e' + (x < 0 ? '-' : '+') + String(Math.abs(x)).padStart(2, '0');
    const s = n.toFixed(Math.max(0, p - 1 - x));
    return !alterno && s.includes('.') ? s.replace(/\.?0+$/, '') : s;
  }
  const cad = x => typeof x === 'number' ? (Number.isInteger(x) && Math.abs(x) < 1e16 ? String(x) : formatoG(x)) : String(x ?? '');

  function comparar(a, b) {
    const num = x => typeof x === 'number' || x instanceof NumStr || x instanceof Sin;
    if (num(a) && num(b)) { const x = numero(a), y = numero(b); return x < y ? -1 : x > y ? 1 : 0; }
    const x = cad(a), y = cad(b); return x < y ? -1 : x > y ? 1 : 0;
  }

  /* ---------- Léxico ---------- */
  const PALABRAS = new Set(['BEGIN','END','function','func','if','else','while','for','do','break','continue','next','exit','return','delete','print','printf','getline','in']);
  const FUNCIONES = new Set(['length','substr','index','split','sub','gsub','match','sprintf','tolower','toupper','int','sqrt','exp','log','sin','cos','atan2','rand','srand','gensub','systime','strftime','close','fflush']);
  const ANTES_DE_REGEX = new Set(['','{','}','(',',',';','!','~','!~','&&','||','=','+=','-=','*=','/=','%=','^=','==','!=','<','>','<=','>=','?',':','print','printf','return']);
  const NIVEL = {'||':1,'&&':2,'in':3,'~':4,'!~':4,'<':5,'<=':5,'==':5,'!=':5,'>':5,'>=':5,'concat':6,'+':7,'-':7,'*':8,'/':8,'%':8};

  function lexico(texto) {
    const tokens = [];
    let i = 0, anterior = '';
    const poner = (t, ant) => { tokens.push(t); anterior = ant; };
    while (i < texto.length) {
      const c = texto[i], resto = () => texto.slice(i);
      if (c === '#') { while (i < texto.length && texto[i] !== '\n') i++; continue; }
      if (c === '\\' && /^\\\r?\n/.test(resto())) { i += texto[i + 1] === '\r' ? 3 : 2; continue; }
      if (c === '\n') { if (!['',';','{','&&','||',',','do','else'].includes(anterior)) poner({tipo:';'}, ';'); i++; continue; }
      if (/\s/.test(c)) { i++; continue; }
      if (c === '"') {
        const m = /^"((?:\\[\s\S]|[^"\\])*)"/.exec(resto());
        if (!m) throw new Error('cadena sin cerrar');
        poner({tipo:'valor', valor:cadenaFiltro(m[1])}, 'valor'); i += m[0].length; continue;
      }
      if (c === '/' && ANTES_DE_REGEX.has(anterior)) {
        const p = leerDelimitado(texto, i + 1, '/');
        poner({tipo:'regex', valor:regexPosix(p.texto, true, false)}, 'regex'); i = p.fin; continue;
      }
      const numeroTxt = /^(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?/.exec(resto());
      if (numeroTxt) { poner({tipo:'valor', valor:Number(numeroTxt[0])}, 'valor'); i += numeroTxt[0].length; continue; }
      const nombre = /^[A-Za-z_][A-Za-z_0-9]*/.exec(resto());
      if (nombre) { poner({tipo:'nombre', valor:nombre[0]}, nombre[0]); i += nombre[0].length; continue; }
      const op = /^(?:\*\*=|\*\*|\+\+|--|\+=|-=|\*=|\/=|%=|\^=|==|!=|>=|<=|!~|&&|\|\||>>|[{}()[\],;$+*\/%<>=!~?:^|-])/.exec(resto());
      if (!op) throw new Error('símbolo no soportado: ' + c);
      const t = op[0] === '**' ? '^' : op[0] === '**=' ? '^=' : op[0];
      poner({tipo:t}, t); i += op[0].length;
    }
    tokens.push({tipo:'fin'});
    return tokens;
  }

  /* ---------- Sintaxis ---------- */
  function analizar(texto) {
    const tokens = lexico(texto);
    const funcionesUsuario = new Map();
    tokens.forEach((t, k) => { if (t.tipo === 'nombre' && (t.valor === 'function' || t.valor === 'func') && tokens[k + 1]?.tipo === 'nombre') funcionesUsuario.set(tokens[k + 1].valor, null); });
    let pos = 0, sinMayor = false, profundidad = 0;
    const es = t => tokens[pos].tipo === t;
    const esP = p => tokens[pos].tipo === 'nombre' && tokens[pos].valor === p;
    const descr = t => t.tipo === 'fin' ? 'el final del programa' : t.tipo === ';' ? 'un fin de línea' : t.tipo === 'nombre' || t.tipo === 'valor' ? String(t.valor) : t.tipo;
    const tomar = t => { if (!es(t)) throw new Error('se esperaba ' + t + ', encontrado ' + descr(tokens[pos])); return tokens[pos++]; };
    const saltar = () => { while (es(';')) pos++; };
    const esDestino = n => ['variable','indice','campo'].includes(n.tipo);
    const empiezaOperando = t => t.tipo === 'valor' || t.tipo === '$' || t.tipo === '(' || (t.tipo === 'nombre' && !PALABRAS.has(t.valor));

    function expresion() {
      if (++profundidad > 200) throw new Error('expresión demasiado anidada');
      try {
        const izq = ternario(), op = tokens[pos].tipo;
        if (['=','+=','-=','*=','/=','%=','^='].includes(op) && esDestino(izq)) { pos++; return {tipo:'asignacion', op, destino:izq, valor:expresion()}; }
        return izq;
      } finally { profundidad--; }
    }
    function ternario() {
      const c = binaria(1);
      if (!es('?')) return c;
      pos++; const a = expresion(); tomar(':'); const b = expresion();
      return {tipo:'ternario', c, a, b};
    }
    function binaria(minimo) {
      let izq = unario();
      while (true) {
        const t = tokens[pos]; let op = t.tipo, concat = false;
        if (t.tipo === 'nombre' && t.valor === 'in') op = 'in';
        else if (empiezaOperando(t)) { op = 'concat'; concat = true; }
        if (op === '>' && sinMayor) break;
        const prioridad = NIVEL[op];
        if (!prioridad || prioridad < minimo) break;
        if (!concat) pos++;
        if (op === 'in') { izq = {tipo:'en', claves:[izq], array:tomar('nombre').valor}; continue; }
        izq = {tipo:'binario', op, izquierda:izq, derecha:binaria(prioridad + 1)};
      }
      return izq;
    }
    function unario() {
      const t = tokens[pos];
      if (t.tipo === '!' || t.tipo === '-' || t.tipo === '+') { pos++; return {tipo:'unario', op:t.tipo, valor:unario()}; }
      const base = prefijo();
      if (es('^')) { pos++; return {tipo:'binario', op:'^', izquierda:base, derecha:unario()}; }
      return base;
    }
    function prefijo() {
      if (es('++') || es('--')) {
        const delta = tokens[pos++].tipo === '++' ? 1 : -1, destino = prefijo();
        if (!esDestino(destino)) throw new Error('++ y -- solo se aplican a variables, elementos de array o campos');
        return {tipo:'incremento', destino, delta, prefijo:true};
      }
      let n = primario();
      if ((es('++') || es('--')) && esDestino(n)) n = {tipo:'incremento', destino:n, delta:tokens[pos++].tipo === '++' ? 1 : -1};
      return n;
    }
    function listaIndices() {
      const guardado = sinMayor; sinMayor = false;
      const indices = [expresion()];
      while (es(',')) { pos++; indices.push(expresion()); }
      sinMayor = guardado; return indices;
    }
    function primario() {
      const t = tokens[pos];
      if (t.tipo === 'valor' || t.tipo === 'regex') { pos++; return t; }
      if (t.tipo === '$') { pos++; return {tipo:'campo', indice:(es('++') || es('--')) ? prefijo() : primario()}; }
      if (t.tipo === '(') {
        pos++; const guardado = sinMayor; sinMayor = false;
        const primera = expresion();
        if (es(',')) {
          const lista = [primera];
          while (es(',')) { pos++; lista.push(expresion()); }
          tomar(')'); sinMayor = guardado;
          if (!esP('in')) throw new Error('una lista entre paréntesis solo se admite antes de in');
          pos++; return {tipo:'en', claves:lista, array:tomar('nombre').valor};
        }
        tomar(')'); sinMayor = guardado; return primera;
      }
      if (t.tipo !== 'nombre') throw new Error('expresión incompleta cerca de ' + descr(t));
      if (t.valor === 'getline') {
        pos++; let destino = null, archivo = null;
        if (es('$') || (es('nombre') && !PALABRAS.has(tokens[pos].valor))) destino = primario();
        if (es('<')) { pos++; archivo = binaria(6); }
        return {tipo:'getline', destino, archivo};
      }
      if (PALABRAS.has(t.valor)) throw new Error('uso inesperado de ' + t.valor);
      pos++;
      const nombre = t.valor;
      if (es('(') && (FUNCIONES.has(nombre) || funcionesUsuario.has(nombre))) {
        pos++; const guardado = sinMayor; sinMayor = false; const args = [];
        while (!es(')')) { args.push(expresion()); if (es(',')) pos++; else break; }
        tomar(')'); sinMayor = guardado;
        return {tipo:'llamada', nombre, args, usuario:!FUNCIONES.has(nombre)};
      }
      if (nombre === 'length') return {tipo:'llamada', nombre, args:[], usuario:false};
      if (es('[')) { pos++; const indices = listaIndices(); tomar(']'); return {tipo:'indice', nombre, indices}; }
      return {tipo:'variable', nombre};
    }

    function imprimir(palabra) {
      pos++; sinMayor = true;
      const fin = () => es(';') || es('}') || es('fin') || es('>') || es('>>') || es('|');
      let args = null;
      if (es('(')) {                       // print(a, b)  /  printf("%s", a)
        const inicio = pos;
        try {
          pos++; sinMayor = false; const lista = [];
          if (!es(')')) { do { if (lista.length) tomar(','); lista.push(expresion()); } while (es(',')); }
          tomar(')'); sinMayor = true;
          if (fin()) args = lista; else pos = inicio;
        } catch (error) { pos = inicio; sinMayor = true; }
      }
      if (args === null) {
        args = [];
        if (!fin()) { do { if (args.length) tomar(','); args.push(expresion()); } while (es(',')); }
      }
      sinMayor = false;
      let redir = null;
      if (es('>') || es('>>')) { const modo = tokens[pos++].tipo; redir = {modo, destino:binaria(6)}; }
      else if (es('|')) throw new Error('print | comando no está soportado en el simulador');
      if (palabra === 'printf' && !args.length) throw new Error('printf necesita una cadena de formato');
      return {tipo:palabra, args, redir};
    }
    function cuerpo() { saltar(); return sentencia(); }
    function sentencia() {
      if (es('{')) return bloque();
      const palabra = tokens[pos].tipo === 'nombre' ? tokens[pos].valor : null;
      switch (palabra) {
        case 'if': {
          pos++; tomar('('); const condicion = expresion(); tomar(')'); const si = cuerpo();
          const despuesSi = pos; saltar(); let no = null;
          if (esP('else')) { pos++; no = cuerpo(); } else pos = despuesSi;
          return {tipo:'if', condicion, si, no};
        }
        case 'while': { pos++; tomar('('); const c = expresion(); tomar(')'); return {tipo:'while', c, cuerpo:cuerpo()}; }
        case 'do': {
          pos++; const c1 = cuerpo(); saltar();
          if (!esP('while')) throw new Error('do necesita while (condición)');
          pos++; tomar('('); const c = expresion(); tomar(')'); return {tipo:'do', c, cuerpo:c1};
        }
        case 'for': {
          pos++; tomar('(');
          if (es('nombre') && tokens[pos + 1].tipo === 'nombre' && tokens[pos + 1].valor === 'in' && tokens[pos + 2].tipo === 'nombre' && tokens[pos + 3].tipo === ')') {
            const variable = tokens[pos].valor, array = tokens[pos + 2].valor; pos += 4;
            return {tipo:'forin', variable, array, cuerpo:cuerpo()};
          }
          const init = es(';') ? null : simple(); tomar(';');
          const cond = es(';') ? null : expresion(); tomar(';');
          const paso = es(')') ? null : simple(); tomar(')');
          return {tipo:'for', init, cond, paso, cuerpo:cuerpo()};
        }
        case 'break': case 'continue': case 'next': pos++; return {tipo:palabra};
        case 'exit': case 'return': {
          pos++; const valor = (es(';') || es('}') || es('fin')) ? null : expresion();
          return {tipo:palabra, valor};
        }
        case 'delete': {
          pos++; const nombre = tomar('nombre').valor; let indices = null;
          if (es('[')) { pos++; indices = listaIndices(); tomar(']'); }
          return {tipo:'delete', nombre, indices};
        }
        case 'print': case 'printf': return imprimir(palabra);
        default: return simple();
      }
    }
    function simple() { return {tipo:'expresion', valor:expresion()}; }
    function terminar() {
      if (es('}') || es(';') || tokens[pos - 1].tipo === '}') return;
      if (es('fin')) throw new Error('falta }');
      if (es('|')) throw new Error('las tuberías internas ("comando" | getline) no están soportadas');
      throw new Error('falta ; entre acciones (encontrado ' + descr(tokens[pos]) + ')');
    }
    function bloque() {
      tomar('{'); const sentencias = []; saltar();
      while (!es('}')) {
        if (es('fin')) throw new Error('falta }');
        sentencias.push(sentencia()); terminar(); saltar();
      }
      tomar('}'); return {tipo:'bloque', sentencias};
    }
    function definirFuncion() {
      pos++; const nombre = tomar('nombre').valor; tomar('('); const params = [];
      while (!es(')')) { params.push(tomar('nombre').valor); if (es(',')) pos++; else break; }
      tomar(')'); saltar();
      funcionesUsuario.set(nombre, {params, cuerpo:bloque()});
    }

    const reglas = []; saltar();
    while (!es('fin')) {
      if (esP('function') || esP('func')) { definirFuncion(); saltar(); continue; }
      let fase = 'registro', condicion = null, hasta = null;
      if (esP('BEGIN') || esP('END')) fase = tokens[pos++].valor;
      else if (!es('{')) { condicion = expresion(); if (es(',')) { pos++; hasta = expresion(); } }
      if (fase !== 'registro' && !es('{')) throw new Error(fase + ' necesita una acción entre llaves');
      reglas.push({fase, condicion, hasta, activo:false, accion:es('{') ? bloque() : {tipo:'print', args:[], redir:null}});
      saltar();
    }
    return {reglas, funciones:funcionesUsuario};
  }

  /* ---------- Utilidades de texto ---------- */
  const sinG = re => re.global || re.sticky ? new RegExp(re.source, re.flags.replace(/[gy]/g, '')) : re;
  const prueba = (re, s) => sinG(re).test(s);
  function partirRegex(texto, re) {
    const g = new RegExp(re.source, re.flags.replace(/[gy]/g, '') + 'g'), partes = [];
    let ultimo = 0, m;
    while ((m = g.exec(texto))) { if (m[0] === '') { g.lastIndex++; continue; } partes.push(texto.slice(ultimo, m.index)); ultimo = m.index + m[0].length; }
    partes.push(texto.slice(ultimo)); return partes;
  }
  function expandir(repl, m, grupos) {   // & = coincidencia; \& literal; \1..\9 solo en gensub
    let r = '';
    for (let i = 0; i < repl.length; i++) {
      const c = repl[i];
      if (c === '\\' && i + 1 < repl.length) {
        const n = repl[i + 1];
        if (grupos && /\d/.test(n)) { r += m[Number(n)] ?? ''; i++; }
        else if (n === '&' || n === '\\') { r += n; i++; }
        else r += c;
      } else r += c === '&' ? m[0] : c;
    }
    return r;
  }
  function sustituir(texto, re, repl, global, grupos, cuantos = 0) {
    const g = new RegExp(re.source, re.flags.replace(/[gy]/g, '') + 'g');
    let salida = '', ultimo = 0, n = 0, m;
    while ((m = g.exec(texto))) {
      const i = m.index; n++;
      const tocaEste = !cuantos || n === cuantos;
      salida += texto.slice(ultimo, i) + (tocaEste ? expandir(repl, m, grupos) : m[0]);
      if (m[0] === '') { if (i >= texto.length) { ultimo = i; break; } salida += texto[i]; ultimo = i + 1; g.lastIndex = i + 1; }
      else ultimo = i + m[0].length;
      if (!global && tocaEste) break;
    }
    return {texto:salida + texto.slice(ultimo), n:cuantos ? (n >= cuantos ? 1 : 0) : n};
  }
  function strftime(fmt, ts) {
    const d = new Date((ts === undefined ? Date.now() / 1000 : numero(ts)) * 1000), p = (n, l = 2) => String(n).padStart(l, '0');
    const dias = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'], meses = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
    const dia = Math.floor((d - new Date(d.getFullYear(), 0, 0)) / 864e5);
    const t = {Y:d.getFullYear(), y:p(d.getFullYear() % 100), m:p(d.getMonth() + 1), d:p(d.getDate()), e:String(d.getDate()).padStart(2), H:p(d.getHours()), M:p(d.getMinutes()), S:p(d.getSeconds()), j:p(dia, 3), a:dias[d.getDay()], b:meses[d.getMonth()], p:d.getHours() < 12 ? 'AM' : 'PM', '%':'%'};
    t.F = t.Y + '-' + t.m + '-' + t.d; t.T = t.H + ':' + t.M + ':' + t.S; t.D = t.m + '/' + t.d + '/' + t.y; t.R = t.H + ':' + t.M;
    return fmt.replace(/%([YymdeHMSjabpFTDR%])/g, (m, c) => t[c]);
  }
  function formatear(valores) {
    const fmt = cad(valores[0] ?? ''); let k = 1;
    const sig = () => valores[k++];
    return fmt.replace(/%([-+ 0#]*)(\*|\d+)?(?:\.(\*|\d*))?([diouxXeEfFgGcs%])/g, (m, fl, an, pr, t) => {
      if (t === '%') return '%';
      let ancho = an === '*' ? Math.trunc(numero(sig())) : an === undefined ? 0 : Number(an);
      if (ancho < 0) { fl += '-'; ancho = -ancho; }
      let prec = pr === undefined ? null : pr === '*' ? Math.trunc(numero(sig())) : pr === '' ? 0 : Number(pr);
      if (prec !== null && prec < 0) prec = null;
      ancho = Math.min(ancho, 1000); if (prec !== null) prec = Math.min(prec, 100);
      const v = sig();
      let cuerpo = '', signo = '', numerico = true;
      if (t === 's') { numerico = false; cuerpo = cad(v ?? ''); if (prec !== null) cuerpo = [...cuerpo].slice(0, prec).join(''); }
      else if (t === 'c') {
        numerico = false;
        cuerpo = typeof v === 'number' || v instanceof NumStr ? String.fromCodePoint(Math.min(0x10ffff, Math.max(0, Math.trunc(numero(v))))) : ([...cad(v ?? '')][0] ?? '');
      } else if ('di'.includes(t)) {
        const n = Math.trunc(numero(v));
        if (!isFinite(n)) { numerico = false; cuerpo = Number.isNaN(n) ? 'nan' : 'inf'; }
        else { cuerpo = BigInt(Math.abs(n)).toString(); if (prec !== null) cuerpo = cuerpo.padStart(prec, '0'); }
        if (n < 0) signo = '-';
      } else if ('ouxX'.includes(t)) {
        const n = Math.trunc(numero(v)), b = BigInt.asUintN(64, BigInt(isFinite(n) ? n : 0));
        cuerpo = b.toString(t === 'o' ? 8 : t === 'u' ? 10 : 16); if (t === 'X') cuerpo = cuerpo.toUpperCase();
        if (prec !== null) cuerpo = cuerpo.padStart(prec, '0');
        if (fl.includes('#') && b !== 0n) cuerpo = (t === 'x' ? '0x' : t === 'X' ? '0X' : t === 'o' ? '0' : '') + cuerpo;
      } else {
        const n = numero(v);
        if (!isFinite(n)) { numerico = false; cuerpo = Number.isNaN(n) ? 'nan' : 'inf'; if (n < 0) signo = '-'; }
        else {
          if (n < 0 || Object.is(n, -0)) signo = '-';
          const a = Math.abs(n), p = prec ?? 6;
          cuerpo = 'fF'.includes(t) ? a.toFixed(p) : 'eE'.includes(t) ? a.toExponential(p).replace(/e([+-])(\d)$/, 'e$10$2') : formatoG(a, p, fl.includes('#'));
          if ('EG'.includes(t)) cuerpo = cuerpo.toUpperCase();
        }
      }
      if (!signo && 'dieEfFgG'.includes(t)) signo = fl.includes('+') ? '+' : fl.includes(' ') ? ' ' : '';
      let s = signo + cuerpo;
      if (s.length < ancho) {
        if (fl.includes('-')) s = s.padEnd(ancho);
        else if (fl.includes('0') && numerico && !(prec !== null && 'diouxX'.includes(t))) s = signo + cuerpo.padStart(ancho - signo.length, '0');
        else s = s.padStart(ancho);
      }
      return s;
    });
  }

  /* ---------- Ejecución ---------- */
  function ejecutar(e, args, stdin) {
    let separador = ' ', programa = null;
    const variables = {}, entradas = [], scripts = [], argv = ['awk'];
    const entrada = a => {
      const m = /^([A-Za-z_]\w*)=([\s\S]*)$/.exec(a);
      argv.push(a);
      return m ? {nombre:m[1], valor:valorTexto(cadenaFiltro(m[2]))} : {archivo:a};
    };
    for (let i = 0; i < args.length; i++) {
      const a = args[i];
      if (programa !== null) { entradas.push(entrada(a)); continue; }
      if (a === '--') { programa = scripts.length ? scripts.join('\n') : (args[++i] ?? null); continue; }
      if (/^-[Fvf]/.test(a)) {
        const valor = a.slice(2) || args[++i];
        if (valor == null) throw new Error('falta argumento después de ' + a);
        if (a[1] === 'F') separador = valor === 't' ? '\t' : cadenaFiltro(valor);
        else if (a[1] === 'f') scripts.push(...fuentesFiltro(e, [valor], stdin).map(f => f.texto));
        else {
          const m = /^([A-Za-z_]\w*)=([\s\S]*)$/.exec(valor);
          if (!m) throw new Error('-v necesita nombre=valor');
          variables[m[1]] = valorTexto(cadenaFiltro(m[2]));
        }
      } else if (a.startsWith('-') && a !== '-') throw new Error('opción no soportada: ' + a);
      else if (scripts.length) { programa = scripts.join('\n'); entradas.push(entrada(a)); }
      else programa = a;
    }
    programa ??= scripts.length ? scripts.join('\n') : null;
    if (programa == null) throw new Error('falta el programa');
    const {reglas, funciones} = analizar(String(programa));

    const vars = Object.create(null);
    Object.assign(vars, {FS:separador, OFS:' ', ORS:'\n', NR:0, FNR:0, NF:0, FILENAME:'', SUBSEP:'\x1c', RSTART:0, RLENGTH:-1, ARGC:argv.length}, variables);
    const arrays = new Map();
    const matriz = (nombre, pares) => arrays.set(nombre, new Map(pares));
    matriz('ARGV', argv.map((a, i) => [String(i), valorTexto(a)]));
    matriz('ENVIRON', Object.entries(e.vars || {}).map(([k, v]) => [k, valorTexto(String(v))]));

    const LIMITE = 1000000;
    let linea = '', campos = [], out = '', err = '', control = '', pasos = 0, codigo = 0, retorno = SIN, frame = null, llamadas = 0, semilla = 0, estadoAzar = 0;
    const salidas = new Map(), lectores = new Map(), cacheRegex = new Map();
    const paso = () => { if (++pasos > LIMITE) throw new Error('límite de operaciones alcanzado (¿bucle infinito?)'); };
    const regex = x => {
      if (x instanceof RegExp) return x;
      const s = cad(x);
      if (!cacheRegex.has(s)) cacheRegex.set(s, regexPosix(s, true, false));
      return cacheRegex.get(s);
    };
    const azar = () => { let t = (estadoAzar += 0x6D2B79F5); t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };

    function partirSep(texto, sep) {
      if (texto === '') return [];
      if (sep instanceof RegExp) return partirRegex(texto, sep);
      sep = cad(sep);
      if (sep === ' ') { const t = texto.trim(); return t === '' ? [] : t.split(/[ \t\n]+/); }
      if (sep === '') return Array.from(texto);
      if (sep.length === 1 && sep !== '\\') return texto.split(sep);   // un carácter es literal, aunque sea | o .
      return partirRegex(texto, regex(sep));
    }
    function dividir() { campos = partirSep(linea, vars.FS); vars.NF = campos.length; }
    function reconstruir() { linea = campos.join(cad(vars.OFS)); vars.NF = campos.length; }
    function ponerCampo(n, valor) {
      if (n === 0) { linea = cad(valor); dividir(); return; }
      while (campos.length < n) campos.push('');
      campos[n - 1] = cad(valor); reconstruir();
    }
    function fijarNF(valor) {
      const n = Math.trunc(numero(valor));
      if (n < 0 || n > 10000) throw new Error('NF fuera de rango');
      while (campos.length < n) campos.push('');
      campos.length = n; reconstruir();
    }
    const leerVar = n => { const v = frame && frame.has(n) ? frame.get(n) : n in vars ? vars[n] : SIN; return v instanceof Map ? SIN : v; };
    function escribirVar(n, v) {
      if (frame && frame.has(n)) frame.set(n, v);
      else if (n === 'NF') fijarNF(v);
      else vars[n] = v;
    }
    function leerArray(n) {
      if (frame && frame.has(n)) {
        let v = frame.get(n);
        if (!(v instanceof Map)) { if (!(v instanceof Sin)) throw new Error(n + ': es una variable, no un array'); v = new Map(); frame.set(n, v); }
        return v;
      }
      if (!arrays.has(n)) { if (n in vars) throw new Error(n + ': es una variable, no un array'); arrays.set(n, new Map()); }
      return arrays.get(n);
    }
    const esArray = nodo => nodo.tipo === 'variable' && (frame && frame.has(nodo.nombre) ? frame.get(nodo.nombre) instanceof Map : arrays.has(nodo.nombre));
    const clave = lista => lista.map(i => cad(evaluar(i))).join(cad(vars.SUBSEP));
    function ref(nodo) {
      if (nodo.tipo === 'variable') return {leer:() => leerVar(nodo.nombre), poner:v => escribirVar(nodo.nombre, v)};
      if (nodo.tipo === 'indice') {
        const a = leerArray(nodo.nombre), k = clave(nodo.indices);
        return {leer:() => { if (!a.has(k)) a.set(k, SIN); return a.get(k); }, poner:v => a.set(k, v)};
      }
      if (nodo.tipo === 'campo') {
        const n = Math.trunc(numero(evaluar(nodo.indice)));
        if (n < 0 || n > 10000) throw new Error('índice de campo fuera de rango: ' + n);
        return {leer:() => n === 0 ? valorTexto(linea) : n <= campos.length ? valorTexto(campos[n - 1]) : SIN, poner:v => ponerCampo(n, v)};
      }
      throw new Error('destino de asignación no válido');
    }

    /* Lectura de la entrada: archivos y asignaciones var=valor en el orden de la línea de comandos */
    const pendientes = []; let actual = null, siguiente = 0, usoStdin = false;
    const hayArchivos = entradas.some(x => x.archivo !== undefined);
    function abrirSiguiente() {
      while (!pendientes.length) {
        if (siguiente >= entradas.length) {
          if (hayArchivos || usoStdin) return false;
          usoStdin = true; pendientes.push(...fuentesFiltro(e, [], stdin)); continue;
        }
        const x = entradas[siguiente++];
        if (x.nombre) { vars[x.nombre] = x.valor; continue; }
        try { pendientes.push(...fuentesFiltro(e, [x.archivo], stdin)); }
        catch (error) { err += 'awk: ' + error.message + '\n'; codigo = 2; }
      }
      const f = pendientes.shift();
      actual = {registros:lineasFiltro(f.texto), i:0}; vars.FNR = 0; vars.FILENAME = f.raw;
      return true;
    }
    function leerRegistro() {
      while (true) {
        if (actual && actual.i < actual.registros.length) { vars.NR = numero(vars.NR) + 1; vars.FNR = numero(vars.FNR) + 1; return actual.registros[actual.i++]; }
        if (!abrirSiguiente()) return null;
      }
    }

    /* Salida: stdout, stderr y archivos virtuales */
    function emitir(texto, redir) {
      if (!redir) { out += texto; if (out.length > 2e6) throw new Error('la salida supera el límite del simulador'); return; }
      const destino = cad(evaluar(redir.destino));
      if (destino === '/dev/stdout' || destino === '-') { out += texto; return; }
      if (destino === '/dev/stderr') { err += texto; return; }
      if (destino === '/dev/null') return;
      const ruta = rutaAbs(destino, e.cwd);
      if (!salidas.has(ruta)) {
        if (typeof esDir === 'function' && esDir(e, ruta)) throw new Error(destino + ': Is a directory');
        if (typeof esDir === 'function' && typeof padreDe === 'function' && !esDir(e, padreDe(ruta))) throw new Error(destino + ': No such file or directory');
        const previo = e.fs[ruta];
        salidas.set(ruta, redir.modo === '>>' && previo?.tipo === 'file' ? (previo.contenido || '') : '');
      }
      salidas.set(ruta, salidas.get(ruta) + texto);
    }
    function guardarSalidas() {
      for (const [ruta, contenido] of salidas) {
        const previo = e.fs[ruta];
        e.fs[ruta] = {...(previo || {}), tipo:'file', contenido, modo:previo?.modo || (typeof modoConUmask === 'function' ? modoConUmask(0o666, e) : '644'), mtime:Date.now()};
      }
    }

    /* Expresiones */
    function llamarUsuario(nodo) {
      const def = funciones.get(nodo.nombre);
      if (!def) throw new Error('función no definida: ' + nodo.nombre);
      if (nodo.args.length > def.params.length) throw new Error('la función ' + nodo.nombre + ' admite ' + def.params.length + ' argumentos');
      if (llamadas >= 100) throw new Error('recursión demasiado profunda');
      const nuevo = new Map(def.params.map(p => [p, SIN]));
      nodo.args.forEach((a, i) => {
        if (a.tipo === 'variable' && (esArray(a) || leerVar(a.nombre) instanceof Sin)) nuevo.set(def.params[i], leerArray(a.nombre));   // los arrays se pasan por referencia
        else nuevo.set(def.params[i], evaluar(a));
      });
      const previo = frame; frame = nuevo; llamadas++; retorno = SIN;
      try { accion(def.cuerpo); } finally { frame = previo; llamadas--; }
      if (control === 'return') control = '';
      const valor = retorno; retorno = SIN; return valor;
    }
    function evaluar(nodo, patron = false) {
      paso();
      switch (nodo.tipo) {
        case 'valor': return nodo.valor;
        case 'regex': return patron ? nodo.valor : Number(prueba(nodo.valor, linea));
        case 'variable': return leerVar(nodo.nombre);
        case 'indice': return ref(nodo).leer();
        case 'campo': return ref(nodo).leer();
        case 'asignacion': {
          const r = ref(nodo.destino), v = evaluar(nodo.valor);
          let nuevo = v;
          if (nodo.op !== '=') {
            const a = numero(r.leer()), b = numero(v);
            if ((nodo.op === '/=' || nodo.op === '%=') && b === 0) throw new Error('división por cero');
            nuevo = nodo.op === '+=' ? a + b : nodo.op === '-=' ? a - b : nodo.op === '*=' ? a * b : nodo.op === '/=' ? a / b : nodo.op === '%=' ? a % b : Math.pow(a, b);
          }
          r.poner(nuevo); return nuevo;
        }
        case 'incremento': { const r = ref(nodo.destino), previo = numero(r.leer()); r.poner(previo + nodo.delta); return nodo.prefijo ? previo + nodo.delta : previo; }
        case 'ternario': return verdad(evaluar(nodo.c)) ? evaluar(nodo.a) : evaluar(nodo.b);
        case 'unario': { const v = evaluar(nodo.valor); return nodo.op === '!' ? Number(!verdad(v)) : nodo.op === '-' ? -numero(v) : numero(v); }
        case 'en': return Number(leerArray(nodo.array).has(clave(nodo.claves)));
        case 'getline': {
          let texto;
          if (nodo.archivo) {
            const nombre = cad(evaluar(nodo.archivo));
            let l = lectores.get(nombre);
            if (!l) { try { l = {registros:lineasFiltro(fuentesFiltro(e, [nombre], '')[0]?.texto ?? ''), i:0}; } catch (error) { return -1; } lectores.set(nombre, l); }
            if (l.i >= l.registros.length) return 0;
            texto = l.registros[l.i++].texto;
          } else { const r = leerRegistro(); if (r === null) return 0; texto = r.texto; }
          if (nodo.destino) ref(nodo.destino).poner(valorTexto(texto)); else { linea = texto; dividir(); }
          return 1;
        }
        case 'llamada': return llamada(nodo);
        case 'binario': {
          const op = nodo.op, a = evaluar(nodo.izquierda);
          if (op === '&&') return Number(verdad(a) && verdad(evaluar(nodo.derecha)));
          if (op === '||') return Number(verdad(a) || verdad(evaluar(nodo.derecha)));
          const b = evaluar(nodo.derecha, op === '~' || op === '!~');
          if (op === '~' || op === '!~') return Number(prueba(regex(b), cad(a)) === (op === '~'));
          if (op === 'concat') return cad(a) + cad(b);
          if (op === '+') return numero(a) + numero(b);
          if (op === '-') return numero(a) - numero(b);
          if (op === '*') return numero(a) * numero(b);
          if (op === '^') return Math.pow(numero(a), numero(b));
          if (op === '/' || op === '%') { if (!numero(b)) throw new Error('división por cero'); return op === '/' ? numero(a) / numero(b) : numero(a) % numero(b); }
          const c = comparar(a, b);
          return Number(op === '==' ? c === 0 : op === '!=' ? c !== 0 : op === '<' ? c < 0 : op === '>' ? c > 0 : op === '<=' ? c <= 0 : c >= 0);
        }
        default: throw new Error('expresión no soportada');
      }
    }
    function llamada(nodo) {
      const f = nodo.nombre, a0 = nodo.args[0];
      if (nodo.usuario) return llamarUsuario(nodo);
      if (f === 'split') {
        if (!nodo.args[1] || nodo.args[1].tipo !== 'variable') throw new Error('split necesita un nombre de array como segundo argumento');
        const texto = cad(evaluar(a0)), partes = partirSep(texto, nodo.args[2] ? evaluar(nodo.args[2], true) : vars.FS), array = leerArray(nodo.args[1].nombre);
        array.clear(); partes.forEach((v, i) => array.set(String(i + 1), valorTexto(v)));
        return partes.length;
      }
      if (f === 'length') {
        if (!a0) return [...linea].length;
        if (esArray(a0)) return leerArray(a0.nombre).size;
        return [...cad(evaluar(a0))].length;
      }
      if (f === 'sub' || f === 'gsub') {
        const re = regex(evaluar(a0, true)), repl = cad(evaluar(nodo.args[1]));
        const destino = nodo.args[2] && esDestino(nodo.args[2]) ? ref(nodo.args[2]) : nodo.args[2] ? null : ref({tipo:'campo', indice:{tipo:'valor', valor:0}});
        const original = cad(destino ? destino.leer() : evaluar(nodo.args[2]));
        const r = sustituir(original, re, repl, f === 'gsub', false);
        if (r.n && destino) destino.poner(r.texto);
        return r.n;
      }
      if (f === 'gensub') {
        const re = regex(evaluar(a0, true)), repl = cad(evaluar(nodo.args[1])), how = nodo.args[2] ? cad(evaluar(nodo.args[2])) : 'g';
        const texto = cad(nodo.args[3] ? evaluar(nodo.args[3]) : linea), global = /^[gG]/.test(how);
        return sustituir(texto, re, repl, global, true, global ? 0 : Math.max(1, Math.trunc(numero(how)))).texto;
      }
      if (f === 'match') {
        const texto = cad(evaluar(a0)), m = sinG(regex(evaluar(nodo.args[1], true))).exec(texto);
        vars.RSTART = m ? m.index + 1 : 0; vars.RLENGTH = m ? m[0].length : -1;
        if (nodo.args[2]) {
          if (nodo.args[2].tipo !== 'variable') throw new Error('el tercer argumento de match debe ser un array');
          const arr = leerArray(nodo.args[2].nombre); arr.clear();
          if (m) m.forEach((g, i) => { if (g !== undefined) arr.set(String(i), valorTexto(g)); });
        }
        return vars.RSTART;
      }
      const v = nodo.args.map(a => evaluar(a)), [a, b, c] = v;
      switch (f) {
        case 'sprintf': return formatear(v);
        case 'index': return cad(a).indexOf(cad(b)) + 1;
        case 'tolower': return cad(a).toLowerCase();
        case 'toupper': return cad(a).toUpperCase();
        case 'int': return Math.trunc(numero(a));
        case 'sqrt': return Math.sqrt(numero(a));
        case 'exp': return Math.exp(numero(a));
        case 'log': return Math.log(numero(a));
        case 'sin': return Math.sin(numero(a));
        case 'cos': return Math.cos(numero(a));
        case 'atan2': return Math.atan2(numero(a), numero(b));
        case 'rand': return azar();
        case 'srand': { const previo = semilla; semilla = a === undefined ? Math.floor(Date.now() / 1000) : Math.trunc(numero(a)); estadoAzar = semilla; return previo; }
        case 'systime': return Math.floor(Date.now() / 1000);
        case 'strftime': return strftime(a === undefined ? '%a %b %e %H:%M:%S %Y' : cad(a), b);
        case 'close': lectores.delete(cad(a)); return 0;
        case 'fflush': return 0;
        case 'substr': {
          const s = [...cad(a)];
          let ini = Math.round(numero(b));
          let fin = c === undefined ? Infinity : ini + Math.round(numero(c));
          ini = Math.max(ini, 1); fin = Math.min(fin, s.length + 1);
          return fin <= ini ? '' : s.slice(ini - 1, fin - 1).join('');
        }
        default: throw new Error('función no soportada: ' + f);
      }
    }

    /* Sentencias */
    function bucle() {   // devuelve true si hay que salir del bucle
      if (control === 'break') { control = ''; return true; }
      if (control === 'continue') { control = ''; return false; }
      return Boolean(control);
    }
    function accion(n) {
      if (control || !n) return;
      paso();
      switch (n.tipo) {
        case 'bloque': for (const s of n.sentencias) { accion(s); if (control) break; } break;
        case 'if': accion(verdad(evaluar(n.condicion)) ? n.si : n.no); break;
        case 'while': while (verdad(evaluar(n.c))) { accion(n.cuerpo); if (bucle()) break; } break;
        case 'do': do { accion(n.cuerpo); if (bucle()) break; } while (verdad(evaluar(n.c))); break;
        case 'for':
          if (n.init) accion(n.init);
          while (!n.cond || verdad(evaluar(n.cond))) { accion(n.cuerpo); if (bucle()) break; if (n.paso) accion(n.paso); }
          break;
        case 'forin': {
          const a = leerArray(n.array);
          for (const k of [...a.keys()]) { if (!a.has(k)) continue; escribirVar(n.variable, valorTexto(k)); accion(n.cuerpo); if (bucle()) break; }
          break;
        }
        case 'break': case 'continue': case 'next': control = n.tipo; break;
        case 'exit': if (n.valor) codigo = Math.trunc(numero(evaluar(n.valor))); control = 'exit'; break;
        case 'return': retorno = n.valor ? evaluar(n.valor) : SIN; control = 'return'; break;
        case 'delete': { const a = leerArray(n.nombre); if (n.indices) a.delete(clave(n.indices)); else a.clear(); break; }
        case 'expresion': evaluar(n.valor); break;
        case 'print': {
          const v = n.args.map(a => evaluar(a));
          emitir((n.args.length ? v.map(cad).join(cad(vars.OFS)) : linea) + cad(vars.ORS), n.redir); break;
        }
        case 'printf': emitir(formatear(n.args.map(a => evaluar(a))), n.redir); break;
      }
    }
    function aplicar(fase) {
      for (const r of reglas) {
        if (r.fase !== fase) continue;
        let ok = true;
        if (fase === 'registro' && r.condicion) {
          if (r.hasta) {
            if (r.activo) { ok = true; if (verdad(evaluar(r.hasta))) r.activo = false; }
            else if (verdad(evaluar(r.condicion))) { r.activo = !verdad(evaluar(r.hasta)); }
            else ok = false;
          } else ok = verdad(evaluar(r.condicion));
        }
        if (ok) accion(r.accion);
        if (control) break;
      }
    }

    const necesitaEntrada = reglas.some(r => r.fase !== 'BEGIN');
    try {
      aplicar('BEGIN');
      if (control !== 'exit' && necesitaEntrada) {
        for (let r; (r = leerRegistro()) !== null;) {
          linea = r.texto; dividir(); control = ''; aplicar('registro');
          if (control === 'exit') break;
        }
      }
      control = ''; aplicar('END');
    } catch (error) { err += 'awk: ' + error.message + '\n'; codigo = 2; }
    finally { guardarSalidas(); }
    return err || codigo ? {out, err, code:codigo} : out;
  }
  window.PorLibreAwk = {ejecutar};
})();
