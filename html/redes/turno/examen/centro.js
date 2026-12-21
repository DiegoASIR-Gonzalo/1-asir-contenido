'use strict';

const centroExamen = (() => {
  const panel=$('centro'),mesa=$('exMesa'),volver=$('exVolver'),reloj=$('exReloj');
  const {banco,temas,mezclar,seleccionar,simulacro,registrar,corregir}=temario;
  const {equipos,crear,orden}=laboratorioExamen;
  const clave='turno-redes:centro-v1';
  const preguntas=new Map(banco.map(q=>[q.id,q]));
  const ejercicio=e=>banco.filter(q=>q.e===e);
  let datos={};
  try { datos=JSON.parse(localStorage.getItem(clave))||{}; } catch {}
  const h=datos.historial??={},vm=datos.vm??={};
  // Cada ejercicio conserva su borrador y su propia máquina. Recupera el guardado anterior.
  const cuaderno=datos.cuaderno??={};
  if(datos.ronda?.origen==='indice'){
    const e=preguntas.get(datos.ronda.ids[0])?.e;
    if(e) cuaderno[e]=datos.ronda;
    delete datos.ronda;
  }
  let lienzo,escena,inicio,estado,temporizador,falloGuardado=false;
  const guardarCentro=()=>{
    try { localStorage.setItem(clave,JSON.stringify(datos)); }
    catch { falloGuardado=true; reloj.textContent='Sin guardar'; }
  };
  const texto=(p,s,c='')=>pieza(p,'p',s,c);
  const fila=p=>pieza(p,'div','','ex-fila');
  const caja=(p=mesa,clase='')=>pieza(p,'div','','ex-caja '+clase);
  const accion=(p,s,f,c='')=>boton(p,s,()=>{fx('click'); f();},'ex-btn '+c);
  const cabecera=(p,s)=>pieza(p,'h2',s);
  function abrirVista(nombre,atras=portada,etiqueta='Centro') {
    clearInterval(temporizador);
    lienzo=null;
    mesa.replaceChildren();
    mesa.className='';
    panel.scrollTop=0;
    $('exTitulo').textContent=nombre;
    volver.textContent='‹ '+etiqueta;
    volver.onclick=()=>{fx('slide');atras();};
    reloj.textContent=falloGuardado?'Sin guardar':'';
  }
  function animar(){
    if(lienzo) arteCentro(lienzo,escena,t-inicio,estado);
  }
  function sala(tipo='aula',paso=0){
    escena=tipo;
    estado=paso;
    inicio=t;
    lienzo=pieza(mesa,'canvas','','ex-arte '+tipo);
    lienzo.width=480;
    lienzo.height=134;
    lienzo.setAttribute('aria-hidden','true');
    // La primera imagen ya muestra la sala incluso antes del primer fotograma.
    arteCentro(lienzo,tipo,1.2,paso);
  }
  function ruta(){
    const dentro=['#centro','#final7'].includes(location.hash);
    if(!dentro&&panel.hidden) return false;
    if(dentro && panel.hidden && index===-1) datos.vuelta='#mapa';
    for(const nodo of document.body.children){
      if(nodo!==panel&&nodo.tagName!=='SCRIPT') nodo.inert=dentro;
    }
    clearInterval(temporizador);
    panel.hidden=!dentro;
    if(!dentro){lienzo=null;return false;}
    menu.close();sheet.close();holding=false;
    if(location.hash==='#final7') historia();
    else portada();
    return true;
  }
  function entrar(final=false) {
    if(viajeActivo) return;
    if(panel.hidden){
      guardar();
      datos.vuelta=location.hash||'#mapa';
      guardarCentro();
    }
    history.pushState(null,'',final?'#final7':'#centro');
    ruta();
    fx('open');
  }
  function salir(){
    const destino=datos.vuelta||'#mapa';
    history.replaceState(null,'',destino);
    ruta();
    recuperarRuta();
    if(phase==='map'&&enCiudad) centrarEdificio('centro');
  }
  $('irCentro').onclick=()=>entrar();
  $('exAudio').onclick=()=>$('sound').click();
  function pendiente(q){return h[q.id]?.pendiente;}
  function dominada(q){return h[q.id]?.racha>0;}
  function porcentaje(lista){return lista.filter(dominada).length+' / '+lista.length;}
  function portada(){
    if(location.hash==='#final7')history.replaceState(null,'','#centro');
    abrirVista('Centro de exámenes',salir,index===-1?'Mapa':'Volver');
    sala();
    const d=pieza(mesa,'div','','ex-destinos');
    const izquierda=pieza(d,'div','','ex-modos');
    const tarjeta=(nombre,detalle,imagen,fn,color)=>{
      const b=accion(izquierda,'',fn,'ex-modo '+color);
      const sello=pieza(b,'span','','ex-sello');
      sello.innerHTML=icon(imagen);
      const p=pieza(b,'span','');
      pieza(p,'strong',nombre);pieza(p,'small',detalle);
    };
    tarjeta('Terminal libre','Windows y tres máquinas Debian','terminal',()=>terminal(),'menta');
    tarjeta('¿Qué comando usarías?','Escribe la orden sin pistas','exam',()=>practicar('orden'),'oro');
    tarjeta('Interpreta la pantalla','Lee el resultado y señala el dato que te piden','pc',()=>practicar('lectura'),'cielo');
    tarjeta('Simulacro del profesor',datos.simulacro?'Retomar la prueba pendiente':'20 preguntas · Nota sobre 10','trophy',preparar,'coral');
    const lado=pieza(d,'div','','ex-lado');
    const todos=temas.slice(1,27).filter((_,i)=>ejercicio(i+1).every(dominada)).length;
    const guia=accion(lado,'',()=>indice(),'cuadernillo');
    pieza(guia,'small','PRÁCTICA 4   ·   '+todos+' / 26');
    pieza(guia,'strong','Los 26 ejercicios  ›');
    const barra=pieza(guia,'span','','ex-progreso');
    pieza(barra,'i','').style.width=todos/26*100+'%';
    accion(lado,'Repasar fallos  ·  '+banco.filter(pendiente).length,repasar,'repaso');
    accion(lado,'07  ·  Cinco minutos para abrir  ›',()=>entrar(true),'nivel7');
    const reciente=Object.values(cuaderno).sort((a,b)=>(b.fecha||0)-(a.fecha||0))[0];
    if(reciente) accion(mesa,'Continuar ejercicio · '+reciente.titulo+'  ›',()=>jugar(reciente),'seguir');
    if(datos.ronda) accion(mesa,'Continuar · '+datos.ronda.titulo+'  ›',()=>jugar(datos.ronda),'seguir');
    if(datos.ultimo) accion(mesa,'Última corrección  ›',()=>informe(datos.ultimo),'seguir');
  }
  function indice(){
    abrirVista('Práctica 4 · Tu cuaderno');
    const p=caja();
    texto(p,'Cada acierto cuenta para el progreso del tema. Si vuelves a fallar, la pregunta queda pendiente. Las tres últimas fichas cubren IPv6, capturas e informes.');
    for(const [a,b,nombre] of [[1,12,'Windows 11'],[13,26,'Debian 13'],[27,29,'Objetivos generales y entrega']]){
      cabecera(p,nombre);
      const grupo=pieza(p,'div','','ex-lista');
      for(let e=a;e<=b;e++){
        const lista=ejercicio(e),ok=lista.every(dominada),tocado=lista.some(q=>h[q.id]);
        const btn=accion(grupo,'',()=>cuaderno[e]
          ?jugar(cuaderno[e]):comenzar(lista,temas[e],false,'indice'),ok?'hecho':tocado?'tocado':'');
        pieza(btn,'b',e<27?String(e).padStart(2,'0'):'＋');
        pieza(btn,'span',(cuaderno[e]?'Continuar · ':'')+temas[e]);pieza(btn,'small',(ok?'✓ ':tocado?'◐ ':'')+porcentaje(lista));
      }
    }
    accion(p,'Laboratorio de configuración',()=>terminal('networkd'),'menta');
  }
  function repasar(){
    abrirVista('Repaso inteligente');
    const p=caja(),fallos=banco.filter(pendiente);
    cabecera(p,fallos.length?fallos.length+' pendientes':'Sin fallos pendientes');
    texto(p,'Practica primero las preguntas que fallaste. Al acertar una, desaparece de pendientes y queda registrada en tu historial.');
    if(fallos.length) accion(p,'Repetir mis fallos',()=>comenzar(seleccionar(fallos,fallos.length,h),'Mis fallos',false,'repaso'),'oro');
    accion(p,'10 preguntas a mi medida',()=>comenzar(seleccionar(banco,10,h),'Repaso inteligente',false,'repaso'),'menta');
    cabecera(p,'Aciertos por tema');
    const grupo=pieza(p,'div','','ex-lista');
    temas.forEach((tema,i)=>{
      const qs=ejercicio(i).filter(q=>h[q.id]);
      if(!qs.length) return;
      const n=qs.reduce((s,q)=>s+h[q.id].intentos,0),mal=qs.reduce((s,q)=>s+h[q.id].errores,0);
      accion(grupo,tema+' · '+(n-mal)+' / '+n,()=>comenzar(seleccionar(ejercicio(i),10,h),tema,false,'repaso'),qs.some(pendiente)?'tocado':'hecho');
    });
    if(!grupo.children.length)texto(p,'Aquí verás tus resultados al responder la primera pregunta.');
  }
  function practicar(tipo) {
    const lista=banco.filter(q=>tipo==='orden'?q.tipo==='orden':q.tipo==='linea'||q.tipo==='lectura'||q.tipo==='elegir'&&q.pantalla);
    const nombre=tipo==='orden'?'¿Qué comando usarías?':'Interpreta la pantalla';
    abrirVista(nombre);
    sala();
    const p=caja();
    cabecera(p,'Elige una tanda');
    for(const [titulo,qs] of [['Windows 11',lista.filter(q=>q.e<=12)],['Debian 13',lista.filter(q=>q.e>12&&q.e!==29)],['Todo mezclado',lista]]){
      const gr=fila(p);
      pieza(gr,'strong',titulo);
      for(const n of [...new Set([Math.min(10,qs.length),qs.length])])
        accion(gr,n===qs.length?'Todas · '+n:n+' preguntas',()=>comenzar(seleccionar(qs,n,h),nombre),'menta');
    }
  }
  function preparar(){
    abrirVista('Simulacro del profesor');
    sala();
    const p=caja();
    cabecera(p,'Diez de Windows y diez de Debian');
    texto(p,'Responde a 20 preguntas sobre comandos, resultados y configuración. Cada acierto vale 0,5 puntos. Verás la corrección al entregar. El tiempo sigue corriendo si sales.');
    if(datos.simulacro){
      accion(p,'Continuar el simulacro guardado',()=>jugar(datos.simulacro),'oro');
      return;
    }
    const gr=fila(p);
    for(const n of [0,10,20,30])accion(gr,n?n+' min':'Sin límite',()=>comenzar(simulacro(h),'Simulacro',true,'portada',n),'oro');
  }
  function comenzar(lista,titulo,examen=false,origen='portada',minutos=0){
    const ronda={titulo,ids:lista.map(q=>q.id),respuestas:[],examen,origen,fin:minutos?Date.now()+minutos*60000:0};
    if(origen==='indice' && lista[0].e===26)ronda.maquina={...crear('interfaces'),faltaDig:true};
    if(origen==='indice')cuaderno[lista[0].e]=ronda;
    else datos[examen?'simulacro':'ronda']=ronda;
    guardarCentro();
    jugar(ronda);
  }
  const faltaSudo=(q,valor)=>q.respuesta.startsWith('sudo ') && !/^sudo\s+/.test(valor.trim());
  function avisoSudo(p,q,valor){
    if(!faltaSudo(q,valor))return;
    const aviso=pieza(p,'div','','ex-respuesta');
    texto(aviso,'Cuenta como acierto. En Debian, si tu usuario necesita permisos de administrador, añade sudo al principio.');
    pieza(aviso,'pre','sudo '+valor.trim());
  }
  function solucion(p,q,valor,ok){
    const box=pieza(p,'div','','ex-respuesta '+(ok?'bien':'mal'));
    pieza(box,'strong',ok?'Bien hecho':'Para repasar');
    if(!ok) {
      texto(box,'Tu respuesta');
      pieza(box,'pre',valor||'Sin responder');
      texto(box,'Una respuesta válida');
      pieza(box,'pre',q.respuesta);
    }
    texto(box,q.motivo);
    if(ok)avisoSudo(p,q,valor);
  }
  function campo(p,etiqueta,tipo='input'){
    const el=pieza(p,tipo,'');
    el.setAttribute('aria-label',etiqueta);
    el.autocomplete='off';el.spellcheck=false;el.autocapitalize='off';
    return el;
  }
  function formulario(p,q,responder,borrador='',guardarBorrador=()=>{}){
    const f=pieza(p,'form','','ex-pregunta');
    if(q.pantalla) pieza(f,'pre',q.pantalla,'ex-negro');
    if(q.lineas||q.opciones){
      const grupo=pieza(f,'div','',q.lineas?'ex-negro ex-lineas':'ex-opciones');
      if(q.lineas) texto(grupo,'Selecciona una línea');
      for(const v of q.lineas||mezclar(q.opciones)){
        const b=accion(grupo,v,()=>responder(v));
        b.type='button';
      }
      return;
    }
    let leer;
    if(q.campos||q.tabla){
      const entradas=[];
      if(q.campos)cabecera(f,q.e===1?'Propiedades de red':'Configuración IPv6');
      if(q.tabla)texto(f,'NetworkManager a la izquierda · networkd a la derecha');
      for(const [i,[k,...op]] of (q.tabla||Object.entries(q.campos)).entries()){
        const l=pieza(f,'label','','ex-campo');
        pieza(l,'span',k);
        const opciones=q.tabla?mezclar(op):k.startsWith('Asignación')?['Automática','Manual']:null;
        const el=campo(l,k,opciones?'select':'input');
        if(opciones){
          el.add(new Option('Elegir…',''));
          opciones.forEach(v=>el.add(new Option(v,v)));
        }
        el.value=borrador.split('\n')[i]||'';
        if(q.tabla){
          const resto=pieza(l,'span','—');
          el.onchange=()=>resto.textContent=el.value?op.find(v=>v!==el.value):'—';
          el.onchange();
        }
        entradas.push(el);
      }
      leer=()=>entradas.map(el=>el.value.trim()).join('\n');
    }else{
      const el=campo(f,'Tu respuesta',q.tipo==='archivo'?'textarea':'input');
      el.placeholder=q.tipo==='archivo'?'Escribe el contenido del archivo…':q.tipo==='lectura'?'Escribe tu respuesta…':'Escribe el comando…';
      el.value=borrador;
      leer=()=>el.value;
      el.focus({preventScroll:true});
    }
    f.oninput=()=>guardarBorrador(leer());
    f.onsubmit=e=>{e.preventDefault();if(leer().trim())responder(leer());};
    pieza(f,'button','Responder  ↵','ex-btn menta');
  }
  function jugar(s){
    const i=s.respuestas.length,q=preguntas.get(s.ids[i]);
    if(!q||s.fin&&Date.now()>=s.fin) return entregar(s);
    if(s.origen==='indice'){
      s.fecha=Date.now();
      guardarCentro();
    }
    const atras=s.origen==='indice'?indice:s.origen==='repaso'?repasar:portada;
    abrirVista(s.titulo,atras,'Guardar y salir');
    function actualizar(){
      if(!s.fin)return;
      const n=Math.ceil((s.fin-Date.now())/1000);
      if(n<=0) return entregar(s);
      reloj.textContent=Math.floor(n/60)+':'+String(n%60).padStart(2,'0');
    }
    if(s.fin){temporizador=setInterval(actualizar,500);actualizar();}
    const p=caja(mesa,'ex-hoja');
    const gr=fila(p);
    pieza(gr,'strong',(q.e<=12?'Windows 11':q.e<=26?'Debian 13':'Práctica')+'   ·   '+(i+1)+' / '+s.ids.length);
    if(!s.examen)pieza(gr,'small',(q.e<=26?'Ej. '+q.e+'  ·  ':'')+temas[q.e]);
    const barra=pieza(p,'span','','ex-progreso');
    pieza(barra,'i','').style.width=(i+1)*100/s.ids.length+'%';
    cabecera(p,q.pregunta);
    let hecho=false;
    function responder(valor){
      if(hecho)return;
      hecho=true;
      if(s.fin&&Date.now()>=s.fin)return entregar(s);
      const ok=corregir(q,valor);
      s.respuestas.push({valor,ok});
      s.borrador='';
      if(!s.examen)registrar(h,q,ok);
      guardarCentro();
      if(s.examen){fx('next');return jugar(s);}
      fx(ok?'ok':'bad');
      p.querySelector('form').inert=true;
      acciones.remove();
      solucion(p,q,valor,ok);
      if(!ok && s.origen==='indice' && ['orden','archivo'].includes(q.tipo)) texto(p,'Aplicamos el ejemplo correcto para continuar la práctica.');
      if(q.tipo==='orden' && s.origen==='indice') {
        // Un equipo por ejercicio. Cada orden deja huella para la siguiente comprobación.
        s.maquina??=crear(q.e<=12?'win':q.e>=17&&q.e<=20?'networkd':q.e>=21?'interfaces':'nm');
        const [salida,modo]=orden(s.maquina,q.respuesta);
        if(!salida&&q.id==='26-localizar')texto(p,'La shell no devuelve ninguna ruta en esta máquina.');
        if(salida && modo!=='editor') pieza(p,'pre',salida.replace(/\x1b\[[\d;]*m/g,''),'ex-negro');
        guardarCentro();
      }
      if(q.tipo==='archivo' && s.origen==='indice'){
        valor=q.respuesta;
        const m=s.maquina??=crear(q.e===22||q.e===23?'interfaces':'networkd');
        const {archivoDNS,archivoInterfaces,archivoDHCP,archivoFijo}=redTaller.rutas;
        if(q.e===19) { delete m.archivos[archivoDHCP];m.archivos[archivoFijo]=valor; }
        if(q.e===18) m.archivos[archivoDHCP]=valor;
        if(q.e===22||q.e===23) {
          if(q.id==='22-nameserver')m.archivos[archivoDNS]=valor;
          else m.archivos[archivoInterfaces]='auto lo\niface lo inet loopback\n'+valor;
        }
        guardarCentro();
      }
      const b=accion(p,i+1===s.ids.length?'Ver resultado':'Siguiente  ›',()=>jugar(s),'oro');
      b.focus();
    }
    formulario(p,q,responder,s.borrador,v=>{s.borrador=v;guardarCentro();});
    const acciones=fila(p);
    accion(acciones,s.examen?'Dejar en blanco':'Ver solución y marcar fallo',()=>responder(''));
    if(s.examen)accion(acciones,'Entregar ahora',()=>{
      acciones.replaceChildren();
      accion(acciones,'Entregar con las restantes en blanco',()=>entregar(s),'coral');
      accion(acciones,'Seguir',()=>jugar(s));
    });
  }
  function entregar(s){
    clearInterval(temporizador);
    if(s.entregado)return informe(s);
    s.entregado=true;
    while(s.respuestas.length<s.ids.length)s.respuestas.push({valor:'',ok:false});
    delete s.maquina;
    if(s.examen)s.ids.forEach((id,i)=>registrar(h,preguntas.get(id),s.respuestas[i].ok));
    if(s.origen==='indice')delete cuaderno[preguntas.get(s.ids[0]).e];
    else delete datos[s.examen?'simulacro':'ronda'];
    datos.ultimo=s;
    guardarCentro();fx('finish');informe(s);
  }
  function informe(s){
    abrirVista('Corrección');
    sala('nota');
    const p=caja(),errores=s.ids.filter((id,i)=>!s.respuestas[i].ok).map(id=>preguntas.get(id));
    const bien=s.ids.length-errores.length;
    cabecera(p,bien+' de '+s.ids.length+' aciertos  ·  '+(10*bien/s.ids.length).toFixed(1).replace('.',',')+' / 10').className='ex-nota';
    if(errores.length)accion(p,'Repetir solo los fallos',()=>comenzar(errores,'Segunda vuelta'),'oro');
    accion(p,'Volver al cuaderno',indice,'menta');
    s.ids.forEach((id,i)=>{
      const q=preguntas.get(id),{valor,ok}=s.respuestas[i];
      const d=pieza(p,'details','');
      pieza(d,'summary',(ok?'✓ ':'× ')+q.pregunta);
      if(q.pantalla||q.lineas)pieza(d,'pre',q.pantalla||q.lineas.join('\n'),'ex-negro');
      if(ok)pieza(d,'pre',valor);
      solucion(d,q,valor,ok);
      d.open=!ok || faltaSudo(q,valor);
    });
  }

  function terminal(id=datos.equipo||'win'){
    datos.equipo=id;
    abrirVista('Terminal libre');
    mesa.className='ex-lab';
    const m=vm[id]??=crear(id);
    const win=id==='win';
    const controles=fila(mesa);
    const elegir=campo(controles,'Máquina','select');
    for(const [k,v] of Object.entries(equipos))elegir.add(new Option(v,k));
    elegir.value=id;elegir.onchange=()=>terminal(elegir.value);
    const selector=campo(controles,'Avería','select');
    for(const [k,v] of [['','Provocar avería…'],['dns','DNS incorrecto'],['gateway','Sin puerta'],['ip','Sin IPv4']])selector.add(new Option(v,k));
    selector.onchange=()=>{
      if(!selector.value)return;
      m.activa[selector.value]=selector.value==='dns'?'192.168.10.99':'';
      anotar('Se ha cambiado el estado de la interfaz. Comprueba qué ha dejado de funcionar.');
      selector.value='';input.focus();
    };
    if(win)accion(controles,'Propiedades de Ethernet',()=>propiedades(m),'cielo');
    accion(controles,'Restablecer esta VM',()=>{
      const confirmar=caja(mesa);
      texto(confirmar,'Se borrarán solo los cambios y el historial de esta máquina.');
      accion(confirmar,'Restablecer',()=>{vm[id]=crear(id);guardarCentro();terminal(id);},'coral');
      accion(confirmar,'Cancelar',()=>confirmar.remove());
      confirmar.scrollIntoView();
    });
    const ayuda=pieza(mesa,'details','');
    pieza(ayuda,'summary','Datos del aula y órdenes de ejemplo');
    texto(ayuda,'Red 192.168.10.0/24 · IP fija .42 · Puerta .1 · DNS .53 · Impresora .80 · Perfil Puesto · enp0s3. Las averías afectan al estado activo. Recupera los valores guardados o renueva el DHCP.');
    pieza(ayuda,'pre',orden(m,'help')[0]);
    const cajaTerm=pieza(mesa,'div','','ex-terminal');
    const log=pieza(cajaTerm,'pre','');
    log.setAttribute('role','log');
    const f=pieza(cajaTerm,'form','');
    const prompt=pieza(f,'span','');
    const input=campo(f,'Orden de terminal');
    input.placeholder='help';
    const ejecutar=pieza(f,'button','↵','ex-btn menta');
    ejecutar.setAttribute('aria-label','Ejecutar');
    function mostrar(){
      log.textContent=[equipos[id]+' · Simulación local · '+(win?'PowerShell (administrador)':'Bash')+'\nEscribe help para ver las órdenes. ↑ ↓ historial · Tab completar',...m.log].join('\n');
      log.scrollTop=log.scrollHeight;
      prompt.textContent=win?'PS C:\\Aula> ':redTaller.prompt(m,'user@aula:~$ ');
    }
    function anotar(v){
      m.log.push(v.replace(/\x1b\[[\d;]*m/g,''));
      m.log=m.log.slice(-75);
      guardarCentro();mostrar();
    }
    function editar(ruta){
      const editor=caja(cajaTerm,'ex-editor');
      pieza(editor,'strong','GNU nano · '+ruta);
      const area=campo(editor,'Contenido del archivo','textarea');
      area.value=m.borradores[ruta]??m.archivos[ruta]??'';
      area.oninput=()=>{m.borradores[ruta]=area.value;guardarCentro();};
      f.hidden=true;log.hidden=true;
      const cerrar=guardar=>{
        if(guardar)m.archivos[ruta]=area.value;
        delete m.borradores[ruta];
        editor.remove();f.hidden=false;log.hidden=false;
        anotar(guardar?'Guardado: '+ruta:'Edición cancelada.');
        input.focus();
      };
      accion(editor,'Guardar y salir',()=>cerrar(true),'menta');
      accion(editor,'Descartar',()=>cerrar(false));
      area.focus();
    }
    let pos=m.hist.length;
    const ejemplos=[...new Set(banco.filter(q=>q.tipo==='orden'&&(q.e<=12)===win).map(q=>q.respuesta))];
    input.onkeydown=e=>{
      if(['ArrowUp','ArrowDown'].includes(e.key)){
        e.preventDefault();pos=clamp(pos+(e.key==='ArrowUp'?-1:1),0,m.hist.length);input.value=m.hist[pos]||'';
      }
      if(e.key==='Tab'&&!e.shiftKey&&input.value){
        const opciones=ejemplos.filter(x=>x.toLowerCase().startsWith(input.value.toLowerCase()));
        if(!opciones.length)return;
        e.preventDefault();
        let prefijo=opciones[0];
        while(!opciones.every(x=>x.startsWith(prefijo)))prefijo=prefijo.slice(0,-1);
        input.value=prefijo;
        if(opciones.length>1)anotar(opciones.slice(0,8).join('\n'));
      }
    };
    f.onsubmit=e=>{
      e.preventDefault();
      const v=input.value.trim();if(!v)return;
      m.hist=[...m.hist,v].slice(-60);pos=m.hist.length;input.value='';
      fx('key');
      if(['cls','clear'].includes(v)){m.log=[];mostrar();guardarCentro();return;}
      const [out,modo,ruta]=orden(m,v);
      anotar(prompt.textContent+v+'\n'+out);
      if(modo==='editor')editar(ruta);
      else input.focus();
    };
    mostrar();input.focus({preventScroll:true});guardarCentro();
  }
  function propiedades(m){
    abrirVista('Ethernet · Windows 11',()=>terminal('win'),'Terminal');
    const p=caja();
    const a=m.activa;
    cabecera(p,'Editar configuración de red');
    const valores={};
    for(const [key,nombre,valor] of [['modo','Asignación de IP',a.modo],['ip','Dirección IPv4',a.ip.split('/')[0]],['prefijo','Longitud de prefijo',a.ip.split('/')[1]||24],['gateway','Puerta de enlace',a.gateway],['metodo','Asignación de DNS',a.dnsManual?'manual':'auto'],['dns','DNS preferido',a.dns]]){
      const label=pieza(p,'label','','ex-campo');
      pieza(label,'span',nombre);
      const select=['modo','metodo'].includes(key);
      const el=valores[key]=campo(label,nombre,select?'select':'input');
      if(select){el.add(new Option('Automática (DHCP)','auto'));el.add(new Option('Manual','manual'));}
      el.value=valor;
    }
    function cambio(){
      for(const k of ['ip','prefijo','gateway'])valores[k].disabled=valores.modo.value==='auto';
      valores.dns.disabled=valores.metodo.value==='auto';
    }
    valores.modo.onchange=valores.metodo.onchange=cambio;cambio();
    const aviso=texto(p,'');
    accion(p,'Guardar',()=>{
      const {ip,prefijo,gateway,dns,modo,metodo}=Object.fromEntries(Object.entries(valores).map(([k,v])=>[k,v.value.trim()]));
      const ipv4=s=>/^(\d{1,3}\.){3}\d{1,3}$/.test(s)&&s.split('.').every(n=>+n<=255);
      if(modo==='manual'&&(!ipv4(ip)||!ipv4(gateway)||!/^\d+$/.test(prefijo)||+prefijo>32)||metodo==='manual'&&!ipv4(dns)) {
        aviso.textContent='Revisa las direcciones y el prefijo (0–32).';return;
      }
      Object.assign(a,{modo,ip:modo==='auto'?'192.168.10.42/24':ip+'/'+prefijo,gateway:modo==='auto'?'192.168.10.1':gateway,dnsManual:metodo==='manual'?dns:'',dns:metodo==='manual'?dns:'192.168.10.53'});
      guardarCentro();terminal('win');
    },'menta');
  }

  // Episodio independiente. Solo se abre el portal cuando hay evidencias de las dos máquinas.
  function examenFinal(){
    const ids=['27-ipv6','28-leer','28-traza','7-abno','7-pid','29-informe'];
    comenzar(ids.map(id=>preguntas.get(id)),'Examen corto · Nivel 7');
  }
  function historia(){
    const nivel=datos.final??={paso:0,fallos:0,pruebas:[],pistas:0};
    const i=nivel.paso;
    abrirVista('07 · Cinco minutos para abrir');
    sala('final',i>9?5:i>=8?3:i>=5?2:i>=3?1:0);
    if(i>1 && i<=9) inicio-=2;
    if(i===1) fx('blind');
    const p=caja(mesa,'ex-historia');
    if(i===0){
      cabecera(p,'07:55 · IES Gonzalo Nazareno');
      texto(p,'«El portal del examen no abre. Primero revisa la conexión del PC con Debian. Después averigua qué programa usa el puerto 443 del servidor Windows.»','bocata');
      texto(p,'Completa nueve pruebas y comprueba que puedes abrir el examen por HTTPS. No hay límite de tiempo. Puedes salir y continuar después.');
      accion(p,'Subir la persiana y empezar',()=>{nivel.paso++;guardarCentro();historia();},'oro');
      accion(p,'Examen corto',examenFinal);
      return;
    }
    const guion=capituloFinal(nivel);
    guardarCentro();
    if(i>guion.length){
      cabecera(p,'08:00 · Ya pueden pasar');
      texto(p,'«Ya veo el formulario del examen. Gracias por dejar las pruebas en el informe. Voy a abrir el aula.»','bocata');
      texto(p,'Portal del aula · HTTP 200   ✓    |    Intentos fallidos · '+nivel.fallos+'    |    Ayudas · '+nivel.pistas);
      for(const evidencia of nivel.pruebas)texto(p,'✓ '+evidencia);
      accion(p,'Repetir el nivel',()=>{delete datos.final;guardarCentro();historia();});
      accion(p,'Examen corto',examenFinal,'menta');
      accion(p,'Centro de exámenes',portada,'oro');
      return;
    }
    const q=guion[i-1];
    const gr=fila(p);
    pieza(gr,'strong',q.titulo);
    pieza(gr,'small','Prueba '+i+' de '+guion.length);
    texto(p,q.pregunta,'bocata');
    const aviso=texto(p,'');
    formulario(p,q,v=>{
      if(!corregir(q,v)){
        nivel.fallos++;fx('bad');
        const asociada=preguntas.get(['','27-ip','27-ipv6','28-leer','28-traza','9-tcp','7-abno','7-pid','22-web','29-informe'][i]);
        if(asociada)registrar(h,asociada,false);
        aviso.className='ex-respuesta mal';
        aviso.textContent='Revisa la prueba. '+q.pista;
        guardarCentro();return;
      }
      fx('ok');nivel.paso++;
      nivel.pruebas.push(q.evidencia);
      guardarCentro();
      p.querySelector('form').remove();
      herramientas.remove();
      aviso.className='ex-respuesta bien';aviso.textContent=q.motivo;
      avisoSudo(p,q,v);
      if(q.salida)pieza(p,'pre',q.salida,'ex-negro');
      const b=accion(p,i===guion.length?'Abrir el aula':'Continuar  ›',()=>{historia();if(i===guion.length)fx('finish');},'menta');
      b.focus();
    },nivel.borrador?.paso===i?nivel.borrador.valor:'',valor=>{nivel.borrador={paso:i,valor};guardarCentro();});
    const herramientas=fila(p);
    accion(herramientas,'Pedir ayuda al profesor',()=>{
      nivel.pistas++;guardarCentro();
      aviso.textContent=q.pista;aviso.className='ex-respuesta';
      accion(herramientas,'Ver cómo se hace',()=>{pieza(aviso,'pre',q.respuesta);texto(aviso,q.motivo);});
    });
    if(nivel.pruebas.length){
      const d=pieza(p,'details','');pieza(d,'summary','Mi parte de incidencias');
      nivel.pruebas.forEach(v=>texto(d,'✓ '+v));
    }
    accion(herramientas,'Reiniciar',()=>{
      accion(herramientas,'Confirmar reinicio del 07',()=>{delete datos.final;guardarCentro();historia();},'coral');
    });
  }
  return {entrar,ruta,animar};
})();
