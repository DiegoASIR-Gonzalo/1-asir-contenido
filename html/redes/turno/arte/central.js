'use strict';

// 432 × 200 píxeles lógicos. Los mandos HTML siguen las coordenadas del dibujo.
function animarTablero() {
  if (pulsoRed && (quiet || t-pulsoRed.inicio>=pulsoRed.duracion)) resolverPulso();
  const anterior=g;
  g=$('redPixel').getContext('2d');
  const p=pulsoRed, f=p ? clamp((t-p.inicio)/p.duracion,0,1) : 0;
  g.save();
  if(p && !p.acierto && f>.65) g.translate(round(sin(50*f)*2),0);
  if(esMuelle()) dibujarRutas(p,f);
  else dibujarArmario(p,f);
  g.restore();
  g=anterior;
}
function sobreRed(x,y,color) {
  at(x,y,()=>{
    oval(0,7,10,2,'#19193266');
    r(-9,-7,19,14,ink);r(-7,-5,15,10,color);
    for(const d of [-1,1]) line(d*7,-5,0,0,'#a65040');
    r(-1,0,3,2,'#fc684b');
  });
}
function centralita(x,y,antena,c) {
  at(x,y,()=>{
    oval(0,4,30,6,'#161c39aa');
    r(-23,-24,47,30,ink);r(-21,-22,43,26,'#ce6d5f');
    r(9,-22,12,26,'#854358');r(-25,-26,51,6,ink);r(-23,-26,47,3,'#ffb462');
    for(let i=0;i<4;i++) {r(-19+i*10,-16,8,10,ink);r(-18+i*10,-15,6,6,c);}
    r(-6,-5,12,11,ink);r(-4,-3,8,8,'#6995a8');
    if(antena) {
      for(const d of [-1,1]) line(0,-62,d*9,-28,ink,2);
      for(let j=0;j<4;j++) line(-2*j,-56+j*7,2*j+2,-49+j*7,'#ef785d',2);
      r(-11,-43,23,4,ink);r(-10,-42,21,2,'#ffd267');
      if(sin(t*4)>0) oval(0,-62,5,5,'#ff88664d');
      r(-1,-64,4,4,'#ffffaa');
    } else {
      r(-12,-34,19,8,ink);r(-10,-33,15,6,'#6a7194');
      r(11,-38,3,12,ink);r(7,-37,11,2,ink);
    }
  });
}
function dibujarRutas(p,f) {
  const crepusculo=['#684176','#8b4c7a','#b65776','#de716d','#fc945f','#ffb764','#ffcd85'];
  r(-4,0,440,200,ink);
  for(const [i,c] of crepusculo.entries()) r(0,i*12,432,13,c);
  oval(284,55,33,33,'#ffb969');oval(284,55,27,27,'#ffe8a0');
  for(let i=0;i<21;i++) {
    const x=(rand(i)*510+t*2)%510-72,y=3+rand(i+9)*57;
    r(x,y,28,2,'#ffd19788');r(x+6,y-2,12,2,'#ffca9788');
  }
  for(let j=0;j<2;j++) for(let i=0;i<31;i++) {
    const y=round(30+18*j+rand(i*3+j)*46),x=i*15-4;
    r(x,y,16,104-y,j?'#4c4167':'#9e5374');
    r(x+4,y-5,8,6,j?'#4c4167':'#9e5374');
    for(let k=0;k<15;k++) if(rand(k*5+i)>.52 && y+5+Math.floor(k/3)*6<98)
      r(x+3+k%3*4,y+4+Math.floor(k/3)*6,2,3,'#ffca82');
  }
  r(0,99,432,101,'#31507a');
  for(let i=0;i<440;i++) {
    const x=rand(i)*432+sin(t+i)*4;
    r(x,100+rand(i+50)*99,2+rand(i+7)*14,1,Math.abs(x-280)<24?'#ffb876aa':'#5e93a38e');
  }
  // Puente colgante y cercanías del fondo.
  for(const x of [68,229,390]) {
    r(x,48,5,92,'#373158');r(x,46,2,88,'#ca7680');
    for(let k=0;k<160;k++) {
      const y=48+sin(k*Math.PI/160)*41;
      r(x+k,y,2,2,'#433156');
      if(k%12===0) r(x+k,y,1,97-y,'#493960');
    }
  }
  r(0,96,432,4,'#282846');
  at((t*26)%560-20,94,()=>{g.scale(.48,.48);tranvia(0,0);});
  if (caso.tramos) {
    dibujarTraduccion(p,f);
    return;
  }
  for(let i=0;i<3;i++) {
    const y=tomaY(i);
    r(323,y+13,109,14,ink);r(323,y+12,109,5,'#b46262');
    for(let x=328;x<430;x+=18) r(x,y+20,10,4,'#534969');
    centralita(348,y+8,false,['#73f6cd','#ffe089','#f89cbc'][i]);
  }
  poly('#191c39',0,136,157,136,208,200,0,200);
  r(0,135,160,6,'#955b71');
  for(let x=0;x<165;x+=12) r(x,143,6,3,'#534168');
  centralita(47,131,true,'#ffca70');
  const ys=[45,100,155];

  const destino=p ? (p.a.tipo==='ruta'?p.i:1) : -1;
  for(let i=0;i<3;i++) {
    const y=ys[i], activa=destino===i;
    const c=activa ? p.acierto?'#95ffbb':'#ff735f' : ['#64e7e7','#ffd877','#f193c4'][i];
    for(const [w,color] of [[7,ink],[3,c]]) {
      const o=Math.floor(w/2);
      line(155-o,100-o,211-o,100-o,color,w);
      line(211-o,100-o,269-o,y-o,color,w);
      line(269-o,y-o,319-o,y-o,color,w);
    }
    for(let j=0;j<4;j++) {
      const u=(t*.38+j*.25)%1;
      r(212+u*107,99+clamp(u*107/58,0,1)*(y-100),3,2,'#fffed0');
    }
  }
  line(65,97,135,97,ink,7);line(65,99,137,99,'#fcf389',3);
  at(147,100,()=>{
    r(-22,-17,44,35,ink);r(-19,-14,38,28,'#42678a');
    r(-15,-10,30,19,ink);
    for(let j=0;j<3;j++) {
      r(-12,-7+j*5,16,2,'#80a2bb');r(7,-7+j*5,4,2,sin(t*4+j)>0?'#62ffd3':'#55818a');
    }
    r(-16,-28,2,11,ink);r(14,-28,2,11,ink);
  });
  const recorrido=p?f:0;
  const u=recorrido;
  const x=80+239*u,y=100+(ys[destino]===undefined?0:ys[destino]-100)*clamp((x-211)/58,0,1);
  if(p) for(let j=0;j<6;j++) r(x-12-j*4,y+sin(t*22+j)*4,3,2,'#fff1c7');
  sobreRed(x,y+(p?0:sin(t*3)*2),p&&!p.acierto?'#ff745d':'#fff0bd');
  // Caseta del operador en primer plano.
  r(0,170,152,30,'#17192e');r(0,171,150,3,'#a66061');
  for(let j=0;j<3;j++) {
    const x=j*45+5;
    r(x,151,38,23,ink);r(x+2,153,34,18,'#2c5069');
    for(let i=0;i<7;i++) r(x+5+i*4,167,2,-3-round((sin(t*3+i+j)+1)*5),j===1?'#ffc265':'#67edc8');
    r(x+16,174,6,5,'#645679');
  }
  pupil(152,188,'#f58947',0,true);
  for(let i=0;i<5;i++) {
    const x=202+i*46;
    r(x,189,37,5,ink);r(x+1,190,35,2,saved(casos[i])?'#78f3cd':i===index?'#ffce68':'#78617b');
  }
}
// Los dos casos de NAT cambian el plano de destinos por una cadena de saltos.
function dibujarTraduccion(p,f) {
  const fila=p?.fila??part().hechos.length;
  const vuelta=caso.id==='aduana' && fila===2;
  for(let j=0;j<3;j++) {
    const x=58+j*158;
    for(const d of [-1,1]) {
      r(x+d*20,112,6,46,'#232345');
      r(x+d*20,115,2,42,'#8b6078');
    }
    r(x-39,110,78,8,ink);r(x-38,110,76,3,'#ec936c');
    centralita(x,106,j===1,['#96e7e9','#ffba64','#92e9b9'][j]);
    if(j<2) {
      r(x+25,95,108,9,ink);
      r(x+25,98,108,3,'#ffc056');
      for(let k=0;k<4;k++) {
        const xx=(t*31+k*27)%108;
        r(x+25+(vuelta?107-xx:xx),98,3,3,'#fffbb0');
      }
    }
  }
  const inicio=58+Math.min(fila,2)*158;
  const fin=vuelta?58:Math.min(inicio+158,374);
  const x=inicio+(fin-inicio)*(p?.acierto?clamp((f-.32)/.68,0,1):0);
  sobreRed(x,78-17*sin(Math.PI*f)+sin(t*3)*2,p&&!p.acierto?'#ff8266':'#fff2bb');
  if(p?.a.tipo==='sello') {
    const y=50-Math.abs(f-.28)*75;
    r(inicio-6,y,13,22,ink);r(inicio-4,y,9,20,'#df7954');
    r(inicio-17,y+18,35,9,ink);r(inicio-15,y+20,31,5,p.acierto?'#67edc8':'#ff745d');
  }
}
function latiguillo(fila,x,y,color) {
  const y0=tomaY(fila);
  for(const [w,c] of [[7,ink],[4,color],[1,'#ffffffaa']]) {
    for(let k=0;k<=155;k++) {
      const v=k/155;
      const X=76+(x-76)*v;
      const Y=y0+(y-y0)*v*v*(3-2*v)+sin(v*Math.PI)*(12+fila*5);
      r(X-2,Y-(w===1?2:Math.floor(w/2)),w,w,c);
    }
  }
  r(x-7,y-5,15,11,ink);r(x-6,y-3,11,7,color);r(x-1,y-2,5,3,'#fff6b8');
}
function dibujarArmario(p,f) {
  r(-4,0,440,200,'#151931');
  for(let x=0;x<432;x+=16) {
    r(x,0,14,200,'#262944');
    for(let y=0;y<200;y+=8) r(x+5,y,4,3,'#181e32');
  }
  // Al otro lado de la ventana se ven las grúas del puerto de noche.
  r(100,5,232,115,ink);r(104,9,224,105,'#263961');
  for(let i=0;i<62;i++) r(105+rand(i)*219,10+rand(i*4)*47,1,1,'#93b7ca');
  oval(274,33,15,15,'#ffedbc');oval(280,29,14,14,'#263961');
  for(let i=0;i<24;i++) {
    const y=56+rand(i)*30;
    r(104+i*9,y,10,99-y,'#171f3e');
    for(let j=0;j<4;j++) r(106+i*9,y+j*4,3,1,rand(i+j)>.5?'#edb863':'#78a3bd');
  }
  for(const x of [164,221]) {
    r(x,25,5,67,'#141932');r(x-17,34,65,4,'#141932');
    line(x,22,x+43,34,ink,2);line(x,22,x-16,34,ink);
    const y=53+sin(t*1.6+x)*9;
    r(x+33,38,1,y-38,ink);r(x+28,y,12,5,'#bf795f');
    r(x,22,3,2,sin(t*4)>0?'#ff7b5e':'#8c4961');
  }
  for(let j=0;j<48;j++) {
    const y=(rand(j)*105+t*65)%100+10;
    line(112+rand(j+4)*210,y,109+rand(j+4)*210,y+4,'#80b0cb77');
  }
  for(let x=107;x<320;x+=71) r(x,9,4,105,ink);
  r(104,92,224,21,'#2b5674');
  for(let j=0;j<35;j++) r(108+rand(j)*210,93+rand(j+56)*19,4+sin(t+j)*3,1,'#86c2bf');
  r(98,116,237,8,'#646080');r(98,120,237,7,ink);
  for(const x of [113,229]) {
    r(x,130,93,57,ink);r(x+3,133,87,51,'#424865');
    for(let j=0;j<3;j++) {
      r(x+7,138+j*15,79,11,ink);
      for(let k=0;k<8;k++) {
        r(x+10+k*9,141+j*15,6,5,'#3b4568');
        r(x+10+k*9,141+j*15,2,2,sin(t*4+j+k*2)>.35?'#61eabb':'#946953');
      }
    }
  }
  for(const x of [9,338]) {
    r(x,4,85,191,ink);r(x+3,7,79,185,'#495573');r(x+5,9,75,3,'#8397ad');
    for(const j of [0,1,2]) {
      const y=tomaY(j);
      r(x+6,y-24,73,49,ink);r(x+8,y-22,69,44,'#293551');
      r(x+9,y-21,67,2,'#697995');
      for(const k of [12,69]) for(const dir of [-1,1]) r(x+k,y+dir*16,3,2,'#9b9fb1');
      for(let i=0;i<4;i++) {
        r(x+24+i*9,y-15,6,3,sin(t*3+i+j)>.3?'#7cd6cb':'#1c1d37');
        r(x+21+i*10,y+13,8,3,ink);
      }
      const xx=x===9?76:355;
      r(xx-9,y-8,18,16,ink);r(xx-6,y-6,12,12,'#9396a3');r(xx-5,y-5,10,9,ink);
      for(let k=0;k<4;k++)r(xx-4+k*2,y+2,1,3,'#ffd176');
      const cx=x===9?x+25:x+57;
      for(let k=0;k<5;k++) r(cx-8+k*4,y-5,2,11,'#141935');
    }
  }
  const colores=['#ffae46','#73f2d8','#df92ff'];
  for(const [i,destino] of part().hechos.entries()) {
    if(caso.acciones[i].tipo==='cable' && p?.fila!==i) latiguillo(i,355,tomaY(destino),colores[i]);
  }
  if(puntaRed) latiguillo(part().hechos.length,puntaRed.x,puntaRed.y,colores[part().hechos.length]);
  else if(p?.a.tipo==='cable') {
    latiguillo(p.fila,355,tomaY(p.i),p.acierto?colores[p.fila]:'#ff6465');
    oval(355,tomaY(p.i),round(4+f*10),round(4+f*10),p.acierto?'#75ffb955':'#ff634055');
  } else if(!siguienteOrden() && tareaRed()?.tipo==='cable') {
    const fila=part().hechos.length;
    latiguillo(fila,113+sin(t*3)*4,tomaY(fila)+3,colores[fila]);
  }
  r(99,187,234,13,'#683f54');r(99,187,234,3,'#e19766');
  // Taza humeante y destornillador.
  r(199,172,11,14,'#eaa26a');r(207,175,7,8,'#eaa26a');r(210,177,2,4,ink);
  for(let i=0;i<10;i++)r(204+sin(i*.7+t*4)*2,169-i,2,1,'#ffffff88');
  r(236,191,43,2,'#abb8c0');r(266,189,21,6,'#d8524e');
}
