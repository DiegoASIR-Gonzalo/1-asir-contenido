/* Los laboratorios SSH y de discos son modelos locales y deliberadamente acotados
   a las órdenes de las prácticas. AWK usa el mismo intérprete que Por Libre. */
const EstudioLabs = (() => {
  const local = ['usuario@1º-ASIR', '~'];
  const desconocida = 'Orden fuera de esta práctica. Escribe help para consultar los ejemplos.';
  const ficheroClave = '~/.ssh/aula';
  const publica = 'ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIA9Cy3HSioBbnyto8JVIgXWnQVxK7LSORWHM4SrJ1FJs usuario@cliente';
  const huellaUsuario = 'SHA256:aimtAtxRILpJywSrIB8t/x50f14gIPimK5ie+PIjOfc';
  const claveHost = 'ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAILsYkoMVzVIcwaKz5i7VAV1izg8TPifqx9sndx/URzPg';

  function awk() {
    const estado = PorLibreMotor.crear();
    estado.cwd = MUNDO_HOME + '/Documentos/practicas';
    estado.fs[estado.cwd + '/total.awk'] = {
      tipo: 'file', modo: '644', contenido: 'NR > 1 {suma += $3}\nEND {print suma}\n'
    };
    return {
      prompt: () => [local[0], rutaVisible(estado.cwd)],
      ejecutar(orden) {
        const {out, err} = PorLibreMotor.ejecutar(estado, orden);
        const plantilla = document.createElement('template');
        plantilla.innerHTML = out || '';
        return [plantilla.content.textContent.trimEnd(), err].filter(Boolean).join('\n');
      }
    };
  }

  function ssh(escenario) {
    let conocido = !!escenario, claves = escenario === 'agente', autorizada = claves;
    let remoto = false, agente = false, cargada = false, pendiente = null;
    const huellaGuardada = '256 ' + ESTUDIO_HUELLA + ' ' + ESTUDIO_HOST + ' (ED25519)';

    function ordenRemota(orden) {
      switch (orden) {
        case 'whoami': return 'alumno';
        case 'hostname': return 'aula';
        case 'pwd': return '/home/alumno';
        case 'uptime': return ' 10:24:00 up 2 days,  1:15,  1 user,  load average: 0.08, 0.05, 0.02';
        case 'cat ~/.ssh/authorized_keys': return autorizada ? publica : 'cat: ~/.ssh/authorized_keys: No existe el fichero';
        default: return desconocida;
      }
    }

    function acceder({copiar, identidad, orden}) {
      if (copiar) {
        if (!claves) return 'ssh-copy-id: no se encuentra la clave pública. Genera el par con ssh-keygen.';
        if (autorizada) return 'La clave ya figura en authorized_keys.';
        autorizada = true;
        return '[Contraseña del servidor simulada]\nNumber of key(s) added: 1';
      }
      if (identidad && !claves) return 'La identidad indicada no existe en el cliente.';
      const autenticacion = autorizada && (identidad || cargada)
        ? (cargada ? '' : '[Frase de paso local simulada]\n') : '[Contraseña del servidor simulada]\n';
      if (orden) return autenticacion + orden.split(';').map(cmd => ordenRemota(cmd.trim())).join('\n');
      remoto = true;
      return autenticacion + 'Bienvenido a aula.';
    }

    function conectar(peticion) {
      if (conocido) return acceder(peticion);
      pendiente = peticion;
      return "The authenticity of host '" + ESTUDIO_HOST + "' can't be established.\nED25519 key fingerprint is " +
        ESTUDIO_HUELLA + '.\nAre you sure you want to continue connecting (yes/no)?';
    }

    function ejecutar(linea) {
      const args = tokenizar(linea);
      const cmd = args.join(' ');
      if (pendiente) {
        if (!['yes', 'no'].includes(cmd)) return 'Compara la huella y responde yes o no.';
        const peticion = pendiente;
        pendiente = null;
        if (cmd === 'no') return 'Host key verification failed.';
        conocido = true;
        return 'Servidor añadido a ~/.ssh/known_hosts.\n' + acceder(peticion);
      }
      if (remoto) {
        if (cmd === 'exit') { remoto = false; return 'Connection to ' + ESTUDIO_HOST + ' closed.'; }
        return ordenRemota(cmd);
      }
      if (args[0] === 'ssh') {
        args.shift();
        let identidad = false;
        if (args[0] === '-i' && args[1] === ficheroClave) { args.splice(0, 2); identidad = true; }
        if (args.shift() !== ESTUDIO_DESTINO) return 'Usa el destino del laboratorio: ' + ESTUDIO_DESTINO;
        if (args.includes(';')) return 'Agrupa las órdenes remotas entre comillas para enviarlas juntas al servidor.';
        return conectar({identidad, orden: args.join(' ')});
      }
      switch (cmd) {
        case 'hostname': return '1º-ASIR';
        case 'whoami': return 'usuario';
        case 'pwd': return '/home/usuario';
        case 'cat ~/.ssh/known_hosts': return conocido ? ESTUDIO_HOST + ' ' + claveHost : '';
        case 'ssh-keygen -l -F ' + ESTUDIO_HOST + ' -f ~/.ssh/known_hosts':
          return conocido ? huellaGuardada : 'Aún no hay una clave guardada para este servidor.';
        case 'ssh-keygen -t ed25519 -f ~/.ssh/aula':
          if (claves) return 'El par aula ya existe en esta práctica.';
          claves = true;
          return 'Generating public/private ed25519 key pair.\n[Frase de paso de práctica simulada]\nYour identification has been saved in /home/usuario/.ssh/aula\nYour public key has been saved in /home/usuario/.ssh/aula.pub';
        case 'cat ~/.ssh/aula.pub': return claves ? publica : 'cat: ~/.ssh/aula.pub: No existe el fichero';
        case 'ssh-copy-id -i ~/.ssh/aula.pub ' + ESTUDIO_DESTINO: return conectar({copiar: true});
        case 'ssh-agent /bin/bash':
          agente = true; cargada = false;
          return '[Shell local iniciada con un nuevo ssh-agent]';
        case 'ssh-add ~/.ssh/aula':
          if (!agente) return 'Could not open a connection to your authentication agent.';
          if (!claves) return 'Primero genera el par de claves aula.';
          cargada = true;
          return '[Frase de paso local simulada]\nIdentity added: /home/usuario/.ssh/aula (usuario@cliente)';
        case 'ssh-add -l':
          if (!agente) return 'Could not open a connection to your authentication agent.';
          return cargada ? '256 ' + huellaUsuario + ' usuario@cliente (ED25519)' : 'The agent has no identities.';
        case 'exit':
          if (agente) { agente = false; cargada = false; return 'Has salido de la shell del agente.'; }
          return 'Estás en el cliente local.';
        default: return desconocida;
      }
    }
    return {ejecutar, prompt: () => pendiente ? null : remoto ? ['alumno@aula', '~'] : local};
  }

  function discos(escenario) {
    const fstab = escenario === 'fstab';
    let ext4 = escenario !== 'vacio', modo = '', ram = false;
    const raiz = 'c2bafff6-e1c8-4b23-b275-8ed0d9449c78';
    const datos = '/mnt/datos';
    const device = '/dev/vdb1';
    function montar() {
      if (!ext4) return 'mount: el volumen todavía no tiene un sistema de ficheros.';
      if (modo) return 'mount: /dev/vdb1 ya está montado en /mnt/datos.';
      modo = 'rw';
      return '';
    }
    function ejecutar(linea) {
      const args = tokenizar(linea);
      const sudo = args[0] === 'sudo';
      if (sudo) args.shift();
      const cmd = args.join(' ');
      if (!sudo && ['mkfs.ext4', 'mount', 'umount', 'e2fsck'].includes(args[0])) return 'Esta operación requiere sudo en el laboratorio.';
      switch (cmd) {
        case 'stat nota.txt':
          return '  Fichero: nota.txt\n  Tamaño: 1           Bloques: 8       Bloque E/S: 4096   fichero regular\nDispositivo: 254,1   Inodo: 39122   Enlaces: 1\n     Acceso: (0644/-rw-r--r--)   Uid: (1000/usuario)   Gid: (1000/usuario)';
        case 'ls -i nota.txt': return '39122 nota.txt';
        case 'du -h nota.txt': return '4,0K    nota.txt';
        case 'df -Th':
          return 'S.ficheros     Tipo   Tamaño Usados Disp. Uso% Montado en\n/dev/vda1      ext4      20G   5,0G   14G  27% /' +
            (modo ? '\n/dev/vdb1      ext4     976M    28K  909M   1% /mnt/datos' : '') +
            (ram ? '\ntmpfs          tmpfs     64M      0   64M   0% /mnt/ram' : '');
        case 'df -i':
          return 'S.ficheros       Inodos IUsados ILibres IUso% Montado en\n/dev/vda1       1310720   98420 1212300    8% /' +
            (modo ? '\n/dev/vdb1         65536      11   65525    1% /mnt/datos' : '') +
            (ram ? '\ntmpfs            512000       1  511999    1% /mnt/ram' : '');
        case 'lsblk -f':
          return 'NAME   FSTYPE LABEL UUID                                 MOUNTPOINTS\nvda\n└─vda1 ext4         ' + raiz +
            ' /\nvdb\n└─vdb1' + (ext4 ? ' ext4   Datos ' + ESTUDIO_UUID : '') + (modo ? ' /mnt/datos' : '');
        case 'sudo': return desconocida;
        case 'mkfs.ext4 -L Datos /dev/vdb1':
          if (modo) return 'mkfs.ext4: /dev/vdb1 está montado.';
          if (ext4) return 'La partición del laboratorio ya tiene formato ext4.';
          ext4 = true;
          return 'Creating filesystem with 262144 4k blocks and 65536 inodes\nFilesystem UUID: ' + ESTUDIO_UUID + '\nCreating journal: done\nWriting superblocks and filesystem accounting information: done';
        case 'blkid /dev/vdb1': return ext4 ? device + ': LABEL="Datos" UUID="' + ESTUDIO_UUID + '" TYPE="ext4"' : '';
        case 'cat /etc/fstab':
          return '# Origen  Punto de montaje  Tipo  Opciones  Dump  Pass\nUUID=' + raiz + ' / ext4 defaults 0 1' +
            (fstab ? '\nUUID=' + ESTUDIO_UUID + ' /mnt/datos ext4 defaults 0 2' : '');
        case 'mount -a': return fstab && !modo ? montar() : '';
        case 'mount /mnt/datos': return fstab ? montar() : 'mount: no se encuentra /mnt/datos en /etc/fstab.';
        case 'mount -L Datos /mnt/datos':
        case 'mount LABEL=Datos /mnt/datos':
        case 'mount -U ' + ESTUDIO_UUID + ' /mnt/datos':
        case 'mount UUID=' + ESTUDIO_UUID + ' /mnt/datos':
        case 'mount /dev/vdb1 /mnt/datos': return montar();
        case 'mount -o ro,remount /mnt/datos':
        case 'mount -o remount,ro /mnt/datos':
          if (!modo) return 'mount: /mnt/datos no está montado.';
          modo = 'ro'; return '';
        case 'findmnt /mnt/datos':
          return modo ? 'TARGET     SOURCE    FSTYPE OPTIONS\n/mnt/datos /dev/vdb1 ext4   ' + modo + ',relatime' : '';
        case 'umount /mnt/datos':
          if (!modo) return 'umount: /mnt/datos no está montado.';
          modo = ''; return '';
        case 'e2fsck -fn /dev/vdb1':
          if (modo) return 'Desmonta /mnt/datos antes de comprobarlo en esta práctica.';
          if (!ext4) return 'e2fsck: no hay un sistema de ficheros ext en /dev/vdb1.';
          return 'Pass 1: Checking inodes, blocks, and sizes\nPass 2: Checking directory structure\nPass 3: Checking directory connectivity\nPass 4: Checking reference counts\nPass 5: Checking group summary information\nDatos: 11/65536 files, 8492/262144 blocks';
        case 'mount -t tmpfs -o size=64m tmpfs /mnt/ram':
          if (ram) return 'El tmpfs del laboratorio ya está montado.';
          ram = true; return '';
        case 'umount /mnt/ram':
          if (!ram) return 'umount: /mnt/ram no está montado.';
          ram = false; return '';
        case 'swapon --show': return 'NAME      TYPE SIZE USED PRIO\n/swapfile file   1G 128M   -2';
        case 'free -h': return '             total   usado   libre  compartido  búf/caché  disponible\nMem:         3,8Gi   2,0Gi   600Mi        12Mi      1,2Gi       1,5Gi\nSwap:        1,0Gi   128Mi   896Mi';
        default: return desconocida;
      }
    }
    return {ejecutar, prompt: () => local};
  }
  return {awk, ssh, fs: discos};
})();
