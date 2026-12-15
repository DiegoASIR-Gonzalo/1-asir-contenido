// Las columnas alimentan tanto el esquema visible como las tablas locales.
const labData = (() => {
  const table = (definition, rows) => ({
    columns: definition.split(', ').map(field => {
      const [name, ...parts] = field.split(' ');
      return { name, type: parts.join(' ') };
    }), rows
  });

  const mensajeria = {
    oficinas: table('IdOficina INT PRIMARY KEY, Ciudad VARCHAR(30) NOT NULL, Direccion VARCHAR(50), Telefono VARCHAR(15)', [
      [101, 'Sevilla', 'Calle Feria 12', '954000101'],
      [102, 'Cádiz', 'Calle Ancha 7', '956000102'],
      [103, 'Málaga', 'Calle Larios 21', '952000103'],
      [104, 'Córdoba', 'Calle Cruz 5', '957000104']
    ]),
    repartidores: table('IdRepartidor INT PRIMARY KEY, Nombre VARCHAR(30) NOT NULL, FechaContratacion DATE, SueldoBase DECIMAL(6,2), IdOficina INT REFERENCES oficinas(IdOficina)', [
      [11,'Vera','2018-03-01',1650,101], [12,'Mateo','2021-08-15',1350,101],
      [13,'Carla','2020-07-01',1750,102], [14,'Luis','2016-12-05',1580,103],
      [15,'Inés','2024-01-19',1290,103], [16,'Pablo','2026-10-12',1460,104]
    ]),
    clientes: table('IdCliente INT PRIMARY KEY, Nombre VARCHAR(30) NOT NULL, Ciudad VARCHAR(30), Correo VARCHAR(50)', [
      [1,'Lucía Torres','Sevilla','lucia@example.org'], [2,'Bruno Gil','Cádiz','bruno@example.org'],
      [3,'Marta Ruiz','Málaga','marta@example.org'], [4,'Hugo León','Córdoba','hugo@example.org'],
      [5,'Clara Ortiz','Sevilla','clara@example.org'], [6,'Ana Vega','Málaga','ana@example.org'],
      [7,'Nora Vidal','Cádiz','nora@example.org'], [8,'Diego Sol','Sevilla','diego@example.org']
    ]),
    envios: table('IdEnvio INT PRIMARY KEY, IdCliente INT REFERENCES clientes(IdCliente), IdRepartidor INT REFERENCES repartidores(IdRepartidor), FechaEnvio DATE, PesoKg DECIMAL(5,2), Precio DECIMAL(6,2), Entregado CHAR(1)', [
      [1001,1,11,'2026-10-11',2.4,12.50,'S'], [1002,3,13,'2026-08-22',4,19.90,'S'],
      [1003,2,12,'2026-11-18',1.8,9.50,'S'], [1004,5,14,'2026-12-13',6.2,25,'N'],
      [1005,1,11,'2026-12-10',1.1,8,'S'], [1006,6,12,'2026-10-13',3.3,15,'S'],
      [1007,8,15,'2025-03-03',2,9.50,'S'], [1008,2,13,'2026-12-14',5.5,23.50,'N'],
      [1009,6,11,'2026-04-04',7,31,'S'], [1010,8,12,'2026-12-15',0.9,8,'N'],
      [1011,5,14,'2026-09-11',3,13.50,'S'], [1012,3,13,'2025-12-15',4.1,18,'S'],
      [1013,5,13,'2026-12-15',0.5,7,'N']
    ])
  };

  const streaming = {
    usuarios: table('IdUsuario INT PRIMARY KEY, Nombre VARCHAR(30) NOT NULL, Pais VARCHAR(30), FechaRegistro DATE, Suscripcion VARCHAR(15)', [
      [1,'Sofía','España','2024-02-01','Premium'], [2,'Leo','Chile','2025-01-01','Básica'],
      [3,'Andrés','España','2024-10-01','Básica'], [4,'Eva','Perú','2023-02-20','Premium'],
      [5,'Luz','Chile','2024-12-31','Premium'], [6,'Miguel','España','2026-02-16','Básica'],
      [7,'Alba','Perú','2025-01-15','Básica'], [8,'Noa','México','2026-11-15','Premium'],
      [9,'Irene','España','2026-04-04','Básica']
    ]),
    peliculas: table('IdPelicula INT PRIMARY KEY, Titulo VARCHAR(50) NOT NULL, Genero VARCHAR(20), DuracionMin INT, FechaEstreno DATE', [
      [21,'La última estación','Drama',110,'2023-09-17'], [22,'Órbita','Ciencia ficción',120,'2021-12-20'],
      [23,'Al sur','Comedia',90,'2020-11-01'], [24,'Mar de fondo','Drama',95,'2022-08-01'],
      [25,'La señal','Suspense',130,'2023-10-01'], [26,'El bosque azul','Animación',82,'2026-08-02'],
      [27,'Azoteas','Comedia',103,'2024-11-15']
    ]),
    visualizaciones: table('IdVisualizacion INT PRIMARY KEY, IdUsuario INT REFERENCES usuarios(IdUsuario), IdPelicula INT REFERENCES peliculas(IdPelicula), FechaVisualizacion DATE, MinutosVistos INT, Valoracion INT', [
      [101,1,21,'2026-12-01',110,9], [102,1,22,'2026-10-09',100,7], [103,2,23,'2026-11-15',90,8],
      [104,3,24,'2026-02-17',95,9], [105,4,25,'2026-06-01',110,6], [106,5,24,'2026-10-15',95,8],
      [107,1,21,'2026-12-12',40,null], [108,4,21,'2026-12-05',110,8], [109,2,22,'2026-09-11',120,9],
      [110,7,23,'2025-02-10',80,8], [111,5,27,'2026-02-01',85,7], [112,6,25,'2026-11-30',45,7]
    ]),
    suscripciones: table('IdSuscripcion INT PRIMARY KEY, IdUsuario INT REFERENCES usuarios(IdUsuario), FechaInicio DATE NOT NULL, FechaFin DATE, PrecioMensual DECIMAL(6,2), Estado VARCHAR(12)', [
      [31,1,'2024-02-01','2025-07-18',9.99,'Cancelada'], [32,1,'2025-08-03',null,14.99,'Activa'],
      [33,2,'2025-01-01',null,6.99,'Activa'], [34,3,'2024-10-01','2026-07-15',5,'Cancelada'],
      [35,4,'2023-02-20',null,12.99,'Activa'], [36,5,'2024-12-31',null,13.99,'Activa'],
      [37,6,'2026-02-16',null,6.99,'Activa'], [38,7,'2025-01-15','2025-07-31',11,'Cancelada'],
      [39,8,'2026-11-15',null,14.99,'Activa'], [40,9,'2026-04-04','2026-05-04',8,'Cancelada'],
      [41,9,'2026-05-05',null,7.99,'Activa']
    ])
  };

  // SCOTT procede de «Tabla departampentos.txt». Las fechas se expresan en ISO.
  const scott = {
    dept: table('deptno INT PRIMARY KEY, dname VARCHAR(14), loc VARCHAR(13)', [
      [10,'ACCOUNTING','NEW YORK'], [20,'RESEARCH','DALLAS'], [30,'SALES','CHICAGO'], [40,'OPERATIONS','BOSTON']
    ]),
    emp: table('empno INT PRIMARY KEY, ename VARCHAR(10), job VARCHAR(9), mgr INT, hiredate DATE, sal DECIMAL(7,2), comm DECIMAL(7,2), deptno INT REFERENCES dept(deptno)', [
      [7369,'SMITH','CLERK',7902,'1980-12-17',800,null,20],
      [7499,'ALLEN','SALESMAN',7698,'1981-02-20',1600,300,30],
      [7521,'WARD','SALESMAN',7698,'1981-02-22',1250,500,30],
      [7566,'JONES','MANAGER',7839,'1981-04-02',2975,null,20],
      [7654,'MARTIN','SALESMAN',7698,'1981-09-28',1250,1400,30],
      [7698,'BLAKE','MANAGER',7839,'1981-05-01',2850,null,30],
      [7782,'CLARK','MANAGER',7839,'1981-06-09',2450,null,10],
      [7788,'SCOTT','ANALYST',7566,'1982-12-09',3000,null,20],
      [7839,'KING','PRESIDENT',null,'1981-11-17',5000,null,10],
      [7844,'TURNER','SALESMAN',7698,'1981-09-08',1500,0,30],
      [7876,'ADAMS','CLERK',7788,'1983-01-12',1100,null,20],
      [7900,'JAMES','CLERK',7698,'1981-12-03',950,null,30],
      [7902,'FORD','ANALYST',7566,'1981-12-03',3000,null,20],
      [7934,'MILLER','CLERK',7782,'1982-01-23',1300,null,10]
    ])
  };

  function schema(challenge) {
    if (challenge.group !== 'scott') return { mensajeria, streaming }[challenge.group];
    if (!challenge.extra) return scott;
    return { ...scott, emp: { ...scott.emp, rows: [...scott.emp.rows, challenge.extra] } };
  }
  return { schema, today: '2026-12-15' };
})();
