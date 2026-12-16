'use strict';

{
  const { ipFija, puerta, dns, rutas } = redTaller;
  const datos = 'Ficha IPv4 · ' + ipFija + ' · Puerta de enlace ' + puerta + ' · DNS ' + dns;
  const familias = [
    {
      id: 'perfil', nombre: 'Inés', puesto: 0, gestor: 'nm', inicial: 'auto',
      entrada: 'El equipo funciona con DHCP, pero el profe quiere que conserve una dirección fija para la práctica.',
      fija: 'Busca el perfil que usa enp0s3. Cambia las propiedades de IPv4 con nmcli y activa el perfil.',
      auto: 'Vuelve a ipv4.method auto, quita los datos manuales y activa el perfil de nuevo.',
      guias: {
        'nmcli device status': 'Enseña las interfaces que gestiona NetworkManager y su perfil activo.',
        'nmcli connection show Puesto': 'Compara el método del perfil con los datos activos de la interfaz.',
        'nmcli connection up Puesto': 'Activa el perfil guardado en la interfaz.',
      },
      orden: ['manual', 'auto'],
      final: 'En este puesto activaste el perfil de NetworkManager para aplicar los cambios. La IP podía ser la misma tanto a mano como por DHCP.',
    },
    {
      id: 'archivos', nombre: 'Dani', puesto: 3, gestor: 'networkd', inicial: 'vacia',
      entrada: 'Esta máquina de repuesto arranca, pero la tarjeta viene sin IPv4. En esta red debería cogerla sola.',
      fija: 'Prepara el archivo estático y aparta el de DHCP como .bak. Si los dos coinciden, se aplica el primero por nombre.',
      auto: 'En [Match] escribe Name=enp0s3. En [Network], pon DHCP=ipv4. Guarda el archivo con extensión .network y recarga.',
      guias: {
        'networkctl status enp0s3': 'Enseña qué archivo .network se está usando y qué dirección tiene la interfaz.',
        'networkctl reload': 'Vuelve a cargar los archivos .network del puesto.',
      },
      orden: ['auto', 'manual', 'auto'],
      final: 'En este puesto aplicaste archivos .network. Para cambiar de método comprobaste cuál coincidía primero y recuperaste la copia de DHCP.',
    },
    {
      id: 'tradicional', nombre: 'Vega', puesto: 2, gestor: 'interfaces', inicial: 'ajena',
      entrada: 'Este equipo viene del aula de al lado y tiene una IP de allí. En este banco necesito que la consiga sola primero.',
      fija: 'En /etc/network/interfaces, cambia el bloque de enp0s3 a inet static y completa address y gateway. Revisa también qué nameserver hay en /etc/resolv.conf.',
      auto: 'En /etc/network/interfaces, busca enp0s3 y cambia su bloque a iface enp0s3 inet dhcp. Aplica la configuración de networking.',
      guias: {
        'cat /etc/network/interfaces': 'Lee el fichero que usa ifupdown para levantar la interfaz.',
        'systemctl restart networking': 'Aplica el fichero de interfaces en este equipo de prácticas.',
      },
      orden: ['auto', 'manual'],
      final: 'En este puesto cambiaste el bloque de enp0s3 en /etc/network/interfaces. Comprobaste qué método quedó tras volver a arrancar.',
    },
    { id: 'nm-dhcp', nombre: 'Leo', puesto: 1, gestor: 'nm', inicial: 'manual', entrada: 'El equipo de Leo quedó con una IP fija de otra práctica. Hoy debe recibir la configuración del router.', fija: 'Pon el perfil en DHCP, limpia los valores manuales y reactívalo.', auto: 'Pon el perfil en DHCP, limpia los valores manuales y reactívalo.', guias: { 'nmcli device status': 'Consulta el perfil activo.' }, orden: ['auto'], final: 'NetworkManager entrega ahora la configuración por DHCP.' },
    { id: 'networkd-fija', nombre: 'Amina', puesto: 4, gestor: 'networkd', inicial: 'auto', entrada: 'Amina necesita una dirección reservada para que el servidor del taller pueda localizar su equipo.', fija: 'Crea el archivo .network con dirección, puerta de enlace y DNS; aparta el archivo DHCP y recarga.', auto: 'Configura DHCP en el archivo .network.', guias: { 'networkctl status enp0s3': 'Identifica el archivo aplicado.' }, orden: ['manual'], final: 'systemd-networkd aplica la IP reservada desde su archivo .network.' },
    { id: 'interfaces-dhcp', nombre: 'Hugo', puesto: 5, gestor: 'interfaces', inicial: 'manual', entrada: 'Hugo se sienta en un puesto compartido; su tarjeta debe recibir una concesión automática.', fija: 'Usa iface enp0s3 inet dhcp y reinicia networking.', auto: 'Usa iface enp0s3 inet dhcp y reinicia networking.', guias: { 'cat /etc/network/interfaces': 'Aquí se define la interfaz.' }, orden: ['auto'], final: 'ifupdown configura la tarjeta mediante DHCP.' },
  ];

  const casos = familias.map((f) => ({
    ...f, so: 'debian', id: f.id, sistema: 'Debian 13 · Ethernet', prompt: f.id + '@debian:~$ ',
    cabecera: 'Debian 13 · enp0s3 · Banco de prácticas',
    inicio: f.entrada, detalle: 'Te dejo la ficha junto al teclado. Si guardas algún cambio, comprueba también qué está usando la tarjeta.',
    ayuda: '«Empieza mirando qué gestiona enp0s3. La ficha solo te dice cómo tiene que quedar.»',
    charla: [['¿Qué hay que conservar?', 'La tarjeta es enp0s3. En esta máquina solo hay un gestor a cargo de ella.']],
    desenlace: 'Vale, ya puedo entrar en la página del taller. Déjame la ficha aquí, que mañana volvemos a usarla.',
    resumen: f.final,
    guia: { ordenes: { ...f.guias, 'ip route': 'Enseña la ruta predeterminada y por qué interfaz sale.', 'dig taller.test': 'Comprueba que el DNS del banco devuelve una dirección.', reboot: 'Vuelve a arrancar con la configuración guardada.' } },
    pasos: f.orden.map((modo, i) => {
      const reinicio = i === f.orden.length - 1;
      return {
        id: 'red-' + (i + 1), titulo: modo === 'manual' ? 'Puesto con IP fija' : 'Puesto con DHCP',
        pregunta: modo === 'manual' ? 'Deja este puesto con la IPv4 de la ficha.' : 'Haz que la tarjeta obtenga su IPv4 y DNS por DHCP.',
        ficha: (modo === 'manual' ? datos : 'Ficha IPv4 · Dirección y DNS automáticos') +
          (reinicio ? '\nAntes de entregar, reinicia y verifica la red otra vez.' : ''),
        pista: (modo === 'manual' ? f.fija : f.auto) + (reinicio ? ' Cuando funcione, reinicia el equipo y repite las pruebas.' : ''),
        laboratorio: { modo, reinicio },
      };
    }),
  }));
  registrarNivel({
    id: 'taller', numero: '02', nombre: 'Taller de redes', practica: 'PRÁCTICA 6 · CONFIGURACIÓN IPv4',
    inicio: 555, repasoDesde: 630, fin: 645,
    bienvenida: '«Dejad cada banco listo para la próxima clase. El aviso de conectado no me basta: quiero una prueba.»',
    despedida: 'El profe guarda las fichas. Las tres máquinas siguen en red y mañana se pueden volver a usar.',
    aprendizaje: 'Has configurado IP estática y dinámica con tres gestores y has comprobado qué quedó activo después de guardar y aplicar.',
    casos, laboratorio: redTaller,
    recursos: {
      rack: { titulo: 'Refrigeración', texto: 'Los ventiladores mantienen el aire en movimiento. Los pilotos de cada banco indican si responde el DNS.' },
      board: { titulo: 'Armario de comunicaciones', texto: 'Naranja · Inés\nVerde · Dani\nVioleta · Vega\n\nCada cable va a un banco independiente. El portal del taller es taller.test.' },
    },
    repaso: [
      ['¿Qué miras para ver qué archivo de systemd-networkd está aplicado en enp0s3?',
        ['networkctl status enp0s3', 'ip -br addr', 'systemctl is-active systemd-networkd'], 0,
        'networkctl status identifica el archivo de la interfaz. Que el servicio esté en marcha no te dice cuál se aplicó.'],
      ['Tras volver a DHCP, la dirección es la misma. ¿Qué prueba te sirve?',
        ['El mismo número de IP', 'El método activo y la concesión o la ruta DHCP', 'Que se encendió el monitor'], 1,
        'El servidor puede entregar la misma IP. Comprueba el método activo o la información de la concesión.'],
      ['Guardaste una IP fija, pero el equipo sigue con la de antes. ¿Qué haces primero?',
        ['Cambiar de cable', 'Copiar el DNS de otro equipo', 'Comprobar el gestor y la configuración efectiva'], 2,
        'Un archivo o perfil guardado puede estar pendiente de aplicar o no ser el que usa la interfaz.'],
    ],
  });
}
