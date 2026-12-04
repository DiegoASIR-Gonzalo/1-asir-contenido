'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const raiz=path.join(__dirname,'..');
const html=fs.readFileSync(path.join(raiz,'linux-terminal.html'),'utf8');
const ctx={console,document:{createElement(){return {set innerHTML(v){this.textContent=String(v).replace(/<[^>]*>/g,'').replace(/&(amp|lt|gt|quot|#39);/g,(_,s)=>({amp:'&',lt:'<',gt:'>',quot:'"','#39':"'"})[s]);}};}}};
ctx.window=ctx;
vm.createContext(ctx);
vm.runInContext(html.slice(html.indexOf('const MUNDO_HOME'),html.indexOf('// 1) Lectura y validación')),ctx);
vm.runInContext(html.slice(html.indexOf('const OPCIONES_CMD'),html.indexOf('// Eventos de la terminal de la actividad')),ctx);
for(const archivo of ['por-libre-awk.js','por-libre-motor.js']) vm.runInContext(fs.readFileSync(path.join(raiz,archivo),'utf8'),ctx);
const quitarHtml=vm.runInContext('quitarHtml',ctx);
const nuevo=()=>ctx.PorLibreMotor.crear();
const ejecutar=(e,cmd)=>ctx.PorLibreMotor.ejecutar(e,cmd);
const salida=(e,cmd)=>{const r=ejecutar(e,cmd);assert.equal(r.code,0,cmd+': '+r.err);return quitarHtml(r.out);};
const poner=(e,nombre,contenido)=>{e.fs['/home/usuario/'+nombre]={tipo:'file',modo:'644',contenido};};

test('mundo independiente con archivos ocultos, SSH y datos utilizables',()=>{
  const e=nuevo();
  assert.match(salida(e,'ls -a ~'),/\.ssh/);
  assert.equal(e.fs['/home/usuario/.ssh'].modo,'700');
  assert.equal(e.fs['/home/usuario/.ssh/id_ed25519'].modo,'600');
  assert.match(salida(e,'cat ~/.ssh/config'),/Host laboratorio/);
  assert.match(salida(e,'grep -n alias ~/.bashrc'),/alias ll/);
  assert.match(salida(e,'ls /'),/boot/);
  assert.equal(ctx.crearEstado().fs['/var/log/aplicacion.log'],undefined);
});
test('cat numera, comprime blancos y muestra tabuladores sin perder HTML',()=>{
  const e=nuevo();poner(e,'texto','uno\n\n\n\tdos\n');
  assert.equal(salida(e,'cat -nsET texto'),'     1\tuno$\n     2\t$\n     3\t^Idos$\n');
  assert.equal(salida(e,'cat -bn texto'),'     1\tuno\n\n\n     2\t\tdos\n');
  poner(e,'pagina','<b>hola</b> & adiós\n');
  assert.equal(salida(e,'cat pagina | grep hola'),'<b>hola</b> & adiós');
  salida(e,'cat pagina > copia');
  assert.equal(e.fs['/home/usuario/copia'].contenido,'<b>hola</b> & adiós\n');
});
test('grep combina contexto, límite, regex, recursión y exclusiones',()=>{
  const e=nuevo();poner(e,'texto','uno\nERROR uno\ntres\ncuatro\nERROR dos\nseis\n');
  assert.equal(salida(e,"grep -n -C 1 -m 1 ERROR texto"),'1-uno\n2:ERROR uno\n3-tres');
  assert.equal(salida(e,"grep -Eon 'ERROR (uno|dos)' texto"),'2:ERROR uno\n5:ERROR dos');
  assert.equal(salida(e,"grep -c -m 1 ERROR texto"),'1');
  assert.equal(ejecutar(e,'grep -m 0 ERROR texto').code,1);
  assert.match(salida(e,"grep -r --include='*.csv' Ana ~/Documentos/practicas"),/usuarios.csv:Ana/);
  assert.equal(ejecutar(e,"grep -E '[' texto").code,2);
});
test('sed sustituciones, rangos, edición con copia, archivos de programa y nuevas acciones',()=>{
  const e=nuevo();poner(e,'texto','uno\ndos\ntres\ncuatro\n');
  assert.equal(salida(e,"sed -n '2,3p' texto"),'dos\ntres\n');
  assert.equal(salida(e,"sed '2i antes' texto"),'uno\nantes\ndos\ntres\ncuatro\n');
  assert.equal(salida(e,"sed '2a despues' texto"),'uno\ndos\ndespues\ntres\ncuatro\n');
  assert.equal(salida(e,"sed '2,3c cambio' texto"),'uno\ncambio\ncuatro\n');
  assert.equal(salida(e,"sed '2q' texto"),'uno\ndos\n');
  assert.equal(salida(e,"sed -n '$=' texto"),'4\n');
  poner(e,'programa.sed','s/uno/UNO/g\n2d\n');
  salida(e,'sed -i.bak -f programa.sed texto');
  assert.equal(e.fs['/home/usuario/texto'].contenido,'UNO\ntres\ncuatro\n');
  assert.equal(e.fs['/home/usuario/texto.bak'].contenido,'uno\ndos\ntres\ncuatro\n');
});
test('awk BEGIN, END, campos, cálculos, variables y printf',()=>{
  const e=nuevo();poner(e,'datos','ana,7\nluis,9\nmarta,8\n');
  assert.equal(salida(e,"awk -F, 'BEGIN {OFS=\":\"} {print NR,$1,$2} END {print NR}' datos"),'1:ana:7\n2:luis:9\n3:marta:8\n3\n');
  assert.equal(salida(e,"awk -F, '{total += $2} END {print total/NR}' datos"),'8\n');
  assert.equal(salida(e,"awk -F, -v minimo=8 '$2 >= minimo {printf \"%s %.1f\\n\", toupper($1), $2}' datos"),'LUIS 9.0\nMARTA 8.0\n');
  assert.equal(salida(e,"awk -F, '$1 ~ /^(ana|marta)$/ {print substr($1,1,2), length($1)}' datos"),'an 3\nma 5\n');
});
test('awk arrays, if, next, funciones, archivos de programa y FNR',()=>{
  const e=nuevo();poner(e,'datos','ana,7\nluis,9\nana,8\n');
  assert.equal(salida(e,"awk -F, '{total[$1] += $2} END {for (nombre in total) print nombre,total[nombre]}' datos"),'ana 15\nluis 9\n');
  assert.equal(salida(e,"awk -F, '{if ($2 < 8) next; print $1}' datos"),'luis\nana\n');
  assert.equal(salida(e,"awk '{gsub(/ana/,\"ANA\"); print}' datos"),'ANA,7\nluis,9\nANA,8\n');
  poner(e,'programa.awk','BEGIN {FS=","}\n{print FNR,$1}\n');
  assert.equal(salida(e,'awk -f programa.awk datos datos'),'1 ana\n2 luis\n3 ana\n1 ana\n2 luis\n3 ana\n');
  assert.notEqual(ejecutar(e,"awk 'BEGIN {print 1/0}'").code,0);
});
test('rsync barra final, copia de directorio, dry-run e idempotencia',()=>{
  const e=nuevo();salida(e,'mkdir origen destino');poner(e,'origen/a','hola\n');
  const antes=JSON.stringify(e.fs, (k,v)=>k.endsWith('/.bash_history')?undefined:v);
  assert.match(salida(e,'rsync -avn origen/ destino/'),/a/);
  assert.equal(JSON.stringify(e.fs, (k,v)=>k.endsWith('/.bash_history')?undefined:v),antes);
  salida(e,'rsync -a origen/ destino/');
  assert.equal(e.fs['/home/usuario/destino/a'].contenido,'hola\n');
  assert.equal(salida(e,'rsync -av origen/ destino/'),'');
  salida(e,'rsync -a origen destino/');
  assert.ok(e.fs['/home/usuario/destino/origen/a']);
});
test('rsync delete, exclusiones, enlaces, permisos y errores sin cambios parciales',()=>{
  const e=nuevo();salida(e,'mkdir origen destino');poner(e,'origen/a','hola\n');poner(e,'destino/extra','x');poner(e,'destino/privado.log','x');
  e.fs['/home/usuario/origen/a'].modo='600';
  salida(e,'ln -s /home/usuario/origen/a origen/enlace');
  salida(e,"rsync -a --delete --exclude='*.log' origen/ destino/");
  assert.equal(e.fs['/home/usuario/destino/extra'],undefined);
  assert.ok(e.fs['/home/usuario/destino/privado.log']);
  assert.equal(e.fs['/home/usuario/destino/a'].modo,'600');
  assert.equal(e.fs['/home/usuario/destino/enlace'].tipo,'link');
  const antes=JSON.stringify(e.fs);
  assert.notEqual(ejecutar(e,'rsync -a origen inexistente destino/').code,0);
  // El historial puede cambiar, los archivos sincronizados no.
  const actual=JSON.parse(JSON.stringify(e.fs)), previo=JSON.parse(antes);
  delete actual['/home/usuario/.bash_history'];delete previo['/home/usuario/.bash_history'];
  assert.deepEqual(actual,previo);
  assert.notEqual(ejecutar(e,'rsync -a origen/ remoto:/tmp').code,0);
});
test('less abre visor solo como salida final, conserva redirecciones e historial',()=>{
  const e=nuevo();poner(e,'texto','uno\ndos\n');
  assert.equal(ejecutar(e,'less texto').paginador,true);
  assert.equal(ejecutar(e,'cat texto | less -N').paginador,true);
  assert.equal(ejecutar(e,'less texto > copia').paginador,false);
  assert.equal(ejecutar(e,'less texto | grep dos').paginador,false);
  assert.equal(e.fs['/home/usuario/copia'].contenido,'uno\ndos\n');
  assert.match(salida(e,'cat ~/.bash_history'),/less texto/);
});

test('una búsqueda sin coincidencias sigue alimentando el resto de la tubería',()=>{
  const e=nuevo();poner(e,'texto','hola\n');
  assert.equal(salida(e,'grep ausente texto | wc -l').trim(),'0');
  assert.equal(salida(e,"sed -n 's/hola/HOLA/p' texto"),'HOLA\n');
  assert.equal(salida(e,'grep -nC2 hola texto'),'1:hola');
  const base=ctx.crearEstado();
  assert.equal(ctx.ejecutarEntrada(base,"echo hola | awk '{print $1}'").out,'hola\n');
});

test('ejemplos de awk y sed coinciden con las utilidades del sistema', {skip: process.env.FILTROS_GNU !== '1'}, t=>{
  const {spawnSync}=require('node:child_process');
  const e=nuevo();poner(e,'datos','ana,7\nluis,9\nana,8\n');
  const ejemplos=[
    ['awk',['-F,','{print $1,$2}']],
    ['awk',['-F,','BEGIN {OFS=":"} $2 >= 8 {print NR,$1} END {print NR}']],
    ['awk',['-F,','{s[$1]+=$2} END {for (k in s) print k,s[k]}']],
    ['awk',['-F,','{if ($2 < 8) next; print $1}']],
    ['awk',['-F,','{gsub(/ana/,"ANA"); print}']],
    ['awk',['-F,','{printf "%s %.2f\\n", $1, $2/2}']],
    ['sed',['-n','s/ana/ANA/p']],
    ['sed',['2,3c cambio']],
    ['sed',['/luis/a siguiente']],
    ['sed',['-E','s/(ana|luis),([0-9]+)/\\2: \\1/']],
    ['sed',['2q']]
  ];
  for(const [comando,args] of ejemplos) {
    const real=spawnSync(comando,args,{input:e.fs['/home/usuario/datos'].contenido,encoding:'utf8',timeout:2000});
    if(real.error && ['EPERM','EACCES','ENOSYS','ETIMEDOUT'].includes(real.error.code)) {t.skip('El entorno limita los procesos hijos de Node.');return;}
    if(real.error?.code==='ENOENT') {t.diagnostic('Utilidad no instalada: '+comando);continue;}
    assert.equal(real.status,0,real.stderr);
    const citar=s=>"'"+s.replace(/'/g,"'\\''")+"'";
    assert.equal(salida(e,[comando,...args.map(citar),'datos'].join(' ')),real.stdout,comando+' '+args.join(' '));
  }
});

test('awk split y sprintf, y less busca sobre texto sin numeración',()=>{
  const e=nuevo();poner(e,'texto','Ana:7\nLuis:9\n');
  assert.equal(salida(e,"awk '{n=split($0,a,\":\"); printf(\"%s %02d %d\\n\", a[1], a[2], n)}' texto"),'Ana 07 2\nLuis 09 2\n');
  assert.equal(salida(e,"awk 'BEGIN {print sprintf(\"%04d\",7), index(\"hola\",\"la\")}'"),'0007 3\n');
  const r=ejecutar(e,'less -N texto');
  assert.equal(r.visor.texto,'Ana:7\nLuis:9\n');
  assert.equal(r.visor.numerar,true);
});

test('visor less pagina, busca ERE y restaura la entrada al salir',()=>{
  const fuente=fs.readFileSync(path.join(raiz,'por-libre.js'),'utf8');
  const panel={hidden:true,focus(){this.enfocado=true;}};
  const form={hidden:false};
  const c={pagina:null,visor:panel,visorTexto:{},visorEstado:{},visorBuscar:{value:''},
    salida:{hidden:false},entrada:{closest:()=>form,focus(){this.enfocado=true;}},pantalla:{clientHeight:240},
    actualizar(){},regexPosix:ctx.regexPosix};
  vm.createContext(c);
  vm.runInContext(fuente.slice(fuente.indexOf('  function abrirVisor('),fuente.indexOf('  function teclado(')),c);
  c.abrirVisor({texto:Array.from({length:20},(_,i)=>'fila '+i).join('\n'),numerar:true});
  assert.equal(form.hidden,true);
  assert.match(c.visorTexto.textContent,/1 fila 0/);
  c.moverPagina(5);assert.equal(c.pagina.inicio,5);
  c.visorBuscar.value='^fila 12$';c.buscarPagina(1,true);
  assert.equal(c.pagina.inicio,12);
  c.visorBuscar.value='[';c.buscarPagina(1,true);
  assert.match(c.visorEstado.textContent,/inválida/);
  c.cerrarVisor();assert.equal(form.hidden,false);assert.equal(c.entrada.enfocado,true);
});
