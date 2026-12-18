'use strict';

// El orden sirve para presentar los casos. Las partidas se recuperan por ID.
const nivelDeURL = () => niveles.get(new URLSearchParams(location.search).get('nivel')) ?? niveles.values().next().value;
let escenario, casos, repaso, recursos, slot, juego, caso, casoEnPuesto, recursoEnPuesto;
function cargarNivel(nivel) {
  escenario = nivel;
  ({ casos, repaso, recursos = {} } = nivel);
  slot = clavePartida(nivel);
  caso = casos[0];
  casoEnPuesto = new Map(casos.map((c, i) => [c.puesto, i]));
  recursoEnPuesto = new Map(Object.keys(recursos)
    .filter(k => recursos[k].puesto != null)
    .map(k => [recursos[k].puesto, k]));
  juego = cargar();
}
const nuevo = () => ({
  fase: 'intro',
  iniciado: false,
  charla: [],
  paso: 0,
  hechos: [],
  log: [],
  hist: [],
  draft: '',
  pista: 0,
  notas: [],
  ayudas: 0,
});

function restaurar(nivel, data) {
  const base = { apuntes: '', quiz: 0, fin: false, visitas: [], indicios: [], fallos: [] };
  const anterior = data?.porId || {};
  const puestos = nivel.casos.map((c) => {
    const p = anterior[c.id];
    const paso = p?.pasoId ? c.pasos.findIndex((x) => x.id === p.pasoId) : p?.paso;
    if (
      !p ||
      !Number.isInteger(paso) ||
      !c.pasos[paso] ||
      !['intro', 'detail', 'pc', 'end', 'finish'].includes(p.fase) ||
      !['charla', 'log', 'hist', 'hechos', 'notas'].every((k) => Array.isArray(p[k]))
    )
      return nuevo();
    return { ...nuevo(), ...p, paso, charla: p.charla.filter((i) => c.charla[i]) };
  });
  const juego = { ...base, ...data, puestos };
  delete juego.porId;
  if (Number.isInteger(juego.ultimo)) {
    juego.ultimo = nivel.casos[juego.ultimo]?.id;
  }
  if (
    !puestos.every((p) => p.fase === 'finish') ||
    !Number.isInteger(juego.quiz) ||
    juego.quiz < 0 ||
    juego.quiz > nivel.repaso.length
  ) {
    juego.quiz = 0;
    juego.fin = false;
  }
  return juego;
}

function serializar(nivel, juego) {
  const { puestos, ...datos } = juego;
  datos.porId = Object.fromEntries(
    nivel.casos.map((c, i) => [c.id, { ...puestos[i], pasoId: c.pasos[puestos[i].paso].id }]),
  );
  return JSON.stringify(datos);
}

function cargar() {
  try {
    const data = JSON.parse(localStorage.getItem(slot));
    if (data) return restaurar(escenario, data);
    // Migración de la edición anterior, que usaba posiciones fijas.
    if (escenario.id === 'aula') {
      const previa = JSON.parse(localStorage.getItem('turno-redes:aula-v2'));
      if (previa?.puestos?.length === 2) {
        previa.porId = { entrega: previa.puestos[0], debian: previa.puestos[1] };
        previa.indicios = Object.values(recursos)
          .filter((r) => r.indicio && previa.visitas.includes(r.texto))
          .map((r) => r.indicio);
        return restaurar(escenario, previa);
      }
    }
  } catch {}
  return restaurar(escenario, null);
}
function puestoPendiente(nivel, partida) {
  const pendiente = (p) => p?.iniciado && p.fase !== 'finish';
  const ultimo = nivel.casos.findIndex((c) => c.id === partida.ultimo);
  return pendiente(partida.puestos[ultimo]) ? ultimo : partida.puestos.findIndex(pendiente);
}

function reiniciarNivel(nivel, partida) {
  const limpia = restaurar(nivel, null);
  for (const ajuste of ['quiet', 'music', 'effects']) limpia[ajuste] = partida[ajuste];
  return limpia;
}

cargarNivel(nivelDeURL());
let phase = 'intro', index = 0;
const part = (i = index) => juego.puestos[i];
const saved = (n) => part(casos.indexOf(n)).fase === 'finish';
const completos = () => casos.every(saved);
const etapaActual = () => completos() ? casos.length - 1 : casos.findIndex(n => !saved(n));
const bloqueado = n => escenario.tablero ? casos.indexOf(n) > etapaActual() : n.final && casos.some(c => !c.final && !saved(c));
const siguiente = () => siguienteCaso(casos, index, n => saved(n) || bloqueado(n));
let sinGuardar = false;
function guardar() {
  juego.quiet = quiet;
  juego.music = music;
  juego.effects = effects;
  try {
    localStorage.setItem(slot, serializar(escenario, juego));
  } catch {
    if (!sinGuardar) {
      sinGuardar = true;
      note('Sin almacenamiento. Mantén esta pestaña abierta.');
    }
  }
}
function hora() {
  const progreso =
    juego.puestos.reduce((s, p, i) => s + (p.fase === 'finish' ? 1 : p.paso / casos[i].pasos.length), 0) /
    casos.length;
  const m = juego.fin
    ? escenario.fin
    : escenario.inicio + Math.floor((progreso * (escenario.repasoDesde - escenario.inicio)) / 5) * 5;
  return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
}
function yaConsultado(paso) {
  return paso.comparar && juego.indicios.includes(recursos[paso.comparar].indicio);
}

function anotarFallo(destino, contexto, intento, pista, tipo = 'respuesta') {
  destino.fallos ??= [];
  const anterior = destino.fallos.find((f) => f.contexto === contexto && f.intento === intento && f.pista === pista && f.tipo === tipo);
  if (anterior) anterior.veces++;
  else if (destino.fallos.length < 80) destino.fallos.push({ contexto, intento, pista, tipo, veces: 1 });
  guardar();
}
