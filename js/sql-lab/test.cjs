// Ejecutar con node js/sql-lab/test.cjs. No necesita instalar paquetes.
const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const init = require('./vendor/sql-asm.js');
const files = ['data','challenges','engine'].map(file => fs.readFileSync(__dirname + '/' + file + '.js','utf8'));
const [data, catalog, create] = vm.runInNewContext(files.join('\n') + '\n;[labData, labCatalog, createLabEngine]');
init().then(SQL => {
  const { execute, compare } = create(SQL);
  const task = (i, engine = 'MariaDB') => {
    const challenge = catalog.list[i];
    return {engine, challenge, today:data.today, schema:data.schema(challenge)};
  };
  const expected = (i,engine) => execute(task(i,engine),catalog.solution(catalog.list[i],engine));
  // Resultados calculados a partir de los datos, independientes de las consultas SQL.
  const counts = [
    6,3,8,6,3,3,3,2,6,3,
    2,4,3,6,4,3,3,9,6,7,
    5,3,8,2,2,1,15,15,16,6,2,3,15,14,14,14,13,6,14,15
  ];
  const changes = [1,8,1,4,1,8,1,1];
  assert.equal(new Set(catalog.list.map(c=>c.id)).size, 40);
  catalog.list.forEach((c,i) => {
    const results = catalog.engines.map(e => {
      try { return expected(i,e); } catch (error) { console.error(c.title,e,catalog.solution(c,e)); throw error; }
    });
    for (const result of results) {
      assert.equal(result.rows.length, counts[i], c.title);
      assert.equal(compare(result,results[0],c.ordered), '',c.title);
      if (c.action) assert.equal(result.changes, changes[i-32], c.title);
    }
    console.log(c.id, results[0].rows.length,results[0].changes ?? '');
  });
  const result = sql => execute(task(0),sql);
  assert.equal(result('SELECT CURRENT_DATE - INTERVAL 1 YEAR').rows[0][0], '2025-12-15');
  assert.equal(execute(task(0,'Oracle'),"SELECT TO_CHAR(ADD_MONTHS(SYSDATE, -2),'MM') FROM dual").rows[0][0], '10');
  assert.equal(execute(task(0,'PostgreSQL'),"SELECT DATE_PART('month', CURRENT_DATE)").rows[0][0],12);
  assert.equal(expected(39,'Oracle').rows.at(-1).join('|'),'8003|SALGADO|CLERK|7839|1980-12-17|1566.67||10');
  assert.equal(expected(32,'PostgreSQL').rows.at(-1).join('|'),'8002|RAMOS|SALESMAN||2026-12-15|1600||30');
  assert.equal(expected(25,'MariaDB').rows[0].join('|'),'30|2200');
  assert.equal(expected(5,'MariaDB').rows.flat().join('|'),'Ana Vega|Bruno Gil|Lucía Torres');
  assert.equal(compare(result('SELECT DISTINCT c.IdCliente AS id, c.Nombre FROM clientes c JOIN envios e USING (IdCliente) ORDER BY 1 DESC'),expected(0,'MariaDB')), '');
  assert(compare(result('SELECT IdCliente, Nombre FROM clientes'),expected(0,'MariaDB')));
  assert.equal(result("SELECT 'SYSDATE; -- NVL' /* ; */ AS texto; -- prueba").rows[0][0],'SYSDATE; -- NVL');
  assert.equal(result('SELECT * FROM clientes WHERE 0').columns.length,4);
  assert.throws(()=>result('SELECT 1; DELETE FROM clientes'));
  assert.throws(()=>result('WITH tmp AS (SELECT 1) DELETE FROM clientes'));
  assert.throws(()=>result('SELECT NVL(NULL, 1)'));
  assert.throws(()=>execute(task(0,'Oracle'),'SELECT * FROM clientes LIMIT 1'));
  assert.equal(execute(task(0,'Oracle'),'SELECT * FROM clientes FETCH FIRST 2 ROWS ONLY').rows.length,2);
  assert.equal(result('SELECT COUNT(*) FROM clientes').rows[0][0],8);
  assert(compare({...result('SELECT 1'), rows:[[null]]},result('SELECT 0')));
  assert(compare(result('SELECT 1 UNION ALL SELECT 1'),result('SELECT 1 UNION ALL SELECT 2')));
  assert(compare(result('SELECT 2 UNION ALL SELECT 1'),result('SELECT 1 UNION ALL SELECT 2'),true));
  assert(compare(execute(task(8),'SELECT * FROM clientes'),expected(8,'MariaDB')));
  assert(compare(execute(task(33),'UPDATE emp SET sal=10'),expected(33,'MariaDB')));
  assert.equal(execute(task(33),'SELECT MIN(sal) FROM emp').rows[0][0],800);
  console.log('OK · 120 referencias y comprobaciones de corrección, aislamiento y dialectos');
});
