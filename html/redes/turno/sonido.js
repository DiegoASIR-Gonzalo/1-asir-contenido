'use strict';

// SONIDO · secuenciador Web Audio. Ritmo a corcheas, acordes y melodía original.
let ac,
  master,
  musicBus,
  fxBus,
  beat = 0,
  when = 0,
  music = juego.music ?? true,
  effects = juego.effects ?? true;
function tone(bus, midi, start, duration, volume, type = 'triangle') {
  const o = ac.createOscillator(),
    v = ac.createGain();
  o.type = type;
  o.frequency.value = 440 * 2 ** ((midi - 69) / 12);
  v.gain.setValueAtTime(0.0001, start);
  v.gain.exponentialRampToValueAtTime(volume, start + 0.012);
  v.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  o.connect(v).connect(bus);
  o.start(start);
  o.stop(start + duration + 0.01);
}
function noise(start, duration, vol, hz) {
  const buffer = ac.createBuffer(1, Math.ceil(ac.sampleRate * duration), ac.sampleRate),
    samples = buffer.getChannelData(0);
  for (let i = 0; i < samples.length; i++)
    samples[i] = (Math.random() * 2 - 1) * (1 - i / samples.length) ** 3 * vol;
  const src = ac.createBufferSource(),
    f = ac.createBiquadFilter();
  f.type = 'lowpass';
  f.frequency.value = hz;
  src.buffer = buffer;
  src.connect(f).connect(fxBus);
  src.start(start);
}
const chords = [
  [50, 57, 61, 64],
  [49, 56, 59, 64],
  [47, 54, 57, 62],
  [45, 52, 55, 61],
  [43, 50, 54, 59],
  [42, 49, 52, 57],
  [40, 47, 50, 55],
  [45, 52, 59, 61],
];
const melody = [
  78, 0, 76, 73, 0, 69, 0, 0, 0, 68, 71, 76, 0, 73, 0, 0, 74, 0, 73, 0, 69, 0, 66, 0, 0, 0, 64, 69, 71, 0, 0,
  0, 71, 0, 74, 78, 0, 0, 76, 0, 73, 0, 69, 0, 0, 66, 0, 0, 67, 0, 0, 71, 0, 74, 0, 76, 0, 73, 0, 71, 69, 0,
  0, 0,
];
function pulsoTaller(n) {
  const bajo = [40, 43, 38, 45][Math.floor(n / 8) % 4];
  const paso = n % 8;
  if ([0, 3, 6].includes(paso)) tone(musicBus, bajo, when, .48, .105, 'sine');
  if (paso % 2 === 0) noise(when, .075, .027, 1700);
  const nota = [12, 19, 24, 27, 24, 19, 15, 19][(n + Math.floor(n / 16)) % 8];
  if (paso !== 4) tone(musicBus, bajo + nota, when, .51, .025, 'triangle');
  if (paso === 1) tone(musicBus, bajo + 31, when, 1.05, .016, 'sine');
}
function musicaDiagnostico(n, noche) {
  const paso = n % 8;
  const compas = Math.floor(n / 8) % 4;
  if (noche) {
    const bajo = [38, 34, 41, 36][compas];
    if (paso === 0 || paso === 5) tone(musicBus, bajo, when, 1.65, .12, 'sine');
    if (paso % 2 === 0) tone(musicBus, bajo + [19, 26, 31, 24][paso / 2], when, .92, .033);
    if (paso === 3) tone(musicBus, bajo + 36, when, 1.12, .022, 'sine');
  } else {
    const acorde = [[48, 64, 67, 71], [45, 60, 64, 67], [41, 60, 64, 69], [43, 59, 62, 69]][compas];
    if (paso === 0 || paso === 4) tone(musicBus, acorde[0], when, .67, .11, 'sine');
    if ([1, 3, 6].includes(paso)) {
      acorde.slice(1).forEach((nota, i) => tone(musicBus, nota, when + .026 * i, .36, .034));
    }
    const nota = [76, 0, 79, 0, 74, 72, 0, 0][(paso + compas * 2) % 8];
    if (nota) tone(musicBus, nota, when, .42, .038, 'sine');
  }
}
// El tren y el puerto comparten el motivo. El turno nocturno baja de octava.
function musicaCiudad(n) {
  const nocturno = escenario.id === 'vecinos' && phase === 'tablero';
  const bajo = [50, 45, 47, 43][Math.floor(n/8)%4];
  const k = n%8;
  if (k === 0 || k === 5) tone(musicBus, bajo-12, when, 1.1, .12, 'sine');
  if (k === 2 || k === 6) {
    for (const [i, salto] of [7,14,19].entries()) tone(musicBus, bajo+salto, when+i*.035, .56, .035);
  }
  const nota = [74,0,76,78,0,81,0,0, 76,0,0,73,71,0,69,0, 71,0,74,0,78,0,81,83, 81,0,78,76,0,74,0,0][n%32];
  if (nota) tone(musicBus, nota-(nocturno?12:0), when, nocturno ? .82 : .4, .048, 'sine');
  if (!nocturno && k%2) noise(when,.04,.027,3500);
}
function schedule() {
  if (!ac || ac.state !== 'running') return;
  if (when < ac.currentTime) when = ac.currentTime + 0.04;
  while (when < ac.currentTime + 0.19) {
    if (enCiudad) {
      musicaCiudad(beat++);
      when += escenario.id === 'vecinos' && phase === 'tablero' ? .34 : .258;
      continue;
    }
    if (escenario.diagnostico && phase !== 'map') {
      const noche = escenario.id === 'guardia';
      musicaDiagnostico(beat++, noche);
      when += noche ? .36 : .245;
      continue;
    }
    if (escenario.id === 'taller' && phase !== 'map') {
      pulsoTaller(beat++);
      when += .278;
      continue;
    }
    const n = beat % 64,
      chord = chords[Math.floor(n / 8)],
      k = n % 8;
    if (k === 0 || k === 5) tone(musicBus, chord[0] - 12, when, 1.35, 0.14, 'sine');
    if (k === 0 || k === 3) chord.slice(1).forEach((m, j) => tone(musicBus, m, when + 0.035 * j, 1.5, 0.04));
    if (melody[n]) {
      tone(musicBus, melody[n], when, 0.74, 0.042);
      tone(musicBus, melody[n] + 12, when, 0.24, 0.011, 'sine');
      tone(musicBus, melody[n], when + 0.34, 0.5, 0.009);
    }
    if (beat % 19 === 8) for (let j = 0; j < 4; j++) noise(when + j * 0.096, 0.045, 0.04, 1300);
    beat++;
    when += 0.345;
  }
}
function volumes() {
  if (!ac) return;
  musicBus.gain.setTargetAtTime(sound && music ? (phase === 'pc' ? 0.38 : 0.77) : 0, ac.currentTime, 0.12);
  fxBus.gain.setTargetAtTime(sound && effects ? 0.75 : 0, ac.currentTime, 0.025);
}
function audioStart() {
  if (!ac && window.AudioContext) {
    ac = new AudioContext();
    master = ac.createGain();
    master.gain.value = 0.65;
    master.connect(ac.destination);
    musicBus = ac.createGain();
    fxBus = ac.createGain();
    musicBus.connect(master);
    fxBus.connect(master);
    sound = true;
    audioUI();
    setInterval(schedule, 90);
  }
  if (ac?.state === 'suspended') ac.resume();
}
function fx(key) {
  if (!ac || !effects || !sound) return;
  const time = ac.currentTime;
  if (key === 'campanaTren') {
    for (const [j,nota] of [86,93].entries()) {
      tone(fxBus,nota,time+j*.12,.58,.063,'sine');
      tone(fxBus,nota+12,time+j*.12,.21,.012,'sine');
    }
    return;
  }
  if (key === 'silbatoTren') {
    // Dos notas de aire con una breve subida de tono.
    for(const [offset,duracion] of [[0,.12],[.16,.33]]) {
      const cuando=time+offset;
      const voz=ac.createOscillator(), volumen=ac.createGain();
      voz.frequency.setValueAtTime(1160,cuando);
      voz.frequency.linearRampToValueAtTime(1540,cuando+.047);
      voz.frequency.linearRampToValueAtTime(1420,cuando+duracion);
      volumen.gain.setValueAtTime(.0001,cuando);
      volumen.gain.linearRampToValueAtTime(.068,cuando+.018);
      volumen.gain.exponentialRampToValueAtTime(.0001,cuando+duracion);
      voz.connect(volumen).connect(fxBus);
      voz.start(cuando);
      voz.stop(cuando+duracion);
      noise(cuando,duracion,.033,2600);
    }
    return;
  }
  if (key === 'puertasTren') {
    noise(time,.24,.14,1400);
    noise(time+.23,.07,.17,580);
    tone(fxBus,47,time+.23,.12,.085);
    return;
  }
  if (key === 'marchaTren') {
    for (const d of [0,.23,.4,.54,.66,.77]) {
      noise(time+d,.07,.09,950);
      tone(fxBus,38+d*12,time+d,.14,.065);
    }
    return;
  }
  if (key === 'agua') {
    for (let i = 0; i < 10; i++) noise(time + i * .12, .23, .09, 1900 + i * 260);
    return;
  }
  if (key === 'canasta') {
    tone(fxBus, 43, time, .15, .16);
    noise(time + .84, .19, .16, 4500);
    tone(fxBus, 39, time + 1.15, .13, .16);
    return;
  }
  if (key === 'key' || key === 'click') {
    noise(time, 0.055, 0.28, 2900);
    tone(fxBus, 49, time, 0.06, 0.12);
    return;
  }
  if (['leaves', 'slide', 'blind'].includes(key)) {
    for (let i = 0; i < 6; i++) noise(time + i * 0.045, 0.1, 0.13, key === 'leaves' ? 3400 : 950);
    return;
  }
  const seq = {
    talk: [75, 79],
    tren: [62, 69, 74, 81],
    barco: [43, 43, 50],
    next: [69, 76],
    ok: [71, 76, 80],
    finish: [62, 66, 69, 74, 78, 81],
    bad: [55, 50],
    open: [64, 71, 76],
    patio: [76, 71, 64],
    boot: [51, 56, 68, 75],
    letter: [69 + Math.floor(Math.random() * 5)],
  }[key];
  seq.forEach((n, j) =>
    tone(
      fxBus,
      n,
      time + j * (key === 'finish' ? 0.12 : 0.07),
      key === 'letter' ? 0.052 : 0.29,
      key === 'letter' ? 0.019 : 0.085,
    ),
  );
}
function audioUI() {
  $('sound').innerHTML = icon(sound ? 'audio' : 'mute');
  $('exAudio').innerHTML = $('sound').innerHTML;
  $('exAudio').setAttribute('aria-label',sound ? 'Silenciar' : 'Activar sonido');
  $('sound').title = sound ? 'Silenciar' : 'Activar sonido';
  $('sound').setAttribute('aria-label', $('sound').title);
  $('music').textContent = 'Música · ' + (music ? 'Sí' : 'No');
  $('effects').textContent = 'Efectos · ' + (effects ? 'Sí' : 'No');
  volumes();
}
function unlock(e) {
  if (!ac && !e.target.closest('#sound, #exAudio')) audioStart();
}
document.addEventListener('pointerdown', unlock);
document.addEventListener('keydown', unlock);
$('sound').onclick = () => {
  if (!ac) audioStart();
  else sound = !sound;
  audioUI();
  fx('talk');
};
$('music').onclick = () => {
  music = !music;
  if (music) sound = true;
  audioUI();
};
$('effects').onclick = () => {
  effects = !effects;
  if (effects) sound = true;
  audioUI();
  fx('click');
};
document.addEventListener('visibilitychange', () => {
  if (!ac) return;
  if (document.hidden) ac.suspend();
  else ac.resume();
});

// Sonido espacial discreto durante la exploración, nunca mientras se lee la terminal.
setInterval(() => {
  if (!ac || !sound || !effects || document.hidden || menu.open || sheet.open || phase !== 'lobby') return;
  const time = ac.currentTime;
  if (Math.random() < 0.25) {
    noise(time, 0.32, 0.022, 540);
    return;
  }
  for (let i = 0; i < 4; i++) noise(time + i * 0.11, 0.045, 0.045, 1600 + i * 270);
}, 4600);
