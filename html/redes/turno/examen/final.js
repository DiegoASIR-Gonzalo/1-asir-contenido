'use strict';

// El profesor interviene en la máquina del servidor tras identificar el proceso.
// Los datos se conservan para que la misma prueba no cambie al reabrir el nivel.
function capituloFinal(nivel){
  const pid=nivel.pid??=String(4100+Math.floor(Math.random()*800));
  const n=nivel.puesto??=String(21+Math.floor(Math.random()*48));
  const ip='2001:db8:10::'+n;
  const servidor='2001:db8:20::80';
  const base=(id,extra)=>({...temario.banco.find(q=>q.id===id),...extra});
  const traza=[
    '07:57:02  '+ip+'.51350 > 2001:db8:10::53.53   351+ AAAA? examen.aula.test.',
    '07:57:02  2001:db8:10::53.53 > '+ip+'.51350   351 1/0/0 AAAA '+servidor,
    '07:57:03  '+ip+'.51351 > '+servidor+'.443   Flags [S]',
    '07:57:03  '+servidor+'.443 > '+ip+'.51351   Flags [S.]',
    '07:57:03  '+ip+'.51351 > '+servidor+'.443   Flags [.]'];
  const inicio='Debian 13 · Puesto '+n,captura='La petición del navegador',win='Windows 11 · Servidor del aula';
  return [
    base('27-ip',{
      titulo:inicio,pregunta:'«El portal del examen solo funciona con IPv6. Usa ip para mostrar únicamente las direcciones IPv6 de enp0s3.»',
      pista:'Filtra con -6 y añade el nombre de la tarjeta al final.',evidencia:'Enp0s3 solo tenía una IPv6 local de enlace. Con ella no podía llegar a la red del servidor.',
      salida:'2: enp0s3  <UP,LOWER_UP>\n    inet6 fe80::42/64 scope link'}),
    base('27-ipv6',{
      titulo:inicio,pregunta:'«Configura enp0s3 a mano. Usa la IPv6 '+ip+'/64, la puerta de enlace fe80::1 y el DNS 2001:db8:10::53.»',
      pantalla:'Perfil cableado · enp0s3 · IPv6 manual',
      campos:{'Dirección IPv6':ip,'Longitud de prefijo':'64|/64','Puerta IPv6':'fe80::1','DNS IPv6':'2001:db8:10::53'},
      respuesta:[ip,'64','fe80::1','2001:db8:10::53'].join('\n'),pista:'Escribe la IP sin la barra. El número que va detrás corresponde a la longitud del prefijo.',
      evidencia:'IPv6 configurada y ruta por fe80::1.',salida:'inet6 '+ip+'/64 scope global\ndefault via fe80::1 dev enp0s3\nNavegador: el certificado pertenece a demo.aula.test.'}),
    base('28-leer',{
      titulo:captura,pregunta:'«El navegador muestra el certificado de otra web. Lee la captura aula.pcap con tcpdump. Muestra las IP y los puertos en formato numérico.»',
      evidencia:'La captura muestra la consulta DNS y el inicio de la conexión al servidor.',pista:'-r lee el archivo guardado. -nn muestra las IP y los puertos sin sustituirlos por nombres.',salida:traza.join('\n')}),
    {titulo:captura,tipo:'linea',lineas:traza,respuesta:traza[1],
      pregunta:'«El servidor del examen tiene la IP 2001:db8:20::80. Selecciona la línea donde el DNS devuelve esa dirección.»',
      pista:'Busca la respuesta AAAA con el mismo identificador que la consulta.',
      motivo:'La respuesta 351 contiene la IPv6 prevista. El servidor de nombres ha contestado bien.',
      evidencia:'El registro AAAA coincide con el servidor del inventario.'},
    {titulo:captura,tipo:'linea',lineas:traza,respuesta:traza[3],
      pregunta:'«Selecciona la línea donde el servidor responde desde el puerto 443 y acepta iniciar la conexión TCP.»',
      pista:'El SYN del cliente lleva [S]. Busca el SYN-ACK de vuelta desde el puerto 443.',
      motivo:'[S.] es SYN-ACK. Se ha llegado al servidor y hay camino de vuelta. Todavía falta saber qué programa responde.',
      evidencia:'Hay respuesta TCP desde el puerto 443. La ruta funciona para esta prueba.'},
    base('7-abno',{
      titulo:win,pregunta:'«En CMD como administrador, muestra las conexiones y los puertos en escucha con un solo comando. Incluye IP y puertos numéricos, ejecutables y PID.»',
      pista:'En netstat, -a incluye los puertos en escucha, -b muestra el ejecutable, -n usa números y -o indica el PID.',
      salida:'TCP  [::]:443       [::]:0    LISTENING   '+pid+'\n [demo.exe]\nTCP  [::1]:8443     [::]:0    LISTENING   8170\n [examen.exe]',
      evidencia:'El 443 lo ocupa demo.exe, PID '+pid+'.'}),
    base('7-pid',{
      titulo:win,pregunta:'«Busca el PID del proceso que escucha en el puerto 443. Usa ese PID en PowerShell para consultar el nombre del proceso.»',
      pantalla:'[::]:443    LISTENING   '+pid+'\n[::1]:8443  LISTENING   8170',
      respuesta:'Get-Process -Id '+pid,otras:['gps -Id '+pid,'ps -Id '+pid],
      pista:'Usa Get-Process con el PID de la primera línea, no con el puerto.',
      motivo:'Era la demo de ayer. El profesor la ha cerrado y ha vuelto a publicar el examen en el 443.',
      salida:'Id     ProcessName\n'+pid+'   demo\n\nProfesor: «Ya está cambiado. Prueba otra vez.»',
      evidencia:'El profesor ha retirado la demo y publicado el examen en 443.'}),
    {titulo:'Última comprobación · Debian',e:22,tipo:'orden',respuesta:'curl -I https://examen.aula.test',otras:['curl --head https://examen.aula.test','curl -I https://examen.aula.test/'],
      pregunta:'«Desde Debian pide solo las cabeceras de https://examen.aula.test con curl. Deja activa la verificación del certificado.»',
      pista:'Usa -I en mayúscula y el nombre completo con https://.',
      motivo:'Ya responde HTTPS sin ignorar errores del certificado. El navegador muestra el formulario que esperábamos.',
      salida:'HTTP/2 200\ncontent-type: text/html\n\nIES Gonzalo Nazareno · Acceso al examen',
      evidencia:'El portal correcto responde por HTTPS con estado 200.'},
    {titulo:'Firma el parte',tipo:'elegir',pregunta:'«¿Qué resumen explica los dos fallos y cómo comprobaste que el examen ya funciona?»',
      opciones:['Debian necesitaba IPv6 global. DNS y TCP funcionaban tras configurarla. En Windows, demo.exe ocupaba el 443. Tras el cambio, el examen respondió por HTTPS.',
        'El DNS dio una IPv6, así que el certificado también era correcto. Bastó con esperar a que caducara la caché.',
        'El SYN-ACK demostró que la aplicación del examen atendía el 443. Reiniciamos la puerta del aula.'],
      respuesta:'Debian necesitaba IPv6 global. DNS y TCP funcionaban tras configurarla. En Windows, demo.exe ocupaba el 443. Tras el cambio, el examen respondió por HTTPS.',
      pista:'Recuerda qué dirección faltaba en Debian y qué programa usaba el puerto 443 en Windows.',
      motivo:'El parte deja claros el síntoma, las pruebas y la comprobación final.',
      evidencia:'Parte entregado con el diagnóstico de los dos equipos.'},
  ];
}
