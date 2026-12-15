// Desde la raíz del repo: node --test html/redes/turno/turno.test.cjs
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const leer = (nombre) => fs.readFileSync(path.join(__dirname, nombre), 'utf8');
const html = leer('../turno.html');
const scripts = [...html.matchAll(/<script[^>]+src="\.\/turno\/([^"]+)"/g)].map((m) => m[1]);

// Misma lista y orden que turno.html. Los niveles y la persistencia no necesitan DOM.
function motor(almacen = {}) {
  const ctx = vm.createContext({
    URLSearchParams,
    location: { search: '' },
    localStorage: { getItem: (k) => almacen[k] ?? null },
  });
  for (const file of scripts) {
    vm.runInContext(leer(file), ctx, { filename: file });
    if (file === 'partida.js') break;
  }
  return vm.runInContext(
    '({niveles,ejecutarOrden,restaurar,serializar,registrarNivel,siguienteCaso,clavePartida,juego})',
    ctx,
  );
}
const api = motor();
const aula = api.niveles.get('aula');

test('Scripts y fuentes se pueden cargar sin servidor', () => {
  assert.ok(aula);
  for (const file of scripts) new vm.Script(leer(file), { filename: file });
  for (const m of leer('turno.css').matchAll(/url\(['"]?([^'")]+\.ttf)/g))
    assert.ok(fs.existsSync(path.join(__dirname, m[1])));
});

for (const nivel of api.niveles.values()) {
  test(nivel.nombre + ' · cada comando de ayuda produce la prueba indicada', () => {
    for (const caso of nivel.casos)
      caso.pasos.forEach((paso, i) => {
        for (const [clave, , , cmd] of paso.pruebas ?? []) {
          const [salida, evidencia] = api.ejecutarOrden(nivel, caso, { paso: i, fase: 'pc' }, cmd);
          assert.ok(salida);
          assert.equal(evidencia, clave, caso.nombre + ' · ' + cmd);
        }
      });
  });
}

test('El simulador depende de la reparación, incluso tras insertar un paso', () => {
  const original = aula.casos.find((c) => c.id === 'entrega');
  const caso = { ...original, pasos: [{ id: 'nuevo' }, ...original.pasos] };
  const i = caso.pasos.findIndex((p) => p.repara);
  const consulta = (paso) => api.ejecutarOrden(aula, caso, { paso }, 'nslookup aula.test')[1];
  assert.equal(consulta(i), 'dns');
  assert.equal(consulta(i + 1), 'resuelve');
});

test('El mismo ID de caso y paso recupera el progreso después de reordenar el contenido', () => {
  const juego = api.restaurar(aula, null);
  juego.puestos[0].paso = 2;
  juego.puestos[0].draft = 'ping';
  const nivel = {
    ...aula,
    casos: [...aula.casos].reverse().map((c) => ({ ...c, pasos: [{ id: 'otro' }, ...c.pasos] })),
  };
  const retomado = api.restaurar(nivel, JSON.parse(api.serializar(aula, juego)));
  assert.equal(retomado.puestos[1].draft, 'ping');
  assert.equal(retomado.puestos[1].paso, 3);
  assert.equal(retomado.puestos[0].draft, '');
});

test('Migración del guardado anterior y separación por nivel', () => {
  const partida = api.restaurar(aula, null);
  partida.puestos[1].draft = 'nmcli d';
  partida.apuntes = 'clase';
  const datos = motor({ 'turno-redes:aula-v2': JSON.stringify(partida) }).juego;
  assert.equal(datos.puestos[1].draft, 'nmcli d');
  assert.equal(datos.apuntes, 'clase');
  assert.notEqual(api.clavePartida(aula), api.clavePartida({ id: 'otro' }));
});

test('Admite un caso y salta los ya resueltos con tres', () => {
  const { registrarNivel, siguienteCaso } = motor();
  registrarNivel({
    ...aula,
    id: 'solo',
    casos: [aula.casos[1]],
    recursos: {},
    repaso: aula.repaso.slice(0, 1),
  });
  assert.equal(
    siguienteCaso(['a'], 0, () => true),
    -1,
  );
  assert.equal(
    siguienteCaso(['a', 'b', 'c'], 0, (x) => x !== 'c'),
    2,
  );
});

test('Avisa de identificadores repetidos y pistas ausentes', () => {
  assert.throws(() => api.registrarNivel(aula), /repetido/);
  const caso = {
    ...aula.casos[0],
    pasos: [{ id: 'mal', titulo: 'Error', pregunta: '¿?', opciones: ['sí'], ok: 0 }],
  };
  assert.throws(() => api.registrarNivel({ ...aula, id: 'roto', casos: [caso] }), /pista/);
});
