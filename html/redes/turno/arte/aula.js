'use strict';

const wall = document.createElement('canvas');
wall.width = 1000;
wall.height = 720;
function buildRoom() {
  if (escenario.diagnostico) return construirSala();
  if (escenario.id === 'taller') return construirTaller();
  g = wall.getContext('2d');
  g.setTransform(1, 0, 0, 1, 180, 200);
  r(-180, -200, 1000, 720, '#6589a0');
  // Baldosas, juntas, reflejos y franjas de luz.
  for (let i = -2; i < 23; i++)
    for (let j = -2; j < 23; j++) {
      const x = 320 + 32 * (i - j),
        y = 58 + 16 * (i + j);
      block(x, y, 32, 32, 0, ['#7696ae', '#7394ab', '#7799b0', '#7090a9'][Math.floor(rand(i + j * 30) * 4)]);
      line(x, y, x - 32, y + 16, '#546f91');
      line(x, y, x + 32, y + 16, '#526e90');
      line(x, y + 1, x + 31, y + 16, '#91adc1');
      line(x, y + 1, x - 31, y + 16, '#88a6bd');
      if (rand(i * 6 + j) > 0.5) line(x - 6, y + 11, x + 1, y + 8, '#87a6bc');
    }
  for (const s of [-1, 1]) {
    const side = (z, h, c) =>
      poly(c, 320, 58 - z, 320 + s * 530, 323 - z, 320 + s * 530, 323 - z - h, 320, 58 - z - h);
    side(0, 320, s < 0 ? '#ffe3b2' : '#efbb98');
    side(0, 51, s < 0 ? '#368d97' : '#347384');
    side(46, 5, '#235875');
    side(51, 2, '#ffecbe');
    side(0, 9, '#243656');
    side(7, 2, '#57718a');
    for (let i = 0; i < 480; i += 12)
      line(320 + s * i, 12 + i / 2, 320 + s * i, 48 + i / 2, s === 1 ? '#296278' : '#2b7988');
    side(149, 4, '#ba826e');
    side(153, 2, '#ffe7bc');
    side(161, 110, '#bc8677');
  }
  // Ventanas con paisaje, edificios, antenas y reflejos en los cristales.
  for (const x of [-151, -39, 73, 185]) {
    const y = round((320 - x) / 2) - 86;
    panel(
      x,
      y,
      108,
      100,
      () => {
        r(0, 0, 108, 100, '#3c3657');
        r(2, 2, 104, 96, '#fff0c1');
        r(5, 4, 98, 91, '#b57357');
        for (let i = 0; i < 85; i++)
          r(
            7,
            6 + i,
            94,
            1,
            ['#75c6ea', '#90d8f6', '#aae7f8', '#cfedfa', '#ffe9bd', '#ffce91'][
              Math.min(5, Math.floor(i / 13))
            ],
          );
        for (let i = 0; i < 4; i++) {
          const X = 10 + round(rand(x + i) * 55),
            Y = 15 + 11 * i;
          r(X, Y, 23, 3, '#fff9da');
          r(X + 4, Y - 2, 10, 3, '#fff9da');
          r(X + 9, Y - 4, 9, 3, '#fff9da');
        }
        for (let i = 0; i < 8; i++) {
          const X = 7 + i * 12,
            Y = 56 + round(rand(x + i) * 19);
          r(X, Y, 11, 91 - Y, '#ae92a0');
          r(X + 2, Y - 3, 6, 3, '#bba5ad');
          r(X + 2, Y + 4, 2, 4, '#ffe8b5');
          r(X + 7, Y + 4, 2, 4, '#ffe8b5');
        }
        for (let i = 0; i < 13; i++) {
          const X = 10 + i * 7,
            Y = 82 - round(rand(i + x) * 9);
          oval(X, Y, 6, 6, '#729660');
          oval(X - 1, Y - 2, 5, 4, '#aecb5f');
          oval(X - 2, Y - 4, 3, 2, '#f8d264');
        }
        for (let i = 0; i < 2; i++) {
          const X = 7 + 47 * i;
          poly('#fff9dc52', X, 61, X + 44, 9, X + 44, 25, X, 77);
          r(X + 1, 6, 2, 82, '#fff7dd');
        }
        for (const X of [50, 98]) {
          r(X, 3, 6, 92, '#816675');
          r(X, 3, 3, 92, '#fff4d5');
        }
        r(4, 39, 99, 5, '#8a6e78');
        r(4, 38, 99, 3, '#fff3da');
        r(0, 92, 108, 6, '#fff0c2');
        r(0, 98, 108, 2, '#ad7665');
      },
      -1,
    );
  }
  // Tablón de anuncios y reloj de pared.
  panel(332, -44, 60, 78, () => {
    r(0, 0, 60, 78, ink);
    r(2, 2, 56, 74, '#9b4e47');
    r(3, 3, 54, 71, '#ffc079');
    r(5, 5, 50, 67, '#b86c4e');
    for (let i = 0; i < 7; i++) {
      const x = 7 + (i % 3) * 15,
        y = 10 + Math.floor(i / 3) * 20 + round(rand(i) * 6);
      r(x + 1, y + 2, 13, 16, '#945041');
      r(x, y, 13, 16, ['#ffedb2', '#fa9b82', '#a8e5e5', '#fff5dc'][i % 4]);
      r(x + 5, y - 1, 3, 3, '#b53f46');
      for (let j = 0; j < 3; j++) r(x + 2, y + 5 + j * 3, 8 - j, 1, '#856378');
    }
  });
  panel(403, -15, 137, 101, () => {
    r(0, 0, 137, 101, '#935f60');
    r(0, 0, 136, 99, '#263253');
    r(2, 2, 132, 95, '#9296b6');
    r(4, 4, 128, 89, '#fffbdd');
    r(5, 5, 126, 3, '#dad8cd');
    r(5, 8, 2, 84, '#e6e2d3');
    for (const [x, y] of [
      [22, 29],
      [25, 71],
      [110, 27],
      [109, 70],
    ]) {
      line(66, 47, x, y, '#5774a0', 2);
      r(x - 11, y - 8, 23, 16, '#425482');
      r(x - 9, y - 6, 19, 12, '#b3dfea');
      r(x - 2, y + 7, 4, 4, '#425482');
      r(x - 7, y + 11, 14, 2, '#425482');
    }
    r(50, 40, 34, 14, '#263d6c');
    r(52, 42, 30, 10, '#77a4b9');
    for (let i = 0; i < 6; i++) r(54 + i * 4, 46, 3, 3, '#364c6a');
    for (let i = 0; i < 3; i++) r(65 + i * 15, 90, 12, 3, ['#3262af', '#b73748', '#344953'][i]);
    r(5, 95, 126, 2, '#fdf6e4');
  });
  panel(542, 19, 34, 38, () => {
    oval(17, 18, 16, 18, ink);
    oval(17, 18, 14, 16, '#fff3d4');
    for (let i = 0; i < 12; i++)
      r(16 + sin((i * Math.PI) / 6) * 11, 17 - Math.cos((i * Math.PI) / 6) * 13, 2, 2, ink);
    const [hour, minute] = hora().split(':').map(Number);
    for (const [angle, len] of [
      [((hour + minute / 60) * Math.PI) / 6, 7],
      [(minute * Math.PI) / 30, 11],
    ]) {
      line(17, 18, round(17 + len * sin(angle)), round(18 - len * Math.cos(angle)), ink, 2);
    }
    r(16, 17, 3, 3, '#ce4441');
  });
  for (let i = 0; i < 2; i++) {
    line(588 + i * 6, -40, 588 + i * 6, 117, '#503e57', 4);
    line(588 + i * 6, -40, 588 + i * 6, 117, '#aca2aa', 2);
  }
  g = surface.getContext('2d');
}
let blinds = 0,
  blindGoal = 0;
function sunshine() {
  const alpha = g.globalAlpha;
  const avance = juego.puestos.filter((p) => p.fase === 'finish').length;
  g.save();
  g.translate(avance * 13, -avance * 4);
  g.globalAlpha = alpha * (1 - blinds * 0.86);
  for (let j = 0; j < 6; j++) {
    const x = -120 + j * 56,
      y = 58 + (320 - x) / 2;
    for (let i = 0; i < 2; i++) {
      const X = x + 114 * i,
        Y = y + 43 * i;
      poly(i ? '#ffd68770' : '#ffe9a7b3', X, Y, X + 46, Y - 23, X + 152, Y + 17, X + 106, Y + 40);
      line(X + 1, Y + 1, X + 106, Y + 41, '#ffe78488', 2);
    }
    poly('#fff1a217', x, y - 94, x + 42, y - 115, x + 270, y + 56, x + 224, y + 80);
  }
  g.restore();
  for (const x of [-151, -39, 73, 185]) {
    const y = round((320 - x) / 2) - 86;
    for (let j = 0; j < round(3 + blinds * 15); j++) {
      const Y = y + j * 5;
      line(x, Y, x + 106, Y - 53, '#75494e', 5);
      line(x, Y, x + 106, Y - 53, '#d49164', 4);
      line(x, Y, x + 106, Y - 53, '#ffe098', 2);
    }
    line(x + 9, y - 4, x + 9, y + 49, '#75484b');
    r(x + 8, y + 46, 3, 6, '#ae704c');
  }
}
function rack(x, y) {
  at(x, y, () => {
    tile(3, 0, 54, 48, 3, '#33456599', '#485d75', '#455474');
    tile(0, -5, 50, 42, 119, '#474e77', '#262541', '#15192e');
    tile(0, -121, 52, 44, 5, '#55577f', '#303452', '#232340');
    for (let i = 0; i < 50; i++) {
      const X = i - 46,
        Y = -122 + Math.floor(i / 2);
      r(X, Y, 1, 113, '#17192e');
      if (i > 2 && i < 47) r(X, Y + 3, 1, 106, '#484b6d');
      if (i > 4 && i < 45)
        for (let k = 0; k < 8; k++) {
          r(X, Y + 6 + k * 13, 1, 11, '#1c203c');
          r(X, Y + 6 + k * 13, 1, 1, '#8587a4');
        }
    }
    for (let j = 0; j < 4; j++)
      for (let i = 0; i < 8; i++) {
        line(-25 + i * 3, -130 + j * 3 + i * 1.5, -18 + i * 3, -134 + j * 3 + i * 1.5, '#333853');
      }
    for (let i = 0; i < 8; i++)
      for (let j = 0; j < 8; j++) {
        const X = -39 + j * 4,
          Y = -109 + i * 13 + j * 2;
        r(X, Y, 2, 3, Math.floor(t * 3 + i * 8 + j * 4) % 7 < 2 ? '#3b4662' : j > 5 ? '#ffb856' : '#64fca3');
      }
    for (let i = 0; i < 5; i++) {
      const X = -17 + i * 3,
        Y = -85 + i;
      const c = ['#299df7', '#ffab26', '#eb5159', '#42dfcf', '#ffcb4e'][i];
      for (let k = 0; k < 26; k++) r(X - 9 * sin(k * 0.126), Y + k, 2, 2, c);
    }
    for (let i = 0; i < 3; i++) line(10 + i * 4, -17, 10 + i * 4, -99, '#242644', 2);
  });
}
function plant(x, y, s, shake = 0) {
  at(x, y, () => {
    oval(1, 0, s + 2, 4, '#25315370');
    for (let i = 0; i < s + 3; i++) {
      const a = round(s * 0.65 + i * 0.23);
      r(-a, -i, a * 2, 1, '#9d4342');
      r(-a + 1, -i, a, 1, '#e87046');
      r(-a + 3, -i, 2, 1, '#ffad62');
    }
    oval(0, -s - 3, s + 1, 4, '#ff9b56');
    oval(0, -s - 4, s, 3, '#5e393a');
    for (let i = 0; i < 14; i++) {
      const X = round((rand(i + 1) - 0.5) * s * 3 + sin(t * 2 + i) * 1 + shake),
        Y = -s - 6 - round(rand(i + 20) * s * 2.7);
      line(0, -s - 4, X, Y, '#164c50', 2);
      oval(X, Y, round(s * 0.48), round(s * 0.65), '#135052');
      oval(X - 1, Y - 2, round(s * 0.43), round(s * 0.55), ['#3a8b51', '#76ae45', '#5da14a'][i % 3]);
      line(X - 3, Y - 4, X, Y - 6, '#b5d947', 2);
    }
  });
}

// PERSONAJES · cara, flequillo, mirada y boca se comparten con el retrato.
const students = [
  {
    x: 298,
    y: 213,
    coat: ['#ffce42', '#f39823', '#ac4d24'],
    hair: ['#412039', '#743039', '#b65434', '#f3904d'],
    bun: true,
  },
  {
    x: 89,
    y: 221,
    coat: ['#58c99d', '#258579', '#194e5b'],
    hair: ['#292039', '#402d43', '#5e3b4b', '#845461'],
    phones: true,
  },
  {
    x: 228,
    y: 126,
    coat: ['#ff8777', '#de5455', '#98324b'],
    hair: ['#582033', '#a63531', '#ce5732', '#ff9952'],
    long: true,
  },
  {
    x: 451,
    y: 212,
    coat: ['#69d3ef', '#3087d4', '#2b508d'],
    hair: ['#75372b', '#c76429', '#f5a335', '#ffdc70'],
  },
  { x: 155, y: 310, coat: ['#df9afa', '#9658bc', '#563575'], hair: ['#1d2139', '#343754', '#626b91', '#9ea6cf'], bun: true },
  { x: 405, y: 310, coat: ['#ffb56b', '#d97542', '#8e4050'], hair: ['#292038', '#604052', '#a76552', '#e3a06b'], phones: true },
].map((s) => ({ ...s, roll: 0, goal: 0, wave: -20 }));
const active = () => students[caso.puesto];
const skin = '#ffbf86',
  shadow = '#d87156',
  light = '#ffdfa8';
function head(s, front, blink, talking, happy) {
  const [deep, base, mid, hi] = s.hair;
  if (s.long) {
    oval(10, 4, 8, 14, ink);
    oval(10, 4, 7, 13, base);
    oval(13, 10, 5, 7, base);
    line(14, 2, 16, 12, mid, 2);
  }
  if (s.bun) {
    oval(7, -12, 8, 7, ink);
    oval(7, -12, 7, 6, deep);
    oval(6, -14, 6, 4, base);
    r(3, -17, 5, 2, mid);
    r(2, -16, 3, 2, hi);
    r(10, -15, 2, 4, mid);
    line(1, -11, 11, -8, '#f08b35', 2);
  }
  oval(0, -2, 13, 12, ink);
  oval(0, -2, 12, 11, deep);
  oval(-1, -4, 11, 9, base);
  oval(-3, -6, 9, 6, mid);
  // Mandíbula escalonada.
  const X = front ? -10 : -12;
  r(X, -3, 19, 10, ink);
  r(X + 1, 7, 16, 2, ink);
  r(X + 3, 9, 11, 2, ink);
  r(X + 1, -4, 17, 11, skin);
  r(X + 2, 6, 14, 2, skin);
  r(X + 4, 8, 10, 2, skin);
  r(X + 1, -3, 3, 8, light);
  r(X + 2, 5, 2, 2, light);
  r(X + 4, 8, 9, 1, shadow);
  r(X + 12, -3, 6, 4, shadow);
  r(X + 15, 0, 2, 6, shadow);
  const eyes = front ? [-6, 3] : [-8];
  for (const x of eyes) {
    r(x - 1, -3, 4, 1, deep);
    if (front && !happy && phase === 'intro') r(x + (x < 0 ? 2 : -1), -4, 2, 1, deep);
    if (blink || happy) {
      r(x - 1, 2, 4, 1, deep);
      if (happy) r(x, 1, 2, 1, deep);
    } else {
      r(x, 0, 3, 4, ink);
      r(x, 0, 1, 1, '#fff9e6');
      r(x + 1, 3, 1, 1, '#884442');
    }
    r(x - 2, 4, 4, 1, '#f28a71');
  }
  const mx = front ? -2 : -10;
  if (talking) {
    r(mx, 6, 4, 2, deep);
    r(mx + 1, 7, 2, 1, '#ee6b61');
  } else {
    r(mx, 6, 3, 1, deep);
    if (happy) r(mx + 3, 5, 1, 1, deep);
  }
  // Capas distintas para cabello y accesorios.
  if (front) {
    poly(base, -11, -4, -9, -9, 7, -10, 11, 0, 6, -3, 3, -7, 4, -3, -5, -6, -8, -3);
    r(7, -5, 4, 10, deep);
    r(-12, -5, 3, 10, deep);
    r(-9, -7, 4, 2, mid);
  } else {
    poly(deep, -13, -3, -12, -7, 2, -10, 11, -5, 9, 6, 4, 7, 1, 4, 0, -1, -5, -6, -4, -2, -9, -5);
    poly(base, -12, -5, -9, -10, 2, -11, 10, -6, 8, 1, 3, 0, -4, -8, -5, -5, -9, -6);
    r(-1, -3, 3, 10, deep);
    r(0, 6, 2, 3, base);
    r(-1, -5, 2, 5, mid);
    r(3, 0, 4, 5, shadow);
    r(3, 0, 3, 3, skin);
    r(4, 4, 2, 2, '#ffde55');
  }
  r(-7, -11, 8, 2, mid);
  r(-8, -10, 4, 2, hi);
  r(-10, -8, 2, 2, hi);
  r(-3, -11, 2, 1, hi);
  if (!s.long && !s.bun) {
    r(-11, -10, 4, 3, mid);
    r(4, -13, 4, 3, base);
    r(8, -10, 4, 4, base);
    r(-14, -6, 5, 3, base);
  }
  if (s.phones) {
    line(2, -14, 7, -11, ink, 3);
    r(7, -11, 3, 12, ink);
    r(7, -10, 1, 8, '#a7a5cf');
    oval(6, 1, 5, 6, ink);
    oval(6, 1, 4, 5, '#777aa5');
    oval(6, 1, 3, 4, '#423a63');
    r(4, 0, 2, 3, '#d4cfff');
  }
}
function hoodie(s) {
  const [a, b, c] = s.coat;
  oval(1, 2, 12, 12, ink);
  r(-11, 1, 24, 14, ink);
  r(-9, 0, 21, 14, c);
  oval(0, 0, 10, 10, b);
  r(-9, -1, 16, 13, b);
  r(-8, -2, 6, 12, a);
  r(-6, -11, 12, 7, ink);
  r(-5, -11, 9, 6, shadow);
  line(-8, -7, 0, -3, c, 3);
  line(0, -3, 9, -7, c, 3);
  line(-8, -8, 0, -4, a, 2);
  line(0, -4, 9, -8, a, 2);
  r(-3, -2, 1, 8, '#fff3b1');
  r(2, -2, 1, 6, '#fff3b1');
  r(-3, 6, 2, 2, ink);
  r(2, 4, 2, 2, ink);
}
function blink(i) {
  return !quiet && (t + 0.6 + i * 1.1) % 3.7 < 0.13;
}
function portrait(canvas = $('portrait')) {
  const prev = g;
  g = canvas.getContext('2d');
  const s = active();
  g.imageSmoothingEnabled = false;
  r(0, 0, 40, 40, caso.so === 'debian' ? '#4a9cc5' : '#ffa94e');
  for (let i = 0; i < 40; i++) r(0, i, 40 - i, 1, caso.so === 'debian' ? '#94deed' : '#ffda75');
  for (const [x, y] of [
    [4, 10],
    [35, 28],
    [5, 30],
    [34, 6],
  ]) {
    r(x - 2, y, 5, 1, '#fff4ad');
    r(x, y - 2, 1, 5, '#fff4ad');
  }
  at(20, 37, () => {
    hoodie(s);
    at(0, -16 + round(sin(t * 3) * 0.65), () =>
      head(s, true, blink(caso.puesto), speaking(), phase === 'end'),
    );
  });
  g = prev;
}
function chair(x, y) {
  at(x, y, () => {
    oval(0, -1, 19, 6, '#24315766');
    for (const [a, b] of [
      [-15, -2],
      [14, -3],
      [-7, 3],
      [9, 4],
    ]) {
      line(0, -7, a, b - 3, ink, 3);
      r(a, b - 3, 4, 5, ink);
      r(a + 1, b - 2, 2, 1, '#7683a7');
    }
    r(-3, -26, 7, 22, ink);
    r(-1, -18, 2, 10, '#8e98ae');
    oval(0, -24, 18, 8, ink);
    oval(0, -26, 17, 6, '#344e83');
    oval(0, -28, 16, 5, '#5783ac');
  });
}
function backrest(x, y) {
  at(x, y, () => {
    poly(ink, 3, -25, 7, -53, 11, -57, 25, -64, 30, -61, 27, -36, 23, -30, 10, -23);
    poly('#293d6a', 6, -26, 9, -53, 13, -56, 26, -62, 28, -60, 25, -36, 23, -32, 10, -25);
    line(9, -52, 25, -60, '#7690b9', 2);
    line(8, -51, 5, -30, '#4966a0', 2);
    line(25, -57, 23, -37, '#1c305d', 2);
  });
}
function person(s, i, x, y) {
  const focus = s === active(),
    talk = focus && ['intro', 'detail', 'end'].includes(phase);
  const wave = !quiet && t - s.wave < 1.6,
    front = talk || wave;
  const [a, b, c] = s.coat,
    bob = round(sin(t * 2.7 + i) * 0.75);
  at(x, y, () => {
    chair(0, 0);
    for (let k = 0; k < 2; k++) {
      const X = -25 + k * 9,
        Y = -6 + k * 4;
      line(-5, -31, X, -25, ink, 10);
      line(X, -25, X - 2, Y - 4, ink, 8);
      line(-4, -30, X + 2, -25, '#494469', 7);
      line(X + 2, -24, X, Y - 4, '#343350', 5);
      r(X - 8, Y - 3, 14, 6, ink);
      r(X - 7, Y - 3, 11, 4, '#faf1d9');
      r(X - 2, Y - 4, 5, 3, '#da7258');
    }
    at(-3, -45 + bob, () => hoodie(s));
    const typing = round(sin(t * 13 + i * 5) * 1.5);
    // El otro brazo se apoya en el escritorio y alterna al teclear.
    if (!front && s.roll < 9) {
      line(-9, -47, -25, -57, ink, 6);
      line(-8, -46, -24, -56, c, 4);
      r(-29, -58 - typing, 7, 4, skin);
      r(-29, -58 - typing, 5, 1, light);
    }
    if (wave) {
      const X = -25 + round(sin(t * 13) * 4);
      line(-11, -46, -22, -51, ink, 7);
      line(-21, -51, X, -62, ink, 7);
      line(-11, -45, -21, -50, a, 5);
      line(-20, -51, X + 1, -62, b, 5);
      oval(X + 3, -64, 4, 5, ink);
      oval(X + 3, -64, 3, 4, skin);
    } else {
      const resting = front || s.roll > 9;
      const handX = resting ? -23 : -35,
        handY = resting ? -40 : -54 + typing;
      line(-7, -48, -15, -44, ink, 9);
      line(-15, -44, handX, handY, ink, 8);
      line(-6, -47, -14, -43, b, 7);
      line(-14, -43, handX + 1, handY + 1, a, 5);
      r(handX - 4, handY, 8, 6, ink);
      r(handX - 3, handY + 1, 7, 4, skin);
      r(handX - 3, handY + 1, 5, 1, light);
      line(-10, -40, -7, -43, c, 2);
      r(-16, -42, 2, 2, b);
    }
    at(-5, -62 + bob, () =>
      head(
        s,
        front,
        blink(i),
        (talk && speaking()) || (!focus && wave && sin(t * 16) > 0),
        wave || (phase === 'end' && focus),
      ),
    );
    backrest(0, 0);
  });
}
function monitor(x, y, s, i) {
  at(x, y, () => {
    tile(0, 0, 17, 22, 3, '#53526b', ink, '#262343');
    r(-3, -16, 7, 15, ink);
    r(-1, -10, 2, 7, '#5d6482');
    const puesto = casoEnPuesto.get(i);
    const equipo = casos[puesto];
    const success = equipo && reparado(equipo, part(puesto));
    for (let j = 38; j >= 0; j--) {
      const X = j - 19,
        Y = -34 - Math.floor(j / 2);
      r(X - 3, Y - 1, 4, 33, ink);
      r(X - 2, Y, 2, 31, '#454662');
      r(X, Y, 1, 34, ink);
      if (j < 3 || j > 35) continue;
      r(X, Y + 3, 1, 27, s.off ? '#292a45' : i === 1 ? '#19334e' : '#2177bb');
      if (s.off) continue;
      if (equipo?.so === 'debian' && !success) {
        r(X, Y + 3, 1, 26, '#651d47');
        if (j > 5 && j < 34) {
          r(X, Y + 6, 1, 20, '#211d37');
          r(X, Y + 6, 1, 3, '#b64461');
          for (let k = 0; k < 4; k++)
            if (j > 7 && j < 15 + ((k * 5) % 16)) r(X, Y + 11 + k * 3, 1, 1, k % 2 ? '#f7d8ba' : '#83e3c9');
        }
      } else if (i === 1 && s !== active()) {
        for (let k = 0; k < 6; k++)
          if (j < 8 + ((k * 7) % 23) && j > 5 && k <= 2 + (Math.floor(t * 2) % 6))
            r(X, Y + 5 + k * 4, 1, 1, k % 2 ? '#62cca8' : '#90ccff');
      } else {
        r(X, Y + 3, 1, 26, '#388ad3');
        r(X, Y + 4, 1, 1, '#9bdefb');
        if (j > 6 && j < 33) {
          r(X, Y + 7, 1, 18, '#dcebf5');
          r(X, Y + 7, 1, 3, success ? '#219675' : '#29538d');
          if (equipo && (!success || (!quiet && phase === 'end' && t - solvedAt < 1.26))) {
            if (j >= 16 && j <= 22) r(X, Y + 12, 1, 6, '#ec5655');
            if (j === 19) {
              r(X, Y + 13, 1, 2, 'white');
              r(X, Y + 16, 1, 1, 'white');
            }
            if (j > 11 && j < 28) r(X, Y + 20, 1, 1, '#65768f');
          } else {
            if (j > 8 && j < 17) r(X, Y + 12, 1, 9, success ? '#54cf97' : '#ffb553');
            if (j > 18 && j < 30) for (let k = 0; k < 3; k++) r(X, Y + 12 + k * 3, 1, 1, '#6589a0');
          }
        }
        if (j < 4 + (Math.floor(t * 16) % 32)) r(X, Y + 28, 1, 1, '#91eee4');
      }
    }
    r(12, -18, 2, 1, s.off ? '#ff8b55' : '#54ffc3');
  });
}
function desk(x, y, i) {
  // Torre, conexiones y regleta bajo el escritorio.
  line(x - 22, y - 45, x - 36, y - 14, ink, 2);
  line(x - 36, y - 14, x - 40, y - 9, ink, 2);
  line(x - 23, y - 46, x - 31, y - 14, '#33518a', 2);
  tile(x - 36, y + 6, 15, 21, 32, '#555976', '#323550', '#25273d');
  for (let j = 0; j < 3; j++) line(x - 34, y - 16 + j * 4, x - 26, y - 20 + j * 4, ink, 2);
  r(x - 32, y - 1, 2, 2, '#83fedb');
  oval(x - 47, y + 9, 4, 2, '#30335355');
  for (const [X, Y] of [
    [-59, 9],
    [-21, 28],
    [20, -28],
    [58, -9],
  ]) {
    r(x + X - 3, y + Y - 39, 7, 40, ink);
    r(x + X - 2, y + Y - 34, 3, 32, '#626483');
    r(x + X - 2, y + Y - 5, 4, 3, '#2c3658');
  }
  tile(x, y - 34, 52, 84, 6, '#eead63', '#a35e49', '#764756');
  tile(x, y - 37, 54, 86, 5, '#ffce80', '#e79552', '#b96744');
  line(x - 68, y - 33, x - 16, y - 7, '#ffe7a4', 2);
  line(x - 16, y - 7, x + 67, y - 49, '#ffb760', 2);
  for (let j = 0; j < 7; j++) {
    const X = x - 52 + j * 6,
      Y = y - 39 + j * 3;
    line(X, Y, X + 25, Y - 12, '#efb366');
  }
  // Alfombrilla, teclado, ratón, libros y taza.
  line(x - 12, y - 49, x - 7, y - 42, ink);
  line(x + 34, y - 46, x + 24, y - 55, '#664051');
  line(x + 24, y - 55, x + 8, y - 57, '#664051');
  line(x + 8, y - 57, x - 4, y - 51, '#664051');
  tile(x + 11, y - 36, 15, 34, 2, '#36364e', '#21223c', '#17192c');
  for (let j = 0; j < 8; j++)
    for (let k = 0; k < 3; k++) r(x - 8 + j * 4 + k * 4, y - 34 - j * 2 + k * 2, 3, 1, '#9a9ab2');
  oval(x + 34, y - 46, 4, 3, ink);
  oval(x + 34, y - 47, 3, 2, '#687799');
  tile(x - 33, y - 25, 17, 21, 4, '#3265af', '#fff4cc', ink);
  tile(x - 33, y - 29, 17, 21, 1, i % 2 ? '#df5551' : '#3975bc', '#273556', '#273556');
  line(x - 39, y - 31, x - 34, y - 33, '#fdf0be', 2);
  if (i === 2 || i === 3) {
    tile(x + 22, y - 59, 12, 15, 4, '#ca4d46', '#f9f2cf', '#ad614d');
    tile(x + 23, y - 63, 12, 14, 3, '#298571', '#fff2c6', '#365c66');
    line(x + 24, y - 68, x + 30, y - 65, '#d7e98c', 2);
  } else
    at(x + 24, y - 62, () => {
      r(4, -8, 5, 6, ink);
      r(4, -7, 4, 4, '#ffe6af');
      r(-5, -10, 11, 11, ink);
      r(-4, -9, 9, 9, '#ffefe0');
      r(2, -9, 3, 9, '#f5a662');
      r(-3, -9, 7, 2, '#803649');
      if (juego.puestos.every((p) => p.fase !== 'finish'))
        for (let k = 0; k < 3; k++) {
          const a = (t * 8 + k * 5) % 16;
          r(sin(a * 0.5) * 2, -11 - a, 2, 3, '#fff8d7aa');
        }
    });
  monitor(x - 12, y - 48, students[i], i);
}
function bag(x, y, c) {
  at(x, y, () => {
    oval(0, 0, 16, 5, '#26345588');
    r(-6, -35, 12, 7, ink);
    r(-4, -33, 8, 6, '#a38080');
    oval(0, -23, 13, 9, ink);
    r(-14, -22, 28, 23, ink);
    oval(-1, -22, 11, 8, c);
    r(-12, -23, 22, 22, c);
    r(7, -22, 4, 20, '#792e48');
    r(-11, -16, 19, 14, ink);
    r(-10, -15, 17, 12, c);
    r(-10, -14, 17, 2, '#ffc056');
    r(-3, -26, 5, 5, '#ffd267');
    r(5, -13, 1, 4, '#fff7b2');
  });
}

// Animación de paseo a ocho pasos, con pausas en la pizarra.
const prof = { hair: ['#252238', '#413350', '#645266', '#b79887'] };
let teacherStop = -5,
  teacherTime = 0;
function teacherPath() {
  const cycle = teacherTime % 26;
  const p = clamp(cycle < 13 ? (cycle - 3) / 6 : 1 - (cycle - 16) / 6, 0, 1);
  return {
    x: 368 + 109 * p,
    y: 120 + 53 * p,
    forward: cycle < 13,
    walking: p > 0 && p < 1 && t - teacherStop > 2,
  };
}
function teacher({ x, y, forward, walking }) {
  const step = walking ? round(6 * sin(teacherTime * 8)) : 0;
  at(
    x,
    y,
    () => {
      oval(0, 0, 18, 5, '#18244766');
      for (const k of [-1, 1]) {
        const X = k * (step + 2),
          Y =
            -6 + (k === 1 ? 2 : 0) - (walking ? round(Math.max(0, k * sin(teacherTime * 8 + 1.57)) * 4) : 0);
        line(-4, -31, X - 4, Y, ink, 8);
        line(-3, -31, X - 3, Y, '#394264', 6);
        r(X - 9, Y, 13, 5, ink);
        r(X - 8, Y, 9, 2, '#93634e');
      }
      at(0, walking ? -Math.abs(round(step / 3)) : 0, () => {
        r(-11, -55, 23, 29, ink);
        r(-9, -54, 19, 25, '#4e5476');
        r(-9, -53, 8, 24, '#7983a1');
        r(-8, -55, 12, 8, '#fff0c9');
        r(-6, -50, 3, 14, '#ab3a4d');
        r(-6, -56, 9, 5, shadow);
        r(-15, -45, 15, 19, ink);
        r(-14, -44, 13, 17, '#237769');
        r(-12, -44, 1, 16, '#48b89d');
        r(-10, -41, 7, 3, '#f8e6ab');
        line(6, -49, 5, -36, ink, 7);
        line(7, -49, 6, -36, '#616d90', 5);
        line(4, -36, -8, -38, ink, 7);
        line(5, -35, -6, -37, '#8e98ab', 5);
        r(-10, -37, 6, 5, skin);
        at(0, -64, () => {
          const look = !quiet && t - teacherStop < 2;
          head(prof, look, blink(4), look && sin(t * 16) > 0, false);
          for (const a of look ? [-8, 1] : [-11]) {
            r(a, -1, 8, 6, ink);
            r(a + 1, 0, 6, 4, '#a4cee0');
            r(a + 2, 0, 2, 3, ink);
            r(a + 4, 0, 2, 1, 'white');
          }
          r(-3, 0, 6, 1, ink);
        });
      });
    },
    forward,
  );
  hot(x - 15, y - 80, 30, 77, 'teacher');
}
