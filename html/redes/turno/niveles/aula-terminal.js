'use strict';

const terminalAula = (() => {
  // Terminal del aula. Cada orden devuelve salida, prueba opcional y orientación.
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
      if (n < 1 || n > 10) return ['Simulación breve: elige entre 1 y 10 paquetes.'];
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
          return ['Usa el DNS interno del aula para este nombre de prácticas.'];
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
      if (/^(nslookup|resolve-dnsname)\b/.test(c)) return ['Indica aula.test sin https:// ni barras.'];
    } else {
      const gestion = cambio ? 'conectado     Aula DHCP' : 'sin gestión   --';
      const dev = 'enp0s3  ethernet  ' + gestion;
      if (/^ip (?:-br(?:ief)? )?a(?:ddr(?:ess)?)?(?: (?:show|s))?(?: (?:dev )?enp0s3)?$/.test(c))
        return [
          (c.endsWith('enp0s3') ? '' : 'lo      UNKNOWN  127.0.0.1/8 ::1/128\n') +
            'enp0s3  UP       192.168.1.43/24',
          cambio ? 'finalip' : 'ip',
        ];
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
            : 'DEVICE  TYPE      STATE         CONNECTION\n' + dev,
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
        if (!cmd.startsWith('sudo ')) return ['Solo lectura. Necesitas sudo para guardar la copia.'];
        return paso.pruebas?.some(([id]) => id === 'nano')
          ? ['GNU nano · /etc/network/interfaces', 'nano']
          : [archivo(cambio), null, 'Solo lectura fuera de la fase de edición.'];
      }
    }
    return [
      'Orden no disponible en esta simulación. Prueba help o pide una pista.',
      null,
      win ? 'Revisa el nombre y los espacios.' : 'Linux distingue mayúsculas y minúsculas.',
    ];
  }

  return { simular: simularAula, archivo };
})();
