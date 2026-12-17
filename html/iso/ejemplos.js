/* =====================================================================
   CÓMO AÑADIR CONTENIDO (solo tocas este bloque)
   ---------------------------------------------------------------------
   GRUPOS      → cada grupo es una sección desplegable del panel lateral.
   tema        → (opcional, dentro de cada grupo) agrupa los grupos en pestañas bajo el buscador del
                 panel lateral:  { titulo:"Ficheros", tema:"Básicos", comandos:[...] }
                 · Las pestañas salen solas, en el orden en que aparece cada tema por primera vez, más una
                   pestaña "Todos". Se recuerda la última pestaña elegida.
                 · Para mover un grupo de tema solo cambias esa palabra; los grupos de un mismo tema no tienen
                   por qué estar seguidos en el archivo.
                 · Si ningún grupo lleva "tema", el panel funciona como siempre (sin pestañas).
                 · Un grupo sin "tema" (cuando otros sí lo tienen) va a la pestaña "Otros".
                 · El buscador busca en todos los temas a la vez.
   comandos    → cada comando es un subapartado clicable dentro del grupo.
   diapositivas→ la 1.ª explica el comando; las siguientes, ejemplos.
   Cada diapositiva tiene:
     cmd : texto que se "teclea" en la terminal
     out : salida del comando (HTML). Clases útiles:
           <b class="d">carpeta</b>  <b class="x">ejecutable</b>  <mark>resaltado</mark>
           <span class="u">usuario@linux</span>:<span class="r">~/ruta</span>$
     exp : explicación bajo la terminal (HTML: <h3>, <p>, <code>, <ul>)
   VARIOS COMANDOS EN CADENA: en vez de cmd/out usa pasos, una lista de {cmd, out, ruta}.
   Se teclean uno tras otro, como una sesión real. "ruta" (opcional) cambia el prompt
   tras ese paso (útil con cd), p. ej. ruta:"~/proyectos".
   Ejemplo: { pasos:[ {cmd:"cd web", ruta:"~/web"}, {cmd:"ls", out:"index.html"} ], exp:"..." }
   CÓDIGO (funciones de ~/.bashrc): dentro de out usa <span class="k">palabra clave</span>,
   <span class="s">"texto"</span> y <span class="c"># comentario</span>. Para mostrar < y > escribe &lt; y &gt;.

   GLOBO DE AYUDA: al pasar el cursor por un comando ya escrito en la terminal aparece un globo con
   su función. Hay dos formas de definirla (más abajo, en FUNCION_COMANDOS):
     1) En el diccionario FUNCION_COMANDOS: una línea por comando, p. ej.  mkdir:"Crea carpetas."
        (vale para todos los ejemplos donde aparezca ese comando; también puedes poner el comando
        completo como clave, p. ej. "ls -la", y tendrá prioridad sobre el nombre solo).
     2) En un paso concreto con "info", p. ej.  { cmd:"ls -l", out:"...", info:"Lista en formato largo." }
        (tiene prioridad sobre el diccionario). Si un comando no tiene descripción, no sale globo.

   
-PANEL (botón dentro de la explicación): en cualquier diapositiva puedes añadir el campo "mini".
   Sale un botón al final de la explicación que abre un panel pequeño con un comando simulado a un lado
   y su explicación al otro. Usa el mismo patrón que una diapositiva (el motor está en mini-panel.js):
     mini:{ boton:"Probar con -b",           ← texto del botón (opcional)
            titulo:"whereis -b",             ← título de la ventana (opcional)
            cmd:"whereis -b whoami", out:'whoami: /usr/bin/whoami',   ← o pasos:[...] o cast:"cast/x.cast"
            exp:'<h3>Solo el ejecutable</h3><p>Explicación junto al comando.</p>' }
   Para varios botones en la misma diapositiva, mini puede ser una lista: mini:[ {...}, {...} ].
   Sin "exp" el panel muestra solo la terminal. Los globos (info / FUNCION_COMANDOS) también funcionan dentro.

   Plantilla para copiar y pegar un comando nuevo:

   { nombre:"mkdir", resumen:"Crear carpetas", diapositivas:[
       { cmd:"mkdir fotos", out:"", exp:"<h3>mkdir</h3><p>Crea una carpeta.</p>" },
       { cmd:"mkdir -p a/b/c", out:"", exp:"<p>Con <code>-p</code> crea toda la ruta.</p>" }
   ]},
   ===================================================================== */
const promptHtml = ruta => '<span class="u">usuario@1º-ASIR</span>:<span class="r">' + ruta + '</span>$ '; // texto antes del comando

// Imagen de fondo por defecto: ruta o URL, p. ej. "fondo.jpg" o "img/escritorio.png".
// Déjala vacía ("") para usar el degradado de color. Desde el botón cuadriculado también se puede elegir otra imagen.
const FONDO_IMAGEN = "";

// Fondo animado por defecto (tapa la imagen): "" = ninguno, o una de estas claves:
//   "microondas" · "matrix" · "cuadricula" (cuadrícula eléctrica verdosa) · "placa" (placa base)
// Desde el botón cuadriculado › "Animado" también se puede cambiar en cualquier momento.
const FONDO_ANIMADO = "";

// Globo de ayuda sobre los comandos de la terminal: true = activado · false = desactivado.
const GLOBOS_ACTIVOS = true;

// Función de cada comando (texto del globo). Añade, cambia o borra líneas libremente.
// Con tuberías o cadenas (a | b, a && b, a; b) el globo describe cada comando por separado.
const FUNCION_COMANDOS = {
  ls:       "Lista el contenido de una carpeta.",
  grep:     "Para buscar partes de un fichero o texto.",
  mount:    "Montar sistemas de ficheros."
};

const GRUPOS = [

  { titulo:"Consultar comandos", tema:"Tema 1", comandos:[

    { nombre:"type", resumen:"Tipo de comando", diapositivas:[
      { cmd:"type nano",
        out:'nano is /usr/bin/nano',
        exp:'<h3>type</h3><p>Muestra que tipo de comando es el que queremos saber</p><p>Te dice ademas en donde esta alojado el comando o incluso si es interno.</p>' },
      { cmd:"type nano (pero si fuera un alias)",
        out:'nano es un alias de nano -l',
        exp:'<h3>¿Que pasaría si fuera un alias?</h3><p>Solamente nos especificaría que es un alias y no el comando en si.</p>' },
      { cmd:"type pwd",
        out:'pwd es una orden interna del shell',
        exp:'<p>Esto es lo que sucede cuando estamos ante un comando interno, nos especifica que es de la <strong>bash</strong></p>' }
    ]},

    { nombre:"man", resumen:"Manual de comandos", diapositivas:[
      { cast:"cast/man1.cast",
        exp:'<h3>El manual universal</h3><p>Podremos consultar casi cualquier comando con "man", pero habra otros que no ya que dependa si tiene o no dentro de man.</p>' },
	  { cast:"cast/man2.cast",
        exp:'<h3>Forma de verlo abrebiado</h3><p>Podremos consultar de forma más breve con "man", pero usando el parametro <code>-k</code></p>' },
    ]},
			
	{ nombre:"tldr", resumen:"Resumen de un comando", diapositivas:[
      { pasos:[
          { cmd:"tldr pwd", out:'pwd\n  Imprime el nombre del directorio actual.\n  Más información: Enlace ficticio\n\n- Imprime el directorio actual:\n   pwd\n\n- Imprime el directorio actual y resuelve todos los enlaces simbólicos (es decir, muestra la ruta física real):\n    pwd -P' }
        ],
        exp:'<h3>Taildeer</h3>Comando que nos sirve para saber que hace un comando o un resumen de este, pero antes de nada siempre hay que poner <code>tldr --update</code>' }
    ]},
	
	{ nombre:"whatis", resumen:"Consultar comando", diapositivas:[
      { cmd:"whatis whoami",
        out:'whoami (1)           - print effective user name',
        exp:'Para consultar brevemente un comando, practicamente es lo mismo que <code>man -k "comando a poner"</code>' }
    ]},
	
	{ nombre:"whereis", resumen:"Ruta de un comando", diapositivas:[
      { cmd:"whereis whoami",
        out:'whoami: /usr/bin/whoami /usr/share/man/man1/whoami.1.gz',
        exp:'Podremos ver la ruta donde se aloja un comando.',
        // Ejemplo de mini-panel: botón al final de la explicación que abre un comando simulado con su propia explicación
        mini:{ boton:"Probar con -b", titulo:"whereis -b",
               cmd:"whereis -b whoami", out:'whoami: /usr/bin/whoami',
               exp:'<h3>Solo el ejecutable</h3><p>Con <code>-b</code> (de <em>binary</em>) <code>whereis</code> enseña solo la ruta del ejecutable, sin la página del manual.</p>' } }
    ]}
  ]},

  { titulo:"Fechas", tema:"Tema 1", comandos:[

    { nombre:"cal", resumen:"Calendario", diapositivas:[
      { cast:"cast/examen/1.cast",
        exp:'<h3>cal</h3><p>Nos muestra un pequeño calendario, tambien tiene parametros interesantes y formas de usarlo.</p><p>Ademas nos dice la fecha actual en la que estamos y el mes de forma gráfica.</p>' },
      { cast:"cast/examen/1_fecha1.cast",
        exp:'<h3>Una fecha distinta</h3><p>Si queremos ver una fecha distinta a la actual, podemos usar el parametro <code>-m</code> seguido del mes y el año.</p><p>Pero tambien podemos usar la siguiente sintaxis <code>cal (dia) (mes) (año)</code>y nos devolvera el mes y año.</p>' },
      { cast:"cast/examen/1_fecha2.cast",
        exp:'<h3>Opciones</h3><p>Podremos encontrar los siguientes parametros en este comando:</p><ul><li><code>-1</code>: mostrar un unico mes</li><li><code>-3</code>: Mostrar 3 meses</li><li><code>-n</code>: Cuantos meses queremos ver</li><li><code>-v</code>: Mostrar el calendario en vertical</li></ul>' }
    ]},

    { nombre:"date", resumen:"Fecha y Hora", diapositivas:[
      { cmd:"date",
        out:'Wed Nov 11 13:43:02 CET 2026',
        exp:'<h3>date</h3><p>Muestra la fecha y hora actual del sistema.</p>' },
      { cmd:"date -d 'now'",
        out:'Wed Nov 11 13:43:02 CET 2026',
        cmd:"date -d '1 day ago'",
        out:'Wed Nov 10 13:43:10 CET 2026',
        cmd:"date -d '1 month'",
        out:'Fri Dec 11 13:45:06 CET 2026',
        exp:'<h3>Parametro <code>-d</code></h3><p>El parametro <code>-d</code> nos permite especificar una fecha específica. De la siguiente forma:</p><p><ul><li><code>x day</code>: Quiere decir un día antes o el número de días antes que queramos, con <strong>ago</strong> indicamos que es una fecha en el pasado</li><li><code>x month</code>: Mes que queramos ver, hace 2 meses o 3 meses despues incluso, con <strong>ago</strong> indicamos que es una fecha en el pasado</li><li><code>x year</code>: Año que queramos ver, hace 2 años o 3 años despues incluso, con <strong>ago</strong> indicamos que es una fecha en el pasado</li></ul></p>' },
      { cmd:"date +%B",
        out:'November',
        cmd:"date +%F",
        out:'2026-11-11',
        cmd:"date +%H",
        out:'13',
        cmd:"date +%H%M%S",
        out:'134302',
        exp:'<h3>Formato personalizado</h3><p>Podremos encontrar los siguientes formatos en este comando:</p><ul><li><code>%B</code>: mostrar un unico mes</li><li><code>%F</code>: Mostrar la fecha en formato AAAA-MM-DD</li><li><code>%H</code>: Mostrar la hora en formato 24 horas</li><li><code>%M</code>: Mostrar los minutos</li><li><code>%S</code>: Mostrar los segundos</li></ul>' }
    ]},

    { nombre:"timedatectl", resumen:"Fecha extendida", diapositivas:[
      { cast:"cast/examen/2.cast",
        exp:'<h3>timedatectl</h3><p>Comando que nos permite gestionar la fecha y hora del sistema. Hasta incluso ver si tenemos el reloj sincronizado y algun servicio activado en relación a la hora.</p>' },
      { cmd:"timedatectl set-time 2026-11-11 13:43:02", info:"Establece la fecha y hora del sistema", out:'',
        cmd:"timedatectl set-timezone Europe/Madrid", info:"Establece la zona horaria del sistema", out:'',
        cmd:"timedatectl list-timezones", info:"Lista todas las zonas horarias disponibles", out:'',
        exp:'<h3>Parametros</h3><p>Podemos hacer muchas cosas con este comando, más que nada sobre configuración:</p><p><ul><li><code>set-time</code>: Establecer la hora del sistema</li><li><code>set-timezone</code>: Establecer la zona horaria</li><li><code>list-timezones</code>: Listar todas las zonas horarias disponibles</li></ul></p>' },
    ]},

  ]},

  { titulo:"Ficheros y Instalaciones", tema:"Tema 1", comandos:[

    { nombre:"file", resumen:"Mostrar un archivo", diapositivas:[
      { cmd:'file test.txt',
        out:'test.txt: empty',
        exp:'<h3>file</h3><p>Nos dira si un archivo tiene contenido dentro o esta vacio, muy util para saber que tipo de archivo es un fichero.' },
      { cmd:'file test.txt',
        out:'test.txt: ASCII text',
        exp:'Lo que pasaría si ese fichero tuviera unos bits rellenados.' }
    ]},
    
    { nombre:"du", resumen:"Consultas espacio", diapositivas:[
      { pasos:[
          { cmd:"cd ./Prueba", out:'', ruta:'~/Prueba'},
          { cmd:"du", out:'4   .'},
          { cmd:"du -lh", out:'4,0K	.' }
        ],
        exp:'<h3>El comando para ver el espacio</h3>Este comando nos permite ver a detalle cuanto espacio se esta consumiendo en una ruta.<p>Si usamos el parametro <code>-lh</code> podremos ver hasta si son MB o GB.</p>' },
      { pasos:[
          { cmd:"cd ./Prueba", out:'', ruta:'~/Prueba'},
          { cmd:"du", out:'8  	./1-asir-contenido-main/pdfs/fundamentos-hardware\n396	./1-asir-contenido-main/pdfs/redes\n2000	./1-asir-contenido-main/pdfs/bd\n7472	./1-asir-contenido-main/pdfs\n80	./1-asir-contenido-main/html/redes\n88	./1-asir-contenido-main/html\n7924	./1-asir-contenido-main\n8	./PruebasISO\n5755448	.' },
          { cmd:"du -lh", out:'8,0K	./1-asir-contenido-main/pdfs/fundamentos-hardware\n396K	./1-asir-contenido-main/pdfs/redes\n2,0M	./1-asir-contenido-main/pdfs/bd\n7,3M	./1-asir-contenido-main/pdfs\n80K	./1-asir-contenido-main/html/redes\n88K	./1-asir-contenido-main/html\n7,8M	./1-asir-contenido-main\n12K	./PruebasISO\n5,5G	.' }
        ],
        exp:'<h3>El comando para ver el espacio</h3>Este comando nos permite ver a detalle cuanto espacio se esta consumiendo en una ruta.<p>Si usamos el parametro <code>-lh</code> podremos ver hasta si son MB o GB.</p>' },
    ]},
    
	  { nombre:"wc", resumen:"Contar líneas", diapositivas:[
      { cmd:'wc test.txt',
        out:'1  3 13 test.txt',
        exp:'<h3>wc (Word Count)</h3><p>Contara el número de líneas, palabras, caracteres y bytes que tiene un fichero o documento de texto.' },
      { cmd:'wc -l test.txt',
        out:'1 test.txt',
        exp:'Con el parametro <code>-l</code> contara las líneas directamente.' }
    ]},

    { nombre:"chmod", resumen:"Cambiar permisos", diapositivas:[
      { cmd:"chmod +x script.sh && ls -l script.sh",
        out:'-rwxr-xr-x 1 usuario usuario 58 oct 20 10:30 <b class="x">script.sh</b>',
        exp:'<h3>chmod — change mode</h3><p>Modifica quién puede leer (<code>r</code>), escribir (<code>w</code>) o ejecutar (<code>x</code>) un archivo. <code>+x</code> lo vuelve ejecutable y por eso <code>ls</code> lo pinta en verde.</p>' },
      { cmd:"chmod 644 notas.txt && ls -l notas.txt",
        out:'-rw-r--r-- 1 usuario usuario 120 oct 20 10:12 notas.txt',
        exp:'<h3>Modo numérico</h3><p>Cada cifra suma permisos: lectura = 4, escritura = 2, ejecución = 1. Las tres cifras son propietario, grupo y resto. Así, <code>644</code> da <code>rw-r--r--</code>.</p>' },
      { cmd:"chmod 755 script.sh && chmod 600 clave.pem",
        out:'',
        exp:'<h3>Valores habituales</h3><ul><li><code>755</code>: scripts y carpetas públicas.</li><li><code>644</code>: documentos normales.</li><li><code>600</code>: archivos privados, como claves.</li></ul>' }
    ]}
  ]},

  { titulo:"Cadenas de comandos", tema:"Tema 1", comandos:[

    { nombre:"pipes", resumen:"Encadenar con |", diapositivas:[
      { pasos:[
          { cmd:"mkdir saludos", out:'' },
          { cmd:"touch saludo1.txt | mv saludo1.txt saludos", out:'' },
          { cmd:"ls saludos | wc -l saludos/saludo1.txt | tree saludos", out:'<b class="d">saludos</b>\n└── saludo1.txt\n\n1 directory, 1 file' }
        ],
        exp:'<h3>Tuberías</h3><p>El símbolo <code>|</code> envía la salida de un comando como entrada del siguiente. Cada eslabón filtra o transforma: primero se lista el directorio, luego <code>wc -l</code> cuenta las líneas del fichero y <code>tree</code> lista de forma ordenada el directorio de nuevo.</p>' },
      { pasos:[
          { cmd:'mkdir demo && echo "carpeta creada"', out:'carpeta creada' },
          { cmd:'ls /noexiste || echo "no existe, sigo igualmente"', out:'ls: no se puede acceder a \'/noexiste\': No existe el fichero o el directorio\nno existe, sigo igualmente' },
          { cmd:'echo uno; echo dos; echo tres', out:'uno\ndos\ntres' }
        ],
        exp:'<h3>Otros encadenadores</h3><ul><li><code>&amp;&amp;</code>: ejecuta el siguiente solo si el anterior funcionó.</li><li><code>||</code>: ejecuta el siguiente solo si el anterior falló.</li><li><code>;</code>: ejecuta todos, pase lo que pase.</li></ul>' }
    ]}
  ]},

  { titulo:"Funciones en .bashrc", tema:"Tema 1", comandos:[
    
    { nombre:"Ejemplo 1", resumen:"Ver la hora", diapositivas:[
      { pasos:[
          { cmd:"Función de ver la hora", out:'hora () {\n        date +%T\n}' },
          { cmd:"hora", out:'Se vería la hora'}
        ],
        exp:'<h3>Una sesión completa</h3><p>Así se ve un flujo real: se crea la estructura (<code>mkdir -p</code>), se entra (<code>cd</code>), se crean archivos vacíos (<code>touch</code>), se revisa todo (<code>ls -R</code>) y se vuelve atrás. Fíjate en cómo el prompt cambia de ruta.</p>' }
    ]},
    
    { nombre:"mkcd", resumen:"Crear y entrar", diapositivas:[
      { pasos:[
          { cmd:"tail -n 4 ~/.bashrc", out:'<span class="c"># Crea una carpeta y entra en ella</span>\nmkcd() {\n  mkdir -p <span class="s">"$1"</span> &amp;&amp; cd <span class="s">"$1"</span>\n}' },
          { cmd:"source ~/.bashrc", out:'' },
          { cmd:"mkcd proyectos/nuevo", out:'', ruta:'~/proyectos/nuevo' },
          { cmd:"pwd", out:'/home/usuario/proyectos/nuevo' }
        ],
        exp:'<h3>Funciones en ~/.bashrc</h3><ul><li><code>~/.bashrc</code> se lee al abrir cada terminal: ahí se guardan tus funciones.</li><li><code>$1</code> es el primer argumento que recibe la función.</li><li><code>source</code> recarga el archivo sin cerrar la terminal.</li></ul>' },
      { pasos:[
          { cmd:'mkcd "mis fotos"', out:'', ruta:'~/mis fotos' },
          { cmd:"pwd", out:'/home/usuario/mis fotos' }
        ],
        exp:'<h3>Las comillas importan</h3><p>Por eso la función usa <code>"$1"</code> entre comillas: así un nombre con espacios cuenta como un solo argumento. Sin ellas, crearía dos carpetas, <code>mis</code> y <code>fotos</code>.</p>' },
      { pasos:[
          { cmd:"type mkcd", out:'mkcd is a function\nmkcd () \n{ \n    mkdir -p "$1" &amp;&amp; cd "$1"\n}' },
          { cmd:"declare -F", out:'declare -f extraer\ndeclare -f mkcd' }
        ],
        exp:'<h3>Inspeccionar funciones</h3><p><code>type</code> muestra la definición de una función cargada y <code>declare -F</code> lista todas. Para quitar una de la sesión actual se usa <code>unset -f nombre</code>.</p>' }
    ]},

    { nombre:"extraer", resumen:"Descomprimir todo", diapositivas:[
      { pasos:[
          { cmd:"tail -n 11 ~/.bashrc", out:'<span class="c"># Descomprime según la extensión</span>\nextraer() {\n  <span class="k">if</span> [ -z <span class="s">"$1"</span> ]; <span class="k">then</span>\n    echo <span class="s">"Uso: extraer &lt;archivo&gt;"</span>; <span class="k">return</span> 1\n  <span class="k">fi</span>\n  <span class="k">case</span> <span class="s">"$1"</span> <span class="k">in</span>\n    *.tar.gz) tar -xzf <span class="s">"$1"</span> ;;\n    *.zip)    unzip <span class="s">"$1"</span> ;;\n    *)        echo <span class="s">"Formato no soportado"</span> ;;\n  <span class="k">esac</span>\n}' },
          { cmd:"source ~/.bashrc", out:'' },
          { cmd:"extraer datos.tar.gz", out:'' },
          { cmd:"ls", out:'<b class="d">datos</b>  datos.tar.gz' }
        ],
        exp:'<h3>Una función con lógica</h3><p>Con <code>case</code> la función elige el programa según la extensión del archivo. Así recuerdas un solo comando, <code>extraer</code>, en lugar de varias opciones de <code>tar</code> y <code>unzip</code>.</p>' },
      { pasos:[
          { cmd:'extraer; echo $?', out:'Uso: extraer &lt;archivo&gt;\n1' },
          { cmd:"extraer foto.rar", out:'Formato no soportado' }
        ],
        exp:'<h3>Validar los argumentos</h3><ul><li><code>[ -z "$1" ]</code> comprueba si no se pasó ningún argumento.</li><li><code>return 1</code> devuelve un código de error; <code>$?</code> muestra el del último comando.</li><li>El patrón <code>*)</code> atrapa cualquier formato no previsto.</li></ul>' }
    ]}
  ]},

  { titulo:"Expansión de llaves", tema:"Tema 1", comandos:[
    { nombre:"Ejemplo 1", resumen:"", diapositivas:[
      { pasos:[
          { cmd:"cd Descargas/ && pwd", out:'/home/usuario/Descargas', ruta:'~/Descargas'}
        ],
        exp:'<h3>Ejemplo 1</h3><p>El simbolo <code>&</code> nos servirá para poder decir que si un comando es exitoso, pues que se ejecute uno despues.</p>' }
    ]},
    { nombre:"Ejemplo 2", resumen:"", diapositivas:[
      { pasos:[
          { cmd:"cd Prueba", out:'', ruta:'~/Prueba'},
          { cmd:"touch fich-{1..10}.txt", out:''},
          { cmd:"ls", out:'fich-10.txt  fich-2.txt  fich-4.txt  fich-6.txt  fich-8.txt\nfich-1.txt   fich-3.txt  fich-5.txt  fich-7.txt  fich-9.txt' }
        ],
        exp:'<h3>Crear varios ficheros o carpetas a la vez</h3><p>No es muy complicado ya que unicamente usamos los simbolos <code>{ }</code> para poder crear varios ficheros de golpe.</p>' }
    ]}
  ]},

  { titulo:"Busqueda de Ficheros", tema:"Tema 1", comandos:[
    { nombre:"find", resumen:"Buscar archivos", diapositivas:[
      { pasos:[
          { cmd:"find /home/usuario/Prueba -name ʺ*.txtʺ", info:"Busca archivos con extensión .txt", out:'/home/usuario/Prueba/fich-4.txt\n/home/usuario/Prueba/fich-5.txt\n/home/usuario/Prueba/fich-1.txt\n/home/usuario/Prueba/fich-3.txt\n/home/usuario/Prueba/fich-7.txt'}
        ],
        exp:'<h3>find</h3><p>Comando que nos servira para buscar ficheros con diferentes parametros que nos permite hacer busquedas más complejas.</p>' },
      { pasos:[
          { cmd:"find . -type f -name ʺ*.jpgʺ", info:"Busca archivos de imagen", out:'./PruebasComandos/ficha.jpg\n./PruebasComandos/fichb.jpg\n./PruebasComandos/fichb.jpg'},
          { cmd:"find /home/usuario/Descargas -size +100k -ls", info:"Busca archivos mayores a 100KB", out:'  9179683    332 -rw-rw-r--   1 usuario  usuario    337292 oct 29 08:22 /home/usuario/Descargas/02\ -\ Estructuras\ selectivas.pdf\n9180817    344 -rw-rw-r--   1 usuario  usuario    350461 sep 22 10:25 /home/usuario/Descargas/tema0breve\ historia\ de\ las\ comunicaciones1213.pdf\n1062560   1880 -rw-rw-r--   1 usuario  usuario   1922497 oct 28 14:04 /home/usuario/Descargas/1-asir-contenido-main/pdfs/UD2_BD.pdf'},
        ],
        exp:'<h3>find | Parametros</h3><p>Podemos usar diferentes parametros con este comandos como:<p><ul><li><code>-name</code> = Para buscar por un nombre en especifico.<li><code>-iname</code> = Lo mismo pero omitiendo si es mayuscula o minuscula<li><code>-type</code> = Para especificar el tipo de fichero, tenemos desde tipo de bloque, directorio, ordinario, simbolico, etc...<li><code>-user</code> = Busca por propietario de usuario (lo mismo se haría con <code>-group</code> pero con un grupo.</li><li><code>-size</code> = Busqueda por tamaño</ul></p>' },
      { pasos:[
          { cmd:"find /home/usuario/Descargas/ -type f -a -size +500M -ls", out:'  9181023 787460 -rw-rw-r--   1 libvirt-qemu libvirt-qemu 806354944 sep 17 14:29 /home/usuario/Descargas/debian-trixie-DI-rc1-amd64-netinst.iso\n  9188911 4936856 -rw-rw-r--   1 libvirt-qemu libvirt-qemu 5055336448 oct  7 14:13 /home/usuario/Descargas/wserver22.iso', info:"Busca todos los ficheros mayores a 500 MB usando 'AND'"},
          { cmd:"find . -type l -o -type d -ls", out:'  9175056      4 drwxr-xr-x   4 usuario  usuario      4096 oct 29 09:22 /home/usuario/Descargas/\n  1062476      4 drwxrwxr-x   5 usuario  usuario      4096 oct 28 14:04 /home/usuario/Descargas/1-asir-contenido-main\n  1062495      4 drwxrwxr-x   3 usuario  usuario      4096 oct 28 14:04 /home/usuario/Descargas/1-asir-contenido-main/docs', info:"Busca todos los ficheros mayores a 500 MB usando 'OR'"},
          { cmd:"find /home/usuario/Descargas/ ! -name ”p*” -print", out:'/home/usuario/Descargas/\n/home/usuario/Descargas/02 - Estructuras selectivas.pdf\n/home/usuario/Descargas/tema0breve historia de las comunicaciones1213.pdf\n/home/usuario/Descargas/Practica_DML_Mensajeria_Streaming_26-27.pdf'}
        ],
        exp:'<h3>find | Criterios</h3><p>Podemos buscar con unos criterios especificos como:<ul><li>AND (<code>-a</code> y tambien <code>-and</code>) = Como en Python es un operador lógico.</li><li>OR (<code>-o</code> y tambien <code>-or</code>)</li><li>NOT (<code>-not</code>)</li></ul></p>' }
    ]},
    { nombre:"grep", resumen:"Busqueda compleja", diapositivas:[
      { pasos:[
          { cmd:"grep '' .bashrc", out:''},
        ],
        exp:'<h3>grep</h3><p>Comando que usaremos como otro motor de busqueda a parte de <code>find</code>, ademas este tiene parametros que nos facilitaran aun más los resultados de las busquedas.</p>' },
      { cast:"cast/grep1.cast",
        exp:'<h3>Resultado exacto por color</h3><p>Con el parametro <code>--color=</code> podemos ponerle colores a los resultados de las busquedas que hagamos.</p>' },
      { pasos:[
          { cmd:"grep --color=auto '#alias' .bashrc", out:'', info:"Se busca '#alias' por todo el fichero"},
          { cmd:"grep --color=auto '^#alias' .bashrc", out:'', info:"Se busca unicamente todas las líneas que empiezen por '#alias'"},
          { cmd:"grep --color=auto '∖ ∖+#alias' .bashrc", out:'', info:"Se busca los '#alias' que tengan antes unos cuantos espacios, con '∖+' indicamos que queremos que eso mismo se repita más veecs."},
          { cmd:"grep --color=auto '[ ] ∖+#alias' .bashrc", out:'', info:"Lo mismo que el anterior pero en vez de '∖', lo que usamos son corchetes"},
        ],
        exp:'<h3>Caracteres que se pueden usar para mejor busqueda</h3><p>Podemos usar diferentes caracteres dentro de lo que queremos buscar:<ul><li><code>^</code> = Comienzo de línea</li><li><code>∖</code> = Línea posterior, como si fueramos a especificar un espacio por ejemplo</li><li><code>$</code> = Indicamos el final de línea</li></ul></p>' },
      { cast:"cast/correo.cast",
        exp:'<h3>Buscar correo</h3><p>Podemos buscar un correo electronico con la siguiente sintaxis.</p>' },

    ]}
  ]},

  { titulo:"Varios Comandos", tema:"Tema 1", comandos:[
    { nombre:"SoftLink", resumen:"Accesos Directos", diapositivas:[
      { pasos:[
          { cmd:"ln -s /home/usuario/Descargas/ softDes", out:'' },
          { cmd:"ls softDes", out:'1-asir-contenido-main\n1-asir-contenido-main.zip\nBinarioFH.pdf\nBoletin Scott II.odt\nConceptos UD 1.pdf\n...'}
        ],
        exp:'<h3>SoftLink</h3><p>Un pequeña utilidad para crear accesos directos al estilo de Windows, podemos hacerlo tanto con rutas como con ficheros.</p>' }
    ]},
    { nombre:"HardLink", resumen:"* Mas pesados", diapositivas:[
      { pasos:[
          { cmd:"touch test.txt > prueba", out:'' },
          { cmd:"ln test.txt hardtest.txt", out:'' },
          { cmd:"ls -lhi", out:'total 8,0K\n394844 -rw-rw-r-- 2 usuario usuario 7 oct 21 14:17 hardtest.txt\n394844 -rw-rw-r-- 2 usuario usuario 7 oct 21 14:17 hardtest.txt'}
        ],
        exp:'<h3>HardLink</h3><p>Casi lo mismo que el SoftLink, pero puede con ficheros más pesados, el ejemplo en pantalla tiene el mismo peso y mismo contenido.<p>Si borraramos el fichero creado no pasaría nada.</p></p>' }
    ]},
    { nombre:"tee", resumen:"Duplicar resultado", diapositivas:[
      { cast:"cast/tee1.cast",
        exp:'<h3>tee</h3><p>Una especie de alternativa a las redirecciones. Su función es duplicar la salida por lo que es útil para cuando queremos una copia de lo que sale en pantalla, en vez de estar haciendo redirecciones.<p>Tiene un problema y es que los códigos de error no se registran.</p></p>' },
      { cast:"cast/tee2.cast",
        exp:'<h3>tee, Pero con errores</h3><p>Si queremos de verdad guardar los errores generados, deberemos de usar redirecciones junto con <code>tee</code></p>' },
      { cast:"cast/tee3.cast",
        exp:'<h3>tee, Pero con sudo</h3><p>Estos tipos de ficheros tan delicados y con permisos privilegiados, podemos modificarlo con <code>sudo</code>.<p>Pero no solo eso, si no que para estar aun más seguros de no romperlo, añadiremos el parametro <code>-a</code> que servirá para añadir una línea más al final.</p></p>' }
    ]},
    { nombre:"xargs", resumen:"Argumentos", diapositivas:[
      { pasos:[
          { cmd:"seq 0 9 | xargs -n5", out:'0 1 2 3 4\n5 6 7 8 9' }
        ],
        exp:'<h3>xargs</h3><p>El comportamiento por defecto de <code>xargs</code> es mostrar un <code>echo</code>, así que se transforma o se comporta como un echo.</p>' },
      { pasos:[
          { cmd:"ls | xargs", out:'fich-10.txt fich-1.txt fich-2.txt fich-3.txt fich-4.txt fich-5.txt fich-6.txt fich-7.txt fich-8.txt fich-9.txt ls.txt salida.txt' }
        ],
        exp:'<h3>xargs con ls</h3><p>Todos los ficheros en una única línea.</p>' },
      { pasos:[
          { cmd:"seq 0 9 | xargs -n5", out:'0 1 2 3 4\n5 6 7 8 9' },
          { cmd:"echo ʺa:b:c:dʺ | xargs -d ʺ:ʺ", out:'a b c d' },
        ],
        exp:'<h3>xargs | Parametros</h3><p><ul><li>-l <número de líneas> = Ordena todo por un número de líneas en especifico. Por defecto lo ordenara como una lista.</li><li>-n <número de argumentos> = Para especificar el número de argumentos permitido.</li><li>-n = Normalmente se usara como si especificaramos que queremos mostrar el resultado por columnas</li><li>-d <caracter limitante> = Para restringir o excluir algun caracter.</li></p>' },
      { pasos:[
          { cmd:"ls | xargs -I {} md5sum {}", out:'f8c53746afa83b2e2f6497690ed13bad  Direccionamiento IP.txt\n2f84b75ab414f19a6290ddfa277d2706  index.html\n495abba05e071581ba0a89d3811da34d  Pasa las siguientes mascaras.txt\n72c451dc2aff9f2b41954a1a51221090  Plano_DiegoMárquez.odt\n786f46c59215b44734894e39bcef3d9f  Practica3-DiegoMárquez.odt\n7922d419a7af274fb4b7ac7461128569  ResumenTema3TCPIP.odt' }
        ],
        exp:'<h3>xargs | Argumentos como parametros</h3><p>Especificamos que queremos que se ordene con espacios el resultado de <code>md5sum</code> junto con <code>ls</code> respetando margenes y espacios.</p>' }
    ]},

    { nombre:"echo", resumen:"Mostrar mensaje", diapositivas:[
      { pasos:[
        { cmd:"echo ʺHola mundoʺ", out:'Hola mundo' }
      ],
      exp:'<h3>echo</h3><p>Comando que nos permite mostrar un mensaje en pantalla, muy útil para mostrar mensajes de error o de información.</p>' },
      { pasos:[
        { cmd:"echo ʺHola mundoʺ > mensaje.txt", out:'' },
        { cmd:"cat mensaje.txt", out:'Hola mundo' }
      ],
      exp:'<h3>echo con redirección</h3><p>Podemos usar <code>echo</code> junto con redirecciones para guardar un mensaje en un fichero.</p>' },
      { pasos:[
        { cmd:"echo –e ‶Hola\\nme\\nllamo\\nPepe″", out:'Hola\nme\nllamo\nPepe' },
      ],
      exp:'<h3>echo con formato</h3><p>Podemos dar formato a <code>echo</code> con la opción <code>–e</code>, ademas tenemos los siguientes formatos:</p><ul><li><code>\\n</code> - Nueva línea</li><li><code>\\t</code> - Tabulador</li><li><code>\\</code> - Barra</li><li><code>\\b</code> - Carácter atras</li></ul></p>' },      
      { pasos:[
        { cmd:"echo $HISTSIZE", out:'500' },
      ],
      exp:'<h3>echo con variables</h3><p>Podemos ver el valor de una variable con <code>echo $nombre_variable</code>.</p>' }

    ]}
    
  ]},
  
  { titulo:"Canales estandares y Redirecciones", tema:"Tema 2", comandos:[
    { nombre:"Canal estandar 1", resumen:"1º ejemplo", diapositivas:[
      { pasos:[
          { cmd:"ls z* y* > resultados.log", out:'ls: no se puede acceder a z*: No existe el fichero o el directorio\nls: no se puede acceder a y*: No existe el fichero o el directorio' }
        ],
        exp:'<h3>Ejemplo 1 con ls</h3><p>Esta cadena de comandos funciona de la siguiente manera:<ul><li>Primero - Se ejecuta la recdirección, por lo que se guarda la salida de <code>ls</code>.</li><li>Segundo - Se ejecuta el comando de <code>ls</code></li></ul></p>' },
      { pasos:[
          { cmd:"ls z* y* 2> resultados.log", out:'' },
          { cmd:"cat resultados.log", out:'ls: no se puede acceder a z*: No existe el fichero o el directorio\nls: no se puede acceder a y*: No existe el fichero o el directorio' }
        ],
        exp:'<h3>Ejemplo 2 con ls</h3><p>Esta cadena de comandos es igual a la anterior, PERO guarda solo el error por lo que funciona de la siguiente manera:<ul><li>Primero - Se ejecuta la recdirección, por lo que se guarda la salida de errores de <code>ls</code>.</li><li>Segundo - Se ejecuta el comando de <code>ls</code></li></ul></p>' }
    ]},
    { nombre:"Canal estandar 2", resumen:"2º ejemplo", diapositivas:[
      { pasos:[
          { cmd:"ls * > resultado.txt", out:'' },
          { cmd:"wc -l < resultado.txt", out:'256' }
        ],
        exp:'<h3>Ejemplo 1 con wc</h3><p>Contamos las líneas de un fichero ya creado, gracias a las redirecciones.</p><p><b>IMPORTANTE</b>: Tener en cuenta siempre que se lee de derecha a izquierda las redirecciones.</p>' },
      { pasos:[
          { cmd:"ls * > resultado.txt", out:'' },
          { cmd:"wc -l 0< resultado.txt", out:'256' }
        ],
        exp:'<h3>Ejemplo 2 con wc</h3><p>Es practicamente lo mismo que el primer ejemplo solo que hemos especificado que el canal de entrada es el fichero <code>resultado.txt</code>.</p>' },
      { pasos:[
          { cmd:"ls * > resultado.txt", out:'' },
          { cmd:"wc -l 0< resultado.txt", out:'256' }
        ],
        exp:'<h3>Ejemplo 2 con wc</h3><p>Es practicamente lo mismo que el primer ejemplo solo que hemos especificado que el canal de entrada es el fichero <code>resultado.txt</code>.</p>' }
    ]}

  ]},
    
  { titulo:"Expresiones Regulares y complejas", tema:"Tema 2", comandos:[
    { nombre:"Clases", resumen:"Uso de clases", diapositivas:[
      { cast:"cast/expresiones_regulares/clases1.cast",
        exp:'<h3>Clases</h3><p>Las clases son como las expresiones regulares, pero en este caso son patrones definidos que representan a un grupo específico de símbolos, letras o números.</p>' },
      { cast:"cast/expresiones_regulares/clases_blank.cast",
        exp:'<h3>Tipos de clases | blank</h3><p>La clase <code>[[:blank:]]</code> es practicamente un espacio en blanco (como dice su nombre en ingles).</p>' },
      { cast:"cast/expresiones_regulares/clases_digit.cast",
        exp:'<h3>Tipos de clases | digit</h3><p>La clase <code>[[:digit:]]</code> lo ponemos para especificar un dígito.</p>' }  
    ]}
  
  ]},

  { titulo:"Varios Comandos 2", tema:"Tema 2", comandos:[
    { nombre:"apt", resumen:"Paquetes", diapositivas:[
      { cast:"cast/tema2/aptinstall.cast",
        exp:'<h3>apt</h3><p>El comando <code>apt</code> nos permite instalar o localizar paquetes dentro de las posibilidades de nuestro sistema.</p>' },
      { cast:"cast/tema2/aptsearch.cast",
        exp:'<h3>apt | search</h3><p>El parametro <code>search</code> nos permite buscar un paquete dentro de los repositorios a los que puede acceder nuestro sistema.</p>' },
      { cast:"cast/tema2/aptpolicy.cast",
        exp:'<h3>apt | policy</h3><p>El parametro <code>policy</code> lo usaremos cuando queramos comprobar si un paquete lo tenemos instalado en nuestro sistema.</p>' },
      { cast:"cast/tema2/aptlist.cast",
        exp:'<h3>apt | list</h3><p>El parametro <code>list</code> sirve para listar los paquetes relacionado con otros paquetes.</p>' },
      { cast:"cast/tema2/aptupdate.cast",
        exp:'<h3>apt | update</h3><p>El parametro <code>update</code> nos sirve para actualizar los enlaces de los repositorios a los que descargara nuestro gestor de paquetes.</p>',
        mini:{ boton:"¿Como actualizo todo definitivamente?", titulo:"apt upgrade",
               cast:'cast/tema2/aptupgrade.cast',
               exp:'<h3>Actualizar todo</h3><p>Con <code>upgrade</code> actualizamos todo de verdad gracias a hacer anteriormente un <code>update</code>.</p>' } },        
      { cast:"cast/tema2/aptpurge.cast",
        exp:'<h3>apt | purge</h3><p>El parametro <code>purge</code> se usa para eliminar paquetes, al igual que podemos usar tambien de la misma forma el <code>remove</code>.</p>' }
    ]},
    { nombre:"ssh", resumen:"SSH", diapositivas:[
      { cast:"cast/tema2/ssh/sshnormal.cast",
        exp:'<h3>Conexion SSH</h3><p>El comando <code>ssh</code> nos permite conectarnos a traves del protocolo SSH a un equipo de una red diferente o de la misma red.</p>' },
      { cast:"cast/tema2/ssh/sshkey.cast",
        exp:'<h3>SSH pero con clave</h3><p>Podemos copiar nuestra clave pública a una máquina que queramos, mediante este comando.</p><p>Con el parametro <code>-i</code> en el comando <code>ssh</code> nos permitira usar una clave publica o privada para conectarnos sin necesidad de contraseña a un equipo.</p>',
        mini:{ boton:"¿Como creo una clave?", titulo:"Crear una clave SSH",
               cast:'cast/tema2/ssh/sshkeygen.cast',
               exp:'<h3>Solo el ejecutable</h3><p>Con <code>-b</code> (de <em>binary</em>) <code>whereis</code> enseña solo la ruta del ejecutable, sin la página del manual.</p>' } },
      { cast:"cast/tema2/ssh/sshcomando.cast",
        exp:'<h3>Ejecutar un comando por SSH</h3><p>Podremos ejecutar un comando si usamos comillas despues de la dirección IP.</p>' },
      { cast:"cast/tema2/ssh/sshcomando2.cast",
        exp:'<h3>Sin pseudo-terminal</h3><p>Podemos usar un comando sin pseudo-terminal con el parametro <code>-t<code>.</p>' },
    ]},
    { nombre:"sed", resumen:"Editor de texto", diapositivas:[
      { cast:"cast/tema2/sed/sed1.cast",
        exp:'<h3>Editor de texto SED</h3><p>El comando <code>sed</code> es un editor de texto no interactivo que procesa datos línea por línea desde un archivo o la entrada estándar.</p><p>Normalmente se suele emplear con expresiones regulares.</p>' },
      { cast:"cast/tema2/sed/sed2.cast",
        exp:'<h3>Borrando líneas</h3><p>Podemos borrar líneas de un fichero con el parametro <code>d</code> dentro de la expresión regular que vayamos a poner.</p><p>Si ponemos un digito antes del parametro podremos eliminar una línea que queramos (o las que queramos)...</p>',
        mini:{ boton:"Formas de borrar líneas", titulo:"Formas de eliminación",
               cast:'cast/tema2/sed/lineas/sedlin1.cast',
               exp:'<h3>Expresiones regulares</h3><p>Con expresiones regulares podremos eliminar líneas de diferentes tipos, como las que se muestran en pantalla.</p>' } },
      { cast:"cast/tema2/sed/sed3.cast",
        exp:'<h3>Imprimir resultado del SED</h3><p>Podemos imprimir en pantalla el resultado de un comando <code>sed</code> con el mini parametro de <code>p</code>.</p>',
        mini:{ boton:"Formas de imprimir líneas", titulo:"Formas de imprimir",
               cast:'cast/tema2/sed/lineas/sedlin2.cast',
               exp:'<h3>Expresiones regulares</h3><p>Con expresiones regulares podremos imprimir líneas tambien.</p>' } },
      { cast:"cast/tema2/sed/sed4.cast",
        exp:'<h3>Sustituir líneas</h3><p>Podemos sustituir cualquier parte de un documento con <code>s</code> y tambien líneas enteras.</p><p>Se tiene que seguir una sintaxis especifica en donde primero va la parte antigua, y despues la parte nueva a reemplazar.</p>',
        mini:{ boton:"Más formas de sustitución", titulo:"Formas de sustituir",
               cast:'cast/tema2/sed/lineas/sedlin3.cast',
               exp:'<h3>Expresiones regulares</h3><p>Con expresiones regulares podremos sustituir líneas tambien.</p>' } },
    ]}
  ]},
  
  { titulo:"Sistemas de ficheros", tema:"Tema 2", comandos:[
    { nombre:"mount", resumen:"Montar dispositivos", diapositivas:[
      { cast:"cast/particiones/mount1.cast",
        exp:'<h3>Como montar un dispositivo</h3><p>Para montar un dispositivo siempre usaremos <code>mount</code> con la sintaxis <code>"ruta en el sistema del dispositivo" "donde lo queremos montar"</code></p>' },
      { cast:"cast/particiones/mount2.cast",
        exp:'<h3>Montando en solo lectura</h3><p>La opción <code>-r</code> nos permite montar un dispositivo en solo lectura, util cuando no queremos modificar nada.</p>' }
    ]},
    { nombre:"lsblk", resumen:"Listar los discos", diapositivas:[
      { cast:"cast/particiones/lsblk1.cast",
        exp:'<h3>Listando dispositivos</h3><p>Para listar dispositivos podemos usar este comando simple y podremos ver que es lo que tenemos y sus nombres técnicos.</p>' },
      { cast:"cast/particiones/lsblk2.cast",
        exp:'<h3>Ver tambien UUID</h3><p>La opción <code>-f</code> nos permite ver los UUID de los dispositivos.</p>' }
    ]},
    { nombre:"blkid", resumen:"Listar por UUID", diapositivas:[
      { cast:"cast/particiones/blkid1.cast",
        exp:'<h3>Listando por UUID</h3><p>Es una forma de ver los dispositivos que tenemos, ya que unicamente podremos ver su UUID.</p><p><b>NOTA</b>: Tenemos que usarlo con <code>sudo</code>, si no no podremos usar el comando.</p>' },
    ]},
    { nombre:"fstab", resumen:"Fichero de arranque de montajes", diapositivas:[
      { fichero:"fstab.txt",
        exp:'<h3>El fichero de montajes</h3><p>Aquí se muestran todos los dispositivos y rutas que estan montadas en el sistema, es digamos un archivo de configuración que indica cómo deben montarse en el sistema los discos.</p>' },
    ]},
    { nombre:"mkfs", resumen:"Crear un sistema de archivo", diapositivas:[
      { cast:"cast/particiones/mkfs1.cast",
        exp:'<h3>Creando sistema de ficheros</h3><p>Cuando tenemos un disco o dispositivo que queremos usar pero es la primera vez que lo vamos a usar, tendremos que crear un sistema de archivos.</p><p>Para ello tenemos este comando que nos permite convertirlo en multiples formatos como:<ul><li>FAT (12, 16, 32)</li><li>exFAT</li><li>ext (2, 3 ,4)</li><li>NTFS</li><li>Muchos mas...</li></p>',
        mini:{ boton:"¿Y para los formatos de FAT?", titulo:"Formatos de FAT",
               cast:'cast/particiones/mkfs_fat.cast',
               exp:'<h3>FAT</h3><p>Para formatear el dispositivo en FAT tendríamos que usar la opción <code>-F</code>, además de poner si queremos FAT12, FAT16 o FAT32.</p>' } },
    ]},
    { nombre:"fdisk", resumen:"Crear particiones", diapositivas:[
      { cast:"cast/particiones/fdisk1.cast",
        exp:'<h3>Creando particiones</h3><p>Podemos crear particiones y tablas de particiones con este comando y de forma interactiva.</p>'},
      { cast:"cast/particiones/fdisk2.cast",
        exp:'<h3>Consultando las particiones</h3><p>Con la opción <code>p</code> podemos consultar cuantas particiones y de que tipo son las que tiene el disco.</p>',
        mini:{ boton:"¿Y que sucede despues?", titulo:"Dándole formato",
               cast:'cast/particiones/fdisk_mkfs.cast',
               exp:'<h3>Se le da formato</h3><p>Despues de crear las particiones con <code>fdisk</code> tenemos que especificar que tipo de gestor de archivos se va a usar, para ello usamos la herramienta <code>mkfs</code> especificando la partición.</p>' } },
    ]},
  ]}
];
