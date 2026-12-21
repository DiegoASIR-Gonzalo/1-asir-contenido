'use strict';

// CÁMARA E INTERACCIONES
let solvedAt = -10;
let cam = { x: 320, y: 172, z: 1 },
  target = { ...cam },
  scale = 1,
  drag = null,
  items = [],
  lastFrame = 0;
const plants = [
  [32, 156, 12],
  [315, 85, 12],
  [548, 246, 11],
  [18, 332, 16],
  [611, 355, 17],
];
let plantTime = -10,
  plantId = 0;
function resize() {
  sizeMap();
  const w = innerWidth,
    h = innerHeight;
  scale = Math.max(w / 704, h / 410, Math.min(w / 636, h / 344));
  room.width = round(w / scale);
  room.height = round(h / scale);
  surface.width = room.width + Math.max(110, Math.ceil(room.width * 0.22));
  surface.height = room.height + 230;
  view.imageSmoothingEnabled = false;
  g.imageSmoothingEnabled = false;
  if (escenario.diagnostico) construirSala();
  if (escenario.id === 'taller') construirTaller();
  if (!drag) aim();
  if (quiet) cam = { ...target };
  if (phase === 'pc')
    requestAnimationFrame(() => {
      $('log').scrollTop = $('log').scrollHeight;
    });
}
function aim() {
  if (phase === 'lobby') {
    if (escenario.diagnostico) {
      target = innerWidth < innerHeight
        ? { x: 320, y: 210, z: Math.min(.86, room.width / 310) }
        : { x: 320, y: 174, z: Math.min(1, room.width / 600, room.height / 334) };
      return;
    }
    if (escenario.id === 'taller' && innerWidth < innerHeight) {
      target = { x: 310, y: 222, z: Math.min(.83, room.width / 238) };
      return;
    }
    const xs = casos.map((c) => students[c.puesto].x + 40);
    const min = Math.min(...xs),
      max = Math.max(...xs);
    const z = clamp(room.width / (max - min + 122), 0.66, 1);
    target = { x: room.width < 480 ? (min + max) / 2 : 340, y: 176, z };
    return;
  }
  const s = active(),
    mobile = innerWidth / innerHeight < 1.1;
  let z = phase === 'pc' ? 2.35 : phase === 'detail' ? 1.42 : phase === 'end' ? 1.22 : 1;
  if (phase === 'explore') z = 0.96;
  const close = z > 1 || mobile || caso.puesto !== 0;
  const x = phase === 'pc' ? s.x - 12 : close ? s.x + 16 : 320;
  const y = phase === 'pc' ? s.y - 70 : mobile ? s.y + 25 : close ? s.y - 19 : 193;
  target = { x: mobile || z > 1 ? x : clamp(x, room.width / 2 - 46, 686 - room.width / 2), y, z };
}
function hot(x, y, w, h, kind, id = 0) {
  items.push({ x, y, w, h, kind, id });
}
function draw(now) {
  if (now - lastFrame < 32) {
    requestAnimationFrame(draw);
    return;
  }
  const dt = Math.min(0.09, (now - lastFrame) / 1000);
  lastFrame = now;
  if (!quiet && !menu.open && !sheet.open) {
    t += dt;
    if (t - teacherStop > 2.6) teacherTime += dt;
  }
  if (!$('centro').hidden) {
    centroExamen.animar();
    requestAnimationFrame(draw);
    return;
  }
  if (phase === 'tablero') {
    animarTablero();
    requestAnimationFrame(draw);
    return;
  }
  if (phase === 'map') {
    mapFrame();
    requestAnimationFrame(draw);
    return;
  }
  const follow = quiet ? 1 : 1 - Math.exp(-dt * 5.4);
  for (const k of ['x', 'y', 'z']) cam[k] += (target[k] - cam[k]) * follow;
  const w = surface.width,
    h = surface.height;
  const worldX = round(w / 2 - cam.x),
    worldY = round(h / 2 - cam.y);
  const left = round((room.width - w * cam.z) / 2),
    top = round((room.height - h * cam.z) / 2);
  const dx = left + worldX * cam.z,
    dy = top + worldY * cam.z;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.fillStyle = '#56768b';
  g.fillRect(0, 0, w, h);
  g.setTransform(1, 0, 0, 1, worldX, worldY);
  g.drawImage(wall, -180, -200);
  const walk = escenario.diagnostico ? dibujarSala(follow) : escenario.id === 'taller' ? dibujarTaller(follow) : dibujarAula(follow);
  resaltar();
  if (!quiet && phase === 'end') {
    if (caso.so === 'debian') linkUp(active(), t - solvedAt);
    else connected(active(), t - solvedAt);
  }
  view.drawImage(surface, left, top, round(w * cam.z), round(h * cam.z));
  const s = active(),
    bubble = $('bubble');
  bubble.style.left = (dx + (s.x + 40 + s.roll) * cam.z) / scaleFactor('x') + 'px';
  bubble.style.top = (dy + (s.y - 69 + s.roll * 0.5) * cam.z) / scaleFactor('y') + 'px';
  bubble
    .querySelectorAll('rect')
    .forEach((el, i) => el.setAttribute('y', 10 - round(Math.max(0, sin(t * 5 - i * 1.3)) * 3)));
  if (speakerAt && !$('note').hidden) {
    const n = $('note'),
      teacherTalking = speakerAt === 'prof';
    const X = teacherTalking ? walk.x : speakerAt.x + 40 + speakerAt.roll;
    const Y = teacherTalking ? walk.y - 86 : speakerAt.y - 72 + speakerAt.roll * 0.5;
    const px = (dx + X * cam.z) / scaleFactor('x'),
      py = (dy + Y * cam.z) / scaleFactor('y');
    const half = n.offsetWidth / 2 + 12;
    n.style.left = clamp(px, half, innerWidth - half) + 'px';
    const under = py - n.offsetHeight < 90;
    n.classList.toggle('under', under);
    n.style.top =
      Math.max(
        phase === 'lobby' && innerWidth < 600 ? 125 : 86,
        under ? py + 48 / scaleFactor('y') : py - n.offsetHeight - 12,
      ) + 'px';
  }
  if (phase === 'lobby') updatePins(dx, dy);
  if (!$('talk').hidden) portrait();
  if (phase === 'pc' && !$('companion').hidden) portrait($('face'));
  requestAnimationFrame(draw);
}
// La respuesta vuelve desde el switch y se enciende la pantalla del puesto.
function connected(s, age) {
  if (age > 2.6) return;
  const path = [
    [560, 145],
    [506, 118],
    [420, 161],
    [384, 143],
    [s.x - 12, s.y - 73],
  ];
  const progress = age * 3.1;
  for (let j = 0; j < 20; j++) {
    const p = progress - j * 0.055,
      i = Math.floor(p);
    if (i < 0 || i >= path.length - 1) continue;
    const [x, y] = path[i],
      [X, Y] = path[i + 1];
    r(
      x + (X - x) * (p - i),
      y + (Y - y) * (p - i),
      j < 4 ? 4 : 2,
      j < 4 ? 4 : 2,
      j < 4 ? '#ffffd3' : '#46f3c2',
    );
  }
  if (progress > 4) {
    const u = (progress - 4) * 0.26;
    for (let i = 0; i < 9; i++) {
      const x = s.x - 14 + sin(i * 3.5) * u * 44,
        y = s.y - 74 + Math.cos(i * 3.5) * u * 43 - u * 15;
      const a = round((1 - u) * 3);
      r(x - a, y, a * 2 + 1, 1, '#fffa8a');
      r(x, y - a, 1, a * 2 + 1, '#fffad1');
    }
  }
}
function linkUp(s, age) {
  if (age > 2.8) return;
  at(s.x - 12, s.y - 100 - round(age * 5), () => {
    oval(0, 0, 10, 10, ink);
    oval(0, 0, 8, 8, '#54e7a9');
    const step = Math.min(1, age * 3);
    line(-5, -1, -5 + round(step * 4), -1 + round(step * 4), ink, 2);
    if (step === 1) {
      const n = Math.min(6, round((age - 0.33) * 18));
      line(-1, 3, n - 1, 3 - n, ink, 2);
    }
  });
}
function scaleFactor(axis) {
  return axis === 'x' ? room.width / innerWidth : room.height / innerHeight;
}
function hit(e) {
  const x = (e.clientX * scaleFactor('x') - room.width / 2) / cam.z + cam.x;
  const y = (e.clientY * scaleFactor('y') - room.height / 2) / cam.z + cam.y;
  return items.findLast((a) => x >= a.x && x < a.x + a.w && y >= a.y && y < a.y + a.h);
}
room.onpointerdown = (e) => {
  if (phase === 'finish') return;
  const item = hit(e);
  room.setPointerCapture(e.pointerId);
  drag = { item, x: e.clientX, y: e.clientY, start: { ...target }, roll: students[item?.id]?.roll || 0 };
};
room.onpointermove = (e) => {
  const item = hit(e);
  hover = item;
  room.style.cursor = drag ? 'grabbing' : item?.kind === 'chair' ? 'grab' : item ? 'pointer' : 'grab';
  if (!drag) return;
  const x = (e.clientX - drag.x) / scale / cam.z,
    y = (e.clientY - drag.y) / scale / cam.z;
  if (Math.abs(x) + Math.abs(y) < 3) return;
  drag.moved = true;
  if (drag.item?.kind === 'chair') students[drag.item.id].goal = clamp(drag.roll + x + y * 0.5, -4, 40);
  else {
    target.x = clamp(
      drag.start.x - x,
      Math.min(320, room.width / 2 - 50),
      Math.max(320, 690 - room.width / 2),
    );
    target.y = clamp(drag.start.y - y, 120, 258);
  }
};
room.onpointercancel = () => (drag = null);
let hover = null,
  reveal = false,
  holding = false;
function zoom(f) {
  target.z = clamp(target.z * f, Math.max(0.66, room.width / (room.width + 110)), 1.9);
}
$('plus').onclick = () => zoom(1.16);
$('minus').onclick = () => zoom(0.86);
$('center').onclick = aim;
$('reveal').onclick = () => {
  reveal = !reveal;
  $('reveal').setAttribute('aria-pressed', String(reveal));
  if (reveal) note('Explora los destellos del aula.');
};
room.onwheel = (e) => {
  if (phase === 'lobby' && !e.ctrlKey) {
    e.preventDefault();
    zoom(e.deltaY < 0 ? 1.1 : 0.91);
  }
};
room.onpointerleave = () => (hover = null);
function resaltar() {
  if (phase !== 'lobby' || drag) return;
  const all = reveal || holding;
  for (const a of items) {
    if (['board', 'rack'].includes(a.kind) && !recursos[a.kind]) continue;
    if (!all && (a.kind !== hover?.kind || a.id !== hover.id)) continue;
    if (a.kind === 'window' && (all ? (a.x - 80) % 112 !== 0 : a.x !== hover.x)) continue;
    const x = round(a.x),
      y = round(a.y),
      w = a.w,
      h = a.h;
    if (all && (a.kind !== hover?.kind || a.id !== hover.id)) {
      if (a.kind === 'student' && casoEnPuesto.has(a.id)) continue;
      const X = round(x + w * 0.6),
        Y = round(y + h * 0.35 + sin(t * 3 + x) * 1.5);
      const color = ['teacher', 'monitor', 'board', 'bag', 'rack'].includes(a.kind) ? '#fff27f' : '#a2ffe4';
      at(X, Y, () => {
        for (let k = -6; k <= 6; k++) {
          const d = Math.abs(k),
            v = d < 2 ? 6 : d < 3 ? 3 : 1;
          r(-v, k, v * 2 + 1, 1, ink);
        }
        r(-1, -3, 3, 7, color);
        r(-3, -1, 7, 3, color);
        r(-5, 0, 11, 1, color);
        r(0, -5, 1, 11, color);
        r(-1, -1, 3, 3, 'white');
      });
      continue;
    }
    for (const u of [0, 1])
      for (const v of [0, 1]) {
        const X = x + w * u,
          Y = y + h * v;
        r(X - (u ? 5 : 0) - 1, Y - 1, 8, 4, ink);
        r(X - 1, Y - (v ? 5 : 0) - 1, 4, 8, ink);
        r(X - (u ? 5 : 0), Y, 6, 2, '#fff688');
        r(X, Y - (v ? 5 : 0), 2, 6, '#fff688');
      }
  }
}
room.onpointerup = () => {
  const { item, moved } = drag || {};
  drag = null;
  if (moved || !item) return;
  const s = students[item.id];
  if (['student', 'monitor'].includes(item.kind)) {
    const i = casoEnPuesto.get(item.id);
    if (i >= 0) {
      if (i === index && phase !== 'finish') next();
      else navigate(i);
      return;
    }
    s.wave = t;
    fx('talk');
    if (recursoEnPuesto.has(item.id)) return visitar(recursoEnPuesto.get(item.id));
    if (item.kind === 'monitor') {
      s.off = !s.off;
      aside(
        s.off
          ? '«¡Eh! ¿Quién me ha apagado la pantalla?»'
          : '«Ah, vale. Pensaba que había perdido la práctica.»',
        s,
      );
      return;
    }
    aside(
      completos()
        ? '«¿Bajamos al patio? Ya huele a tostadas.»'
        : '«Yo solo me quito los cascos si suena el timbre.»',
      s,
    );
    return;
  }
  switch (item.kind) {
    case 'impresora':
      impresion = t;
      fx('slide');
      note('Impresora · 10.20.0.60');
      break;
    case 'servidor':
      armario = item.id;
      fx('boot');
      note('Bastidor ' + (item.id + 1) + ' · Ventilación activa');
      break;
    case 'window':
      blindGoal = 1 - blindGoal;
      fx('blind');
      break;
    case 'plant':
      plantTime = t;
      plantId = item.id;
      fx('leaves');
      break;
    case 'chair':
      s.goal = s.goal ? 0 : 26;
      fx('slide');
      break;
    case 'rack':
    case 'board':
      fx('click');
      visitar(item.kind);
      break;
    case 'bag':
      libro();
      break;
    case 'teacher':
      profe();
      break;
    case 'cup':
      note(
        juego.puestos.every((p) => p.fase !== 'finish')
          ? 'Todavía está caliente.'
          : 'El café ya se ha quedado frío.',
      );
      fx('talk');
      break;
  }
};
let notice,
  speakerAt = null;
function aside(text, actor) {
  note(text);
  speakerAt = actor;
  $('note').classList.add('aside');
}
function note(msg) {
  if (!msg) return;
  speakerAt = null;
  $('note').classList.remove('aside');
  $('note').removeAttribute('style');
  clearTimeout(notice);
  $('note').textContent = msg;
  $('note').hidden = false;
  notice = setTimeout(() => ($('note').hidden = true), 2600);
}
window.addEventListener('resize', resize);

function dibujarAula(follow) {
  blinds += (blindGoal - blinds) * follow;
  sunshine();
  items = [];
  for (let x = -80; x < 292; x += 8) hot(x, round((320 - x) / 2) - 86, 8, 98, 'window');
  hot(404, 20, 126, 69, 'board');
  for (const s of students) {
    s.roll += (s.goal - s.roll) * follow;
    tile(s.x + 10, s.y + 5, 73, 93, 0, '#1b2b5155');
  }
  rack(585, 203);
  hot(540, 54, 93, 148, 'rack');
  const objects = [];
  // El profesor recorre el pasillo detrás de los equipos.
  const walk = teacherPath();
  objects.push([walk.y, () => teacher(walk)]);
  plants.forEach(([x, y, size], i) =>
    objects.push([
      y,
      () => {
        const a = t - plantTime;
        plant(x, y, size, !quiet && plantId === i && a < 1 ? sin(a * 25) * (1 - a) * 6 : 0);
        hot(x - size * 1.5, y - size * 4, size * 3, size * 4, 'plant', i);
      },
    ]),
  );
  students.forEach((s, i) => {
    const { x, y } = s,
      X = round(x + 43 + s.roll),
      Y = round(y + 20 + s.roll / 2);
    objects.push([
      y,
      () => {
        desk(x, y, i);
        hot(x - 36, y - 105, 45, 57, 'monitor', i);
        if (i < 2) hot(x + 17, y - 85, 17, 26, 'cup', i);
      },
    ]);
    objects.push([
      Y,
      () => {
        person(s, i, X, Y);
        hot(X - 22, Y - 82, 39, 55, 'student', i);
        hot(X + 8, Y - 59, 24, 57, 'chair', i);
      },
    ]);
  });
  objects.push([260, () => bag(260, 260, '#d95144')], [270, () => bag(67, 270, '#495487')]);
  for (const [x, y] of [
    [145, 341],
    [375, 353],
    [596, 345],
    [-59, 350],
  ]) {
    objects.push([
      y,
      () => {
        desk(x, y, 1);
        chair(x + 46, y + 22);
        backrest(x + 46, y + 22);
      },
    ]);
  }
  objects.sort((a, b) => a[0] - b[0]);
  objects.forEach((o) => o[1]());
  if (blinds > 0.01) r(-180, -200, 1000, 720, 'rgba(24,29,77,' + blinds * 0.28 + ')');
  // El movimiento de la luz se mantiene lento para que se pueda leer.
  if (blinds < 0.99) {
    const sun = g.createRadialGradient(90, 60, 8, 90, 60, 235);
    sun.addColorStop(0, 'rgba(255,215,132,' + (0.2 + 0.04 * sin(t * 0.65)) * (1 - blinds) + ')');
    sun.addColorStop(1, '#ffdb8800');
    r(-175, -170, 560, 490, sun);
  }
  for (let i = 0; i < 60; i++) {
    const x = rand(i) * 530 + sin(t * 0.4 + i) * 12,
      y = (rand(i + 45) * 365 + t * (1 + (i % 3))) % 365;
    if (sin(t + i * 8) > 0.22) r(x, y, i % 3 ? 1 : 2, 1, '#fffaacba');
  }
  if (caso.so === 'debian') {
    r(-180, -200, 1000, 720, '#4239931a');
    const glow = g.createRadialGradient(530, 165, 5, 530, 165, 158);
    glow.addColorStop(0, '#52cef022');
    glow.addColorStop(1, '#52cef000');
    r(360, 0, 350, 330, glow);
  }
  hot(243, 225, 33, 38, 'bag');
  hot(51, 235, 32, 36, 'bag');
  return walk;
}
