// Desde la raíz del repo: node --test html/redes/turno/turno.test.cjs
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const leer = (nombre) => fs.readFileSync(path.join(__dirname, nombre), 'utf8');
const html = leer('../turno.html');
const scripts = [...html.matchAll(/<script[^>]+src="\.\/turno\/([^"]+)"/g)].map((m) => m[1]);

// Misma lista y orden que turno.html. Los niveles y la persistencia no necesitan DOM.
function motor(almacen = {}) {
  const ctx = vm.createContext({
    URLSearchParams,
    location: { search: '' },
    localStorage: { getItem: (k) => almacen[k] ?? null },
  });
  for (const file of scripts) {
    vm.runInContext(leer(file), ctx, { filename: file });
    if (file === 'partida.js') break;
  }
  return vm.runInContext(
    '({niveles,ejecutarOrden,completarOrden,restaurar,serializar,registrarNivel,siguienteCaso,clavePartida,juego,puestoPendiente,guiaCaso,reiniciarNivel,redTaller,redCiudad,temario,laboratorioExamen,capituloFinal})',
    ctx,
  );
}
const api = motor();
const aula = api.niveles.get('aula');

test('Marcos puede verificar en cualquier orden con ip addr completo o resumido', () => {
  const caso = aula.casos.find((c) => c.so === 'debian');
  const progreso = { fase: 'pc', paso: caso.pasos.findIndex((p) => p.id === 'verificar') };
  const ejecutar = (cmd) => api.ejecutarOrden(aula, caso, progreso, cmd);
  assert.match(ejecutar('ip addr')[0], /inet 192\.168\.1\.43\/24/);
  assert.doesNotMatch(ejecutar('ip -br addr')[0], /link\/ether/);
  for (const cmd of ['ip addr', 'ip -br addr show enp0s3', 'ip a']) {
    assert.equal(ejecutar(cmd)[1], 'finalip');
    assert.equal(ejecutar('nmcli device status')[1], 'perfil');
  }
});

test('Tab completa órdenes, opciones, interfaces y rutas sin ejecutar nada', () => {
  const debian = aula.casos.find((c) => c.so === 'debian');
  const windows = aula.casos.find((c) => c.so === 'windows');
  const tab = (texto, caso = debian, pos = texto.length) => api.completarOrden(aula, caso, texto, pos);
  assert.equal(tab('nmc').texto, 'nmcli ');
  assert.equal(tab('nmcli d').texto, 'nmcli device ');
  assert.equal(tab('nmcli dev st').texto, 'nmcli dev status ');
  assert.equal(tab('sudo nano /etc/net').texto, 'sudo nano /etc/network/interfaces ');
  assert.equal(tab('ip -br addr show en').texto, 'ip -br addr show enp0s3 ');
  assert.equal(tab('systemctl is-active Net').texto, 'systemctl is-active NetworkManager ');
  assert.equal(tab('IPCONFIG /A', windows).texto, 'IPCONFIG /all ');
  assert.equal(tab('nslookup au', windows).texto, 'nslookup aula.test ');
  assert.equal(tab('nmc device status', debian, 3).texto, 'nmcli device status');
  assert.equal(tab('zzzz').texto, 'zzzz');
  assert.equal(tab('NMCLI').opciones.length, 0);
  assert.deepEqual([...tab('nmcli device s').opciones], ['show', 'status']);
});

test('Scripts y fuentes se pueden cargar sin servidor', () => {
  assert.ok(aula);
  for (const file of scripts) new vm.Script(leer(file), { filename: file });
  for (const m of leer('turno.css').matchAll(/url\(['"]?([^'")]+\.ttf)/g))
    assert.ok(fs.existsSync(path.join(__dirname, m[1])));
});

for (const nivel of api.niveles.values()) {
  test(nivel.nombre + ' · cada comando de ayuda produce la prueba indicada', () => {
    for (const caso of nivel.casos)
      caso.pasos.forEach((paso, i) => {
        const hechos = [];
        for (const [clave, , , cmd] of paso.pruebas ?? []) {
          const [salida, evidencia] = api.ejecutarOrden(nivel, caso, { paso: i, fase: 'pc', hechos }, cmd);
          assert.ok(salida);
          assert.equal(evidencia, clave, caso.nombre + ' · ' + cmd);
          hechos.push(clave);
        }
      });
  });
}

test('El simulador depende de la reparación, incluso tras insertar un paso', () => {
  const original = aula.casos.find((c) => c.id === 'entrega');
  const caso = { ...original, pasos: [{ id: 'nuevo' }, ...original.pasos] };
  const i = caso.pasos.findIndex((p) => p.repara);
  const consulta = (paso) => api.ejecutarOrden(aula, caso, { paso }, 'nslookup aula.test')[1];
  assert.equal(consulta(i), 'dns');
  assert.equal(consulta(i + 1), 'resuelve');
});

test('El mismo ID de caso y paso recupera el progreso después de reordenar el contenido', () => {
  const juego = api.restaurar(aula, null);
  juego.puestos[0].paso = 2;
  juego.puestos[0].draft = 'ping';
  const nivel = {
    ...aula,
    casos: [...aula.casos].reverse().map((c) => ({ ...c, pasos: [{ id: 'otro' }, ...c.pasos] })),
  };
  const retomado = api.restaurar(nivel, JSON.parse(api.serializar(aula, juego)));
  assert.equal(retomado.puestos[1].draft, 'ping');
  assert.equal(retomado.puestos[1].paso, 3);
  assert.equal(retomado.puestos[0].draft, '');
});

test('Migración del guardado anterior y separación por nivel', () => {
  const partida = api.restaurar(aula, null);
  partida.puestos[1].draft = 'nmcli d';
  partida.apuntes = 'clase';
  const datos = motor({ 'turno-redes:aula-v2': JSON.stringify(partida) }).juego;
  assert.equal(datos.puestos[1].draft, 'nmcli d');
  assert.equal(datos.apuntes, 'clase');
  assert.notEqual(api.clavePartida(aula), api.clavePartida({ id: 'otro' }));
});

test('Admite un caso y salta los ya resueltos con tres', () => {
  const { registrarNivel, siguienteCaso } = motor();
  registrarNivel({
    ...aula,
    id: 'solo',
    casos: [aula.casos[1]],
    recursos: {},
    repaso: aula.repaso.slice(0, 1),
  });
  assert.equal(
    siguienteCaso(['a'], 0, () => true),
    -1,
  );
  assert.equal(
    siguienteCaso(['a', 'b', 'c'], 0, (x) => x !== 'c'),
    2,
  );
});

test('Avisa de identificadores repetidos y pistas ausentes', () => {
  assert.throws(() => api.registrarNivel(aula), /repetido/);
  const caso = {
    ...aula.casos[0],
    pasos: [{ id: 'mal', titulo: 'Error', pregunta: '¿?', opciones: ['sí'], ok: 0 }],
  };
  assert.throws(() => api.registrarNivel({ ...aula, id: 'roto', casos: [caso] }), /pista/);
});

test('Continuar recuerda el último puesto pendiente por ID, incluso en partidas antiguas', () => {
  const juego = api.restaurar(aula, null);
  assert.equal(api.puestoPendiente(aula, juego), -1);
  for (const p of juego.puestos) Object.assign(p, { iniciado: true, fase: 'pc' });
  juego.ultimo = 1;
  Object.assign(juego.puestos[1], { hechos: ['ip'], pista: 1, draft: 'nmc', log: ['UP'] });
  const partida = api.restaurar(aula, JSON.parse(api.serializar(aula, juego)));
  assert.equal(partida.ultimo, 'debian');
  const invertido = { ...aula, casos: [...aula.casos].reverse() };
  const copia = api.restaurar(invertido, JSON.parse(api.serializar(aula, partida)));
  assert.equal(api.puestoPendiente(invertido, copia), 0);
  assert.equal(copia.puestos[0].draft, 'nmc');
  assert.equal(copia.puestos[0].pista, 1);
  assert.equal(copia.puestos[0].hechos[0], 'ip');
  assert.equal(copia.puestos[0].log[0], 'UP');
  copia.puestos[0].fase = 'finish';
  assert.equal(api.puestoPendiente(invertido, copia), 1);
  copia.puestos[1].fase = 'finish';
  assert.equal(api.puestoPendiente(invertido, copia), -1);
});

test('Reiniciar el nivel limpia los dos puestos y el repaso, y mantiene las preferencias', () => {
  const juego = api.restaurar(aula, null);
  for (const p of juego.puestos) Object.assign(p, { iniciado: true, fase: 'finish', hist: ['ip a'] });
  Object.assign(juego, { quiz: 1, apuntes: 'DNS', visitas: ['Nora'], ultimo: 'debian', music: false, quiet: true });
  const datos = JSON.parse(api.serializar(aula, juego));
  assert.equal(api.restaurar(aula, datos).quiz, 1);
  const limpia = api.reiniciarNivel(aula, juego);
  assert.equal(limpia.music, false);
  assert.equal(limpia.quiet, true);
  assert.equal(limpia.quiz, 0);
  assert.equal(limpia.apuntes, '');
  assert.equal(limpia.visitas.length, 0);
  assert.equal(limpia.ultimo, undefined);
  assert.ok(limpia.puestos.every((p) => !p.iniciado && !p.hist.length));
});

test('El resumen incluye todas las órdenes una sola vez y admite casos sin guía escrita', () => {
  for (const caso of aula.casos) {
    const ordenes = caso.pasos.flatMap((paso) => (paso.pruebas || []).map((p) => p[3]));
    const guia = api.guiaCaso(caso);
    assert.deepEqual(Array.from(guia.keys()), [...new Set(ordenes)]);
    for (const texto of guia.values()) assert.ok(texto.length > 10);
  }
  assert.equal(api.guiaCaso({ pasos: [{ pruebas: [['ip', 'Ver mi IP', '', 'ip a']] }] }).get('ip a'), 'Ver mi IP');
});

test('El taller mantiene separadas la configuración guardada y la activa', () => {
  const { redTaller: red } = api;
  const equipo = red.crear('nm', 'auto');
  const fija = equipo.activa.ip;
  red.orden(equipo, 'nmcli con mod Puesto ipv4.method manual ipv4.addresses 192.168.10.42/24 ipv4.gateway 192.168.10.1 ipv4.dns 192.168.10.53');
  assert.equal(equipo.activa.modo, 'auto');
  red.orden(equipo, 'nmcli connection up Puesto');
  assert.deepEqual(Array.from(red.comprobar(equipo, { modo: 'manual' }, false)), []);
  assert.equal(equipo.activa.ip, fija);
  assert.match(red.orden(equipo, 'nmcli connection show Puesto')[0], /Método activo: manual/);
});

test('El archivo que coincide primero gana, y renombrar no cambia la red hasta recargar', () => {
  const { redTaller: red } = api;
  const equipo = red.crear('networkd', 'auto');
  const { archivoDHCP, archivoFijo } = red.rutas;
  equipo.archivos[archivoFijo] = '[Match]\nName=enp0s3\n[Network]\nAddress=192.168.10.42/24\nGateway=192.168.10.1\nDNS=192.168.10.53';
  red.orden(equipo, 'networkctl reload');
  assert.equal(equipo.activa.origen, archivoDHCP);
  red.orden(equipo, 'sudo mv ' + archivoDHCP + ' ' + archivoDHCP + '.bak');
  assert.equal(equipo.activa.modo, 'auto');
  red.orden(equipo, 'reboot');
  assert.equal(equipo.activa.origen, archivoFijo);
  assert.ok(red.comprobar(equipo, { modo: 'manual', reinicio: true }).length);
  for (const comando of ['networkctl status enp0s3', 'ip route', 'dig taller.test']) red.orden(equipo, comando);
  assert.deepEqual(Array.from(red.comprobar(equipo, { modo: 'manual', reinicio: true })), []);
});

test('ifupdown permite distinguir tener IPv4 de tener DNS tras el arranque', () => {
  const { redTaller: red } = api;
  const equipo = red.crear('interfaces', 'auto');
  equipo.archivos[red.rutas.archivoInterfaces] = 'auto enp0s3\niface enp0s3 inet static\n address 192.168.10.42\n netmask 255.255.255.0\n gateway 192.168.10.1';
  red.orden(equipo, 'systemctl restart networking');
  assert.equal(equipo.activa.ip, '192.168.10.42/24');
  assert.equal(red.aplicable(equipo).fuera, true);
  assert.equal(red.aplicable(equipo).nombres, false);
  equipo.archivos[red.rutas.archivoDNS] = 'nameserver 192.168.10.53';
  red.orden(equipo, 'reboot');
  assert.equal(red.aplicable(equipo).nombres, true);
});

test('El taller permite explorar, respaldar y editar archivos desde la terminal', () => {
  const { redTaller: red, niveles, completarOrden } = api;
  const nivel = niveles.get('taller');
  const caso = nivel.casos.find((c) => c.gestor === 'networkd');
  const equipo = red.crear('networkd', 'auto');
  assert.match(red.orden(equipo, 'ls /etc')[0], /systemd/);
  assert.match(red.orden(equipo, 'ls /etc/systemd/network')[0], /10-dhcp\.network/);
  const original = equipo.archivos[red.rutas.archivoDHCP];
  assert.equal(red.orden(equipo, 'sudo cp /etc/systemd/network/10-dhcp.network /etc/systemd/network/10-dhcp.network.bak')[0], '');
  assert.equal(equipo.archivos[red.rutas.archivoDHCP], original);
  assert.equal(equipo.archivos[red.rutas.archivoDHCP + '.bak'], original);
  const [salida, accion, ruta] = red.orden(equipo, 'sudo nano /etc/systemd/network/20-nueva.network');
  assert.match(salida, /GNU nano/);
  assert.equal(accion, 'editor');
  assert.equal(ruta, '/etc/systemd/network/20-nueva.network');
  assert.equal(equipo.archivos[ruta], '');
  const completado = completarOrden(nivel, caso, 'nano /etc/systemd/network/10', 31);
  assert.match(completado.texto, /10-dhcp\.network/);
  const relativa = completarOrden(nivel, caso, 'cd /etc/sys', 'cd /etc/sys'.length);
  assert.match(relativa.texto, /\/etc\/systemd/);
  const conSudo = completarOrden(nivel, caso, 'sudo nano /etc/systemd/network/20-', 'sudo nano /etc/systemd/network/20-'.length);
  assert.match(conSudo.texto, /20-fija\.network/);
});

test('La shell virtual resuelve directorios, rutas relativas, permisos y borrado', () => {
  const { redTaller: red } = api;
  const equipo = red.crear('networkd', 'auto');
  assert.equal(red.orden(equipo, 'pwd')[0], '/home/user');
  assert.deepEqual(Array.from(red.orden(equipo, 'cd /etc/systemd/network')), ['']);
  assert.equal(equipo.cwd, '/etc/systemd/network');
  assert.match(red.prompt(equipo, 'dani@debian:~$ '), /dani@debian:\/etc\/systemd\/network\$ /);
  assert.match(red.orden(equipo, 'ls /etc/systemd')[0], /\x1b\[1;34mnetwork/);
  assert.match(red.orden(equipo, 'ls -la')[0], /10-dhcp\.network/);
  assert.match(red.orden(equipo, 'ls -la')[0], /10-dhcp\.network/);
  assert.match(red.orden(equipo, 'nano 10-dhcp.network')[0], /Permiso denegado/);
  assert.equal(red.orden(equipo, 'sudo nano 20-clase.network')[1], 'editor');
  red.orden(equipo, 'cd /home/user');
  red.orden(equipo, 'mkdir practicas');
  red.orden(equipo, 'cd practicas');
  red.orden(equipo, 'touch nota.txt');
  red.orden(equipo, 'cp nota.txt copia.txt');
  assert.equal(equipo.archivos['/home/user/practicas/copia.txt'], '');
  red.orden(equipo, 'rm nota.txt');
  assert.equal(equipo.archivos['/home/user/practicas/nota.txt'], undefined);
});

test('La salida de red acepta variantes habituales y refleja el estado de la interfaz', () => {
  const { redTaller: red } = api;
  const equipo = red.crear('nm', 'manual');
  assert.match(red.orden(equipo, 'ip address show enp0s3')[0], /inet 192\.168\.10\.42\/24/);
  assert.match(red.orden(equipo, 'ip route show')[0], /default via 192\.168\.10\.1/);
  assert.match(red.orden(equipo, 'systemctl status NetworkManager.service')[0], /active \(running\)/);
  assert.match(red.orden(equipo, 'ping -c 2 192.168.10.1')[0], /0% packet loss/);
});

test('NetworkManager activa los valores que se guardaron en el archivo del perfil', () => {
  const { redTaller: red } = api;
  const equipo = red.crear('nm', 'manual');
  equipo.archivos['/etc/NetworkManager/system-connections/Puesto.nmconnection'] = '[connection]\nid=Puesto\ntype=ethernet\ninterface-name=enp0s3\n\n[ipv4]\nmethod=auto\naddress1=192.168.10.42/24,192.168.10.1\ndns=192.168.10.53;\nignore-auto-dns=yes';
  red.orden(equipo, 'nmcli con up Puesto');
  assert.equal(equipo.activa.modo, 'auto');
  assert.equal(equipo.activa.conservaManual, true);
  assert.ok(red.comprobar(equipo, { modo: 'auto' }, false).some((fallo) => fallo.includes('valores manuales')));
});

test('El reinicio muestra el fallo del gestor si el archivo de red es inválido', () => {
  const { redTaller: red } = api;
  const equipo = red.crear('networkd', 'vacia');
  equipo.archivos[red.rutas.archivoFijo] = '[Match]\nName=enp0s3\n\n[Network]\nAddress=no-es-una-ip\nGateway=192.168.10.1\nDNS=192.168.10.53';
  const [salida, evento] = red.orden(equipo, 'sudo reboot');
  assert.equal(evento, 'reinicio');
  assert.match(salida, /No valid address configuration/);
  assert.equal(equipo.arranqueRed, 'FAILED');
  assert.equal(equipo.activa.ip, '');
});

test('Las consultas repetidas reflejan la renovación y el contacto con la impresora', () => {
  const oficina = api.niveles.get('oficina');
  for (const id of ['concesion', 'impresora']) {
    const caso = oficina.casos.find(c => c.id === id);
    const progreso = { fase: 'pc', paso: 0, hechos: [] };
    const [antes, cambio, despues] = caso.pruebas;
    const ejecutar = p => api.ejecutarOrden(oficina, caso, progreso, p.comando);
    const inicial = ejecutar(antes)[0];
    progreso.hechos.push(antes.clave);
    assert.equal(ejecutar(antes)[0], inicial);
    progreso.hechos.push(ejecutar(cambio)[1]);
    const [actual, clave] = ejecutar(despues);
    assert.equal(clave, despues.clave);
    assert.notEqual(actual, inicial);
    progreso.hechos.push(clave);
    assert.equal(ejecutar(despues)[0], actual);
  }
});

test('Ciudad · el prefijo gana a la métrica incluso cuando no termina en un octeto', () => {
  const rutas = [['0.0.0.0/0','A',2],['10.4.0.0/16','B',5],['10.4.8.128/25','C',95],['10.4.8.128/25','D',50]];
  const elegir = (ip) => api.redCiudad.elegirRuta(ip,rutas);
  assert.equal(elegir('10.4.8.127'),1);
  assert.equal(elegir('10.4.8.128'),3);
  assert.equal(elegir('200.1.1.1'),0);
  assert.equal(api.redCiudad.elegirRuta('192.168.9.9',rutas.slice(1)),undefined);
});

test('Ciudad · todos los encargos tienen consultas, pistas, acciones y cierre', () => {
  for (const id of ['rutas','vecinos']) {
    const nivel = api.niveles.get(id);
    assert.equal(nivel.mundo,'ciudad');
    assert.equal(nivel.casos.length,5);
    for (const caso of nivel.casos) {
      assert.ok(caso.consultas.length && caso.acciones.length && caso.resumen);
      for (const q of caso.consultas) {
        assert.ok(q.salida && q.pista && api.guiaCaso(caso).get(q.comandos[0]));
        assert.ok(api.redCiudad.acepta('  '+q.comandos[0]+' ',q.comandos,caso.so==='debian'));
        assert.ok(!api.redCiudad.acepta('echo '+q.comandos[0],q.comandos));
      }
      for (const a of caso.acciones) assert.ok(a.opciones[a.ok] && a.pista && a.razon);
    }
    assert.equal(nivel.corto.length,5);
  }
  assert.ok(api.redCiudad.acepta('GET-NETROUTE   -AddressFamily IPv4',['Get-NetRoute -AddressFamily IPv4']));
  assert.ok(!api.redCiudad.acepta('IP NEIGH',['ip neigh'],true));
});

test('Ciudad · al salir se conservan el cable conectado, la consulta y el borrador', () => {
  const nivel=api.niveles.get('vecinos');
  const partida=api.restaurar(nivel,null);
  Object.assign(partida.puestos[0],{iniciado:true,fase:'pc',hist:['Get-NetIPAddress'],log:['captura'],hechos:[1],draft:'ipcon'});
  const copia=api.restaurar(nivel,JSON.parse(api.serializar(nivel,partida)));
  assert.equal(api.puestoPendiente(nivel,copia),0);
  assert.equal(copia.puestos[0].hechos[0],1);
  assert.equal(copia.puestos[0].log[0],'captura');
  assert.equal(copia.puestos[0].draft,'ipcon');
  assert.equal(api.reiniciarNivel(nivel,copia).puestos[0].hechos.length,0);
});

test('Andenes · el maquinista, la flecha y el panel permiten viajar en ambos tamaños de mapa', () => {
  for (const [width, height] of [[602,338],[319,690]]) {
    for (const enCiudad of [false,true]) {
      const ctx = vm.createContext({campus: {width,height}, enCiudad, t: 0, quiet: false, viajeActivo: false,
        clamp: (x,a,b) => Math.max(a,Math.min(x,b))});
      for (const archivo of ['arte/tren.js','arte/anden.js']) vm.runInContext(leer(archivo),ctx);
      const api = vm.runInContext('({trenEn, estadoAnden, rotuloCampus, alturaVia, paradasPuerto, anden})',ctx);
      for (const cx of enCiudad ? api.paradasPuerto() : [0]) {
        const a = api.estadoAnden(cx);
        assert.equal(api.trenEn(a.piesX,a.piesY-12),cx);
        assert.equal(api.trenEn(a.x,a.y-40),cx);
        const cartel = enCiudad ? [cx-51,api.alturaVia()-44] : api.rotuloCampus();
        assert.equal(api.trenEn(...cartel),cx);
        assert.equal(api.trenEn(a.x,a.y-8),cx);
        assert.equal(api.trenEn(a.x,a.y+80),null);
        Object.assign(api.anden,{parada:cx,fase:'subir',tiempo:.23});
        assert.equal(api.estadoAnden(cx).gesto,'silbato');
        api.anden.tiempo=.71;
        assert.equal(api.estadoAnden(cx).gesto,'guardar');
        api.anden.tiempo=1.2;
        assert.equal(api.estadoAnden(cx).gesto,'pasos');
        api.anden.fase='salida';
        assert.equal(api.estadoAnden(cx).visible,false);
        api.anden.fase='bajar';
        assert.equal(api.estadoAnden(cx).gesto,'saludo');
      }
    }
  }
});

test('Cuaderno de la práctica · todos los apartados tienen corrección y los IDs no se repiten', () => {
  const { banco, corregir } = api.temario;
  assert.equal(new Set(banco.map(q=>q.id)).size,banco.length);
  for (let e=1;e<=29;e++) {
    const lista=banco.filter(q=>q.e===e);
    assert.ok(lista.length>=2,'Falta el apartado '+e);
    if(e<=26) assert.ok(lista.some(q=>q.tipo==='lectura'),'Falta lectura '+e);
  }
  for(const q of banco){
    assert.ok(q.pregunta && q.motivo,q.id);
    assert.ok(corregir(q,q.respuesta),q.id);
    assert.equal(corregir(q,''),false,q.id);
    assert.equal(corregir(q,'inventado'),false,q.id);
    if(q.tabla) assert.ok(corregir(q,q.tabla.map(f=>f[1]).join('\n')));
    for(const otra of q.otras||[])assert.ok(corregir(q,otra),q.id+' '+otra);
    for(const otra of q.opciones||q.lineas||[])assert.equal(corregir(q,otra),otra===q.respuesta,q.id);
  }
});

test('El corrector admite variantes reales y distingue sistema, opciones y configuración',()=>{
  const {banco,corregir}=api.temario;
  const acepta=(id,s)=>corregir(banco.find(q=>q.id===id),s);
  assert.ok(acepta('7-abno','NETSTAT -noab'));
  assert.ok(acepta('25-proc','ss -panut'));
  assert.ok(acepta('19-log',"sudo journalctl -u systemd-networkd.service --since '10 minutes ago'"));
  assert.ok(acepta('24-size','ping -s 1200 -c 4 192.168.10.1'));
  assert.ok(acepta('16-manual','nmcli con mod "Puesto" ipv4.gateway 192.168.10.1 ipv4.dns 192.168.10.53,1.1.1.1 ipv4.addresses 192.168.10.42/24 ipv4.method manual'));
  assert.ok(acepta('12-tcp','tnc -ComputerName example.com -Port 443'));
  assert.ok(!acepta('24-tiempo','ping -c 2 -w 1 1.1.1.1'));
  assert.ok(!acepta('4-diez','ping -c 10 1.1.1.1'));
  assert.ok(!acepta('18-dhcp','[Match]\nDHCP=ipv4\n[Network]\nName=enp0s3'));
  assert.ok(acepta('19-reload','networkctl reload'));
  assert.ok(!acepta('19-reload','networkctl restart'));
});

test('Centro · abreviaturas y orden de parámetros sin cambiar el sentido del comando',()=>{
  const {banco,corregir}=api.temario;
  const comprobar=(id,cmd,ok)=>assert.equal(corregir(banco.find(q=>q.id===id),cmd),ok,id+' '+cmd);
  for(const [id,cmd] of [
    ['2-all','IPCONFIG.EXE /ALL'],['4-diez','ping 1.1.1.1 -n 10'],['5-renovar','ipconfig -renew'],
    ['6-antes','arp -g'],['7-abno','netstat -n -oa -b'],['7-pid','gps -Id:4216'],
    ['8-MX','nslookup -q=mx EXAMPLE.COM.'],['9-tcp','tnc -Port:443 -ComputerName example.com'],
    ['10-v6','route -6 print'],['11-publica','irm -Uri https://api.ipify.org'],
    ['12-solo6','Get-NetNeighbor -AddressFam IPv6'],['12-tcp','tnc -po 443 -cn example.com'],
    ['13-nm','systemctl is-active NetworkManager.service'],['13-general','nmcli g status'],
    ['14-estado','nmcli d st'],['14-detalle','nmcli dev sh'],['14-perfiles','nmcli c'],
    ['15-ver','nmcli con sh id Puesto'],['15-probar','nmcli d sh enp0s3'],
    ['16-ip','ip -brief address list'],['16-up','nmcli c u id Puesto'],
    ['16-manual','nmcli c m Puesto gw4 192.168.10.1 ip4 192.168.10.42/24 ipv4.dns "192.168.10.53, 1.1.1.1" ipv4.method manual'],
    ['17-ls','ls /etc/systemd/network/ -la'],['17-servicio','systemctl --no-pager status systemd-networkd.service'],
    ['18-editar','nano "/etc/systemd/network/10-dhcp.network"'],
    ['19-ip','ip a sh dev enp0s3'],['19-ruta','ip -4 r list table main'],
    ['19-log','journalctl --since="10 minutes ago" --unit=systemd-networkd.service'],
    ['19-log',"journalctl -S '10 minutes ago' -u systemd-networkd"],
    ['21-stats','ip -statistics l show'],['21-tools','apt-get -y install net-tools'],
    ['22-web','curl https://example.com/ --head'],['23-solicitar','dhclient enp0s3 -v'],
    ['24-size','ping -s1200 -c4 192.168.10.1'],['25-proc','ss --all -un --tcp --processes'],
    ['25-clasico','netstat --program -lnut'],['26-dns','dig -t mx @1.1.1.1 -q example.com.'],
    ['26-aaaa','dig +short -t AAAA example.com'],['26-apt','apt install dnsutils --yes']
  ])comprobar(id,cmd,true);
  for(const [id,cmd] of [
    ['7-pid','Get-Process -Name 4216'],['9-tcp','tnc -Port 80 example.com'],
    ['12-solo6','Get-NetNeighbor -AddressFamily IPv4'],['14-detalle','nmcli d status'],
    ['15-ver','nmcli con sh puesto'],['16-ip','ip -br -4 addr'],['19-ip','ip a sh dev enp0s8'],
    ['19-copia','cp /etc/systemd/network/10-dhcp.network.bak /etc/systemd/network/10-dhcp.network'],
    ['19-log','journalctl -u systemd-networkd --since "20 minutes ago"'],
    ['21-tools','apt remove net-tools -y'],['22-web','curl -i https://example.com'],
    ['23-solicitar','dhclient -r enp0s3'],['24-size','ping -s4 -c1200 192.168.10.1'],
    ['25-listen','ss -tunap'],['26-dns','dig @8.8.8.8 example.com MX'],
    ['26-aaaa','dig +short example.com A']
  ])comprobar(id,cmd,false);
});

test('El centro acepta omitir sudo en todos los comandos previstos y conserva el acierto',()=>{
  const {banco,corregir,registrar}=api.temario;
  const historial={};
  const preguntas=banco.filter(q=>q.respuesta.startsWith('sudo '));
  assert.ok(preguntas.length);
  for(const q of preguntas){
    for(const orden of [q.respuesta,...(q.otras||[])]){
      const sinSudo=orden.replace(/^sudo\s+/,'');
      assert.ok(corregir(q,sinSudo),q.id+' '+sinSudo);
    }
    registrar(historial,q,corregir(q,q.respuesta.slice(5)));
    assert.equal(historial[q.id].errores,0);
    assert.equal(historial[q.id].pendiente,false);
  }
});

test('Simulacro equilibrado, sin repeticiones, y recuperación de errores',()=>{
  const {simulacro,registrar}=api.temario;
  const historial={};
  for(let i=0;i<30;i++){
    const lote=simulacro(historial);
    assert.equal(new Set(lote.map(q=>q.id)).size,20);
    assert.equal(lote.filter(q=>q.e<=12).length,10);
    assert.equal(lote.filter(q=>q.tipo==='orden').length,10);
    assert.equal(lote.filter(q=>q.tipo==='lectura').length,4);
    const q=lote[0];
    registrar(historial,q,false);
    assert.ok(historial[q.id].pendiente);
    registrar(historial,q,true);
    assert.equal(historial[q.id].pendiente,false);
    assert.ok(historial[q.id].errores>0);
  }
});

test('Terminal Windows · concesión, vecinos, ejecutable y resolución de nombres',()=>{
  const {crear,orden}=api.laboratorioExamen,m=crear('win');
  const run=s=>orden(m,s)[0];
  const antes=run('ipconfig /all');
  run('ipconfig /renew');
  assert.notEqual(run('ipconfig /all'),antes);
  assert.doesNotMatch(run('arp -a'),/10\.80/);
  run('ping 192.168.10.80');
  assert.match(run('arp -a'),/02-44-11-55-00-80/);
  assert.match(run('netstat -abno'),/aula.exe/);
  assert.match(run('Get-Process -Id 4216'),/aula/);
  m.activa.dns='';
  assert.match(run('ping 1.1.1.1'),/Respuesta/);
  assert.match(run('ping example.com'),/encontrar/);
  run('ipconfig /release');
  assert.match(run('ping 1.1.1.1'),/100%/);
  run('ipconfig /renew');
  assert.match(run('Test-NetConnection example.com -Port 443'),/True/);
});

test('Taller · conteo de ping, IPv4 sin ruta, cesión DHCP y aislamiento de gestores',()=>{
  const {crear,orden}=api.redTaller;
  const m=crear('interfaces','auto');
  const run=s=>orden(m,s)[0];
  const salida=run('ping -c 10 -s 1200 -i 2 1.1.1.1');
  assert.equal((salida.match(/1208 bytes from/g)||[]).length,10);
  assert.match(salida,/10 packets transmitted, 10 received, 0% packet loss, time 18000ms/);
  assert.match(run('command -v dhclient'),/dhclient/);
  run('sudo dhclient -r enp0s3');
  assert.match(run('ping -c 1 1.1.1.1'),/Network is unreachable/);
  assert.match(run('sudo dhclient -v enp0s3'),/DHCPACK/);
  assert.ok(m.activa.ip);
  const nm=crear('nm','auto');
  assert.match(orden(nm,'nmcli general status')[0],/connected/);
  assert.match(orden(nm,'nmcli device show')[0],/IP4.DNS/);
  assert.match(orden(nm,'sudo dhclient -r enp0s3')[0],/gestor/);
  assert.ok(nm.activa.ip);
});

test('El laboratorio ejecuta las órdenes del cuaderno con la máquina adecuada',()=>{
  const {crear,orden}=api.laboratorioExamen;
  const vms={};
  for(const q of api.temario.banco.filter(q=>q.tipo==='orden')){
    const m=vms[q.e]??=crear(q.e<=12?'win':q.e>=17&&q.e<=20?'networkd':q.e>=21?'interfaces':'nm');
    const [salida,evento]=orden(m,q.respuesta);
    assert.notEqual(evento,'error',q.id);
    assert.doesNotMatch(salida,/fuera de esta simulación|no encontrada|No existe el archivo|no disponible|Uso:|Permiso denegado/i,q.id);
  }
  assert.equal(vms[16].activa.modo,'auto');
  assert.equal(vms[16].activa.conservaManual,false);
  assert.match(orden(vms[26],'dig +short example.com AAAA')[0],/2001:db8/);
});

test('07 · se conservan el puesto, el PID y las nueve pruebas de la historia',()=>{
  const partida={};
  const pasos=api.capituloFinal(partida);
  const vuelta=api.capituloFinal(JSON.parse(JSON.stringify(partida)));
  assert.equal(pasos.length,9);
  assert.deepEqual(pasos.map(q=>q.respuesta),vuelta.map(q=>q.respuesta));
  for (const q of pasos) {
    assert.ok(q.evidencia && q.pista && q.motivo);
    assert.ok(api.temario.corregir(q,q.respuesta));
    assert.ok(!api.temario.corregir(q,'?'));
  }
  assert.match(pasos[6].respuesta,new RegExp(partida.pid+'$'));
});

test('El examen acepta variantes válidas y rechaza una interfaz con una barra de más',()=>{
  const {banco,corregir}=api.temario;
  const acepta=(id,s)=>corregir(banco.find(q=>q.id===id),s);
  assert.ok(acepta('9-tcp','Test-NetConnection -Port 443 -ComputerName example.com'));
  assert.ok(acepta('24-count','ping -c10 1.1.1.1'));
  assert.ok(acepta('26-dns','dig example.com -t MX @1.1.1.1'));
  assert.ok(!acepta('19-ip','ip addr show enp0s3/'));
});

test('Windows rechaza cantidades e IP inválidas sin inventar vecinos',()=>{
  const {crear,orden}=api.laboratorioExamen,m=crear('win');
  const run=s=>orden(m,s)[0];
  for(const s of ['ping -n hola 1.1.1.1','ping 999.1.1.1','ping 192.168.10.999','ping -c 3 192.168.10.80'])
    assert.doesNotMatch(run(s),/Respuesta desde/);
  assert.match(run('ping localhost'),/127\.0\.0\.1/);
  assert.equal(m.arp.length,0);
  assert.match(run('ping -n 10 1.1.1.1'),/recibidos = 10/);
});

test('El perfil automático no borra campos fijos ni confunde un DNS público con el del aula',()=>{
  const {crear,orden}=api.laboratorioExamen,m=crear('nm');
  const run=s=>orden(m,s)[0];
  run('nmcli con mod Puesto ipv4.method manual ipv4.addresses 192.168.10.64/24 ipv4.gateway 192.168.10.1 ipv4.dns 1.1.1.1');
  run('nmcli con mod Puesto ipv4.method auto ipv4.ignore-auto-dns yes');
  run('nmcli con up Puesto');
  assert.equal(m.activa.dns,'1.1.1.1');
  assert.equal(m.activa.ipAdicional,'192.168.10.64/24');
  assert.ok(m.activa.conservaManual);
  assert.match(run('ping -c2 example.com'),/2 received/);
  assert.match(run('ping -c1 taller.test'),/resolución/);
  assert.match(run('dig taller.test'),/NXDOMAIN/);
  assert.match(run('dig @192.168.10.53 taller.test'),/192\.168\.10\.80/);
});

test('El DNS inverso usa la dirección consultada y no inventa un PTR para otra IP',()=>{
  const {crear,orden}=api.laboratorioExamen,m=crear('interfaces');
  assert.match(orden(m,'dig -x 192.168.10.80')[0],/80\.10\.168\.192\.in-addr\.arpa.*PTR +taller\.test/);
  assert.match(orden(m,'dig -x 192.168.10.98')[0],/NXDOMAIN/);
  assert.match(orden(m,'dig -x 1.1.1.1 +short')[0],/one\.one\.one\.one/);
});

test('networkd reconfigura desde memoria, y solo vuelve a leer los archivos al recargar',()=>{
  const {crear,orden}=api.laboratorioExamen,m=crear('networkd');
  const run=s=>orden(m,s)[0];
  m.archivos[api.redTaller.rutas.archivoDHCP]=api.redTaller.textoNetwork(true);
  m.activa.gateway='';
  run('sudo networkctl reconfigure enp0s3');
  assert.equal(m.activa.gateway,'192.168.10.1');
  assert.equal(m.activa.modo,'auto');
  run('sudo networkctl reload');
  assert.equal(m.activa.modo,'manual');
  assert.doesNotMatch(run('ip -br addr show enp0s3'),/127\.0\.0\.1/);
  assert.doesNotMatch(run('ip addr show lo'),/enp0s3/);
  for(const s of ['ip addr show enp0s8','networkctl status enp0s8','ip -6 addr show enp0s8'])
    assert.doesNotMatch(run(s),/enp0s3/);
});
