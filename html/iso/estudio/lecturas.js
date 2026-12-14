/* Las lecturas contienen ejemplos resueltos. Los comandos ejecutables están en las prácticas. */
const LECTURAS_ESTUDIO = {
  reglas: {
    titulo: 'Cómo lee awk una línea', paginas: 'awk · págs. 1–8 y 15',
    texto: 'Imagina que te piden la shell de cada alumno. El problema tiene dos partes: decidir qué cuentas te interesan y elegir qué datos mostrar de cada una. Una regla de awk expresa esas dos decisiones en ese orden.',
    apartados: [
      ['Sigue una cuenta de principio a fin', 'Las comillas simples protegen el programa frente a la shell. -F: indica a awk que corte la línea por los dos puntos. En la fila de usuario2, $3 vale 1001. La comparación se cumple y awk ejecuta el bloque entre llaves. print es la sentencia y $1 y $7 son sus argumentos.',
        "awk -F: '$3 >= 1000 {print $1, $7}' /etc/passwd\n\nEntrada   usuario2:x:1001:1001:Usuario:/home/usuario2:/bin/bash\nSalida    usuario2 /bin/bash"],
      ['Qué ocurre con la fila siguiente', 'En la fila de www-data el UID es 33. El patrón resulta falso, así que para esa regla no hay salida. Si hay varias reglas, awk las evalúa en orden sobre la misma fila antes de leer la siguiente. Dentro de una acción puedes separar varias sentencias con punto y coma.'],
      ['Las tres formas de una regla', 'Una acción sola se aplica a todas las filas. Un patrón solo imprime el registro completo ($0) cuando hay coincidencia. Al escribir ambos puedes seleccionar a la vez filas y columnas.',
        "{print $1}                 → el primer campo de cada registro\n/^usuario2:/                   → la línea completa de usuario2\n/^usuario2:/ {print $1, $6}    → usuario2 /home/usuario2   (con -F:)"],
      ['Cómo se entrega el programa', 'Por defecto los espacios y tabuladores separan campos. -F cambia ese criterio, -v fija una variable antes de empezar y -f lee el programa desde un fichero. Los corchetes de un manual señalan argumentos opcionales. En /etc/passwd los siete campos son nombre, marcador de contraseña, UID, GID, descripción, directorio y shell.']
    ]
  },
  patrones: {
    titulo: 'Elegir qué filas pasan', paginas: 'awk · págs. 5–9 y 13–14',
    texto: 'Antes de escribir un filtro, decide si tu pregunta habla de la línea entera, de un campo o de la posición del registro. Dos patrones parecidos pueden devolver cuentas diferentes.',
    apartados: [
      ['Línea entera o campo concreto', 'Con /bash/ la coincidencia puede estar en cualquier parte del registro. Si bash aparece en la descripción de una cuenta, esa línea también pasa. Con $7 ~ /bash$/ solo se examina el final del séptimo campo. !/patrón/ excluye líneas y $7 !~ /nologin$/ excluye coincidencias en ese campo.'],
      ['Combinar condiciones', '== y != comparan igualdad y desigualdad. <, <=, > y >= permiten contrastar magnitudes. && exige ambas condiciones, || admite cualquiera y ! invierte el resultado. Un rango patrón1,patrón2 incluye ambos extremos y todas las líneas intermedias.',
        "NR>=2 && NR<=4      → registros 2, 3 y 4\n/^inicio/,/^fin/    → desde la marca inicial hasta la final"],
      ['Pasar de sed a awk', 'La dirección de sed decide dónde actúa su orden. El patrón de awk toma esa misma decisión. Para ver una quinta línea sirven sed -n \'5p\' y awk \'NR==5\'. En awk, END {print} imprime el último registro de una entrada no vacía, NF>0 omite las líneas sin campos y END {print NR} cuenta registros.'],
      ['Sustituir una vez o en toda la línea', 'sub modifica la primera coincidencia y gsub las modifica todas. Si omites el tercer argumento se modifica $0. Después debes imprimir el registro para ver el resultado.',
        'Entrada:   aula-aula\nsub(/aula/, "lab")   → lab-aula\ngsub(/aula/, "lab")  → lab-lab\nEn sed: s/aula/lab/ y s/aula/lab/g']
    ]
  },
  salida: {
    titulo: 'Del registro al informe', paginas: 'awk · págs. 9–12 y 15',
    texto: 'Piensa en un informe con cabecera, filas y total. BEGIN prepara el formato antes de leer datos. Las reglas ordinarias producen las filas y END puede usar el total acumulado.',
    apartados: [
      ['Qué se cuenta al leer dos ficheros', 'NR cuenta registros desde el inicio del programa. FNR vuelve a 1 al abrir cada fichero y FILENAME identifica el fichero actual. NF cuenta los campos de este registro. Si el primer fichero tenía tres líneas, la primera del segundo tiene NR=4 y FNR=1.',
        "awk 'FNR==1 {print FILENAME, NR, FNR}' a.txt b.txt\na.txt 1 1\nb.txt 4 1"],
      ['Separadores de entrada y salida', 'RS indica dónde termina un registro y FS cómo dividirlo en campos. Por defecto RS es un salto de línea. Con RS vacío se pueden leer párrafos separados por líneas en blanco. En la salida, print inserta OFS donde hay comas y añade ORS al final. Dos expresiones juntas se concatenan.',
        'Si $1 es Ana y $2 es 24, con los separadores iniciales:\nprint $1, $2      → Ana 24\nprint $1 "-" $2   → Ana-24\nprint             → registro completo'],
      ['Dar formato o guardar el resultado', 'printf permite fijar ancho, alineación y precisión. Incluye el salto de línea en el formato cuando lo necesites. Dentro de una acción, > abre un fichero para reemplazar su contenido la primera vez y >> añade al final. Las siguientes filas siguen escribiéndose en el flujo abierto. Una tubería envía la salida a otra orden.',
        '{print $1 > "nombres.txt"}\n{print $1 >> "historico.txt"}\n{print $1 | "sort"}']
    ]
  },
  flujo: {
    titulo: 'Seguir las decisiones de un programa', paginas: 'awk · págs. 5–6 y 9',
    texto: 'Para calcular ventas puedes leer todas las filas, saltarte la cabecera y mantener una suma. Recorrer campos con un bucle y recorrer registros con awk son dos operaciones distintas.',
    apartados: [
      ['Un acumulador que sobrevive a cada fila', 'next abandona el registro actual y pasa al siguiente. En el ejemplo evita sumar el texto de la cabecera. += añade al valor anterior. Tras 25 y 180, suma vale 205. END imprime ese valor cuando se acaba la entrada.',
        'NR==1 {next}\n{suma += $3}\nEND {print suma}'],
      ['Decidir dentro de la acción', 'if prueba una condición y else cubre el caso restante. Puedes producir dos etiquetas distintas aun cuando ambas filas hayan superado el mismo patrón.',
        '{if ($3 >= 100) print $1, "importe alto"; else print $1, "importe bajo"}'],
      ['Recorrer campos y terminar', 'for reúne inicio, condición y avance. while repite mientras la condición sea cierta y requiere actualizar el contador en el cuerpo. Aquí $i lee un campo cuyo número cambia. exit termina la lectura y da paso a END si existe.',
        '{for (i=1; i<=NF; i++) print $i}\n\nLa misma idea con while:\n{i=1; while (i<=NF) {print $i; i++}}']
    ]
  },
  confianza: {
    titulo: 'Quién demuestra su identidad', paginas: 'ssh · págs. 1–2',
    texto: 'Al abrir SSH se resuelven dos preguntas sucesivas. Primero, el cliente comprueba que habla con el servidor previsto. Después, el servidor decide si la persona puede entrar en la cuenta solicitada.',
    apartados: [
      ['El cliente reconoce al servidor', 'La huella es un resumen de la clave pública de host. En la primera conexión compárala con la publicada por el administrador por otro canal. Tras aceptarla, known_hosts permite comprobar las conexiones posteriores. Escribir alumno@servidor selecciona una cuenta remota concreta.',
        'Cliente  →  ~/.ssh/known_hosts             identidad del servidor\nServidor →  ~alumno/.ssh/authorized_keys   claves admitidas para alumno'],
      ['El servidor reconoce al usuario', 'El acceso inicial puede usar la contraseña de la cuenta. Con autenticación por clave, el cliente firma una prueba con su clave privada y el servidor la verifica con la pública autorizada. Cada entrada de authorized_keys autoriza una clave para esa cuenta y las líneas con # son comentarios.'],
      ['Qué hacer con una huella cambiada', 'Una reinstalación, una rotación de claves o una dirección reasignada pueden explicar REMOTE HOST IDENTIFICATION HAS CHANGED. Interrumpe el acceso y confirma la nueva huella por un canal conocido. Una vez verificada, ssh-keygen -R retira la entrada antigua del host y en la siguiente conexión puedes registrar la nueva.',
        'ssh-keygen -l -f ~/.ssh/known_hosts\nssh-keygen -l -F 192.0.2.10 -f ~/.ssh/known_hosts']
    ]
  },
  identidades: {
    titulo: 'La clave privada y su frase de paso', paginas: 'ssh · págs. 2 y 4–6',
    texto: 'La contraseña del servidor valida una cuenta. La frase de paso protege un fichero en el cliente. Cambiar esa frase conserva la misma clave pública, así que el servidor puede seguir reconociéndola.',
    apartados: [
      ['Qué crea ssh-keygen', 'El par se guarda en dos ficheros. Uno contiene la identidad privada, por ejemplo ~/.ssh/aula. El otro, aula.pub, contiene la pública. RSA y Ed25519 son tipos de clave. Si todavía tienes la privada puedes volver a obtener la parte pública.',
        'ssh-keygen -y -f ~/.ssh/aula > ~/.ssh/aula.pub\nssh-keygen -p -f ~/.ssh/aula'],
      ['Permisos e instalación', 'El modo 700 reserva al propietario el acceso a ~/.ssh y 600 le permite leer y escribir la privada. En la pública es habitual 644. ssh-copy-id -i instala la pública en la cuenta de destino. Copiar un .pub con scp solo lo transporta: aún habría que añadirlo a authorized_keys, conservando las entradas existentes. Al conectar, ssh -i selecciona la identidad privada.'],
      ['Cuándo interviene el agente', 'Sin frase de paso, una copia de la privada puede utilizarse directamente. Una privada cifrada necesita desbloquearse para firmar. ssh-add la incorpora a ssh-agent después de pedir la frase, y el agente atiende nuevas peticiones de firma de esa sesión. La práctica simula esas peticiones de contraseña y frase de paso.']
    ]
  },
  remoto: {
    fuente: ['Manual de OpenSSH · ssh(1)', 'https://man.openbsd.org/ssh'],
    titulo: 'Dónde se interpreta una orden', paginas: 'ssh · págs. 2–4 y 6',
    texto: 'El cliente y el servidor tienen shells diferentes. Supón que el cliente se llama puesto y el servidor aula. Para predecir la salida, sigue primero lo que interpreta la shell local y luego lo que llega a la remota.',
    apartados: [
      ['Qué cambia al poner comillas', 'En la primera línea, el punto y coma separa dos órdenes locales y solo la primera invoca SSH. En la segunda, la shell local entrega todo el texto a SSH y la shell remota ejecuta ambas órdenes. Dentro de ese texto, && encadena si hubo éxito y || ejecuta la siguiente orden si hubo un fallo.',
        "ssh alumno@aula hostname; hostname     → aula, después puesto\nssh alumno@aula 'hostname; hostname'   → aula, después aula"],
      ['Script local o fichero ya instalado', 'En el primer caso, el cliente abre informe.sh y envía el contenido por la entrada estándar. bash -s lo interpreta en el servidor. En el segundo, el servidor busca el ejecutable en el directorio remoto. Un bloque con delimitador entre comillas conserva las variables hasta que las interprete la shell remota.',
        "ssh alumno@aula 'bash -s' < informe.sh\nssh alumno@aula ./informe.sh\n\nssh alumno@aula 'sh -s' <<'FIN'\nhostname\necho \"$HOME\"\nFIN"],
      ['Variables, terminal y permisos', 'En ssh alumno@aula \'echo "$HOME"\' se imprime el directorio personal remoto. Las variables locales tampoco viajan automáticamente dentro de comillas simples. Para un editor como nano, -t asigna una pseudoterminal. su y sudo siguen las reglas del servidor y una petición interactiva de contraseña puede requerir esa terminal.',
        "ssh -t alumno@aula nano notas.txt\nssh alumno@aula 'paquete=quota; dpkg -s \"$paquete\"'"]
    ]
  },
  inodos: {
    fuente: ['Documentación del kernel · Direccionamiento de bloques', 'https://docs.kernel.org/filesystems/ext4/ifork.html'],
    titulo: 'Del nombre de un fichero a sus datos', paginas: 'Sistema de Ficheros · págs. 1–13 y 18',
    texto: 'Cuando abres /home/ana/nota, Linux recorre directorios. Cada uno relaciona un nombre con un número de inodo dentro de su sistema de ficheros. Al llegar a nota, el inodo permite localizar los bloques que contienen el texto.',
    apartados: [
      ['Dos nombres pueden llevar al mismo fichero', 'El directorio guarda el nombre. El inodo guarda propietario, grupo, permisos, tamaño, contador de enlaces y referencias a los datos. Un enlace duro añade otro nombre para el mismo inodo. En stat, atime registra el acceso, mtime la modificación del contenido y ctime el cambio de estado del inodo. ls -i permite comparar números de inodo dentro del mismo volumen.'],
      ['Por qué difieren los tamaños', 'Un sector es una unidad del dispositivo. Un bloque es una unidad de asignación del sistema de ficheros. En el modelo de los apuntes, 128 000 ficheros de 400 bytes necesitan al menos un bloque de 4096 bytes cada uno. Los contenidos suman unos 48,83 MiB y los bloques de datos ocupan 500 MiB, antes de contar metadatos.',
        'Un fichero de 400 bytes\nContenido       400 bytes\nBloque usado   4096 bytes\nResto del bloque   3696 bytes'],
      ['Cómo alcanza los datos un inodo', 'Un puntero directo lleva a los datos. El indirecto simple lleva a una tabla de direcciones. El doble recorre dos tablas y el triple, tres. En el modelo didáctico de 10 directos y 256 entradas por tabla, el alcance es 10 + 256 + 256² + 256³ bloques. En ext2/ext3 se usan 12 directos y la capacidad de cada tabla depende del tamaño de bloque. Ext4 puede representar una secuencia contigua con un extent.']
    ]
  },
  estructura: {
    titulo: 'Leer el mapa de un volumen ext', paginas: 'Sistema de Ficheros · págs. 7–9 y 14–18',
    texto: 'Dentro de una partición ext hay bloques de datos y estructuras que permiten encontrarlos y asignarlos. Por eso el espacio disponible para tus ficheros es menor que el tamaño bruto de la partición.',
    apartados: [
      ['Del disco al grupo de bloques', 'La tabla de particiones delimita rangos de sectores. Dentro de un volumen ext, el superbloque describe la geometría y los recuentos generales. Los descriptores localizan los metadatos de cada grupo. Los mapas de bits indican qué bloques e inodos están libres y la tabla de inodos contiene sus registros. Algunos grupos guardan copias de respaldo del superbloque.'],
      ['Interpretar los bloques de las figuras', 'En el volumen ilustrado en las páginas 16–17, los bloques 65–68 contienen los mapas de bloques de cuatro grupos y los 69–72, sus mapas de inodos. El intervalo 73–584 contiene la tabla de inodos del grupo 0. En el grupo 2, una zona se dedica al journal, que registra transacciones para recuperar la coherencia tras una interrupción. Las posiciones dependen del volumen.'],
      ['Qué herramienta responde a cada pregunta', 'stat fichero muestra su inodo y el dispositivo que lo contiene. Los números mayor y menor identifican respectivamente la clase/controlador y la instancia del dispositivo. stat -f fichero describe el volumen, incluidos los bloques libres y los disponibles para el usuario. tune2fs -l resume los parámetros de ext y dumpe2fs permite inspeccionar también la distribución por grupos.',
        'stat nota.txt                → metadatos del fichero\nstat -f nota.txt             → geometría del volumen\ndumpe2fs -h /dev/vdb1       → cabecera del sistema ext']
    ]
  },
  ocupacion: {
    titulo: 'Diagnosticar un disco lleno', paginas: 'Sistema de Ficheros · págs. 3, 6 y 68–72',
    texto: 'Un equipo rechaza un fichero nuevo. Puede faltar espacio para sus datos o faltar un inodo para describirlo. Empieza por averiguar a qué volumen pertenece el directorio afectado.',
    apartados: [
      ['El volumen completo', 'df -Th . identifica el tipo, la capacidad y el punto de montaje correspondiente a la ruta actual. -h usa potencias de 1024 y -H usa unidades decimales. df -i cambia bloques por inodos. Si hay gigabytes libres pero IFree vale cero, borrar un solo fichero grande libera un único inodo.'],
      ['Qué directorio ocupa ese espacio', 'du -sh /home resume el espacio asignado a los ficheros que recorre. Con du -sh /home/* puedes comparar usuarios y -x limita el recorrido a un sistema de ficheros. df contabiliza todo el volumen, incluidos bloques de un fichero borrado que un proceso mantiene abierto. ncdu permite explorar directorios y duf presenta la ocupación de los montajes.'],
      ['Comprobar el inventario', 'lsblk muestra los dispositivos y findmnt los montajes efectivos. blkid lee atributos del volumen. /proc/partitions enumera dispositivos y /proc/filesystems los tipos conocidos por el kernel. Si buscas por tamaño con find, el sufijo b expresa unidades de 512 bytes, mientras que c expresa bytes.',
        'df -Th .   → ¿qué volumen está lleno?\ndf -i .    → ¿quedan inodos libres?\ndu -xsh .  → ¿cuánto ocupan los ficheros bajo esta ruta?']
    ]
  },
  formato: {
    titulo: 'Qué crea el formateo', paginas: 'Sistema de Ficheros · págs. 19–27',
    texto: 'Un disco, una partición y un sistema de ficheros son tres objetos diferentes. Una tabla GPT o MBR delimita particiones. Dentro de una partición se puede crear ext4. También es posible dedicar a un volumen un dispositivo entero sin particiones.',
    apartados: [
      ['Elegir el destino y el formato', 'fdisk -l o gdisk -l permiten examinar la tabla. partprobe pide al kernel releerla tras un cambio. En lsblk, vdb es el disco y vdb1 una partición. mkfs -t ext4 selecciona mkfs.ext4. Otros tipos, como ext2, ext3, XFS, FAT, exFAT, NTFS o el histórico ReiserFS, precisan su propia utilidad de creación. El formato sustituye las estructuras previas en el destino elegido.'],
      ['Interpretar el informe de mkfs', '-L asigna una etiqueta, -b fija el tamaño de bloque en ext y -m indica el porcentaje reservado. Si hay 262 144 bloques de 4096 bytes, la capacidad bruta es 1 GiB. Reservar un 3 % deja unos 7864 bloques para uso privilegiado. La salida también informa del número de inodos, del UUID y de las copias del superbloque.',
        'Bloques × tamaño     262144 × 4096 = 1073741824 bytes\nReserva aproximada   262144 × 0,03 ≈ 7864 bloques'],
      ['El papel del diario', 'Ext3 incorpora un journal al diseño de ext2. tune2fs permite gestionar características como el diario y los umbrales de comprobación. Añadir o retirar el journal cambia cómo se recupera el volumen tras un apagado. Una conversión requiere preparar el volumen y verificar su compatibilidad antes de volver a montarlo.']
    ]
  },
  identificar: {
    titulo: 'Elegir un identificador de montaje', paginas: 'Sistema de Ficheros · págs. 27–39',
    texto: 'Has sustituido un disco y ahora la partición aparece con otra letra. Para decidir si una entrada de montaje sigue siendo válida, pregúntate qué identifica: el dispositivo, la partición o el contenido que has formateado.',
    apartados: [
      ['Qué sobrevive a un formateo', 'LABEL y UUID pertenecen al sistema de ficheros. Un nuevo formato suele generar otro UUID. PARTUUID identifica la partición y PARTLABEL es el nombre de una partición GPT. Ambos pueden conservarse al reformatear su contenido. /dev/disk/by-id identifica el dispositivo y by-path describe su conexión. En by-uuid, by-label y los directorios by-part… encontrarás enlaces al dispositivo que corresponda.'],
      ['Dónde aparecen los ficheros', 'mount enlaza el volumen con un directorio ya existente. Si ese directorio tenía ficheros, vuelven a verse al desmontar. /mnt suele alojar montajes administrativos y /media, medios extraíbles. findmnt y /proc/mounts permiten leer el estado efectivo. En muchos sistemas /etc/mtab enlaza con la lista del kernel.',
        'mount -t ext4 /dev/vdb1 /mnt/datos\nmount -L Datos /mnt/datos\nEstas dos formas seleccionan el mismo volumen si vdb1 lleva la etiqueta Datos.'],
      ['Cuando el volumen está ocupado', 'Una shell situada dentro del montaje ya lo mantiene en uso. lsof o fuser -vm ayudan a identificar el proceso. Sal del directorio o cierra el fichero antes de umount. fuser -k envía una señal a los procesos seleccionados. umount -l retira el montaje del árbol y aplaza la liberación de referencias. Con remount,ro puedes cambiar un montaje a solo lectura si su estado lo permite.']
    ]
  },
  montajes: {
    titulo: 'Montajes bind, imágenes y rescate', paginas: 'Sistema de Ficheros · págs. 40–43',
    texto: 'Tres tareas usan mount con intenciones diferentes: presentar el mismo árbol en otra ruta, leer el sistema de ficheros contenido en una imagen o reconstruir el árbol de un sistema instalado para repararlo.',
    apartados: [
      ['Dos rutas hacia los mismos datos', 'Un bind de /var/log en /mnt/log expone los mismos ficheros en ambas rutas. Una escritura permitida desde cualquiera modifica el mismo fichero. Para una vista de solo lectura hay que establecer y comprobar las opciones del montaje correspondiente. La entrada equivalente en fstab utiliza el tipo none y la opción bind.',
        'mount --bind /var/log /mnt/log\nEntrada en fstab: /var/log /mnt/log none bind 0 0'],
      ['Encontrar el comienzo de una imagen', 'Un dispositivo loop presenta un fichero como dispositivo de bloques. Una imagen ISO9660 puede montarse con loop y ro. Una imagen de disco con particiones exige localizar el comienzo del volumen. Multiplica el primer sector por el tamaño de sector indicado en la tabla. lsmod y modprobe permiten consultar y cargar el módulo loop si hace falta.',
        'ISO: mount -t iso9660 -o loop,ro aula.iso /mnt/iso\nPartición: sector 1050624 × 512 bytes = 537919488 bytes\nmount -o loop,ro,offset=537919488 disco.img /mnt/datos'],
      ['Qué ve chroot durante un rescate', 'Desde un sistema de rescate se monta primero la raíz instalada bajo /mnt/rescate y después sus particiones separadas, como /boot y la partición EFI en /boot/efi. Se exponen /dev, /dev/pts, /proc, /sys y /run al árbol. chroot cambia la raíz visible a los programas y sigue usando el kernel arrancado. En una reparación UEFI, efivarfs da acceso a variables de firmware, grub-install instala el cargador, update-grub genera la configuración y efibootmgr permite revisar las entradas. Al salir se desmontan primero los hijos y al final la raíz.']
    ]
  },
  comprobar: {
    titulo: 'Decidir cuándo comprobar ext', paginas: 'Sistema de Ficheros · págs. 47–57 y 73',
    texto: 'Un servidor ext3 lleva 365 días encendido y hay que reiniciarlo. El tiempo de actividad por sí solo no predice la duración del arranque. Interesan las condiciones registradas en el volumen y la política de comprobación.',
    apartados: [
      ['Leer la política de arranque', 'En fstab, los campos quinto y sexto controlan dump y el orden de comprobación. El sexto suele valer 1 para la raíz, 2 para otros volúmenes comprobables y 0 para omitir el chequeo. noauto excluye un volumen de mount -a. La entrada swap se activa con swapon. En un volumen ext consulta el estado, la última comprobación, el intervalo y los contadores de montajes con tune2fs -l. Los umbrales pueden estar desactivados.',
        'Ejemplo de tune2fs -l\nMount count: 18       Maximum mount count: 30\nLast checked: hace 365 días      Check interval: 180 días\nAunque 18 sea menor que 30, el intervalo temporal ya se ha superado.'],
      ['Qué hace el comprobador', 'fsck escoge el programa del tipo indicado. En ext, e2fsck comprueba inodos, bloques, directorios, enlaces y contadores. El journal ayuda tras un cierre brusco. lost+found puede alojar objetos recuperados cuyo nombre o directorio original se ha perdido. Para una comprobación fiable se trabaja con el volumen desmontado. Se puede usar un entorno de rescate para la raíz.'],
      ['Elegir alcance y modo', 'fsck -A recorre las entradas verificables de fstab, -R omite la raíz junto con -A, -M omite montajes activos y -t filtra tipos. En e2fsck, -f fuerza una revisión y -v da detalles. -n abre en lectura y rechaza reparaciones, -p aplica reparaciones seguras automáticamente y -y acepta todas las propuestas. Esta última opción exige valorar la copia de seguridad y el estado del volumen.'],
      ['Interpretar el resultado y resolver el caso', 'echo $? lee el estado de la última orden. Los valores son combinables: 0 indica ausencia de errores, 1 errores corregidos, 2 reinicio indicado, 4 errores pendientes y 8 un fallo operativo. 16 indica uso incorrecto, 32 cancelación y 128 fallo de biblioteca. Para el servidor del ejemplo, confirma la copia y el acceso de recuperación, estima la parada según los umbrales y reserva tiempo para el chequeo si corresponde.']
    ]
  },
  memoria: {
    fuente: ['Documentación del kernel · Swappiness', 'https://docs.kernel.org/admin-guide/sysctl/vm.html#swappiness'],
    titulo: 'Qué ocurre cuando escasea la RAM', paginas: 'Sistema de Ficheros · págs. 44–46 y 58–61',
    texto: 'Un montaje temporal y una zona swap pueden consumir memoria, pero sirven a usuarios distintos. Tus programas guardan ficheros en tmpfs. El kernel utiliza la swap para apartar páginas de memoria que puede volver a necesitar.',
    apartados: [
      ['ramfs y tmpfs', 'Los dos pierden su contenido al desmontar. ramfs conserva los datos en RAM sin un límite propio de tamaño. tmpfs admite un tope como size=64m, informa de espacio agotado al alcanzarlo y puede enviar páginas a swap. findmnt permite localizar ambos montajes y df -h muestra el límite del tmpfs.'],
      ['Partición o fichero de intercambio', 'Una partición reservada para swap se inicializa con mkswap y se activa con swapon. Otra posibilidad es un fichero de espacio asignado en un sistema compatible, con permisos 600. En ambos casos swapon --show muestra tamaño, uso y prioridad. Para persistirlo, fstab admite, por ejemplo, /swapfile none swap sw 0 0. swapoff retira el área si hay memoria suficiente para recuperar sus páginas.'],
      ['Cuándo se intercambian páginas', 'vm.swappiness pondera el coste de intercambiar páginas frente al de recuperar páginas respaldadas por ficheros. El kernel admite valores de 0 a 200. Un valor de 60 favorece recuperar páginas respaldadas por ficheros. La presión de memoria y la carga determinan cuándo habrá intercambio. sysctl vm.swappiness consulta el ajuste y una configuración en /etc/sysctl.d/ permite hacerlo persistente.']
    ]
  },
  compresion: {
    fuente: ['Documentación del kernel · Zswap', 'https://www.kernel.org/doc/html/latest/admin-guide/mm/zswap.html'],
    titulo: 'Resolver la falta de memoria en un servidor', paginas: 'Sistema de Ficheros · págs. 62–73',
    texto: 'El servidor del caso final tiene picos de memoria y no admite más RAM física. El primer dato que necesitas es cuánta memoria sigue disponible durante el pico y cuánto intercambio está usando.',
    apartados: [
      ['Interpretar la medición', 'free -h resume memoria disponible e intercambio. /proc/meminfo ofrece el detalle y /proc/swaps enumera las áreas activas. Una swap usada tiempo atrás puede seguir ocupada. Observa si durante el problema aumentan las entradas y salidas de swap, por ejemplo con vmstat 1. También conviene identificar qué proceso crece.'],
      ['Comprimir en un dispositivo zram', 'zram ofrece un dispositivo de bloques en RAM comprimida que puede activarse como swap. Consume CPU al comprimir y la ganancia depende de los datos. En el ejemplo Debian con zram-tools, /etc/default/zramswap permite elegir ALGO, dimensionar con PERCENT o SIZE y fijar PRIORITY. Una prioridad mayor favorece esa área cuando hay varias. Tras aplicar la configuración del servicio, comprueba el resultado con swapon --show.'],
      ['Comprimir antes del disco con zswap', 'zswap mantiene en RAM una caché comprimida delante de una swap de respaldo. Cuando se llena puede expulsar páginas al dispositivo de intercambio. Reduce escrituras a cambio de CPU y RAM. El parámetro de arranque zswap.enabled y /sys/module/zswap/parameters/enabled permiten controlar o consultar su estado según el kernel.'],
      ['Resolver el caso', 'Si el pico es breve y hay disco disponible, habilitar intercambio aporta margen, con posible aumento de latencia. Si hay CPU disponible y los datos comprimen bien, una zona zram puede absorber parte del pico. Comprueba después memoria disponible, actividad de intercambio y tiempos de respuesta bajo la misma carga. Si la demanda crece de forma sostenida, hay que reducirla o corregir el proceso que la provoca.']
    ]
  }
};
