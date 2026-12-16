'use strict';

{
  const { ipFija, puerta, dns, rutas } = redTaller;
  const datos = 'Ficha IPv4 · ' + ipFija + ' · Puerta de enlace ' + puerta + ' · DNS ' + dns;
  const familias = [
    {
      id: 'perfil', nombre: 'Inés', puesto: 0, gestor: 'nm', inicial: 'auto',
      entrada: 'Inés prepara el puesto del servidor de copias. «Me han reservado una dirección para que no cambie entre clases. Ahora mismo navego, pero no sé qué perfil está usando mi tarjeta».',
      nota: 'En la pegatina del equipo: “enp0s3 · perfil Puesto”. La ficha del profe reserva esta IPv4 para el servidor.',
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
      entrada: 'Dani trae una torre recién montada para el aula. «No tiene dirección todavía. Quiero que primero se conecte sola y luego dejarla preparada para el servidor».',
      nota: 'En el inventario pone Debian 13 mínimo. La tarjeta enp0s3 no aparece en el escritorio; el banco usa systemd-networkd.',
      fija: 'Prepara el archivo estático y aparta el de DHCP como .bak. Si los dos coinciden, se aplica el primero por nombre.',
      auto: 'En [Match] escribe Name=enp0s3. En [Network], pon DHCP=ipv4. Guarda el archivo con extensión .network y recarga.',
      guias: {
        'networkctl status enp0s3': 'Enseña qué archivo .network se está usando y qué dirección tiene la interfaz.',
        'networkctl reload': 'Vuelve a cargar los archivos .network del puesto.',
      },
      orden: ['auto'],
      final: 'En este puesto aplicaste archivos .network. Para cambiar de método comprobaste cuál coincidía primero y recuperaste la copia de DHCP.',
    },
    {
      id: 'tradicional', nombre: 'Vega', puesto: 2, gestor: 'interfaces', inicial: 'ajena',
      entrada: 'Vega acaba de mover un PC desde el aula vecina. «Aquí usamos otra red. Primero quiero que coja la configuración del router y después fijamos la del banco».',
      nota: 'La hoja de traslado anota la antigua red 192.168.8.0/24. Busca quién lee la configuración de enp0s3 antes de editar.',
      fija: 'En /etc/network/interfaces, cambia el bloque de enp0s3 a inet static y completa address y gateway. Revisa también qué nameserver hay en /etc/resolv.conf.',
      auto: 'En /etc/network/interfaces, busca enp0s3 y cambia su bloque a iface enp0s3 inet dhcp. Aplica la configuración de networking.',
      guias: {
        'cat /etc/network/interfaces': 'Lee el fichero que usa ifupdown para levantar la interfaz.',
        'systemctl restart networking': 'Aplica el fichero de interfaces en este equipo de prácticas.',
      },
      orden: ['manual'],
      final: 'En este puesto cambiaste el bloque de enp0s3 en /etc/network/interfaces. Comprobaste qué método quedó tras volver a arrancar.',
    },
    { id: 'nm-dhcp', nombre: 'Leo', puesto: 1, gestor: 'nm', inicial: 'manual', entrada: 'Leo prepara un portátil para prestarlo en distintos talleres. «Tiene una IP fija de la práctica anterior, pero aquí debe recibir la red automáticamente. Ojo: cambiar a automático no siempre borra lo que quedó guardado».', nota: 'La etiqueta dice “perfil Puesto”. Necesita DHCP, puerta de enlace y DNS entregados por el aula.', fija: 'Pon el perfil en DHCP, limpia direcciones, puerta y DNS manuales, permite el DNS automático y reactiva el perfil.', auto: 'Pon el perfil en DHCP, limpia los valores manuales y reactívalo.', guias: { 'nmcli device status': 'Muestra el perfil activo de la interfaz.', 'nmcli connection show Puesto': 'Inspecciona los valores guardados; método automático no implica campos manuales vacíos.' }, orden: ['auto'], final: 'Leo puede llevar el portátil a otra red: eliminaste los valores residuales del perfil y comprobaste la concesión DHCP.' },
    { id: 'networkd-fija', nombre: 'Amina', puesto: 4, gestor: 'networkd', inicial: 'auto', entrada: 'Amina monta el servidor de archivos del taller. «El router responde, pero el servidor tiene que conservar siempre la misma dirección para que lo encuentren».', nota: 'El responsable reserva la IP de la ficha para este servidor. Comprueba qué archivo .network coincide con enp0s3.', fija: 'Crea el archivo .network con dirección, puerta de enlace y DNS; aparta el archivo DHCP y recarga.', auto: 'Configura DHCP en el archivo .network.', guias: { 'networkctl status enp0s3': 'Identifica el archivo aplicado a la interfaz.', 'networkctl reload': 'Vuelve a leer la configuración guardada.' }, orden: ['manual'], final: 'Amina deja el servidor con una IP fija y verifica qué archivo de systemd-networkd controla la tarjeta.' },
    { id: 'interfaces-dhcp', nombre: 'Hugo', puesto: 5, gestor: 'interfaces', inicial: 'manual', entrada: 'Hugo comparte este equipo en las prácticas. «Cada grupo conecta una red distinta; prefiero que el router nos asigne los datos al llegar».', nota: 'La máquina usa ifupdown. En /etc/network/interfaces busca la stanza de enp0s3; el DNS se comprueba por separado.', fija: 'Usa iface enp0s3 inet dhcp y reinicia networking.', auto: 'Usa iface enp0s3 inet dhcp y reinicia networking.', guias: { 'cat /etc/network/interfaces': 'Lee el fichero que usa ifupdown para levantar la interfaz.', 'cat /etc/resolv.conf': 'Comprueba qué DNS está activo.' }, orden: ['auto'], final: 'Hugo deja la tarjeta en DHCP, comprueba la ruta y confirma que el DNS del aula resuelve el portal.' },
  ];

  const casos = familias.map((f) => ({
    ...f, so: 'debian', id: f.id, sistema: 'Debian 13 · Ethernet', prompt: f.id + '@debian:~$ ',
    cabecera: 'Debian 13 · enp0s3 · Banco de prácticas',
    inicio: f.entrada, detalle: 'Junto al teclado hay una ficha de inventario. Identifica quién gestiona enp0s3 antes de tocar nada; después aplica el cambio y verifica la red activa.',
    ayuda: '«Primero averigua qué gestor controla la tarjeta. Luego compara lo guardado con lo que está activo; la ficha explica el destino, no el camino».',
    charla: [['¿Qué debería mirar primero?', f.nota], ['¿Cómo sé si quedó bien?', 'Que el comando de configuración termine no basta: comprueba método, dirección, ruta y DNS después de aplicarlo.']],
    desenlace: '«Ahora sí: el portal taller.test carga y la ficha queda marcada. Gracias; el siguiente banco también necesita ayuda».',
    resumen: f.final,
    guia: { ordenes: { ...f.guias, 'ip route': 'Enseña la ruta predeterminada y por qué interfaz sale.', 'dig taller.test': 'Comprueba que el DNS del banco devuelve una dirección.', reboot: 'Vuelve a arrancar con la configuración guardada.' } },
    pasos: f.orden.map((modo, i) => {
      const reinicio = i === f.orden.length - 1;
      return {
        id: 'red-' + (i + 1), titulo: modo === 'manual' ? 'Puesto con IP fija' : 'Puesto con DHCP',
        pregunta: modo === 'manual' ? 'Deja este puesto con la IPv4 de la ficha.' : 'Haz que la tarjeta obtenga su IPv4 y DNS por DHCP.',
        ficha: 'ENCARGO · ' + f.nombre + '\n' + f.nota + '\n\n' + (modo === 'manual' ? datos : 'Ficha IPv4 · Dirección y DNS automáticos') +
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
    despedida: 'Al sonar el timbre, el profesor conecta el servidor de Amina al banco. Los seis puestos responden; Leo abre el portal desde el portátil y Hugo confirma el DNS. Guardáis las fichas para que el siguiente grupo pueda repetir la práctica.',
    aprendizaje: 'Has configurado DHCP e IPv4 fija con NetworkManager, systemd-networkd e ifupdown. Has distinguido la configuración guardada de la activa y verificado dirección, ruta y DNS.',
    casos, laboratorio: redTaller, sugerir: redTaller.sugerir,
    recursos: {
      rack: { titulo: 'Refrigeración', texto: 'Los ventiladores mantienen el aire en movimiento. Los pilotos de cada banco indican si responde el DNS.' },
      board: { titulo: 'Armario de comunicaciones', texto: 'Banco 1 · Inés\nBanco 2 · Leo\nBanco 3 · Vega\nBanco 4 · Dani\nBanco 5 · Amina\nBanco 6 · Hugo\n\nCada PC tiene un único gestor a cargo de enp0s3. Averigua cuál antes de editar. Portal: taller.test.' },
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
      ['Cambiaste NetworkManager a DHCP y sigue apareciendo una dirección manual en el perfil. ¿Qué falta?',
        ['Borrar dirección, puerta y DNS manuales, permitir DNS automático y reactivar el perfil', 'Reiniciar el navegador', 'Cambiar el nombre de la tarjeta'], 0,
        'NetworkManager puede conservar los valores manuales aunque cambies el método. Limpia esos campos y vuelve a activar el perfil.'],
      ['¿Qué conjunto de datos corresponde a una configuración fija completa en la práctica?',
        ['IPv4 y prefijo, puerta de enlace y DNS', 'Solo una IPv4', 'Nombre del perfil y nombre del equipo'], 0,
        'La dirección identifica el equipo; la puerta permite salir de la red local y el DNS resuelve nombres como taller.test.'],
    ],
  });
}
