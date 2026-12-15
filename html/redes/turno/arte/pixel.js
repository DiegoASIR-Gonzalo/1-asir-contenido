'use strict';

// ESCENARIO · coordenadas en píxeles lógicos. La cámara escala al final.
const room = $('room'),
  view = room.getContext('2d', { alpha: false });
const surface = document.createElement('canvas'),
  ink = '#1c1936';
let g = surface.getContext('2d'),
  t = 0;
let quiet = juego.quiet ?? matchMedia('(prefers-reduced-motion: reduce)').matches,
  sound = false;
const round = Math.round,
  sin = Math.sin,
  clamp = (x, a, b) => Math.max(a, Math.min(x, b));
function r(x, y, w, h, c) {
  g.fillStyle = c;
  g.fillRect(round(x), round(y), round(w), round(h));
}
function line(x, y, X, Y, c, n = 1) {
  const len = Math.max(1, Math.abs(X - x), Math.abs(Y - y));
  for (let k = 0; k <= len; k++) r(x + ((X - x) * k) / len, y + ((Y - y) * k) / len, n, n, c);
}
function poly(c, ...p) {
  const ys = p.filter((_, i) => i % 2);
  for (let y = Math.min(...ys); y < Math.max(...ys); y++) {
    const xs = [];
    for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) {
      if (p[i + 1] > y !== p[j + 1] > y)
        xs.push(round(p[i] + ((y - p[i + 1]) * (p[j] - p[i])) / (p[j + 1] - p[i + 1])));
    }
    xs.sort((a, b) => a - b);
    for (let i = 0; i < xs.length; i += 2) r(xs[i], y, xs[i + 1] - xs[i], 1, c);
  }
}
function oval(x, y, a, b, c) {
  for (let i = -b; i <= b; i++) {
    const w = round(a * Math.sqrt(1 - (i * i) / (b * b + 0.01)));
    r(x - w, y + i, 2 * w + 1, 1, c);
  }
}
function at(x, y, draw, flip = false) {
  g.save();
  g.translate(round(x), round(y));
  if (flip) g.scale(-1, 1);
  draw();
  g.restore();
}
// Prisma con la arista posterior en (x,y). Ejes de suelo a 2:1.
function block(x, y, w, d, h, top, left, right) {
  const a = x + w,
    b = x - d,
    f = y + (w + d) / 2,
    Y = y - h;
  poly(left, b, Y + d / 2, a - d, f - h, a - d, f, b, y + d / 2);
  poly(right, a - d, f - h, a, Y + w / 2, a, y + w / 2, a - d, f);
  poly(top, x, Y, a, Y + w / 2, a - d, f - h, b, Y + d / 2);
}
function tile(x, y, a, b, h, ...colors) {
  block(x + (b - a) / 2, y - (a + b) / 4, a, b, h, ...colors);
}
function panel(x, y, w, h, draw, dir = 1) {
  const plane = document.createElement('canvas');
  plane.width = w;
  plane.height = h;
  const prev = g;
  g = plane.getContext('2d');
  draw();
  g = prev;
  for (let i = 0; i < w; i++) g.drawImage(plane, i, 0, 1, h, x + i, y + Math.floor(i * 0.5) * dir, 1, h);
}
function rand(i) {
  return Math.abs(Math.sin(i * 139.41 + 4) * 3256) % 1;
}
