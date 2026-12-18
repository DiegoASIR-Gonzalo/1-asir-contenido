'use strict';

// La calle del lado norte sigue la diagonal 2:1 del campus.
const viaCampus = x => x / 2 - 170;
// En vertical el andén queda debajo de la ficha del nivel. En apaisado
// comparte su altura y se sitúa a la izquierda, junto al muelle.
const viaInferior = () => campus.width < 460 && campus.height > 520;
const paradasPuerto = () => viaInferior() ? [320, 838] : [144, 662];
const alturaVia = () => viaInferior() ? 424 : 292;
const paradaCercana = () => paradasPuerto().reduce((a,b) => Math.abs(mapX-a) < Math.abs(mapX-b) ? a : b);
const rotuloCampus = () => campus.width < 450 ? [407, -22] : [494, 111];
let avanceTren = 0, puertasTren = 1;

function construirVia() {
  const banda = (w, c) => stripe(-170, viaCampus(-170), 850, viaCampus(850), w, c);
  banda(17, '#3c3a54');
  banda(15, '#756070');
  for (let x = -158; x < 842; x += 7) {
    line(x-12,viaCampus(x)+6,x+12,viaCampus(x)-6,'#392f4b',3);
    line(x-12,viaCampus(x)+6,x+12,viaCampus(x)-6,'#ac795d');
  }
  for (const d of [-8,8]) {
    const y = viaCampus(-170)+d;
    line(-170,y,850,y+510,ink,4);
    line(-170,y,850,y+510,'#c7c7cf',2);
  }
  // Andén bajo, baldosas y línea de seguridad.
  block(390,viaCampus(390)+21,159,13,4,'#ffe7b0','#a76957','#82586a');
  for (let x = 390; x < 548; x += 9) {
    line(x,viaCampus(x)+17,x-12,viaCampus(x)+23,'#dca179');
    line(x-2,viaCampus(x)+18,x+4,viaCampus(x)+21,'#fa9e29',2);
  }
}

// Rótulo de la propia estación, con letras de cinco píxeles de altura.
const letrasTren = {
  C:'111100100100111', I:'111010010010111', U:'101101101101111',
  D:'110101101101110', A:'010101111101101', M:'1000111011101011000110001',
  P:'110101110100100', S:'111100111001111',
};
function cartelTren(x,y,texto) {
  at(x,y,()=>{
    for(const d of [-1,1]) {
      r(d*26-1,-5,3,12,ink);
      r(d*26,-4,1,9,'#a8a8b8');
      r(d*26-3,6,7,2,ink);
    }
    r(-37,-20,75,18,ink);
    r(-35,-18,71,14,'#234463');
    r(-34,-18,69,1,'#589496');
    let xx=-31;
    for(const letra of texto) {
      const bits=letrasTren[letra], w=bits.length/5;
      for(let j=0;j<bits.length;j++) if(bits[j]==='1') r(xx+2*(j%w),-16+2*Math.floor(j/w),2,2,'#fff2b3');
      xx+=2*w+2;
    }
    const flecha=round(sin(t*4));
    line(25+flecha,-15,29+flecha,-11,'#ffb839',2);
    line(29+flecha,-11,25+flecha,-7,'#ffb839',2);
    r(20+flecha,-11,9,2,'#ffb839');
  });
}

function sobreTrenCampus(x,y) {
  const dy=y-viaCampus(x);
  const [cx,cy]=rotuloCampus();
  return (x>=382 && x<=555 && dy>=-46 && dy<=17) ||
    (Math.abs(x-cx)<=39 && y>=cy-22 && y<=cy+8);
}

function cocheCampus(x, primero) {
  const y=viaCampus(x)-10;
  at(x,y,()=>{
    block(0,0,72,22,3,'#211d37bb','#282342','#282342');
    // La caja y el techo de cada coche conservan la misma perspectiva que las vías.
    block(0,-4,72,22,29,'#ffe5b4','#b43643','#7e3146');
    block(0,-8,72,22,22,'#ffbd68','#f46244','#db433c');
    block(0,-16,72,22,13,'#fff1c8','#ffe09b','#ffe1a3');
    block(0,-30,72,22,4,'#ffefcc','#e6965c','#d67c52');
    block(12,-34,36,12,3,'#a5b1c0','#68718e','#52536e');
    for(let i=0;i<6;i++) line(15+i*5,-28+i*2.5,23+i*5,-32+i*2.5,'#4e5471');
    // Ventanas con reflejos y viajeros.
    for(const a of [3,14,42,53,63]) {
      for(let i=0;i<(a===63?6:9);i++) {
        const X=-22+a+i, Y=11+(a+i)/2;
        r(X,Y-28,1,12,ink);
        if(i>0 && i<(a===63?5:8)) {
          r(X,Y-27,1,9,'#3b6481');
          r(X,Y-27,1,4,'#8bd8de');
          if(i<5) r(X,Y-24-i,1,2,'#d8ffea');
        }
      }
      if(a===14 || a===53) {
        const X=a-20,Y=round(11+a/2);
        r(X,Y-21,5,4,'#ffba7d');r(X,Y-22,5,2,'#563353');
      }
    }
    for(let i=0;i<15;i++) {
      const X=3+i,Y=24+i/2;
      r(X,Y-28,1,23,ink);
      if(Math.abs(i-7)>1+4*puertasTren) {
        r(X,Y-27,1,21,'#dd4938');r(X,Y-25,1,9,'#345170');
      } else r(X,Y-9,1,2,'#ffbf57');
    }
    for(const a of [-12,34]) {
      oval(a,19+(a+12)/2,4,4,ink);oval(a,19+(a+12)/2,2,2,'#797893');
    }
    if(!primero) return;
    for(let i=0;i<22;i++) {
      const Y=47-i/2;
      r(50+i,Y-29,1,14,ink);
      if(i>1 && i<20) {
        r(50+i,Y-27,1,10,'#385974');
        r(50+i,Y-27,1,4,'#81ccdc');
      }
      r(50+i,Y-7,1,3,ink);
    }
    for(const i of [3,16]) {
      const Y=47-i/2;
      r(50+i,Y-13,4,3,'#ffefa5');
      oval(52+i,round(Y-12),5,4,'#fff69144');
    }
    r(59,29,6,3,'#ffcf60');
  });
}

function trenCampus() {
  const x=406+avanceTren;
  cocheCampus(x,false);
  cocheCampus(x+76,true);
}

function sobreTrenPuerto(x,y) {
  const dy=y-alturaVia();
  return paradasPuerto().some(cx =>
    (Math.abs(x-cx)<84 && dy>=-27 && dy<=6) ||
    (Math.abs(x-cx)<39 && dy>=-53 && dy<=-22));
}
function trenPuerto(x0,w) {
  const y=alturaVia();
  for(let x=-190;x<1400;x+=94) {
    r(x,y+5,11,270,'#202443');r(x,y+7,3,270,'#81546b');
  }
  r(x0,y+2,w,10,ink);r(x0,y+3,w,2,'#e49874');
  for(const cx of paradasPuerto()) {
    cartelTren(cx,y-31,'CAMPUS');
    tranvia(cx+80+avanceTren,y,puertasTren);
  }
}

// Dos planos unidos por un túnel. La cámara no cambia de mapa hasta que queda
// completamente cubierto. El movimiento de entrada termina antes de recuperar el HUD.
async function recorridoTren(cambiar) {
  const telon=$('doorway'), lienzo=telon.getContext('2d');
  telon.width=320;
  telon.height=round(320*innerHeight/innerWidth);
  const origen=mapX, altura=mapY;
  const animar=(ms,dibujar)=>new Promise(resolve=>{
    const inicio=performance.now();
    function frame(ahora) {
      const p=clamp((ahora-inicio)/ms,0,1);
      dibujar(p);
      if(p===1) resolve();
      else requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  });
  const tunel=(p)=>{
    const w=telon.width,h=telon.height;
    lienzo.clearRect(0,0,w,h);
    for(let y=0;y<h;y++) {
      const x=round(w+24-(w*2+96)*p+18*Math.sin(Math.PI*y/h));
      lienzo.fillStyle='#191932';
      lienzo.fillRect(x,y,w+48,1);
      lienzo.fillStyle='#63485e';
      lienzo.fillRect(x-4,y,4,1);
      lienzo.fillRect(x+w+48,y,4,1);
    }
  };
  telon.hidden=false;
  document.body.classList.add('enTren');
  try {
    const parada=enCiudad ? paradaCercana() : 480;
    const focoY=enCiudad ? Math.min(alturaVia()-65, 560-campus.height/2) : 106;
    await animar(1140,p=>{
      const camara=Math.min(1,p*2.7);
      const f=camara*camara*(3-2*camara);
      puertasTren=1-clamp(p*4,0,1);
      avanceTren=245*Math.pow(clamp((p-.23)/.77,0,1),2);
      mapX=origen+(parada-origen)*f+avanceTren*.62;
      mapY=altura+(focoY-altura)*f+(enCiudad?0:avanceTren*.31);
      tunel(.5*clamp((p-.59)/.41,0,1));
    });
    cambiar();
    const destino=mapX, finalY=mapY;
    const estacion=enCiudad ? paradaCercana() : 480;
    const focoDestino=enCiudad ? Math.min(alturaVia()-65, 560-campus.height/2) : 106;
    await animar(1330,p=>{
      const avance=1-Math.pow(1-Math.min(1,p/.81),2);
      const f=clamp((p-.33)/.67,0,1);
      const encuadre=f*f*(3-2*f);
      avanceTren=-210*(1-avance);
      mapX=destino+(estacion-destino+avanceTren*.42)*(1-encuadre);
      mapY=finalY+(focoDestino-finalY)*(1-encuadre);
      puertasTren=clamp((p-.81)/.19,0,1);
      tunel(.5+.5*clamp(p/.37,0,1));
    });
  } finally {
    avanceTren=0;
    puertasTren=1;
    mapFrame();
    telon.hidden=true;
    document.body.classList.remove('enTren');
  }
}
