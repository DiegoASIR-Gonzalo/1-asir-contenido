const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const html = fs.readFileSync(__dirname + '/index.html', 'utf8');
const context = { window: {} };
vm.runInNewContext(html.match(/<script id="hub-preferences">([\s\S]*?)<\/script>/)[1], context);
const P = context.window.HubPreferences;
const plain = value => JSON.parse(JSON.stringify(value));
const catalog = [
  { id: 'bd', name: 'Base de Datos', topics: [{ id: 'bd-1', resources: [{ id: 'bd-pdf' }] }] },
  { id: 'redes', name: 'Redes', topics: [{ id: 'redes-1', resources: [] }] },
  { id: 'hw', name: 'Hardware', topics: [] }
];
const defaults = () => P.defaults(catalog.map(s => s.id));

test('Nuevos usuarios, JSON inválido y versiones incompatibles recuperan el original', () => {
  for (const raw of [null, '{broken', '{}', '{"version":2,"view":"explorer"}', '[]']) {
    assert.deepEqual(plain(P.read({ getItem: () => raw }, catalog)), plain(defaults()));
  }
});
test('Almacenamiento bloqueado o lleno no interrumpe el HUB', () => {
  assert.deepEqual(plain(P.read(undefined, catalog)), plain(defaults()));
  assert.equal(P.write({ setItem() { throw new Error('QuotaExceededError'); } }, defaults()), false);
  assert.equal(P.write(undefined, defaults()), false);
});
test('Reconciliación: conservar orden, eliminar duplicados/desconocidos e incluir asignaturas nuevas', () => {
  const result = P.validate({ ...defaults(), order: ['redes', 'redes', 'eliminada', 'bd'], hidden: ['bd', 'bd', 'eliminada'] }, catalog);
  assert.deepEqual(plain(result.order), ['redes', 'bd', 'hw']);
  assert.deepEqual(plain(result.hidden), ['bd']);
  assert.equal(catalog.length, 3);
});
test('Validación estricta y eliminación de secciones o visitas obsoletas', () => {
  const result = P.validate({ ...defaults(), view: 'evil', density: null, sort: 'bad', sidebarWidth: 9999,
    rememberLast: 'true', expanded: { 'subject:bd': false, 'topic:bd-1': true, 'topic:missing': true, 'subject:hw': 'false' },
    lastVisited: { subject: 'bd', topic: 'bd-1', resource: 'missing' } }, catalog);
  assert.equal(result.view, 'original'); assert.equal(result.density, 'comfortable'); assert.equal(result.sort, 'manual');
  assert.equal(result.sidebarWidth, 480); assert.equal(result.rememberLast, false);
  assert.deepEqual(plain(result.expanded), { 'subject:bd': false, 'topic:bd-1': true });
  assert.deepEqual(plain(result.lastVisited), { subject: 'bd', topic: 'bd-1', resource: null });
  assert.equal(P.validate({ ...defaults(), lastVisited: { subject: 'missing' } }, catalog).lastVisited, null);
  assert.equal(P.validate({ ...defaults(), sidebarWidth: '300' }, catalog).sidebarWidth, 280);
});
test('Persistencia completa de las cuatro vistas y todas las preferencias', () => {
  let stored;
  const storage = { getItem: () => stored, setItem: (key, value) => { assert.equal(key, P.KEY); stored = value; } };
  for (const view of P.modes) {
    const value = { ...defaults(), view, density: 'compact', hidden: ['hw'], order: ['hw', 'bd', 'redes'],
      expanded: { 'subject:bd': false, 'topic:bd-1': true }, sort: 'exam', rememberLast: true,
      defaultTopics: 'collapsed', lastVisited: { subject: 'bd', topic: 'bd-1', resource: 'bd-pdf' }, sidebarWidth: 320, sidebarCollapsed: true };
    assert.equal(P.write(storage, value), true);
    assert.deepEqual(plain(P.read(storage, catalog)), plain(value));
  }
});
test('Orden alfabético español y orden manual sin mutar el catálogo', () => {
  const original = JSON.stringify(catalog), prefs = defaults();
  assert.deepEqual(plain(P.sorted(catalog, { ...prefs, sort: 'alphabetical' }).map(s => s.id)), ['bd', 'hw', 'redes']);
  assert.deepEqual(plain(P.sorted(catalog, { ...prefs, order: ['redes', 'hw', 'bd'] }).map(s => s.id)), ['redes', 'hw', 'bd']);
  assert.equal(JSON.stringify(catalog), original);
});
test('Orden por próximo examen: descarta pasados, respeta hora y desempata por orden manual', () => {
  const now = new Date(2026, 10, 30, 10);
  const prefs = { ...defaults(), sort: 'exam', order: ['hw', 'bd', 'redes'] };
  const exams = [
    { asignatura: 'bd', fecha: '2026-11-30', hora: '08:00' },
    { asignatura: 'redes', fecha: '2026-12-01' },
    { asignatura: 'bd', fecha: '2026-12-02' },
    { asignatura: 'hw', fecha: '2026-11-29' },
    { asignatura: 'hw', fecha: 'invalid' }
  ];
  assert.deepEqual(plain(P.sorted(catalog, prefs, exams, now).map(s => s.id)), ['redes', 'bd', 'hw']);
  assert.deepEqual(plain(P.sorted(catalog, prefs, [], now).map(s => s.id)), prefs.order);
  assert.deepEqual(plain(P.sorted(catalog, prefs, [{ asignatura: 'bd', fecha: '2026-11-30' }], now).map(s => s.id)), ['bd', 'hw', 'redes']);
});
test('Todos los scripts inline siguen siendo JavaScript válido', () => {
  for (const match of html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)) new vm.Script(match[1]);
});

test('Animaciones: cierre, inversión rápida y movimiento reducido dejan el estado correcto', () => {
  const media = { matches: false, addEventListener() {} };
  const motionContext = { window: {}, matchMedia: () => media };
  vm.runInNewContext(html.match(/<script id="hub-motion">([\s\S]*?)<\/script>/)[1], motionContext);
  const motion = motionContext.window.HubMotion;
  const animations = [];
  const node = { dataset: {}, hidden: false, scrollHeight: 120, style: { removeProperty() {} },
    setAttribute() {}, getBoundingClientRect: () => ({ height: 60 }),
    animate() { const animation = { cancel() { this.cancelled = true; } }; animations.push(animation); return animation; } };
  motion.expand(node, true);
  motion.expand(node, false);
  assert.equal(node.hidden, false, 'El cierre debe seguir visible durante la transición');
  assert.equal(node.inert, true, 'El contenido cerrado no debe recibir foco');
  motion.expand(node, true);
  assert.equal(animations[0].cancelled, true);
  animations.at(-1).onfinish();
  assert.equal(node.hidden, false);
  assert.equal(node.inert, false);
  motion.expand(node, false);
  animations.at(-1).onfinish();
  assert.equal(node.hidden, true);
  media.matches = true;
  const count = animations.length;
  motion.expand(node, true);
  motion.enter(node);
  assert.equal(animations.length, count, 'No se anima con movimiento reducido');
  assert.equal(node.hidden, false);
});
