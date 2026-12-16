'use strict';

// Oficina de atención al público y sala de máquinas. Coordenadas de los pies de cada mesa.
const planosSala = {
  oficina: [[104,164],[290,164],[478,164],[85,292],[274,292],[467,292]],
  guardia: [[137,175],[439,175],[87,300],[282,300],[475,300]],
};
let impresion = -10, armario = -1;

function construirSala() {
  const noche = escenario.id === 'guardia';
  const anterior = g;
  g = wall.getContext('2d');
  g.setTransform(1,0,0,1,180,200);
  const vertical = innerWidth < innerHeight;
  planosSala[escenario.id].forEach(([x,y], i) => {
    if (vertical) {
      x = 225 + i % 2 * 156;
      y = 131 + Math.floor(i / 2) * 127;
      if (i === 4 && noche) x = 302;
    }
    Object.assign(students[i], { x, y });
  });
  r(-180,-200,1000,720,noche ? '#121d38' : '#643b41');
  for (let fila = 0; fila < 28; fila++) {
    for (let col = -5; col < 23; col++) {
      const x = col * 48 + (fila % 2) * 24, y = 89 + fila * 17;
      r(x,y,47,16,noche ? ['#344565','#394b69','#304361'][(fila+col+6)%3] : ['#d99b6d','#e2ab76','#eeb77e'][(fila+col+6)%3]);
      r(x,y,47,1,noche ? '#5d7493' : '#ffcf96');
      if (noche) {
        for (const u of [2,43]) r(x+u,y+2,2,2,'#192c46');
        if ((col+fila)%5 === 0) for(let j=0;j<10;j++) r(x+5+j*4,y+5,2,7,'#16263d');
      } else {
        r(x+4,y+5,10+rand(col+fila)*25,1,'#c9866366');
        r(x+17,y+12,21,1,'#ffdea055');
      }
    }
  }
  if (noche) {
    for (const x of [25,303,595]) {
      r(x,86,18,434,'#14283d');
      r(x+2,86,2,434,'#5cccde');
      r(x+14,86,2,434,'#476690');
      for (let y=96;y<510;y+=9) r(x+6,y,6,3,'#334765');
    }
    for (let x=-150;x<810;x+=85) {
      r(x,-120,82,209,'#21304d');
      r(x+3,-110,76,197,'#405675');
      r(x+6,-109,70,194,'#121d35');
      for(let j=0;j<17;j++) {
        r(x+9,-85+j*10,64,8,'#324767');
        r(x+11,-84+j*10,45,5,'#182940');
      }
    }
    for(let i=0;i<5;i++){
      r(-160,-18+i*5,1000,4,'#0c182d');
      r(-160,-18+i*5,1000,2,['#ec7863','#5c9eac','#ffc36a','#7191ae','#41769e'][i]);
    }
    for (const x of [37,204,372,541]) {
      r(x,3,102,7,'#13223c');
      r(x+6,5,90,3,'#a4f5ff');
      poly('#6ce8ed18',x+6,8,x+96,8,x+132,153,x-39,153);
    }
  } else {
    r(-180,-185,1000,265,'#94c9bc');
    for(let x=-180;x<810;x+=12) r(x,-170,2,250,'#81b3aa');
    r(-180,68,1000,23,'#96544a');
    r(-180,68,1000,4,'#ffe5ad');
    r(-180,86,1000,5,'#573946');
    for (let i=0;i<3;i++) {
      const x=17+i*210;
      poly('#ffdf8a52',x,92,x+163,92,x+48,415,x-115,415);
      for(let k=0;k<4;k++) line(x+k*43,92,x+k*43-115,415,'#a95f5633',5);
    }
    for (const x of [-89,642]) {
      r(x,-10,84,108,'#583442');
      for(let j=0;j<4;j++) {
        r(x+3,-7+j*26,78,23,'#ac6150');
        r(x+31,-4+j*26,21,8,'#ffdc9b');
        r(x+33,7+j*26,16,3,ink);
      }
    }
  }
  g = anterior;
}

function ventanales() {
  for (let l=0;l<3;l++) {
    const x=14+l*211;
    at(x,0,()=>{
      r(-5,-70,195,139,'#693b46');
      r(-2,-66,189,131,'#ffd991');
      r(1,-64,183,126,'#87cfdd');
      for(let j=0;j<9;j++) r(1,5+j*6,183,6,['#9edce0','#b1e2db','#c9e7d6'][Math.floor(j/3)]);
      g.save();
      g.beginPath();
      g.rect(1,-64,183,126);
      g.clip();
      for(let j=0;j<4;j++){
        const a=((t*6+j*98-l*41)%340+340)%340-60;
        oval(a,8+j*4,24,4,'#fff5d5');
        oval(a+5,4+j*4,12,6,'#fff5d5');
      }
      for(let j=0;j<9;j++) {
        const h=12+round(rand(j+l*11)*24), a=j*24-8;
        r(a,53-h,23,h,'#b78573');
        r(a,51-h,23,3,'#934b46');
        r(a+3,54-h,16,h-1,'#ffcd90');
        for(let k=0;k<3;k++)r(a+4+5*k,57-h,3,6,'#4e7581');
      }
      for(let j=0;j<18;j++)oval(j*12,52,10,5+round(rand(l+j)*9),j%2?'#4b9374':'#7eb561');
      const bus=(t*43)%950-150-x;
      r(bus,40,83,20,'#b54645');
      r(bus,39,81,3,'#fff2bf');
      for(let j=0;j<7;j++)r(bus+3+j*11,43,9,8,'#35486c');
      r(bus,54,82,2,'#ffb35a');
      for(const rueda of [12,67])oval(bus+rueda,59,5,5,ink);
      g.restore();
      for(let j=0;j<5;j++){
        r(j*45, -63,5,126,'#83524b');
        r(j*45, -63,2,126,'#ffe8b7');
      }
      r(-6,61,198,5,'#fff0c1');
      r(-6,66,198,3,'#8e4b46');
      for(let j=0;j<3+round(blinds*9);j++) {
        r(-3,-8+j*5,190,4,'#c97e56');
        r(-3,-8+j*5,190,2,'#ffe0a2');
      }
    });
    hot(x,0,184,66,'window');
  }
  for(const x of [211,422]){
    r(x-1,-50,3,74,ink);
    for(let j=0;j<3;j++){
      const a=t*3+j*Math.PI*2/3;
      line(x,23,x+Math.cos(a)*32,23+sin(a)*8,'#703f42',4);
    }
    oval(x,25,7,5,'#ffd991');
  }
}

function impresora(x,y) {
  const avance = clamp((t-impresion)/1.8,0,1);
  at(x,y,()=>{
    oval(0,0,33,8,'#45293755');
    r(-24,-37,48,37,ink);
    r(-22,-35,44,32,'#b9bdbe');
    r(-20,-32,40,14,'#536582');
    r(-17,-29,20,5,'#85e7bf');
    r(12,-29,4,4,sin(t*6)>0?'#62ef9a':'#258f84');
    r(-16,-51,32,14,'#fff5cb');
    r(-17,-14,34,10,ink);
    const alto=round(14*avance);
    r(-14,-10,28,alto,'#fffbe6');
    for(let j=2;j<alto;j+=3)r(-11,-10+j,19,1,'#697c9d');
  });
  hot(x-25,y-52,51,58,'impresora');
}

function bastidores() {
  for(let i=0;i<9;i++){
    const x=20+i*75;
    for(let j=0;j<8;j++){
      const y=15+j*9;
      for(let k=0;k<4;k++)r(x+k*4,y,2,2,sin(t*5+i*7+k*9+j)>0?'#74ffbc':'#306974');
    }
  }
  for (const [i,x] of [7,265,565].entries()) {
    r(x,15,68,114,'#0a1427');
    r(x+3,18,62,107,'#506081');
    r(x+6,20,56,103,'#122138');
    for(let j=0;j<5;j++){
      r(x+8,23+10*j,52,8,'#345577');
      for(let k=0;k<11;k++) r(x+10+4*k,25+10*j,3,3,sin(t*6+i+j*5+k*8)>.4?'#71fcbe':'#152b4c');
    }
    for(let j=0;j<3;j++){
      const color=['#f69c4e','#40dace','#c670af'][j];
      for(let k=0;k<16;k++) r(x+15+j*7+k,31+j*10+sin(Math.PI*k/15)*12,2,3,color);
    }
    for(const u of [20,48]) ventilador(x+u,96,(i===armario?15:5)*(u===20?1:-1));
    r(x+8,116,52,2,i===armario?'#fff279':'#45d2fa');
    hot(x,15,68,114,'servidor',i);
  }
  for(let j=0;j<3;j++) {
    const x=33+j*285;
    r(x,90+(t*63+j*41)%260,3,12,'#b3ffff');
  }
}

function puestoGuardia(s,i) {
  const {x,y}=s;
  tile(x,y,54,85,0,'#15243888','#162438','#142339');
  for(const u of [-48,43]){
    r(x+u,y-44,9,49,'#0d1b32');
    r(x+u+2,y-39,3,42,'#4f7490');
  }
  tile(x,y-38,56,84,7,'#547996','#243852','#192c43');
  line(x-70,y-38,x-14,y-10,'#7ebcd0',2);
  line(x-14,y-10,x+68,y-51,saved(casos[i])?'#78ffac':'#57bcf2',2);
  tile(x+11,y-39,16,33,3,ink,ink,ink);
  for(let k=0;k<8;k++)line(x-8+k*4,y-35-k*2,x+2+k*4,y-30-k*2,'#88aabe',2);
  monitor(x-12,y-48,s,i);
  tile(x+30,y-64,17,20,18,'#7899ad','#344c6b','#26314d');
  for(let k=0;k<4;k++)r(x+18+k*3,y-59+k*1.5,2,2,sin(t*6+k+i)>0?'#69ffae':'#3e677a');
}

function dibujarSala(follow) {
  items=[];
  const noche=escenario.id==='guardia';
  blinds+=(blindGoal-blinds)*follow;
  if(noche) bastidores();
  else ventanales();
  const walk=teacherPath();
  const profe = innerWidth < innerHeight
    ? {...walk, x: 138, y: 170 + (walk.x-368)*1.5}
    : {...walk, x: noche ? 340+(walk.x-368)*.53 : 194+(walk.x-368)*.38, y:181};
  const capas=[[profe.y,()=>teacher(profe)]];
  if(!noche) {
    capas.push([228,()=>impresora(innerWidth < innerHeight ? 463 : 599,228)]);
    for(const x of [28,592]) capas.push([111,()=>{
      const edad=t-plantTime;
      plant(x,111,12,plantId===x && edad<1 ? sin(edad*25)*(1-edad)*6 : 0);
      hot(x-18,62,36,49,'plant',x);
    }]);
  }
  casos.forEach((n,i)=>{
    const s=students[i];
    s.roll+=(s.goal-s.roll)*follow;
    const {x,y}=s;
    capas.push([y,()=>{
      if(noche) puestoGuardia(s,i);
      else desk(x,y,i);
      hot(x-36,y-105,45,57,'monitor',i);
    }]);
    capas.push([y+22,()=>{
      const X=round(x+43+s.roll), Y=round(y+20+s.roll/2);
      person(s,i,X,Y);
      hot(X-22,Y-82,39,55,'student',i);
      hot(X+8,Y-59,24,57,'chair',i);
    }]);
  });
  capas.sort((a,b)=>a[0]-b[0]).forEach(([,pintar])=>pintar());
  if (!noche) {
    if (blinds > 0) r(-180,-200,1000,720,'rgba(39,30,58,' + blinds*.28 + ')');
    for(let i=0;i<45;i++){
      const x=rand(i+9)*640+sin(i+t*.4)*11, y=80+(rand(i)*260+t*5)%260;
      r(x,y,1,1,'#fffaafab');
    }
  }
  if(noche) {
    for(let k=0;k<22;k++)r(-180,350-k*5,1000,5,'rgba(9,19,51,'+(.34-k*.015)+')');
  }
  return profe;
}
