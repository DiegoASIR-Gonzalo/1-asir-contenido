'use strict';

// Paseo al este del instituto. La entrada de cada edificio coincide con el eje de su marcador.
function anexoEn(x,y) {
  for (const id of ['oficina','guardia']) {
    const u=x-edificiosCampus[id].x;
    if (u>=-109 && u<=196 && y>=-22+Math.abs(u+20)/2 && y<=224-Math.abs(u-108)/2) return id;
  }
}
function construirAnexos() {
  const inicio = cable.findIndex(([x]) => x === edificiosCampus.taller.x);
  for (let tramo = inicio; tramo < cable.length - 1; tramo++) {
    const [x,y] = cable[tramo], [a,b] = cable[tramo+1];
    if (a===x) continue;
    stripe(x,y,a,b,28,'#b88359');
    stripe(x,y,a,b,26,'#f3d49a');
    const d = Math.sign(b-y);
    for(let i=8;i<a-x;i+=18) line(x+i-24,y+d*(i+24)/2,x+i+24,y+d*(i-24)/2,'#d7ad74');
  }
  // Los jardines enmarcan el paseo y dejan libres las entradas.
  for (const [x,y] of [[1305,40],[1655,-18],[1780,126],[1880,29],[2229,27],[2280,306]]) {
    for(let i=0;i<4;i++) {
      hedge(x+18*i,y+9*i,18,14);
      for(let j=0;j<5;j++)r(x+18*i+j*3-5,y+9*i+j-5,2,2,j%2?'#fff39c':'#f77958');
    }
  }
  for(const id of ['oficina','guardia']){
    const x=edificiosCampus[id].x;
    const lab=id==='guardia';
    tile(x+22,184,301,245,6,'#a47757','#866453','#865a45');
    tile(x+22,178,295,239,3,lab?'#b4bfc0':'#ffdfaa','#bb9e78','#997961');
    for(let j=0;j<12;j++) {
      const X=x-5+j*23;
      line(X,48+j*11.5,X-225,160.5+j*11.5,lab?'#97a8af':'#eac58c');
    }
    at(x,0,()=>{
      const borde=lab?'#253451':'#87404b';
      const pared=lab?'#587692':'#e49658';
      const brillo=lab?'#8bf7e5':'#fff0bb';
      block(-15,82,216,94,5,'#43314a66',borde,borde);
      block(-14,69,216,94,94,lab?'#425770':'#cb744d',pared,borde);
      panel(-108,22,216,94,()=>{
        for(let j=0;j<2;j++) {
          const y=10+j*42;
          for(let k=0;k<8;k++) {
            const X=6+k*26;
            if (j && [3,4].includes(k)) continue;
            r(X-2,y-2,24,34,borde);
            r(X,y,20,30,lab?'#142d4b':'#397998');
            for(let u=0;u<3;u++){
              r(X+1+u*6,y+1,5,21,lab?'#1f4860':'#8bd2d5');
              if(lab) for(let m=0;m<5;m++)r(X+1+u*6,y+3+m*4,4,2,m===u?'#50d5c6':'#152b4e');
            }
            if (!lab) for(let u=0;u<5;u++)r(X-2+u*5,y-3,5,8,u%2?'#fff0bd':'#c44540');
            r(X-2,y+30,24,3,brillo);
          }
        }
        r(0,44,216,4,borde);
        r(0,44,216,1,brillo);
        r(85,51,46,43,borde);
        for(let k=0;k<2;k++){
          r(88+k*21,54,19,40,'#1c344f');
          r(89+k*21,55,17,26,lab?'#306785':'#699aaa');
          r(103+k*7,73,2,8,brillo);
        }
      });
      panel(108,130,94,94,()=>{
        for(let j=0;j<7;j++){
          r(4+j*13,5,9,83,lab?'#344b6b':'#b96243');
          for(let i=0;i<2;i++)r(5+j*13,12+i*39,7,26,lab?'#112b46':'#434263');
        }
      },-1);
      block(-14,-25,219,97,5,lab?'#354965':'#f1b265',brillo,borde);
      if (lab) {
        for(let j=0;j<3;j++){
          const a=10+j*53;
          block(a,-8+j*26.5,38,38,16,'#95acbd','#536780','#344463');
          for(let k=0;k<4;k++)line(a-35,1+j*26.5+k*3,a-11,13+j*26.5+k*3,'#213d55',2);
        }
        r(140,-14,4,70,ink);
        for(let j=0;j<4;j++)line(130,-11+j*7,152,-11+j*7,'#c2d2d7',2);
      } else {
        for(let j=0;j<39;j++) {
          const X=-109+j*1.25, Y=15-j*2;
          line(X,Y,X+216,Y+108,j%3?'#ae4139':'#ff9454',4);
          line(X+95-j*2.5,Y-47+j,X+311-j*2.5,Y+61+j,'#883c45',3);
        }
        line(-61,-61,155,47,'#ffb96a',5);
        for(let j=0;j<2;j++){
          const u=j*130;
          block(-23+u,-27+u/2,18,18,29,'#ffe0a6','#a84f3b','#803640');
          block(-23+u,-56+u/2,20,20,5,'#75404a','#ff965c','#973548');
        }
      }
      if (lab) {
        // Galería lateral de climatización con rejillas y conducciones exteriores.
        block(188,152,45,71,49,'#688698','#2f4560','#1e334d');
        for (let j=0;j<3;j++) {
          const X=171+j*19, Y=164-j*9.5;
          for (let k=0;k<8;k++) line(X,Y+k*4,X+13,Y-6+k*4,'#7197a8',2);
        }
        for (let k=0;k<3;k++) {
          line(129+k*7,126-k*3,129+k*7,156-k*3,'#182845',5);
          line(130+k*7,126-k*3,130+k*7,156-k*3,'#9bafbf',2);
        }
        line(-104,67,105,171,'#8ceae4',2);
      } else {
        // Reloj en relieve sobre el tejado.
        block(0,20,34,32,49,'#fca85c','#ffdfa0','#9e5441');
        poly('#8e3542',-36,-12,0,-55,36,-12,0,6);
        poly('#dc5540',-36,-12,0,-55,0,6);
        oval(-15,8,12,14,'#713748');
        oval(-15,8,10,12,'#fff2c4');
        for(let j=0;j<12;j++)r(-15+8*sin(j*Math.PI/6),8+9*Math.cos(j*Math.PI/6),2,2,'#b55c48');
        line(-15,8,-19,1,ink,2);
        line(-15,8,-9,4,ink,2);
      }
      block(-23,111,51,16,5,brillo,pared,borde);
      for(let j=0;j<3;j++)block(-22-j*6,159+j*3,45,7,6-j*2,'#fff0c8','#c18462','#855449');
    });
    for(const a of [-146,147]) {
      bench(x+a,210);
      lamp(x+a+33,222);
    }
    for (const [a,b] of [[-215,180],[-170,147],[-123,89],[231,176],[207,236],[-55,339],[95,369]])
      grove.push([x+a,b,20+round(rand(a)*6),!lab && a<0]);
  }
  for(let i=0;i<18;i++) for(const y of [-100,442,518])
    grove.push([1280+65*i,y+rand(i+y)*34,22,i%4===0]);
  for(const [x,y] of [[1270,79],[1298,106],[1746,77],[1818,95],[1852,116],[1886,90],[2268,44],[2328,165],[2300,210]])
    grove.push([x,y,21+round(rand(x)*6),x%3===0]);
}
function animarAnexos() {
  for(let j=0;j<3;j++){
    const x=2080+j*53,y=-5+j*26.5;
    oval(x,y,15,8,ink);
    for(let k=0;k<4;k++){
      const a=t*3+j+k*Math.PI/2;
      line(x,y,x+12*Math.cos(a),y+6*sin(a),'#8da7bc',3);
    }
    oval(x,y,4,2,'#ecf4da');
  }
  oval(2211,-15,3,3,sin(t*4)>0?'#ff634e':'#8d3942');
  const f=(t*.11)%2;
  const u=1-Math.abs(1-f);
  pupil(1421+59*u,174+29.5*u,'#b84359',round(sin(t*9)*2),f>1);
  pupil(2128+57*u,237+28.5*u,'#4e79cb',round(sin(t*9)*2),f>1);
  for (const x of [1510,2070]) {
    const abierto=sin(t*.9+x)>.75;
    if (abierto) poly('#fff4ac66',x-11,167,x+10,178,x-3,190,x-29,177);
    for(let k=0;k<3;k++)r(x-11+k*5,132+k*2,3,2,abierto?'#fff5b9':'#89e9c2');
  }
}
