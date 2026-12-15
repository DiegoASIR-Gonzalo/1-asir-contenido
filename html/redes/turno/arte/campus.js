'use strict';

// MAPA · maqueta isométrica del instituto. El terreno se dibuja una vez.
// Las personas, las copas, los equipos y el agua se animan por separado.
const terrain = document.createElement('canvas');
const campus = $('campus'),
  ctx = campus.getContext('2d');
// Cada tramo contiene x inicial, y inicial, x final, y final sobre el suelo.
const grove = [],
  walkers = [
    [124, 204, 194, 239],
    [470, 160, 543, 124],
    [360, 291, 426, 324],
    [235, 292, 150, 250],
  ];
let mapScale = 1,
  mapX = 320,
  mapY = 176,
  entering = 0,
  mapDrag;
function stripe(x, y, X, Y, w, c) {
  const d = Y > y ? 1 : -1;
  poly(c, x - w, y + (w * d) / 2, x + w, y - (w * d) / 2, X + w, Y - (w * d) / 2, X - w, Y + (w * d) / 2);
}
function hedge(x, y, w, d) {
  block(x, y, w, d, 8, '#86bd3e', '#447944', '#296449');
  for (let i = 0; i < w; i += 4) r(x + i - d, y + (i + d) / 2 - 8, 3, 2, i % 8 ? '#5e9d39' : '#b0d64c');
}
function bench(x, y) {
  for (const i of [0, 20]) {
    r(x + i, y + i / 2 - 9, 3, 11, ink);
    r(x + i - 6, y + i / 2 - 4, 2, 9, ink);
  }
  for (const i of [0, 4]) line(x, y - 12 + i, x + 21, y - 2 + i, '#91402e', 3);
  for (const i of [0, 3, 6]) line(x - i, y - 5 + i / 2, x + 21 - i, y + 5 + i / 2, '#ffb44d', 3);
}
function lamp(x, y) {
  oval(x + 3, y, 6, 2, '#25604b88');
  r(x - 2, y - 5, 5, 6, ink);
  r(x - 1, y - 29, 3, 25, '#253857');
  r(x, y - 27, 1, 18, '#7096a1');
  r(x - 4, y - 35, 9, 9, ink);
  r(x - 3, y - 34, 7, 6, '#ffd56d');
  r(x - 2, y - 34, 3, 5, '#fff6b8');
  r(x - 5, y - 36, 11, 2, ink);
  r(x - 2, y - 38, 5, 2, ink);
}
function tree(x, y, size, autumn = false) {
  const s = size;
  oval(x + 5, y, s, round(s * 0.38), '#25593e60');
  line(x, y, x, y - s - 5, '#482f3b', 5);
  line(x + 1, y, x + 1, y - s, '#a25a39', 2);
  line(x + 1, y - 7, x - 7, y - 17, '#654037', 3);
  const colors = autumn
    ? ['#713d41', '#ac4c34', '#e97331', '#ffa836', '#ffd762']
    : ['#174f45', '#24734b', '#409c45', '#7ec842', '#c3e45e'];
  at(x + sin(t * 1.6 + y) * 1.3, y - s - 9, () => {
    for (const [a, b, z] of [
      [0, 0, 1],
      [-0.6, 0.04, 0.62],
      [0.54, -0.05, 0.64],
      [0.1, -0.6, 0.74],
      [-0.45, -0.4, 0.62],
    ]) {
      const X = round(a * s),
        Y = round(b * s),
        R = round(z * s * 0.87);
      oval(X, Y, R, R, colors[0]);
      oval(X, Y - 2, R - 1, R - 1, colors[1]);
      oval(X - 2, Y - 4, R - 3, R - 3, colors[2]);
      oval(X - 3, Y - 6, Math.max(3, R - 5), Math.max(3, R - 6), colors[3]);
    }
    for (let i = 0; i < 42; i++) {
      const X = round((rand(y + i) - 0.5) * s * 1.7),
        Y = round((rand(x + i) - 0.75) * s * 1.5);
      r(X, Y, 3, 2, colors[Y + X / 3 < 0 ? 4 : 2]);
      r(X + 2, Y - 2, 2, 2, colors[Y + X / 3 < 0 ? 3 : 1]);
    }
  });
}
function school(x, y, lab) {
  at(x, y, () => {
    tile(3, 5, 110, 110, 4, '#405c5677', '#405c5677', '#405c5677');
    tile(0, 0, 99, 99, 83, '#b9b3b0', '#ffd094', '#cf7756');
    for (const sign of [-1, 1])
      at(
        0,
        0,
        () => {
          for (let j = 0; j < 2; j++) {
            line(0, 6 - j * 39, 98, -43 - j * 39, '#683e4b', 4);
            line(0, 5 - j * 39, 98, -44 - j * 39, '#fff1c1', 2);
            for (let i = 0; i < 4; i++) {
              const X = i * 23 + 6,
                Y = 1 - X / 2 - j * 39;
              for (let k = 0; k < 16; k++) {
                const top = Y - 28 - Math.floor(k / 2);
                r(X + k, top, 1, 25, '#553c53');
                r(X + k, top + 2, 1, 20, '#346388');
                if (k > 0 && k < 15 && k !== 7) {
                  r(X + k, top + 3, 1, 10, '#7fcede');
                  r(X + k, top + 14, 1, 6, '#538eb0');
                }
                r(X + k, top + 23, 1, 2, '#fff2c6');
              }
            }
          }
        },
        sign < 0,
      );
    tile(0, -82, 103, 103, 5, '#e4794e', '#883e3e', '#643544');
    if (lab) {
      tile(0, -87, 96, 96, 2, '#9b9bae', '#f1e0bb', '#846c79');
      for (let j = 0; j < 3; j++) {
        tile(20 - j * 18, -95 + j * 9, 66, 15, 4, '#304d79', '#1a2e55', '#394767');
        for (let i = 0; i < 6; i++)
          line(
            -8 + i * 10 - j * 18,
            -116 + i * 5 + j * 9,
            -19 + i * 10 - j * 18,
            -110 + i * 5 + j * 9,
            '#73adda',
          );
      }
      tile(15, -110, 24, 17, 14, '#fff0c1', '#bc907b', '#91737d');
      r(28, -176, 2, 59, '#354263');
      r(25, -180, 8, 7, '#994d4a');
    } else {
      poly('#bc4636', -104, -87, 0, -169, 104, -87, 0, -35);
      poly('#ed7443', -104, -87, 0, -169, 0, -35);
      for (let i = 0; i < 11; i++) {
        const X = 100 - i * 9;
        line(-X, -88 - i * 7, 0, -88 - i * 7 + X / 2, '#ff9550', 2);
        line(0, -88 - i * 7 + X / 2, X, -88 - i * 7, '#923347', 2);
      }
      tile(0, -103, 26, 26, 47, '#ffa34d', '#ffdc99', '#dc8753');
      poly('#a43d3c', -28, -148, 0, -184, 28, -148, 0, -134);
      poly('#ed6641', -28, -148, 0, -184, 0, -134);
      oval(-9, -125, 9, 10, ink);
      oval(-9, -125, 7, 8, '#fff7c0');
      line(-9, -125, -9, -131, ink);
      line(-9, -125, -4, -123, ink);
    }
  });
}
// Aula abierta, mesas con sus propias pantallas y dos alumnos.
function model(x, y) {
  at(x, y, () => {
    tile(5, 9, 139, 139, 8, '#28584988', '#477044', '#2f6344');
    tile(0, 0, 133, 133, 24, '#ffe8b5', '#bf664a', '#924559');
    tile(0, -5, 135, 135, 4, '#f3a761', '#773c43', '#52334a');
    tile(0, -22, 136, 136, 5, '#ffefbf', '#ffbb77', '#cd785a');
    tile(0, -27, 126, 126, 1, '#9bc7cf', '#7396a5', '#496082');
    for (let i = 0; i < 126; i += 14) {
      line(-126 + i, -28 - i / 2, i, 35 - i / 2, '#85b7bf');
      line(126 - i, -28 - i / 2, -i, 35 - i / 2, '#85b7bf');
    }
    for (let i = 1; i < 12; i++) {
      const X = i * 11;
      for (const z of [-1, 1]) r(X * z, 54 - X / 2 - (i % 2) * 4, 5, 2, z === 1 ? '#af5961' : '#ec9754');
    }
    for (const side of [-1, 1])
      at(
        0,
        0,
        () => {
          block(0, -91, 130, 6, 57, '#ffe6b4', '#ffe1a0', '#bc775c');
          for (let i = 0; i < 130; i++) {
            const Y = -91 + i / 2;
            r(i, Y - 15, 1, 19, '#38898c');
            r(i, Y - 15, 1, 2, '#25627b');
            r(i, Y + 1, 1, 3, '#2d4860');
          }
          block(0, -144, 135, 9, 6, '#ff9651', '#a5403c', '#783447');
        },
        side < 0,
      );
    for (let j = 0; j < 4; j++) {
      const a = -119 + j * 28;
      for (let i = 0; i < 23; i++) {
        const X = a + i,
          Y = -135 - Math.floor(X / 2);
        r(X, Y, 1, 33, '#674250');
        r(X, Y + 1, 1, 31, '#fff8cb');
        if (i > 2 && i < 21 && i !== 11) {
          r(X, Y + 3, 1, 12, '#8bdced');
          r(X, Y + 16, 1, 13, '#57a8cc');
          if (i % 11 < 5) r(X, Y + 3, 1, 11, '#ccf6f5');
          r(X, Y + 25 - (i % 4), 1, 5, '#85be57');
        }
      }
    }
    for (let i = 0; i < 65; i++) {
      const X = i + 12,
        Y = -133 + Math.floor(X / 2);
      r(X, Y, 1, 32, ink);
      if (i > 1 && i < 63) r(X, Y + 2, 1, 28, '#276163');
      if (i > 7 && i < 34 && i % 7 !== 0) r(X, Y + 9, 1, 2, '#fff6c1');
      if (i > 7 && i < 48 && i % 5 !== 0) r(X, Y + 15, 1, 1, '#a9d8bd');
      if (i > 7 && i < 26 && i % 4 !== 0) r(X, Y + 21, 1, 2, '#f2ce71');
    }
    for (const [X, Y] of [
      [90, -49],
      [110, -39],
    ]) {
      tile(X, Y, 20, 16, 46, '#596185', '#2d3157', '#1b2143');
      for (let i = 0; i < 5; i++) line(X - 16, Y - 41 + i * 8, X - 3, Y - 35 + i * 8, ink, 5);
    }
    for (const [X, Y] of [
      [-21, -52],
      [33, -26],
      [-74, -25],
      [-20, 2],
    ]) {
      for (const a of [-20, 18]) r(X + a, Y - 15, 3, 17, '#343553');
      tile(X, Y - 12, 19, 33, 5, '#ffca6c', '#d17840', '#965044');
      tile(X - 5, Y - 15, 9, 12, 4, '#343651', '#2c304f', '#1c193a');
      for (let i = 0; i < 17; i++) {
        r(X - 14 + i, Y - 31 - i / 2, 1, 14, ink);
        if (i > 1 && i < 15) r(X - 14 + i, Y - 29 - i / 2, 1, 10, X === 33 ? '#d86480' : '#3183c3');
      }
      line(X - 2, Y - 15, X + 9, Y - 21, '#30304c', 3);
      tile(X + 20, Y + 10, 10, 12, 10, '#425f90', '#25334f', '#22284c');
    }
    for (let i = 0; i < 6; i++) tile(14 - i * 4, 52 + i * 4, 32, 8, 4, '#ffdd9c', '#be7752', '#975955');
  });
}
function pupil(x, y, c, step, flip = false) {
  at(
    x,
    y,
    () => {
      oval(1, 1, 6, 2, '#32435555');
      r(-4 + step, -6, 3, 7, ink);
      r(1 - step, -6, 3, 7, ink);
      r(-5, -14, 10, 10, ink);
      r(-4, -13, 8, 8, c);
      r(4, -11, 2, 6, '#f3b36c');
      r(-6, -12, 4, 8, '#4e4256');
      r(-5, -23, 10, 11, ink);
      r(-6, -21, 13, 7, ink);
      r(-4, -21, 10, 8, '#ffd08d');
      r(-5, -22, 11, 3, '#562e3c');
      r(-6, -20, 6, 6, '#562e3c');
      r(-4, -23, 7, 2, '#98533b');
      r(3, -18, 2, 3, ink);
    },
    flip,
  );
}
function court(x, y) {
  at(x, y, () => {
    tile(0, 0, 138, 104, 4, '#398e86', '#666475', '#44435a');
    tile(0, -4, 120, 88, 1, '#fff7bf', '#fff7bf', '#fff7bf');
    tile(0, -5, 116, 84, 1, '#df7951', '#df7951', '#df7951');
    line(42, -27, -42, 15, '#fff7ce', 2);
    oval(0, -6, 18, 9, '#fff7ce');
    oval(0, -6, 15, 7, '#dc7a51');
    for (const sign of [-1, 1]) {
      const X = sign * 54,
        Y = -6 + sign * 27;
      r(X, Y - 38, 3, 39, ink);
      line(X - 10, Y - 34, X + 9, Y - 43, '#324466', 11);
      line(X - 8, Y - 33, X + 7, Y - 41, '#ffe9b9', 8);
      oval(X - sign * 4, Y - 28, 6, 3, '#a93437');
      oval(X - sign * 4, Y - 28, 4, 1, '#ffe5ab');
    }
  });
}
function buildCampus() {
  const prev = g;
  terrain.width = 988;
  terrain.height = 860;
  g = terrain.getContext('2d');
  g.translate(174, 240);
  r(-174, -240, 988, 860, '#88bd54');
  for (let i = 0; i < 4200; i++) {
    const x = round(rand(3 * i) * 980) - 170,
      y = round(rand(3 * i + 1) * 840) - 230;
    r(x, y, 2 + (i % 4), 1, ['#79b74c', '#a1d062', '#77ae4d'][i % 3]);
    if (i % 8 === 0) {
      r(x, y - 2, 1, 2, '#538c42');
      r(x + 1, y - 3, 2, 2, i % 16 ? '#ffde5c' : '#fff3c6');
    }
  }
  // Calles del barrio y caminos del patio.
  for (const [x, y, X, Y] of [
    [-196, 93, 800, -405],
    [-180, -272, 850, 243],
    [-165, 164, 791, 642],
    [-200, 714, 826, 201],
  ]) {
    for (const [w, c] of [
      [63, '#778387'],
      [60, '#dbd5bd'],
      [43, '#eaf0d4'],
      [39, '#535976'],
    ])
      stripe(x, y, X, Y, w, c);
    for (let j = 0; j < 50; j++) {
      const dir = Y > y ? 1 : -1;
      line(x + j * 22, y + j * 11 * dir, x + j * 22 + 10, y + (j * 11 + 5) * dir, '#fff6cd', 2);
    }
  }
  for (const [x, y, X, Y] of [
    [-55, 109, 435, 354],
    [132, 343, 714, 52],
    [46, 198, 462, -10],
    [185, 27, 630, 249],
    [199, 177, 414, 284],
    [290, 270, 500, 375],
  ]) {
    stripe(x, y, X, Y, 24, '#c29d68');
    stripe(x, y, X, Y, 22, '#f6d79a');
    const dir = Y > y ? 1 : -1;
    for (let i = 0; i < X - x; i += 17)
      line(x + i - 20, y + ((i + 20) / 2) * dir, x + i + 20, y + ((i - 20) / 2) * dir, '#dfbd86');
  }
  court(60, 313);
  for (let i = 0; i < 4; i++) {
    hedge(298 + i * 44, 18 + i * 22, 40, 10);
    hedge(107 + i * 34, 267 + i * 17, 30, 9);
    hedge(485 + i * 35, 233 - i * 17, 9, 32);
  }
  school(43, 126, false);
  school(603, 121, true);
  model(320, 170);
  bench(166, 209);
  bench(208, 231);
  bench(431, 277);
  bench(469, 296);
  lamp(156, 228);
  lamp(403, 269);
  lamp(466, 208);
  lamp(181, 138);
  // Estanque de la fuente y piedras del borde.
  for (const [Y, a, b, col] of [
    [276, 49, 26, '#546377'],
    [271, 49, 25, '#fff3c1'],
    [271, 43, 21, '#597b9a'],
    [273, 41, 18, '#46bcce'],
    [274, 33, 14, '#6bd9d0'],
  ])
    oval(545, Y, a, b, col);
  for (let j = 0; j < 7; j++) {
    const X = j * 100 - 4;
    for (let k = 0; k < 3; k++) grove.push([X + 18 * k, -51 + rand(j + k * 41) * 69, 16 + k * 4, k === 2]);
  }
  for (const pos of [
    [7, 218, 23],
    [48, 202, 18],
    [101, 213, 19, 1],
    [142, 168, 21],
    [172, 117, 16],
    [141, 86, 24, 1],
    [192, 65, 21],
    [237, 32, 17],
    [393, 42, 18, 1],
    [464, 69, 20],
    [491, 98, 22],
    [521, 72, 17, 1],
    [670, 228, 19],
    [607, 229, 24, 1],
    [646, 269, 22],
    [589, 329, 25],
    [516, 355, 19, 1],
    [430, 388, 23],
    [380, 364, 21],
    [306, 385, 23, 1],
    [268, 368, 21],
    [195, 346, 26],
    [135, 369, 18, 1],
  ])
    grove.push(pos);
  for (let y = -185; y < 650; y += 52)
    for (const x of [-120, -50, 716, 789]) grove.push([x + rand(y + x) * 20, y, 26, rand(y * x) > 0.7]);
  for (const x of [115, 210, 302, 385, 493, 566])
    for (const y of [-96, 469, 537]) grove.push([x, y, 25, rand(x + y) > 0.65]);
  grove.sort((a, b) => a[1] - b[1]);
  g = prev;
}
function sizeMap() {
  const w = innerWidth,
    h = innerHeight;
  mapScale = Math.max(w / 810, h / 690, Math.min(w / 602, h / 338));
  campus.width = round(w / mapScale);
  campus.height = round(h / mapScale);
  mapX = 320;
  mapY = 169;
  mapDrag = null;
}
const cable = [
  [78, 402],
  [203, 339],
  [203, 317],
  [320, 259],
  [394, 296],
  [461, 262],
  [461, 232],
  [579, 173],
];
function mapFrame() {
  const prev = g;
  g = ctx;
  const W = campus.width,
    H = campus.height,
    dx = round(W / 2 - mapX),
    dy = round(H / 2 - mapY);
  g.setTransform(1, 0, 0, 1, dx, dy);
  g.drawImage(terrain, -174, -240);
  // Árboles y peatones comparten profundidad: manda la base del tronco o los pies.
  const sprites = [];
  for (const [x, y, s, a] of grove) {
    const road =
      Math.abs(y - (x * 0.5 + 246)) <= 40 ||
      Math.abs(y - (614 - x * 0.5)) <= 39 ||
      Math.abs(y + (x * 0.5 + 5)) <= 40 ||
      Math.abs(y - (x * 0.5 - 182)) <= 41;
    if (!road && x + 45 > -dx && x - 45 < W - dx && y + 10 > -dy && y - 80 < H - dy)
      sprites.push({ y, paint: () => tree(x, y, s, a) });
  }
  // Flujo de datos sobre la cubierta del cable.
  for (const [width, col] of [
    [8, '#393148'],
    [5, '#ba5f27'],
    [3, '#ffb82c'],
    [1, '#ffea76'],
  ]) {
    for (let i = 1; i < cable.length; i++) {
      const [x, y] = cable[i - 1],
        [X, Y] = cable[i],
        o = round(width / 2);
      line(x - o, y - o, X - o, Y - o, col, width);
    }
  }
  for (let i = 0; i < 5; i++) {
    const pos = (i * 1.4 + t * 0.76) % 7,
      k = Math.floor(pos),
      [x, y] = cable[k],
      [X, Y] = cable[k + 1];
    const a = x + (X - x) * (pos - k),
      b = y + (Y - y) * (pos - k);
    oval(round(a), round(b), 4, 3, '#fff868');
    r(a - 2, b - 2, 4, 4, '#ffffe4');
  }
  for (let i = 0; i < 2; i++) {
    const a = 1 + ((t * 12 + i * 9) % 17);
    oval(545, 273, round(a * 2), round(a), '#ffffff55');
    oval(545, 273, round(a * 2) - 1, Math.max(0, round(a) - 1), '#5ad2dc');
  }
  oval(545, 273, 13, 6, '#4280a0');
  r(541, 251, 9, 21, '#ddd3a0');
  oval(545, 252, 11, 5, '#fff9d6');
  for (let i = 0; i < 12; i++) {
    const p = (t * 1.5 + i / 6) % 1,
      x = 545 + (i % 2 ? -1 : 1) * p * 20,
      y = 251 - 55 * p + 78 * p * p;
    r(x, y, 3, 4, '#ebffff');
    r(x + 1, y + 1, 2, 3, '#90edff');
  }
  for (const [i, [x, y, X, Y]] of walkers.entries()) {
    const a = (t * 0.052 + i * 0.39) % 2,
      f = 1 - Math.abs(1 - a);
    const feet = y + (Y - y) * f;
    sprites.push({
      y: feet,
      paint: () =>
        pupil(
          x + (X - x) * f,
          feet,
          ['#e06052', '#a475ce', '#55aff6', '#ffd551'][i],
          round(sin(t * 9 + i) * 2),
          a > 1,
        ),
    });
  }
  sprites.sort((a, b) => a.y - b.y).forEach((sprite) => sprite.paint());
  for (const [x, y] of [
    [74, 303],
    [50, 316],
  ])
    pupil(x, y, '#ff9855', 0, x > 60);
  oval(62, 307 - round(Math.abs(sin(t * 4)) * 17), 4, 4, '#913c2a');
  oval(61, 306 - round(Math.abs(sin(t * 4)) * 17), 3, 3, '#ff862e');
  for (const [x, y, c] of [
    [319, 127, '#dc555a'],
    [373, 151, '#4ba2f1'],
    [266, 149, '#56bb86'],
    [320, 177, '#ffc035'],
  ]) {
    pupil(x, y + round(sin(t * 3 + x) * 0.65), c, 0, true);
    r(x - 1, y - 10, 9, 9, '#354064');
    r(x, y - 10, 8, 2, '#7587a9');
    r(x - 24, y - 31, round(4 + 3 * sin(t * 3 + x)), 1, '#affcf5');
  }
  for (const x of [397, 417])
    for (let i = 0; i < 5; i++)
      r(x, 84 + (x - 397) / 2 + i * 8, 3, 2, sin(t * 8 + i * 3 + x) > 0 ? '#62fbba' : '#ffb633');
  for (let i = 0; i < 4; i++) {
    const X = ((t * 24 + i * 12) % 875) - 110,
      Y = 92 + sin(t * 0.72) * 12 + (i % 2) * 9 + i * 3;
    const wing = round(sin(t * 9 + i) * 3);
    line(X, Y, X + 4, Y + wing, '#374055', 2);
    line(X + 4, Y + wing, X + 8, Y, '#374055', 2);
  }
  for (let i = 0; i < 40; i++) {
    const x = ((rand(i) * 910 + t * 6) % 900) - 130,
      y = ((rand(i * 3 + 9) * 710 + t * 4) % 720) - 140;
    r(x + sin(i + t) * 3, y, 2, 1, '#fff89cb5');
  }
  $('campusPin').style.left = ((320 + dx) * innerWidth) / W + 'px';
  $('campusPin').style.top = ((247 + dy) * innerHeight) / H + 'px';
  g = prev;
}
campus.onpointerdown = (e) => {
  campus.setPointerCapture(e.pointerId);
  mapDrag = { x: e.clientX, y: e.clientY, a: mapX, b: mapY };
};
campus.onpointermove = (e) => {
  const x = (e.clientX - innerWidth / 2) / mapScale + mapX,
    y = (e.clientY - innerHeight / 2) / mapScale + mapY;
  campus.style.cursor = mapDrag
    ? 'grabbing'
    : Math.abs(x - 320) < 130 && y > 35 && y < 231
      ? 'pointer'
      : 'grab';
  if (!mapDrag) return;
  const u = e.clientX - mapDrag.x,
    v = e.clientY - mapDrag.y;
  if (Math.abs(u) + Math.abs(v) < 5) return;
  mapDrag.moved = true;
  mapX = clamp(
    mapDrag.a - u / mapScale,
    320 - Math.min(69, campus.width * 0.16),
    320 + Math.min(69, campus.width * 0.16),
  );
  mapY = clamp(mapDrag.b - v / mapScale, 158, 204);
};
campus.onpointercancel = () => (mapDrag = null);
campus.onpointerup = (e) => {
  if (mapDrag && !mapDrag.moved) {
    const x = (e.clientX - innerWidth / 2) / mapScale + mapX,
      y = (e.clientY - innerHeight / 2) / mapScale + mapY;
    if (Math.abs(x - 320) < 130 && y > 35 && y < 231) enterRoom();
    else if (Math.abs(x - 545) < 50 && Math.abs(y - 263) < 35) {
      fx('leaves');
      note('Patio · Fuente');
    } else if (x < 151 && y > 245) {
      fx('click');
      note('Pista de baloncesto');
    } else if (x > 515 && y < 170) {
      fx('click');
      note('Edificio de servicios');
    } else if (x < 145 && y < 156) {
      fx('click');
      note('Secretaría');
    }
  }
  mapDrag = null;
};
