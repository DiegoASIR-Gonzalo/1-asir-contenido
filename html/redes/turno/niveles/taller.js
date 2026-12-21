'use strict';

{
  const { ipFija, puerta, dns, rutas } = redTaller;
  const datos = 'IP fija · ' + ipFija + '\nPuerta de enlace · ' + puerta + '   DNS · ' + dns;
  const consultaEstado = {
    nm: 'nmcli connection show Puesto',
    networkd: 'networkctl status enp0s3',
    interfaces: 'ip -br addr',
  };
  const familias = [
    {
      id: 'perfil', nombre: 'Inés', puesto: 0, gestor: 'nm', inicial: 'auto',
      entrada: 'El servidor de copias necesita una IP fija. ¿Puedes configurar el perfil Puesto de NetworkManager con los datos de la ficha?',
      nota: 'NetworkManager · Edita el perfil Puesto de enp0s3.',
      fija: 'Busca el perfil que usa enp0s3. Cambia las propiedades de IPv4 con nmcli y activa el perfil.',
      auto: 'Vuelve a ipv4.method auto, quita los datos manuales y activa el perfil de nuevo.',
      guias: {
        'nmcli device status': 'Enseña las interfaces que gestiona NetworkManager y su perfil activo.',
        'nmcli connection show Puesto': 'Compara el método del perfil con los datos activos de la interfaz.',
        'nmcli connection up Puesto': 'Activa el perfil guardado en la interfaz.',
      },
      orden: ['manual'],
      final: 'En este puesto activaste el perfil de NetworkManager para aplicar los cambios. La IP podía ser la misma tanto a mano como por DHCP.',
    },
    {
      id: 'archivos', nombre: 'Dani', puesto: 3, gestor: 'networkd', inicial: 'vacia',
      entrada: 'Este PC aún no tiene IP. Usa systemd-networkd para que reciba la configuración de red automáticamente por DHCP.',
      nota: 'systemd-networkd · Crea un archivo .network en /etc/systemd/network/ para recibir la IP, la puerta de enlace y el DNS automáticamente.',
      fija: 'Prepara el archivo estático y aparta el de DHCP como .bak. Si los dos coinciden, se aplica el primero por nombre.',
      auto: 'En [Match] escribe Name=enp0s3. En [Network], pon DHCP=ipv4. Guarda el archivo con extensión .network y recarga.',
      guias: {
        'networkctl status enp0s3': 'Enseña qué archivo .network se está usando y qué dirección tiene la interfaz.',
        'networkctl reload': 'Vuelve a cargar los archivos .network del puesto.',
      },
      orden: ['auto'],
      final: 'El archivo .network indica a systemd-networkd que solicite la configuración de enp0s3 por DHCP.',
    },
    {
      id: 'tradicional', nombre: 'Vega', puesto: 2, gestor: 'interfaces', inicial: 'ajena',
      entrada: 'Este PC aún tiene la IP de la otra aula. Usa ifupdown para asignarle la IP fija de la ficha y comprueba que abre el portal del taller.',
      nota: 'ifupdown · Configura enp0s3 en /etc/network/interfaces y revisa el DNS en /etc/resolv.conf.',
      fija: 'En /etc/network/interfaces, cambia el bloque de enp0s3 a inet static y completa address y gateway. Revisa también qué nameserver hay en /etc/resolv.conf.',
      auto: 'En /etc/network/interfaces, busca enp0s3 y cambia su bloque a iface enp0s3 inet dhcp. Aplica la configuración de networking.',
      guias: {
        'cat /etc/network/interfaces': 'Lee el fichero que usa ifupdown para levantar la interfaz.',
        'systemctl restart networking': 'Aplica el fichero de interfaces en este equipo de prácticas.',
      },
      orden: ['manual'],
      final: 'En este puesto cambiaste el bloque de enp0s3 en /etc/network/interfaces. Comprobaste qué método quedó tras volver a arrancar.',
    },
    { id: 'nm-dhcp', nombre: 'Leo', puesto: 1, gestor: 'nm', inicial: 'manual', entrada: 'Voy a usar el portátil en varias aulas. ¿Puedes quitar los datos fijos del perfil Puesto de NetworkManager y dejarlo en DHCP?', nota: 'NetworkManager · Elimina la IP, la puerta de enlace y el DNS manuales del perfil Puesto.', fija: 'Pon el perfil en DHCP, limpia direcciones, puerta y DNS manuales, permite el DNS automático y reactiva el perfil.', auto: 'Pon el perfil en DHCP, limpia los valores manuales y reactívalo.', guias: { 'nmcli device status': 'Muestra el perfil activo de la interfaz.', 'nmcli connection show Puesto': 'Comprueba si quedan datos manuales guardados aunque el método sea auto.' }, orden: ['auto'], final: 'Leo puede llevar el portátil a otra red: eliminaste los valores residuales del perfil y comprobaste la concesión DHCP.' },
    { id: 'networkd-fija', nombre: 'Amina', puesto: 4, gestor: 'networkd', inicial: 'auto', entrada: 'El servidor de archivos recibe la IP por DHCP. Necesito que conserve siempre la de la ficha. ¿Puedes configurarla en systemd-networkd?', nota: 'systemd-networkd · Comprueba qué archivo .network se aplica a enp0s3.', fija: 'Crea el archivo .network con dirección, puerta de enlace y DNS; aparta el archivo DHCP y recarga.', auto: 'Configura DHCP en el archivo .network.', guias: { 'networkctl status enp0s3': 'Identifica el archivo aplicado a la interfaz.', 'networkctl reload': 'Vuelve a leer la configuración guardada.' }, orden: ['manual'], final: 'Amina deja el servidor con una IP fija y verifica qué archivo de systemd-networkd controla la tarjeta.' },
    { id: 'interfaces-dhcp', nombre: 'Hugo', puesto: 5, gestor: 'interfaces', inicial: 'manual', entrada: 'Cada grupo usa una red distinta. Cambia la configuración fija de ifupdown a DHCP para que el PC reciba los datos del router.', nota: 'ifupdown · Edita el bloque de enp0s3 en /etc/network/interfaces y comprueba el DNS en /etc/resolv.conf.', fija: 'Usa iface enp0s3 inet dhcp y reinicia networking.', auto: 'Usa iface enp0s3 inet dhcp y reinicia networking.', guias: { 'cat /etc/network/interfaces': 'Lee el fichero que usa ifupdown para levantar la interfaz.', 'cat /etc/resolv.conf': 'Comprueba qué DNS está activo.' }, orden: ['auto'], final: 'Hugo deja la tarjeta en DHCP, comprueba la ruta y confirma que el DNS del aula resuelve el portal.' },
  ];

  const casos = familias.map((f) => ({
    ...f, so: 'debian', id: f.id, sistema: 'Debian 13 · Ethernet', prompt: f.id + '@debian:~$ ',
    cabecera: 'Debian 13 · enp0s3 · Banco de prácticas',
    inicio: f.entrada, detalle: 'Configura la tarjeta enp0s3 según la ficha. Aplica los cambios y reinicia el PC. Después comprueba el método, la ruta y el DNS.',
    ayuda: '«La ficha indica qué programa configura la tarjeta y si necesitas una IP fija o automática. Comprueba qué configuración usa ahora el PC.»',
    charla: [['¿Qué debería mirar primero?', f.nota], ['¿Cómo sé si quedó bien?', 'Tras reiniciar, comprueba cómo obtiene la IP, por dónde sale de la red y si el DNS encuentra taller.test.']],
    desenlace: '«¡Ya funciona! He reiniciado y sigo teniendo acceso a taller.test. Gracias.»',
    resumen: f.final,
    guia: { ordenes: { ...f.guias, 'ip route': 'Enseña la ruta predeterminada y por qué interfaz sale.', 'dig taller.test': 'Comprueba que el DNS del banco devuelve una dirección.', reboot: 'Vuelve a arrancar con la configuración guardada.' } },
    pasos: f.orden.map((modo, i) => {
      const reinicio = i === f.orden.length - 1;
      const requisitos = modo === 'manual' ? datos : 'DHCP · IP, puerta de enlace y DNS automáticos';
      return {
        id: 'red-' + (i + 1), titulo: modo === 'manual' ? 'Puesto con IP fija' : 'Puesto con DHCP',
        pregunta: modo === 'manual' ? 'Asigna una IP fija a enp0s3' : 'Configura enp0s3 por DHCP',
        requisitos,
        ficha: f.nota + (modo === 'manual' ? '\n' + requisitos : '') +
          (reinicio ? '\n\nAplica los cambios y reinicia el PC. Después comprueba la IP, la ruta por defecto y si el DNS encuentra taller.test.' : ''),
        pista: (modo === 'manual' ? f.fija : f.auto) +
          (reinicio ? ' Reinicia y comprueba la configuración con ' + consultaEstado[f.gestor] + '. Después usa ip route y dig taller.test.' : ''),
        laboratorio: { modo, reinicio },
      };
    }),
  }));
  registrarNivel({
    id: 'taller', numero: '02', nombre: 'Taller de redes', practica: 'PRÁCTICA 6 · CONFIGURACIÓN IPv4',
    inicio: 555, repasoDesde: 630, fin: 645,
    bienvenida: '«Configura seis PC Debian. Con cada gestor tendrás un equipo con IP fija y otro con DHCP. Comprueba los cambios tras reiniciar.»',
    despedida: 'Los seis PC conservan la configuración al reiniciar. Leo abre taller.test desde el portátil y Amina comprueba que el servidor sigue teniendo la IP reservada.',
    aprendizaje: 'Has configurado DHCP e IPv4 fija con NetworkManager, systemd-networkd e ifupdown. Has distinguido la configuración guardada de la activa y verificado dirección, ruta y DNS.',
    casos, laboratorio: redTaller, sugerir: redTaller.sugerir,
    recursos: {
      rack: { titulo: 'Refrigeración', texto: 'Los ventiladores mantienen el aire en movimiento. Los pilotos de cada banco indican si responde el DNS.' },
      board: { titulo: 'Armario de comunicaciones', texto: 'Banco 1 · Inés\nBanco 2 · Leo\nBanco 3 · Vega\nBanco 4 · Dani\nBanco 5 · Amina\nBanco 6 · Hugo\n\nCon cada gestor configura un PC con IP fija y otro con DHCP. En los seis, reinicia y comprueba el acceso a taller.test.' },
    },
    repaso: [
      ['¿Qué comando indica qué archivo .network usa enp0s3?',
        ['networkctl status enp0s3', 'ip -br addr', 'systemctl is-active systemd-networkd'], 0,
        'networkctl status identifica el archivo de la interfaz. Que el servicio esté en marcha no te dice cuál se aplicó.'],
      ['Tras activar DHCP, la IP sigue igual. ¿Cómo compruebas que el PC la recibió automáticamente?',
        ['El mismo número de IP', 'El método activo y la concesión o la ruta DHCP', 'Que se encendió el monitor'], 1,
        'El servidor puede entregar la misma IP. Comprueba el método activo o la información de la concesión.'],
      ['Guardaste una IP fija, pero el equipo sigue con la de antes. ¿Qué haces primero?',
        ['Cambiar de cable', 'Copiar el DNS de otro equipo', 'Comprobar el gestor y la configuración efectiva'], 2,
        'Un archivo o perfil guardado puede estar pendiente de aplicar o no ser el que usa la interfaz.'],
      ['Cambiaste NetworkManager a DHCP y sigue apareciendo una dirección manual en el perfil. ¿Qué falta?',
        ['Borrar dirección, puerta y DNS manuales, permitir DNS automático y reactivar el perfil', 'Reiniciar el navegador', 'Cambiar el nombre de la tarjeta'], 0,
        'NetworkManager puede conservar los valores manuales aunque cambies el método. Limpia esos campos y vuelve a activar el perfil.'],
      ['¿Qué conjunto de datos corresponde a una configuración fija completa en la práctica?',
        ['IPv4 y prefijo, puerta de enlace y DNS', 'Solo una IPv4', 'Nombre del perfil y nombre del equipo'], 0,
        'La IP identifica la interfaz. La puerta de enlace permite llegar a otras redes y el DNS traduce nombres como taller.test a direcciones IP.'],
    ],
  });
}
