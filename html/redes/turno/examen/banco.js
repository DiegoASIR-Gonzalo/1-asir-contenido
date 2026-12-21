'use strict';

// Un ID estable guarda el progreso aunque se reordenen los apartados.
const temario = (() => {
  const temas = ['', 'Propiedades de Windows', 'Adaptadores de red', 'DHCP o IP fija', 'Hasta dónde llegas',
    'Renovar la concesión', 'La tabla ARP', 'Puertos y procesos', 'Consultas DNS', 'Saltos y puertos',
    'Elegir ruta', 'IP pública y NAT', 'PowerShell', 'Quién gestiona la tarjeta', 'Perfiles y dispositivos',
    'DHCP con NetworkManager', 'IP fija con NetworkManager', 'Estado de networkd', 'DHCP con networkd',
    'IP fija con networkd', 'Comparar los gestores', 'Interfaces de Debian', 'IP fija con interfaces',
    'DHCP y dhclient', 'Ping en Debian', 'Sockets y procesos', 'Consultas con dig',
    'Objetivo · IPv6', 'Objetivo · Capturar tráfico', 'Entrega y conclusiones'];
  const banco = [];
  function crear(e, id, tipo, pregunta, respuesta, motivo, extra = {}) {
    banco.push({ e, id: e + '-' + id, tipo, pregunta, respuesta, motivo, ...extra });
  }
  function cmd(e, id, pregunta, soluciones, motivo) {
    const [respuesta, ...otras] = soluciones.split('|');
    crear(e, id, 'orden', pregunta, respuesta, motivo, { otras });
  }
  function leer(e,id,pregunta,pantalla,buena,motivo) {
    const lineas = pantalla.split('\n');
    crear(e,id,'linea',pregunta,lineas[buena],motivo,{lineas});
  }
  function elegir(e,id,pregunta,opciones,motivo,pantalla='') {
    crear(e,id,'elegir',pregunta,opciones[0],motivo,{opciones,pantalla});
  }
  function ficha(e,id,pregunta,campos,motivo) {
    crear(e,id,'ficha',pregunta,Object.values(campos).map(v=>v.split('|')[0]).join('\n'),motivo,{campos});
  }
  function archivo(e,id,pregunta,respuesta,motivo) {
    crear(e,id,'archivo',pregunta,respuesta,motivo);
  }
  // Parte A. Las direcciones públicas y nombres del aula son de ejemplo.
  ficha(1,'ethernet','Configura Ethernet con la IP fija 192.168.10.42/24, la puerta de enlace 192.168.10.1 y el DNS 192.168.10.53.',
    {'Asignación de IP':'Manual','Dirección IPv4':'192.168.10.42','Prefijo o máscara':'24|/24|255.255.255.0','Puerta de enlace':'192.168.10.1','Asignación de DNS':'Manual','DNS preferido':'192.168.10.53'},
    'El prefijo delimita la red local. La puerta permite salir de ella y el DNS traduce nombres.');
  ficha(1,'wifi','Mantén la IP de la wifi en automático y configura 1.1.1.1 como DNS manual.',
    {'Asignación de IP':'Automática','Asignación de DNS':'Manual','DNS preferido':'1.1.1.1'},'Puedes recibir una IP por DHCP y escribir los DNS a mano.');
  ficha(1,'restaurar','Devuelve la Wi-Fi a su estado inicial. El router debe entregar tanto la dirección como los servidores de nombres.',
    {'Asignación de IP':'Automática','Asignación de DNS':'Automática'},'Con ambas opciones automáticas, el equipo puede usar los datos ofrecidos por DHCP.');
  cmd(2,'all','En CMD, muestra la MAC, el servidor DHCP y la fecha de caducidad de la concesión.','ipconfig /all','Sin /all faltan los detalles de la concesión.');
  cmd(2,'config','Usa un cmdlet de PowerShell para ver la IP, la puerta de enlace y los DNS de las conexiones activas.','Get-NetIPConfiguration|gip','Agrupa los datos por interfaz. Añade -All para incluir también adaptadores virtuales y desconectados.');
  cmd(2,'addr','En PowerShell, muestra cada IP con su prefijo y cómo se ha obtenido.','Get-NetIPAddress','Mira PrefixLength y PrefixOrigin. Una misma tarjeta puede tener varias direcciones.');
  cmd(2,'dns','¿Qué cmdlet te enseña únicamente los servidores DNS por interfaz y familia?','Get-DnsClientServerAddress','Mira ServerAddresses en la tarjeta que realmente usas.');
  leer(2,'virtual','Señala la tarjeta virtual, aunque figure como conectada.','Ethernet     Intel I219-V           Up\nvEthernet    Hyper-V Virtual Ethernet Adapter   Up\nWi-Fi        Intel AX201            Disconnected',1,'Hyper-V crea un adaptador virtual. El estado Up por sí solo no identifica hardware físico.');
  elegir(3,'fija','Vas a configurar una IP fija en una impresora. ¿Qué debes evitar para que dos equipos no usen la misma IP?',['Elegir una dirección que DHCP pueda entregar a otro equipo','Configurar una máscara de red','Reservar una IP libre fuera del rango dinámico'],'Comprueba que esté libre y excluida del reparto. Otra opción es reservarla en el servidor DHCP.');
  elegir(3,'salida','Un PC con IP fija se comunica con la red local, pero no tiene ruta para llegar a otras redes. ¿Qué le falta?',['Una puerta de enlace alcanzable','Un DNS secundario','Una dirección MAC nueva'],'IP y prefijo bastan para identificar vecinos de la subred. Para redes externas necesitas una ruta. Para usar nombres, resolución DNS.');
  cmd(4,'lo','Con el cable desconectado, haz ping a la dirección IPv4 de bucle local de Windows.','ping 127.0.0.1','La prueba se queda dentro del equipo. No comprueba el cable.');
  cmd(4,'gw','Comprueba con ping si responde la puerta de enlace 192.168.10.1.','ping 192.168.10.1','Compruebas el camino local hasta la puerta, siempre que acepte eco.');
  cmd(4,'ip','Comprueba por ICMP si llegas a 1.1.1.1 sin depender de DNS.','ping 1.1.1.1','Si contesta, hay conectividad IP hasta ese destino.');
  cmd(4,'host','Comprueba si example.com responde a un ping.','ping example.com','Antes de enviar el eco, el equipo debe obtener una dirección para el nombre.');
  cmd(4,'diez','En Windows, envía diez solicitudes de ping a 1.1.1.1.','ping -n 10 1.1.1.1|ping 1.1.1.1 -n 10','En Windows -n indica cantidad. En Linux se usa -c.');
  elegir(4,'stats','¿Qué puedes afirmar al ver esta prueba?',['Se perdió el 20 % de las respuestas. La media de las recibidas fue 18 ms.','El equipo está a 54 saltos.','La web funciona y tarda 18 ms en cargar.'],'El tiempo es de ida y vuelta. El TTL restante depende del inicial y de los saltos. ICMP no prueba la web.','Respuesta desde 1.1.1.1: tiempo=17ms TTL=54\nEnviados = 10, recibidos = 8, perdidos = 2\nMínimo = 12ms, máximo = 30ms, media = 18ms');
  cmd(5,'antes','En CMD, muestra la configuración completa de red para consultar la concesión DHCP antes de renovarla.','ipconfig /all','Apunta IPv4, servidor DHCP y horas de concesión.');
  cmd(5,'renovar','En Windows, renueva la concesión DHCP sin liberarla antes.','ipconfig /renew','El servidor puede confirmar la misma dirección.');
  cmd(5,'despues','Acabas de renovar la concesión DHCP. Muestra en CMD la configuración completa para comprobar cuándo caduca.','ipconfig /all','La caducidad puede cambiar aunque la IPv4 siga igual.');
  elegir(5,'misma','¿Ha fallado la renovación?',['No hay indicios de fallo. La caducidad se ha ampliado.','Sí, la dirección debería cambiar siempre.','Ahora la dirección es fija.'],'Una concesión renovada puede conservar la IP.','Antes   192.168.10.42   caduca 14:00\nDespués 192.168.10.42   caduca 18:00');
  cmd(5,'soltar','Libera la concesión DHCP en el PC de pruebas con Windows. La conexión se interrumpirá.','ipconfig /release','Libera la concesión DHCP. No elimina una IP configurada manualmente. Para pedir otra, usa /renew.');
  cmd(6,'antes','Antes de contactar con la impresora, consulta en CMD las asociaciones de IPv4 con direcciones físicas.','arp -a','Guarda la tabla para comparar. Las entradas dinámicas pueden caducar.');
  cmd(6,'eco','Haz ping a la impresora de la red local (192.168.10.80).','ping 192.168.10.80','El equipo necesita conocer la MAC del vecino para enviarle la trama.');
  cmd(6,'despues','Después del ping, muestra la tabla ARP en CMD.','arp -a','Compara la fila del destino con la tabla inicial.');
  leer(6,'mac','Antes del ping solo aparecían el router y el grupo multicast. Selecciona la nueva fila de la tabla ARP.','192.168.10.1    02-44-11-55-00-01  dinámica\n192.168.10.80   02-44-11-55-00-80  dinámica\n224.0.0.22      01-00-5e-00-00-16  estática',1,'La nueva MAC termina en 80. Para un destino externo buscarías la del siguiente salto.');
  elegir(6,'ndp','El PC conoce la IPv6 de la impresora de su red. ¿Cómo averigua su MAC?',['NDP mediante ICMPv6','ARP por difusión IPv4','Una consulta AAAA al DNS'],'AAAA da la IPv6 del nombre. NDP descubre vecinos del enlace.');
  cmd(7,'ano','En CMD, muestra las conexiones y los puertos en escucha. Incluye las IP y los puertos en formato numérico y el PID de cada proceso.','netstat -ano','-a incluye escuchas, -n evita resolver nombres y -o añade el PID.');
  cmd(7,'abno','Desde CMD como administrador, muestra las conexiones y los puertos en escucha con IP y puertos numéricos, ejecutable y PID.','netstat -abno','-b intenta mostrar el ejecutable. Puede requerir elevación y tardar más.');
  cmd(7,'pid','El puerto ocupado tiene PID 4216. Identifica el proceso en PowerShell por su ID.','Get-Process -Id 4216|gps -Id 4216|ps -Id 4216','El número de proceso une esta consulta con la salida de netstat.');
  leer(7,'listen','Señala quién espera conexiones en el puerto local 443.','TCP  192.168.10.42:50432  192.0.2.80:443  ESTABLISHED  3112\nTCP  0.0.0.0:443          0.0.0.0:0       LISTENING    4216\nTCP  127.0.0.1:8080       0.0.0.0:0       LISTENING    9012',1,'0.0.0.0 como dirección local indica todas las IPv4 locales. En la primera fila 443 es el puerto remoto y ya hay conexión.');
  cmd(8,'dns','En CMD, consulta la IP de example.com con la herramienta que también identifica al servidor DNS que responde.','nslookup example.com','Distingue la dirección del servidor DNS de las que aparecen en la respuesta.');
  for (const [tipo,uso,nota] of [
    ['A','la IPv4','A devuelve una dirección de 32 bits.'],['AAAA','la IPv6','AAAA devuelve una dirección de 128 bits.'],
    ['MX','los destinos de correo','Un MX con menor número tiene preferencia.'],['NS','los servidores de nombres autorizados','NS identifica servidores de la zona.'],
    ['CNAME','el nombre canónico del alias','CNAME apunta a otro nombre. No tiene por qué existir en todos los dominios.']]) {
    const host = tipo === 'CNAME' ? 'www.taller.test' : 'example.com';
    cmd(8,tipo,'Consulta el registro DNS que indica ' + uso + ' de ' + host + ' usando nslookup.','nslookup -type='+tipo+' '+host+'|nslookup -querytype='+tipo+' '+host+'|nslookup -q='+tipo+' '+host,nota);
  }
  leer(8,'servidor','¿Qué línea identifica al servidor al que se ha enviado la consulta?','Servidor: dns.aula.test (192.168.10.53)\nNombre: portal.aula.test\nAddress: 192.0.2.80',0,'La respuesta contiene la IP del portal. Si el DNS falla, la conexión directa por IP podría seguir funcionando.');
  cmd(9,'d','En Windows, muestra la ruta hasta 1.1.1.1 sin resolver los nombres de los routers.','tracert -d 1.1.1.1','-d evita la resolución inversa de los saltos.');
  cmd(9,'nombre','Muestra los saltos a example.com con la resolución de nombres normal de Windows.','tracert example.com','Al aumentar el TTL se descubren los routers que responden al agotarse.');
  cmd(9,'tcp','El trazado termina, pero la página no abre. Prueba TCP al 443 de example.com con PowerShell.','Test-NetConnection example.com -Port 443','TcpTestSucceeded indica si se abrió TCP, sin validar TLS ni HTTP.');
  elegir(9,'asterisco','¿Qué significa el segundo salto?',['No respondió a las sondas a tiempo, pero el tráfico siguió.','El corte está en el segundo router.','El servidor web está caído.'],'Cada tiempo es la ida y vuelta de una sonda. Un router puede filtrar o limitar las respuestas ICMP.','1  1 ms   1 ms   2 ms   192.168.10.1\n2  *      *      *      Tiempo agotado\n3  14 ms  13 ms  13 ms  1.1.1.1');
  cmd(10,'tabla','Muestra en CMD las tablas de rutas IPv4 e IPv6.','route print','Busca 0.0.0.0 con máscara 0.0.0.0 y ::/0.');
  cmd(10,'v6','Filtra en CMD la tabla de rutas para que solo aparezcan las de IPv6.','route print -6','La dirección del siguiente salto IPv6 puede ser local al enlace.');
  leer(10,'defecto','Señala la salida predeterminada IPv4.','10.0.0.0    255.0.0.0    192.168.10.2   5\n0.0.0.0     0.0.0.0      192.168.10.1  25\n::/0                      fe80::1       10',1,'El prefijo /0 sirve cuando ninguna ruta más específica coincide.');
  leer(10,'metrica','¿Qué ruta usará Windows para llegar a 10.4.3.8? La última columna es la métrica total.','10.0.0.0/8   vía 192.168.10.1   5\n10.4.0.0/16  vía 192.168.10.2  40\n10.4.0.0/16  vía 192.168.10.3  20',2,'Gana el prefijo más largo. Entre las dos /16, se escoge la de menor métrica.');
  cmd(11,'publica','Consulta en PowerShell la IP que ve el servicio https://api.ipify.org y muestra solo el resultado.','curl.exe https://api.ipify.org|Invoke-RestMethod https://api.ipify.org|irm https://api.ipify.org','El juego devuelve un ejemplo local. No envíes una captura con tu IP pública personal.');
  elegir(11,'cgnat','¿Por qué la IP de la interfaz WAN del router puede ser distinta de la IP que ve el servicio externo?',['El operador puede estar aplicando CGNAT.','La puerta de enlace tiene que ser pública.','El DNS ha duplicado la concesión.'],'El router traduce el origen privado a su WAN. Con CGNAT el operador hace otra traducción y varios clientes pueden compartir salida pública.','WAN del router     100.64.9.4\nServicio externo   203.0.113.17');
  cmd(12,'tcp','Usa el cmdlet de PowerShell que devuelve TcpTestSucceeded para example.com en HTTPS, puerto 443.','Test-NetConnection example.com -Port 443','El puerto se comprueba por TCP incluso si el host no responde a ping.');
  cmd(12,'nombre','Comprueba con un cmdlet qué registros devuelve el DNS para example.com.','Resolve-DnsName example.com','Separa un problema de nombres de un fallo en el servicio.');
  cmd(12,'route','Tras conectarte a la VPN, muestra todas las rutas con un cmdlet de PowerShell.','Get-NetRoute','Compara DestinationPrefix, NextHop e interfaz.');
  cmd(12,'vecinos','Muestra en PowerShell la tabla de vecinos IPv4 e IPv6 con el estado de cada entrada.','Get-NetNeighbor','Indica interfaz, IP, dirección de enlace y estado.');
  cmd(12,'solo6','Filtra por familia para ver únicamente vecinos IPv6 en PowerShell.','Get-NetNeighbor -AddressFamily IPv6','NDP descubre las asociaciones en IPv6.');

  // Parte B. Las tres máquinas de prácticas tienen discos separados.
  cmd(13,'nm','En Debian, comprueba con systemctl si NetworkManager está activo sin mostrar el informe completo.','systemctl is-active NetworkManager','active indica que el servicio está en marcha. Para saber si gestiona la tarjeta, consulta nmcli device status.');
  cmd(13,'sd','Comprueba con systemctl si systemd-networkd está activo, sin abrir el informe completo.','systemctl is-active systemd-networkd','Una unidad inactiva y una unidad inexistente requieren comprobaciones distintas.');
  cmd(13,'general','Pide a nmcli el resumen general de conectividad del equipo.','nmcli general status|nmcli general','STATE resume el estado global, no el de una tarjeta concreta.');
  cmd(13,'tarjeta','Usa nmcli para ver en una tabla qué tarjetas están gestionadas y con qué conexión.','nmcli device status|nmcli device','Busca el nombre de la tarjeta y si figura como unmanaged.');
  cmd(13,'list','En Debian, usa networkctl para mostrar las interfaces con las columnas OPERATIONAL y SETUP.','networkctl list|networkctl','SETUP indica cómo trata networkd el enlace.');
  cmd(13,'status','Con networkctl, pide el estado general sin indicar una interfaz.','networkctl status','Contrasta este resumen con el estado del enlace concreto.');
  elegir(13,'conflicto','NetworkManager y systemd-networkd están activos. ¿Cuál gestiona enp0s3?',['networkd. NetworkManager la deja sin gestionar.','Los dos a la vez porque están activos.','Ninguno. Hace falta lanzar dhclient.'],'Dos gestores sobre una tarjeta pueden competir por rutas, direcciones y DNS. Comprueba cada enlace antes de cambiar nada.','nmcli    enp0s3  ethernet  unmanaged  --\nnetworkctl    enp0s3  ether  routable  configured');
  elegir(13,'papel','El PC recibe una IP y una puerta de enlace. El ping a una IP externa funciona, pero falla al usar un nombre. ¿Qué revisarías?',['Qué DNS has recibido y si el sistema lo usa','Si DHCP sabe traducir el nombre','Si DNS ha asignado una MAC válida'],'DHCP entrega parámetros de red. DNS resuelve nombres. Un servicio puede funcionar y el otro fallar.');
  cmd(14,'perfiles','Pide a nmcli todos los perfiles guardados, también los desconectados.','nmcli connection show','Un perfil puede existir sin estar activo.');
  cmd(14,'estado','Busca la columna CONNECTION de cada dispositivo con nmcli.','nmcli device status|nmcli device','DEVICE es la tarjeta. CONNECTION es el perfil en uso.');
  cmd(14,'detalle','Muestra con nmcli la configuración activa de todos los dispositivos, incluidos IP4.GATEWAY e IP4.DNS.','nmcli device show','Compara esos datos con el perfil guardado.');
  leer(14,'asociado','¿Qué perfil está usando realmente enp0s3?','Puesto   ethernet  --\nInvitados wifi     wlp2s0\nAula     ethernet  enp0s3',2,'La última columna relaciona perfil y dispositivo.');
  cmd(15,'ver','Lee con nmcli el método IPv4 y los DNS guardados en el perfil Puesto.','nmcli connection show "Puesto"','ipv4.method auto permite DHCP. Revisa también ipv4.ignore-auto-dns.');
  cmd(15,'activar','El perfil Puesto ya está en automático. Actívalo con nmcli.','sudo nmcli connection up Puesto','Activar aplica el perfil. Verifica después qué recibió la tarjeta.');
  cmd(15,'probar','Comprueba con nmcli los parámetros que ha recibido solo enp0s3.','nmcli device show enp0s3','Busca IP4.ADDRESS, IP4.GATEWAY e IP4.DNS.');
  elegir(15,'auto','Hay dirección por DHCP pero no se usa el DNS entregado. ¿Qué lo explica?',['Se ignora el DNS automático.','El perfil tiene una IP fija.','El servidor DHCP ha rechazado la dirección.'],'Con ignore-auto-dns en yes necesitas otro origen para los DNS.','ipv4.method: auto\nipv4.ignore-auto-dns: yes\nipv4.dns: --\nIP4.ADDRESS[1]: 192.168.10.42/24');
  cmd(16,'antes','Consulta con nmcli la configuración guardada en el perfil Puesto.','nmcli connection show Puesto','Apunta el método, el DNS y las direcciones para poder volver atrás.');
  cmd(16,'manual','Con un solo comando de nmcli, configura el perfil Puesto con IP fija 192.168.10.42/24, puerta de enlace 192.168.10.1 y DNS 192.168.10.53 y 1.1.1.1 en ese orden.',
    'sudo nmcli connection modify Puesto ipv4.method manual ipv4.addresses 192.168.10.42/24 ipv4.gateway 192.168.10.1 ipv4.dns "192.168.10.53 1.1.1.1"','El prefijo va unido a la IP. Pasa los dos servidores como una sola propiedad.');
  cmd(16,'perfil','Consulta otra vez el perfil Puesto con nmcli, antes de activarlo.','nmcli connection show Puesto','Distingue los valores ipv4 guardados de los IP4 activos.');
  cmd(16,'up','Has guardado la IP fija. Reactiva el perfil Puesto para aplicar lo que acabas de escribir.','sudo nmcli connection up Puesto','Guardar y activar son pasos distintos.');
  cmd(16,'ip','Comprueba de un vistazo con ip las direcciones de todas las interfaces. Una línea por tarjeta.','ip -br addr|ip -br addr show','La salida breve permite detectar direcciones antiguas.');
  cmd(16,'ruta','Comprueba con ip la puerta de enlace mirando la tabla principal IPv4.','ip route|ip route show','La línea default via muestra la salida habitual.');
  cmd(16,'dns','La VM usa systemd-resolved. Consulta qué DNS ve por enlace con el informe completo.','resolvectl status','Un DNS escrito en un perfil puede no haber llegado al servicio que resuelve nombres.');
  cmd(16,'auto','Con un comando de nmcli, cambia el perfil Puesto a DHCP. Borra las IP, la puerta de enlace y los DNS manuales y activa la recepción automática de DNS.',
    'sudo nmcli connection modify Puesto ipv4.method auto ipv4.addresses "" ipv4.gateway "" ipv4.dns "" ipv4.ignore-auto-dns no','Activar auto sin limpiar los otros campos puede dejar valores adicionales. Después reactiva Puesto.');
  cmd(16,'aplicarauto','Has borrado los campos fijos del perfil Puesto. Actívalo de nuevo para obtener la concesión.','sudo nmcli connection up Puesto','Comprueba las direcciones recibidas y que no quede ninguna fija.');
  cmd(17,'servicio','Usa systemctl para consultar el estado de systemd-networkd y sus últimos mensajes.','systemctl status systemd-networkd','Mira Active y el registro. Loaded no significa que esté funcionando.');
  cmd(17,'listar','En la VM de networkd, enumera todos los enlaces y su estado de configuración.','networkctl list|networkctl','Comprueba el nombre real antes de escribir Name=.');
  cmd(17,'general','Consulta el estado general de la red con networkctl, sin especificar una interfaz.','networkctl status','Después puedes añadir el nombre de una tarjeta para ver su archivo.');
  cmd(17,'ls','Lista con permisos y propietarios los archivos locales de configuración de networkd.','ls -l /etc/systemd/network/','Los .network contienen reglas para interfaces. Mira su orden y cuáles coinciden.');
  cmd(18,'editar','Abre con nano y permisos de administrador el archivo 10-dhcp.network en el directorio local de networkd.','sudo nano /etc/systemd/network/10-dhcp.network','El nombre y la extensión importan. La interfaz de prácticas se llama enp0s3.');
  archivo(18,'dhcp','Escribe el archivo .network mínimo para la tarjeta enp0s3. Activa DHCP solo para IPv4.',redTaller.textoNetwork(false),'[Match] selecciona el enlace. [Network] contiene lo que se aplica. DHCP=ipv4 solicita configuración IPv4.');
  leer(18,'primero','Señala qué archivo aplica networkd a enp0s3. Están ordenados por nombre.','05-wifi.network    Name=wl*\n10-dhcp.network    Name=en*      DHCP=ipv4\n20-fija.network    Name=enp0s3   Address=192.168.10.42/24',1,'Se usa el primer archivo que coincide. Una regla más concreta situada después no gana.');
  cmd(19,'copia','Antes de editar, copia /etc/systemd/network/10-dhcp.network con el mismo nombre más .bak en el mismo directorio.','sudo cp /etc/systemd/network/10-dhcp.network /etc/systemd/network/10-dhcp.network.bak','Una copia terminada en .bak no compite como .network.');
  archivo(19,'fija','El archivo de DHCP está desactivado. Escribe 20-fija.network para enp0s3 con 192.168.10.42/24, puerta 192.168.10.1 y DNS 192.168.10.53.',redTaller.textoNetwork(true),'Usa Address con prefijo, Gateway y DNS dentro de [Network].');
  cmd(19,'reload','Recarga los archivos .network con networkctl sin reiniciar el servicio.','sudo networkctl reload','Se releen los archivos y pueden reconfigurarse los enlaces afectados.');
  cmd(19,'reconfigure','Tras recargar, fuerza que networkd vuelva a configurar únicamente enp0s3.','sudo networkctl reconfigure enp0s3','Reconfigure por sí solo no relee los archivos.');
  cmd(19,'archivo','Comprueba con networkctl qué archivo se aplicó a enp0s3.','networkctl status enp0s3','Network File debe apuntar al archivo que acabas de preparar.');
  cmd(19,'ip','Con ip muestra las direcciones solo de enp0s3 en formato detallado.','ip addr show enp0s3|ip addr show dev enp0s3','Busca inet y el prefijo, además del nombre de interfaz.');
  cmd(19,'ruta','Comprueba las rutas IPv4 después del cambio de networkd con ip.','ip route|ip route show','Revisa default via y el dispositivo de salida.');
  cmd(19,'dns','Has escrito DNS= y sigue fallando la resolución. Pide el estado de systemd-resolved con su herramienta de consulta.','resolvectl status','Verifica que el servicio está disponible y cómo se integra con /etc/resolv.conf.');
  cmd(19,'log','Busca solo los mensajes de la unidad systemd-networkd de los últimos diez minutos. Usa journalctl y la expresión inglesa con minutes ago.',
    'journalctl -u systemd-networkd --since "10 minutes ago"|journalctl --since "10 minutes ago" -u systemd-networkd','El filtro de unidad descarta otros servicios. El de tiempo limita la búsqueda al cambio reciente.');
  cmd(19,'volver','Falló la prueba. Restaura 10-dhcp.network desde su copia .bak en /etc/systemd/network/ conservando la copia.',
    'sudo cp /etc/systemd/network/10-dhcp.network.bak /etc/systemd/network/10-dhcp.network','Aparta reglas anteriores que interfieran, recarga, reconfigura y verifica Network File, dirección, ruta y DNS.');
  cmd(19,'restaurar','Ya has recuperado 10-dhcp.network. Haz que networkd vuelva a leer los archivos.','sudo networkctl reload','La copia de seguridad vuelve a tener extensión .network y precede a la fija.');
  cmd(19,'activar','Tras recargar los archivos de systemd-networkd, vuelve a configurar solo enp0s3 con networkctl.','sudo networkctl reconfigure enp0s3','Ya puedes comprobar el estado de ese enlace.');
  cmd(19,'verificar','Comprueba en networkctl que enp0s3 vuelve a usar 10-dhcp.network.','networkctl status enp0s3','Si sigue apareciendo el archivo fijo, revisa [Match], el orden y la recarga.');
  const tabla = [
    ['Dónde se guarda','Perfil de conexión','Archivo .network'],
    ['Herramienta','nmcli','networkctl'],['DHCP para IPv4','ipv4.method auto','DHCP=ipv4'],
    ['Dirección fija','ipv4.method manual e ipv4.addresses','Address= en [Network]'],
    ['Estado del enlace','nmcli device show enp0s3','networkctl status enp0s3'],
    ['Aplicar cambios','nmcli connection up Puesto','networkctl reload y reconfigure'],
    ['Registro','journalctl -u NetworkManager','journalctl -u systemd-networkd'],
    ['Recuperación','Restaurar y reactivar el perfil','Restaurar el archivo, recargar y reconfigurar']];
  crear(20,'tabla','tabla','En cada fila elige la opción de NetworkManager. La otra se asignará automáticamente a systemd-networkd.',tabla.map(f=>f.join(' · ')).join('\n'),'NetworkManager trabaja con perfiles. networkd elige un archivo por enlace.',{tabla});
  elegir(20,'elegir','¿Qué gestor elegirías para portátiles que cambian de wifi y cuál para servidores que comparten una plantilla de configuración?',['Perfiles de NetworkManager en los portátiles y archivos .network en los servidores','networkd en todos porque nmcli no se puede usar en scripts','NetworkManager en todos porque networkd necesita escritorio'],'nmcli permite cambiar perfiles desde terminal y automatizar órdenes. Los archivos de networkd son cómodos para distribuir versiones. Ambos pueden automatizarse.');
  elegir(20,'efecto','La IP escrita en el perfil no coincide con la que muestra ip addr. ¿Qué haces?',['Compruebo el perfil activo y lo aplico si procede.','Reinicio el servidor DNS.','Activo otro gestor sobre la misma interfaz.'],'ip addr muestra la IP que la tarjeta usa ahora. Si solo guardas los cambios en el perfil, puede seguir activa la IP anterior.');
  elegir(20,'dns','Ambas VM llegan a 1.1.1.1. Solo una resuelve nombres. ¿Qué comparas primero?',['DNS efectivo, /etc/resolv.conf y una consulta al servidor','Solo la dirección MAC','Solo el nombre del archivo .network'],'Que funcionen las rutas no demuestra que la aplicación esté usando el DNS previsto.');
  cmd(21,'link','Con ip comprueba enlaces y direcciones MAC sin listar las IP.','ip link show|ip link','UP indica activación administrativa. LOWER_UP informa del enlace inferior.');
  cmd(21,'addr','Con ip consulta todas las direcciones de Debian en formato detallado.','ip addr show|ip addr','inet e inet6 permiten distinguir las dos familias.');
  cmd(21,'breve','Resume el estado y las IP de todas las tarjetas, una por línea.','ip -br addr|ip -br addr show','lo es la interfaz de bucle local, con 127.0.0.1 y ::1.');
  cmd(21,'stats','Sospechas que la interfaz descarta paquetes. Muestra los contadores de recepción y envío con ip.','ip -s link|ip -s link show','Compara errors y dropped en RX y TX antes y después de usar el enlace.');
  cmd(21,'update','Con apt actualiza el índice de paquetes antes de instalar las utilidades clásicas.','sudo apt update|sudo apt-get update','Actualiza las listas. No instala todavía la herramienta.');
  cmd(21,'tools','Falta ifconfig. Instala con apt el paquete que también trae el netstat tradicional.','sudo apt install net-tools|sudo apt-get install net-tools','Ambas herramientas pertenecen a net-tools.');
  cmd(21,'ifconfig','Usa ifconfig para mostrar todas las interfaces, incluidas las inactivas.','ifconfig -a','-a incluye las interfaces desactivadas. Consulta man ifconfig para revisar las opciones de la versión instalada.');
  cmd(21,'resumen','Consulta con ifconfig la tabla corta de contadores de las tarjetas.','ifconfig -s','Las columnas RX y TX resumen paquetes, errores y descartes.');
  elegir(21,'opciones','¿Qué grupo de opciones de ifconfig está bien explicado?',['-a incluye tarjetas inactivas, -s resume y -v da más detalles.','-a cambia la MAC, -s fija la máscara y -v muestra los vecinos.','-a lista rutas, -s solo muestra IPv6 y -v cambia la velocidad.'],'up y down cambian el estado, mtu ajusta el tamaño y netmask la máscara. Para rutas y varias direcciones usa las herramientas ip.');
  cmd(21,'man','Abre el manual de la herramienta clásica ifconfig para consultar las opciones de tu versión.','man ifconfig','-s resume contadores, -a incluye interfaces inactivas. Para configuraciones modernas se suele usar ip.');
  elegir(21,'lo','¿Por qué aparece la interfaz «lo» incluso en una máquina virtual sin tarjeta de red?',['Es el bucle local del sistema.','Es el adaptador de la VPN.','Es la puerta que crea el hipervisor.'],'ip addr muestra direcciones por enlace. ipconfig /all añade concesión, DNS y puerta. En Debian revisa también ip route y el resolutor.');
  cmd(22,'edit','Abre con nano el archivo principal de configuración de ifupdown. Usa permisos de administrador.','sudo nano /etc/network/interfaces','Esta VM usa ifupdown. Evita mezclarlo con otro gestor para la misma tarjeta.');
  archivo(22,'fija','En /etc/network/interfaces, configura enp0s3 para que se active al arrancar con IP fija 192.168.10.42/24 y puerta de enlace 192.168.10.1. Escribe solo ese bloque, sin DNS.','auto enp0s3\niface enp0s3 inet static\n    address 192.168.10.42/24\n    gateway 192.168.10.1','auto activa al arrancar. inet static declara IPv4 fija. Conserva el bloque de lo.');
  cmd(22,'resolv','En esta VM /etc/resolv.conf es un archivo normal sin gestor. Ábrelo con nano como administrador.','sudo nano /etc/resolv.conf','Comprueba primero si un servicio lo genera. En ese caso, cambiarlo a mano puede durar muy poco.');
  archivo(22,'nameserver','Deja solo el servidor 192.168.10.53 en resolv.conf.','nameserver 192.168.10.53','La directiva es nameserver seguida de la IP del DNS.');
  cmd(22,'restart','Reinicia el servicio networking con su script de /etc/init.d/.','sudo /etc/init.d/networking restart','Hazlo desde la consola de la VM para evitar perder una sesión remota.');
  cmd(22,'validar','Comprueba las interfaces activas con la utilidad clásica de net-tools.','ifconfig','Compara la dirección y la máscara con la salida de ip addr.');
  cmd(22,'validarip','En Debian, usa ip para mostrar todas las direcciones y sus prefijos en formato detallado.','ip addr|ip addr show','Así verificas el estado efectivo tras reiniciar.');
  cmd(22,'web','Pide solo las cabeceras HTTPS de https://example.com con curl para comprobar el acceso web.','curl -I https://example.com|curl --head https://example.com','Una respuesta HTTP prueba más que un eco. Para la entrega comprueba también la web en el navegador.');
  archivo(23,'auto','Escribe las dos líneas de /etc/network/interfaces que activan enp0s3 al arrancar y solicitan una IPv4 por DHCP.','auto enp0s3\niface enp0s3 inet dhcp','Retira los campos fijos y vuelve a aplicar la configuración.');
  cmd(23,'aplicar','Vuelve a arrancar la red de ifupdown desde su script tras guardar el bloque DHCP.','sudo /etc/init.d/networking restart','Guardar el archivo no cambia por sí solo el estado de la interfaz.');
  cmd(23,'existe','Usa command para localizar el ejecutable dhclient sin iniciarlo.','command -v dhclient','Si no devuelve ruta, revisa el PATH y la disponibilidad del paquete. Un gestor puede usar su propio cliente.');
  cmd(23,'instala','El repositorio de esta VM ofrece isc-dhcp-client. Instálalo con apt.','sudo apt install isc-dhcp-client|sudo apt-get install isc-dhcp-client','Comprueba antes la disponibilidad de ese paquete en tu versión y si de verdad hace falta.');
  cmd(23,'manual','Consulta el manual local del cliente DHCP independiente.','man dhclient','-v muestra mensajes, -1 limita el intento de conseguir concesión y -r la libera. El cliente renueva automáticamente.');
  cmd(23,'liberar','Usa dhclient para liberar la concesión DHCP de enp0s3 en la máquina de prácticas.','sudo dhclient -r enp0s3','No lances otro cliente en paralelo a un gestor de red.');
  cmd(23,'solicitar','Tras liberar la concesión pide otra con dhclient en enp0s3 y muestra los mensajes detallados.','sudo dhclient -v enp0s3','El cliente solicita parámetros y renueva antes de que caduquen. NetworkManager y networkd pueden encargarse por su cuenta.');
  cmd(23,'ip','Tras obtener la concesión, comprueba con ip todas las direcciones en formato largo.','ip addr|ip addr show','Busca la IPv4 de enp0s3 y el indicador dynamic cuando esté disponible.');
  cmd(23,'ruta','Verifica con ip la tabla de rutas tras la concesión.','ip route|ip route show','Busca la ruta por defecto y el dispositivo.');
  cmd(23,'dns','En una máquina con resolved, verifica el DNS recibido con el informe de resolvectl.','resolvectl status','Si no está disponible, identifica el resolutor real y revisa /etc/resolv.conf.');
  cmd(24,'count','En Debian, envía diez solicitudes de ping a 1.1.1.1.','ping -c 10 1.1.1.1','En Linux -c cuenta los envíos. En Windows es -n.');
  cmd(24,'size','Envía cuatro ecos con 1200 bytes de datos cada uno a 192.168.10.1.','ping -c 4 -s 1200 192.168.10.1','-s indica la carga útil. La cabecera ICMP añade ocho bytes.');
  cmd(24,'interval','En Debian, envía tres solicitudes de ping a example.com con dos segundos entre ellas.','ping -c 3 -i 2 example.com','-i ajusta el intervalo. Un nombre necesita resolución antes del eco.');
  cmd(24,'tiempo','Prueba 1.1.1.1 dos veces con una espera de respuesta de un segundo usando -W.','ping -c 2 -W 1 1.1.1.1','-W limita la espera de respuesta. -w en minúscula marca un plazo global.');
  elegir(24,'corte','El router responde con ttl=64 en 0,5 ms. Hacia 1.1.1.1 hay un 100 % de pérdida. ¿Cuál es la conclusión prudente?',['El enlace hasta la puerta funciona. Reviso ruta, salida y posible filtrado ICMP.','El DNS está mal.','El proveedor está caído con seguridad.'],'Se probó una IP. El TTL restante no mide la latencia. La falta de ecos externos no demuestra por sí sola un corte total.');
  cmd(25,'listen','Con ss, lista sockets TCP en escucha y UDP locales, sin traducir números a nombres.','ss -tuln','-t TCP, -u UDP, -l escucha y -n valores numéricos. UDP puede salir como UNCONN.');
  cmd(25,'proc','Con ss muestra todos los sockets TCP y UDP, con números y procesos.','sudo ss -tunap','-a incluye conexiones y escuchas. -p solicita procesos. Con permisos puedes ver también los de otros usuarios.');
  cmd(25,'clasico','Revisa con netstat en Debian los puertos TCP y UDP en escucha, numéricos y con su programa.','sudo netstat -tulnp','Contrasta las escuchas con los servicios previstos. En Windows netstat -ano incluye el PID con -o.');
  leer(25,'local','¿Qué servicio TCP solo admite conexiones IPv4 desde la propia máquina?','udp UNCONN  0.0.0.0:5353    avahi-daemon\ntcp LISTEN  127.0.0.1:8080  aula\ntcp LISTEN  0.0.0.0:443     nginx',1,'127.0.0.1 es local. Escuchar en todas las direcciones tampoco garantiza que el cortafuegos deje pasar tráfico.');
  // Disponibilidad y ayuda de los programas que pueden faltar en una instalación mínima.
  cmd(26,'localizar','Antes de instalar nada, comprueba con command si la shell encuentra dig.','command -v dig','La ruta confirma que la shell puede localizar el programa. Si no aparece, comprueba el paquete y el PATH.');
  cmd(26,'update','Actualiza la lista de paquetes con apt antes de instalar dig.','sudo apt update|sudo apt-get update','Puede haber cambiado la versión disponible.');
  cmd(26,'apt','Instala con apt el paquete de utilidades DNS que indica la práctica para disponer de dig.','sudo apt install dnsutils|sudo apt-get install dnsutils','En Debian dnsutils proporciona las herramientas de consulta mediante sus dependencias.');
  cmd(26,'ayuda','Pide a dig su ayuda breve de opciones, sin consultar ningún servidor.','dig -h','La ayuda distingue servidor, nombre, tipo de registro y opciones de salida.');
  cmd(26,'normal','Pide a dig la respuesta completa por defecto para example.com.','dig example.com|dig example.com A','Mira status, ANSWER, el servidor consultado y Query time.');
  cmd(26,'short','Usa dig para mostrar solo las direcciones IPv4 de example.com en formato breve.','dig +short example.com A|dig +short example.com','+short omite las secciones y deja las respuestas.');
  cmd(26,'dns','Pregunta a 1.1.1.1 por los registros de correo de example.com usando dig.','dig @1.1.1.1 example.com MX','@ elige el servidor para esa consulta. Un MX 0 . indica que el dominio no acepta correo.');
  cmd(26,'ns','Con dig consulta los servidores autoritativos de example.com.','dig example.com NS','NS identifica los servidores de nombres de la zona.');
  cmd(26,'aaaa','Consulta con dig las direcciones IPv6 de example.com en formato corto.','dig example.com AAAA +short','El tipo AAAA pide IPv6 incluso si llegas al servidor DNS por IPv4.');
  cmd(26,'alias','Comprueba con dig si www.taller.test es un alias. Pide su registro específico.','dig www.taller.test CNAME','Un CNAME redirige el nombre a otro nombre canónico.');
  cmd(26,'ptr','Haz con dig una consulta inversa de 1.1.1.1.','dig -x 1.1.1.1','-x construye el nombre inverso y solicita PTR.');
  elegir(26,'fallo','¿Ha contestado el DNS?',['Sí. Indica que ese nombre no existe.','No. Se ha agotado el tiempo de espera.','Sí. Ha devuelto una dirección IPv6.'],'NXDOMAIN es una respuesta negativa. Un timeout indica que no recibiste respuesta a tiempo.',';; status: NXDOMAIN, id: 3429\n;; ANSWER: 0\n;; SERVER: 192.168.10.53#53');

  // Objetivos del encabezado que no tienen un ejercicio numerado propio.
  ficha(27,'ipv6','Configura Ethernet manualmente con la IPv6 2001:db8:10::42/64, la puerta de enlace fe80::1 y el DNS 2001:db8:10::53.',
    {'Dirección IPv6':'2001:db8:10::42','Longitud de prefijo':'64|/64','Puerta IPv6':'fe80::1','DNS IPv6':'2001:db8:10::53'},'La puerta de enlace puede usar una dirección local de enlace. El prefijo identifica la red del aula.');
  cmd(27,'ip','Comprueba con ip solo las direcciones IPv6 de enp0s3.','ip -6 addr show enp0s3|ip -6 addr show dev enp0s3','Una dirección fe80:: por sí sola no permite salir del enlace.');
  cmd(28,'leer','Lee aula.pcap con tcpdump. Muestra las direcciones IP y los puertos en formato numérico.','tcpdump -nn -r aula.pcap|tcpdump -r aula.pcap -nn','-r lee el archivo guardado y -nn mantiene direcciones y puertos numéricos.');
  cmd(28,'capturar','En la VM de prácticas autorizada, recoge solo dos paquetes DNS del puerto 53 en enp0s3 con tcpdump. Usa números para IP y puerto.','sudo tcpdump -i enp0s3 -nn -c 2 port 53|sudo tcpdump -nn -i enp0s3 -c 2 port 53','-i elige la tarjeta, -c limita la muestra y port 53 selecciona el tráfico. El juego solo muestra datos inventados.');
  leer(28,'traza','Señala la respuesta DNS a la consulta 730.','10:01:02 IP 192.168.10.42.50120 > 192.168.10.53.53: 730+ A? taller.test.\n10:01:02 IP 192.168.10.53.53 > 192.168.10.42.50120: 730 1/0/0 A 192.168.10.80\n10:01:03 IP 192.168.10.42.51224 > 192.168.10.80.443: Flags [S]',1,'La consulta y la respuesta llevan el número 730. En la respuesta, el servidor DNS envía los datos desde el puerto 53.');
  elegir(29,'entrega','El profesor pide pruebas reproducibles. ¿Qué adjuntas?',['Capturas propias con sistema, interfaz, objetivo, orden, opciones, resultados y conclusión.','Solo un pantallazo del juego.','Un listado de órdenes sin resultados.'],'Trabaja en las máquinas reales. Oculta claves, IP públicas personales y datos sensibles. Si usaste IA, indica la herramienta y los prompts completos.');
  elegir(29,'informe','Elige la conclusión que respaldan los datos de tu informe.',['En Debian, enp0s3 llega al DNS y obtiene una respuesta negativa para ese nombre.','El router no funciona.','El DNS no ha contestado.'],'Una conclusión útil identifica el equipo, la prueba y el límite de lo demostrado.','Debian 13 · enp0s3\ndig @192.168.10.53 aula.test\nstatus: NXDOMAIN · Query time: 4 msec');

  // En estas capturas el alumno tiene que escribir el dato o la siguiente orden.
  function dato(e,id,pregunta,pantalla,respuesta,motivo,...otras) {
    crear(e,id,'lectura',pregunta,respuesta,motivo,{pantalla,otras});
  }
  dato(1,'puerta','En estas propiedades de Ethernet, escribe la dirección a la que se envía el tráfico destinado a otras redes.','Asignación de IP: Manual\nDirección IPv4: 192.168.10.42/24\nPuerta predeterminada: 192.168.10.1\nDNS preferido: 192.168.10.53','192.168.10.1','La puerta predeterminada es el siguiente salto si no hay una ruta más concreta.');
  dato(2,'leer','¿Qué comando de CMD generó este detalle?','Adaptador de Ethernet Ethernet:\n Dirección física . . . . : 08-00-27-4A-91-2C\n DHCP habilitado . . . . : Sí\n Concesión obtenida . . . : 08:04\n Servidor DHCP . . . . . : 192.168.10.1','ipconfig /all','La concesión, la MAC y el servidor DHCP indican la vista detallada.');
  dato(3,'prefijo','Escribe en formato CIDR el prefijo correspondiente a esta máscara.','Dirección IPv4: 10.42.5.66\nMáscara: 255.255.255.192','/26','Los tres primeros octetos aportan 24 bits. El 192 final añade otros dos.','26');
  dato(4,'eco','A partir del resumen, escribe el porcentaje de paquetes perdidos.','Enviados = 10, recibidos = 7\nTiempo mínimo = 11 ms, máximo = 82 ms','30%','Faltan tres respuestas de diez. No confundas el tiempo máximo con la pérdida.','30','30 %');
  dato(5,'comando','El adaptador no tiene IPv4 después de esta orden. ¿Cómo pides otra concesión?','PS C:\\> ipconfig /release\nEthernet · DHCP habilitado: Sí\nIPv4: --','ipconfig /renew','Solo sirve en interfaces que usan DHCP.');
  dato(6,'fisica','Escribe la MAC que usarías para entregar una trama al equipo 192.168.10.91, en tu misma /24.','192.168.10.1    02-44-11-55-00-01  dinámica\n192.168.10.91   02-44-11-55-00-91  dinámica','02-44-11-55-00-91','El destino está en el mismo enlace, así que usas su propia MAC.','02:44:11:55:00:91');
  dato(7,'leerpid','Escribe solo el PID del proceso que tiene una conexión abierta con el servidor remoto.','TCP  0.0.0.0:443        0.0.0.0:0      LISTENING    4216\nTCP  192.168.10.42:51702 192.0.2.6:443  ESTABLISHED  3160','3160','El PID es la última columna. ESTABLISHED identifica una sesión ya abierta.');
  dato(7,'puerto','¿Cuál es el puerto local de esta conexión?','Proto  Local                   Remoto           Estado        PID\nTCP    192.168.10.42:49268     192.0.2.44:443   ESTABLISHED   2876','49268','El 443 pertenece al servidor. 2876 es el PID.');
  dato(8,'prioridad','¿A qué servidor se intentará entregar el correo primero? Escribe su nombre.','aula.test  MX preference = 30, mail exchanger = mx2.aula.test\naula.test  MX preference = 10, mail exchanger = mx1.aula.test','mx1.aula.test','En MX se prefiere el valor más bajo.','mx1.aula.test.');
  dato(9,'siguiente','Usa PowerShell para comprobar si example.com acepta conexiones TCP en el puerto 443. Usa el nombre del servidor.','Traza a example.com [192.0.2.80]\n 1   1 ms  192.168.10.1\n 2   *  *  *\n 3  14 ms  192.0.2.80','Test-NetConnection example.com -Port 443','El trazado no comprueba el puerto.');
  dato(10,'ipv6','Escribe la IPv6 de la puerta de enlace que se usará para llegar a 2001:db8:20::10.','::/0               fe80::1     10\n2001:db8:20::/64   fe80::2     40','fe80::2','El /64 coincide y es más específico que ::/0.');
  dato(11,'privada','Escribe la IP privada del ordenador.','Ethernet     192.168.10.42/24\nDefault      192.168.10.1\nWAN          100.64.9.4\nWeb externa  203.0.113.17','192.168.10.42','La IP de la tarjeta es distinta de la puerta, la WAN y la dirección que ve la web externa.');
  dato(12,'probar','¿Qué puerto de destino intentó abrir PowerShell?','ComputerName     : example.com\nRemoteAddress    : 192.0.2.80\nRemotePort       : 8443\nTcpTestSucceeded : False','8443','False indica que no se abrió esa conexión. No dice que toda la máquina esté caída.');
  dato(13,'gestor','Escribe el nombre del servicio que administra este enlace.','nmcli device status → enp0s3  ethernet  unmanaged  --\nnetworkctl status enp0s3 → Network File: /etc/systemd/network/10-aula.network','systemd-networkd','Mira qué gestor aplicó el archivo de la tarjeta.','networkd');
  dato(14,'leer','Escribe solo el nombre del dispositivo asociado al perfil Biblioteca.','NAME         TYPE      DEVICE\nPuesto       ethernet  --\nBiblioteca   ethernet  enp0s8','enp0s8','El perfil y la tarjeta pueden tener nombres distintos.');
  dato(15,'metodo','Escribe el valor de ipv4.method que permite obtener dirección por DHCP.','ipv4.method: ______\nIP4.ADDRESS[1]: 192.168.10.69/24\nDHCP4.OPTION[1]: lease_time = 7200','auto','El valor de NetworkManager para IPv4 automática es auto.');
  dato(16,'aplicar','Puesto está conectado. Has modificado su dirección, pero sigue activa la antigua. ¿Cómo reactivas el perfil?','ipv4.addresses: 192.168.10.42/24\nIP4.ADDRESS[1]: 192.168.10.86/24','sudo nmcli connection up Puesto','Comprueba después IP, ruta y DNS.');
  dato(17,'archivo','Indica solo el nombre del archivo elegido para esta tarjeta, sin la ruta.','● 2: enp0s3\nNetwork File: /etc/systemd/network/05-lan.network\nAddress: 192.168.10.86','05-lan.network','Network File identifica la configuración aplicada.');
  dato(18,'match','Corrige la línea Name= para que el archivo se aplique a la interfaz de la captura.','2: enp0s8: <UP,LOWER_UP>\n[Match]\nName=enp0s3\n[Network]\nDHCP=ipv4','Name=enp0s8','El nombre real de la tarjeta puede cambiar de una VM a otra.');
  dato(19,'errata','Corrige la línea de la puerta de enlace que systemd-networkd ha rechazado.','20-fija.network:6: Unknown key Gateway4 in section [Network]\nGateway4=192.168.10.1','Gateway=192.168.10.1','La directiva de networkd es Gateway. Revisa el registro y las rutas tras aplicar.');
  dato(20,'efectiva','Escribe la IPv4 efectiva sin el prefijo.','nmcli connection show Puesto  → ipv4.addresses: 192.168.10.42/24\nip -br addr  → enp0s3 UP 192.168.10.86/24','192.168.10.86','La tarjeta aún conserva la .86. La .42 está guardada en el perfil.');
  dato(21,'contador','¿Cuántos paquetes se han descartado al recibir?','RX    bytes  packets  errors  dropped\n      22701      340       2       17\nTX    bytes  packets  errors  dropped\n      10201      134       0        4','17','Mira la fila RX y la columna dropped. Los errores figuran aparte.');
  dato(22,'dns','La navegación por nombre falla. Escribe la línea de resolv.conf para usar el DNS indicado.','DNS del aula: 192.168.10.53\n$ cat /etc/resolv.conf\n# sin servidor','nameserver 192.168.10.53','Solo edita este archivo directamente si no lo genera otro servicio.');
  dato(23,'cliente','Escribe el nombre del ejecutable que ha encontrado la shell, sin la ruta.','$ command -v dhclient\n/usr/sbin/dhclient','dhclient','Que exista el ejecutable no implica que sea el cliente que lleva la tarjeta.');
  dato(24,'latencia','Escribe la latencia media en milisegundos, solo el número.','4 packets transmitted, 4 received, 0% packet loss\nrtt min/avg/max/mdev = 6.1/14.3/28.1/8.2 ms','14.3','avg es el segundo valor. El tiempo máximo es 28,1 ms.','14,3');
  dato(25,'proceso','Indica solo el PID del proceso que escucha en TCP 631.','udp UNCONN  0.0.0.0:5353   users:(("avahi",pid=220,fd=5))\ntcp LISTEN  127.0.0.1:631  users:(("cupsd",pid=845,fd=7))','845','El proceso es cupsd. fd=7 es el descriptor del socket.');
  dato(26,'ttl','¿Cuántos segundos de caché quedan para esta respuesta?',';; ANSWER SECTION:\nexample.com.   248   IN   A   192.0.2.80\n;; Query time: 7 msec','248','En DNS el TTL se expresa en segundos. Es distinto del TTL de un paquete IP.');


  // Solo se normalizan opciones equivalentes de la herramienta correspondiente.
  // Los argumentos posicionales (origen/destino, interfaz, etc.) conservan su orden.
  function abreviatura(texto, palabra, minimo=1) {
    return texto.length>=minimo && palabra.startsWith(texto);
  }
  function windows(v) {
    v=v.toLowerCase().replace(/^(ipconfig|ping|tracert|arp|netstat|nslookup|route)\.exe(?= |$)/,'$1')
      .replace(/^(ipconfig|ping|tracert|arp|netstat) \//,'$1 -')
      .replace(/^ipconfig -/,'ipconfig /').replace(/^arp -g$/,'arp -a')
      .replace(/^route -6 print$/,'route print -6')
      .replace(/^nslookup -(?:q|querytype|type)=/,'nslookup -type=')
      .replace(/^nslookup (.+)\.$/,'nslookup $1')
      .replace(/^tnc /,'test-netconnection ').replace(/^(ps|gps) /,'get-process ')
      .replace(/^irm /,'invoke-restmethod ').replace(/^invoke-restmethod -uri[ :]/,'invoke-restmethod ')
      .replace(/^get-process -id:/,'get-process -id ')
      .replace(/^resolve-dnsname -name[ :]/,'resolve-dnsname ')
      .replace(/^get-netneighbor -(\w+)[ :]/,(op,k)=>abreviatura(k,'addressfamily',3)?'get-netneighbor -addressfamily ':op);
    if(v.startsWith('test-netconnection ')) {
      v=v.replace(/ -(\w+)[ :]/g,(op,k)=>{
          if(k==='cn'||k==='remoteaddress'||abreviatura(k,'computername',4))return ' ';
          if(abreviatura(k,'port',2))return ' -port ';
          return op;
        })
        .replace(/^test-netconnection -port (\d+) (\S+)$/, 'test-netconnection $2 -port $1');
    }
    return v;
  }
  function ip(v) {
    return v.replace(/^ip -(\w+) /,(op,k)=>{
        if(abreviatura(k,'brief',2))return 'ip -br ';
        if(abreviatura(k,'statistics'))return 'ip -s ';
        return op;
      })
      .replace(/^ip (-br |-6 )?(?:a|ad|add|addr|addre|addres|address)\b/,'ip $1addr')
      .replace(/^ip (?:-4 )?(?:r|ro|rou|rout|route)\b/,'ip route')
      .replace(/^ip (-s )?(?:l|li|lin|link)\b/,'ip $1link')
      .replace(/^(ip (?:-\S+ )?(?:addr|link|route)) (?:s|sh|sho|show|lst|list)(?= |$)/,'$1 show')
      .replace(/^(ip (?:-\S+ )?(?:addr|link|route)) show$/,'$1')
      .replace(/^ip route show table main$/,'ip route')
      .replace(/^(ip (?:-6 )?addr show) dev /,'$1 ');
  }
  function nmcli(v) {
    v=v.replace(/^nmcli (\w+)\b/,(op,k)=>{
        const objeto=['connection','device','general'].find(nombre=>abreviatura(k,nombre));
        return objeto?'nmcli '+objeto:op;
      })
      .replace(/^nmcli (device|general) (?:s|st|sta|stat|statu|status)$/,'nmcli $1')
      .replace(/^nmcli (device|connection) (?:sh|sho)\b/,'nmcli $1 show')
      .replace(/^nmcli connection s\b/,'nmcli connection show')
      .replace(/^nmcli connection (?:m|mo|mod|modi|modif)\b/,'nmcli connection modify')
      .replace(/^nmcli connection u\b/,'nmcli connection up')
      .replace(/^nmcli connection (show|up|modify) id /,'nmcli connection $1 ')
      .replace(/^nmcli connection$/,'nmcli connection show');
    if(!v.startsWith('nmcli connection modify '))return v;
    const tokens=v.match(/"[^"]*"|\S+/g);
    const pares=[], alias={ip4:'ipv4.addresses',gw4:'ipv4.gateway'};
    for(let i=4;i<tokens.length;i+=2) {
      const clave=alias[tokens[i]]||tokens[i], valor=tokens[i+1];
      if(valor===undefined)return v;
      let dato=valor.replace(/^"(.+)"$/,'$1');
      if(clave==='ipv4.dns')dato=dato.replace(/\s*,\s*|\s+/g,',');
      if(clave==='ipv4.ignore-auto-dns' && /^(false|0|off)$/.test(dato))dato='no';
      pares.push(clave+'='+dato);
    }
    return tokens.slice(0,4).join(' ')+' '+pares.sort().join(' ');
  }
  function debian(v) {
    v=v.replace(/^sudo /,'');
    if(v.startsWith('ip '))return ip(v);
    if(v.startsWith('nmcli '))return nmcli(v);
    if(v.startsWith('journalctl ')){
      return v.replace(/ --no-pager(?= |$)/g,'').replace(/ --unit[= ]| -u ?/g,' -u ').replace(/ --since[= ]| -S ?/g,' --since ')
        .replace(/ -u (\S+)\.service\b/,' -u $1')
        .replace(/^journalctl --since ("[^"]+") -u (\S+)$/,'journalctl -u $2 --since $1');
    }
    if(/^(systemctl|networkctl|resolvectl) /.test(v)){
      v=v.replace(/ --no-pager(?= |$)/g,'');
      return v.startsWith('systemctl ')?v.replace(/\.service$/,''):v;
    }
    if(v.startsWith('dhclient '))return v.replace(/^dhclient (enp0s3) (-[rv])$/,'dhclient $2 $1');
    if(v.startsWith('ls '))return v.replace(/(\/etc\/systemd\/network)\/?(?= |$)/,'$1')
      .replace(/^ls (\/\S+) (-\w+)$/,'ls $2 $1').replace(/^ls -[ahA]*l[ahA]* /,'ls -l ');
    if(/^apt(-get)? /.test(v))return v.replace(/ (?:-y|--yes|--assume-yes)(?= |$)/g,'');
    if(v.startsWith('curl '))return v.replace(/ --head\b/,' -I').replace(/^curl (\S+) -I$/,'curl -I $1').replace(/^(curl -I https:\/\/example\.com)\/$/,'$1');
    if(v.startsWith('ping '))return v.replace(/ (-[csiW])(?=\d)/g,'$& ').replace(/ (-[iW]) (\d+)\.0+\b/g,' $1 $2');
    if(v.startsWith('dig ')&&!v.includes(' -x ')){
      const args=v.slice(4).replace(/(?:^| )-t ([a-zA-Z]+)\b/g,' $1')
        .replace(/(?:^| )-q (?=[\w.-]+\.)/g,' ').trim().split(' ');
      return 'dig '+args.map(t=>t.startsWith('-')?t:t.toLowerCase().replace(/\.$/,'')).sort().join(' ');
    }
    return v;
  }
  function canon(s,win) {
    const entrada=s.trim().replace(/\\\s*\n/g,' ').replace(/\s+/g,' ').replace(/'/g,'"').replace(/"([^"\s]+)"/g,'$1');
    let v=win?windows(entrada):debian(entrada);
    if(!win&&/^(ss|netstat) /.test(v)){
      const largos={tcp:'t',udp:'u',numeric:'n',listening:'l',all:'a'};
      largos[v.startsWith('ss ')?'processes':'program']='p';
      v=v.replace(/ --([a-z]+)\b/g,(op,k)=>Object.hasOwn(largos,k)?' -'+largos[k]:op);
    }
    if (/^(ss|netstat) (-[a-z]+ ?)+$/.test(v)) return v.split(' ')[0]+' -'+[...v.slice(v.indexOf(' ')).replace(/[- ]/g,'')].sort().join('');
    if (/^ping /.test(v)) {
      const flags=v.match(/-[a-zA-Z] \d+(?:\.\d+)?/g)||[];
      return v.replace(/-[a-zA-Z] \d+(?:\.\d+)?/g,'').replace(/\s+/g,' ').trim()+(flags.length?' '+flags.sort().join(' '):'');
    }
    return v;
  }
  function corregir(q,valor) {
    if(q.tabla&&valor===q.tabla.map(f=>f[1]).join('\n'))return true;
    if(typeof valor!=='string' || !valor.trim()) return false;
    if(q.tipo==='orden'||q.tipo==='lectura') return [q.respuesta,...q.otras].some(a=>canon(a,q.e<=12)===canon(valor,q.e<=12));
    if(q.tipo==='archivo') {
      const limpio=s=>s.split('\n').map(l=>l.trim().replace(/\s+/g,' ').replace(/\s*=\s*/g,'=')).filter(l=>l&&!l.startsWith('#')).join('\n');
      const normal=s=>limpio(s).split('\n').reduce((acc,l)=>{
        if(l.startsWith('[')||l.startsWith('iface ')) acc.clave=l;
        acc.lista.push(acc.clave+':'+l);
        return acc;
      },{clave:'',lista:[]}).lista.sort().join('\n');
      return normal(valor.replace(/192\.168\.10\.42\s+netmask\s+255\.255\.255\.0/,'192.168.10.42/24'))===normal(q.respuesta);
    }
    if(q.tipo==='ficha') return Object.values(q.campos).every((a,i)=>a.toLowerCase().split('|').includes(valor.split('\n')[i]?.trim().toLowerCase()));
    return valor===q.respuesta;
  }
  const mezclar=lista=>{
    const copia=[...lista];
    for(let i=copia.length-1;i>0;i--){
      const j=Math.floor(Math.random()*(i+1));
      [copia[i],copia[j]]=[copia[j],copia[i]];
    }
    return copia;
  };
  function seleccionar(lista,n,historial) {
    const peso=q=>{
      const h=historial[q.id];
      return !h?2:h.pendiente?5+Math.min(5,h.errores):1/(1+h.racha);
    };
    return lista.map(q=>[q,Math.random()**(1/peso(q))]).sort((a,b)=>b[1]-a[1]).slice(0,n).map(x=>x[0]);
  }
  function simulacro(h) {
    const lote=[];
    for(const win of [true,false]){
      const grupo=banco.filter(q=>q.e<=26&&(q.e<=12)===win);
      for(const [tipos,n] of [[['orden'],5],[['lectura'],2],[['linea','elegir'],2],[['archivo','ficha','tabla'],1]]) {
        const opciones=grupo.filter(q=>tipos.includes(q.tipo));
        const cola=seleccionar(opciones,opciones.length,h);
        const distintos=new Set();
        for(let i=0;i<n;i++){
          const q=cola.find(x=>!distintos.has(x.e))||cola[0];
          distintos.add(q.e);
          lote.push(q);
          cola.splice(cola.indexOf(q),1);
        }
      }
    }
    return mezclar(lote);
  }
  function registrar(h,q,ok) {
    const n=h[q.id]??={intentos:0,errores:0,racha:0};
    n.intentos++;
    n.errores+=ok?0:1;
    n.racha=ok?n.racha+1:0;
    n.pendiente=!ok;
  }
  return {temas,banco,corregir,mezclar,seleccionar,simulacro,registrar,canon};
})();
