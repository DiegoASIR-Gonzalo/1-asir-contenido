'use strict';

// Solo hay estado local. Ninguna orden se envía al sistema ni a Internet.
const laboratorioExamen = (() => {
  const equipos={win:'Windows 11',nm:'Debian · NetworkManager',networkd:'Debian · networkd',interfaces:'Debian · ifupdown'};
  const puerta='192.168.10.1', dns='192.168.10.53', fija='192.168.10.42';
  const traza=['IP 192.168.10.42.50120 > 192.168.10.53.53: 730+ A? taller.test.',
    'IP 192.168.10.53.53 > 192.168.10.42.50120: 730 1/0/0 A 192.168.10.80',
    'IP 192.168.10.42.51224 > 192.168.10.80.443: Flags [S]',
    'IP 192.168.10.80.443 > 192.168.10.42.51224: Flags [S.]'];
  function crear(id) {
    const m=id==='win'?{gestor:id,activa:{modo:'auto',ip:fija+'/24',gateway:puerta,dns},vence:14,arp:[]}:redTaller.crear(id,'auto');
    return {...m,log:[],hist:[],paquetes:[],ipv6:'2001:db8:10::42/64'};
  }
  function estado(m) {
    const red=redTaller.aplicable(m);
    return {...red,nombres:red.publico};
  }
  function consulta(m,s) {
    const red=estado(m);
    const servidor=s.match(/@([\d.]+)/)?.[1]||red.servidor;
    if (!(servidor===dns?red.lan:servidor==='1.1.1.1'&&red.fuera)) return ';; communications error: timed out. No se pudo consultar el DNS.';
    const inversa=s.match(/ -x (\S+)/)?.[1];
    if(inversa&&!ipv4(inversa)) return 'Dirección IPv4 no válida para la consulta inversa.';
    const tipo=inversa?'PTR':(s.match(/(?:-type=|-q=|-querytype=| )(aaaa|a|mx|ns|cname|ptr)\b/i)?.[1]||'A').toUpperCase();
    const host=inversa?inversa.split('.').reverse().join('.')+'.in-addr.arpa':
      s.match(/(?:[\w-]+\.)+[a-z]{2,}\b/i)?.[0]?.toLowerCase();
    if(!host)return 'Indica el nombre que quieres consultar.';
    const local=host.endsWith('.test');
    const ptr={'1.1.1.1':'one.one.one.one.', '192.168.10.80':'taller.test.', '192.0.2.80':'example.com.'};
    const existe=inversa?Boolean(ptr[inversa]&&(!inversa.startsWith('192.168.')||servidor===dns)):
      host==='example.com'||(['www.taller.test','taller.test'].includes(host)&&servidor===dns);
    const valor={A:local?'192.168.10.80':'192.0.2.80',AAAA:'2001:db8:10::80',NS:local?'ns.taller.test.':'a.iana-servers.net.',MX:local?'10 mail.taller.test.':'0 .',CNAME:host==='www.taller.test'?'taller.test.':'',PTR:ptr[inversa]}[tipo];
    if(s.startsWith('dig')) {
      if(s.includes('+short')) return existe?valor:'';
      return ';; status: '+(existe?'NOERROR':'NXDOMAIN')+'\n;; ANSWER SECTION:\n'+(existe&&valor?host+'.  300  IN  '+tipo+'  '+valor:'(sin registros)')+'\n;; Query time: 4 msec\n;; SERVER: '+servidor+'#53';
    }
    return 'Servidor: '+servidor+'\n'+(existe?'Nombre: '+host+'\n'+tipo+'   '+(valor||'Sin registros de ese tipo'):'NXDOMAIN');
  }
  const ipv4=s=>/^(?:\d{1,3}\.){3}\d{1,3}$/.test(s)&&s.split('.').every(octeto=>Number(octeto)<=255);
  function windows(m,s) {
    const a=m.activa,red=estado(m),ip=a.ip.split('/')[0]||'--',gw=a.gateway||'--',d=a.dns||'--';
    const arp='192.168.10.1     02-44-11-55-00-01   dinámica\n'+m.arp.map(v=>v+'    02-44-11-55-00-'+v.split('.').pop().padStart(2,'0')+'   dinámica').join('\n');
    if (/^ipconfig \/(release|renew)$/.test(s)){
      if(a.modo!=='auto') return 'La interfaz está en modo manual. No hay concesión DHCP.';
      const liberar=s.endsWith('release');
      Object.assign(a,{ip:liberar?'':fija+'/24',gateway:liberar?'':puerta,dns:a.dnsManual||(liberar?'':dns)});
      if(!liberar) m.vence=(m.vence+2)%24;
      m.arp=[];
      return liberar?'Concesión liberada.':'Concesión renovada. IPv4 '+fija;
    }
    if(['ipconfig','ipconfig /all','get-netipconfiguration','get-netipconfiguration -all','gip'].includes(s)){
      const all=s.endsWith('all');
      return 'Ethernet · Intel I219-V\nIPv4    '+ip+'    Máscara    '+(a.ip.endsWith('/24')?'255.255.255.0':a.ip.split('/')[1]||'--')+'\nIPv6    '+m.ipv6+'\nPuerta  '+gw+
        (s!=='ipconfig'?'\nDNS     '+d:'')+(s==='ipconfig /all'?'\nMAC     08-00-27-4A-91-2C\nDHCP    '+(a.modo==='auto'?'Sí    Servidor '+puerta+(a.ip?'\nCaducidad   '+m.vence+':00':'    Sin concesión'):'No'):'')+(all?'\n\nvEthernet · Hyper-V Virtual Ethernet Adapter\nIPv4    172.22.0.1/16':'');
    }
    if(s==='get-netipaddress') return 'Alias       IPAddress          PrefixLength  PrefixOrigin\nEthernet    '+ip+'    '+(a.ip.split('/')[1]||'--')+'  '+(a.modo==='auto'?'Dhcp':'Manual')+'\nEthernet    '+m.ipv6+'\nvEthernet   172.22.0.1         16    Manual';
    if(s==='get-dnsclientserveraddress') return 'Ethernet  IPv4   {'+d+'}\nvEthernet IPv4   {}';
    if(s==='arp -a'||/^get-netneighbor( -addressfamily ipv[46])?$/.test(s)) return (s.endsWith('ipv6')?'':(red.lan?arp:'Sin vecinos IPv4'))+(s.startsWith('get-')&&!s.endsWith('ipv4')?'\nfe80::1     02-44-11-55-00-01  Reachable':'');
    if(/^(route print( -[46])?|get-netroute( -addressfamily ipv[46])?)$/.test(s)) return (s.endsWith('6')?'':'IPv4 · destino     máscara         puerta        métrica\n'+(a.gateway?'0.0.0.0           0.0.0.0         '+gw+'   25\n':'')+(red.lan?'192.168.10.0      255.255.255.0   En vínculo     5\n':''))+(s.endsWith('4')?'':'IPv6    ::/0    fe80::1    30');
    if(/^netstat -a[b]?no$/.test(s)) {
      const b=s.includes('b');
      return 'TCP  0.0.0.0:443      0.0.0.0:0      LISTENING    4216'+(b?'\n [aula.exe]':'')+(red.fuera?'\nTCP  '+ip+':50432  192.0.2.80:443  ESTABLISHED  3112'+(b?'\n [navegador.exe]':''):'');
    }
    if(/^(get-process|gps|ps) -id \d+$/.test(s)) return ({4216:'4216   aula',3112:'3112   navegador'})[s.split(' ').pop()]||'No hay un proceso con ese PID.';
    if(/^(curl(\.exe)?|irm|invoke-restmethod) https:\/\/api.ipify.org$/.test(s)) return red.fuera&&red.nombres?'203.0.113.17  (IP simulada)':'No se pudo consultar el servicio.';
    if (s.startsWith('ping ') && !/^ping [\w.-]+(?: -n \d+)?$/.test(s))
      return 'Uso: ping [-n cantidad] destino';
    const h=s.split(' ').find(v=>v==='localhost'||/^[\w.-]+\.[\w.-]+$/.test(v));
    if(h&&/^(ping|tracert|test-netconnection) /.test(s)){
      const destino=h==='localhost'?'127.0.0.1':h==='example.com'?'192.0.2.80':h==='taller.test'?'192.168.10.80':h;
      if(!ipv4(destino)||h==='example.com'&&!red.nombres||h==='taller.test'&&red.servidor!==dns) return 'No se pudo encontrar el host '+h+'.';
      const local=destino.startsWith('192.168.10.')||destino==='127.0.0.1';
      const ok=destino==='127.0.0.1'||(local?red.lan:red.fuera);
      if(ok&&local&&destino!=='127.0.0.1'&&destino!==ip&&destino!==puerta&&!m.arp.includes(destino)) m.arp.push(destino);
      if(s.startsWith('tracert')) return ok?' 1   1 ms  1 ms  1 ms  '+(local?destino:gw)+(local?'':'\n 2   *     *     *\n 3  14 ms 13 ms 14 ms  '+destino):'Destino inaccesible.';
      if(s.startsWith('test-netconnection')) return 'RemoteAddress: '+destino+'\n'+(s.includes('-port ')?'TcpTestSucceeded: '+(ok&&/ -port (443|80)\b/.test(s)?'True':'False'):'PingSucceeded: '+ok);
      const n=Number(s.match(/-n (\d+)/)?.[1]||4);
      if(n<1||n>100) return 'Usa de 1 a 100 paquetes en este simulador.';
      return ((ok?'Respuesta desde '+destino+': bytes=32 tiempo='+(local?'1ms TTL=64':'14ms TTL=54'):'Tiempo de espera agotado.')+'\n').repeat(n)+'Enviados = '+n+', recibidos = '+(ok?n:0)+', perdidos = '+(ok?0:n)+' ('+(ok?0:100)+'% perdidos)';
    }
    return 'Orden fuera de esta simulación. Escribe help para ver ejemplos.';
  }
  function orden(m,entrada) {
    const win=m.gestor==='win',v=entrada.trim().replace(/\s+/g,' ');
    const s=win?temario.canon(v,true):v.replace(/^sudo /,'');
    if(s==='help') return [win?'ipconfig /all · ipconfig /release · ipconfig /renew · arp -a · ping · tracert · netstat -abno · route print · nslookup · Get-NetIPConfiguration · Get-NetIPAddress · Get-DnsClientServerAddress · Get-NetNeighbor · Get-NetRoute · Get-Process -Id · Resolve-DnsName · Test-NetConnection · curl.exe https://api.ipify.org':
      'ip · ifconfig · nmcli · networkctl · systemctl · journalctl · resolvectl · sudo nano · cp · mv · ls · cat · ping · curl -I https://example.com · dig · ss · netstat · command -v dhclient · sudo dhclient · man · apt · tcpdump -nn -r aula.pcap\nPerfil Puesto · enp0s3 · router 192.168.10.1 · DNS 192.168.10.53 · taller.test'];
    if(!win&&s==='command -v dig')return [m.faltaDig?'':'/usr/bin/dig'];
    if(!win&&s==='dig -h')return ['dig [@servidor] nombre [tipo] [+short] · dig -x dirección\n-t tipo · +noall +answer solo respuestas · +tcp fuerza TCP · +stats estadísticas'];
    if(!win&&s==='ifconfig -s')return ['Iface   MTU    RX-OK RX-ERR RX-DRP TX-OK TX-ERR TX-DRP\nenp0s3  1500   230     0      0     207     0      0\nlo     65536    14     0      0      14     0      0'];
    if(!win&&s.startsWith('dig ')&&m.faltaDig)return ['bash: dig: orden no encontrada'];
    if(/^(dig|nslookup|resolve-dnsname) /.test(s)&&(!win||!s.startsWith('dig'))) return [consulta(m,s)];
    if(win) return [windows(m,s)];
    const a=m.activa;
    if(/^apt(-get)? (install |update)/.test(s)){
      if(!v.startsWith('sudo ')) return ['Permiso denegado.'];
      if(!estado(m).fuera||!estado(m).nombres) return ['No se ha podido contactar con el repositorio.'];
      if(s.endsWith('update')) return ['Leyendo lista de paquetes… Hecho.'];
      const paquete=s.split(' ').pop();
      if(!['net-tools','dnsutils','isc-dhcp-client','tcpdump'].includes(paquete)) return ['Paquete no disponible en esta VM.'];
      if(paquete==='dnsutils')m.faltaDig=false;
      if(!m.paquetes.includes(paquete)) m.paquetes.push(paquete);
      return ['Paquete disponible en la VM: '+paquete];
    }
    if(s==='command -v dhclient'&&m.paquetes.includes('isc-dhcp-client')) return ['/usr/sbin/dhclient'];
    if(s==='man ifconfig'||s==='ifconfig --help') return ['ifconfig [-a] [-s] [-v] [interfaz]\n-a incluye inactivas · -s resumen · -v detalles\nup/down estado · mtu tamaño · netmask máscara · broadcast difusión · hw dirección física · promisc modo promiscuo · multicast multidifusión.\nConsulta ip para políticas de rutas y configuraciones modernas.'];
    if(s==='man dhclient') return ['dhclient [-v] [-1] [-r] [interfaz]\n-v detalla los mensajes, -1 intenta obtener una concesión una vez, -r la libera. Sin -r solicita y renueva automáticamente.'];
    if(/^ip (-s )?(link|l)( show)?$/.test(s)) return ['1: lo: <LOOPBACK,UP> mtu 65536\n2: enp0s3: <UP,LOWER_UP> link/ether 08:00:27:4a:91:2c'+(s.includes('-s')?'\nRX bytes  packets  errors  dropped\n   18300  230      0       0\nTX 15400  207      0       0':'')];
    if(/^ip -6 (a|addr|address)\b/.test(s)){
      const dev=s.split(' ').filter(x=>!['show','dev'].includes(x))[3];
      if(dev==='lo') return ['1: lo\n    inet6 ::1/128 scope host'];
      if(dev&&dev!=='enp0s3') return ['Device "'+dev+'" does not exist.'];
    }
    if(/^ip -6 (a|addr|address)\b/.test(s)) return ['2: enp0s3\n    inet6 '+m.ipv6+' scope global\n    inet6 fe80::42/64 scope link'];
    if(/^ip -6 route/.test(s)) return ['default via fe80::1 dev enp0s3'];
    if(/^curl (-I|--head) https:\/\/example.com\/?$/.test(s)) return [!estado(m).nombres?'Could not resolve host':estado(m).fuera?'HTTP/2 200 OK\ncontent-type: text/html':'Network unreachable'];
    if(/^tcpdump /.test(s)) {
      if(s.includes('-r aula.pcap')) return [traza.join('\n')];
      if(!v.startsWith('sudo ')) return ['Necesitas permisos para la captura simulada.'];
      if(!s.includes('-i enp0s3')||!s.includes('port 53')) return ['En este laboratorio usa enp0s3 y el filtro port 53.'];
      return [traza.slice(0,Number(s.match(/-c (\d+)/)?.[1]||2)).slice(0,2).join('\n')];
    }
    if(/^(ss|netstat) (-[ltuanp]+ ?)+$/.test(s)){
      const f=s.slice(s.indexOf(' ')),proc=f.includes('p'),classic=s.startsWith('netstat');
      const salida=[];
      if(!f.includes('t')||f.includes('u')) salida.push('udp  '+(classic?'      ':'UNCONN')+'  0.0.0.0:5353    0.0.0.0:*'+(proc?'    220/avahi-daemon':''));
      if(!f.includes('u')||f.includes('t')){
        salida.push('tcp  LISTEN  127.0.0.1:8080  0.0.0.0:*'+(proc?'    9012/aula':''));
        if(!f.includes('l')&&estado(m).fuera) salida.push('tcp  ESTAB   '+a.ip.split('/')[0]+':50432  192.0.2.80:443'+(proc?'    3112/navegador':''));
      }
      return [salida.join('\n')];
    }
    if(s==='networkctl') return redTaller.orden(m,'networkctl list');
    if(s==='nmcli device') return redTaller.orden(m,'nmcli device status');
    return redTaller.orden(m,v);
  }
  return {crear,orden,equipos,estado,traza};
})();
