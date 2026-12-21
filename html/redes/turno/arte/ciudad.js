'use strict';

// Mundo 2. El muelle y sus edificios se hornean una vez. El cielo, la vía,
// el agua y los vehículos se mueven en planos independientes.
let bocina = -5;
function construirCiudad() {
  const antes = g;
  terrain.width = 1600;
  terrain.height = 340;
  g = terrain.getContext('2d');
  g.translate(200, 80);
  const fachada = (x, y, w, h, cara, lateral, luz, paso = 10) => {
    r(x-2,y-2,w+4,h+2,ink);
    r(x,y,w,h,cara);
    r(x+w-14,y,14,h,lateral);
    r(x,y,w,3,'#ffdea2');
    for (let j = 8; j < h-10; j += paso + 3) {
      r(x+4,y+j,w-8,paso-1,'#302948');
      for (let k=6; k < w-8; k+=9) {
        const c = rand(x+k+j*3) > .42 ? luz : '#6e6185';
        r(x+k,y+j+1,6,paso-4,c);
        r(x+k,y+j+1,6,2,'#ffffff50');
      }
    }
    for (let i=0;i<3;i++) r(x+w-12+i*4,y+4,2,h-4,'#312c53');
  };
  // Bloques del paseo, con azoteas, toldos, chimeneas y escaleras.
  for (let x=-190,i=0; x<1400; x+=58,i++) {
    const y=round(69+rand(i+8)*65);
    const color=['#ce6962','#c98174','#8d6385','#e7a46d'][i%4];
    fachada(x,y,55,189-y,color,'#6a4269','#ffc077');
    r(x+7,y-9,15,7,'#594764');
    r(x+8,y-10,15,2,'#ffd3a0');
    r(x+37,y-17,2,17,'#644364');
    r(x+33,y-16,9,1,ink);
    r(x+2,166,50,23,ink);
    for(let k=0;k<6;k++) r(x+3+k*8,168,7,18,k%3?'#528493':'#385171');
    for(let k=0;k<10;k++) r(x+1+k*5,162,5,8,k%2?'#ffcd90':'#c44c5d');
  }
  r(-200,188,1600,17,'#ce8783');
  r(-200,190,1600,2,'#ffd395');
  for(let i=-190;i<1400;i+=20) r(i,194,12,1,'#e7a58d');
  // La central telefónica. Torre de celosía, anillos y luces de gálibo.
  at(320,188,()=>{
    for(const dir of [-1,1]) {
      line(0,-201,dir*37,-43,ink,5);
      line(0,-201,dir*37,-43,'#ff845e',2);
      for(let j=1;j<8;j++) line(dir*j*4,-194+j*17,-dir*(j+1)*4,-177+j*17,'#8e4764',2);
    }
    for(const y of [-150,-119]) {
      r(-31,y,62,12,ink);r(-29,y+2,58,4,'#64d6ce');r(-33,y+9,66,2,'#ffb35f');
      r(-22,y-6,44,6,'#813c61');
    }
    fachada(-89,-64,178,64,'#df775b','#854466','#8de7df');
    fachada(-55,-90,110,37,'#fed287','#af5e67','#6bcfc7');
    for(const dir of [-1,1]){
      const x=dir*67;
      r(x-2,-83,5,19,ink);
      for(let k=0;k<14;k++) line(x-dir*15,-90,x+dir*k,-72-k, '#45325c',3);
      line(x-dir*16,-91,x+dir*16,-84,'#ffdfa7',3);
      line(x,-86,x+dir*4,-98,'#ffc075',2);r(x+dir*4-2,-100,5,4,ink);
    }
  });
  // Almacén de equipos del puerto. Cubierta en dientes de sierra.
  at(838,188,()=>{
    for(const d of [-1,1]) {
      const x=d*66;
      fachada(x-22,-120,44,120,'#5794a1','#3d4068','#7bf9dc');
      r(x-13,-127,26,7,ink);
      for(let j=0;j<3;j++) r(x-11+j*8,-135,6,9,'#736383');
      for(let j=0;j<4;j++) r(x-24,-118+23*j,48,3,'#ffc680');
    }
    fachada(-102,-69,204,69,'#468797','#553765','#ffce7e');
    for(let x=-102;x<96;x+=51) {
      poly(ink,x,-69,x+51,-94,x+51,-69);
      poly('#7ed1ca',x+8,-70,x+47,-89,x+47,-70);
      line(x,-70,x+50,-94,'#ffda88',3);
    }
    for(let x=-93;x<=93;x+=31) r(x-2,-66,4,66,'#244161');
    r(-30,-117,60,55,ink);
    r(-27,-114,54,49,'#40778e');
    for(let j=0;j<3;j++){
      r(-20,-109+j*14,40,11,ink);
      r(-17,-106+j*14,18,3,'#80e6ce');
      for(let i=0;i<3;i++) r(5+i*4,-105+j*14,2,2,'#ffae4f');
    }
  });
  for (const x of [320,838]) at(x,188,()=>{
    r(-25,-36,50,36,ink);
    for (let k=-2;k<2;k++) {
      r(k*11+1,-28,9,27,'#347088');r(k*11+1,-27,9,7,'#87ccce');
      line(k*11+1,-12,k*11+8,-19,'#64a4b7',2);
    }
    r(-33,-39,66,9,ink);r(-32,-38,64,5,'#ffb961');r(-30,-37,60,2,'#fff6b8');
    for(const d of [-1,1]) {
      r(d*34-3,-24,7,14,ink);r(d*34-2,-23,5,11,'#ffde82');
    }
  });
  fachadaExamen();
  for(let x=-184; x<1380; x+=88) {
    if(Math.min(Math.abs(x-320),Math.abs(x-838),Math.abs(x-579))<96) continue;
    r(x,151,3,42,ink);r(x-4,145,11,13,ink);r(x-2,147,7,9,'#ffed93');
    oval(x+1,151,12,12,'#ffc26533');
    r(x+18,172,4,20,'#462648');
    for(const [a,b,c] of [[14,171,'#303353'],[23,167,'#235168'],[18,160,'#328379'],[14,156,'#80a96d']])
      oval(x+a,b,10,9,c);
  }
  r(-200,203,1600,28,'#393354');
  for(let x=-200;x<1400;x+=32) {
    r(x,210,29,18,'#834e66');r(x,210,29,3,'#ad6a72');
    r(x+4,214,21,14,'#483451');r(x+7,215,15,13,ink);
    r(x+4,199,5,8,ink);
  }
  r(-200,204,1600,2,'#ffcc6d');
  g=antes;
}

function tranvia(x,y,puertas=0,iluminado=false) {
  at(x,y,()=>{
    for(let i=0;i<3;i++) at(-i*54,0,()=>{
      r(-53,-3,58,3,ink);
      for(const a of [-43,-10]) oval(a,0,4,4,ink);
      r(-51,-21,50,21,ink);r(-49,-22,46,3,'#ffde94');
      r(-49,-19,46,16,'#db5547');r(-49,-16,46,9,'#313457');
      for(let j=-47;j<-4;j+=8) r(j,-15,6,6,iluminado?'#fffac5':j%3?'#ffd27d':'#83c6ca');
      r(-49,-6,46,2,'#ffd894');r(-18,-17,9,14,'#963952');r(-17,-15,7,8,'#5e83a5');
      if (puertas>0) {
        const ancho=round(6*puertas);
        r(-14-ancho,-18,ancho*2,16,ink);
        r(-14-ancho,-17,ancho*2,13,iluminado?'#a26743':'#423755');
        r(-14-ancho,-17,ancho*2,2,iluminado?'#fffcd4':'#ffbb69');
        r(-14-ancho,-4,ancho*2,2,'#ffd688');
      }
      r(-3,-8,3,4,'#fffcb1');
    });
  });
}
function pintarCiudad(dx,dy,W,H) {
  const x0=-dx;
  const cielo=['#232344','#3d3567','#764881','#bc5d80','#ee8271','#ffa46e','#ffca7e','#ffe09c'];
  r(x0,-dy,W,H,cielo[0]);
  for(let j=1;j<cielo.length;j++) r(x0,-80+j*22,W,220,cielo[j]);
  const sol=round(mapX*.84+188);
  oval(sol,43,33,33,'#ffc889');oval(sol,43,28,28,'#ffefad');
  for(let i=0;i<32;i++) {
    const x=x0+((rand(i)*1000+t*2+1200-mapX*.12)%1000)-82, y=-124+rand(i+26)*182;
    r(x,y,48,2,'#ffe0ab77');r(x+8,y-3,23,3,'#ffe0ab77');
  }
  for (let j=0;j<2;j++) {
    const shift=round(mapX*(.69-j*.27));
    for(let i=-16;i<50;i++) {
      const x=i*31+shift,y=round(7+j*26+rand(i+j*7)*78);
      if(x<x0-40 || x>x0+W) continue;
      const c=j?'#604168':'#a45b78';
      r(x,y,30,176-y,c);r(x+4,y-7,17,7,c);r(x+12,y-19,1,13,c);
      for(let k=0;k<25;k++) if(rand(i*29+k)>.4) r(x+3+(k%5)*5,y+5+Math.floor(k/5)*7,3,3,'#ffbf8177');
    }
  }
  r(x0,224,W,420,'#27537a');
  for(let i=0;i<620;i++) {
    const y=229+rand(i*3)*325;
    const x=rand(i+47)*1600-200+sin(t+i)*4;
    if(x<x0-26 || x>x0+W) continue;
    r(x,y,3+rand(i)*19,1+rand(i)*2,Math.abs((x+44)%88-44)<14?'#f8a87599':'#61acc47a');
  }
  g.drawImage(terrain,-200,-80);
  lucesExamen();
  for(const [x,y] of [[322,-13],[322,38],[770,52],[902,52]]) {
    if(sin(t*4+x)>.05) {oval(x,y,6,6,'#ff5d6444');r(x-1,y-2,3,4,'#fff593');}
  }
  for(let i=0;i<8;i++) {
    const p=(t*.034+i*.27)%2;
    pupil(145+i*130+Math.min(p,2-p)*108,199,['#febe5a','#db515d','#56b3ba'][i%3],round(sin(t*10+i)*1.4),p>1);
  }
  const barco=posBarco();
  at(barco,258+sin(t*2),()=>{
    for(let i=0;i<9;i++) r(-26-i*5,2+sin(t*6+i)*2,5,1,'#8cd4d7');
    poly(ink,-35,-9,34,-9,24,1,-29,1);r(-31,-7,59,3,'#dc6157');
    r(-15,-21,31,12,'#ffc987'); r(-11,-25,19,4,ink);
    for(let i=0;i<4;i++)r(-13+i*7,-19,5,6,'#38557b');
    r(-22,-29,6,20,ink);r(-22,-25,6,6,'#f87257');
    for(let i=0;i<5;i++) oval(-20-i*4,-31-i*3+sin(t*4+i),2+i,2+i,'#f3d9bd77');
    if(t-bocina<1.6) for(let j=1;j<4;j++) line(25,-20,32+j*2,-20-j*4,'#ffe994',2);
  });
  trenPuerto(x0,W);
  for(let i=0;i<6;i++) {
    const x=(t*15+i*12)%1570-180,y=26+sin(t*2+i)*4-i*5;
    for(const d of [-1,1]) line(x,y,x+d*4,y+sin(t*6+i)*3,ink);
  }
}
function posBarco() { return (t*16+325)%1560-200; }
function objetoCiudad(x,y) {
  if(trenEn(x,y)!==null) return 'tren';
  if(Math.abs(x-posBarco())<36 && Math.abs(y-247)<14) return 'barco';
  if(y<191 && y>45 && Math.abs(x-579)<(y<104?36:89)) return 'centro';
  if(y<191 && y>-16 && Math.abs(x-320)<(y<98?37:92)) return 'rutas';
  if(y<191 && y>50 && Math.abs(x-838)<103) return 'vecinos';
}
function tocarCiudad(objeto,x,y) {
  if(objeto==='tren') viajarMundo(trenEn(x,y));
  else if(objeto==='centro') centroExamen.entrar();
  else if(objeto==='barco') { bocina=t; fx('barco'); }
  else if(objeto) accederNivel(objeto);
}
