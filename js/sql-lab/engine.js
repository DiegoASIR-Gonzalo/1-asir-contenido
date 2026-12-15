// Función autocontenida para ejecutar el mismo motor en un Worker y en las pruebas.
function createLabEngine(SQL) {
  const tokens = /--[^\n]*|\/\*[\s\S]*?\*\/|'(?:''|[^'])*'|"(?:""|[^"])*"|\x60(?:\x60\x60|[^\x60])*\x60|[^'"\/\x60-]+|[-/]|./gs;
  const fail = message => { throw new Error(message); };

  function translate(input, engine, today) {
    const maria = engine === 'MariaDB', oracle = engine === 'Oracle', pg = engine === 'PostgreSQL';
    const literals = [];
    if (/[\x00-\x08]/.test(input)) fail('Hay caracteres de control en la consulta.');
    // Aparta las cadenas antes de separar sentencias y adaptar la sintaxis del gestor.
    let sql = input.replace(tokens, part => {
      if (/^(--|\/\*)/.test(part)) return ' ';
      if (!/^['"\x60]/.test(part)) return part;
      if (part.length === 1) fail('Falta cerrar una comilla.');
      if (part[0] === '\x60' && !maria) fail('Usa comillas dobles para identificar columnas en ' + engine + '.');
      if (part[0] === "'" || (maria && part[0] === '"')) {
        const value = part[0] === "'" ? part : "'" + part.slice(1,-1).replace(/""/g,'"').replace(/'/g,"''") + "'";
        return '\x01' + (literals.push(oracle && value === "''" ? 'NULL' : value) - 1) + '\x02';
      }
      // Los identificadores sencillos se conservan para fechas y nombres de vistas.
      return /^[a-z_]\w*$/i.test(part.slice(1,-1)) ? part.slice(1,-1) : '\x01' + (literals.push(part) - 1) + '\x02';
    }).trim();
    if (!sql) fail('Escribe una consulta para empezar.');
    const forbidden = [
      [!maria, /\b(IFNULL|CURDATE|DATE_SUB|DATE_ADD|DATEDIFF|MONTH|YEAR)\s*\(/i, 'Esta función es de MariaDB. Consulta la guía de ' + engine + '.'],
      [!oracle, /\b(SYSDATE|MINUS)\b|\b(NVL|ADD_MONTHS)\s*\(/i, 'Esta sintaxis es de Oracle. Consulta la guía de ' + engine + '.'],
      [!pg, /::\s*\w+|\bILIKE\b|\bDATE_PART\s*\(/i, 'Esta sintaxis es de PostgreSQL.'],
      [maria, /\b(?:TO_CHAR|TO_DATE)\s*\(/i, 'Prueba MONTH, YEAR o un literal de fecha en MariaDB.'],
      [oracle, /\bNOW\s*\(/i, 'En Oracle usa SYSDATE o CURRENT_DATE.'],
      [maria, /\bFULL\s+(?:OUTER\s+)?JOIN\b/i, 'En MariaDB combina LEFT JOIN y UNION para conservar ambos lados.'],
      [oracle, /\bLIMIT\b/i, 'En Oracle usa FETCH FIRST n ROWS ONLY.'],
      [oracle, /\bEXCEPT\b/i, 'En esta simulación de Oracle usa MINUS.'],
      [!maria, /\bLIMIT\s+\d+\s*,/i, 'Usa LIMIT seguido de OFFSET en PostgreSQL.'],
      [true, /\b(?:sqlite_\w+|pragma_\w+|load_extension|readfile|writefile|randomblob|zeroblob|printf|format|group_concat)\b/i, 'Función o tabla fuera del alcance de este simulador.']
    ];
    for (const [active, pattern, message] of forbidden) if (active && pattern.test(sql)) fail(message);

    const now = "'" + today + "'";
    sql = sql.replace(/\bCREATE\s+OR\s+REPLACE\s+VIEW\b/gi, 'CREATE VIEW')
      .replace(/\bDATE\s+(?=\x01)/gi, '')
      .replace(/\b(?:CURRENT_DATE\b(?:\s*\(\s*\))?|(?:NOW|CURDATE)\s*\(\s*\)|TRUNC\s*\(\s*(?:SYSDATE|CURRENT_DATE)\s*\)|SYSDATE\b)/gi, now)
      .replace(/\b(?:IFNULL|NVL)\s*\(/gi, 'COALESCE(')
      .replace(/\bEXTRACT\s*\(\s*(MONTH|YEAR|DAY)\s+FROM\s+([.\w]+|'[-\d]+')\s*\)/gi, 'LAB_$1($2)')
      .replace(/\bDATE_PART\s*\(\s*\x01(\d+)\x02\s*,\s*([.\w]+|'[-\d]+')\s*\)/gi, (_,i,field) => {
        const unit = literals[i].slice(1,-1).toUpperCase();
        if (!['MONTH','YEAR','DAY'].includes(unit)) fail('DATE_PART admite month, year y day.');
        return 'LAB_' + unit + '(' + field + ')';
      })
      .replace(/\b(?:MONTH|YEAR)\s*\(/gi, match => 'LAB_' + match)
      .replace(/\bFETCH\s+(?:FIRST|NEXT)\s+(\d+)\s+ROWS?\s+ONLY\b/gi, 'LIMIT $1')
      .replace(/\bMINUS\b/gi, 'EXCEPT')
      .replace(/\bILIKE\b/gi, 'LIKE')
      .replace(/::\s*(?:date|numeric(?:\(\d+,\s*\d+\))?|decimal|text|int(?:eger)?)\b/gi, '')
      .replace(/\bFROM\s+dual\b/gi, '')
      .replace(/\bSCOTT\s*\.\s*(emp|dept)\b/gi, '$1')
      .replace(/\b(DATE_SUB|DATE_ADD)\s*\(\s*([^,]+),\s*INTERVAL\s+(\d+)\s+(YEAR|MONTH|DAY)S?\s*\)/gi,
        (_, fn, base, n, unit) => "date(" + base + ", '" + (/sub/i.test(fn) ? '-' : '+') + n + ' ' + unit + "')")
      .replace(/\bADD_MONTHS\s*\(\s*([^,]+),\s*([-+]?\s*\d+)\s*\)/gi,
        (_, base, n) => "date(" + base + ", '" + n.replace(/\s/g,'') + " months')")
      .replace(/('[-\d]+'|[\w.]+)\s*([-+])\s*INTERVAL\s+(\d+)\s+(YEAR|MONTH|DAY)S?\b/gi,
        (_, base, sign, n, unit) => {
          if (!maria) fail("Pon el intervalo entre comillas, por ejemplo INTERVAL '1' MONTH.");
          return "date(" + base + ", '" + sign + n + " " + unit + "')";
        })
      .replace(/('[-\d]+'|[\w.]+)\s*([-+])\s*INTERVAL\s*\x01(\d+)\x02(?:\s+(YEAR|MONTH|DAY)S?)?/gi,
        (_, base, sign, i, unit) => {
          const interval = (literals[i].slice(1,-1) + (unit ? ' ' + unit : '')).trim();
          if (!/^\d+\s+(year|month|day)s?$/i.test(interval)) fail('Intervalo no compatible. Usa días, meses o años.');
          return "date(" + base + ", '" + sign + interval + "')";
        })
      .replace(/('[-\d]+')\s*-\s*((?:\w+\.)?(?:Fecha\w+|hiredate))\b/gi, 'DATEDIFF($1, $2)')
      .replace(/\b(UPDATE|DELETE\s+FROM)\s+(emp)\s+(?!SET\b|WHERE\b|AS\b)(\w+)\b/gi, '$1 $2 AS $3');
    return sql.split(';').map(s => s.trim()).filter(Boolean)
      .map(s => s.replace(/\x01(\d+)\x02/g, (_, i) => literals[i]));
  }

  function database(schema, engine) {
    const db = new SQL.Database();
    db.run('PRAGMA foreign_keys=ON; PRAGMA temp_store=MEMORY;');
    const maria = engine === 'MariaDB';
    if (!maria) db.run('PRAGMA case_sensitive_like=ON');
    for (const [name, {columns, rows}] of Object.entries(schema)) {
      const definitions = columns.map(c => c.name + ' ' + c.type +
        (maria && /CHAR/.test(c.type) ? ' COLLATE NOCASE' : ''));
      db.run('CREATE TABLE ' + name + ' (' + definitions.join(',') + ')');
      const insert = db.prepare('INSERT INTO ' + name + ' VALUES (' + columns.map(() => '?').join(',') + ')');
      for (const row of rows) insert.run(row);
      insert.free();
    }
    db.create_function('DATEDIFF', (a,b) => a && b ? (Date.parse(a)-Date.parse(b))/86400000 : null);
    for (const [name, pos, len] of [['YEAR',0,4],['MONTH',5,2],['DAY',8,2]]) {
      db.create_function('LAB_' + name, value => value == null ? null : Number(String(value).slice(pos,pos+len)));
    }
    db.create_function('UPPER', x => x == null ? null : String(x).toUpperCase());
    db.create_function('LOWER', x => x == null ? null : String(x).toLowerCase());
    if (!maria) {
      db.create_function('TO_CHAR', (date, format) => {
        if (date == null || format == null) return null;
        const [year, month, day] = String(date).split('-');
        return format.toUpperCase().replace(/YYYY/g,year).replace(/MM/g,month).replace(/DD/g,day);
      });
      db.create_function('TO_DATE', (date, format) => {
        if (date == null || format == null) return null;
        const parts = String(date).split(/[./-]/);
        const order = format.toUpperCase().split(/[./-]/);
        return ['YYYY','MM','DD'].map(unit => parts[order.indexOf(unit)]?.padStart(unit.length,'0')).join('-');
      });
    }
    return db;
  }

  function read(db, sql) {
    db.run('PRAGMA query_only=ON');
    const stmt = db.prepare(sql);
    try {
      const columns = stmt.getColumnNames(), rows = [];
      if (columns.length > 100) fail('Selecciona menos columnas. El límite es 100.');
      let size = 0;
      while (stmt.step()) {
        const row = stmt.get();
        size += JSON.stringify(row).length;
        if (rows.length >= 1000 || size > 200000) fail('Resultado demasiado grande. Reduce la selección a 1000 filas o menos.');
        rows.push(row);
      }
      return { columns, rows };
    } finally { stmt.free(); }
  }

  function execute(task, input) {
    const {schema, challenge, engine, today} = task;
    const statements = translate(input, engine, today);
    if (!statements.length) fail('Escribe una consulta para empezar.');
    const [sql, follow] = statements;
    const isSelect = s => /^(SELECT|WITH)\b/i.test(s);
    if (statements.length > 2 || (follow && (!isSelect(follow) || isSelect(sql)))) {
      fail('Ejecuta una sentencia por intento. Tras crear una vista o modificar emp puedes añadir un SELECT.');
    }
    const db = database(schema, engine);
    if (engine === 'PostgreSQL' && /\bILIKE\b/i.test(input)) db.run('PRAGMA case_sensitive_like=OFF');
    try {
      if (isSelect(sql)) return { ...read(db, sql), kind: 'SELECT' };
      if (challenge.view) {
        const match = /^CREATE\s+VIEW\s+([a-z_]\w*)\b/i.exec(sql);
        if (!match || match[1].toLowerCase() !== challenge.view) fail('Crea la vista ' + challenge.view + ' con CREATE VIEW.');
        db.run(sql);
        if (follow) read(db, follow);
        return { ...read(db, 'SELECT * FROM ' + challenge.view), kind: 'VIEW' };
      }
      if (challenge.action) {
        const action = /^(INSERT\s+INTO|UPDATE|DELETE\s+FROM)\s+emp\b/i.exec(sql)?.[1].toUpperCase().split(/\s/)[0];
        if (action !== challenge.action) fail('Este reto pide ' + challenge.action + ' sobre emp.');
        db.run(sql);
        const changes = db.getRowsModified();
        if (follow) read(db, follow);
        const data = read(db, 'SELECT * FROM emp ORDER BY empno');
        // SQLite no impone la escala de DECIMAL(7,2) al almacenar.
        for (const row of data.rows) for (const i of [5,6]) {
          if (typeof row[i] === 'number') row[i] = Math.round((row[i] + Number.EPSILON)*100)/100;
        }
        return { ...data, kind: action, changes };
      }
      fail('Este reto admite una consulta SELECT o WITH.');
    } finally { db.close(); }
  }

  function same(a,b) {
    return a.length === b.length && a.every((v,i) => v === b[i] ||
      (typeof v === 'number' && typeof b[i] === 'number' && Math.abs(v-b[i]) < 0.000001));
  }
  function compare(actual, expected, ordered) {
    if (actual.kind !== expected.kind) return expected.kind === 'VIEW' ?
      'La consulta se ha ejecutado. Crea la vista solicitada para superar el reto.' :
      'Puedes explorar los datos con SELECT. Para resolver el reto, usa ' + expected.kind + ' en emp.';
    if (actual.columns.length !== expected.columns.length) return 'Se esperaban ' + expected.columns.length + ' columnas y has devuelto ' + actual.columns.length + '.';
    if (actual.rows.length !== expected.rows.length) return 'Se esperaban ' + expected.rows.length + ' filas y has obtenido ' + actual.rows.length + '.';
    const pending = expected.rows.slice();
    for (const [index, row] of actual.rows.entries()) {
      const i = pending.findIndex(r => same(r, row));
      if (i < 0) {
        if (expected.changes != null) {
          const employee = expected.rows.find(r => r[0] === row[0]);
          if (!employee) return 'Revisa el empleado ' + row[0] + '. No debería aparecer en el estado final de emp.';
          const fields = expected.columns.filter((_, j) => !same([row[j]], [employee[j]]));
          return 'Revisa el empleado ' + row[0] + '. Hay diferencias en ' + fields.join(', ') + '.';
        }
        if (expected.rows.some(r => same(r, row))) return 'La fila ' + (index + 1) + ' aparece más veces de las esperadas. Revisa los duplicados.';
        return 'La fila ' + (index + 1) + ' no coincide con ninguna fila esperada. Revisa los filtros y el orden de las columnas.';
      }
      pending.splice(i,1);
    }
    if (ordered) {
      const first = actual.rows.findIndex((row,i) => !same(row,expected.rows[i]));
      if (first >= 0) return 'Los valores son correctos. El orden cambia a partir de la fila ' + (first + 1) + '.';
    }
    return '';
  }
  return { execute, compare };
}

async function startLabWorker() {
  const engine = createLabEngine(await initSqlJs());
  self.onmessage = ({ data: task }) => {
    try {
      const expected = engine.execute(task, task.reference);
      if (task.preview) return self.postMessage({ expected });
      const actual = engine.execute(task, task.input);
      const message = engine.compare(actual, expected, task.challenge.ordered);
      self.postMessage({ expected, actual, message });
    } catch (error) {
      self.postMessage({ error: error.message });
    }
  };
}
