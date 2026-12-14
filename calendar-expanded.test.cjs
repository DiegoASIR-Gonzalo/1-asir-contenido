const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const html = fs.readFileSync(__dirname + '/index.html', 'utf8');
function setup(month, selected = null) {
  const nodes = {};
  const element = (tag, props = {}) => Object.assign({ children: [], dataset: {}, attributes: {}, handlers: {},
    style: { setProperty() {} }, setAttribute(k, v) { this.attributes[k] = v; },
    append(...children) { this.children.push(...children); },
    replaceChildren(fragment) { this.children = fragment.children; }, contains() { return false; },
    addEventListener(k, fn) { this.handlers[k] = fn; } }, props);
  const context = { Date, Set, SUBJECTS: { bd: { color: 'blue' }, redes: { color: 'red' } },
    calendarMonth: month, selectedDay: selected, body: {}, render() {},
    $: id => nodes[id] ||= element('div'), el: element,
    document: { activeElement: null, createDocumentFragment: () => element('fragment') },
    toISO: d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`,
    parseDate: iso => new Date(iso + 'T00:00:00') };
  vm.createContext(context);
  const start = html.indexOf('      function renderCalendar(');
  const end = html.indexOf("      $('ex-cal-prev').addEventListener", start);
  vm.runInContext(html.slice(start, end), context);
  return { context, nodes };
}
test('Mes bisiesto: seis semanas desde lunes e indicadores únicos por asignatura', () => {
  const { context: c, nodes } = setup(new Date(2024, 1, 1), '2024-02-29');
  c.renderCalendar([{ fecha: '2024-02-29', asignatura: 'bd' }, { fecha: '2024-02-29', asignatura: 'bd' }, { fecha: '2024-02-29', asignatura: 'redes' }], new Date(2024, 1, 29));
  const days = nodes['ex-cal-grid'].children.slice(7);
  assert.equal(days.length, 42);
  assert.equal(days[0].dataset.date, '2024-01-29');
  const leap = days.find(d => d.dataset.date === '2024-02-29');
  assert.equal(leap.attributes['aria-pressed'], 'true');
  assert.equal(leap.attributes['aria-current'], 'date');
  assert.equal(leap.children[0].children.length, 2);
  assert.match(leap.attributes['aria-label'], /3 exámenes/);
});
test('Seleccionar un día del mes adyacente cambia la agenda; navegar cruza el año y limpia selección', () => {
  const { context: c, nodes } = setup(new Date(2026, 11, 1));
  c.renderCalendar([], new Date(2026, 11, 4));
  nodes['ex-cal-grid'].children.find(d => d.dataset.date === '2027-01-01').handlers.click();
  assert.equal(c.selectedDay, '2027-01-01');
  assert.equal(c.calendarMonth.getFullYear(), 2027);
  c.moveMonth(-1);
  assert.equal(c.calendarMonth.getFullYear(), 2026);
  assert.equal(c.calendarMonth.getMonth(), 11);
  assert.equal(c.selectedDay, null);
  assert.equal(c.body.scrollTop, 0);
});
