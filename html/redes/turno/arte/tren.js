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

function sobreTrenCampus(x,y) {
  const dy=y-viaCampus(x);
  const [cx,cy]=rotuloCampus();
  return (x>=382 && x<=555 && dy>=-46 && dy<=17) ||
    (Math.abs(x-cx)<=47 && y>=cy-22 && y<=cy+8);
}

function cocheCampus(x, primero, a) {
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
          r(X,Y-27,1,9,a.foco?'#eca359':'#3b6481');
          r(X,Y-27,1,4,a.foco?'#fff5b4':'#8bd8de');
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
      if(Math.abs(i-7)>=round(6*a.apertura)) {
        r(X,Y-27,1,21,'#dd4938');r(X,Y-25,1,9,'#345170');
      } else {
        r(X,Y-26,1,18,a.foco?'#a16a49':'#383355');
        r(X,Y-26,1,2,a.foco?'#fffcae':'#ffce74');
        r(X,Y-9,1,2,'#ffbf57');
      }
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
  const a=estadoAnden(0);
  const x=406+a.avance;
  cocheCampus(x,false,a);
  cocheCampus(x+76,true,a);
  if(a.foco) {
    for(const puerta of [416,492]) {
      const y=viaCampus(puerta)+7;
      poly('#ffe47888',puerta-5,y-3,puerta+6,y+2,puerta-4,y+11,puerta-20,y+3);
    }
  }
}

function sobreTrenPuerto(x,y,cx) {
  const dy=y-alturaVia();
  return (Math.abs(x-cx)<86 && dy>=-30 && dy<=16) ||
    (Math.abs(x-(cx-51))<=47 && dy>=-60 && dy<=-28);
}
function trenPuerto(x0,w) {
  const y=alturaVia();
  for(let x=-190;x<1400;x+=94) {
    r(x,y+5,11,270,'#202443');r(x,y+7,3,270,'#81546b');
  }
  r(x0,y+2,w,10,ink);r(x0,y+3,w,2,'#e49874');
  for(const cx of paradasPuerto()) {
    const a=estadoAnden(cx);
    if(cx+90+Math.max(a.avance,0)<x0 || cx-90+Math.min(a.avance,0)>x0+w) continue;
    // Andén con marquesina de luz cálida sobre el agua.
    cartelTren(cx-51,y-36,a);
    tranvia(cx+80+a.avance,y,a.apertura,a.foco);
    r(cx-87,y+3,175,14,ink);
    r(cx-85,y+4,171,8,'#a66e72');
    for(let i=-84;i<84;i+=8) {
      r(cx+i,y+4,6,2,'#ffce68');
      r(cx+i,y+8,1,4,'#7e5266');
    }
    for (const d of [-1,1]) {
      r(cx+d*81,y-18,2,22,ink);
      oval(cx+d*81,y-20,8,8,'#ffbd563b');
      r(cx+d*81-2,y-23,6,7,ink);
      r(cx+d*81-1,y-22,4,5,'#ffef9e');
    }
    if(a.foco) poly('#ffed976b',a.x-5,y-2,a.x+5,y-2,a.x+16,y+12,a.x-16,y+12);
    personalAnden(a);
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
    const parada=anden.parada;
    const puerta=posicionAnden(parada);
    const focoX=puerta.x-10, focoY=puerta.piesY-18;
    const zoom=1.48;
    const acercar=p=>{ campus.style.transform='scale('+(1+(zoom-1)*p)+')'; };
    const aperturaInicial=anden.apertura;
    // Se acerca primero a la persona para que el silbido y la subida se vean
    // incluso al viajar con el teclado desde el otro extremo del mapa.
    anden.fase='preparar';
    anden.tiempo=0;
    await animar(Math.abs(origen-focoX)>400?700:350,p=>{
      anden.tiempo=p;
      const f=curvaAnden(p);
      mapX=origen+(focoX-origen)*f;
      mapY=altura+(focoY-altura)*f;
      puertasTren=aperturaInicial+(1-aperturaInicial)*f;
      acercar(f);
    });
    anden.fase='subir';
    anden.tiempo=0;
    fx('silbatoTren');
    await animar(1550,p=>{ anden.tiempo=p*1.55; });
    anden.fase='salida';
    fx('puertasTren');
    await animar(320,p=>{ puertasTren=1-curvaAnden(p); });
    fx('marchaTren');
    await animar(920,p=>{
      avanceTren=245*p*p;
      mapX=focoX+avanceTren*.62;
      mapY=focoY+(enCiudad?0:avanceTren*.31);
      acercar(1-.55*curvaAnden(p));
      tunel(.5*clamp((p-.49)/.51,0,1));
    });
    cambiar();
    const destino=mapX, finalY=mapY;
    anden.parada=enCiudad ? paradaCercana() : 0;
    anden.fase='llegada';
    const fin=posicionAnden(anden.parada);
    await animar(1100,p=>{
      avanceTren=-210*(1-p)*(1-p);
      mapX=fin.x-10+avanceTren*.42;
      mapY=fin.piesY-18+(enCiudad?0:avanceTren*.21);
      acercar(.45+.55*curvaAnden(p));
      tunel(.5+.5*clamp(p/.5,0,1));
    });
    fx('puertasTren');
    await animar(270,p=>{ puertasTren=curvaAnden(p); });
    anden.fase='bajar';
    anden.tiempo=0;
    await animar(990,p=>{
      anden.tiempo=p*.99;
      const f=pasoAnden(p,.2,1);
      mapX=fin.x-10+(destino-fin.x+10)*f;
      mapY=fin.piesY-18+(finalY-fin.piesY+18)*f;
      acercar(1-f);
    });
  } finally {
    avanceTren=0;
    puertasTren=1;
    anden.parada=null;
    anden.fase='espera';
    prepararAnden();
    anden.apertura=1;
    campus.style.transform='';
    mapFrame();
    telon.hidden=true;
    document.body.classList.remove('enTren');
  }
}
