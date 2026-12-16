'use strict';

const terminalAula = (() => {
  // Terminal del aula. Cada orden devuelve salida, prueba opcional, orientación y marca de error de uso.
  const archivo = (editado) =>
    'auto lo\niface lo inet loopback\n\n' +
    (editado ? '# ' : '') +
    'allow-hotplug enp0s3\n' +
    (editado ? '# ' : '') +
    'iface enp0s3 inet dhcp\n\nsource /etc/network/interfaces.d/*';
  function simularAula(entrada, { caso, paso, cambio }) {
    const cmd = entrada.trim().replace(/\s+/g, ' '),
      win = caso.so === 'windows';
    const c = win ? cmd.toLowerCase() : cmd.replace(/^sudo (?:-H )?/, '');
    if (['help', '?', 'ayuda', '--help'].includes(c))
      return [
        win
          ? 'ipconfig [/all] · Get-NetIPConfiguration · Get-DnsClientServerAddress\nping [-n 4] destino · nslookup nombre [servidor] · Resolve-DnsName nombre\nDestinos: 127.0.0.1, 192.168.1.1, 1.1.1.1, aula.test · cls'
          : 'ip -br addr · ip route · ping -c 4 destino · systemctl is-active NetworkManager\nnmcli device status · nmcli connection show · nmcli general status\ncat /etc/network/interfaces · sudo nano /etc/network/interfaces · clear',
      ];
    const dns = cambio ? '192.168.1.10' : '192.168.1.2';
    const host = '192.168.1.80';
    const ping = c.match(win ? /^ping(?: -n (\d+))? ([\w.-]+)$/ : /^ping(?: -c (\d+))? ([\w.-]+)$/);
    if (ping) {
      const n = Number(ping[1] || 4),
        dest = ping[2].replace(/\.$/, '');
      if (n < 1 || n > 10) return ['Simulación breve: elige entre 1 y 10 paquetes.', null, '', true];
      if (dest === 'aula.test' && win && !cambio)
        return [
          'No se pudo encontrar el host aula.test.',
          null,
          'El nombre falla. Pregunta al DNS con nslookup.',
        ];
      const ip = dest === 'aula.test' ? host : dest;
      if (
        ![
          '127.0.0.1',
          '192.168.1.1',
          '1.1.1.1',
          '192.168.1.10',
          '192.168.1.43',
          '192.168.1.24',
          host,
        ].includes(ip)
      )
        return ['Destino fuera de la simulación. Escribe help.'];
      const ext = ip === '1.1.1.1',
        ms = ext ? 12 : 1,
        ttl = ext ? 57 : 64;
      return [
        win
          ? 'Respuesta desde ' +
            ip +
            ': bytes=32 tiempo=' +
            ms +
            'ms TTL=' +
            ttl +
            '\nEnviados = ' +
            n +
            ', recibidos = ' +
            n +
            ', perdidos = 0 (0%)'
          : '64 bytes from ' +
            ip +
            ': ttl=' +
            ttl +
            ' time=' +
            ms +
            ' ms\n' +
            n +
            ' packets transmitted, ' +
            n +
            ' received, 0% packet loss',
        win && (ext ? 'wan' : ip === '192.168.1.1' ? 'lan' : null),
        ip === '127.0.0.1' ? 'Esa dirección solo comprueba el propio equipo.' : '',
      ];
    }
    if (win) {
      const config =
        'Ethernet · Aula\nIPv4                192.168.1.24\nMáscara             255.255.255.0\nPuerta de enlace    192.168.1.1';
      if (c === 'ipconfig') return [config, null, 'Con /all también verás el DNS.'];
      if (/^(ipconfig ?\/all|get-netipconfiguration(?: -detailed)?)$/.test(c))
        return [config + '\nServidor DNS        ' + dns + '\nDHCP habilitado     Sí', 'config'];
      if (c === 'get-dnsclientserveraddress') return ['Ethernet   IPv4   {' + dns + '}'];
      const query = c.match(
        /^(?:nslookup(?: -type=a)?|resolve-dnsname(?: -name)?) aula\.test\.?(?: -type a)?(?: (?:-server )?([\d.]+))?$/,
      );
      if (query) {
        const server = query[1] || dns;
        if (!['192.168.1.2', '192.168.1.10'].includes(server))
          return ['Usa el DNS interno del aula para este nombre de prácticas.', null, '', true];
        const ok = server === '192.168.1.10';
        return [
          'Servidor: ' +
            server +
            '\n' +
            (ok
              ? 'Nombre: aula.test\nAddress: ' + host
              : 'Tiempo de espera agotado para la solicitud de DNS.'),
          server === dns ? (cambio ? 'resuelve' : 'dns') : null,
          server !== dns ? 'Has consultado otro servidor. Prueba también sin indicar su IP.' : '',
        ];
      }
      if (/^(nslookup|resolve-dnsname)\b/.test(c)) return ['Indica aula.test sin https:// ni barras.', null, '', true];
    } else {
      const gestion = cambio ? 'conectado   Aula DHCP' : 'sin gestión --';
      const dev = 'enp0s3 ethernet ' + gestion;
      if (/^ip (?:-br(?:ief)? )?a(?:ddr(?:ess)?)?(?: (?:show|s))?(?: (?:dev )?enp0s3)?$/.test(c)) {
        const breve = c.startsWith('ip -br');
        const local = breve
          ? 'lo      UNKNOWN  127.0.0.1/8 ::1/128\n'
          : '1: lo: <LOOPBACK,UP,LOWER_UP> mtu 65536 state UNKNOWN\n    inet 127.0.0.1/8 scope host lo\n    inet6 ::1/128 scope host\n';
        const ethernet = breve
          ? 'enp0s3  UP       192.168.1.43/24'
          : '2: enp0s3: <BROADCAST,MULTICAST,UP,LOWER_UP> mtu 1500 state UP\n    link/ether 08:00:27:12:34:56 brd ff:ff:ff:ff:ff:ff\n    inet 192.168.1.43/24 brd 192.168.1.255 scope global dynamic enp0s3';
        return [(c.endsWith('enp0s3') ? '' : local) + ethernet, cambio ? 'finalip' : 'ip'];
      }
      if (c === 'ip route' || c === 'ip r')
        return ['default via 192.168.1.1 dev enp0s3\n192.168.1.0/24 dev enp0s3 src 192.168.1.43'];
      if (/^systemctl (is-active|status) NetworkManager(?:\.service)?$/.test(c))
        return [c.includes('status') ? 'NetworkManager.service · active (running)' : 'active', 'servicio'];
      if (/^systemctl (is-active|status) systemd-networkd(?:\.service)?$/.test(c)) return ['inactive'];
      if (/^nmcli (d|dev|device)(?: (st|sta|stat|statu|status|show(?: enp0s3)?))?$/.test(c))
        return [
          c.includes('show')
            ? 'GENERAL.DEVICE: enp0s3\nGENERAL.STATE: ' +
              (cambio ? '100 (conectado)' : '10 (sin gestión)') +
              '\nGENERAL.CONNECTION: ' +
              (cambio ? 'Aula DHCP' : '--') +
              '\nIP4.ADDRESS[1]: 192.168.1.43/24'
            : 'DEVICE TYPE     STATE       CONNECTION\n' + dev,
          cambio ? 'perfil' : 'estado',
        ];
      if (/^nmcli (c|con|connection)(?: (show|s)( --active)?)?$/.test(c))
        return [
          'NAME       TYPE      DEVICE\n' +
            (!cambio && c.endsWith('--active') ? '' : 'Aula DHCP  ethernet  ' + (cambio ? 'enp0s3' : '--')),
          null,
          'Los perfiles guardados y los dispositivos son consultas distintas.',
        ];
      if (/^nmcli g(?:eneral)?(?: status)?$/.test(c))
        return [
          'STATE          NETWORKING\n' + (cambio ? 'connected' : 'disconnected') + '   enabled',
          null,
          'Es la vista general de NetworkManager. Consulta el dispositivo.',
        ];
      if (/^(cat|less|more) \/etc\/network\/interfaces$/.test(c)) return [archivo(cambio), 'fichero'];
      if (/^(?:\/usr\/bin\/)?nano \/etc\/network\/interfaces$/.test(c)) {
        if (!cmd.startsWith('sudo ')) return ['Solo lectura. Necesitas sudo para guardar la copia.', null, '', true];
        return paso.pruebas?.some(([id]) => id === 'nano')
          ? ['GNU nano · /etc/network/interfaces', 'nano']
          : [archivo(cambio), null, 'Solo lectura fuera de la fase de edición.'];
      }
    }
    return [
      'Orden no disponible en esta simulación. Prueba help o pide una pista.',
      null,
      win ? 'Revisa el nombre y los espacios.' : 'Linux distingue mayúsculas y minúsculas.',
      true,
    ];
  }

  // Solo aparecen comandos y rutas de las máquinas ficticias.
  function sugerir(caso, palabras) {
    const win = caso.so === 'windows';
    const destinos = ['127.0.0.1', '192.168.1.1', '1.1.1.1', 'aula.test', '192.168.1.10', '192.168.1.80'];
    const args = win ? palabras.map((s) => s.toLowerCase()) : [...palabras];
    if (!win && args[0] === 'sudo') {
      args.shift();
      if (args[0] === '-H') args.shift();
    }
    const [cmd, opcion, sub] = args;
    if (!cmd)
      return win
        ? [
            'ipconfig',
            'Get-NetIPConfiguration',
            'Get-DnsClientServerAddress',
            'ping',
            'nslookup',
            'Resolve-DnsName',
            'cls',
            'help',
          ]
        : [
            'ip',
            'ping',
            'nmcli',
            'systemctl',
            'cat',
            'less',
            'more',
            'nano',
            'clear',
            'help',
            ...(palabras.length ? [] : ['sudo']),
          ];
    if (cmd === 'ping') {
      const flag = win ? '-n' : '-c';
      if (!opcion) return [flag, ...destinos];
      if (opcion !== flag) return [];
      if (!sub) return ['1', '4', '10'];
      return args.length === 3 ? destinos : [];
    }
    if (win) {
      if (cmd === 'ipconfig' && !opcion) return ['/all'];
      if (cmd === 'get-netipconfiguration' && !opcion) return ['-Detailed'];
      if (cmd === 'nslookup' || cmd === 'resolve-dnsname') {
        const ps = cmd === 'resolve-dnsname';
        if (!opcion) return [ps ? '-Name' : '-type=A', 'aula.test'];
        if (['-name', '-type=a'].includes(opcion) && !sub) return ['aula.test'];
        if (args.at(-1) === 'aula.test') return ps ? ['-Server', '-Type'] : ['192.168.1.10', '192.168.1.2'];
        if (args.at(-1) === '-server') return ['192.168.1.10', '192.168.1.2'];
        if (args.at(-1) === '-type') return ['A'];
      }
      return [];
    }
    if (['cat', 'less', 'more', 'nano', '/usr/bin/nano'].includes(cmd) && !opcion)
      return ['/etc/network/interfaces'];
    if (cmd === 'systemctl') {
      if (!opcion) return ['is-active', 'status'];
      if (!sub && ['is-active', 'status'].includes(opcion)) return ['NetworkManager', 'systemd-networkd'];
    }
    if (cmd === 'nmcli') {
      if (!opcion) return ['device', 'connection', 'general'];
      if (['device', 'dev', 'd'].includes(opcion)) {
        if (!sub) return ['status', 'show'];
        if (sub === 'show' && args.length === 3) return ['enp0s3'];
      }
      if (['connection', 'con', 'c'].includes(opcion)) {
        if (!sub) return ['show'];
        if (sub === 'show' && args.length === 3) return ['--active'];
      }
      if (['general', 'g'].includes(opcion) && !sub) return ['status'];
    }
    if (cmd === 'ip') {
      if (!opcion) return ['-br', 'addr', 'route'];
      if (['-br', '-brief'].includes(opcion) && !sub) return ['addr'];
      if (['addr', 'address', 'a'].includes(args.at(-1))) return ['show', 'enp0s3'];
      if (['show', 'dev'].includes(args.at(-1))) return ['enp0s3'];
    }
    return [];
  }
  return { simular: simularAula, archivo, sugerir };
})();
