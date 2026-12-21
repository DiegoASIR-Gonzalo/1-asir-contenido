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
      tipo:'ruta', texto:'¿Qué ruta usará el equipo para llegar a '+ip+'?', ip, opciones:rutas.map(([red,via],i)=>letras[i]+' · '+red+' → '+via),
      ok:elegirRuta(ip,rutas), pista:'Compara los primeros números de la IP. En /8 debe coincidir uno, en /16 dos y en /24 tres. /0 sirve para cualquier IP. Elige el prefijo más largo que coincida. Si empatan, usa la menor métrica.',razon,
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
    cmd,tabla(rutas),cmd.startsWith('route')?'Usa route print para ver las rutas. Puedes añadir -4 para ver solo IPv4.':'Get-NetRoute muestra las rutas. Con -AddressFamily IPv4 puedes limitar la consulta a IPv4.',
    'Hemos resumido las columnas de Windows. «En vínculo» significa que se llega directamente por esa interfaz.');
  const config=consulta('Averigua la IPv4 y la puerta de enlace del PC de taquilla.',
    'ipconfig|ipconfig /all|Get-NetIPConfiguration',
    'Ethernet · Taquilla\nIPv4              192.168.8.34 /24\nPuerta de enlace  192.168.8.1',
    'En Windows puedes consultar la configuración IP sin parámetros.', 'La puerta de enlace es la IP del router en la red local.');
  const encargosRutas=[
    {
      id:'muelle',nombre:'El primer envío',inicio:'El PC de taquilla envía datos a tres destinos. Consulta la tabla de rutas y elige una fila para cada IP.',
      consultas:[salidaRuta(local)],acciones:despacho(local,[
        ['192.168.8.52','La impresora está en la red local 192.168.8.0/24. «En vínculo» indica que el PC le envía los datos directamente.'],
        ['1.1.1.1','1.1.1.1 solo coincide con la ruta por defecto (0.0.0.0/0). El PC envía el paquete al router 192.168.8.1.'],
        ['10.8.4.6','10.8.4.6 pertenece a 10.0.0.0/8. Esa ruta indica que el paquete debe pasar por 192.168.8.2.']]),
      resumen:'Un destino local se alcanza directamente. La ruta por defecto cubre lo que no encaja en otra más concreta.',
    },{
      id:'desvio',nombre:'El desvío de mercancías',inicio:'La VPN conecta tres almacenes. Varias rutas incluyen la misma IP. Averigua cuál usará Windows para cada envío.',
      consultas:[salidaRuta(tunel,'Get-NetRoute|Get-NetRoute -AddressFamily IPv4')],
      acciones:despacho(tunel,[
        ['10.23.7.90','Las tres rutas incluyen esa IP. La /24 coincide en los tres primeros números (10.23.7), así que es la más específica.'],
        ['10.23.70.9','10.23.70.9 queda fuera de 10.23.7.0/24. Coincide con /8 y /16. Windows elige /16 porque es más específica.'],
        ['10.8.7.90','Solo coincide la ruta 10.0.0.0/8. El segundo octeto ya es distinto de 23.']]),
      resumen:'Primero se compara la longitud del prefijo. La métrica solo deshace empates entre prefijos igual de específicos.',
    },{
      id:'doble',nombre:'Dos salidas a Internet',inicio:'El portátil está conectado por cable y por wifi. Consulta las dos tablas y elige la ruta de cada destino según use IPv4 o IPv6.',
      consultas:[salidaRuta(enlace),consulta('Muestra solo las rutas IPv6.','route print -6|Get-NetRoute -AddressFamily IPv6',
        'IPv6 · rutas activas\nIf  Métrica  Prefijo          Siguiente salto\n12       30  ::/0             fe80::1\n12      286  fe80::/64        En vínculo',
        'Con route print puedes filtrar por la versión del protocolo.', 'En IPv6, ::/0 hace el mismo papel que 0.0.0.0/0 en IPv4.')],
      acciones:[...despacho(enlace,[['9.9.9.9','Las dos rutas por defecto tienen el mismo prefijo (/0). Windows elige la de menor métrica total (15).'],['192.168.4.66','El destino está en la red local /24. Aquí la métrica 65 no impide usarla.']]),
        decidir('¿Cuál es el siguiente salto para 2001:db8:20::8?',['10.44.0.1','fe80::1 por la interfaz 12','El propio destino'],1,'Busca la fila ::/0 de la salida IPv6.','La ruta por defecto (::/0) indica que el siguiente salto es fe80::1. La interfaz 12 identifica la red local de ese router.')],
      resumen:'Con dos rutas por defecto IPv4 se elige la de menor métrica total. En IPv6 se busca ::/0.',
    },{
      id:'aduana',tramos:['Taquilla','Router','Servidor'],nombre:'La IP antes y después de NAT',inicio:'El router cambia la IP de origen al enviar datos al servidor (NAT). Identifica qué IP ve cada equipo y adónde llega la respuesta.',
      consultas:[config],datos:'Panel del router · WAN 203.0.113.8\nServidor de billetes · 198.51.100.40',
      acciones:[
        sello('¿Qué IP de origen lleva el paquete cuando sale del PC?',['192.168.8.1','198.51.100.40','192.168.8.34'],2,'Busca la IPv4 de Ethernet en la salida del comando.','La IP de origen es la de la taquilla. El paquete va dirigido al servidor.'),
        sello('Después de aplicar NAT, ¿qué IP de origen ve el servidor?',['203.0.113.8','192.168.8.34','192.168.8.1'],0,'Busca la IP de la interfaz externa del router (WAN).','El router sustituye la IP privada por la de su salida y guarda la traducción.'),
        sello('Llega la respuesta. ¿A qué equipo debe entregarla el router tras deshacer la traducción?',['192.168.8.1','192.168.8.34','203.0.113.8'],1,'Busca quién inició esta conexión.','El router usa el registro de la conexión para devolver la respuesta al PC correcto.')],
      resumen:'NAT cambia el origen al salir y permite devolver la respuesta a la taquilla. Las IP públicas de esta simulación son de ejemplo.',
    },{
      id:'operador',tramos:['Router','Operador','Internet'],nombre:'La IP del router y la IP pública',inicio:'Varios clientes comparten una IP pública. Compara la IP externa de tu router (WAN) con la que recibe la web. ¿Dónde cambia?',
      consultas:[config,consulta('Consulta la IPv4 que ve un servicio externo desde PowerShell.','curl.exe -4 ifconfig.me|curl.exe -4 https://ifconfig.me|Invoke-RestMethod https://api.ipify.org|irm https://api.ipify.org',
        'Servicio externo · IPv4 observada\n198.51.100.61','Prueba curl.exe con -4 y el servicio ifconfig.me. Todo ocurre en el simulador.', 'El servicio devuelve el origen que recibe al otro lado de todas las traducciones.')],
      datos:'Router · LAN 192.168.8.1 · WAN 100.72.6.10',
      acciones:[
        sello('¿Con qué IP de origen sale el paquete del router de la taquilla?',['192.168.8.1','100.72.6.10','198.51.100.61'],1,'La primera traducción se hace en tu router.','100.72.6.10 pertenece al rango 100.64.0.0/10, reservado para redes compartidas de operadores.'),
        sello('¿Qué IP de origen ve la web después de que el operador aplique NAT?',['198.51.100.61','100.72.6.10','192.168.8.34'],0,'Mira el resultado del servicio externo.','El operador vuelve a traducir el origen. Varios abonados pueden compartir esa IP.'),
        decidir('¿Qué dato apoya el diagnóstico de CGNAT?',['La puerta de enlace termina en .1','El PC tiene una IP privada','La WAN usa una IP de rango compartido y el operador vuelve a aplicar NAT'],2,'Una IP privada en tu PC también es normal con un solo router.','Una diferencia de IP por sí sola puede tener otras causas. Aquí conocemos la WAN y la traducción del operador.')],
      resumen:'CGNAT añade una traducción en el operador. La dirección que ve Internet puede ser distinta de la WAN del router.',
    },
  ];

  const arp=consulta('Consulta la caché ARP de Windows antes de contactar con el lector.','arp -a|arp -a -N 192.168.8.34',
    'Interfaz 192.168.8.34 · antes\n192.168.8.1      08-41-22-10-00-01   dinámica',
    'Pide todas las entradas a la herramienta ARP.', 'ARP guarda asociaciones de IPv4 y MAC del enlace local.');
  const vecinos=[
    {
      id:'inventario',nombre:'Dos tarjetas, un cable',inicio:'El PC tiene una tarjeta física y otra virtual. Identifica la tarjeta de cada IP. Puedes elegir la misma tarjeta dos veces.',
      consultas:[consulta('En PowerShell, muestra las direcciones IP y el nombre de cada interfaz.','Get-NetIPAddress',
        'If  Alias             Dirección\n 7  Ethernet          192.168.8.34\n 7  Ethernet          fe80::4b2%7\n19  vEthernet (VM)    172.24.0.1',
        'Busca el cmdlet que termina en IPAddress.', 'La columna If identifica la interfaz. Busca su nombre en Alias.'),
        consulta('Consulta el modelo y la dirección física (MAC) de cada adaptador.','ipconfig /all|Get-NetAdapter',
          'Ethernet        Intel I219-LM       3C-52-82-11-AC-70\nvEthernet (VM)  Hyper-V Virtual     00-15-5D-2B-71-20',
          'Necesitas todos los detalles de ipconfig o el cmdlet de adaptadores.', 'La descripción de la tarjeta distingue el adaptador Hyper-V del físico.')],
      acciones:[cable('¿A qué tarjeta pertenece 192.168.8.34?',['Hyper-V · 5D-2B-71-20','Intel · 82-11-AC-70','Sin tarjeta'],1,'Busca la IP en la primera tabla. Lee el nombre de la interfaz y búscalo en la segunda tabla para ver el modelo.','Ethernet es la tarjeta Intel. La IP 172.24.0.1 es del adaptador virtual.'),
        cable('¿A qué tarjeta pertenece la IPv6 fe80::4b2%7?',['Hyper-V · 5D-2B-71-20','Intel · 82-11-AC-70','Sin tarjeta'],1,'El %7 indica la interfaz 7. Busca el 7 en la columna If y lee el nombre de la tarjeta.','Una tarjeta puede tener IPv4 e IPv6 al mismo tiempo.')],
      resumen:'Ethernet tiene dos direcciones, una IPv4 y otra IPv6. vEthernet corresponde a la tarjeta virtual de Hyper-V.',
    },{
      id:'lector',nombre:'El lector que faltaba',inicio:'El nuevo lector de billetes tiene la IP 192.168.8.52. Averigua su MAC comparando la tabla ARP antes y después del ping.',
      consultas:[arp,consulta('Envía un ping al lector 192.168.8.52.','ping 192.168.8.52|ping -n 1 192.168.8.52|Test-Connection 192.168.8.52',
        'Respuesta desde 192.168.8.52 · tiempo < 1 ms','Escribe ping seguido de la IP del lector.', 'Al contactar en la misma red, el PC necesita resolver la MAC de destino.'),
        consulta('Vuelve a consultar la tabla ARP para comparar.','arp -a|arp -a -N 192.168.8.34',
          'Interfaz 192.168.8.34 · después\n192.168.8.1      08-41-22-10-00-01   dinámica\n192.168.8.52     34-08-EE-42-10-C5   dinámica',
          'Repite el primer comando.',arp.explicacion)],
      acciones:[cable('¿Qué etiqueta coincide con los tres últimos pares de la MAC del lector?',['…10-00-01','…10-C5-42','…42-10-C5'],2,'Compara las dos capturas y fíjate en el orden de los últimos bytes.','La nueva fila asocia 192.168.8.52 con 34-08-EE-42-10-C5.'),
        decidir('Antes del ping no salía el lector. ¿Estaba apagado?',['Seguro que sí','No se puede saber por esa tabla','Tenía otra IPv4'],1,'La tabla ARP solo muestra las asociaciones que el PC recuerda. Las entradas caducan.','Una entrada puede caducar. La caché solo recoge las asociaciones que conserva este PC.')],
      resumen:'Antes del ping faltaba la MAC del lector. El PC la averiguó con ARP y la guardó junto a su IP.',
    },{
      id:'trama',nombre:'La caja registradora',inicio:'La caja registradora envía la recaudación a un servidor de otra red. Averigua qué dispositivo recibe primero la trama y comprueba el estado del lector.',
      consultas:[consulta('Consulta la tabla de vecinos desde PowerShell.','Get-NetNeighbor|Get-NetNeighbor -AddressFamily IPv4',
        'If   IPAddress       LinkLayerAddress   State\n 7   192.168.8.52    34-08-EE-42-10-C5   Stale\n 7   192.168.8.1     08-41-22-10-00-01   Reachable',
        'El nombre del cmdlet acaba en Neighbor.', 'Stale indica que el PC conserva la MAC del dispositivo, pero hace tiempo que no comprueba si responde.')],
      datos:'Caja 192.168.8.34/24 · Puerta 192.168.8.1\nServidor remoto 203.0.113.77 · Sin rutas especiales',
      acciones:[cable('¿Qué MAC de destino lleva la trama al salir de la caja?',['…10-00-01','…42-10-C5','MAC del servidor'],0,'El servidor está en otra red. Busca la IP de la puerta de enlace en la tabla y lee su MAC en LinkLayerAddress.','La trama llega al router. La IP destino sigue siendo 203.0.113.77.'),
        decidir('El lector figura como Stale. ¿Lo das por averiado?',['Sí, ha perdido la IP','Sí, cambió de MAC','No. Compruebo si sigue respondiendo'],2,'La tabla muestra una MAC guardada. ¿Basta ese dato para saber si el lector responde ahora?','Stale significa que el PC recuerda la MAC, pero hace tiempo que no confirma si el lector responde.')],
      resumen:'ARP obtiene la MAC del siguiente salto local. Para una IP remota suele ser la de la puerta de enlace.',
    },{
      id:'radio',nombre:'La radio IPv6',inicio:'La radio usa la IPv6 fe80::12 en la interfaz 7. Averigua su MAC. La tabla ARP solo contiene direcciones IPv4.',
      consultas:[consulta('Pide solo los vecinos IPv6 con PowerShell.','Get-NetNeighbor -AddressFamily IPv6|Get-NetNeighbor -InterfaceIndex 7 -AddressFamily IPv6|Get-NetNeighbor -AddressFamily IPv6 -InterfaceIndex 7',
        'If  IPAddress    LinkLayerAddress    State\n 7  fe80::21     00-19-C7-44-13-AC    Reachable\n 7  fe80::12     00-19-C7-44-13-CA    Reachable',
        'Añade -AddressFamily IPv6 al cmdlet de vecinos.', 'Las direcciones fe80:: son locales al enlace. Comprueba también el índice de interfaz.')],
      acciones:[cable('¿Qué etiqueta coincide con el final de la MAC de fe80::12%7?',['…44-13-AC','…44-13-CA','…44-31-CA'],1,'Busca fe80::12 en IPAddress. En esa misma fila, lee los tres últimos pares de LinkLayerAddress.','La dirección termina en 12 y su MAC termina en CA.'),
        decidir('¿Qué protocolo permite averiguar la MAC de un vecino IPv6?',['NDP mediante ICMPv6','ARP','DNS'],0,'IPv6 usa solicitudes y anuncios de vecino.','NDP descubre vecinos IPv6. ARP se utiliza con IPv4.')],
      resumen:'Get-NetNeighbor permite ver vecinos de ambas familias. IPv6 emplea NDP sobre ICMPv6.',
    },{
      id:'permuta',nombre:'El cambio de turno',so:'debian',inicio:'Han cambiado las IP del lector y la báscula. Identifica la IP actual de cada dispositivo, incluido el router, por el final de su MAC.',
      consultas:[consulta('Identifica la interfaz activa de Debian y su MAC.','ip link show|ip link|ip l|ip -br link',
        'enp2s0    UP      48:2a:10:22:90:10\nenp3s0    DOWN    48:2a:10:22:90:11',
        'Usa ip link. La interfaz activa aparece como UP.', 'La MAC propia aparece en ip link. Los otros equipos se consultan en la tabla de vecinos.'),
        consulta('Muestra la tabla de vecinos del servidor para ver las IP y MAC de los demás equipos.','ip neigh|ip neighbor|ip n|ip neigh show|ip neigh show dev enp2s0|ip neigh dev enp2s0|ip neighbor show',
          '192.168.8.1   enp2s0   08:41:22:10:00:01  REACHABLE\n192.168.8.52  enp2s0   14:36:10:11:bc:84  REACHABLE\n192.168.8.53  enp2s0   34:08:ee:42:10:c5  REACHABLE',
          'En Debian usa ip neigh. Puedes añadir show dev enp2s0.', 'ip neigh es la consulta de vecinos en Linux. Una MAC puede escribirse con guiones o con dos puntos.')],
      datos:'Inventario · Final de la MAC\nLector     10-C5\nBáscula    BC-84\nRouter     00-01\nEn Debian, 10-C5 aparece como 10:c5.',
      acciones:[cable('¿Qué IP tiene ahora el lector (MAC terminada en 10-C5)?',['192.168.8.52','192.168.8.1','192.168.8.53'],2,'En la salida de ip neigh, busca la MAC que acaba en 10:c5. Lee la IP al principio de esa fila.','La fila de 34:08:ee:42:10:c5 indica que el lector usa 192.168.8.53.'),
        cable('¿Qué IP tiene la báscula (MAC terminada en BC-84)?',['192.168.8.52','192.168.8.1','192.168.8.53'],0,'Busca bc:84 al final de la MAC. La IP está a la izquierda, en la misma fila.','La MAC de la báscula termina en bc:84 y corresponde a 192.168.8.52.'),
        cable('¿Qué IP tiene el router (MAC terminada en 00-01)?',['192.168.8.52','192.168.8.1','192.168.8.53'],1,'Busca la dirección que termina en 00:01 en la tabla de vecinos.','El router conserva la IP 192.168.8.1. Ya tienes las tres IP del inventario.')],
      resumen:'El lector y la báscula han intercambiado sus IP. Sus MAC siguen siendo las mismas. En Debian, ip neigh muestra la IP actual junto a cada MAC.',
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
      ['Una IP coincide con dos rutas de métricas 5 (/16) y 80 (/24). ¿Cuál se usa?',['La /16','La /24','Se alternan'],1,'Primero gana el prefijo más específico.'],
      ['¿Qué representa 0.0.0.0/0?',['La ruta por defecto IPv4','Una MAC desconocida','La red local'],0,'Se usa si no hay una ruta más específica.'],
      ['Si tu router usa NAT, ¿basta ipconfig para saber qué IP recibe una web cuando la visitas?',['Sí, es la puerta','Sí, es la IPv4 local','No, hay que comprobarla desde fuera'],2,'ipconfig muestra los datos locales. Puede haber varias traducciones.'],
    ],corto:[
      prueba('En CMD, muestra las rutas IPv4 e IPv6 con un solo comando.','route print','Sin filtro aparecen IPv4 e IPv6.'),
      prueba('Escribe el cmdlet de PowerShell para consultar todas las rutas.','Get-NetRoute','Sin filtros, Get-NetRoute incluye las rutas IPv4 e IPv6.'),
      prueba('Para 10.3.8.4 coinciden /8 y /16. Escribe el prefijo que se usará, incluida la barra.','/16','La ruta /16 coincide en los primeros 16 bits. Es más específica que la /8.'),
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
      prueba('Consulta las direcciones locales con el cmdlet específico de PowerShell.','Get-NetIPAddress','Get-NetIPAddress muestra las IP de tus interfaces. Get-NetNeighbor muestra las de otros dispositivos.'),
      prueba('Muestra solo vecinos IPv6 con PowerShell.','Get-NetNeighbor -AddressFamily IPv6','El parámetro -AddressFamily IPv6 excluye los vecinos IPv4.'),
      prueba('En Debian, consulta las MAC de tus propias interfaces usando ip.','ip link show|ip link|ip -br link|ip l','En la salida de ip link, busca la MAC junto a link/ether.'),
      prueba('En Debian, usa ip para mostrar la tabla de vecinos.','ip neigh|ip n|ip neigh show|ip neighbor|ip neighbor show','neigh consulta vecinos IPv4 e IPv6.'),
    ]});
  return {acepta,elegirRuta,letras};
})();
