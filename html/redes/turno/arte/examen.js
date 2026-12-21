'use strict';

// El reloj de la fachada y el del aula comparten mecanismo.
function relojExamen(x,y,d,seg) {
  at(x,y,()=>{
    oval(0,1,d+2,d+2,ink);
    oval(0,0,d,d,'#d67c4e');
    oval(0,0,d-1,d-1,'#ffecb6');
    for(let i=0;i<12;i++) r(sin(i*Math.PI/6)*(d-3),-Math.cos(i*Math.PI/6)*(d-3),1,1,ink);
    line(0,0,-d*.48,-d*.22,ink,2);
    line(0,0,d*.28,-d*.61,ink);
    line(0,0,sin(seg*.55)*(d-2),-Math.cos(seg*.55)*(d-2),'#cf4044');
    r(-1,-1,3,3,ink);
  });
}
function fachadaExamen(){
  at(579,188,()=>{
    // Biblioteca municipal. Cubierta de cobre, torre central y cristaleras.
    r(-87,-85,174,85,ink);
    r(-84,-83,168,81,'#aa5060');
    for(let h=-77;h<-5;h+=4)for(let x=-81;x<80;x+=9) r(x+((h+77)%8?3:0),h,6,2,'#cd6960');
    for(const dir of [-1,1]) at(0,0,()=>{
      poly(ink,25,-81,25,-109,70,-109,89,-81);
      poly('#297184',26,-83,26,-107,69,-107,84,-83);
      for(let j=29;j<71;j+=6) line(j,-106,j+6,-84,'#459294',2);
      for(let j=32;j<78;j+=17) {
        oval(j+6,-63,7,9,ink);r(j-1,-63,15,51,ink);
        oval(j+6,-63,5,7,'#ffac58');r(j+1,-63,11,48,'#ffce78');
        for(let y=-61;y<-14;y+=6) r(j+1,y,11,2,'#cf7055');
        r(j+5,-71,2,58,ink);r(j-1,-46,15,4,ink);r(j-3,-13,19,4,'#fda968');
      }
      r(29,-84,59,5,ink);r(29,-84,58,2,'#ffce83');
      r(29,-45,58,4,'#ed9567');
    },dir<0);
    r(-33,-105,66,106,ink);r(-30,-102,60,101,'#f4a16d');
    poly(ink,-39,-98,0,-138,40,-98);
    poly('#3f9895',-34,-100,0,-133,34,-100);
    poly('#265671',0,-133,34,-100,0,-100);
    r(-1,-151,3,18,ink);oval(0,-153,3,3,'#ffda79');
    for(const x of [-26,-15,11,22]) {
      r(x-1,-65,8,61,'#994454');r(x,-65,5,61,'#ffdf97');
      r(x-2,-66,10,5,ink);r(x-1,-65,8,2,'#fff5b4');
    }
    r(-32,-73,64,7,ink);r(-30,-72,60,3,'#fff0ad');
    r(-10,-51,21,49,ink);r(-8,-49,17,45,'#ffdd88');
    for(let i=0;i<3;i++){r(-30-4*i,-8+3*i,60+8*i,4,ink);r(-29-4*i,-8+3*i,58+8*i,2,'#f9b475');}
  });
}
function lucesExamen(){
  relojExamen(579,99,13,t);
  const a=round(7*clamp(sin(t*1.1)*2,0,1));
  for (const d of [-1,1]){
    r(575+d*(4+a),139,8,41,'#243154');r(576+d*(4+a),141,6,28,'#4e8d9f');
    r(577+d*(4+a),143,2,18,'#8bdac8');
  }
  oval(579,190,20+a,3,'#ffdf8e66');
  if(a>=5) pupil(579,189,'#498e88',round(sin(t*10)),true);
  for(let i=0;i<16;i++){
    const x=579+(i<8?-1:1)*(37+17*(i%3));
    if(sin(t*.9+i*9)>.3) r(x-4,127+(i%2)*24,10,16,'#ffe8863a');
  }
}
function arteCentro(canvas,escena,edad,estado=0){
  const previo=g;
  g=canvas.getContext('2d');
  const final=escena==='final',nota=escena==='nota',amanecer=final&&estado>=4;
  const tiempo=quiet?3:edad;
  const inicio=clamp(tiempo/1.1,0,1);
  const mover=quiet?0:t;
  const azul='#213454',luz='#ffcc77',blanco='#ffefc0';
  // La cámara cruza las puertas y se detiene junto a la mesa del profesor.
  g.save();
  const zoom=1+.1*(1-inicio)**3;
  g.translate(240,67);g.scale(zoom,zoom);g.translate(-240,-67);
  r(0,0,480,134,azul);
  for(let j=0;j<12;j++)r(0,j*9,480,9,(final?['#6761a3','#796bb0','#9c75ac','#c37c9b','#e39083','#ffbf80']:['#171d46','#222a62','#30407d','#445995','#7071a7','#b685aa'])[Math.min(5,j>>1)]);
  oval(375,27,14,14,final?'#ffe591':'#ffedbb');
  if(!final) oval(370,22,12,12,'#27346c');
  for(let i=0;i<75;i++)r(rand(i)*480,rand(i+16)*50,1,1,sin(mover*2+i)>.1?'#fff5ce':'#a398c2');
  for(let j=0;j<2;j++) for(let i=0;i<27;i++) {
    const x=i*20-j*7,y=round(35+rand(i+13*j)*26)+j*21;
    r(x,y,19,92,j?ink:'#333664');r(x+3,y-3,9,3,'#343760');r(x+5,y-11,1,11,ink);
    if(i%3===0) r(x+5,y-12,1,2,sin(mover*3+i)>0?'#ff6461':'#994050');
    for(let a=2;a<17;a+=4)for(let b=3;b<87-y;b+=5)
      r(x+a,y+b,2,3,rand(i*17+a+b+j)>.6?'#ffbc72':'#475181');
  }
  if(!final)for(let i=0;i<66;i++){
    const x=rand(i+51)*490,y=(rand(i)*95+mover*(36+i%25))%99;
    line(x,y,x-2,y+5,'#b3c9f155');
  }
  for(const x of [6,64,122,352,410,470]){
    r(x,0,7,100,ink);r(x+1,0,2,92,'#465575');r(x+4,0,1,94,'#ac7574');
  }
  r(0,51,480,4,ink);r(0,51,480,1,'#bf8174');
  r(0,86,480,50,'#3b3557');r(0,86,480,5,ink);r(0,86,480,2,'#cf7770');
  if(final&&!amanecer)for(let j=0;j<14;j++){
    const y=round(j*6-80*inicio);
    r(0,y,480,6,'#293451');r(0,y,480,1,'#7185a1');r(0,y+4,480,2,ink);
  }
  r(128,0,224,105,'#96505a');
  for(let y=1;y<94;y+=5)for(let x=129;x<342;x+=13)r(x+(y%2?5:0),y,11,4,'#af5d5b');
  r(139,10,202,67,ink);r(141,12,198,62,'#f0aa61');r(144,15,192,55,'#163749');
  r(146,17,188,52,'#21505b');r(148,68,182,2,'#376768');
  for(let i=0;i<8;i++)r(151,21+i*5,12+rand(i+2)*26,1,'#91d5bd80');
  for(let i=0;i<3;i++) {
    const x=205+36*i;
    line(x+6,35,247,53,'#79bbad');
    if(estado>i || !final) {
      const paso=(mover*.8+i*.31)%1;
      r(x+6+(241-x)*paso,35+18*paso,2,2,'#fffdae');
    }
    r(x-1,24,16,12,'#badfd0');r(x,25,14,10,'#21505b');
    r(x+5,35,3,3,blanco);r(x+1,38,12,1,blanco);
    if(estado>i||!final)r(x+2,27,10,6,'#85eeaf');
  }
  r(236,51,24,8,'#bde6c8');r(238,53,20,4,azul);
  for(let i=0;i<5;i++)r(240+3*i,54,2,2,sin(mover*4+i)>.2?luz:'#57ae99');
  r(149,70,12,2,blanco);r(164,68,13,4,'#974d52');
  relojExamen(313,36,13,mover);
  for(let x=0;x<480;x+=26){r(x,97,25,36,'#653a52');r(x,98,25,2,'#bb6654');}
  // Lámparas, flexos y reflejos en el parqué.
  for(const x of [81,398]){
    r(x,0,2,13,ink);
    poly('#ffdc7726',x-11,18,x+11,18,x+56,113,x-56,113);
    poly(ink,x-6,9,x+7,9,x+15,19,x-14,19);
    r(x-9,18,19,3,luz);r(x-6,19,13,2,blanco);
  }
  const profe=nota?232:round(197+22*sin(mover*.57));
  at(profe,96,()=>{
    const paso=round(3*sin(mover*7)),b=round(sin(mover*3));
    r(-8+paso,-14,6,14,ink);r(2-paso,-14,6,14,ink);
    r(-11,-31+b,23,21,ink);r(-9,-29+b,19,16,'#369398');r(-1,-30+b,4,11,blanco);r(0,-28+b,2,10,'#bd4855');
    at(0,-33+b,()=>{
      r(-10,-14,21,16,ink);r(-8,-12,18,13,'#ef995e');r(-6,-11,15,11,'#ffd397');
      r(-11,-15,21,6,ink);r(-9,-18,14,4,ink);r(-7,-16,11,3,'#78627c');
      r(-11,-11,5,8,ink);r(-6,-9,18,2,ink);
      for(const x of [-5,4]){r(x,-9,8,6,ink);r(x+1,-8,6,4,'#b2e3db');r(x+4,-7,2,sin(mover*2)>.93?1:3,ink);}
      r(2,-2,4,1,'#a54643');
    });
    const h=nota?-20-7*Math.abs(sin(Math.min(tiempo,1)*Math.PI*2)):-25+sin(mover*2)*4;
    line(8,-27,18,h,ink,5);line(9,-26,18,h+1,'#328087',3);
    r(17,h,5,4,'#ffd18d');line(20,h,35,h-12,luz,2);
    r(-14,-25,12,15,ink);r(-13,-24,10,13,blanco);r(-15,-19,5,5,'#ffb071');
  },!nota&&Math.cos(mover*.57)<0);
  for(let j=0;j<2;j++)for(const x of [34,101,365,432]){
    at(x+j*12,101+31*j,()=>{
      r(-28,-7,59,25,ink);r(-26,-6,55,6,'#db8356');r(-26,-5,54,2,luz);
      r(-23,0,48,17,'#713c4c');r(-21,2,44,2,'#994f51');
      r(-15,-31,30,22,ink);r(-13,-29,26,17,'#435581');r(-12,-28,24,15,azul);
      if(!final||amanecer&&tiempo>.12*(x/45+j)||estado>j+1&&x<200){
        r(-12,-28,24,15,'#217080');r(-10,-26,14,2,'#95f4c8');r(-10,-22,8,1,blanco);
        r(-10,-19,round(10+6*sin(mover*3+x)),1,luz);r(-10,-16,2,1,'#fff');
      }
      r(-3,-9,6,4,ink);r(-10,-6,20,2,ink);r(12,-5,11,3,blanco);
      const paso=amanecer?clamp((tiempo-j*.3-x%3*.15)*.64,0,1):1;
      const llegada=round((1-paso)**2*125)*(x>240?1:-1);
      if(!final||amanecer) pupil(-18+llegada,10+round(sin(mover*3+x)),j?'#d85c5b':'#e6a857',paso<1?round(sin(mover*12)*2):0,x>240);
    });
  }
  r(148,94,184,39,ink);r(150,96,180,35,'#82404a');r(150,96,180,10,'#cd7353');r(150,96,180,2,luz);
  for(let x=154;x<323;x+=17)r(x,109,14,22,'#95494c');
  for(let i=0;i<5;i++){r(266+i%2,98-i*2,24,2,i%2?blanco:'#e2ab72');}
  r(303,87,10,12,ink);r(304,88,8,10,'#e86156');r(313,90,3,6,blanco);
  for(let j=0;j<3;j++)for(let i=0;i<8;i++)r(305+3*j+sin(mover*3+i*.6+j),85-(i+mover*4)%9,1,1,'#ffe9c299');
  if(nota) {
    const y=round(93-64*(1-inicio)**2);
    r(218,y,45,19,ink);r(219,y,43,17,blanco);
    r(223,y+4,20,2,'#b4a089');r(223,y+9,13,2,'#b4a089');
    if(tiempo>.55){oval(252,y+8,6,6,'#cc464b');oval(252,y+8,4,4,blanco);line(250,y+8,252,y+10,'#cc464b');line(252,y+10,255,y+6,'#cc464b');}
  }
  if(inicio<1&&!amanecer){const w=round(95*(1-inicio)**3);r(0,0,w,134,ink);r(480-w,0,w,134,ink);}
  g.restore();g=previo;
}
