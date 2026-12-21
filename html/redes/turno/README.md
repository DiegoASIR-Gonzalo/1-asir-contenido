# Turno de mañana

Abre [turno.html](../turno.html) directamente en el navegador. Al copiar o publicar el juego, incluye también la carpeta `turno/` junto al HTML. Las rutas son relativas. Los scripts clásicos se cargan en orden con `defer` para que funcione también desde `file://`.

## Dónde cambiar cada cosa

| Archivo | Responsabilidad |
| --- | --- |
| [niveles/aula.js](niveles/aula.js) | Historia, puestos, pasos, pistas, objetos, preguntas y cierre del nivel 01 |
| [niveles/aula-terminal.js](niveles/aula-terminal.js) | Simulación de los dos equipos, sin acceso al sistema real |
| [niveles.js](niveles.js) | Registro, validación y reglas comunes de avance |
| [partida.js](partida.js) | Selección de nivel, reloj, estado por puesto y persistencia |
| [escenas.js](escenas.js), [equipo.js](equipo.js) | Conversaciones, resultados, terminal, editor y ayudas |
| [cuaderno.js](cuaderno.js), [profesor.js](profesor.js) | Notas, consultas del escenario, repaso e informe |
| [mapa.js](mapa.js), [camara.js](camara.js), [inicio.js](inicio.js) | Navegación, interacción y arranque |
| [arte/](arte/), [iconos.js](iconos.js), [sonido.js](sonido.js), [turno.css](turno.css), [fuentes/](fuentes/) | Aspecto y ambiente |

El [contexto de clase](contexto.md) conserva las notas del HTML original.

## Taller de redes y mapa

`niveles/taller.js` contiene los encargos de los seis puestos. `niveles/taller-red.js` simula el shell, el sistema de archivos, los perfiles guardados, la configuración efectiva y las pruebas. La terminal mantiene el directorio actual, resuelve rutas relativas, permisos de `sudo`, `cp`/`mv`/`rm`, y abre Nano desde el comando; el autocompletado sugiere comandos y rutas. Las salidas se generan a partir del estado virtual de cada PC e incluyen colores ANSI, una breve latencia y errores de red al arrancar con una configuración inválida.

El mapa isométrico original continúa hacia la derecha hasta el IES Gonzalo Nazareno. Puedes arrastrar el patio o pulsar las flechas para centrar la cámara. Cada edificio se abre al tocarlo o pulsar su marcador. Las coordenadas están en `edificiosCampus` en mapa.js. La ampliación se dibuja en [arte/fachada.js](arte/fachada.js) y el interior en [arte/taller.js](arte/taller.js).

## Añadir otro nivel en el aula

1. Crea un archivo en `niveles/` con el siguiente ejemplo. Usa un bloque local para no compartir variables con otros niveles.
2. En `../turno.html`, añade `<script defer src="./turno/niveles/ejemplo.js"></script>` después de los niveles existentes y antes de `partida.js`.
3. Abre `turno.html?nivel=ejemplo` o usa el selector del menú. El selector aparece al registrar el segundo nivel. El primer nivel es el predeterminado.
4. Si necesitas comandos nuevos, define la simulación en el bloque del nivel o en un script cargado inmediatamente antes. El nivel 01 muestra cómo separar un simulador largo.

```js
{
  registrarNivel({
    id: 'ejemplo', numero: '02', nombre: 'Prueba de red',
    practica: 'REDES', inicio: 495, repasoDesde: 615, fin: 630,
    despedida: 'Suena el timbre.', aprendizaje: 'Has localizado la dirección IPv4.',
    casos: [{
      id: 'consulta', puesto: 0, nombre: 'Lucía', so: 'windows',
      sistema: 'Windows 11', prompt: 'PS > ', cabecera: 'PowerShell',
      inicio: '¿Dónde miro mi IP?', charla: [], detalle: 'Te dejo el teclado.',
      ayuda: 'Consulta la configuración de red.',
      desenlace: '¡Ya la veo!', resumen: 'La IPv4 es 192.168.1.24.',
      pasos: [{
        id: 'leer-ip', titulo: 'Localiza la IPv4',
        pruebas: [['ip', 'Consulta la configuración.', 'Empieza por ip.', 'ipconfig', 'IPv4 anotada.']]
      }]
    }],
    simular(entrada) {
      return entrada.trim().toLowerCase() === 'ipconfig'
        ? ['IPv4  192.168.1.24', 'ip']
        : ['Prueba con ipconfig.'];
    },
    repaso: [['¿Qué dato has visto?', ['IPv4', 'MAC'], 0, 'Era una dirección IPv4.']]
  });
}
```

El resumen del nivel usa el historial de la partida. Usa `guia.ordenes` en cada caso si quieres escribir tus propias explicaciones para los comandos de referencia. Para añadir una pregunta del profe, declara `defensa` en el caso con la pregunta, las claves de prueba que se ofrecen, la clave correcta y los textos de acierto y fallo.

## Reglas de edición

- Conserva los ID del nivel, de los casos y de sus pasos al reordenar el contenido. Cada nivel tiene su propio guardado. Los enlaces a casos usan el fragmento `#consulta`. Se reservan `#mapa` y `#aula`.
- El aula actual tiene cuatro puestos, del 0 al 3. Asigna un puesto distinto a cada caso y cada compañero de consulta. Una sala con otra distribución requiere ajustar el dibujo y sus zonas interactivas.
- Cada paso tiene un solo tipo principal. `pruebas` acepta órdenes en cualquier orden, `opciones` presenta decisiones, `comparar` abre un recurso, `aplicar` confirma una edición y `web` simula la entrega. `editor` y `panel` personalizan las opciones. `repara: true` cambia el equipo al superar ese paso.
- Cada prueba usa `[clave, objetivo, pista, comando de solución, nota]`. La clave es única dentro del caso. La función `simular(entrada, { caso, paso, cambio })` devuelve `[salida, clave, orientación]`. Una consulta informativa puede omitir la clave. Nunca ejecutes la entrada del jugador.
- Una decisión usa `pregunta`, `pista`, `opciones`, `ok` y `fallos`. Los índices empiezan en cero. Cada pregunta del repaso usa `[pregunta, opciones, índice correcto, explicación]`.
- Los recursos de comparación usan `caso` e `indicio`. Dos recursos que aportan la misma evidencia comparten indicio. Esto permite investigar desde el aula antes de sentarse.

## Comprobar cambios

Desde la raíz del repositorio ejecuta `node --test html/redes/turno/turno.test.cjs`. Las pruebas leen los niveles registrados en el HTML y comprueban los comandos de solución. En el navegador prueba también el recorrido con pistas, cambia de puesto, recarga y termina el repaso.

## Ciudad del Río · niveles 05 y 06

Toca el tren junto al aula 01 para ir a la ciudad y el tren del muelle para volver. La tecla T permite hacer el mismo viaje. [arte/tren.js](arte/tren.js) coordina el viaje, la cámara y las puertas. [arte/anden.js](arte/anden.js) define las poses del personal, los letreros, las llamadas y las zonas de interacción. Las coordenadas de la puerta son comunes al dibujo y a la detección de toques. Los sonidos de la estación están en [sonido.js](sonido.js). El campo `mundo` de cada nivel filtra sus edificios en `mapa.js`. Los niveles del campus conservan sus identificadores y sus partidas. La ciudad tiene su propio escenario en [arte/ciudad.js](arte/ciudad.js).

Para añadir un encargo, inserta un objeto en `encargosRutas` o `vecinos` en [niveles/ciudad.js](niveles/ciudad.js). Dale un ID estable. Escribe la introducción, las consultas con sus variantes y las acciones en orden. `despacho` calcula el siguiente salto por prefijo y métrica total. `cable` enlaza fichas con tomas, `sello` aplica una dirección en el recorrido NAT y `decidir` pide interpretar un resultado. Hay tres tomas por panel. Los datos son ficticios y las consultas no salen del navegador.

[central.js](central.js) gestiona los controles, el examen corto y la ayuda. [arte/central.js](arte/central.js) dibuja cada escena. Solo se guardan las respuestas confirmadas, el borrador y las capturas. Las animaciones se reconstruyen al entrar. El examen corto es independiente del progreso.

## Centro de exámenes y nivel 07

El marcador 07, el edificio del reloj en Ciudad del Río y el selector de nivel abren el Centro de exámenes (`?nivel=rutas#centro`). Desde el Centro se puede elegir «Cinco minutos para abrir» o acceder directamente al episodio con `?nivel=rutas#final7`. Las máquinas son simulaciones locales. No ejecutan órdenes del sistema ni envían consultas a la red.

- `examen/banco.js` agrupa los ejercicios 1 a 26 de Comandos 2026 y tres fichas de objetivos generales (IPv6, captura y entrega). Para añadir una pregunta, usa `cmd`, `dato`, `leer`, `elegir`, `ficha` o `archivo` con un identificador estable. Cada tipo tiene ejemplos en el archivo. Las variantes de una orden se separan con `|`.
- `examen/terminal.js` genera salidas de Windows y Debian. Comparte las máquinas de `niveles/taller-red.js` con el taller.
- `examen/final.js` crea las nueve pruebas de la historia. El puesto y el PID se sortean una vez por partida. El episodio usa su propio avance, independiente de las mesas de los seis niveles anteriores.
- `examen/centro.js` maneja el cuaderno, las tandas, el simulacro, la corrección y el guardado local en `turno-redes:centro-v1`. El reloj del simulacro se basa en la hora de entrega, incluso si se cierra la pestaña. La corrección se muestra al regresar.
- `arte/examen.js` dibuja el exterior, el aula y sus animaciones. Respeta el ajuste de movimiento reducido.

Desde la raíz se ejecutan las pruebas con `node html/redes/turno/turno.test.cjs`. Incluyen la cobertura por ejercicio, las soluciones y variantes, las máquinas, el reparto del simulacro y la continuidad del nivel 07.
