'use strict';

{
  const casos = [
    {
      id: 'entrega',
      so: 'windows',
      ayuda: '«Pregúntale qué cambió ayer.»',
      saludo: '¡Has salvado a Marcos! ',
      cabecera: 'Windows PowerShell · Ethernet',
      puesto: 0,
      nombre: 'Lucía',
      sistema: 'Windows 11 · PowerShell',
      guia: {
        ordenes: {
          'ipconfig /all': 'Enseña la IP, la puerta de enlace y el DNS configurado.',
          'ping 192.168.1.1': 'Comprueba si el router del aula responde.',
          'ping 1.1.1.1': 'Comprueba si llega a una dirección de fuera del aula sin usar DNS.',
          'nslookup aula.test': 'Pide al DNS la IP de aula.test. Repite la consulta tras cambiar el DNS y comprueba que la web abre.',
        },
      },
      defensa: {
        pregunta: '¿Qué prueba te confirmó que el PC podía llegar al router?',
        pruebas: ['config', 'lan', 'dns'],
        correcta: 'lan',
        acierto: 'Eso es. El router contestó al ping. Ya sabes que el equipo puede llegar hasta él.',
        fallo: 'Busca una respuesta que venga del propio router. Ver su dirección escrita en la configuración no basta.',
      },
      prompt: 'PS C:\\Aula> ',
      inicio:
        'Tengo la práctica lista, pero aula.test no abre en mi ordenador. ¿Me ayudas a entrar para entregarla?',
      charla: [
        [
          '¿Desde cuándo?',
          'Desde ayer, justo después de la práctica de configuración manual. Dejé un par de números puestos…',
        ],
        [
          '¿Le pasa a alguien más?',
          'A Nora le carga. Está al lado de la ventana, con la sudadera roja. Podemos comparar su equipo con el mío.',
        ],
        [
          '¿Qué error sale?',
          '«No se ha podido encontrar la dirección IP del servidor». He actualizado tantas veces que voy a gastar el F5.',
        ],
      ],
      detalle:
        'Comprueba si mi PC llega al router y a Internet. Luego mira si el DNS encuentra la dirección de aula.test.',
      desenlace:
        '¡Entregada! Mira, hasta tengo el justificante. Ahora sí que puedo cerrar las diecisiete pestañas que tenía abiertas.',
      resumen:
        'Lucía entregó la práctica. Su equipo llegaba al router y a una IP externa. Al cambiar de DNS, el PC obtuvo la IP de aula.test y pudo abrir la web.',
      pasos: [
        {
          id: 'conexion',
          titulo: '¿Por qué no abre aula.test?',
          pruebas: [
            [
              'config',
              'Consulta la configuración completa de Ethernet.',
              'Necesitamos la puerta de enlace y el DNS. Prueba ipconfig con la opción de mostrar todo.',
              'ipconfig /all',
              'Ethernet tiene IP. El DNS configurado es 192.168.1.2.',
            ],
            [
              'lan',
              'Comprueba si responde la puerta de enlace.',
              'Usa ping con la puerta de enlace de Ethernet, 192.168.1.1.',
              'ping 192.168.1.1',
              'El router del aula responde.',
            ],
            [
              'wan',
              'Prueba si llegas a la IP externa 1.1.1.1.',
              'Usa ping sin depender de un nombre.',
              'ping 1.1.1.1',
              '1.1.1.1 responde. Eso no prueba que la web funcione.',
            ],
            [
              'dns',
              'Consulta qué IP devuelve el servidor DNS para aula.test.',
              'Usa nslookup seguido de aula.test, sin https://. El tiempo de espera también es una pista.',
              'nslookup aula.test',
              'El DNS 192.168.1.2 no responde a la consulta.',
            ],
          ],
        },
        {
          id: 'comparar',
          titulo: 'Dos puestos, una diferencia',
          comparar: 'nora',
          accion: 'Comparar con el PC de Nora',
          voz: 'Nora acaba de subir la suya. ¿Miramos qué tiene puesto ella?',
          pregunta: 'A Nora sí le abre la página. ¿Qué servidor DNS usa su equipo?',
          pista:
            'En el PC de Nora, busca «DNS preferido». Compáralo con 192.168.1.2, el de Lucía.',
        },
        {
          id: 'diagnostico',
          titulo: 'El diagnóstico',
          pregunta: 'El DNS de Lucía (192.168.1.2) no responde. El de Nora (192.168.1.10) sí. ¿Qué cambiarías en el PC de Lucía?',
          pista: 'La puerta de enlace responde. Fíjate en el servidor que traduce los nombres.',
          opciones: [
            'Sustituir el DNS por el del aula',
            'Copiar también la IP de Nora',
            'Cambiar la puerta de enlace',
          ],
          ok: 0,
          fallos: [
            '',
            'Dos equipos con la misma IP tendrían un conflicto. Conserva la dirección propia.',
            'La puerta de enlace ya funciona. El PC llega al router y a 1.1.1.1.',
          ],
        },
        {
          id: 'dns',
          titulo: 'Servidor DNS preferido',
          repara: true,
          panel: {
            titulo: 'Propiedades de Ethernet · IPv4',
            texto:
              'IP automática     192.168.1.24/24\nPuerta de enlace  192.168.1.1\nDNS manual        192.168.1.2',
          },
          pregunta: 'Conserva la IP y la puerta de enlace. ¿Qué DNS debe usar Lucía?',
          pista: 'Copia solo el servidor DNS que viste en el puesto de Nora.',
          opciones: [
            '192.168.1.1   ·   Router',
            '192.168.1.10   ·   DNS del aula',
            '192.168.1.2   ·   Valor anterior',
          ],
          ok: 1,
          fallos: [
            'En esta red el router no ofrece DNS. Busca el servidor de Nora.',
            '',
            'Ese es el servidor que no responde.',
          ],
          cambio: 'DNS preferido actualizado a 192.168.1.10. Falta comprobarlo.',
        },
        {
          id: 'verificar',
          titulo: 'Volver a probar',
          voz: '¿Ya puedo darle a actualizar o te dejo el teclado un minuto más?',
          pruebas: [
            [
              'resuelve',
              'Repite la consulta DNS de aula.test con la nueva configuración.',
              'Pulsa ↑ hasta recuperar nslookup aula.test. Ahora debería aparecer la IP de la web.',
              'nslookup aula.test',
              'El DNS del aula devuelve 192.168.1.80 para aula.test.',
            ],
          ],
        },
        {
          id: 'entregar',
          titulo: 'La entrega',
          web: {
            abrir: 'Abrir aula.test en el navegador',
            titulo: '✓  aula.test   /   Aula virtual',
            ruta: '1.º ASIR   ›   Redes   ›   Entregas',
            sesion: 'Sesión de Lucía',
            tarea: 'Práctica 6 · Comandos de supervisión de redes',
            estado: '✓ Página cargada   ·   Practica6.pdf listo para enviar',
            accion: 'Entregar la práctica',
            mensaje: 'El navegador abre el aula virtual. Práctica entregada.',
          },
          pregunta: 'Abre aula.test en el navegador de Lucía y comprueba si puede entregar la práctica.',
          pista: 'Resolver el nombre no garantiza que la web abra. Compruébalo en el navegador.',
        },
      ],
    },
    {
      id: 'debian',
      so: 'debian',
      ayuda: '«Pregúntale qué le dice el escritorio.»',
      saludo: '¡Lucía ya ha entregado! ',
      cabecera: 'Debian GNU/Linux 13 · enp0s3',
      puesto: 3,
      nombre: 'Marcos',
      sistema: 'Debian 13 · VirtualBox',
      guia: {
        ordenes: {
          'ip -br addr': 'Muestra un listado corto de las tarjetas y sus IP.',
          'systemctl is-active NetworkManager': 'Dice si NetworkManager está en marcha.',
          'nmcli device status': 'Dice qué tarjetas gestiona NetworkManager y qué perfil usa cada una.',
          'cat /etc/network/interfaces': 'Lee el fichero donde ifupdown tiene apuntadas sus tarjetas.',
          'sudo nano /etc/network/interfaces': 'Abre el fichero para editarlo con permisos de administrador en la máquina del juego.',
          'ip -br addr show enp0s3': 'Vuelve a mirar la IP tras reiniciar, solo en la tarjeta de Marcos.',
        },
      },
      defensa: {
        pregunta: '¿Qué prueba te dijo que NetworkManager dejaba la tarjeta sin gestionar?',
        pruebas: ['ip', 'servicio', 'estado'],
        correcta: 'estado',
        acierto: 'Eso es. NetworkManager muestra «sin gestión» en la fila de la tarjeta.',
        fallo: 'Tener IP o ver que el servicio está activo solo da una parte de la historia. Busca el estado de la tarjeta en NetworkManager.',
      },
      prompt: 'marcos@debian:~$ ',
      inicio:
        'Tengo Internet en Debian, pero la tarjeta aparece «sin gestión». ¿Me ayudas a configurarla desde el escritorio?',
      charla: [
        [
          '¿Qué has cambiado?',
          'El adaptador puente de VirtualBox. Antes tenía una IP que empezaba por 169.254. Ahora tengo una del aula.',
        ],
        [
          '¿Qué dice el escritorio?',
          '«Sin gestión». Hasta he comprobado que estoy dentro de Debian y no en el equipo de fuera.',
        ],
        [
          '¿Cómo configuraste Debian?',
          'Durante la instalación puse la red por DHCP. Luego instalé el escritorio. ¿Y si la tarjeta ya la lleva otro programa?',
        ],
      ],
      detalle:
        'Averigua qué programa configura enp0s3. Quiero que NetworkManager use el perfil Aula DHCP y seguir teniendo conexión al reiniciar.',
      desenlace:
        '¡Ya puedo cambiar la red desde el escritorio! Sigue la misma IP, pero ahora sí sale Aula DHCP. Menos mal que no tocamos otra vez el puente.',
      resumen:
        'Marcos recuperó el control desde el escritorio. En esta VM, ifupdown tenía definida enp0s3. Ahora NetworkManager la gestiona con el perfil Aula DHCP.',
      pasos: [
        {
          id: 'interfaz',
          titulo: '¿Qué programa gestiona enp0s3?',
          pruebas: [
            [
              'ip',
              'Identifica la interfaz con una IPv4 del aula.',
              'La orden ip muestra direcciones con addr. La opción -br las resume.',
              'ip -br addr',
              'enp0s3 está UP y tiene 192.168.1.43/24.',
            ],
            [
              'servicio',
              'Averigua si NetworkManager está activo.',
              'Pregunta a systemctl por el estado del servicio. Respeta las mayúsculas.',
              'systemctl is-active NetworkManager',
              'NetworkManager está activo.',
            ],
            [
              'estado',
              'Comprueba si NetworkManager gestiona la tarjeta enp0s3.',
              'Usa nmcli device status. Busca enp0s3 y fíjate en la columna STATE.',
              'nmcli device status',
              'NetworkManager muestra enp0s3 sin gestión.',
            ],
          ],
        },
        {
          id: 'gestor',
          titulo: 'El gestor de red',
          voz: 'Pero si pone «active» aquí arriba… ¿cómo va a estar sin gestión?',
          pregunta: '¿Cómo le explicarías a Marcos que la interfaz tiene IP y figura sin gestión?',
          pista: '«active» indica que NetworkManager está en marcha. Mira qué dice nmcli sobre enp0s3 en concreto.',
          opciones: [
            'NetworkManager está apagado',
            'La tarjeta no tiene enlace',
            'NetworkManager ve la interfaz, pero no la configura',
          ],
          ok: 2,
          fallos: ['El servicio devolvió active.', 'La tarjeta está UP y Marcos puede navegar.', ''],
        },
        {
          id: 'leer',
          titulo: 'Leer antes de editar',
          voz: '¿Y si la configura ifupdown? Es otra herramienta de red de Debian. Guarda la configuración en /etc/network/interfaces.',
          pruebas: [
            [
              'fichero',
              'Lee ese fichero y busca la interfaz de Marcos.',
              'Usa cat para leer /etc/network/interfaces. Busca la declaración de enp0s3.',
              'cat /etc/network/interfaces',
              'ifupdown configura enp0s3 por DHCP. En esta máquina, managed=false hace que NetworkManager ignore las interfaces de ese fichero.',
            ],
          ],
        },
        {
          id: 'abrir',
          titulo: 'Una copia de prácticas',
          pruebas: [
            [
              'nano',
              'Abre ese fichero con Nano como administrador.',
              'El perfil Aula DHCP ya está preparado. Usa sudo antes de nano y escribe la ruta completa.',
              'sudo nano /etc/network/interfaces',
              'Copia abierta en Nano. El original se conserva.',
            ],
          ],
        },
        {
          id: 'editar',
          titulo: 'Nano · /etc/network/interfaces',
          editor: 'GNU nano    /etc/network/interfaces',
          pregunta:
            'En esta máquina, NetworkManager ignora las tarjetas de este archivo. ¿Qué líneas comentarías para que pueda gestionar enp0s3?',
          opciones: [
            'auto lo\niface lo inet loopback',
            'allow-hotplug enp0s3\niface enp0s3 inet dhcp',
            'source /etc/network/interfaces.d/*',
          ],
          ok: 1,
          pista: 'Busca las dos líneas de enp0s3. Con # al principio de cada línea, ifupdown dejará de leerlas.',
          fallos: [
            'lo es el bucle local. No es la tarjeta Ethernet.',
            '',
            'Esa línea carga otros ficheros. La definición de enp0s3 está aquí.',
          ],
        },
        {
          id: 'guardar',
          titulo: 'Nano · Guardar los cambios',
          aplicar: {
            titulo: 'GNU nano    /etc/network/interfaces',
            contenido: terminalAula.archivo(true),
            accion: 'Guardar y reiniciar la VM',
            mensaje: 'VM reiniciada. Comprueba el perfil y la dirección de la tarjeta.',
          },
          repara: true,
          pregunta:
            'Marcos ha guardado su trabajo. Aplica la copia editada reiniciando la máquina virtual de prácticas.',
          pista: 'El perfil Aula DHCP está preparado. Guarda y reinicia esta VM para comprobar el cambio.',
        },
        {
          id: 'verificar',
          titulo: 'Después del reinicio',
          voz: 'Ha vuelto el icono de red. ¿Eso quiere decir que ya está?',
          pruebas: [
            [
              'perfil',
              'Comprueba que enp0s3 usa el perfil Aula DHCP.',
              'Vuelve a consultar los dispositivos con nmcli. Fíjate en la columna CONNECTION.',
              'nmcli device status',
              'enp0s3 está conectada con el perfil Aula DHCP.',
            ],
            [
              'finalip',
              'Comprueba qué IPv4 tiene enp0s3 ahora.',
              'Usa ip -br addr y busca la fila de enp0s3. La IP puede seguir siendo la misma.',
              'ip -br addr show enp0s3',
              'NetworkManager ya gestiona enp0s3 y la tarjeta conserva la IP 192.168.1.43/24.',
            ],
          ],
        },
      ],
    },
  ];
  const repaso = [
    [
      'El ping a 1.1.1.1 responde. ¿Qué sabes con certeza?',
      ['Que el aula virtual funciona', 'Que hay respuesta desde esa IP', 'Que el DNS funciona'],
      1,
      'La prueba usó una dirección numérica. No necesitaba DNS ni abrió una web.',
    ],
    [
      '¿Con qué consultarías directamente el DNS en Windows?',
      ['nslookup aula.test', 'ipconfig', 'ping 127.0.0.1'],
      0,
      'nslookup pregunta al servidor de nombres. ipconfig muestra configuración.',
    ],
    [
      '¿Qué dato confirma que NetworkManager ya gestiona enp0s3?',
      [
        'Que tiene la misma IP',
        'Que el servicio está activo',
        'Que nmcli muestra la tarjeta conectada con Aula DHCP',
      ],
      2,
      'Comprueba el estado y el perfil de la interfaz concreta.',
    ],
  ];

  const recursos = {
    nora: {
      puesto: 2,
      titulo: 'El PC de Nora',
      caso: 'entrega',
      indicio: 'dns-aula',
      dialogo: '«A mí sí me abre. Si vas a comparar, mira el DNS. Mi IP me la quedo yo, ¿eh?»',
      texto:
        'Nora · Ethernet   192.168.1.31/24\nPuerta de enlace   192.168.1.1\nDNS preferido      192.168.1.10',
      nota: 'El DNS de referencia del aula es 192.168.1.10.',
    },
    board: {
      titulo: 'La pizarra',
      caso: 'entrega',
      indicio: 'dns-aula',
      texto: 'Pizarra · Red del aula\nRouter    192.168.1.1\nDNS       192.168.1.10\nWeb       aula.test',
      nota: 'El DNS de referencia del aula es 192.168.1.10.',
    },
    rack: {
      titulo: 'El switch',
      texto: 'Rack · Los enlaces de los puestos están encendidos. Eso no demuestra que la web funcione.',
    },
  };
  registrarNivel({
    id: 'aula',
    numero: '01',
    nombre: 'Aula de informática',
    bienvenida: '«Ayuda a Lucía a entrar en aula.test y a Marcos a configurar la red desde Debian. Elige por quién empezar.»',
    practica: 'REDES   /   PRÁCTICA 06',
    inicio: 495,
    repasoDesde: 615,
    fin: 630,
    despedida: 'Suena el timbre. Lucía recoge su mochila y Marcos se gira. «¿Bajamos? Esta vez invito yo».',
    aprendizaje:
      'El PC de Lucía llegaba a Internet, pero su DNS fallaba. En el de Marcos, NetworkManager estaba activo y otra herramienta configuraba la tarjeta.',
    simular: terminalAula.simular,
    sugerir: terminalAula.sugerir,
    casos,
    recursos,
    repaso,
  });
}
