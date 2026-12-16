'use strict';

// Taller visto desde la pasarela. El bastidor de cada banco sigue su máquina.
const bancosTaller = [
  { x: 122, y: 233, color: '#ffac50', coat: ['#ff9970','#de593e','#9e3341'], hair: ['#241f37','#472b47','#704061','#ac6675'], long: true },
  null,
  { x: 478, y: 230, color: '#c4a0ff', coat: ['#b589ef','#765ac7','#513b90'], hair: ['#362239','#744631','#b97641','#edb567'], bun: true },
  { x: 297, y: 291, color: '#55e8d0', coat: ['#57d7b6','#219786','#15596e'], hair: ['#131a33','#232749','#3d4363','#666e95'], phones: true },
  { x: 170, y: 365, color: '#df9afa', coat: ['#df9afa','#9658bc','#563575'], hair: ['#1d2139','#343754','#626b91','#9ea6cf'], bun: true },
  { x: 405, y: 365, color: '#ffb56b', coat: ['#ffb56b','#d97542','#8e4050'], hair: ['#292038','#604052','#a76552','#e3a06b'], phones: true },
];

function situarBancos() {
  const vertical = innerWidth < innerHeight;
  const posiciones = vertical ? [[230,145],[310,145],[230,250],[310,250],[230,355],[310,355]] : bancosTaller.map((b) => b && [b.x,b.y]);
  posiciones.forEach((pos, i) => {
    if (pos) Object.assign(students[i], { x:pos[0], y:pos[1] });
  });
}

function construirTaller() {
  bancosTaller.forEach((b, i) => { if (b) Object.assign(students[i], b); });
  situarBancos();
  g = wall.getContext('2d');
  g.setTransform(1,0,0,1,180,200);
  r(-180,-200,1000,720,'#172337');
  // Suelo técnico elevado y juntas con tornillos.
  for (let y = 124; y < 520; y += 25) for (let x = -180; x < 820; x += 50) {
    r(x,y,49,24,rand(x+y) > .45 ? '#435875' : '#405372');
    r(x,y,49,1,'#667792');
    r(x+1,y+1,1,23,'#596b84');
    for (const k of [3,45]) r(x+k,y+3,2,1,'#263b56');
  }
  for (const x of [19, 597]) {
    r(x,127,11,410,'#25364a');
    for (let y = 130; y < 520; y+=6) r(x+1,y,9,3,'#51617a');
  }
  for (let x = -180; x < 820; x+=46) {
    r(x,-160,45,282,'#33485e');
    r(x+1,-160,2,282,'#465f71');
    r(x,113,45,9,'#263749');
  }
  // Canaletas y bajantes de cobre.
  for (const y of [2,12,22]) {
    r(-180,y,1000,8,'#122238');
    r(-180,y+1,1000,4,'#a26048');
    r(-180,y+1,1000,1,'#e8965e');
  }
  for (let x=-150; x<820; x+=64) {
    r(x,0,6,32,'#17253a');
    r(x+1,0,3,31,'#798995');
  }
  for (const x of [44,268,495]) {
    r(x,23,105,14,'#151f32');
    r(x+4,26,97,5,'#77c5c6');
    r(x+7,27,91,3,'#f1fff0');
    poly('#9ef9ff0e',x+6,32,x+99,32,x+145,167,x-37,167);
  }
  for (const x of [54,192,365,520]) {
    r(x,34,6,85,'#162338');
    r(x+1,34,2,85,'#a7865b');
  }
  // Panel perforado con herramientas, bobinas y cables colgados.
  for (const x of [108,435]) {
    r(x,46,99,69,'#1a283e');
    r(x+3,49,93,61,'#92644b');
    for (let i=0;i<15;i++) for(let j=0;j<10;j++) r(x+5+i*6,51+j*6,2,2,'#67453e');
    for (let i=0;i<3;i++) {
      const px=x+17+29*i, color=['#f5ae46','#32cfc0','#fd7461'][i];
      oval(px,73,12,15,'#452e37');
      oval(px,71,11,14,color);
      oval(px,71,8,11,'#66463d');
      oval(px,71,7,10,color);
      oval(px,71,5,8,'#92644b');
      line(px+9,78,px+9,94,color,2);
      r(px+8,93,4,5,'#eadcbd');
      r(px-2,54,4,6,'#28334a');
    }
    r(x-1,107,101,5,'#f7ad5a');
    for(let i=0;i<6;i++) r(x+4+i*15,101,12,6,i%2 ? '#4d767c' : '#2c455d');
  }
  // Ventana del cuarto de comunicaciones.
  r(226,38,190,85,'#11192e');
  r(230,41,182,77,'#253752');
  for(let i=0;i<6;i++) {
    const x=234+i*30;
    r(x,44,26,74,'#101e35');
    for(let j=0;j<9;j++) {
      r(x+2,46+j*8,22,6,'#384b64');
      r(x+4,47+j*8,10,3,'#1b243e');
      r(x+16,48+j*8,3,1,'#94dcb9');
    }
  }
  for (const x of [235,310,384]) poly('#a0d8ff18',x,43,x+17,43,x-16,116,x-33,116);
  for (const x of [225,286,351,413]) r(x,38,4,84,'#576d80');
  r(225,118,193,6,'#90aab0');
  // Franjas de seguridad y guías de los tres bancos.
  for (const y of (innerWidth < innerHeight ? [122,422] : [141,351])) {
    r(38,y,554,7,'#18243a');
    for(let x=39;x<582;x+=13) line(x,y+5,x+5,y,'#eda54a',3);
  }
  for (const b of students) if (b.color) {
    r(b.x-65,b.y-28,142,63,'#1c344b');
    r(b.x-62,b.y-26,136,59,'#2c4256');
    r(b.x-62,b.y+30,136,2,b.color);
    for(let j=0;j<4;j++) r(b.x-57+j*7,b.y+24,4,2,b.color);
  }
  g = surface.getContext('2d');
}

function ventilador(x,y,velocidad) {
  oval(x,y,13,13,'#0e1a2e');
  oval(x,y,11,11,'#374f66');
  for (let i=0;i<4;i++) {
    const a=t*velocidad+i*Math.PI/2;
    const px=x+sin(a)*7, py=y+Math.cos(a)*7;
    line(x,y,px,py,'#71969d',3);
    oval(px,py,3,3,'#81a6ab');
  }
  oval(x,y,4,4,'#1d334a');
  r(x-1,y-1,3,3,'#fda955');
}

function bancoTecnico(s,i,estado) {
  const { x,y,color } = s;
  at(x,y,() => {
    r(-62,-46,128,45,'#182436');
    r(-58,-35,31,34,'#51627b');
    for(let j=0;j<3;j++) {
      r(-56,-32+j*10,27,8,'#314760');
      r(-48,-31+j*10,11,2,'#84909b');
    }
    r(-23,-34,73,34,'#283d54');
    r(55,-34,6,34,'#6c8490');
    poly('#16273e',-68,-39,-53,-69,76,-69,63,-39);
    poly('#89a8ae',-67,-41,-53,-67,74,-67,62,-41);
    r(-68,-41,131,5,'#576e82');
    r(-68,-41,131,2,'#ced4c6');
    r(-66,-37,30,3,color);
    r(-52,-79,19,25,'#25364b');
    for (let j=0;j<4;j++) r(-49,-75+j*4,12,2,'#526976');
    r(-48,-59,3,2,estado ? '#67fdb7' : '#f67554');
    r(-29,-54,36,6,'#1c3045');
    r(-16,-63,9,11,'#334054');
    r(-37,-96,55,37,ink);
    r(-34,-93,49,30,'#10273a');
    r(-34,-93,49,4,color);
    for (let j=0;j<5;j++) {
      r(-31,-85+j*4,6,1,'#e6b365');
      r(-22,-85+j*4,7+((j*7+i)%24),1,j%2 ? '#84c0d0' : '#b0d5c9');
    }
    if (sin(t*6)>0) r(-12,-68,4,2,color);
    r(-11,-45,37,8,'#243047');
    for(let k=0;k<8;k++) for(let j=0;j<2;j++) r(-9+k*4,-44+j*3,3,2,'#a3b1b8');
    oval(32,-48,4,3,'#25374b');
    r(42,-67,22,12,'#273b50');
    r(43,-66,20,3,'#afc2c0');
    for(let k=0;k<4;k++) r(44+k*5,-60,3,2,sin(t*7+k)>0 && estado?'#6cfdad':'#cd8957');
  });
  hot(x-37,y-96,55,37,'monitor',i);
}

function dibujarTaller(follow) {
  items=[];
  for (const x of [41,554]) {
    r(x,43,47,94,'#111c31');
    r(x+3,47,41,85,'#42566b');
    r(x+6,49,35,81,'#24394e');
    ventilador(x+23,68,6);
    ventilador(x+23,98,-5);
    for (let j=0;j<6;j++) r(x+9+j*5,119,3,4,sin(t*4+j)>0?'#64ecc1':'#528b92');
    hot(x,43,47,94,'rack');
  }
  hot(226,38,190,86,'board');
  for (let j=0;j<6;j++) for(let k=0;k<9;k++)
    r(255+30*j,48+8*k,2,2,sin(t*5+k*7+j*3)>.1?'#98ffd0':'#42697a');
  const walk = teacherPath();
  const vertical = innerWidth < innerHeight;
  const profeTaller = vertical
    ? { ...walk, x: 208, y: 185 + (walk.x-368)*1.6 }
    : { ...walk, x:271+(walk.x-368)*1.04, y:153 };
  for (const [j,alumno] of casos.entries()) {
    const s=students[alumno.puesto];
    const maquina=part(j).maquina;
    const ok=maquina ? redTaller.aplicable(maquina).nombres : alumno.inicial==='auto';
    const X=vertical ? 226+j*4 : 257+j*62;
    const Y=vertical ? s.y-70 : 163+j*8;
    const ruta=[[X,119],[X,Y],[s.x-54,Y],[s.x-54,s.y-4]];
    for (let n=1;n<ruta.length;n++) {
      const [x,y]=ruta[n-1], [xx,yy]=ruta[n];
      line(x,y,xx,yy,'#17293d',5);
      line(x+1,y+1,xx+1,yy+1,s.color,2);
      const p=((t*1.6+j)%3)-n+1;
      if (ok && p>=0 && p<1) r(x+(xx-x)*p,y+(yy-y)*p,4,4,'#fffada');
    }
    r(X-2,116,8,5,ok?'#73f6b9':'#ffaf55');
  }
  teacher(profeTaller);
  for(const alumno of [...casos].sort((a,b) => students[a.puesto].y - students[b.puesto].y)) {
    const i=alumno.puesto,s=students[i];
    s.roll+=(s.goal-s.roll)*follow;
    const m=part(casoEnPuesto.get(i)).maquina;
    bancoTecnico(s,i,m ? redTaller.aplicable(m).nombres : alumno.inicial==='auto');
    const x=round(s.x+42+s.roll), y=round(s.y+18+s.roll*.5);
    person(s,i,x,y);
    hot(x-22,y-82,39,55,'student',i);
    hot(x+8,y-59,24,57,'chair',i);
  }
  return profeTaller;
}
