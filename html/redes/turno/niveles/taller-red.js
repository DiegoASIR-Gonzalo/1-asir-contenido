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
  const dirsBase = ['/', '/bin', '/dev', '/etc', '/etc/systemd', '/etc/systemd/network', '/etc/network', '/etc/NetworkManager', '/etc/NetworkManager/system-connections', '/home', '/home/user', '/tmp', '/usr', '/var', '/var/log'];
  const resolverRuta = (cwd, ruta = '.') => {
    ruta = ruta.replace(/^~/, '/home/user');
    const partes = (ruta.startsWith('/') ? ruta : cwd + '/' + ruta).split('/');
    const normal = [];
    for (const p of partes) if (p && p !== '.') p === '..' ? normal.pop() : normal.push(p);
    return '/' + normal.join('/');
  };
  const hijos = (maquina, ruta) => {
    const set = new Set();
    for (const p of [...(maquina.directorios || dirsBase), ...Object.keys(maquina.archivos)]) {
      if (!p.startsWith(ruta === '/' ? '/' : ruta + '/')) continue;
      const hijo = p.slice(ruta === '/' ? 1 : ruta.length + 1).split('/')[0];
      if (hijo) set.add(hijo);
    }
    return [...set].sort((a, b) => a.localeCompare(b));
  };
  const completarRuta = (maquina, cwd, prefijo, soloDirectorios = false) => {
    const barra = prefijo.lastIndexOf('/');
    const rutaEscrita = barra >= 0 ? prefijo.slice(0, barra + 1) : '';
    const nombrePrefijo = barra >= 0 ? prefijo.slice(barra + 1) : prefijo;
    const directorio = resolverRuta(cwd, rutaEscrita || '.');
    const nombres = hijos(maquina, directorio);
    if (nombrePrefijo.startsWith('.')) nombres.unshift('.', '..');
    return [...new Set(nombres)]
      .filter((nombre) => nombre.startsWith(nombrePrefijo))
      .map((nombre) => {
        const ruta = resolverRuta(directorio, nombre);
        const esDir = nombre === '.' || nombre === '..' || (maquina.directorios || dirsBase).includes(ruta) ||
          Object.keys(maquina.archivos).some((p) => p.startsWith(ruta + '/'));
        return { nombre, esDir };
      })
      .filter((entrada) => !soloDirectorios || entrada.esDir)
      .map(({ nombre, esDir }) => rutaEscrita + nombre + (esDir ? '/' : ''));
  };
  const colorLS = (nombre, esDir) => esDir ? '\x1b[1;34m' + nombre + '/\x1b[0m' : nombre;

  function shell(maquina, entrada) {
    const superusuario = /^\s*sudo\s+/.test(entrada);
    const texto = entrada.trim().replace(/^sudo\s+/, '');
    const tokens = (texto.match(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\S+/g) ?? []).map((p) => p.replace(/^("|')(.*)\1$/, '$2'));
    const comando = tokens[0];
    const exigirRoot = (ruta) => ruta.startsWith('/etc/') && !superusuario;
    const estado = (salida, accion, ruta) => [salida, accion, ruta];
    if (comando === 'pwd') return [maquina.cwd || '/home/user'];
    if (comando === 'cd') {
      if (tokens[1] === '-') {
        [maquina.cwd, maquina.anterior] = [maquina.anterior || '/home/user', maquina.cwd || '/home/user'];
        return [maquina.cwd];
      }
      const destino = resolverRuta(maquina.cwd || '/home/user', tokens[1] || '/home/user');
      const dirs = maquina.directorios || dirsBase;
      if (!dirs.includes(destino) && !Object.keys(maquina.archivos).some((p) => p.startsWith(destino + '/'))) return ['bash: cd: ' + (tokens[1] || '~') + ': No existe el directorio'];
      maquina.directorios = dirs;
      maquina.anterior = maquina.cwd || '/home/user';
      maquina.cwd = destino;
      return [''];
    }
    if (comando === 'ls') {
      if (tokens.includes('-l') && tokens.some(t=>t.replace(/\/$/,'')==='/etc/systemd/network')) {
        const d='/etc/systemd/network';
        return [hijos(maquina,d).map(n=>'-rw-r--r-- 1 root root '+(maquina.archivos[d+'/'+n]?.length||0)+'  '+n).join('\n')||'total 0'];
      }
      const args = tokens.slice(1).filter((t) => !t.startsWith('-'));
      const rutas = args.length ? args.map((r) => resolverRuta(maquina.cwd || '/home/user', r)) : [maquina.cwd || '/home/user'];
      return [rutas.map((ruta) => {
        const entries = hijos(maquina, ruta);
        return entries.map((nombre) => colorLS(nombre, (maquina.directorios || dirsBase).includes(resolverRuta(ruta, nombre)) || Object.keys(maquina.archivos).some((p) => p.startsWith(resolverRuta(ruta, nombre) + '/')))).join('  ') || '(vacío)';
      }).join('\n')];
    }
    if (['cat', 'less', 'more', 'head', 'tail'].includes(comando)) {
      const rutas = tokens.slice(1).filter((t) => !t.startsWith('-')).map((r) => resolverRuta(maquina.cwd || '/home/user', r));
      if (!rutas.length) return ['' + comando + ': falta indicar un archivo'];
      return [rutas.map((ruta) => {
        if (ruta === archivoDNS && maquina.gestor !== 'interfaces') return maquina.activa.dns ? 'nameserver ' + maquina.activa.dns : '# Sin servidor DNS activo';
        const contenido = maquina.archivos[ruta];
        if (contenido === undefined) return 'cat: ' + ruta + ': No existe el archivo';
        if (comando === 'head') return contenido.split('\n').slice(0, 10).join('\n');
        if (comando === 'tail') return contenido.split('\n').slice(-10).join('\n');
        return contenido;
      }).join('\n')];
    }
    if (comando === 'mkdir') {
      const recursivo = tokens.includes('-p');
      const ruta = resolverRuta(maquina.cwd || '/home/user', tokens.filter((t) => !t.startsWith('-')).at(-1) || '.');
      if (exigirRoot(ruta)) return ['mkdir: no se pudo crear el directorio: Permiso denegado (prueba con sudo)'];
      if (!recursivo && !(maquina.directorios || dirsBase).includes(resolverRuta(ruta, '..'))) return ['mkdir: el directorio padre no existe'];
      const dirs = [...(maquina.directorios || dirsBase)];
      if (recursivo) {
        const partes = ruta.split('/').filter(Boolean);
        let actual = '';
        for (const parte of partes) { actual += '/' + parte; dirs.push(actual); }
      } else dirs.push(ruta);
      maquina.directorios = [...new Set(dirs)];
      return [''];
    }
    if (['touch', 'nano', 'edit'].includes(comando)) {
      const ruta = resolverRuta(maquina.cwd || '/home/user', tokens.filter((t) => !t.startsWith('-'))[1] || '');
      if (!ruta || ruta === '/') return [comando + ': falta indicar un archivo'];
      if (exigirRoot(ruta)) return [comando + ': ' + ruta + ': Permiso denegado (prueba con sudo)'];
      const padre = resolverRuta(ruta, '..');
      if (!(maquina.directorios || dirsBase).includes(padre)) return [comando + ': ' + ruta + ': No existe el directorio'];
      if (comando === 'touch') { maquina.archivos[ruta] ??= ''; return ['']; }
      maquina.archivos[ruta] ??= '';
      return estado('GNU nano · ' + ruta, 'editor', ruta);
    }
    if (['cp', 'mv'].includes(comando)) {
      const args = tokens.slice(1).filter((t) => !t.startsWith('-'));
      if (args.length < 2) return [comando + ': falta el destino'];
      const origen = resolverRuta(maquina.cwd || '/home/user', args.at(-2));
      let destino = resolverRuta(maquina.cwd || '/home/user', args.at(-1));
      if (exigirRoot(destino)) return [comando + ': ' + destino + ': Permiso denegado (prueba con sudo)'];
      if (maquina.directorios?.includes(destino)) destino = resolverRuta(destino, origen.split('/').at(-1));
      const contenido = maquina.archivos[origen];
      if (contenido === undefined) return [comando + ': no se puede efectuar stat sobre ' + origen + ': No existe el archivo'];
      if (comando === 'mv' && maquina.archivos[destino] !== undefined) return ['mv: no se puede sobrescribir ' + destino + ' sin confirmación'];
      maquina.archivos[destino] = contenido;
      if (comando === 'mv') delete maquina.archivos[origen];
      return [comando === 'cp' ? '' : ''];
    }
    if (comando === 'rm') {
      const recursivo = tokens.some((t) => /^-(?:r|R|rf|fr)$/.test(t));
      const forzar = tokens.some((t) => t.includes('f'));
      const rutas = tokens.slice(1).filter((t) => !t.startsWith('-')).map((r) => resolverRuta(maquina.cwd || '/home/user', r));
      if (!rutas.length) return ['rm: falta indicar un archivo'];
      for (const ruta of rutas) {
        if (ruta === '/' || ruta === '/etc') return ['rm: operación rechazada sobre un directorio protegido'];
        if (exigirRoot(ruta)) return ['rm: no se puede borrar ' + ruta + ': Permiso denegado (prueba con sudo)'];
        if (maquina.archivos[ruta] !== undefined) { delete maquina.archivos[ruta]; continue; }
        if (recursivo) {
          const hijosRuta = Object.keys(maquina.archivos).filter((p) => p.startsWith(ruta + '/'));
          hijosRuta.forEach((p) => delete maquina.archivos[p]);
          maquina.directorios = (maquina.directorios || dirsBase).filter((d) => d !== ruta && !d.startsWith(ruta + '/'));
          if (!hijosRuta.length && !maquina.directorios.includes(ruta) && !forzar) return ['rm: no se puede borrar ' + ruta + ': No existe'];
          continue;
        }
        if (!forzar) return ['rm: no se puede borrar ' + ruta + ': No existe'];
      }
      return [''];
    }
    if (comando === 'clear') return ['\x1b[2J\x1b[H'];
    return null;
  }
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

  function leerPerfilNM(maquina) {
    const ipv4 = ini(maquina.archivos[archivoNM] ?? '').get('ipv4');
    if (!ipv4) return { ...maquina.perfil, origen: perfil };
    const [ip = '', gateway = ''] = (ipv4.get('address1') ?? '').split(',');
    return {
      modo: ipv4.get('method') === 'manual' ? 'manual' : 'auto', ip, gateway,
      dns: (ipv4.get('dns') ?? '').split(';').filter(Boolean).join(' '),
      ignorarDNS: ipv4.get('ignore-auto-dns') === 'yes', origen: perfil,
    };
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
    if (maquina.gestor === 'nm') return leerPerfilNM(maquina);
    if (maquina.gestor === 'interfaces') {
      const config = leerInterfaces(maquina.archivos[archivoInterfaces] ?? '');
      if (config) {
        config.origen = archivoInterfaces;
        const dnsManual = (maquina.archivos[archivoDNS] ?? '').match(/^nameserver\s+(\S+)/m)?.[1];
        if (config.modo === 'manual') config.dns = dnsManual || config.dns;
        else config.dns = '';
      }
      return config;
    }
    for (const ruta of Object.keys(maquina.archivos).sort()) {
      if (!/^\/etc\/systemd\/network\/[^/]+\.network$/.test(ruta)) continue;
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

  function aplicar(maquina, config = guardada(maquina)) {
    if (maquina.gestor === 'networkd') maquina.cargada = config;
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

  function reiniciar(maquina) {
    aplicar(maquina);
    maquina.reinicios++;
    const a = maquina.activa;
    const salud = conectividad(maquina);
    if (!a.ip) {
      const fallo = maquina.gestor === 'networkd'
        ? 'systemd-networkd[1]: enp0s3: No valid address configuration found.'
        : maquina.gestor === 'interfaces'
          ? 'ifup: failed to bring up enp0s3: invalid or missing iface configuration.'
          : 'NetworkManager[1]: activation of connection “Puesto” failed: no valid IPv4 configuration.';
      maquina.arranqueRed = 'FAILED';
      return ['Debian GNU/Linux 13\n' + fallo + '\nnetwork-online.target: dependency failed · sin IPv4', 'reinicio'];
    }
    const avisos = [];
    if (!salud.fuera) avisos.push('WARNING: no hay ruta predeterminada funcional.');
    if (!salud.nombres) avisos.push('WARNING: no hay un DNS funcional para taller.test.');
    maquina.arranqueRed = avisos.length ? 'DEGRADED' : 'OK';
    return ['Debian GNU/Linux 13\n' + a.origen + ': configuración aplicada · ' + a.ip +
      (avisos.length ? '\n' + avisos.join('\n') : '\nnetwork-online.target: reached'), 'reinicio'];
  }

  function sugerir(caso, anteriores = [], contexto = {}) {
    if (anteriores[0]?.toLowerCase() === 'sudo') anteriores = anteriores.slice(1);
    const comando = (anteriores[0] || '').toLowerCase();
    const argumentos = anteriores.slice(1).filter((arg) => !arg.startsWith('-'));
    const maquina = contexto.estado;
    const prefijo = contexto.prefijo || '';
    const cwd = maquina?.cwd || '/home/user';
    const rutas = maquina && (
      comando === 'cd' && argumentos.length === 0 ||
      comando === 'ls' ||
      ['cat', 'less', 'more', 'head', 'tail', 'nano', 'touch', 'mkdir', 'rm'].includes(comando) ||
      ['cp', 'mv'].includes(comando) && argumentos.length < 2
    );
    if (rutas) return completarRuta(maquina, cwd, prefijo, comando === 'cd' || comando === 'mkdir');
    const comunes = ['help', 'pwd', 'cd', 'ls', 'cat', 'less', 'head', 'tail', 'nano', 'touch', 'mkdir', 'cp', 'mv', 'rm', 'ip', 'ping', 'dig', 'systemctl'];
    if (!comando) return comunes.concat(caso.gestor === 'nm' ? ['nmcli'] : caso.gestor === 'networkd' ? ['networkctl'] : ['ifup', 'ifdown']);
    if (['ls', 'cd'].includes(comando)) return dirsBase;
    if (['cat', 'less', 'head', 'tail', 'nano', 'touch', 'cp', 'mv', 'rm'].includes(comando)) {
      const dirs = ['/etc', '/etc/systemd', '/etc/systemd/network', '/etc/network'];
      const files = caso.gestor === 'networkd'
        ? [archivoDHCP, archivoFijo, archivoDHCP + '.bak', archivoFijo + '.bak']
        : caso.gestor === 'interfaces' ? [archivoInterfaces, archivoDNS] : [archivoNM];
      return dirs.concat(files);
    }
    if (comando === 'systemctl') return ['is-active', 'status', 'restart', 'reboot'].map((x) => x + ' ' + (caso.gestor === 'nm' ? 'NetworkManager' : caso.gestor === 'networkd' ? 'systemd-networkd' : 'networking'));
    if (comando === 'nmcli') return ['general status', 'device status', 'device show', 'device show enp0s3', 'connection show', 'connection show Puesto', 'connection modify Puesto', 'connection up Puesto'];
    if (comando === 'networkctl') return ['list', 'status', 'status enp0s3', 'reload', 'reconfigure enp0s3'];
    if (comando === 'ip') return ['addr', '-br addr', 'route'];
    if (['ping', 'dig', 'nslookup', 'getent'].includes(comando)) return ['taller.test', puerta];
    return [];
  }

  function crear(gestor, inicial) {
    const maquina = {
      gestor, activa: {}, cwd: '/home/user', directorios: [...dirsBase], perfil: { modo: 'auto', ip: '', gateway: '', dns: '', ignorarDNS: false },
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

  function prompt(maquina, base) {
    const cwd = maquina.cwd || '/home/user';
    const visible = cwd === '/home/user' ? '~' : cwd;
    return base.replace(/~\$\s*$/, visible + '$ ');
  }

  function conectividad(maquina) {
    const activa = maquina.activa;
    const lan = /^192\.168\.10\.\d+\/24$/.test(activa.ip);
    const fuera = lan && activa.gateway === puerta;
    const servidor = (activa.dns || '').split(/[, ]+/).find(s => lan && s === dns || fuera && s === '1.1.1.1');
    // Solo el DNS del aula conoce la zona privada .test.
    return { lan, fuera, servidor, nombres: servidor === dns, publico: Boolean(servidor) };
  }

  function comprobar(maquina, objetivo, exigirPruebas = true) {
    const a = maquina.activa;
    const r = conectividad(maquina);
    const fallos = [];
    if (a.modo !== objetivo.modo) fallos.push('El método activo en la tarjeta todavía es «' + a.modo + '».');
    if (!a.ip || (objetivo.modo === 'manual' && a.ip !== ipFija)) fallos.push('Comprueba que enp0s3 tiene una IPv4. Si es fija, revisa también el prefijo de la ficha.');
    if (a.conservaManual) fallos.push('Borra los valores manuales de IP, puerta de enlace y DNS. Activa el DNS automático.');
    if (!r.fuera) fallos.push('Falta una ruta predeterminada que funcione por ' + puerta + '.');
    if (!r.nombres) fallos.push('El DNS del equipo no encuentra taller.test. Revisa qué servidor DNS está usando.');
    if (objetivo.reinicio && maquina.reinicios <= (maquina.reinicioInicial ?? 0)) fallos.push('Falta reiniciar la máquina y comprobar lo que quedó guardado.');
    if (exigirPruebas && !['estado', 'ruta', 'nombres'].every((p) => maquina.pruebas[p])) fallos.push('Tras el último cambio, comprueba el método activo, la ruta con ip route y el DNS con dig taller.test.');
    return fallos;
  }

  function editarPerfil(maquina, tokens) {
    const claves = { 'ipv4.method': 'modo', 'ipv4.addresses': 'ip', 'ipv4.gateway': 'gateway', 'ipv4.dns': 'dns', 'ipv4.ignore-auto-dns': 'ignorarDNS' };
    if (tokens.length < 2 || tokens.length % 2) return 'Escribe cada propiedad seguida de su valor.';
    const cambios = leerPerfilNM(maquina);
    while (tokens.length) {
      const clave = claves[tokens.shift()];
      const valor = tokens.shift();
      if (!clave) return 'Propiedad de IPv4 no disponible en este equipo.';
      if (clave === 'modo' && !['manual', 'auto'].includes(valor)) return 'El método IPv4 debe ser manual o auto.';
      if (clave === 'ip' && valor && !conPrefijo(valor)) return 'La dirección necesita un prefijo, por ejemplo /24.';
      if (valor && (clave === 'gateway' && !ipv4(valor) || clave === 'dns' && !valor.split(/[, ]+/).every(ipv4))) return 'Escribe una dirección IPv4 válida.';
      if (clave === 'ignorarDNS' && !['yes', 'no'].includes(valor)) return 'Usa yes o no para ipv4.ignore-auto-dns.';
      cambios[clave] = clave === 'ignorarDNS' ? valor === 'yes' : valor;
    }
    maquina.perfil = cambios;
    maquina.archivos[archivoNM] = '[connection]\nid=Puesto\ntype=ethernet\ninterface-name=' + interfaz + '\n\n[ipv4]\n' +
      'method=' + cambios.modo + '\n' +
      (cambios.ip || cambios.gateway ? 'address1=' + cambios.ip + ',' + cambios.gateway + '\n' : '') +
      (cambios.dns ? 'dns=' + cambios.dns.replace(/[, ]+/g, ';') + ';\n' : '') +
      'ignore-auto-dns=' + (cambios.ignorarDNS ? 'yes' : 'no');
    return 'Perfil Puesto guardado. La interfaz mantiene sus valores hasta activar el perfil.';
  }

  function orden(maquina, entrada) {
    const comandoShell = shell(maquina, entrada);
    if (comandoShell) return comandoShell;
    const texto = entrada.trim().replace(/^sudo\s+/, '');
    const tokens = (texto.match(/"[^"]*"|'[^']*'|\S+/g) ?? []).map((p) => p.replace(/^(["'])(.*)\1$/, '$2'));
    const a = maquina.activa;
    const red = conectividad(maquina);
    const gestor = maquina.gestor;
    if (tokens[0] === 'networkctl' && ['status','reconfigure'].includes(tokens[1]) &&
        tokens[2] && tokens[2] !== interfaz) return ['No se encuentra el enlace ' + tokens[2] + '.'];
    if (tokens[0] === 'systemctl') {
      const accion = tokens[1], servicio = tokens.slice(2).find((x) => Object.values(nombres).includes(x.replace(/\.service$/, '')))?.replace(/\.service$/, '');
      if (['is-active', 'is-enabled'].includes(accion)) return [servicio === nombres[gestor] ? 'active' : 'inactive'];
      if (accion === 'status') return ['● ' + (servicio || 'systemd') + '.service\n     Loaded: loaded (' + (servicio === nombres[gestor] ? 'enabled' : 'disabled') + ')\n     Active: ' + (servicio === nombres[gestor] ? 'active (running)' : 'inactive (dead)')];
      if (['restart', 'reload', 'start'].includes(accion) && servicio === nombres[gestor]) {
        aplicar(maquina);
        return ['Configuración aplicada · ' + (maquina.activa.origen || 'sin archivo que coincida')];
      }
    }
    if (tokens[0] === 'ip' && ['a', 'addr', 'address'].includes(tokens.slice(1).find((x) => !x.startsWith('-')))) {
      const filtro = tokens.slice(1).filter(x=>!x.startsWith('-')).slice(1).filter(x=>!['show','dev'].includes(x))[0];
      const breve = tokens.some(x=>['-br','-brief'].includes(x));
      const lo = breve ? 'lo        UNKNOWN  127.0.0.1/8 ::1/128' :
        '1: lo: <LOOPBACK,UP,LOWER_UP> mtu 65536 state UNKNOWN\n    inet 127.0.0.1/8 scope host lo';
      if (filtro === 'lo') return [lo];
      if (filtro && filtro !== interfaz) return ['Device "' + filtro + '" does not exist.'];
      if (a.ip && (a.modo === 'auto' || gestor === 'interfaces')) maquina.pruebas.estado = true;
      if (breve) return [(filtro ? '' : lo + '\n') + 'enp0s3    UP       ' + (a.ip || '') + (a.ipAdicional ? ' ' + a.ipAdicional : '')];
      return [(filtro ? '' : lo + '\n')+'2: enp0s3: <BROADCAST,MULTICAST,UP,LOWER_UP> mtu 1500 state UP\n    link/ether 08:00:27:4a:91:2c brd ff:ff:ff:ff:ff:ff' + (a.ip ? '\n    inet ' + a.ip + (a.modo === 'auto' ? ' dynamic' : '') + ' scope global enp0s3' : '') + (a.ipAdicional ? '\n    inet ' + a.ipAdicional + ' scope global secondary enp0s3' : '')];
    }
    if (tokens[0] === 'ip' && ['r', 'route'].includes(tokens.slice(1).find((x) => !x.startsWith('-')))) {
      maquina.pruebas.ruta = true;
      return [(a.gateway ? 'default via ' + a.gateway + ' dev ' + interfaz + ' proto ' + (a.modo === 'auto' ? 'dhcp' : 'static') + '\n' : '') + (a.ip ? 'dev ' + interfaz + ' scope link src ' + a.ip.split('/')[0] : 'Sin rutas IPv4')];
    }
    if (tokens[0] === 'ping') {
      for (let i = 1; i < tokens.length; i++) {
        const unido = tokens[i].match(/^(-[csiW])(\d+(?:\.\d+)?)$/);
        if (unido) tokens.splice(i, 1, unido[1], unido[2]);
      }
      let destino, bytes = 56, cantidad = 4, intervalo = 1, espera = 0;
      for (let i = 1; i < tokens.length; i++) {
        const op = tokens[i];
        if (['-s', '-i', '-W', '-c'].includes(op)) {
          const n = Number(tokens[++i]);
          if (!Number.isFinite(n) || n < 0 || (['-s', '-c'].includes(op) && !Number.isInteger(n))) return ['ping: valor incorrecto para ' + op];
          if (op === '-i') intervalo = n;
          if (op === '-W') espera = n;
          if (op === '-s') bytes = n;
          if (op === '-c') cantidad = n;
        } else if (op.startsWith('-') || destino) return ['Uso: ping [-c cantidad] [-i intervalo] [-s bytes] [-W espera] destino'];
        else destino = op;
      }
      if (!destino || cantidad < 1 || cantidad > 100 || bytes > 65507) return ['Indica un destino y entre 1 y 100 paquetes en este simulador.'];
      const ip = destino === 'localhost' ? '127.0.0.1' : destino === 'taller.test' ? '192.168.10.80' : destino === 'example.com' ? '192.0.2.80' : destino;
      if (!ipv4(ip) || (ip !== destino && destino !== 'localhost' && !(destino === 'example.com' ? red.publico : red.nombres))) return ['ping: ' + destino + ': Fallo en la resolución del nombre'];
      const local = ip.startsWith('192.168.10.') || ip === '127.0.0.1';
      const ruta = ip === '127.0.0.1' || (local ? red.lan : red.fuera);
      const latencia = local ? .42 : 14.2;
      const responde = ruta && (!espera || latencia <= espera * 1000);
      const lineas = ['PING ' + destino + ' (' + ip + '): ' + bytes + ' data bytes'];
      if (responde) for (let i = 1; i <= cantidad; i++) lineas.push((bytes + 8) + ' bytes from ' + ip + ': icmp_seq=' + i + ' ttl=' + (local ? 64 : 55) + ' time=' + (local ? '0.42' : '14.2') + ' ms');
      else lineas.push(ruta ? 'Tiempo de espera agotado' : 'Network is unreachable');
      lineas.push('--- ' + destino + ' ping statistics ---', cantidad + ' packets transmitted, ' + (responde ? cantidad : 0) + ' received, ' + (responde ? 0 : 100) + '% packet loss, time ' + Math.round((cantidad - 1) * intervalo * 1000) + 'ms');
      if (responde) lineas.push('rtt min/avg/max/mdev = ' + [latencia,latencia,latencia,0].join('/') + ' ms');
      if (!tokens.includes('-c')) lineas.push('Simulación detenida tras cuatro envíos. En Debian, pulsa Ctrl+C.');
      return [lineas.join('\n')];
    }
    if (['dig', 'nslookup', 'getent'].includes(tokens[0])) {
      if (!tokens.includes('taller.test')) return ['Este banco de pruebas resuelve taller.test.'];
      maquina.pruebas.nombres = red.nombres;
      return [red.nombres ? 'Server:  ' + a.dns + '\nName:    taller.test\nAddress: 192.168.10.80' : ';; communications error to ' + (a.dns || '127.0.0.1') + '#53: timed out'];
    }
    if (/^resolvectl (?:status|dns)\b/.test(texto)) return ['Link 2 (enp0s3)\nDNS Servers: ' + (a.dns || 'ninguno')];
    if (/^journalctl --since (?:'[^']+'|"[^"]+"|\S+) -u /.test(texto))
      return orden(maquina, 'journalctl -u ' + tokens.at(-1));
    if (/^journalctl -u (NetworkManager|systemd-networkd|networking)\b/.test(texto))
      return [a.origen ? 'enp0s3: configuration from ' + a.origen + (a.ip ? '\nIPv4 address: ' + a.ip : '\nNo IPv4 address configured') : 'enp0s3: no matching file'];
    if (tokens[0] === 'dhclient') {
      if (gestor !== 'interfaces') return ['Este enlace ya tiene gestor. Evita lanzar otro cliente DHCP.'];
      if (!/^sudo\s/.test(entrada.trim())) return ['dhclient: se necesitan permisos de administrador.'];
      if (tokens.slice(1).some(x => !['-v','-r','-1',interfaz].includes(x))) return ['Uso: sudo dhclient [-v] [-1] [-r] enp0s3'];
      if (a.modo !== 'auto') return ['La tarjeta tiene IP fija. Cambia primero su configuración a DHCP.'];
      const soltar = tokens.includes('-r');
      Object.assign(a, {ip: soltar ? '' : ipFija, gateway: soltar ? '' : puerta, dns: soltar ? '' : dns});
      maquina.pruebas = {};
      return [soltar ? 'DHCPRELEASE on enp0s3' : 'DHCPREQUEST on enp0s3\nDHCPACK from ' + puerta + '\nbound to ' + ipFija.split('/')[0]];
    }
    if (/^nmcli (general|g)( status)?$/.test(texto)) return [gestor === 'nm' ? 'STATE       CONNECTIVITY  WIFI-HW\n' + (a.ip ? 'connected' : 'disconnected') + '   ' + (red.fuera ? 'full' : 'limited') + '          missing' : 'NetworkManager no está activo.'];
    if (/^nmcli (device|dev|d) show( enp0s3)?$/.test(texto)) return ['GENERAL.DEVICE: enp0s3\nGENERAL.CONNECTION: ' + (gestor === 'nm' ? 'Puesto' : '--') + '\nIP4.ADDRESS[1]: ' + (a.ip || '--') + '\nIP4.GATEWAY: ' + (a.gateway || '--') + '\n' + (a.dns || '--').split(' ').map((d,i) => 'IP4.DNS[' + (i+1) + ']: ' + d).join('\n')];
    if (texto === 'command -v dhclient') return [gestor === 'interfaces' ? '/usr/sbin/dhclient' : ''];
    if (/^ifconfig(?: -a| enp0s3)?$/.test(texto)) return ['enp0s3: flags=4163<UP,BROADCAST,RUNNING,MULTICAST>\n    inet ' + (a.ip || 'sin IPv4') + '\n    ether 08:00:27:4a:91:2c' + (tokens[1]==='enp0s3'?'':'\nlo: flags=73<UP,LOOPBACK,RUNNING>\n    inet 127.0.0.1') + (tokens[1]==='-a'?'\nenp0s8: flags=4098<BROADCAST,MULTICAST>  DOWN':'')];
    if (/^nmcli (?:d|device) (?:s|status)$/.test(texto)) return ['DEVICE   TYPE      STATE       CONNECTION\nenp0s3   ethernet  ' + (gestor === 'nm' ? 'connected   Puesto' : 'unmanaged   --')];
    if (/^networkctl (?:status|list)\b/.test(texto)) {
      if (gestor !== 'networkd') return ['enp0s3: unmanaged'];
      if (tokens[1] === 'list') return ['IDX LINK   TYPE     OPERATIONAL SETUP\n  1 lo     loopback carrier     unmanaged\n  2 enp0s3 ether    ' + (a.ip ? 'routable    configured' : 'no-carrier  configuring')];
      maquina.pruebas.estado = !!a.ip;
      return ['Link: enp0s3\nNetwork File: ' + (a.origen || 'n/a') + '\nAddress: ' + (a.ip || 'sin dirección') + ' (' + a.modo + ')'];
    }
    if (tokens[0] === 'nmcli' && ['c', 'con', 'connection'].includes(tokens[1])) {
      if (gestor !== 'nm') return ['enp0s3 no está gestionada por NetworkManager.'];
      if (tokens[2] === 'show') {
        if (!tokens[3] || tokens[3] === '--active') return ['NAME     DEVICE\nPuesto   enp0s3'];
        if (tokens[3] !== perfil) return ['No existe el perfil ' + tokens[3] + '.'];
        const p = leerPerfilNM(maquina);
        maquina.pruebas.estado = a.modo === p.modo;
        return ['ipv4.method: ' + p.modo + '\nipv4.addresses: ' + (p.ip || '--') + '\nipv4.gateway: ' + (p.gateway || '--') + '\nipv4.dns: ' + (p.dns || '--') + '\nipv4.ignore-auto-dns: ' + (p.ignorarDNS ? 'yes' : 'no') + '\nIP4.ADDRESS[1]: ' + (a.ip || '--') + '\nMétodo activo: ' + a.modo];
      }
      if (tokens[3] !== perfil) return ['Indica el perfil Puesto.'];
      if (['modify', 'mod'].includes(tokens[2])) return [editarPerfil(maquina, tokens.slice(4))];
      if (tokens[2] === 'up') {
        aplicar(maquina);
        return ['Perfil Puesto activado.'];
      }
    }
    if ((gestor === 'networkd' && /^(networkctl reload|systemctl restart systemd-networkd)$/.test(texto)) ||
        (gestor === 'interfaces' && /^(systemctl restart networking|\/etc\/init\.d\/networking restart|ifdown enp0s3\s*&&\s*(sudo )?ifup enp0s3|ifup enp0s3)$/.test(texto))) {
      aplicar(maquina);
      return ['Configuración aplicada · ' + (maquina.activa.origen || 'sin archivo que coincida')];
    }
    if (gestor === 'networkd' && texto === 'networkctl reconfigure enp0s3') {
      // Reconfigurar reutiliza la última lectura, no las ediciones pendientes en disco.
      if (!('cargada' in maquina)) return ['Ejecuta networkctl reload para cargar los archivos de esta partida anterior.'];
      aplicar(maquina, maquina.cargada);
      return ['Interfaz reconfigurada con el archivo cargado. Si lo has editado, recarga primero.'];
    }
    if (tokens[0] === 'reboot' || (tokens[0] === 'systemctl' && tokens[1] === 'reboot')) return reiniciar(maquina);
    if (texto === 'help') return ['Debian · comandos disponibles\nNavegación: pwd, cd, ls\nArchivos: cat, less, head, tail, touch, mkdir, cp, mv, rm, nano\nRed: ip, ping, dig, nmcli, networkctl, systemctl\nUsa rutas relativas o absolutas. Pulsa Tab para completar nombres.'];
    return ['bash: ' + tokens[0] + ': orden no encontrada', 'error'];
  }

  return { interfaz, ipFija, puerta, dns, nombres, crear, orden, sugerir, prompt, comprobar, reiniciar, aplicable: conectividad,
    textoNetwork, textoInterfaces,
    rutas: { archivoDHCP, archivoFijo, archivoInterfaces, archivoDNS } };
})();

