'use strict';

// Anexo oriental. Referencias de la fachada y la cubierta aportadas por el alumno.
function persiana(x, y, w, h, apertura) {
  r(x - 1, y - 2, w + 2, h + 4, '#a95845');
  r(x, y - 2, w, h + 3, '#ffe6bc');
  r(x + 1, y, w - 2, h, '#283859');
  r(x + 2, y + 1, w - 4, h - 2, '#4d839d');
  for (let k = 1; k < h; k += 4) r(x + 2, y + k, w - 4, 2, '#203456');
  for (let k = 0; k < h - apertura; k++) r(x + 1, y + k, w - 2, 1, k % 3 ? '#326a9c' : '#4386b5');
  r(x + 1, y, w - 2, 2, '#244677');
  r(x + 2, y + h - 1, w - 4, 1, '#1e3354');
}
// Placa proyectada en el mismo plano de ladrillo que la puerta.
function placaNazareno() {
  r(-2, -2, 60, 28, '#733e3e');
  r(-1, -1, 58, 26, '#fffdf5');
  r(0, 0, 24, 24, '#c9cbce');
  poly('#ffffff', 4, 4, 22, 0, 24, 0, 24, 7, 16, 7, 17, 17, 6, 19);
  poly('#30669a', 7, 15, 8, 8, 9, 7, 11, 8, 13, 12, 14, 8, 16, 6, 14, 15, 12, 16, 10, 11, 9, 16);
  const letras = {
    A: [2,5,7,5,5], E: [7,4,6,4,7], G: [7,4,5,5,7], I: [7,2,2,2,7],
    L: [4,4,4,4,7], N: [5,7,7,7,5], O: [7,5,5,5,7], R: [6,5,6,5,5],
    S: [7,4,7,1,7], Z: [7,1,2,4,7],
  };
  ['IES', 'GONZALO', 'NAZARENO'].forEach((fila, i) => {
    [...fila].forEach((letra, j) => letras[letra].forEach((bits, y) => {
      for (let x = 0; x < 3; x++)
        if (bits & (4 >> x)) r(25 + j * 4 + x, 2 + i * 7 + y, 1, 1, i ? '#243b56' : '#287c72');
    }));
  });
}

// La arista de la fachada va de (824,109) a (1044,219).
function instituto() {
  block(903, 77, 227, 86, 3, '#655b5377', '#655b5377', '#655b5377');
  block(900, 71, 220, 76, 96, '#aa9584', '#cb744c', '#9d5245');
  panel(824, 13, 220, 96, () => {
    r(0, 0, 220, 96, '#cc754e');
    for (let j = 0; j < 32; j++) {
      r(0, j * 3, 220, 1, '#bc6445');
      for (let k = 0; k < 25; k++)
        r(9 * k + (j % 2) * 4, j * 3 + 1, 8, 2, rand(j * 35 + k) > .5 ? '#d58053' : '#cc724c');
    }
    for (const y of [2, 89, 93]) r(0, y, 220, 2, '#f4c18e');
    for (const x of [6, 134]) {
      for (let i = 0; i < 5; i++) persiana(x + i * 16, 11, 16, 18, i === 1 ? 7 : 0);
      for (let i = 0; i < 3; i++) persiana(x + 2 + i * 27, 40, 21, 17, i === 2 ? 8 : 3);
      for (let i = x === 134 ? 5 : 0; i < 7; i++) {
        const X = x + 3 + i * 12;
        r(X, 69, 6, 18, '#ffe4b6');
        r(X + 1, 71, 4, 15, '#4d4349');
        for (let y = 73; y < 86; y += 3) r(X + 1, y, 4, 1, '#d4b598');
        r(X + 3, 71, 1, 15, '#ffe7c0');
      }
    }
    for (let i = 0; i < 4; i++) persiana(86 + i * 12, 6, 12, 23, 0);
    for (let i = 0; i < 3; i++) persiana(89 + i * 14, 38, 14, 22, 0);
    for (let x = 89; x <= 131; x += 6) r(x, 51, 1, 11, '#fff0d6');
    for (let y = 51; y <= 60; y += 4) r(88, y, 44, 1, '#fff0d6');
    r(87, 63, 46, 33, '#733e3e');
    for (let i = 0; i < 5; i++) {
      const x = 90 + i * 8;
      r(x, 65, 8, 31, '#fff2d6');
      r(x + 1, 68, 6, 25, '#2d415c');
      r(x + 1, 71, 6, 7, '#50728a');
      r(x, 83, 8, 1, '#fff2d6');
    }
    at(136, 62, placaNazareno);
  });
  panel(1044, 123, 76, 96, () => {
    for (const y of [7, 37, 67]) for (const x of [9, 33, 57]) {
      r(x, y, 14, 20, '#633c46');
      r(x + 1, y + 1, 12, 16, '#315377');
      r(x + 2, y + 3, 10, 6, '#5397bd');
      r(x, y + 19, 14, 1, '#e2a577');
    }
  }, -1);
  block(900, -25, 222, 78, 4, '#bda998', '#ffe1ae', '#a16e60');
  for (let j = 0; j < 3; j++) {
    const x = 908 + j * 62, y = -2 + j * 31;
    block(x, y, 46, 24, 6, '#eae2cd', '#dfc9ac', '#8a807e');
    block(x, y - 6, 44, 22, 2, '#a3cfda', '#7498aa', '#48617e');
    for (let i = 0; i < 5; i++) line(x + i * 9, y - 8 + i * 4.5, x + i * 9 - 21, y + 2 + i * 4.5, '#f7f1dc', 2);
  }
  block(911, 119, 47, 8, 4, '#fff3d4', '#e9c398', '#b07459');
  for (let j = 0; j < 3; j++)
    block(911 - j * 5, 153 + j * 2.5, 47, 7, 6 - j * 2, '#ffe7be', '#c69073', '#ac775a');
}

function ampliarPatio() {
  // El paso de peatones cruza la calle que bordeaba el primer mapa.
  stripe(687, 190, 844, 268.5, 23, '#c59462');
  stripe(687, 190, 844, 268.5, 21, '#f4d293');
  for (let i = 0; i < 7; i++)
    stripe(725 + i * 10, 209 + i * 5, 730 + i * 10, 211.5 + i * 5, 18, '#fff5ce');
  tile(1010, 227, 259, 212, 3, '#d4ab78', '#98745c', '#a47a57');
  tile(1010, 224, 252, 205, 2, '#f3cd91', '#cc9e68', '#dbb47e');
  for (let i = 0; i < 750; i++) {
    const u = rand(i * 3) * 240, v = rand(i * 3 + 1) * 190;
    r(985 + u - v, 114 + (u + v) / 2, 2, 1, i % 2 ? '#faddaa' : '#dfb279');
  }
  stripe(817, 255, 929, 199, 25, '#ffdfa7');
  stripe(921, 196, 1065, 268, 22, '#ffdfa7');
  for (let i = 0; i < 8; i++) line(799 + i * 14, 245 - i * 7, 841 + i * 14, 266 - i * 7, '#d3ac75');
  tile(1099, 304, 123, 92, 3, '#637a6b', '#92866c', '#927457');
  tile(1099, 300, 120, 89, 1, '#86b9a0', '#628f86', '#628f86');
  tile(1099, 298, 113, 82, 1, '#fff0bf', '#fff0bf', '#fff0bf');
  tile(1099, 296, 109, 78, 1, '#74a698', '#74a698', '#74a698');
  line(1059, 315, 1138, 275, '#fff3c9', 2);
  oval(1099, 295, 15, 8, '#fff3c9');
  oval(1099, 295, 13, 6, '#74a698');
  for (const [x,y] of [[1045,269],[1152,321]]) {
    r(x, y-28, 3, 30, ink);
    line(x-8, y-29, x+8, y-37, '#373a54', 8);
    line(x-7, y-28, x+7, y-35, '#fff4cf', 5);
    oval(x, y-25, 5, 2, '#b9573d');
  }
  for (let j = 0; j < 5; j++) hedge(859 + j * 51, 45 + j * 25.5, 46, 9);
  instituto();
  for (const [x, y] of [[840,163],[1000,232],[1132,222]]) bench(x,y);
  for (const [x,y] of [[706,201],[789,310],[890,194],[1024,239],[1154,230]]) lamp(x,y);
  for (const pos of [[755,112,23],[804,123,18],[790,164,22,1],[831,196,16],[860,328,21],[910,359,23,1],
    [975,379,19],[1090,404,21],[1159,387,24],[1199,353,19],[1230,306,21],[1196,236,23,1],
    [1156,172,26],[1159,90,20],[1081,14,23],[998,-22,17,1]]) grove.push(pos);
  for(let i = 0; i < 9; i++) for(const y of [-65,455,517])
    grove.push([800+i*70, y+rand(i+y)*29, 22, i%3===0]);
}

function animarPatioNuevo() {
  for (const [x,y,c] of [[1071,297,'#e26f4c'],[1129,323,'#4e88b4']])
    pupil(x,y,c,round(sin(t*8+x)),x>1100);
  const p = (sin(t*2)+1)/2;
  balon(pistas[1], 1078 + 43 * p, 292 + 20 * p - 15 * Math.abs(sin(t * 4)));
  const f = (t*.12)%2;
  const avance = 1-Math.abs(1-f);
  pupil(862+74*avance, 273+37*avance, '#6955aa', round(sin(t*9)*2), f>1);
}
