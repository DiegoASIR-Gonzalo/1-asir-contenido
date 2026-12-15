// Las referencias SQL se ejecutan en una copia limpia de los datos en cada intento.
const labCatalog = (() => {
  const groups = { mensajeria: 'Mensajería', streaming: 'Streaming', scott: 'SCOTT' };
  const engines = ['MariaDB', 'PostgreSQL', 'Oracle'];
  const dialect = (maria, postgres, oracle) => Object.fromEntries(
    engines.map((engine, i) => [engine, [maria, postgres, oracle][i]])
  );
  const ago = (n, unit) => dialect(
    `DATE_SUB(CURDATE(), INTERVAL ${n} ${unit})`,
    `CURRENT_DATE - INTERVAL '${n} ${unit.toLowerCase()}'`,
    `ADD_MONTHS(TRUNC(SYSDATE), -${unit === 'YEAR' ? 12*n : n})`
  );
  const list = [];
  let group = 'mensajeria';
  function add(source, title, level, statement, hint, sql, options = {}) {
    const number = list.filter(c => c.group === group).length + 1;
    list.push({ group, number, id: group + '-' + source, source, title, level, statement, hint, sql, ...options });
  }
  add(5, 'Clientes con envíos', 1,
    'Muestra el `IdCliente` y el `Nombre` de los clientes que han realizado al menos un envío. Cada cliente debe aparecer una sola vez.',
    'Relaciona clientes y envios por IdCliente. Con EXISTS puedes comprobar si hay alguna coincidencia sin repetir al cliente.',
    `SELECT c.IdCliente, c.Nombre
FROM clientes c
WHERE EXISTS (
  SELECT 1 FROM envios e
  WHERE e.IdCliente = c.IdCliente
);`, { starter: 'SELECT *\nFROM clientes;' });
  add(8, 'Sueldos sobre la media', 1,
    'Muestra el `Nombre` y el `SueldoBase` de los repartidores que ganan más que la media de todos los repartidores.',
    'Calcula AVG(SueldoBase) en una subconsulta. Usa ese único valor como límite en WHERE.',
    `SELECT Nombre, SueldoBase
FROM repartidores
WHERE SueldoBase > (SELECT AVG(SueldoBase) FROM repartidores);`);
  add(1, 'Envíos bajo la media', 2,
    'Devuelve `IdEnvio`, `IdRepartidor` y `Precio` de los envíos más baratos que la media. Ordena por precio descendente y, en caso de empate, por repartidor ascendente.',
    'Filtra con una subconsulta que use AVG y aplica las dos direcciones de orden por separado.',
    `SELECT IdEnvio, IdRepartidor, Precio
FROM envios
WHERE Precio < (SELECT AVG(Precio) FROM envios)
ORDER BY Precio DESC, IdRepartidor ASC;`, { ordered: true });
  add(4, 'Facturación por repartidor', 2,
    'Muestra el `IdRepartidor` y el total facturado por cada repartidor, de mayor a menor total. Incluye los envíos pendientes y devuelve 0 para quien no tenga envíos.',
    'Parte de repartidores con LEFT JOIN. COALESCE convierte una suma nula en cero.',
    `SELECT r.IdRepartidor, COALESCE(SUM(e.Precio), 0) AS total
FROM repartidores r
LEFT JOIN envios e ON e.IdRepartidor = r.IdRepartidor
GROUP BY r.IdRepartidor
ORDER BY total DESC;`, { ordered: true });
  add(6, 'Oficinas con pendientes', 2,
    'Muestra todos los datos de las oficinas con algún envío pendiente (`Entregado = \'N\'`). Devuelve una fila por oficina.',
    'La relación entre oficinas y envios pasa por repartidores. DISTINCT evita duplicar una oficina.',
    `SELECT DISTINCT o.*
FROM oficinas o
JOIN repartidores r ON r.IdOficina = o.IdOficina
JOIN envios e ON e.IdRepartidor = r.IdRepartidor
WHERE e.Entregado = 'N';`);
  add(7, 'Clientes de la oficina 101', 2,
    'Lista los nombres de los clientes que han recibido envíos entregados por repartidores de la oficina 101. Ordena los nombres de la A a la Z, sin duplicados.',
    'Une tres tablas. Filtra por IdOficina y por Entregado antes de ordenar.',
    `SELECT DISTINCT c.Nombre
FROM clientes c
JOIN envios e ON e.IdCliente = c.IdCliente
JOIN repartidores r ON r.IdRepartidor = e.IdRepartidor
WHERE r.IdOficina = 101 AND e.Entregado = 'S'
ORDER BY c.Nombre;`, { ordered: true });
  add(9, 'Envíos por ciudad', 2,
    'Por cada ciudad de cliente con envíos, muestra la `Ciudad`, el número de envíos y la media de `PesoKg` redondeada a dos decimales.',
    'Agrupa por la ciudad del cliente, no por la de la oficina. Cuenta cada envío una vez.',
    `SELECT c.Ciudad, COUNT(*) AS envios, ROUND(AVG(e.PesoKg), 2) AS peso_medio
FROM clientes c JOIN envios e ON e.IdCliente = c.IdCliente
GROUP BY c.Ciudad;`);
  add(3, 'Un año sin envíos', 3,
    'Muestra todos los datos de los repartidores sin envíos en el último año. Incluye a quienes nunca han hecho envíos. El intervalo empieza el 15/12/2025, inclusive.',
    'Usa NOT EXISTS y limita la búsqueda a envíos cuya fecha sea igual o posterior al inicio del intervalo.',
    `SELECT r.* FROM repartidores r
WHERE NOT EXISTS (
  SELECT 1 FROM envios e
  WHERE e.IdRepartidor = r.IdRepartidor
    AND e.FechaEnvio >= {year}
);`, { date: true });
  add(2, 'Kilos entregados', 3,
    'Crea la vista `kg_entregados` con el ID, el nombre y el total de kilos entregados por cada repartidor. Incluye a todos, con 0 si no tienen entregas.',
    'Coloca el filtro de entregas en el ON de un LEFT JOIN para conservar a los repartidores sin entregas.',
    `CREATE VIEW kg_entregados AS
SELECT r.IdRepartidor, r.Nombre, COALESCE(SUM(e.PesoKg), 0) AS kg
FROM repartidores r LEFT JOIN envios e
  ON r.IdRepartidor = e.IdRepartidor AND e.Entregado = 'S'
GROUP BY r.IdRepartidor, r.Nombre;`, { view: 'kg_entregados' });
  add(10, 'Todo entregado', 3,
    'Crea la vista `sin_pendientes` con el nombre y el ID de oficina de cada repartidor que no tenga envíos pendientes. Incluye a quienes no tengan envíos.',
    'Busca la ausencia de envíos con Entregado = \'N\'. Tener una entrega completada no descarta que queden otras pendientes.',
    `CREATE VIEW sin_pendientes AS
SELECT r.Nombre, r.IdOficina FROM repartidores r
WHERE NOT EXISTS (
  SELECT 1 FROM envios e
  WHERE e.IdRepartidor = r.IdRepartidor AND e.Entregado = 'N'
);`, { view: 'sin_pendientes' });

  group = 'streaming';
  add(9, 'Cancelaciones de julio', 1,
    'Muestra todos los datos de las suscripciones canceladas en julio de cualquier año con un precio mensual entre 5 y 10 euros, ambos incluidos.',
    'Extrae el mes de FechaFin y usa BETWEEN para incluir los extremos.',
    `SELECT * FROM suscripciones
WHERE Estado = 'Cancelada' AND {monthNumber} = 7
  AND PrecioMensual BETWEEN 5 AND 10;`);
  add(8, 'Cuotas sobre la media', 2,
    'Muestra el nombre en mayúsculas, el tipo de suscripción y el precio mensual de los usuarios activos que pagan más que la media de las suscripciones activas.',
    'Aplica el filtro de estado en la consulta principal y también al calcular la media.',
    `SELECT UPPER(u.Nombre) AS nombre, u.Suscripcion, s.PrecioMensual
FROM usuarios u JOIN suscripciones s ON s.IdUsuario = u.IdUsuario
WHERE s.Estado = 'Activa' AND s.PrecioMensual > (
  SELECT AVG(PrecioMensual) FROM suscripciones WHERE Estado = 'Activa'
);`);
  add(1, 'Sesión de cine', 2,
    'Muestra una sola vez el nombre de cada usuario con suscripción activa que haya visto alguna película de más de 90 y menos de 120 minutos.',
    'Filtra por DuracionMin de la película, no por los minutos que vio el usuario. Excluye los dos extremos.',
    `SELECT DISTINCT u.Nombre FROM usuarios u
JOIN suscripciones s ON s.IdUsuario = u.IdUsuario
JOIN visualizaciones v ON v.IdUsuario = u.IdUsuario
JOIN peliculas p ON p.IdPelicula = v.IdPelicula
WHERE s.Estado = 'Activa' AND p.DuracionMin > 90 AND p.DuracionMin < 120;`);
  add(4, 'Ingresos por país', 2,
    'Muestra el país, el tipo de suscripción y la suma de las cuotas mensuales activas de cada combinación de país y tipo.',
    'Une suscripciones y usuarios. Agrupa por los dos campos que identifican cada combinación.',
    `SELECT u.Pais, u.Suscripcion, SUM(s.PrecioMensual) AS ingresos
FROM usuarios u JOIN suscripciones s ON s.IdUsuario = u.IdUsuario
WHERE s.Estado = 'Activa'
GROUP BY u.Pais, u.Suscripcion;`);
  add(6, 'Audiencia por país', 2,
    'Muestra cada país, el total de usuarios distintos registrados y el promedio de minutos por visualización, con dos decimales. Si no hay reproducciones, la media será NULL.',
    'Conserva a los usuarios sin actividad con LEFT JOIN. Usa COUNT(DISTINCT ...) para que cada usuario cuente una sola vez.',
    `SELECT u.Pais, COUNT(DISTINCT u.IdUsuario) AS usuarios,
       ROUND(AVG(v.MinutosVistos), 2) AS minutos
FROM usuarios u LEFT JOIN visualizaciones v ON v.IdUsuario = u.IdUsuario
GROUP BY u.Pais;`);
  add(2, 'Películas olvidadas', 2,
    'Muestra todos los datos de las películas sin visualizaciones en los últimos dos meses, desde el 15/10/2026 inclusive. Incluye las que nunca se han visto.',
    'Una película antigua también puede tener una visualización reciente. Descarta las que tengan alguna en el intervalo.',
    `SELECT p.* FROM peliculas p
WHERE NOT EXISTS (
  SELECT 1 FROM visualizaciones v
  WHERE v.IdPelicula = p.IdPelicula AND v.FechaVisualizacion >= {twoMonths}
);`, { date: true });
  add(7, 'Usuarios inactivos', 3,
    'Muestra todos los datos de los usuarios con suscripción activa sin visualizaciones desde el 15/11/2026 inclusive, hace un mes.',
    'Combina un JOIN para las suscripciones activas con NOT EXISTS para las visualizaciones recientes.',
    `SELECT u.* FROM usuarios u JOIN suscripciones s ON s.IdUsuario = u.IdUsuario
WHERE s.Estado = 'Activa' AND NOT EXISTS (
  SELECT 1 FROM visualizaciones v
  WHERE v.IdUsuario = u.IdUsuario AND v.FechaVisualizacion >= {month}
);`, { date: true });
  add(3, 'Resumen por usuario', 3,
    'Crea la vista `resumen_usuarios` con el ID de cada usuario, el número de películas distintas vistas y su valoración media con dos decimales. Incluye usuarios sin actividad, con 0 películas y media NULL.',
    'COUNT(DISTINCT IdPelicula) evita contar dos veces la misma película. AVG ya ignora los valores NULL.',
    `CREATE VIEW resumen_usuarios AS
SELECT u.IdUsuario, COUNT(DISTINCT v.IdPelicula) AS peliculas,
       ROUND(AVG(v.Valoracion), 2) AS media
FROM usuarios u LEFT JOIN visualizaciones v ON v.IdUsuario = u.IdUsuario
GROUP BY u.IdUsuario;`, { view: 'resumen_usuarios' });
  add(5, 'Clasificación de películas', 3,
    'Crea la vista `clasificacion` con título, género, valoración media a dos decimales y total de visualizaciones de cada película vista. Ordena por media y luego por número de valoraciones, ambos de mayor a menor. En empate, por título ascendente.',
    'COUNT(*) cuenta visualizaciones. COUNT(Valoracion) solo cuenta las que tienen una puntuación.',
    `CREATE VIEW clasificacion AS
SELECT p.Titulo, p.Genero, ROUND(AVG(v.Valoracion), 2) AS media,
       COUNT(*) AS reproducciones
FROM peliculas p JOIN visualizaciones v ON v.IdPelicula = p.IdPelicula
GROUP BY p.IdPelicula, p.Titulo, p.Genero
ORDER BY media DESC, COUNT(v.Valoracion) DESC, p.Titulo;`, { view: 'clasificacion', ordered: true });
  add(10, 'Antigüedad en meses', 3,
    'Muestra el nombre, la fecha de inicio de la suscripción activa y su antigüedad a 15/12/2026. Para estimar los meses, divide los días transcurridos entre 30,0 y redondea a dos decimales.',
    'Resta las fechas en días y divide por 30.0 antes de aplicar ROUND. La guía incluye la sintaxis de tu gestor.',
    `SELECT u.Nombre, s.FechaInicio, ROUND({days} / 30.0, 2) AS meses
FROM usuarios u JOIN suscripciones s ON s.IdUsuario = u.IdUsuario
WHERE s.Estado = 'Activa';`, { date: true });

  group = 'scott';
  add(18, 'Mandos y analistas', 1,
    'Muestra todas las columnas de los empleados cuyo puesto sea MANAGER o ANALYST.',
    'Con IN puedes comprobar si el puesto pertenece a una lista de valores.',
    "SELECT * FROM emp WHERE job IN ('MANAGER', 'ANALYST');");
  add(19, 'Sueldos del departamento 20', 1,
    'Devuelve todas las columnas de los empleados del departamento 20 con salario superior a 2000.',
    'Combina los dos filtros mediante AND. La comisión no forma parte del salario base.',
    'SELECT * FROM emp WHERE deptno = 20 AND sal > 2000;');
  add(20, 'Fuera de ventas', 1,
    'Muestra todos los datos de los empleados que no pertenecen al departamento SALES.',
    'Localiza el número del departamento SALES dentro de dept y exclúyelo.',
    `SELECT * FROM emp
WHERE deptno NOT IN (SELECT deptno FROM dept WHERE dname = 'SALES');`);
  add('12a', 'Medias altas', 2,
    'Devuelve el número de departamento y el salario medio, sin redondear, de los departamentos cuya media sea superior a 2000.',
    'Filtra con HAVING después de agrupar por deptno.',
    `SELECT deptno, AVG(sal) AS media FROM emp
GROUP BY deptno HAVING AVG(sal) > 2000;`);
  add('13a', 'Equipos numerosos', 2,
    'Muestra el número de departamento y la cantidad de empleados de cada departamento que tenga más de tres empleados.',
    'Agrupa por deptno y comprueba el tamaño de cada grupo en HAVING.',
    `SELECT deptno, COUNT(*) AS empleados FROM emp
GROUP BY deptno HAVING COUNT(*) > 3;`);
  add('14a', 'Total de comisiones', 2,
    'Muestra el número de departamento y la suma de las comisiones de los departamentos donde alguien cobra una comisión positiva.',
    'Los valores nulos se omiten en SUM. Agrupa solo por departamento y exige alguna comisión positiva.',
    `SELECT deptno, SUM(comm) AS comisiones FROM emp
GROUP BY deptno HAVING MAX(comm) > 0;`);
  add('12b', 'Todos los departamentos', 2,
    'Devuelve el número y el nombre de cada departamento junto al nombre de cada empleado. Conserva los departamentos sin personal con empleado NULL.',
    'La tabla de la izquierda en un LEFT JOIN conserva todas sus filas.',
    `SELECT d.deptno, d.dname, e.ename
FROM dept d LEFT JOIN emp e ON e.deptno = d.deptno;`);
  add('13b', 'Empleados y áreas', 2,
    'Lista el nombre del empleado y el de su departamento. Incluye una fila con nombre de empleado NULL para cada departamento vacío.',
    'Puedes partir de emp y usar RIGHT JOIN con dept para conservar también los departamentos vacíos.',
    `SELECT e.ename, d.dname FROM emp e
RIGHT JOIN dept d ON d.deptno = e.deptno;`);
  add('14b', 'Sin coincidencia', 3,
    'Devuelve `empno`, `ename`, `deptno` de dept y `dname`. Conserva ambas partes aunque no haya coincidencia. Para este reto se añade a LUNA, sin departamento.',
    'Usa una combinación externa completa. En MariaDB puedes unir dos consultas y limitar la segunda a las filas sin pareja.',
    dialect(`SELECT e.empno, e.ename, d.deptno, d.dname
FROM emp e LEFT JOIN dept d ON e.deptno = d.deptno
UNION ALL
SELECT e.empno, e.ename, d.deptno, d.dname
FROM dept d LEFT JOIN emp e ON e.deptno = d.deptno
WHERE e.empno IS NULL;`, ...Array(2).fill(`SELECT e.empno, e.ename, d.deptno, d.dname
FROM emp e FULL OUTER JOIN dept d ON e.deptno = d.deptno;`)),
    { extra: [8001,'LUNA','CLERK',null,'2026-01-15',1500,null,null] });
  add(15, 'Por encima de su equipo', 3,
    'Muestra todos los datos de los empleados cuyo salario supera el salario medio de su propio departamento.',
    'Usa alias diferentes para la tabla exterior y la interior. Correlaciona ambas por deptno.',
    `SELECT e.* FROM emp e
WHERE e.sal > (SELECT AVG(x.sal) FROM emp x WHERE x.deptno = e.deptno);`);
  add(16, 'Más que su jefe', 3,
    'Devuelve todas las columnas de los empleados que cobran más salario que su propio responsable.',
    'Une emp consigo misma. La columna mgr del empleado apunta al empno del responsable.',
    `SELECT e.* FROM emp e JOIN emp jefe ON jefe.empno = e.mgr
WHERE e.sal > jefe.sal;`);
  add(17, 'Los más veteranos', 3,
    'Muestra todas las columnas del empleado más antiguo de cada departamento. Si hay empate, incluye a todos los que comparten la primera fecha.',
    'Calcula la fecha mínima de contratación del departamento de cada empleado.',
    `SELECT e.* FROM emp e
WHERE hiredate = (SELECT MIN(x.hiredate) FROM emp x WHERE x.deptno = e.deptno);`);
  add(1, 'Alta de Ramos', 2,
    'Inserta en emp a RAMOS con número 8002. Copia el puesto, el salario y el departamento de ALLEN. Usa la fecha simulada de hoy y deja mgr y comm en NULL.',
    'Combina INSERT INTO y SELECT. Puedes mezclar valores fijos y columnas de ALLEN.',
    `INSERT INTO emp (empno, ename, job, sal, deptno, hiredate)
SELECT 8002, 'RAMOS', job, sal, deptno, {today}
FROM emp WHERE ename = 'ALLEN';`, { action: 'INSERT', date: true });
  add(6, 'Subida salarial', 2,
    'Aumenta en 100 el salario de los empleados que cobran menos que el salario medio inicial de toda la empresa.',
    'Actualiza sal con su valor anterior más 100. Calcula la media en una subconsulta independiente.',
    'UPDATE emp SET sal = sal + 100 WHERE sal < (SELECT AVG(sal) FROM emp);', { action: 'UPDATE' });
  add(7, 'Cambio de departamento', 2,
    'Traslada al departamento 10 a quien tenga la remuneración mínima. Suma el salario y la comisión, contando una comisión nula como 0.',
    'Calcula la misma expresión con la comisión en ambos lados de la comparación. Usa MIN en la subconsulta.',
    `UPDATE emp SET deptno = 10
WHERE sal + {nullFn}(comm, 0) = (SELECT MIN(sal + {nullFn}(comm, 0)) FROM emp);`, { action: 'UPDATE' });
  add(8, 'El sueldo de Ford', 2,
    'Asigna a todos los empleados con puesto CLERK el mismo salario que tiene FORD.',
    'Una subconsulta en SET puede devolver el salario de FORD. No olvides limitar la actualización al puesto pedido.',
    `UPDATE emp SET sal = (SELECT sal FROM emp WHERE ename = 'FORD')
WHERE job = 'CLERK';`, { action: 'UPDATE' });
  add(11, 'El salario más bajo', 2,
    'Elimina de emp a todos los empleados con el salario base mínimo de la empresa.',
    'Compara el salario de cada fila con el valor que devuelve MIN(sal).',
    'DELETE FROM emp WHERE sal = (SELECT MIN(sal) FROM emp);', { action: 'DELETE' });
  add(9, 'Por debajo de la media', 2,
    'Elimina de emp a quienes tengan un salario inferior a la media general inicial.',
    'En DELETE también puedes utilizar una consulta agregada como condición.',
    'DELETE FROM emp WHERE sal < (SELECT AVG(sal) FROM emp);', { action: 'DELETE' });
  add(10, 'Sin responsable', 3,
    'Elimina de emp a quienes pertenezcan a un departamento sin ningún MANAGER. Este reto añade a VEGA en el departamento 40.',
    'Busca los departamentos que sí tienen un MANAGER y exclúyelos del borrado.',
    `DELETE FROM emp WHERE deptno NOT IN (
  SELECT deptno FROM emp WHERE job = 'MANAGER'
);`, { action: 'DELETE', extra: [8001,'VEGA','CLERK',null,'2026-02-01',1200,null,40] });
  add(2, 'Alta de Salgado', 3,
    'Inserta a SALGADO (8003) en emp con el puesto de ADAMS, el responsable de CLARK, la fecha de SMITH, la media salarial del departamento 30 a dos decimales, la comisión de FORD y el departamento de KING.',
    'Especifica las ocho columnas de emp. Usa una subconsulta escalar por cada dato que necesitas obtener.',
    `INSERT INTO emp (empno, ename, job, mgr, hiredate, sal, comm, deptno)
VALUES (8003, 'SALGADO',
  (SELECT job FROM emp WHERE ename = 'ADAMS'),
  (SELECT mgr FROM emp WHERE ename = 'CLARK'),
  (SELECT hiredate FROM emp WHERE ename = 'SMITH'),
  (SELECT ROUND(AVG(sal), 2) FROM emp WHERE deptno = 30),
  (SELECT comm FROM emp WHERE ename = 'FORD'),
  (SELECT deptno FROM emp WHERE ename = 'KING')
);`, { action: 'INSERT' });

  const syntax = {
    today: dialect('CURDATE()', 'CURRENT_DATE', 'TRUNC(SYSDATE)'),
    nullFn: dialect('IFNULL', 'COALESCE', 'NVL'),
    monthNumber: dialect('MONTH(FechaFin)', 'EXTRACT(MONTH FROM FechaFin)', 'EXTRACT(MONTH FROM FechaFin)'),
    days: dialect('DATEDIFF(CURDATE(), s.FechaInicio)', '(CURRENT_DATE - s.FechaInicio)', '(TRUNC(SYSDATE) - s.FechaInicio)'),
    year: ago(1, 'YEAR'), month: ago(1, 'MONTH'), twoMonths: ago(2, 'MONTH'),
    limit: dialect('LIMIT 5', 'LIMIT 5', 'FETCH FIRST 5 ROWS ONLY')
  };
  function solution(challenge, engine) {
    const sql = typeof challenge.sql === 'string' ? challenge.sql : challenge.sql[engine];
    return sql.replace(/\{(\w+)\}/g, (_, key) => syntax[key][engine]);
  }
  return { groups, engines, list, syntax, solution };
})();
