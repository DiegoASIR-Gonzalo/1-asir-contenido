'use strict';

const redTaller = (() => {
  const interfaz = 'enp0s3';
  const ipFija = '192.168.10.42/24';
  const puerta = '192.168.10.1';
  const dns = '192.168.10.53';
  const perfil = 'Puesto';
  const nombres = { nm: 'NetworkManager', networkd: 'systemd-networkd', interfaces: 'networking' };
  const archivoNM = '/etc/NetworkManager/system-connections/Puesto.nmconnection';
  const archivoDHCP = '/etc/systemd/network/10-dhcp.network';
  const archivoFijo = '/etc/systemd/network/20-fija.network';
  const archivoInterfaces = '/etc/network/interfaces';
  const archivoDNS = '/etc/resolv.conf';
  const directorios = ['/etc', '/etc/systemd', '/etc/systemd/network', '/etc/network', '/etc/NetworkManager', '/etc/NetworkManager/system-connections'];
  const permitirRuta = (ruta) => directorios.some((d) => ruta.startsWith(d + '/')) && !ruta.split('/').includes('..');
  const ipv4 = (valor) => /^(\d{1,3}\.){3}\d{1,3}$/.test(valor) && valor.split('.').every((n) => +n <= 255);
  const conPrefijo = (valor) => {
    const [ip, prefijo, extra] = valor.split('/');
    return ipv4(ip) && extra === undefined && /^\d{1,2}$/.test(prefijo) && +prefijo <= 32;
  };
  const textoNetwork = (manual) => '[Match]\nName=' + interfaz + '\n\n[Network]\n' +
    (manual ? 'Address=' + ipFija + '\nGateway=' + puerta + '\nDNS=' + dns : 'DHCP=ipv4');
  const textoInterfaces = (manual) => 'auto lo\niface lo inet loopback\n\nauto ' + interfaz +
    '\niface ' + interfaz + ' inet ' + (manual
      ? 'static\n    address ' + ipFija + '\n    gateway ' + puerta + '\n    dns-nameservers ' + dns
      : 'dhcp');
  const textoNM = (manual) => '[connection]\nid=Puesto\ntype=ethernet\ninterface-name=' + interfaz + '\n\n[ipv4]\n' +
    (manual ? 'method=manual\naddress1=' + ipFija + ',' + puerta + '\ndns=' + dns + ';' : 'method=auto');

  function ini(texto) {
    const secciones = new Map();
    let bloque;
    for (const linea of texto.split('\n')) {
      const texto = linea.trim();
      const cabecera = texto.match(/^\[([\w-]+)\]$/);
      if (cabecera) {
        bloque = secciones.get(cabecera[1]) ?? new Map();
        secciones.set(cabecera[1], bloque);
      } else {
        const dato = texto.match(/^([\w-]+)\s*=\s*(.*)$/);
        if (dato && bloque) bloque.set(dato[1], dato[2]);
      }
    }
    return secciones;
  }

  function leerInterfaces(texto) {
    const lineas = texto.split('\n').map((l) => l.replace(/#.*$/, '').trim()).filter(Boolean);
    const cabecera = lineas.findIndex((l) => /^iface enp0s3 inet (static|dhcp)$/.test(l));
    if (cabecera < 0) return null;
    const campos = {};
    for (const linea of lineas.slice(cabecera + 1)) {
      if (/^(iface|auto|allow-hotplug|source)\b/.test(linea)) break;
      const [clave, valor] = linea.split(/\s+/);
      campos[clave] = valor;
    }
    let ip = campos.address ?? '';
    if (!ip.includes('/') && ipv4(campos.netmask ?? '')) {
      const bits = campos.netmask.split('.').map((n) => (+n).toString(2).padStart(8, '0')).join('');
      if (/^1*0*$/.test(bits)) ip += '/' + (bits.match(/1/g)?.length ?? 0);
    }
    return { modo: lineas[cabecera].endsWith('dhcp') ? 'auto' : 'manual', ip, gateway: campos.gateway ?? '', dns: campos['dns-nameservers'] ?? '' };
  }

  function guardada(maquina) {
    if (maquina.gestor === 'nm') return { ...maquina.perfil, origen: perfil };
    if (maquina.gestor === 'interfaces') {
      const config = leerInterfaces(maquina.archivos[archivoInterfaces]);
      if (config) {
        config.origen = archivoInterfaces;
        const dnsManual = maquina.archivos[archivoDNS].match(/^nameserver\s+(\S+)/m)?.[1];
        if (config.modo === 'manual') config.dns = dnsManual || config.dns;
        else config.dns = '';
      }
      return config;
    }
    for (const ruta of Object.keys(maquina.archivos).sort()) {
      if (!ruta.endsWith('.network')) continue;
      const bloques = ini(maquina.archivos[ruta]);
      const match = bloques.get('Match')?.get('Name');
      if (match && !match.split(/\s+/).some((patron) => patron === interfaz || patron === '*' || (patron.endsWith('*') && interfaz.startsWith(patron.slice(0, -1))))) continue;
      if (!bloques.has('Match') && !bloques.has('Network')) continue;
      const red = bloques.get('Network');
      return {
        origen: ruta,
        modo: ['yes', 'ipv4'].includes(red?.get('DHCP')) ? 'auto' : red?.has('Address') ? 'manual' : 'sin IP',
        ip: red?.get('Address') ?? '',
        gateway: red?.get('Gateway') ?? '',
        dns: red?.get('DNS') ?? '',
      };
    }
    return null;
  }

  function aplicar(maquina) {
    const config = guardada(maquina);
    const lease = maquina.gestor === 'networkd' ? '192.168.10.86/24' : ipFija;
    maquina.activa = {
      modo: config?.modo ?? 'sin IP', origen: config?.origen ?? '',
      ip: config?.modo === 'auto' ? lease : conPrefijo(config?.ip ?? '') ? config.ip : '',
      gateway: config?.modo === 'auto' ? puerta : ipv4(config?.gateway ?? '') ? config.gateway : '',
      dns: config?.modo === 'auto' && !config?.ignorarDNS ? config?.dns || dns : config?.dns ?? '',
      conservaManual: config?.modo === 'auto' && Boolean(config.ip || config.gateway || config.dns || config.ignorarDNS),
      ipAdicional: config?.modo === 'auto' && conPrefijo(config?.ip ?? '') && config.ip !== lease ? config.ip : '',
    };
    maquina.pruebas = {};
    return maquina.activa;
  }

  function sugerir(caso, anteriores = []) {
    if (anteriores[0]?.toLowerCase() === 'sudo') anteriores = anteriores.slice(1);
    const comando = (anteriores[0] || '').toLowerCase();
    const comunes = ['help', 'ls', 'cat', 'less', 'nano', 'cp', 'mv', 'ip', 'ping', 'dig', 'systemctl'];
    if (!comando) return comunes.concat(caso.gestor === 'nm' ? ['nmcli'] : caso.gestor === 'networkd' ? ['networkctl'] : ['ifup', 'ifdown']);
    if (['ls', 'cat', 'less', 'nano', 'cp', 'mv'].includes(comando)) {
      const dirs = ['/etc', '/etc/systemd', '/etc/systemd/network', '/etc/network'];
      const files = caso.gestor === 'networkd'
        ? [archivoDHCP, archivoFijo, archivoDHCP + '.bak', archivoFijo + '.bak']
        : caso.gestor === 'interfaces' ? [archivoInterfaces, archivoDNS] : [archivoNM];
      return dirs.concat(files);
    }
    if (comando === 'systemctl') return ['is-active', 'status', 'restart', 'reboot'].map((x) => x + ' ' + (caso.gestor === 'nm' ? 'NetworkManager' : caso.gestor === 'networkd' ? 'systemd-networkd' : 'networking'));
    if (comando === 'nmcli') return ['device status', 'connection show', 'connection show Puesto', 'connection modify Puesto', 'connection up Puesto'];
    if (comando === 'networkctl') return ['status enp0s3', 'reload', 'reconfigure enp0s3'];
    if (comando === 'ip') return ['addr', '-br addr', 'route'];
    if (['ping', 'dig', 'nslookup', 'getent'].includes(comando)) return ['taller.test', puerta];
    return [];
  }

  function crear(gestor, inicial) {
    const maquina = {
      gestor, activa: {}, perfil: { modo: 'auto', ip: '', gateway: '', dns: '', ignorarDNS: false },
      archivos: {}, borradores: {}, pruebas: {}, reinicios: 0, eventos: [], ultima: '',
    };
    if (gestor === 'nm') {
      if (inicial === 'manual') Object.assign(maquina.perfil, { modo: 'manual', ip: ipFija, gateway: puerta, dns });
      maquina.archivos[archivoNM] = textoNM(inicial === 'manual');
    } else if (gestor === 'networkd') {
      maquina.archivos[archivoDHCP] = inicial === 'auto' ? textoNetwork(false) : '';
      maquina.archivos[archivoFijo] = inicial === 'manual' ? textoNetwork(true) : '';
    } else {
      maquina.archivos[archivoDNS] = inicial === 'manual' ? 'nameserver ' + dns : '# DNS del aula';
      maquina.archivos[archivoInterfaces] = inicial === 'ajena'
        ? textoInterfaces(true).replace(ipFija, '192.168.8.12/24').replace(puerta, '192.168.8.1')
        : textoInterfaces(inicial === 'manual');
    }
    aplicar(maquina);
    return maquina;
  }

  function conectividad(maquina) {
    const activa = maquina.activa;
    const lan = /^192\.168\.10\.\d+\/24$/.test(activa.ip);
    return { lan, fuera: lan && activa.gateway === puerta, nombres: lan && activa.dns === dns };
  }

  function comprobar(maquina, objetivo, exigirPruebas = true) {
    const a = maquina.activa;
    const r = conectividad(maquina);
    const fallos = [];
    if (a.modo !== objetivo.modo) fallos.push('El método activo en la tarjeta todavía es «' + a.modo + '».');
    if (!a.ip || (objetivo.modo === 'manual' && a.ip !== ipFija)) fallos.push('La IPv4 o el prefijo activos no coinciden con el encargo.');
    if (a.conservaManual) fallos.push('Quedan valores manuales o DNS automático desactivado en la configuración DHCP.');
    if (!r.fuera) fallos.push('Falta una ruta predeterminada que funcione por ' + puerta + '.');
    if (!r.nombres) fallos.push('El DNS activo no resuelve los nombres de este puesto.');
    if (objetivo.reinicio && maquina.reinicios <= (maquina.reinicioInicial ?? 0)) fallos.push('Falta reiniciar la máquina y comprobar lo que quedó guardado.');
    if (exigirPruebas && !['estado', 'ruta', 'nombres'].every((p) => maquina.pruebas[p])) fallos.push('Faltan pruebas desde el último cambio: método activo, ruta o resolución de nombres.');
    return fallos;
  }

  function editarPerfil(maquina, tokens) {
    const claves = { 'ipv4.method': 'modo', 'ipv4.addresses': 'ip', 'ipv4.gateway': 'gateway', 'ipv4.dns': 'dns', 'ipv4.ignore-auto-dns': 'ignorarDNS' };
    if (tokens.length < 2 || tokens.length % 2) return 'Escribe cada propiedad seguida de su valor.';
    const cambios = { ...maquina.perfil };
    while (tokens.length) {
      const clave = claves[tokens.shift()];
      const valor = tokens.shift();
      if (!clave) return 'Propiedad de IPv4 no disponible en este equipo.';
      if (clave === 'modo' && !['manual', 'auto'].includes(valor)) return 'El método IPv4 debe ser manual o auto.';
      if (clave === 'ip' && valor && !conPrefijo(valor)) return 'La dirección necesita un prefijo, por ejemplo /24.';
      if (['gateway', 'dns'].includes(clave) && valor && !ipv4(valor)) return 'Escribe una dirección IPv4 válida.';
      if (clave === 'ignorarDNS' && !['yes', 'no'].includes(valor)) return 'Usa yes o no para ipv4.ignore-auto-dns.';
      cambios[clave] = clave === 'ignorarDNS' ? valor === 'yes' : valor;
    }
    maquina.perfil = cambios;
    return 'Perfil Puesto guardado. La interfaz mantiene sus valores hasta activar el perfil.';
  }

  function orden(maquina, entrada) {
    const texto = entrada.trim().replace(/^sudo\s+/, '');
    const tokens = (texto.match(/"[^"]*"|'[^']*'|\S+/g) ?? []).map((p) => p.replace(/^(["'])(.*)\1$/, '$2'));
    const a = maquina.activa;
    const red = conectividad(maquina);
    const gestor = maquina.gestor;
    if (/^systemctl (?:is-active|status)\b/.test(texto)) {
      const servicio = tokens[2]?.replace(/\.service$/, '');
      return [servicio === nombres[gestor] ? 'active (running)' : 'inactive'];
    }
    if (/^ip (?:-br|-brief) (?:a|addr)\b|^ip (?:a|addr|address)\b/.test(texto)) {
      if (a.ip && (a.modo === 'auto' || gestor === 'interfaces')) maquina.pruebas.estado = true;
      return ['enp0s3   UP   ' + (a.ip || 'sin IPv4') + (a.modo === 'auto' ? ' dynamic' : '') + (a.ipAdicional ? '  ' + a.ipAdicional : '')];
    }
    if (/^ip (?:r|route)(?: show)?$/.test(texto)) {
      maquina.pruebas.ruta = true;
      return [(a.gateway ? 'default via ' + a.gateway + ' dev ' + interfaz + ' proto ' + (a.modo === 'auto' ? 'dhcp' : 'static') + '\n' : '') + (a.ip ? 'dev ' + interfaz + ' scope link src ' + a.ip.split('/')[0] : 'Sin rutas IPv4')];
    }
    if (/^ping\b/.test(texto)) {
      const destino = tokens.at(-1);
      const responde = destino === puerta ? red.lan : ipv4(destino) ? red.fuera : red.nombres && red.fuera;
      return [responde ? 'Respuesta de ' + destino + ' · 0% de pérdida' : 'No se recibió respuesta de ' + destino];
    }
    if (/^(dig|nslookup|getent hosts)\b/.test(texto)) {
      if (!tokens.includes('taller.test')) return ['Este banco de pruebas resuelve taller.test.'];
      maquina.pruebas.nombres = red.nombres;
      return [red.nombres ? 'taller.test.  IN  A  192.168.10.80\nServidor DNS: ' + a.dns : 'El servidor DNS activo no responde a la consulta.'];
    }
    if (/^resolvectl (?:status|dns)\b/.test(texto)) return ['Link 2 (enp0s3)\nDNS Servers: ' + (a.dns || 'ninguno')];
    if (/^journalctl -u (NetworkManager|systemd-networkd|networking)\b/.test(texto))
      return [a.origen ? 'enp0s3: configuration from ' + a.origen + (a.ip ? '\nIPv4 address: ' + a.ip : '\nNo IPv4 address configured') : 'enp0s3: no matching file'];
    if (texto === 'command -v dhclient') return [gestor === 'interfaces' ? '/usr/sbin/dhclient' : ''];
    if (/^ifconfig(?: -a| enp0s3)?$/.test(texto)) return ['enp0s3: flags=4163<UP,BROADCAST,RUNNING,MULTICAST>\n    inet ' + (a.ip || 'sin IPv4')];
    if (/^(cat|less|more)\b/.test(texto)) {
      const ruta = tokens.find((t) => t.startsWith('/'));
      if (!ruta) return ['Indica la ruta del archivo que quieres leer.'];
      if (ruta === archivoDNS) return [a.dns ? 'nameserver ' + a.dns : '# Sin servidor DNS activo'];
      return [maquina.archivos[ruta] ?? 'El archivo no existe.'];
    }
    if (/^ls\b/.test(texto)) {
      const ruta = [...tokens].reverse().find((t) => t.startsWith('/'))?.replace(/\/$/, '') || '/etc';
      if (!directorios.includes(ruta)) return ['No existe ese directorio. Prueba a listar /etc.'];
      if (ruta === '/etc') return ['NetworkManager\nnetwork\nresolv.conf\nsystemd'];
      if (ruta === '/etc/systemd') return ['network'];
      const nombres = Object.keys(maquina.archivos).filter((p) => p.startsWith(ruta + '/') && !p.slice(ruta.length + 1).includes('/'));
      return [nombres.map((p) => p.slice(ruta.length + 1)).sort().join('\n') || '(directorio vacío)'];
    }
    if (/^(nano|edit)\b/.test(texto) && gestor !== 'nm') {
      const ruta = tokens.find((t) => t.startsWith('/'));
      if (!ruta) return ['Indica la ruta del archivo que quieres editar.'];
      if (!permitirRuta(ruta)) return ['Nano solo puede editar archivos de configuración de este equipo de prácticas.'];
      if (!Object.hasOwn(maquina.archivos, ruta)) {
        if (!(gestor === 'networkd' && ruta.startsWith('/etc/systemd/network/') && ruta.endsWith('.network'))) return ['El archivo no existe. Para crear uno nuevo, usa un nombre .network dentro de /etc/systemd/network.'];
        maquina.archivos[ruta] = '';
      }
      return ['GNU nano · ' + ruta, 'editor', ruta];
    }
    if (/^nmcli (?:d|device) (?:s|status)$/.test(texto)) return ['DEVICE   TYPE      STATE       CONNECTION\nenp0s3   ethernet  ' + (gestor === 'nm' ? 'connected   Puesto' : 'unmanaged   --')];
    if (/^networkctl (?:status|list)\b/.test(texto)) {
      if (gestor !== 'networkd') return ['enp0s3: unmanaged'];
      maquina.pruebas.estado = !!a.ip;
      return ['Link: enp0s3\nNetwork File: ' + (a.origen || 'n/a') + '\nAddress: ' + (a.ip || 'sin dirección') + ' (' + a.modo + ')'];
    }
    if (tokens[0] === 'nmcli' && ['c', 'con', 'connection'].includes(tokens[1])) {
      if (gestor !== 'nm') return ['enp0s3 no está gestionada por NetworkManager.'];
      if (tokens[2] === 'show') {
        if (!tokens[3] || tokens[3] === '--active') return ['NAME     DEVICE\nPuesto   enp0s3'];
        if (tokens[3] !== perfil) return ['No existe el perfil ' + tokens[3] + '.'];
        maquina.pruebas.estado = a.modo === maquina.perfil.modo;
        const p = maquina.perfil;
        return ['ipv4.method: ' + p.modo + '\nipv4.addresses: ' + (p.ip || '--') + '\nipv4.gateway: ' + (p.gateway || '--') + '\nipv4.dns: ' + (p.dns || '--') + '\nipv4.ignore-auto-dns: ' + (p.ignorarDNS ? 'yes' : 'no') + '\nIP4.ADDRESS[1]: ' + (a.ip || '--') + '\nMétodo activo: ' + a.modo];
      }
      if (tokens[3] !== perfil) return ['Indica el perfil Puesto.'];
      if (['modify', 'mod'].includes(tokens[2])) return [editarPerfil(maquina, tokens.slice(4))];
      if (tokens[2] === 'up') {
        aplicar(maquina);
        return ['Perfil Puesto activado.'];
      }
    }
    if (/^(cp|mv)\b/.test(texto)) {
      const rutas = tokens.filter((t) => t.startsWith('/'));
      if (rutas.length !== 2 || !rutas.every(permitirRuta)) return ['Indica un archivo de origen y otro de destino dentro de /etc.'];
      const [origen, destino] = rutas;
      if (!Object.hasOwn(maquina.archivos, origen) || !maquina.archivos[origen]) return ['El archivo de origen no existe o está vacío.'];
      if (origen === destino) return ['El origen y el destino son el mismo archivo.'];
      if (tokens[0] === 'mv' && Object.hasOwn(maquina.archivos, destino)) return ['El destino ya existe. Elige otro nombre o haz una copia con cp.'];
      maquina.archivos[destino] = maquina.archivos[origen];
      if (texto.startsWith('mv ')) delete maquina.archivos[origen];
      return [texto.startsWith('cp ') ? 'Copia guardada. El original se conserva.' : 'Archivo movido. La interfaz mantiene la configuración activa hasta recargar.'];
    }
    if ((gestor === 'networkd' && /^(networkctl reload|systemctl restart systemd-networkd)$/.test(texto)) ||
        (gestor === 'interfaces' && /^(systemctl restart networking|\/etc\/init\.d\/networking restart|ifdown enp0s3\s*&&\s*(sudo )?ifup enp0s3|ifup enp0s3)$/.test(texto))) {
      aplicar(maquina);
      return ['Configuración aplicada · ' + (maquina.activa.origen || 'sin archivo que coincida')];
    }
    if (gestor === 'networkd' && /^networkctl reconfigure enp0s3$/.test(texto)) return ['Interfaz reconfigurada con el archivo cargado. Si lo has editado, recarga primero.'];
    if (/^(reboot|systemctl reboot)$/.test(texto)) {
      aplicar(maquina);
      maquina.reinicios++;
      return ['Debian ha arrancado · ' + (maquina.activa.ip || 'sin IPv4') + ' · ' + (maquina.activa.origen || 'sin configuración'), 'reinicio'];
    }
    if (texto === 'help') return ['Comandos de consulta: ls, cat, less, ip, nmcli, networkctl, systemctl, ip route, ping, dig.\nArchivos: nano /ruta/al/archivo, cp origen destino, mv origen destino.\nPrueba ls /etc para empezar.'];
    return ['Orden fuera de esta terminal de prácticas. Revisa la sintaxis.', 'error'];
  }

  return { interfaz, ipFija, puerta, dns, nombres, crear, orden, sugerir, comprobar, aplicable: conectividad,
    textoNetwork, textoInterfaces,
    rutas: { archivoDHCP, archivoFijo, archivoInterfaces, archivoDNS } };
})();
