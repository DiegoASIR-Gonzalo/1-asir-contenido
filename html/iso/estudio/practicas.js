/* Cada práctica comienza en un escenario propio, también al abrirla desde el selector. */
const ESTUDIO_HOST = '192.0.2.10';
const ESTUDIO_DESTINO = 'alumno@' + ESTUDIO_HOST;
const ESTUDIO_HUELLA = 'SHA256:oj1RCN2tm3hTjjEo7MRENA9Uubr3zsSSh8rco6giD1g';
const ESTUDIO_UUID = '5424829f-d09e-4fcd-b8e4-8add360d35ec';

const ESTUDIO_TEMAS = [
  {
    id: 'awk', nombre: 'awk', icono: 'terminal', descripcion: 'Extrae campos, selecciona registros y construye informes.',
    lecciones: [
      LECTURAS_ESTUDIO.reglas,
      {
        titulo: 'Leer una cuenta por campos', paginas: 'awk · págs. 2–6',
        texto: 'Cada línea de /etc/passwd describe una cuenta. awk lee una línea cada vez y la divide en campos. Aquí el separador es el carácter de dos puntos. El primer campo guarda el nombre, el tercero el UID y el séptimo la shell.',
        ejemplos: [
          ['cat /etc/passwd', 'Localiza el nombre y la shell de root.'],
          ["awk -F: '{print $1, $7}' /etc/passwd", 'Sin patrón, la acción entre llaves se aplica a todas las líneas. La coma separa los campos de salida con un espacio.'],
          ["awk -F: 'NR==2 {print NF, $NF}' /etc/passwd", 'NR cuenta registros y NF cuenta campos. $NF lee el último campo de la línea elegida.']
        ],
        reto: 'Muestra el nombre y el directorio personal de cada cuenta. El directorio ocupa el sexto campo.',
        solucion: "awk -F: '{print $1, $6}' /etc/passwd",
        respuesta: 'En la fila de usuario2 deben aparecer usuario2 y /home/usuario2.'
      },
      LECTURAS_ESTUDIO.patrones,
      {
        titulo: 'Seleccionar registros', paginas: 'awk · págs. 5–8 y 13–15',
        texto: 'Un patrón decide qué registros llegan a la acción. Puedes comparar un número o buscar texto con una expresión regular. Cuando escribes solo el patrón, awk imprime las líneas seleccionadas completas.',
        ejemplos: [
          ["awk '/^root:/' /etc/passwd", 'El ancla ^ exige que root aparezca al principio. Equivale aquí a seleccionar esa línea con sed -n.'],
          ["awk -F: '$3 >= 1000 && $7 ~ /bash$/ {print $1}' /etc/passwd", 'Ambas condiciones deben cumplirse. El signo $ de la expresión regular marca el final de la shell.'],
          ["awk -v fila=3 'NR==fila' /etc/passwd", 'La opción -v asigna un valor antes de empezar. Cambia el número para consultar otra línea.']
        ],
        reto: 'Imprime las líneas segunda y tercera, ambas incluidas, con un único patrón de rango.',
        solucion: "awk 'NR==2,NR==3' /etc/passwd", respuesta: 'El rango incluye las cuentas usuario y usuario2.'
      },
      LECTURAS_ESTUDIO.salida,
      {
        titulo: 'Preparar un informe', paginas: 'awk · págs. 8–12 y 15',
        texto: 'BEGIN se ejecuta una vez antes de la primera línea. Las reglas ordinarias recorren los registros y END se ejecuta al terminar. Puedes contar solo las coincidencias con una variable o consultar el número total de registros con NR.',
        ejemplos: [
          [`awk -F: 'BEGIN {OFS=" | "; print "CUENTA", "UID"} {print $1, $3} END {print "Filas", NR}' /etc/passwd`, 'OFS fija el separador que print coloca entre argumentos. Observa que la cabecera no cuenta como registro leído.'],
          [`awk -F: '$3 >= 1000 {n++} END {print "Cuentas:", n+0}' /etc/passwd`, 'n aumenta únicamente en las cuentas seleccionadas. Sumar cero da un resultado numérico incluso sin coincidencias.'],
          [`awk -F: '{printf "%-12s %5d\\n", $1, $3}' /etc/passwd`, 'printf alinea el nombre a la izquierda y el UID a la derecha. El salto de línea forma parte del formato.']
        ],
        reto: 'Cuenta las cuentas cuya shell termina en nologin.',
        solucion: "awk -F: '$7 ~ /nologin$/ {n++} END {print n+0}' /etc/passwd", respuesta: 'El resultado es 1. La cuenta que coincide es www-data.'
      },
      LECTURAS_ESTUDIO.flujo,
      {
        titulo: 'Reutilizar un programa', paginas: 'awk · págs. 6 y 9–12',
        texto: 'En ventas.csv cada fila contiene un producto, una categoría y un importe. La primera fila es la cabecera. Un programa guardado en un fichero .awk permite repetir el cálculo sobre otro listado con la opción -f.',
        ejemplos: [
          ['cat ventas.csv', 'Comprueba el orden de las columnas antes de sumar.'],
          ['cat total.awk', 'La regla NR > 1 salta la cabecera. La acción acumula el tercer campo y END imprime el resultado.'],
          ['awk -F, -f total.awk ventas.csv', 'Las cuatro ventas suman 420. El separador de entrada se indica al invocar el programa.']
        ],
        reto: 'Calcula solo el importe de las ventas de la categoría pantallas.',
        solucion: `awk -F, '$2 == "pantallas" {suma += $3} END {print suma}' ventas.csv`, respuesta: 'Los dos monitores suman 380.'
      }
    ]
  },
  {
    id: 'ssh', nombre: 'ssh', icono: 'llave', descripcion: 'Verifica un servidor y accede con tu propia clave.',
    lecciones: [
      LECTURAS_ESTUDIO.confianza,
      {
        titulo: 'Verificar el primer acceso', paginas: 'ssh · págs. 1–2',
        texto: 'Vas a entrar como alumno en el servidor aula. Su administrador te ha entregado por otro canal la huella ' + ESTUDIO_HUELLA + '. Compárala antes de responder yes. El cliente guardará la clave del servidor en ~/.ssh/known_hosts. La contraseña del aula se introduce automáticamente en esta simulación.',
        ejemplos: [
          ['ssh ' + ESTUDIO_DESTINO, 'Inicia la conexión desde el cliente y lee la huella presentada.'],
          ['yes', 'Acepta si la huella coincide. El prompt pasará a alumno@aula. También puedes responder no y volver a empezar.'],
          ['hostname', 'Comprueba en qué equipo estás.'],
          ['exit', 'Cierra la sesión remota y regresa al cliente.'],
          ['ssh-keygen -l -F ' + ESTUDIO_HOST + ' -f ~/.ssh/known_hosts', 'Busca la huella guardada para este servidor.']
        ],
        reto: 'Vuelve a conectarte. ¿Qué pregunta ha desaparecido y por qué?',
        solucion: 'ssh ' + ESTUDIO_DESTINO, respuesta: 'El cliente reconoce la clave guardada. Si en un equipo real la huella cambia, confirma el cambio con el administrador antes de actualizar known_hosts.'
      },
      LECTURAS_ESTUDIO.identidades,
      {
        titulo: 'Autorizar una clave pública', paginas: 'ssh · págs. 2 y 4–6', escenario: 'claves',
        texto: 'El cliente ya conoce al servidor. Crea un par Ed25519 llamado aula. La clave privada permanece en el cliente, con permisos 600. El fichero .pub se añade a ~/.ssh/authorized_keys de alumno en el servidor. El simulador responde a las peticiones de contraseña y frase de paso con datos de práctica.',
        ejemplos: [
          ['ssh-keygen -t ed25519 -f ~/.ssh/aula', 'Genera el par local. La frase de paso protege la clave privada en disco.'],
          ['cat ~/.ssh/aula.pub', 'Esta es la parte que puedes entregar al administrador.'],
          ['ssh-copy-id -i ~/.ssh/aula.pub ' + ESTUDIO_DESTINO, 'Autoriza la clave usando el acceso inicial con contraseña.'],
          ['ssh -i ~/.ssh/aula ' + ESTUDIO_DESTINO + ' whoami', 'El cliente usa la clave privada para demostrar su identidad. Una orden remota devuelve el control al cliente al terminar.']
        ],
        reto: 'Comprueba qué clave ha quedado autorizada para alumno en el equipo remoto.',
        solucion: 'ssh -i ~/.ssh/aula ' + ESTUDIO_DESTINO + " 'cat ~/.ssh/authorized_keys'", respuesta: 'Debe aparecer la misma clave pública que viste con cat en el cliente.'
      },
      LECTURAS_ESTUDIO.remoto,
      {
        titulo: 'Usar el agente y ejecutar órdenes', paginas: 'ssh · págs. 2–3 y 6', escenario: 'agente',
        texto: 'Partes de una clave protegida y ya autorizada. ssh-agent inicia un proceso que mantiene identidades disponibles durante la sesión. ssh-add desbloquea la clave una vez. Después puedes lanzar varias consultas sin volver a introducir la frase de paso.',
        ejemplos: [
          ['ssh-agent /bin/bash', 'Abre una shell local con acceso a un agente nuevo.'],
          ['ssh-add ~/.ssh/aula', 'Carga la identidad en el agente. La frase de paso se simula.'],
          ['ssh-add -l', 'Comprueba la huella de la identidad cargada.'],
          ['ssh ' + ESTUDIO_DESTINO + " 'hostname; whoami'", 'Las comillas hacen que ambas órdenes se ejecuten en aula. Para un programa interactivo puedes solicitar una terminal con ssh -t.']
        ],
        reto: 'Consulta el tiempo de actividad del servidor y comprueba que el prompt sigue siendo local.',
        solucion: 'ssh ' + ESTUDIO_DESTINO + ' uptime', respuesta: 'La salida incluye el tiempo encendido y la carga media del servidor.'
      }
    ]
  },
  {
    id: 'fs', nombre: 'Sistemas de Ficheros', icono: 'disco', descripcion: 'Explora inodos, prepara un volumen y comprueba sus montajes.',
    lecciones: [
      LECTURAS_ESTUDIO.inodos,
      LECTURAS_ESTUDIO.estructura,
      LECTURAS_ESTUDIO.ocupacion,
      {
        titulo: 'Medir bloques e inodos', paginas: 'Sistema de Ficheros · págs. 1–10 y 68–71',
        texto: 'nota.txt contiene un byte en un volumen ext4 con bloques de 4096 bytes. El directorio relaciona el nombre con un inodo. Ese inodo guarda el tamaño, los permisos y las referencias a los datos. El espacio asignado puede superar el tamaño del contenido.',
        ejemplos: [
          ['stat nota.txt', 'Observa el inodo y el tamaño. Los 8 bloques de la salida de stat se cuentan en unidades de 512 bytes.'],
          ['du -h nota.txt', 'El fichero ocupa un bloque del sistema de ficheros, es decir, 4 KiB.'],
          ['df -Th', 'Consulta el tipo y el espacio disponible de los volúmenes montados.'],
          ['df -i', 'Cambia la unidad de medida a inodos. Cada fichero nuevo necesita uno aunque sea diminuto.']
        ],
        reto: '¿Cuánto espacio del último bloque queda sin usar en este fichero?',
        respuesta: 'Quedan 4095 bytes. El bloque asignado tiene 4096 y el contenido ocupa uno.'
      },
      LECTURAS_ESTUDIO.formato,
      LECTURAS_ESTUDIO.identificar,
      {
        titulo: 'Crear y montar un volumen', paginas: 'Sistema de Ficheros · págs. 19–38', escenario: 'vacio',
        texto: 'La partición virtual /dev/vdb1 está vacía y /mnt/datos ya existe. Formatear crea las estructuras de ext4 y sustituye los datos anteriores. Montar enlaza ese volumen con un directorio para poder acceder a su contenido.',
        ejemplos: [
          ['lsblk -f', 'Comprueba qué partición está vacía. La partición vda1 contiene la raíz del sistema.'],
          ['sudo mkfs.ext4 -L Datos /dev/vdb1', 'Crea ext4 con la etiqueta Datos. El sistema de ficheros recibe su propio UUID.'],
          ['blkid /dev/vdb1', 'Lee la etiqueta, el UUID y el tipo antes del montaje.'],
          ['sudo mount -L Datos /mnt/datos', 'Monta por etiqueta. También puedes identificar este volumen por el UUID que muestra blkid.'],
          ['findmnt /mnt/datos', 'Verifica el dispositivo, la ruta y las opciones de montaje.']
        ],
        reto: 'Desmonta el volumen y vuelve a ejecutar lsblk -f. ¿Qué campos se conservan?',
        solucion: 'sudo umount /mnt/datos', respuesta: 'Desaparece el punto de montaje. El tipo, la etiqueta y el UUID permanecen en el volumen.'
      },
      LECTURAS_ESTUDIO.montajes,
      LECTURAS_ESTUDIO.comprobar,
      {
        titulo: 'Interpretar fstab y comprobar ext4', paginas: 'Sistema de Ficheros · págs. 38–39 y 47–57', escenario: 'fstab',
        texto: 'El volumen Datos ya tiene ext4 y está desmontado. Su entrada en /etc/fstab contiene seis campos. Indican origen, punto de montaje, tipo, opciones, uso por dump y orden de comprobación. El UUID identifica el sistema de ficheros aunque cambie el nombre del dispositivo.',
        ejemplos: [
          ['cat /etc/fstab', 'En la fila de Datos, defaults aplica las opciones habituales, 0 desactiva dump y 2 deja la comprobación para después de la raíz.'],
          ['sudo mount -a', 'Aplica las entradas de fstab aptas para montaje automático.'],
          ['sudo mount -o remount,ro /mnt/datos', 'Cambia el montaje a solo lectura. Comprueba la opción ro con findmnt.'],
          ['findmnt /mnt/datos', 'Lee las opciones efectivas del montaje.'],
          ['sudo umount /mnt/datos', 'Deja el volumen fuera de uso antes de comprobar su integridad.'],
          ['sudo e2fsck -fn /dev/vdb1', 'Fuerza la comprobación y contesta que no a las reparaciones. El volumen de práctica está limpio.']
        ],
        reto: 'Monta Datos indicando solo el directorio. ¿De dónde obtiene mount el origen y el tipo?',
        solucion: 'sudo mount /mnt/datos', respuesta: 'mount consulta la fila de /mnt/datos en /etc/fstab. findmnt confirma el montaje.'
      },
      LECTURAS_ESTUDIO.memoria,
      LECTURAS_ESTUDIO.compresion,
      {
        titulo: 'Distinguir tmpfs e intercambio', paginas: 'Sistema de Ficheros · págs. 44–45 y 58–67', escenario: 'memoria',
        texto: 'tmpfs ofrece un directorio temporal respaldado por memoria y admite un límite de tamaño. Sus ficheros desaparecen al desmontarlo. La swap aloja páginas de memoria que el kernel desplaza. zram puede proporcionar swap en RAM comprimida y zswap actúa como caché comprimida delante de la swap.',
        ejemplos: [
          ['sudo mount -t tmpfs -o size=64m tmpfs /mnt/ram', 'Crea un montaje temporal con un máximo de 64 MiB. El límite no reserva toda esa memoria al montar.'],
          ['df -Th', 'Busca /mnt/ram entre los sistemas de ficheros montados.'],
          ['swapon --show', 'Consulta el área de intercambio activa, su prioridad y su ocupación.'],
          ['free -h', 'Compara la memoria disponible con el intercambio utilizado.']
        ],
        reto: 'Desmonta /mnt/ram. Comprueba con df -Th y swapon --show cuál de los dos recursos ha desaparecido.',
        solucion: 'sudo umount /mnt/ram', respuesta: 'Desaparece tmpfs del listado de montajes. La swap continúa activa.'
      }
    ]
  }
];
