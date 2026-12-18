'use strict';

// Un único reloj para las poses, las puertas y la cámara de ambos andenes.
// En reposo se usa el reloj del mapa, que se detiene al abrir el menú.
const anden = {
  fase: 'espera', tiempo: 0, inicio: 0, parada: null, foco: null,
  desde: 0, apertura: .45, ultimoTimbre: -Infinity, bocadillo: null, zonaAviso: null,
};
const curvaAnden = p => { p = clamp(p, 0, 1); return p*p*(3-2*p); };
const pasoAnden = (s, a, b) => curvaAnden((s-a)/(b-a));
const puertaCampus = () => campus.width < 450 ? 416 : 492;
const posicionAnden = cx => {
  const x = enCiudad ? cx+12 : puertaCampus();
  const y = enCiudad ? alturaVia()-3 : viaCampus(x)+7;
  return { x, y, piesX: x-21, piesY: y+(enCiudad ? 13 : 4) };
};

function enfocarAnden(cx) {
  if (viajeActivo || anden.foco === cx) return;
  // Mantén activa la zona inicial si el saludo corto reemplaza un aviso largo.
  anden.zonaAviso = anden.bocadillo?.cx===cx ? anden.bocadillo : null;
  anden.foco = cx;
  anden.desde = t;
  if (cx !== null) campanaAnden();
}
function campanaAnden() {
  // Antes del primer gesto el navegador mantiene bloqueado el audio.
  const ahora = performance.now();
  if (!ac || !sound || !effects || ahora-anden.ultimoTimbre < 1150) return;
  anden.ultimoTimbre = ahora;
  fx('campanaTren');
}
function prepararAnden() {
  anden.foco = anden.bocadillo = anden.zonaAviso = null;
  anden.inicio = t;
  anden.apertura = .45;
  campus.style.cursor = 'grab';
}
function actualizarAnden() {
  const destino = anden.foco === null ? .45 : 1;
  const dt = Math.max(0, t-(anden.ultimoFrame ?? t));
  anden.ultimoFrame = t;
  anden.apertura = quiet ? destino : anden.apertura + clamp(destino-anden.apertura,-dt*2,dt*3);
  anden.bocadillo = null;
}
function trenEn(x,y) {
  for (const b of [anden.bocadillo,anden.zonaAviso]) {
    if (b && x>=b.x && x<=b.x+b.w && y>=b.y && y<=b.y+b.h+5) return b.cx;
  }
  const paradas = enCiudad ? paradasPuerto() : [0];
  return paradas.find(cx => {
    const p = posicionAnden(cx);
    const persona = Math.abs(x-p.piesX)<17 && y>=p.piesY-34 && y<=p.piesY+3;
    const flecha = Math.abs(x-p.x)<11 && y>=p.y-53 && y<=p.y-19;
    return persona || flecha || (enCiudad ? sobreTrenPuerto(x,y,cx) : sobreTrenCampus(x,y));
  }) ?? null;
}
function estadoAnden(cx) {
  const activo = anden.parada === cx;
  const fase = activo ? anden.fase : 'espera';
  const foco = anden.foco === cx && !viajeActivo;
  const s = anden.tiempo;
  const ciclo = (t-anden.inicio)%12;
  const camina = fase === 'subir' ? pasoAnden(s,.87,1.52)
    : fase === 'bajar' ? 1-pasoAnden(s,.04,.64) : 0;
  let gesto = 'guardia', texto = '';
  if (fase === 'preparar') gesto='preparar';
  else if (fase === 'subir') {
    gesto = s<.54 ? 'silbato' : s<.88 ? 'guardar' : 'pasos';
  } else if (fase === 'bajar') {
    gesto = s<.64 ? 'pasos' : 'saludo';
  } else if (fase === 'salida' || fase === 'llegada') {
    gesto = 'aBordo';
  } else if (foco) {
    gesto = 'saludo';
    texto = 'Subir al tren';
  } else if (quiet) {
    texto = enCiudad ? 'Volver al campus' : 'Viajar a la ciudad';
  } else if (ciclo<3.6) {
    gesto = 'bandera';
    if (ciclo>.6) texto = enCiudad ? '¡Salimos hacia el campus!' : '¡Última llamada para Ciudad del Río!';
  } else if (ciclo>4.7 && ciclo<6.4) gesto = 'reloj';
  else if (ciclo>7.5 && ciclo<10.6) {
    gesto = 'invitar';
    texto = '¡Pasajeros al tren!';
  }
  const visible = gesto !== 'aBordo' && camina<1;
  const apertura = fase === 'espera' ? (foco || anden.foco===null ? anden.apertura : .45) : puertasTren;
  return { cx, fase, foco, gesto, camina, apertura, visible, texto, ciclo,
    avance: activo ? avanceTren : 0, ...posicionAnden(cx) };
}

// Hombro, codo y muñeca se dibujan por separado. El extremo del asta sigue la mano.
function brazoAnden(lado, codo, mano, uniforme, piel) {
  const [a,b]=codo, [x,y]=mano;
  for (const [ancho,color] of [[5,ink],[3,uniforme]]) {
    const d = Math.floor(ancho/2);
    line(lado*4-d,-13-d,a-d,b-d,color,ancho);
    line(a-d,b-d,x-d,y-d,color,ancho);
  }
  r(x-1,y-1,3,3,piel);
  r(x-1,y-1,2,1,'#ffecb3');
}
function banderaAnden(x,y,alzar) {
  const X=x+round(2+2*sin(t*5)), Y=y-round(13*alzar);
  line(x,y,X,Y,'#442e40',2);
  line(x,y,X,Y,'#ffd57f');
  for(let i=0;i<round(11*alzar);i++) {
    const k=Y+1+round(sin(t*7-i*.47)*i*.12);
    r(X+i+1,k,1,8,'#11464b');
    r(X+i+1,k+1,1,5,i%6<3?'#1abb80':'#27d597');
    r(X+i+1,k+1,1,1,'#a4ffb2');
  }
  r(X,Y-1,2,2,'#fff5b4');
}
function maquinista(a) {
  if (!a.visible) return;
  const { gesto,camina,ciclo }=a;
  const s=anden.tiempo;
  const paseo=gesto==='pasos', espalda=paseo && a.fase==='subir' && camina>.48;
  const zancada=paseo ? sin(camina*Math.PI*5) : 0;
  // Primero recorre el andén y luego da un paso hacia el fondo del vagón.
  const umbral=pasoAnden(camina,.61,.92);
  const dentro=pasoAnden(camina,.84,1);
  const x=a.piesX+(a.x-a.piesX)*Math.min(1,camina*1.22);
  const y=a.piesY+(a.y-a.piesY)*umbral-2*sin(umbral*Math.PI);
  const chaqueta=enCiudad?'#256878':'#364986';
  const luz=enCiudad?'#4bb7aa':'#597bd0';
  const pelo=enCiudad?'#792f38':'#402741';
  const piel=enCiudad?'#ffc18a':'#e89b63';
  const reloj=gesto==='reloj'?Math.min(pasoAnden(ciclo,4.7,5.08),1-pasoAnden(ciclo,6.03,6.4)):0;
  let alzar=0;
  if (gesto==='bandera') alzar=.4+.6*Math.min(pasoAnden(ciclo,0,.42),1-pasoAnden(ciclo,3.06,3.6));
  if (gesto==='silbato') alzar=1;
  if (gesto==='guardar') alzar=1-pasoAnden(s,.54,.88);
  const hablar=!!a.texto && sin(t*17)>0;
  at(x,y,()=>{
    if (paseo) {
      // Al entrar, el marco de la puerta oculta el cuerpo de lado a lado.
      const ancho=round(13-8*umbral);
      g.beginPath();
      g.rect(-ancho,-34,ancho*2*(1-dentro),38);
      g.clip();
      const escala=1-umbral*(enCiudad ? .48 : .28);
      g.scale(escala,escala);
    }
    if(umbral<.85) oval(0,1,8,2,'#271d435c');
    // Botas, suelas, rodillas y sombra de cada paso del estribo.
    for(const lado of [-1,1]) {
      const paso=round(lado*zancada*3);
      const bota=lado*2+paso, suelo=-Math.max(0,paso*.7);
      line(lado*2-2,-7,bota-2,suelo-2,ink,4);
      line(lado*2-1,-7,bota-1,suelo-3,'#454267',2);
      r(bota-2,suelo-1,5,2,ink);
      r(bota+1,suelo-1,2,1,'#7c7392');
    }
    const balanceo=paseo?-round(Math.abs(zancada)*2):round(.55*sin(t*3));
    at(0,balanceo,()=>{
      r(-6,-15,12,10,ink);r(-5,-14,10,8,chaqueta);
      r(-5,-14,2,7,luz);r(-5,-7,10,1,'#182946');
      if(!espalda) {
        for(const lado of [-1,1]) line(lado*3,-14,0,-11,'#ffeece');
        r(0,-12,2,4,'#ffac30');r(3,-11,2,1,'#fff195');r(0,-7,2,1,'#ffe17d');
      } else r(-4,-12,8,2,'#ffc251');
      // Cara, visera, insignia, parpadeos y coleta de la maquinista del puerto.
      at(reloj,round(reloj*2)+(gesto==='invitar'&&sin(t*6)>.3?1:0),()=>{
        if(enCiudad) {
          oval(-6,-20,3,4,ink);r(-8,-21,4,6,pelo);
          r(-8,-17+sin(t*4),3,4,'#ba5342');r(-7,-21,3,2,'#ffc15f');
        }
        r(-6,-25,13,11,ink);r(-5,-24,11,9,espalda?pelo:piel);
        r(-5,-23,3,5,pelo);
        if(!espalda) {
          r(-4,-19,2,3,piel);r(0,-16,5,1,'#c57854');
          const mirando=gesto==='saludo'||gesto==='bandera'?0:1;
          const ojos=t%3.8<.12||reloj>.55?1:3;
          for(const k of [-1,3]) r(k+mirando,-20+round(reloj),1,ojos,ink);
          r(2,-17,2,hablar?2:1,hablar?ink:'#a25242');
          if(!enCiudad) r(1,-17,4,1,pelo);
        }
        r(-7,-28,14,6,ink);r(-5,-29,10,1,ink);
        r(-6,-27,12,4,chaqueta);r(-5,-27,9,1,luz);
        r(-6,-24,12,1,'#ffbf44');
        r(-4,-23,espalda?9:13,2,ink);
        if(!espalda) {r(0,-27,3,3,'#ffb329');r(1,-27,1,2,'#fff6b8');}
      });
      const soplar=gesto==='preparar'?pasoAnden(s,.42,1):gesto==='silbato'?1:
        gesto==='guardar'?1-pasoAnden(s,.54,.79):0;
      const izq=soplar?[-6+7*soplar,-8-8*soplar]:reloj?[-7+8*reloj,-7-5*reloj]:[-6+3*zancada,-8];
      brazoAnden(-1,[-7,-10],izq,chaqueta,piel);
      if(reloj>.3) {
        r(-4,-14,5,5,ink);r(-3,-13,3,3,'#ffea99');r(-2,-13,1,2,ink);
        if(reloj>.9) r(-2,-15,1,2,'#fff');
      }
      if(soplar>0) {
        const [mx,my]=izq;
        r(mx+2,my-1,6,2,'#ccd5e2');r(mx+7,my-2,2,3,'#fff4c2');
        if(gesto==='silbato' && s>.12 && s<.52) for(const d of [-1,0,1]) {
          const u=round(s*10);
          line(10+u,-17+d*3,13+u,-17+d*5,'#fff4ac');
        }
      }
      let codo=[6,-10], mano=[6-3*zancada,-7];
      if(alzar>0) {
        codo=[8,-10-5*alzar]; mano=[9,-7-11*alzar+sin(t*6)];
        banderaAnden(mano[0],mano[1],alzar);
      } else if(gesto==='saludo') {
        const saludo=quiet?1:pasoAnden(a.fase==='bajar'?s-.64:t-anden.desde,0,.2);
        codo=[6+3*saludo,-10-4*saludo]; mano=[6+(4+sin(t*10)*3)*saludo,-7-(14-sin(t*5))*saludo];
      } else if(gesto==='invitar') {
        const invitar=Math.min(pasoAnden(ciclo,7.5,7.82),1-pasoAnden(ciclo,10.22,10.6));
        codo=[6+2*invitar,-10]; mano=[6+(5+sin(t*5)*3)*invitar,-7-(6-sin(t*5+1)*2)*invitar];
      }
      brazoAnden(1,codo,mano,luz,piel);
    });
  });
}

// El indicador y la sombra están anclados al umbral, no a la pantalla.
function indicadorAnden(a) {
  if(viajeActivo) return;
  const salto=round(2.5*sin(t*4));
  const color=a.foco?'#8bffcc':'#ffce37';
  oval(a.x,a.y+2,7+round(salto/2),2,'#23183480');
  at(a.x,a.y-(enCiudad?34:37)+salto,()=>{
    r(-5,-9,11,10,ink);r(-3,-7,7,9,color);
    for(let i=0;i<9;i++) r(i-9,i-2,19-2*i,2,ink);
    for(let i=0;i<7;i++) r(i-6,i-1,13-2*i,1,color);
    r(-3,-7,7,2,'#fff9b4');r(-5,-1,11,1,'#ffec82');
  });
}
function llamadaAnden(a) {
  if(!a.texto || viajeActivo || mapDrag || desplazamiento || anden.bocadillo) return;
  if(enCiudad && a.cx!==(anden.foco ?? paradaCercana())) return;
  const left=mapX-campus.width/2, top=mapY-campus.height/2;
  if(a.piesX<left+6 || a.piesX>left+campus.width-6 ||
    a.piesY<top+25 || a.piesY>top+campus.height+15) return;
  const llamada=a.texto==='¡Última llamada para Ciudad del Río!';
  const lineas=llamada ? (a.piesY-top-100/mapScale>75
    ? ['¡Última llamada para','Ciudad del Río!'] : ['¡A Ciudad del Río!']) : [a.texto];
  const tam=clamp(round(19/mapScale),11,15);
  g.save();
  g.font=tam+'px Jersey, monospace';
  g.textAlign='center';
  g.textBaseline='middle';
  const w=Math.min(campus.width-12,round(Math.max(...lineas.map(s=>g.measureText(s).width)))+16);
  const h=tam*lineas.length+9;
  const x=round(clamp(a.piesX-(enCiudad? w*.27 : w-8),left+6,left+campus.width-w-6));
  const y=round(a.piesY-(enCiudad?76:38)-h);
  const punta=round(clamp(a.piesX-x+(enCiudad?8:0),8,w-9));
  anden.bocadillo={x,y,w,h,cx:a.cx};
  at(x,y,()=>{
    const papel=a.foco?'#fff5b9':'#fff9e7';
    r(3,3,w-6,h+1,'#17152f5c');
    r(0,3,w,h-6,ink);r(3,0,w-6,h,ink);
    r(2,4,w-4,h-8,papel);r(4,2,w-8,h-4,papel);
    for(let i=0;i<6;i++) r(punta-5+i,h-2+i,11-i*2,2,ink);
    for(let i=0;i<4;i++) r(punta-3+i,h-2+i,7-i*2,1,papel);
    g.fillStyle=ink;
    lineas.forEach((s,i)=>g.fillText(s,round(w/2),round(4+tam*(i+.5)),w-10));
  });
  g.restore();
}
function personalAnden(a) {
  maquinista(a);
  indicadorAnden(a);
  llamadaAnden(a);
}

// Matriz de puntos de tres por cinco. El tablero conserva el destino mientras
// cambia el estado del servicio y avisa en ámbar cuando se cierran las puertas.
const ledTren = {
  A:'010101111101101', B:'110101110101110', C:'111100100100111',
  D:'110101101101110', E:'111100110100111', I:'111010010010111',
  G:'111100101101111', L:'100100100100111', M:'1000111011101011000110001', N:'10011101101110011001',
  O:'111101101101111', P:'110101110100100', R:'110101110101101',
  S:'111100111001111', U:'101101101101111', V:'101101101101010',
};
function cartelTren(x,y,a) {
  const salida=['preparar','subir','salida'].includes(a.fase);
  const destino=enCiudad?'CAMPUS':'CIUDAD';
  const texto=salida?'SALIDA':a.fase==='llegada'?'LLEGADA':
    a.foco?'SUBIR':!quiet && a.ciclo%6>3.4?'EMBARCANDO':destino;
  const color=salida?'#ffac53':a.foco?'#91ffd1':'#ffe076';
  const ancho=Array.from(texto,l=>ledTren[l].length/5+1).reduce((a,b)=>a+b)-1;
  at(x,y,()=>{
    for(const d of [-1,1]) {
      r(d*30-1,-5,3,12,ink);
      r(d*30,-4,1,9,'#a8a8b8');
      r(d*30-3,6,7,2,ink);
    }
    r(-46,-21,93,20,ink);r(-44,-19,89,16,'#3b4962');
    r(-43,-18,87,14,'#152538');r(-42,-20,85,1,'#8fa2a4');
    let xx=-ancho-(texto===destino?6:0);
    for(const letra of texto) {
      const bits=ledTren[letra], w=bits.length/5;
      for(let j=0;j<bits.length;j++) {
        const X=xx+2*(j%w), Y=-16+2*Math.floor(j/w);
        r(X,Y,2,2,bits[j]==='1'?color:'#233349');
        if(bits[j]==='1') r(X,Y,1,1,'#fffad1');
      }
      xx+=2*w+2;
    }
    if(texto===destino) {
      const flecha=round(sin(t*4));
      for(const d of [-1,1]) line(28+flecha,-11+d*4,32+flecha,-11,'#ffb839',2);
      r(23+flecha,-11,9,2,'#ffb839');
    }
    if (ancho>36) return;
    for(const d of [-1,1]) {
      const X=d*40;
      r(X-1,-12,2,3,salida?'#ff8147':'#4aefae');
      if(!quiet && sin(t*5)>0) oval(X,-11,3,3,'#ffffb039');
    }
  });
}
