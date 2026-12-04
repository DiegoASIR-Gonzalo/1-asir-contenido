/* Extensiones del mundo virtual de Por Libre. Las actividades conservan su motor. */
(() => {
  'use strict';
  const manuales = {
    cat: 'cat [-nbsET] [archivo…]\n-n numera líneas; -b solo las no vacías; -s comprime blancos; -E muestra finales; -T tabuladores. - lee la entrada de la tubería.',
    grep: 'grep [-EFinvowxclqHh] [-A n] [-B n] [-C n] [-m n] [-e patrón] [-f archivo] patrón [archivo…]\n-r recorre carpetas. BRE por defecto, -E para ERE, -F para texto literal. Clases [[:digit:]], grupos, alternativas, anclas y referencias inversas.',
    sed: "sed [-nE] [-i[.bak]] [-e programa] [-f archivo] [programa] [archivo…]\nDirecciones numéricas, $, /patrón/, intervalos e inversión !. Acciones p, d, s, a, i, c, q y =.\nEjemplos: sed -n '2,5p' archivo; sed -i.bak 's/error/ERROR/g' archivo",
    awk: 'awk [-F separador] [-v nombre=valor] [-f programa] programa [archivo…]\nBEGIN y END, patrones ERE, condiciones && y ||, campos $0/$1/$NF, NR/FNR/NF/FILENAME, FS/OFS/ORS.\nprint, printf, asignaciones, sumas, contadores, arrays, if, next, exit y for (clave in array).\nFunciones length, tolower, toupper, substr, index, split, sprintf, int, sqrt, match, sub y gsub.\nEjemplo: awk -F, \'NR>1 {suma += $3} END {print suma}\' datos.csv',
    rsync: 'rsync [-avrnluip] [--delete] [--exclude patrón] [--include patrón] [--ignore-existing] origen… destino\nSincroniza rutas virtuales locales. -a conserva permisos y enlaces, -n muestra una simulación sin cambios, -u omite destinos más recientes, -i detalla cambios.\nLa barra final del origen copia su contenido. Sin barra copia también la carpeta. --delete elimina sobrantes en las carpetas sincronizadas, respetando exclusiones.\nLas rutas remotas usuario@host: requieren una conexión real y se rechazan.',
    less: 'less [-N] [+/patrón] archivo\nVisor con Espacio/AvPág, b/RePág, ↑/↓, g/G, /patrón, n/N y q. También admite cat archivo | less. Las búsquedas usan ERE.',
    regex: 'BRE: grep y sed. Los grupos y cuantificadores extendidos se escriben \\(…\\), \\+, \\?, \\{m,n\\}, \\|.\nERE: grep -E, sed -E y awk. Usa (…), +, ?, {m,n}, |.\nComunes: ^inicio, fin$, ., *, [abc], [^abc], [[:digit:]], [[:alpha:]], [[:space:]], \\1.\nCita los patrones: grep -E \'^(ERROR|WARN)\' /var/log/aplicacion.log\nLa implementación cubre los patrones del simulador y rechaza las construcciones no compatibles.',
    rutas: 'Inicio: ~ o /home/usuario. Ocultos: ls -la ~; ls -la ~/.ssh\n~/.bashrc, ~/.profile, ~/.bash_aliases, ~/.bash_history, ~/.ssh/config, ~/.ssh/known_hosts, ~/.ssh/authorized_keys.\nDatos de práctica: ~/Documentos/practicas/{usuarios.csv,ventas.csv,servidores.txt,web.html}, /var/log/aplicacion.log y /etc/passwd.\nLas configuraciones y claves de muestra son ficticias. Los archivos viven en la sesión del navegador.'
  };

  function crear() {
    const e = crearEstado();
    e.porLibre = true;
    const dir = (ruta, modo = '755') => { e.fs[ruta] = { tipo:'dir', modo }; };
    const archivo = (ruta, contenido, modo = '644') => { e.fs[ruta] = { tipo:'file', contenido, modo }; };
    ['boot','media','mnt','opt','proc','root','run','sbin','srv','sys','var','var/log','var/tmp','var/backups','usr/lib','usr/local','usr/local/bin','usr/sbin','etc/ssh','etc/skel'].forEach(p => dir('/' + p));
    e.fs['/root'].modo = '700';
    for (const usuario of ['usuario','rafa']) {
      const home = '/home/' + usuario;
      ['.ssh','.config','.cache','.local','.local/share','Documentos/practicas','copias'].forEach(p => dir(home + '/' + p, p === '.ssh' ? '700' : '755'));
      archivo(home + '/.bashrc', '# Configuración de Bash\nHISTSIZE=1000\nHISTFILESIZE=2000\nalias ll="ls -la"\nalias la="ls -A"\n');
      archivo(home + '/.bash_aliases', "alias buscar='grep -n'\n");
      archivo(home + '/.profile', '# Variables de la sesión\nPATH="$HOME/.local/bin:$PATH"\n');
      archivo(home + '/.bash_history', '', '600');
      archivo(home + '/.ssh/config', 'Host laboratorio\n    HostName 192.0.2.10\n    User alumno\n    Port 22\n    IdentityFile ~/.ssh/id_ed25519\n', '600');
      archivo(home + '/.ssh/authorized_keys', '# Claves públicas autorizadas de práctica\n', '600');
      archivo(home + '/.ssh/known_hosts', '# Registro de hosts ficticio para ejercicios\n', '600');
      archivo(home + '/.ssh/id_ed25519', 'CLAVE FICTICIA DE PRÁCTICA; SIN VALIDEZ CRIPTOGRÁFICA\n', '600');
      archivo(home + '/.ssh/id_ed25519.pub', '# Clave pública ficticia de ' + usuario + '\n');
    }
    archivo('/etc/passwd', 'root:x:0:0:root:/root:/bin/bash\nusuario:x:1000:1000:Alumno:/home/usuario:/bin/bash\nrafa:x:1001:1001:Rafa:/home/rafa:/bin/bash\nwww-data:x:33:33:Servidor web:/var/www:/usr/sbin/nologin\n');
    archivo('/etc/group', 'root:x:0:\nsudo:x:27:usuario\nusuario:x:1000:\nrafa:x:1001:\n');
    archivo('/etc/ssh/sshd_config', '# Servidor SSH de práctica\nPort 22\nPermitRootLogin no\nPasswordAuthentication yes\n');
    const base = MUNDO_HOME + '/Documentos/practicas/';
    archivo(base + 'usuarios.csv', 'nombre,departamento,edad,correo\nAna,sistemas,24,ana@example.com\nLuis,redes,31,luis@example.com\nMarta,sistemas,28,marta@example.org\nPablo,soporte,22,pablo@example.org\n');
    archivo(base + 'ventas.csv', 'producto,categoria,importe\nTeclado,perifericos,25\nMonitor,pantallas,180\nRaton,perifericos,15\nMonitor,pantallas,200\n');
    archivo(base + 'servidores.txt', '# nombre ip estado\nweb01 192.0.2.10 activo\ndb01 192.0.2.20 activo\nbackup01 192.0.2.30 mantenimiento\n\nweb02 192.0.2.11 inactivo\n');
    archivo(base + 'web.html', '<!DOCTYPE html>\n<html>\n<body><h1>Laboratorio ASIR</h1></body>\n</html>\n');
    archivo('/var/log/aplicacion.log', Array.from({length:80}, (_, i) =>
      '2026-12-04 10:' + String(i % 60).padStart(2,'0') + ':00 ' + (i % 9 === 0 ? 'ERROR' : i % 5 === 0 ? 'WARN' : 'INFO') + ' servicio=web evento=' + (i % 9 === 0 ? 'conexion_rechazada' : 'peticion') + ' id=' + (i + 1)).join('\n') + '\n');
    e.alias.ll = 'ls -la'; e.alias.la = 'ls -A';
    e.vars.PATH = '/usr/local/bin:/usr/bin:/bin';
    e.vars.SHELL = '/bin/bash'; e.vars.HOSTNAME = '1º-ASIR';
    archivo('/etc/hostname', e.vars.HOSTNAME + '\n');
    for (const nombre of ['awk','grep','sed','rsync','cat','less']) archivo('/usr/bin/' + nombre, '', '755');
    return e;
  }

  function cat(e, args, stdin) {
    const flags = new Set(), archivos = [];
    let fin = false;
    const largas = { '--number':'n', '--number-nonblank':'b', '--squeeze-blank':'s', '--show-ends':'E', '--show-tabs':'T', '--show-all':'A' };
    for (let arg of args) {
      if (!fin && arg === '--') { fin = true; continue; }
      if (!fin && arg.startsWith('-') && arg !== '-') {
        arg = largas[arg] ? '-' + largas[arg] : arg;
        for (const f of arg.slice(1)) {
          if (!'nbsETvetA'.includes(f)) throw new Error('opción no soportada: -' + f);
          flags.add(f);
        }
      } else archivos.push(arg);
    }
    if (flags.has('A')) ['v','E','T'].forEach(f => flags.add(f));
    if (flags.has('e')) { flags.add('v'); flags.add('E'); }
    if (flags.has('t')) { flags.add('v'); flags.add('T'); }
    let numero = 0, blanco = false;
    return fuentesFiltro(e, archivos, stdin).flatMap(f => lineasFiltro(f.texto)).map(l => {
      if (flags.has('s') && !l.texto && blanco) return '';
      blanco = !l.texto;
      let texto = l.texto;
      if (flags.has('v')) texto = texto.replace(/[\x00-\x08\x0b-\x1f\x7f]/g, c => c === '\x7f' ? '^?' : '^' + String.fromCharCode(c.charCodeAt(0) + 64));
      if (flags.has('T')) texto = texto.replace(/\t/g, '^I');
      const numerar = flags.has('b') ? !!l.texto : flags.has('n');
      return (numerar ? String(++numero).padStart(6) + '\t' : '') + texto + (flags.has('E') ? '$' : '') + l.fin;
    }).join('');
  }

  function rsync(e, args) {
    const flags = new Set(), filtros = [], rutas = [];
    const largas = {archive:'a', recursive:'r', verbose:'v', 'dry-run':'n', links:'l', perms:'p', times:'t', update:'u', 'itemize-changes':'i', 'ignore-existing':'ignore', delete:'delete', 'existing':'existing', 'checksum':'c', 'human-readable':'h', compress:'z'};
    let fin = false;
    for (let i=0; i<args.length; i++) {
      const arg = args[i];
      if (!fin && arg === '--') { fin = true; continue; }
      const filtro = !fin && /^--(exclude|include)(?:=(.*))?$/.exec(arg);
      if (filtro) {
        const patron = filtro[2] ?? args[++i];
        if (patron == null) throw new Error('falta el patrón de ' + filtro[1]);
        filtros.push({ incluir:filtro[1] === 'include', patron }); continue;
      }
      if (!fin && arg.startsWith('--')) {
        const f = largas[arg.slice(2)];
        if (!f) throw new Error('opción no soportada: ' + arg);
        flags.add(f);
      } else if (!fin && arg.startsWith('-')) {
        for (const f of arg.slice(1)) {
          if (!'avrnluipthzcoDg'.includes(f)) throw new Error('opción no soportada: -' + f);
          flags.add(f);
        }
      } else rutas.push(arg);
    }
    if (rutas.length < 2) throw new Error('indica origen y destino');
    if (rutas.some(r => r.includes(':'))) throw new Error('las transferencias remotas requieren una conexión real; usa rutas locales virtuales');
    if (flags.has('a')) 'rlptgoD'.split('').forEach(f => flags.add(f));
    const destinoRaw = rutas.pop(), destino = rutaAbs(destinoRaw, e.cwd);
    const fuentes = rutas.flatMap(raw => expandirGlob(e, raw).map(path => ({ path, barra:raw.endsWith('/') })));
    const base = e.fs[destino];
    if (fuentes.length > 1 && base?.tipo !== 'dir') throw new Error('varios orígenes requieren un directorio de destino existente');
    if (!esDir(e, padreDe(destino))) throw new Error(destinoRaw + ': el directorio padre no existe');
    const copia = {...e.fs}, esperados = new Set(), raices = [], cambios = [];
    const excluido = (rel, dir) => {
      for (const regla of filtros) {
        let pat = regla.patron;
        if (pat.endsWith('/') && !dir) continue;
        pat = pat.replace(/\/$/, '');
        const prueba = pat.startsWith('/') || pat.includes('/') ? rel : nombreDe(rel);
        if (patronRegex(pat.replace(/^\//, '')).test(prueba)) return !regla.incluir;
      }
      return false;
    };
    const copiar = (origen, objetivo, rel) => {
      const item = e.fs[origen];
      if (!item) throw new Error(origen + ': No such file or directory');
      if (excluido(rel, item.tipo === 'dir')) return;
      if (item.tipo === 'dir' && !flags.has('r')) throw new Error('omite directorio ' + origen + '; usa -r o -a');
      if (item.tipo === 'link' && !flags.has('l')) return;
      esperados.add(objetivo);
      const previo = copia[objetivo];
      if (previo && (previo.tipo === 'dir') !== (item.tipo === 'dir')) throw new Error(objetivo + ': tipo incompatible');
      if (item.tipo !== 'dir' && ((flags.has('ignore') && previo) || (flags.has('existing') && !previo))) return;
      if (flags.has('u') && previo && Number(previo.mtime || 0) > Number(item.mtime || 0)) return;
      const nuevo = {...item};
      if (!flags.has('p')) nuevo.modo = previo?.modo || modoConUmask(item.tipo === 'dir' ? 0o777 : 0o666, e);
      if (!flags.has('t')) nuevo.mtime = previo?.mtime || Date.now();
      const distinto = !previo || previo.contenido !== nuevo.contenido || previo.destino !== nuevo.destino || previo.modo !== nuevo.modo || (flags.has('t') && previo.mtime !== nuevo.mtime);
      if (distinto) { copia[objetivo] = nuevo; cambios.push((flags.has('i') ? (previo ? (item.tipo === 'dir' ? '.d..p...... ' : '>f.s....... ') : (item.tipo === 'dir' ? 'cd+++++++++ ' : '>f+++++++++ ')) : '') + (rel || './') + (item.tipo === 'dir' ? '/' : '')); }
      if (item.tipo === 'dir') for (const hijo of listarHijos(e, origen, true)) copiar(hijo, objetivo.replace(/\/$/,'') + '/' + nombreDe(hijo), rel ? rel + '/' + nombreDe(hijo) : nombreDe(hijo));
    };
    for (const fuente of fuentes) {
      const item = e.fs[fuente.path];
      if (!item) throw new Error(fuente.path + ': No such file or directory');
      let objetivo = destino;
      if (!fuente.barra && (base?.tipo === 'dir' || destinoRaw.endsWith('/'))) objetivo = destino.replace(/\/$/,'') + '/' + nombreDe(fuente.path);
      if (item.tipo === 'dir' && (objetivo === fuente.path || objetivo.startsWith(fuente.path + '/'))) throw new Error('el destino está dentro del origen');
      if (destinoRaw.endsWith('/') && !base) copia[destino] = {tipo:'dir',modo:modoConUmask(0o777,e)};
      copiar(fuente.path, objetivo, fuente.barra ? '' : nombreDe(fuente.path));
      if (item.tipo === 'dir') raices.push({origen:fuente.path, destino:objetivo, prefijo:fuente.barra ? '' : nombreDe(fuente.path)});
    }
    if (flags.has('delete')) for (const raiz of raices) {
      for (const p of Object.keys(copia).sort((a,b) => a.length-b.length)) {
        if (!p.startsWith(raiz.destino + '/') || esperados.has(p)) continue;
        const relativo = p.slice(raiz.destino.length + 1);
        const partes = relativo.split('/');
        const protegido = partes.some((_,i) => {
          const rel = partes.slice(0,i+1).join('/');
          return excluido((raiz.prefijo ? raiz.prefijo + '/' : '') + rel, i < partes.length-1 || copia[p].tipo === 'dir');
        });
        if (protegido) continue;
        // Un directorio con descendientes excluidos debe conservarse.
        if (copia[p].tipo === 'dir' && Object.keys(copia).some(k => k.startsWith(p + '/') && excluido((raiz.prefijo ? raiz.prefijo + '/' : '') + k.slice(raiz.destino.length+1), copia[k].tipo === 'dir'))) continue;
        delete copia[p]; cambios.push('deleting ' + relativo);
      }
    }
    if (!flags.has('n')) e.fs = copia;
    return flags.has('v') || flags.has('i') || flags.has('n') ? cambios.join('\n') + (cambios.length ? '\n' : '') : '';
  }

  function grep(e, args, stdin) {
    args=args.flatMap(a=>{
      const combinado=/^-([ivnEFGwx]+)([ABCm])([0-9]+)$/.exec(a);
      return combinado ? ['-'+combinado[1], '-'+combinado[2], combinado[3]] : [a];
    });
    const opciones=[], archivos=[], flags=new Set();
    let antes=0, despues=0, maximo=Infinity, fin=false, patronExplicito=false;
    const filtros=[];
    for (let i=0; i<args.length; i++) {
      let a=args[i];
      if (!fin && a==='--') { fin=true; continue; }
      const contexto=!fin && /^(?:-([ABCm])|--(after-context|before-context|context|max-count))(?:=?([0-9]+))?$/.exec(a);
      if (contexto) {
        const n=Number(contexto[3] ?? args[++i]);
        if (!Number.isInteger(n) || n<0) throw new Error('el contexto y el límite deben ser enteros positivos');
        const op=contexto[1] || ({'after-context':'A','before-context':'B',context:'C','max-count':'m'})[contexto[2]];
        if(op==='A'||op==='C') despues=n;
        if(op==='B'||op==='C') antes=n;
        if(op==='m') maximo=n;
        continue;
      }
      const filtro=!fin && /^--(include|exclude)(?:=(.*))?$/.exec(a);
      if(filtro) { const patron=filtro[2] ?? args[++i]; if(patron==null) throw new Error('falta patrón'); filtros.push({incluir:filtro[1]==='include',re:patronRegex(patron)}); continue; }
      if(!fin && ['-e','-f','--regexp','--file'].includes(a)) {
        const valor=args[++i]; if(valor==null) throw new Error('falta patrón o archivo'); opciones.push(a,valor); patronExplicito=true; continue;
      }
      if(!fin && /^-(?:e|f).|^--(?:regexp|file)=/.test(a)) { opciones.push(a); patronExplicito=true; continue; }
      if(!fin && a.startsWith('--')) {
        const mapa={'--recursive':'r','--dereference-recursive':'R','--count':'c','--files-with-matches':'l','--files-without-match':'L','--quiet':'q','--silent':'q','--line-number':'n','--with-filename':'H','--no-filename':'h','--only-matching':'o'};
        if(mapa[a]) flags.add(mapa[a]); else opciones.push(a);
        continue;
      }
      if(!fin && a.startsWith('-') && a!=='-') {
        for(const f of a.slice(1)) { if('rRclLqnHho'.includes(f)) flags.add(f); else opciones.push('-'+f); }
      } else archivos.push(a);
    }
    if(!patronExplicito) { if(!archivos.length) throw new Error('falta el patrón'); opciones.push('-e',archivos.shift()); }
    // Validar el patrón incluso si no hay entradas o -m 0.
    const validacion=cmd_grep(e,opciones,'');
    if(validacion.code===2) return validacion;
    const fuentes=[], errores=[];
    const visitar=(ruta,raw,ancestros=new Set())=>{
      const real=resolverEnlace(e,ruta), item=e.fs[real];
      if(!item) { errores.push(raw+': No such file or directory'); return; }
      if(item.tipo==='dir') {
        if(!flags.has('r')&&!flags.has('R')) { errores.push(raw+': Is a directory'); return; }
        if(ancestros.has(real)) return;
        const siguientes=new Set(ancestros); siguientes.add(real);
        for(const hijo of listarHijos(e,real,true)) if(flags.has('R') || e.fs[hijo].tipo!=='link') visitar(hijo,raw.replace(/\/$/,'')+'/'+nombreDe(hijo),siguientes);
      } else {
        const incluidos=filtros.filter(f=>f.incluir), excluidos=filtros.filter(f=>!f.incluir);
        if(incluidos.length && !incluidos.some(f=>f.re.test(nombreDe(ruta)))) return;
        if(excluidos.some(f=>f.re.test(nombreDe(ruta)))) return;
        fuentes.push({raw,texto:item.contenido||''});
      }
    };
    if(!archivos.length && (flags.has('r')||flags.has('R'))) archivos.push('.');
    if(!archivos.length) fuentes.push({raw:'',texto:stdin||''});
    for(const raw of archivos) {
      if(raw==='-') fuentes.push({raw:'(standard input)',texto:stdin||''});
      else for(const path of expandirGlob(e,raw)) visitar(path,/[*?[]/.test(raw)?rutaVisible(path):raw);
    }
    const salida=[]; let total=0;
    for(const fuente of fuentes) {
      const registros=lineasFiltro(fuente.texto);
      const r=cmd_grep(e,[...opciones,'-n'],fuente.texto);
      if(r.code===2) return r;
      const encontrados=r.out.split('\n').map(l=>/^(\d+):/.exec(l)).filter(Boolean).map(m=>Number(m[1])-1).slice(0,maximo);
      const seleccionados=new Set(encontrados); total+=seleccionados.size;
      const nombre=flags.has('H') || (!flags.has('h') && (fuentes.length>1 || flags.has('r') || flags.has('R')));
      if(flags.has('q') && seleccionados.size) return exito();
      if(flags.has('L')) { if(!seleccionados.size) salida.push(fuente.raw); continue; }
      if(flags.has('l')) { if(seleccionados.size) salida.push(fuente.raw); continue; }
      if(flags.has('c')) { salida.push((nombre?fuente.raw+':':'')+seleccionados.size); continue; }
      if(flags.has('q')) continue;
      let previo=-2;
      registros.forEach((registro,i)=>{
        const coincide=seleccionados.has(i);
        if(!coincide && !encontrados.some(n=>i>=n-antes && i<=n+despues)) return;
        if(flags.has('o') && !coincide) return;
        if((antes||despues) && previo>=0 && i>previo+1) salida.push('--');
        const sep=coincide?':':'-';
        const prefijo=(nombre?fuente.raw+sep:'')+(flags.has('n')?(i+1)+sep:'');
        if(flags.has('o')) {
          const solo=cmd_grep(e,[...opciones,'-o'],registro.texto+'\n');
          if(solo.out) salida.push(...solo.out.split('\n').map(l=>prefijo+l));
        } else salida.push(prefijo+registro.texto);
        previo=i;
      });
    }
    return {out:salida.join('\n'),err:errores.map(x=>'grep: '+x).join('\n'),code:errores.length?2:total?0:1};
  }

  function compilarSed(script, extendida) {
    const comandos=[];
    let resto=script.trim();
    while(resto) {
      // Las acciones de texto terminan en fin de línea, tal como en GNU sed.
      const direccion='(?:[0-9]+|\\$|/[^/]*(?:\\\\/[^/]*)*/)';
      const prefijo='(?:'+direccion+'(?:\\s*,\\s*'+direccion+')?)?\\s*!?\\s*';
      const especial=new RegExp('^('+prefijo+')(a|i|c|q|=)([\\s\\S]*)$').exec(resto);
      if(especial) {
        const op=especial[2], cola=especial[3];
        const corte=op==='q'||op==='=' ? cola.search(/[;\n]/) : cola.indexOf('\n');
        const texto=(corte<0?cola:cola.slice(0,corte)).trimStart().replace(/^\\/, '');
        if((op==='q'||op==='=') && texto.trim()) throw new Error('argumento no soportado para '+op);
        const cmd=programaSed(especial[1]+'p',extendida)[0];
        comandos.push({...cmd,op,texto});
        resto=corte<0?'':cola.slice(corte+1).trim(); continue;
      }
      // Buscar el primer separador que deje un programa estándar válido.
      let encontrado=false;
      for(let i=0;i<=resto.length;i++) {
        if(i<resto.length && !';\n'.includes(resto[i])) continue;
        try {
          const fragmento=resto.slice(0,i);
          let parsed;
          try { parsed=programaSed(fragmento,extendida); }
          catch(error) {
            if(!/flags de sustitución no soportados/.test(error.message)) throw error;
            const flags=/([gpIi]+)\s*$/.exec(fragmento);
            if(!flags || !flags[1].includes('p')) throw error;
            parsed=programaSed(fragmento.slice(0,flags.index)+flags[1].replace(/p/g,''),extendida);
            parsed[parsed.length-1].imprimir=true;
          }
          comandos.push(...parsed); resto=resto.slice(i+1).trim(); encontrado=true; break;
        } catch(error) { if(i===resto.length) throw error; }
      }
      if(!encontrado) throw new Error('programa sed inválido');
    }
    return comandos;
  }

  function ejecutarSed(texto, comandos, silencioso) {
    const registros=lineasFiltro(texto), salida=[];
    const coincide=(a,n,linea)=>a.tipo==='numero'?n===a.n:a.tipo==='ultima'?n===registros.length:a.re.test(linea);
    for(let i=0;i<registros.length;i++) {
      let linea=registros[i].texto, borrada=false, terminar=false;
      const despues=[];
      for(const cmd of comandos) {
        const inicia=!cmd.activo && (!cmd.a || coincide(cmd.a,i+1,linea));
        let elegida=cmd.b ? cmd.activo||inicia : !cmd.a||coincide(cmd.a,i+1,linea);
        if(cmd.b && elegida) {
          cmd.activo=true;
          if((!inicia||cmd.b.tipo!=='regex') && (cmd.b.tipo==='numero'?i+1>=cmd.b.n:coincide(cmd.b,i+1,linea))) cmd.activo=false;
        }
        if(cmd.invertir) elegida=!elegida;
        if(!elegida) continue;
        if(cmd.op==='s') {
          const coincide=cmd.re.test(linea);
          linea=sustituirPosix(linea,cmd.re,cmd.reemplazo,cmd.global);
          if(cmd.imprimir && coincide) salida.push(linea+registros[i].fin);
        }
        else if(cmd.op==='p') salida.push(linea+registros[i].fin);
        else if(cmd.op==='=') salida.push(String(i+1)+'\n');
        else if(cmd.op==='a') despues.push(cmd.texto+'\n');
        else if(cmd.op==='i') salida.push(cmd.texto+'\n');
        else if(cmd.op==='q') { terminar=true; break; }
        else if(cmd.op==='c') { if(!cmd.b||!cmd.activo||cmd.invertir) salida.push(cmd.texto+'\n'); borrada=true; break; }
        else if(cmd.op==='d') { borrada=true; break; }
      }
      if(!borrada && !silencioso) salida.push(linea+registros[i].fin);
      salida.push(...despues);
      if(terminar) break;
    }
    return salida.join('');
  }

  function sed(e, args, stdin) {
    const scripts=[], archivos=[];
    let silencioso=false, extendida=false, editar=false, sufijo='', fin=false;
    for(let i=0;i<args.length;i++) {
      const a=args[i];
      if(!fin && a==='--') {fin=true;continue;}
      if(!fin && a.startsWith('-') && a!=='-') {
        for(let j=1;j<a.length;j++) {
          const op=a[j];
          if(op==='n') silencioso=true;
          else if(op==='E'||op==='r') extendida=true;
          else if(op==='i') {editar=true;sufijo=a.slice(j+1);break;}
          else if(op==='e'||op==='f') {
            const valor=a.slice(j+1)||args[++i];
            if(valor==null) throw new Error('falta argumento después de -'+op);
            scripts.push(op==='f'?fuentesFiltro(e,[valor],stdin).map(f=>f.texto).join('\n'):valor); break;
          } else throw new Error('opción no soportada: -'+op);
        }
      } else archivos.push(a);
    }
    if(!scripts.length) {if(!archivos.length) throw new Error('falta programa');scripts.push(archivos.shift());}
    const programa=()=>scripts.flatMap(s=>compilarSed(s,extendida));
    programa();
    const fuentes=fuentesFiltro(e,archivos,stdin);
    if(!editar) return ejecutarSed(fuentes.map(f=>f.texto).join(''),programa(),silencioso);
    if(!archivos.length || fuentes.some(f=>!f.path)) throw new Error('-i requiere archivos');
    if(sufijo && fuentes.some(f=>e.fs[f.path+sufijo]?.tipo==='dir')) throw new Error('la copia de seguridad es un directorio');
    const cambios=fuentes.map(f=>({...f,nuevo:ejecutarSed(f.texto,programa(),silencioso)}));
    for(const f of cambios) {
      if(sufijo) e.fs[f.path+sufijo]={...e.fs[f.path]};
      e.fs[f.path]={...e.fs[f.path],contenido:f.nuevo};
    }
    return '';
  }

  const originales = {};
  function registrar(nombre, funcion, texto = true) {
    originales[nombre] = CMD_SIM[nombre];
    CMD_SIM[nombre] = (e, args, stdin) => {
      if (!e.porLibre) return originales[nombre] ? originales[nombre](e,args,stdin) : fallo(nombre + ': orden no encontrada');
      try {
        const valor = funcion(e,args,stdin);
        const r = typeof valor === 'string' ? exito(valor) : valor;
        return {...r, out:texto ? escaparHtml(r.out || '') : r.out};
      } catch (error) { return errorFiltro(nombre,error); }
    };
  }
  registrar('cat',cat);
  registrar('rsync',rsync);
  registrar('sed',sed);
  registrar('awk',(e,args,stdin) => PorLibreAwk.ejecutar(e,args,stdin));
  registrar('grep',grep);
  registrar('egrep',(e,args,stdin) => grep(e,['-E',...args],stdin));
  registrar('fgrep',(e,args,stdin) => grep(e,['-F',...args],stdin));
  registrar('rgrep',(e,args,stdin) => grep(e,['-r',...args],stdin));
  registrar('echo',cmd_echo);
  registrar('less',(e,args,stdin) => {
    const resultado=cmd_less(e,args,stdin);
    const numerar=args.includes('-N');
    const texto=numerar ? cmd_less(e,args.filter(a=>a!=='-N'),stdin).out : resultado.out;
    const primera=numerar ? Number(/^\s*(\d+)/.exec(resultado.out)?.[1] || 1) : 1;
    e.visor={texto,numerar,primera};
    return resultado;
  });
  registrar('man',(e,args) => manuales[args[0]] || 'Manuales disponibles: ' + Object.keys(manuales).join(', '));
  function ejecutar(e, comando) {
    e.visor=null;
    const resultado = ejecutarEntrada(e,comando);
    e.fs[MUNDO_HOME + '/.bash_history'] = {tipo:'file', modo:'600', contenido:e.historial.join('\n') + '\n'};
    const tokens = tokenizar(comando);
    const segmentos = tokens.join(' ').split(' | ');
    const ultimo = segmentos[segmentos.length - 1];
    const paginador = /^less(?: |$)/.test(ultimo) && !tokens.some(t => [';', '&&', '||'].includes(t) || /^(?:[12&]?>>?|>&)/.test(t));
    return {...resultado, paginador, visor:paginador ? e.visor : null};
  }
  Object.assign(OPCIONES_CMD, {
    awk:'-F -v -f', grep:OPCIONES_CMD.grep + ' -A -B -C -m -o -q -f -e --include --exclude',
    sed:'-n -E -i -i.bak -e -f', rsync:'-a -v -r -n -u -i --delete --exclude --include --ignore-existing',
    cat:'-n -b -s -E -T -A', less:'-N'
  });
  window.PorLibreMotor = {crear, ejecutar, manuales};
})();
