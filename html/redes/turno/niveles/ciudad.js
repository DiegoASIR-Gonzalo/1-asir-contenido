'use strict';

// Un encargo reúne las consultas, su salida simulada y las acciones sobre la maqueta.
// Las pruebas del examen usan datos distintos y nunca escriben en la partida.
const redCiudad = (() => {
  const consulta = (texto, comandos, salida, pista, explicacion) =>
    ({ texto, comandos: comandos.split('|'), salida, pista, explicacion });
  const decidir = (texto, opciones, ok, pista, razon) => ({ tipo:'decision', texto, opciones, ok, pista, razon });
  const cable = (texto, opciones, ok, pista, razon) => ({ tipo:'cable', texto, opciones, ok, pista, razon });
  const sello = (texto,opciones,ok,pista,razon) => ({tipo:'sello',texto,opciones,ok,pista,razon});
  const prueba = (texto, respuestas, razon) => ({ texto, respuestas:respuestas.split('|'), razon });
  const normalizar = s => s.trim().replace(/\s+/g,' ');
  function acepta(orden, opciones, linux=false) {
    const clave = s => linux ? normalizar(s) : normalizar(s).toLowerCase();
    return opciones.some(s => clave(s) === clave(orden));
  }
  // Métrica total de Windows (interfaz + ruta). Solo se compara a igual prefijo.
  function elegirRuta(ip, rutas) {
    const valor = s => s.split('.').reduce((n,b) => n*256+Number(b),0);
    return rutas.map(([red,via,metrica],i)=>{
      const [base,bits]=red.split('/');
      const tam=2**(32-Number(bits));
      return {i,bits:Number(bits),metrica,coincide:Math.floor(valor(ip)/tam)===Math.floor(valor(base)/tam)};
    }).filter(r=>r.coincide).sort((a,b)=>b.bits-a.bits || a.metrica-b.metrica)[0]?.i;
  }
  const letras = ['A','B','C'];
  function despacho(rutas, envios) {
    return envios.map(([ip,razon])=>({
      tipo:'ruta', texto:'Envía el paquete a '+ip+'.', ip, opciones:rutas.map(([red,via],i)=>letras[i]+' · '+red+' → '+via),
      ok:elegirRuta(ip,rutas), pista:'Descarta las redes que no incluyen el destino. Gana el prefijo más largo. Si empatan, mira la métrica total.',razon,
    }));
  }
  function tabla(rutas) {
    return '    Red de destino     Siguiente salto   Métrica total\n'+
      rutas.map(([red,via,m],i)=>letras[i]+'   '+red.padEnd(19)+via.padEnd(18)+m).join('\n');
  }
  const local=[['0.0.0.0/0','192.168.8.1',10],['192.168.8.0/24','En vínculo',35],['10.0.0.0/8','192.168.8.2',15]];
  const tunel=[['10.23.0.0/16','10.1.1.2',20],['10.0.0.0/8','10.1.1.1',5],['10.23.7.0/24','10.1.1.3',80]];
  const enlace=[['0.0.0.0/0','192.168.4.1',45],['0.0.0.0/0','10.44.0.1',15],['192.168.4.0/24','En vínculo',65]];
  const salidaRuta=(rutas,cmd='route print|route print -4')=>consulta(
    cmd.startsWith('route')?'En CMD, muestra la tabla de rutas IPv4 del equipo.':'En PowerShell, consulta las rutas con el cmdlet de red.',
    cmd,tabla(rutas),cmd.startsWith('route')?'La orden contiene route y la palabra inglesa para imprimir.':'Combina Get-Net con el nombre inglés de ruta.',
    'Hemos resumido las columnas de Windows. «En vínculo» significa que se llega directamente por esa interfaz.');
  const config=consulta('Averigua la IPv4 y la puerta de enlace del PC de taquilla.',
    'ipconfig|ipconfig /all|Get-NetIPConfiguration',
    'Ethernet · Taquilla\nIPv4              192.168.8.34 /24\nPuerta de enlace  192.168.8.1',
    'En Windows puedes consultar la configuración IP sin parámetros.', 'La puerta es la dirección del router dentro de tu red.');
  const encargosRutas=[
    {
      id:'muelle',nombre:'El primer envío',inicio:'La taquilla del puerto manda un billete a la impresora y una copia a la nube. ¿Salen los dos por el router?',
      consultas:[salidaRuta(local)],acciones:despacho(local,[
        ['192.168.8.52','La impresora está en la misma /24. La taquilla le envía la trama directamente.'],
        ['1.1.1.1','Ninguna red más concreta incluye ese destino. Se usa 0.0.0.0/0 por 192.168.8.1.'],
        ['10.8.4.6','Los destinos que empiezan por 10 entran en la /8. Aquí el siguiente salto es 192.168.8.2.']]),
      resumen:'Un destino local se alcanza directamente. La ruta por defecto cubre lo que no encaja en otra más concreta.',
    },{
      id:'desvio',nombre:'El desvío de mercancías',inicio:'Han unido tres almacenes por VPN. Una ruta cuesta mucho más y aun así tiene que ganar en uno de los envíos.',
      consultas:[salidaRuta(tunel,'Get-NetRoute|Get-NetRoute -AddressFamily IPv4')],
      acciones:despacho(tunel,[
        ['10.23.7.90','Coinciden las tres. /24 concreta tres octetos y gana aunque su métrica sea 80.'],
        ['10.23.70.9','El tercer octeto es 70, no 7. De las dos rutas que quedan, gana /16.'],
        ['10.8.7.90','Solo coincide la ruta 10.0.0.0/8. El segundo octeto ya es distinto de 23.']]),
      resumen:'Primero se compara la longitud del prefijo. La métrica solo deshace empates entre prefijos igual de específicos.',
    },{
      id:'doble',nombre:'Dos salidas a Internet',inicio:'El portátil tiene cable y wifi. El técnico quiere saber qué enlace usa para Internet y qué pasaría con IPv6.',
      consultas:[salidaRuta(enlace),consulta('Saca ahora solo las rutas IPv6.','route print -6|Get-NetRoute -AddressFamily IPv6',
        'IPv6 · rutas activas\nIf  Métrica  Prefijo          Siguiente salto\n12       30  ::/0             fe80::1\n12      286  fe80::/64        En vínculo',
        'Con route print puedes filtrar por la versión del protocolo.', 'En IPv6, ::/0 hace el mismo papel que 0.0.0.0/0 en IPv4.')],
      acciones:[...despacho(enlace,[['9.9.9.9','Dos rutas /0. La métrica total 15 gana a 45.'],['192.168.4.66','El destino está en la red local /24. Aquí la métrica 65 no impide usarla.']]),
        decidir('¿Cuál es el siguiente salto para 2001:db8:20::8?',['10.44.0.1','fe80::1 por la interfaz 12','El propio destino'],1,'Busca la fila ::/0 de la salida IPv6.','La puerta IPv6 puede tener dirección de enlace local. La interfaz indica por dónde alcanzarla.')],
      resumen:'Con dos rutas por defecto IPv4 se elige la de menor métrica total. En IPv6 se busca ::/0.',
    },{
      id:'aduana',tramos:['Taquilla','Router','Servidor'],nombre:'La dirección de vuelta',inicio:'La taquilla envía un billete al servidor. Sigue el origen del paquete antes y después de pasar por el router.',
      consultas:[config],datos:'Panel del router · WAN 203.0.113.8\nServidor de billetes · 198.51.100.40',
      acciones:[
        sello('Pon la IP de origen en el sobre antes de cruzar el router.',['192.168.8.1','198.51.100.40','192.168.8.34'],2,'El paquete nace en el PC. La puerta solo es el siguiente salto.','La IP de origen es la de la taquilla. El paquete va dirigido al servidor.'),
        sello('El router aplica NAT de origen. ¿Qué dirección leerá el servidor?',['203.0.113.8','192.168.8.34','192.168.8.1'],0,'Busca la interfaz WAN del router.','El router sustituye la IP privada por la de su salida y guarda la traducción.'),
        sello('Llega la respuesta. ¿A qué equipo debe entregarla el router tras deshacer la traducción?',['192.168.8.1','192.168.8.34','203.0.113.8'],1,'Busca quién inició esta conexión.','El router usa el registro de la conexión para devolver la respuesta al PC correcto.')],
      resumen:'NAT cambia el origen al salir y permite devolver la respuesta a la taquilla. Las IP públicas de esta simulación son de ejemplo.',
    },{
      id:'operador',tramos:['Router','Operador','Internet'],nombre:'El router dice otra cosa',inicio:'La web ve una IP distinta de la WAN del router. El operador confirma que comparte una salida entre varios clientes. Reconstruye el recorrido.',
      consultas:[config,consulta('Consulta la IPv4 que ve un servicio externo desde PowerShell.','curl.exe -4 ifconfig.me|curl.exe -4 https://ifconfig.me|Invoke-RestMethod https://api.ipify.org|irm https://api.ipify.org',
        'Servicio externo · IPv4 observada\n198.51.100.61','Prueba curl.exe con -4 y el servicio ifconfig.me. Todo ocurre en el simulador.', 'El servicio devuelve el origen que recibe al otro lado de todas las traducciones.')],
      datos:'Router · LAN 192.168.8.1 · WAN 100.72.6.10',
      acciones:[
        sello('Selecciona el origen justo después del router de la taquilla.',['192.168.8.1','100.72.6.10','198.51.100.61'],1,'La primera traducción se hace en tu router.','La WAN cae en 100.64.0.0/10, espacio compartido del operador.'),
        sello('¿Qué origen deja el segundo traductor al salir a Internet?',['198.51.100.61','100.72.6.10','192.168.8.34'],0,'Mira el resultado del servicio externo.','El operador vuelve a traducir el origen. Varios abonados pueden compartir esa IP.'),
        decidir('¿Qué dato apoya el diagnóstico de CGNAT?',['La puerta termina en .1','El PC tiene una IP privada','La WAN es compartida y el operador traduce otra vez'],2,'Una IP privada en tu PC también es normal con un solo router.','Una diferencia de IP por sí sola puede tener otras causas. Aquí conocemos la WAN y la traducción del operador.')],
      resumen:'CGNAT añade una traducción en el operador. La dirección que ve Internet puede ser distinta de la WAN del router.',
    },
  ];

  const arp=consulta('Consulta la caché ARP de Windows antes de contactar con el lector.','arp -a|arp -a -N 192.168.8.34',
    'Interfaz 192.168.8.34 · antes\n192.168.8.1      08-41-22-10-00-01   dinámica',
    'Pide todas las entradas a la herramienta ARP.', 'ARP guarda asociaciones de IPv4 y MAC del enlace local.');
  const vecinos=[
    {
      id:'inventario',nombre:'Dos tarjetas, un cable',inicio:'El PC del muelle tiene una máquina virtual. En el parte mezclaron las direcciones del puerto físico y del adaptador virtual.',
      consultas:[consulta('Muestra las direcciones de las interfaces con el cmdlet de PowerShell.','Get-NetIPAddress',
        'If  Alias             Dirección\n 7  Ethernet          192.168.8.34\n 7  Ethernet          fe80::4b2%7\n19  vEthernet (VM)    172.24.0.1',
        'Busca el cmdlet que termina en IPAddress.', 'El mismo índice agrupa las direcciones de una interfaz.'),
        consulta('Comprueba qué tarjeta es física y lee su MAC.','ipconfig /all|Get-NetAdapter',
          'Ethernet        Intel I219-LM       3C-52-82-11-AC-70\nvEthernet (VM)  Hyper-V Virtual     00-15-5D-2B-71-20',
          'Necesitas todos los detalles de ipconfig o el cmdlet de adaptadores.', 'La descripción de la tarjeta distingue el adaptador Hyper-V del físico.')],
      acciones:[cable('Conecta la ficha 192.168.8.34 a su tarjeta.',['Hyper-V · 5D-2B-71-20','Intel · 82-11-AC-70','Sin tarjeta'],1,'Cruza el alias de las dos salidas. En las tomas ves el final de cada MAC.','Ethernet es la tarjeta Intel. La IP 172.24.0.1 es del adaptador virtual.'),
        cable('Conecta también fe80::4b2%7.',['Hyper-V · 5D-2B-71-20','Intel · 82-11-AC-70','Sin tarjeta'],1,'El %7 identifica el enlace de esa IPv6 local.','Una tarjeta puede tener IPv4 e IPv6 al mismo tiempo.')],
      resumen:'El alias y el índice enlazan las direcciones con su adaptador. La descripción permite identificar la tarjeta virtual.',
    },{
      id:'lector',nombre:'El lector que faltaba',inicio:'Se acaba de conectar un lector de billetes en 192.168.8.52. Averigua qué ha cambiado en la caché del PC.',
      consultas:[arp,consulta('Envía un ping al lector 192.168.8.52.','ping 192.168.8.52|ping -n 1 192.168.8.52|Test-Connection 192.168.8.52',
        'Respuesta desde 192.168.8.52 · tiempo < 1 ms','Escribe ping seguido de la IP del lector.', 'Al contactar en la misma red, el PC necesita resolver la MAC de destino.'),
        consulta('Vuelve a consultar la tabla ARP para comparar.','arp -a|arp -a -N 192.168.8.34',
          'Interfaz 192.168.8.34 · después\n192.168.8.1      08-41-22-10-00-01   dinámica\n192.168.8.52     34-08-EE-42-10-C5   dinámica',
          'Repite el primer comando.',arp.explicacion)],
      acciones:[cable('Conecta la nueva entrada a la etiqueta que le corresponde.',['…10-00-01','…10-C5-42','…42-10-C5'],2,'Compara las dos capturas y fíjate en el orden de los últimos bytes.','La nueva fila asocia 192.168.8.52 con 34-08-EE-42-10-C5.'),
        decidir('Antes del ping no salía el lector. ¿Estaba apagado?',['Seguro que sí','No se puede saber por esa tabla','Tenía otra IPv4'],1,'¿Es la caché una lista de todos los equipos?','Una entrada puede caducar. La caché solo recoge las asociaciones que conserva este PC.')],
      resumen:'Un ping local puede provocar una consulta ARP. La comparación enseña qué entrada se aprendió.',
    },{
      id:'trama',nombre:'La caja fuerte',inicio:'La caja manda el cierre a un servidor remoto. En el primer tramo hay que distinguir la IP final de la MAC que recibe la trama.',
      consultas:[consulta('Consulta la tabla de vecinos desde PowerShell.','Get-NetNeighbor|Get-NetNeighbor -AddressFamily IPv4',
        'If   IPAddress       LinkLayerAddress   State\n 7   192.168.8.52    34-08-EE-42-10-C5   Stale\n 7   192.168.8.1     08-41-22-10-00-01   Reachable',
        'El nombre del cmdlet acaba en Neighbor.', 'Stale indica que falta confirmar la accesibilidad reciente. No demuestra que el equipo esté apagado.')],
      datos:'Caja 192.168.8.34/24 · Puerta 192.168.8.1\nServidor remoto 203.0.113.77 · Sin rutas especiales',
      acciones:[cable('Para llegar al servidor, conecta la trama a la MAC del primer salto.',['…10-00-01','…42-10-C5','MAC del servidor'],0,'Fuera de la red local, busca la MAC de la puerta.','La trama llega al router. La IP destino sigue siendo 203.0.113.77.'),
        decidir('El lector figura como Stale. ¿Lo das por averiado?',['Sí, ha perdido la IP','Sí, cambió de MAC','No. Compruebo si sigue respondiendo'],2,'La entrada existe, pero no se ha confirmado hace poco.','Stale pide verificar la accesibilidad. No es un diagnóstico de avería.')],
      resumen:'ARP obtiene la MAC del siguiente salto local. Para una IP remota suele ser la de la puerta de enlace.',
    },{
      id:'radio',nombre:'La radio IPv6',inicio:'Una radio del puerto usa solo IPv6. En la tabla ARP no aparece. Localízala en la interfaz 7.',
      consultas:[consulta('Pide solo los vecinos IPv6 con PowerShell.','Get-NetNeighbor -AddressFamily IPv6|Get-NetNeighbor -InterfaceIndex 7 -AddressFamily IPv6|Get-NetNeighbor -AddressFamily IPv6 -InterfaceIndex 7',
        'If  IPAddress    LinkLayerAddress    State\n 7  fe80::21     00-19-C7-44-13-AC    Reachable\n 7  fe80::12     00-19-C7-44-13-CA    Reachable',
        'Añade -AddressFamily IPv6 al cmdlet de vecinos.', 'Las direcciones fe80:: son locales al enlace. Comprueba también el índice de interfaz.')],
      acciones:[cable('Asocia fe80::12%7 con la pegatina trasera de la radio.',['…44-13-AC','…44-13-CA','…44-31-CA'],1,'Mira el final 12, no el 21.','La dirección termina en 12 y su MAC termina en CA.'),
        decidir('¿Qué mecanismo ha permitido descubrirla?',['NDP mediante ICMPv6','ARP','DNS'],0,'IPv6 usa solicitudes y anuncios de vecino.','NDP descubre vecinos IPv6. ARP se utiliza con IPv4.')],
      resumen:'Get-NetNeighbor permite ver vecinos de ambas familias. IPv6 emplea NDP sobre ICMPv6.',
    },{
      id:'permuta',nombre:'El cambio de turno',so:'debian',inicio:'Han cambiado dos equipos de sitio. Cruza el inventario de MAC con lo que ve el servidor Debian y rehace el plano del armario.',
      consultas:[consulta('Identifica la interfaz activa de Debian y su MAC.','ip link show|ip link|ip l|ip -br link',
        'enp2s0    UP      48:2a:10:22:90:10\nenp3s0    DOWN    48:2a:10:22:90:11',
        'Usa ip con el objeto link.', 'La MAC propia aparece en ip link. Los otros equipos se consultan en la tabla de vecinos.'),
        consulta('Consulta los vecinos de Debian en el enlace activo.','ip neigh|ip neighbor|ip n|ip neigh show|ip neigh show dev enp2s0|ip neigh dev enp2s0|ip neighbor show',
          '192.168.8.1   enp2s0   08:41:22:10:00:01  REACHABLE\n192.168.8.52  enp2s0   14:36:10:11:bc:84  REACHABLE\n192.168.8.53  enp2s0   34:08:ee:42:10:c5  REACHABLE',
          'En Debian usa ip neigh. Puedes añadir show dev enp2s0.', 'ip neigh es la consulta de vecinos en Linux. Una MAC puede escribirse con guiones o con dos puntos.')],
      datos:'Inventario · Lector …10-C5 · Báscula …BC-84 · Router …00-01',
      acciones:[cable('Conecta el lector a su IPv4 actual.',['192.168.8.52','192.168.8.1','192.168.8.53'],2,'Busca la MAC del lector, aunque antes tuviera otra IP.','El lector conserva su MAC y ahora usa la .53.'),
        cable('Conecta la báscula.',['192.168.8.52','192.168.8.1','192.168.8.53'],0,'Busca el sufijo BC-84.','La .52 es ahora de la báscula.'),
        cable('Cierra el plano conectando el router.',['192.168.8.52','192.168.8.1','192.168.8.53'],1,'Cruza la etiqueta 00-01 con la captura.','El router sigue en la .1. El plano ya corresponde a la captura actual.')],
      resumen:'Al cambiar de IP un equipo, cruza su MAC con la tabla actual. En Debian, ip link muestra interfaces propias e ip neigh muestra vecinos.',
    },
  ];
  function casosDe(lista) {
    return lista.map((c,puesto)=>({
      ...c,puesto,so:c.so||'windows',sistema:c.so?'Debian 13':'Windows 11',charla:[],
      detalle:c.datos||c.consultas[0].texto,desenlace:c.resumen,
      guia:{ordenes:Object.fromEntries(c.consultas.flatMap(q=>q.comandos.map(cmd=>[cmd,q.explicacion])))},
      pasos:[{id:'tablero',titulo:'En curso',tablero:true,pregunta:c.inicio,pista:c.consultas[0].pista}],
    }));
  }
  const comun={mundo:'ciudad',tablero:true,practica:'Práctica de comandos · Ciudad del Río'};
  registrarNivel({...comun,id:'rutas',numero:'05',nombre:'¿Por dónde sale?',inicio:1020,repasoDesde:1060,fin:1065,
    casos:casosDe(encargosRutas),despedida:'Los billetes han llegado. Ya puedes explicar cada salto y cada cambio de dirección.',
    aprendizaje:'Para elegir la salida, busca el prefijo más largo. Para entender NAT, fíjate en el origen que ve cada extremo.',
    repaso:[
      ['Una /16 cuesta 5 y una /24 cuesta 80. Ambas coinciden. ¿Cuál gana?',['La /16','La /24','Se alternan'],1,'Primero gana el prefijo más específico.'],
      ['¿Qué representa 0.0.0.0/0?',['La ruta por defecto IPv4','Una MAC desconocida','La red local'],0,'Se usa si no hay una ruta más específica.'],
      ['¿Basta ipconfig para saber la IP que ve una web detrás de NAT?',['Sí, es la puerta','Sí, es la IPv4 local','No, hay que comprobarla desde fuera'],2,'ipconfig muestra los datos locales. Puede haber varias traducciones.'],
    ],corto:[
      prueba('En CMD, muestra las rutas de las dos familias.','route print','Sin filtro aparecen IPv4 e IPv6.'),
      prueba('Escribe el cmdlet de PowerShell para consultar todas las rutas.','Get-NetRoute','Get-NetRoute devuelve las rutas.'),
      prueba('Para 10.3.8.4 coinciden /8 y /16. Escribe el prefijo ganador, con la barra.','/16','Gana el más específico.'),
      prueba('¿Qué prefijo se usa por defecto en IPv6?','::/0','Cero bits fijos permiten cualquier destino IPv6.'),
      prueba('El operador traduce las direcciones de varios clientes a una sola IPv4 pública. Escribe las siglas.','CGNAT|CG-NAT','La traducción se hace en la red del operador.'),
    ]});
  registrarNivel({...comun,id:'vecinos',numero:'06',nombre:'¿Quién está en la red?',inicio:1080,repasoDesde:1120,fin:1125,
    casos:casosDe(vecinos),despedida:'El inventario del muelle está al día. Has identificado tarjetas, vecinos y la puerta de enlace.',
    aprendizaje:'Empieza por la interfaz correcta. Para identificar un vecino, compara la IP y la MAC en el mismo enlace.',
    repaso:[
      ['Una IPv4 ha desaparecido de arp -a. ¿Qué puedes afirmar?',['El equipo está apagado','No hay entrada para ella en esa captura','Ha cambiado de tarjeta'],1,'La caché puede caducar sin que el otro equipo falle.'],
      ['¿Qué MAC necesitas para enviar a otra red por la ruta por defecto?',['La del servidor remoto','La del DNS','La del router local'],2,'La trama llega al siguiente salto. El paquete lleva la IP final.'],
      ['¿Qué mecanismo descubre vecinos IPv6?',['NDP','ARP','DHCPv4'],0,'NDP utiliza mensajes ICMPv6.'],
    ],corto:[
      prueba('Muestra la tabla ARP completa en CMD.','arp -a','Permite comparar las IPv4 y sus MAC.'),
      prueba('Consulta las direcciones locales con el cmdlet específico de PowerShell.','Get-NetIPAddress','Consulta IP locales, no vecinos.'),
      prueba('Muestra solo vecinos IPv6 con PowerShell.','Get-NetNeighbor -AddressFamily IPv6','El parámetro limita la familia.'),
      prueba('En Debian, consulta las MAC de tus propias interfaces usando ip.','ip link show|ip link|ip -br link|ip l','link muestra datos del enlace.'),
      prueba('En Debian, usa ip para mostrar la tabla de vecinos.','ip neigh|ip n|ip neigh show|ip neighbor|ip neighbor show','neigh consulta vecinos IPv4 e IPv6.'),
    ]});
  return {acepta,elegirRuta,letras};
})();
