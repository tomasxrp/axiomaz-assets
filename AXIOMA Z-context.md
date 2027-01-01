# AXIOMA Z Assets: Especificación de requisitos y diseño

Basado en la Propuesta funcional y técnica v1.0 (30-12-2026). Borrador para validación, 31-12-2026. Lo marcado como **(propuesto)** no está en el documento original y debe aprobarse.

## 1. Visión y alcance

AXIOMA Z Assets es una plataforma ITAM (gestión de activos de TI) propia, multicliente y multisede, con primer uso en la Red de Colegios Administración y Comercio. Controla el ciclo de vida de cada activo, deja trazabilidad de las intervenciones y convierte los hallazgos técnicos en decisiones de inversión.

**Objetivos:** línea base verificada, control patrimonial, continuidad operacional, planificación financiera y trazabilidad.

**Regla central:** una sola ficha maestra por activo. Todos los módulos usan el mismo identificador y registran eventos sobre él.

**Stack:** React + TypeScript, Spring Boot, PostgreSQL y Docker, desplegado en un servidor local.

## 2. Funcionamiento detallado

### 2.1 Jerarquía organizacional

AXIOMA Z → Cliente → Establecimiento → Edificio o pabellón → Piso o sector → Sala, oficina o laboratorio → Activo.

Cada usuario ve solo los clientes y sedes que tiene autorizados. Los activos y datos pertenecen al cliente, aunque el software sea de Axioma Z.

### 2.2 Levantamiento inicial (línea base)

1. Se crean el cliente, sus establecimientos y ubicaciones.
2. Se sube el Excel recibido a un área temporal. Nada entra todavía al inventario oficial.
3. El usuario mapea las columnas. El sistema valida y marca duplicados por serie, código previo o MAC.
4. El técnico verifica en terreno: serie, ubicación, propietario, estado y fotos. Se distingue lo **declarado** (Excel) de lo **observado** (terreno).
5. Se concilia cada fila: crear activo, vincular a uno existente o descartar con motivo.
6. Se cierra la línea base por sede con un informe (fecha de corte, pendientes, observaciones) que el cliente valida.

Los datos desconocidos quedan como pendientes de validación. Nunca se inventan.

### 2.3 Alta y etiquetado

El alta asigna un código permanente, por ejemplo `AZ-AC-000001` (AC = cliente). No incluye sede ni sala, porque cambian, y nunca se reutiliza. El código patrimonial previo del cliente se conserva como referencia.

Se genera una etiqueta con QR y código de barras, individual o masiva, en tamaños configurables. Cada reimpresión queda registrada. El QR solo lleva un identificador opaco o un enlace autenticado.

### 2.4 Operación diaria

Desde el celular, el técnico escanea la etiqueta, ve la ficha autorizada y puede:

- Asignar un custodio y adjuntar el acta de entrega.
- Trasladar, prestar o devolver, quedando origen, destino, fecha y autor.
- Registrar una mantención o un incidente vinculado.
- Cambiar estados y subir evidencia.

### 2.5 Estados independientes

Un activo tiene tres estados a la vez, que no se mezclan:

| Dimensión | Valores |
| --- | --- |
| Operativo | Operativo, con observaciones, parcial, fuera de servicio, en mantenimiento, en reparación, no localizado, pendiente de revisión |
| Condición física | Nuevo, bueno, regular, malo, irreparable, no evaluado |
| Patrimonial | Registrado, asignado, en préstamo, en tránsito, almacenado, propuesto para baja, baja autorizada, baja ejecutada |

### 2.6 Mantenciones y garantías

Un plan define actividad, frecuencia y checklist, y genera tareas para un activo o un conjunto. Cada tarea tiene responsable, supervisor, fecha, duración óptima y plazo máximo. Al ejecutarla se registran inicio, término, hallazgos, piezas, fotos, resultado y costo. El supervisor la revisa y cierra, o se reprograma con justificación.

Frecuencias sugeridas y configurables: actualizaciones y antivirus (semanal), almacenamiento y firmware (mensual), racks (trimestral), limpieza y UPS (semestral), vida útil (anual).

Las compras guardan proveedor, documento, recepción y garantía. El sistema avisa antes del vencimiento. El plazo de mantención interno no reemplaza el SLA del sistema de tickets.

### 2.7 Auditorías de inventario

Se crea una campaña (sede, sala, categoría, fecha, responsable). El sistema congela la lista de activos esperados y el técnico escanea en terreno. Se clasifican faltantes, sobrantes, duplicados, ubicación incorrecta y deterioro. Al cerrar se emite un informe con acciones correctivas y validación.

Cumplimiento = verificados / esperados × 100 (40 de 50 = 80 %). Los sobrantes se informan aparte.

### 2.8 Bajas

1. El técnico identifica el candidato con fotos y diagnóstico.
2. Se evalúa reparar, reutilizar o reponer.
3. Dirección Axioma Z emite el informe técnico y económico.
4. El representante del cliente autoriza o rechaza.
5. Se prepara el retiro, con respaldo y borrado seguro si aplica.
6. Se dispone: reciclaje, reutilización, retiro o enajenación.
7. El supervisor cierra con acta, evidencia, fecha y destino.

Axioma Z recomienda, pero **no puede dar de baja por sí sola** bienes del cliente. Pérdida, robo y siniestro tienen investigación diferenciada. Nada se borra: el historial sigue consultable.

### 2.9 Presupuesto e Índice de Salud Tecnológica (IST)

Cada recomendación tiene activo, justificación, prioridad, costo, año y estado (propuesta, presentada, aprobada, rechazada, postergada, ejecutada). Se consolida por sede y cliente sin duplicados.

| Dimensión del IST | Peso | Fuente de datos (propuesto) |
| --- | --- | --- |
| Disponibilidad operativa | 25 % | Activos operativos sobre el total activo |
| Vigencia tecnológica | 20 % | Antigüedad frente a la vida útil de la categoría |
| Ciberseguridad | 20 % | Checklist: SO con soporte, antivirus, parches |
| Cumplimiento de mantenciones | 15 % | Tareas cerradas dentro de plazo |
| Condición física | 10 % | Condición registrada |
| Calidad del inventario | 10 % | Fichas completas y verificadas |

IST = suma de (puntuación 0–100 × peso). Con 85, 60, 75, 90, 80 y 70 resulta 76,75. El tratamiento de datos faltantes está por validar.

### 2.10 Captura automatizada (fase 3)

Agentes y descubrimiento de red autorizados envían CPU, RAM, discos, SO, software, IP, MAC, firmware y última conexión. Lo detectado llega a la misma bandeja de conciliación del Excel. No se convierte solo en activo patrimonial.

## 3. Requisitos funcionales

F = fase de la hoja de ruta. La propuesta no asigna fase a todos los módulos; en esos casos es **(propuesto)**.

### Base: organizaciones, ubicaciones y usuarios (INV-02, INV-03)

| ID | Requisito | F |
| --- | --- | --- |
| RF-01 | Crear, editar y desactivar clientes y establecimientos | 1 |
| RF-02 | Gestionar ubicaciones jerárquicas (edificio, piso, sala) | 1 |
| RF-03 | Gestionar usuarios, roles y alcance por cliente y sede | 1 |
| RF-04 | Autenticar con Google Workspace, con MFA y revocación de sesiones | 1 |

### Activos y catálogo (INV-04)

| ID | Requisito | F |
| --- | --- | --- |
| RF-05 | Catálogo de categorías con atributos propios: computación, impresión y audiovisual, redes, servidores y energía, seguridad y telefonía, periféricos y repuestos, software y servicios | 1 |
| RF-06 | Registrar activos con identificación, ubicación, datos técnicos, estados, criticidad, verificación y finanzas | 1 |
| RF-07 | Generar código único permanente e impedir duplicados de código y serie | 1 |
| RF-08 | Marcar campos pendientes de validación y origen del registro | 1 |
| RF-09 | Diferenciar reglas de identificación de activos físicos, licencias y servicios | 1 |
| RF-10 | Adjuntar fotos, facturas, actas y otros documentos | 1 |
| RF-11 | Buscar y filtrar por código, serie, sede, sala, categoría, estado y custodio | 1 |
| RF-12 | Ver el historial completo del activo | 1 |
| RF-13 | Corregir datos conservando valor anterior, nuevo, fecha, autor y motivo | 1 |

### Importación y línea base

| ID | Requisito | F |
| --- | --- | --- |
| RF-14 | Importar Excel a un área temporal y mapear columnas | 1 |
| RF-15 | Detectar duplicados y errores antes de confirmar | 1 |
| RF-16 | Conciliar declarado contra observado y documentar diferencias | 1 |
| RF-17 | Emitir informe de línea base por sede y registrar validación del cliente | 1 |

### Etiquetado y móvil (INV-05)

| ID | Requisito | F |
| --- | --- | --- |
| RF-18 | Generar QR y código de barras; imprimir individual o masivo en tamaños configurables | 1 |
| RF-19 | Registrar impresiones y reimpresiones | 1 |
| RF-20 | Escanear con la cámara y abrir la ficha autorizada | 1 |
| RF-21 | Crear activos desde el móvil con fotos, ubicación, estado y serie | 1 |
| RF-22 | Trabajar sin conexión: cola local cifrada, sincronización y resolución de conflictos | 3 |

### Asignaciones y movimientos (INV-06, INV-07)

| ID | Requisito | F |
| --- | --- | --- |
| RF-23 | Asignar custodio, generar acta y conservar el historial | 2 |
| RF-24 | Registrar traslados, préstamos y devoluciones, con alerta de atraso **(propuesto)** | 2 |

### Mantenciones, adquisiciones y garantías (INV-08, INV-09)

| ID | Requisito | F |
| --- | --- | --- |
| RF-25 | Crear planes preventivos con frecuencia y checklist configurables | 2 |
| RF-26 | Registrar mantenciones preventivas y correctivas con todos sus datos de ejecución | 2 |
| RF-27 | Alertar vencimientos, permitir revisión, reprogramación justificada y cierre | 2 |
| RF-28 | Asociar incidentes o tickets, indisponibilidad, recurrencia y escalamiento | 2 |
| RF-29 | Registrar proveedor, compra, recepción y garantía; alertar vencimiento | 2 |
| RF-30 | Registrar reclamos, reparaciones externas y equipo de reemplazo | 2 |

### Software e infraestructura (INV-10, INV-11)

| ID | Requisito | F |
| --- | --- | --- |
| RF-31 | Controlar licencias, suscripciones, puestos, vigencias y equipos donde se usan **(propuesto: F2)** | 2 |
| RF-32 | Registrar equipos de red, enlaces, puertos y relaciones entre activos **(propuesto: F2)** | 2 |

### Auditoría y bajas (INV-12, INV-13)

| ID | Requisito | F |
| --- | --- | --- |
| RF-33 | Crear campañas, escanear, clasificar diferencias y cerrar con informe **(propuesto: F2)** | 2 |
| RF-34 | Flujo de baja de 7 pasos con causal y evidencia | 2 |
| RF-35 | Exigir aprobación de un representante habilitado del cliente | 2 |

### Presupuesto, indicadores e informes (INV-01, INV-14, INV-15)

| ID | Requisito | F |
| --- | --- | --- |
| RF-36 | Dashboard básico: registrados, operativos, en intervención, candidatos a baja **(propuesto: F1)** | 1 |
| RF-37 | Alertas y KPI avanzados, con filtro por cliente y sede | 3 |
| RF-38 | Recomendaciones de inversión y presupuesto por sede, cliente y año | 3 |
| RF-39 | Diferenciar canon y adicionales según contrato | 3 |
| RF-40 | Calcular IST con pesos configurables | 3 |
| RF-41 | Exportar inventario por sede a Excel y PDF | 1 |
| RF-42 | Informes automáticos (ver tabla siguiente) | 3 |

| Informe | Periodicidad |
| --- | --- |
| Inventario consolidado y por sede | Mensual o a demanda |
| Altas, traslados, asignaciones y bajas | Mensual |
| Mantenciones, pendientes y garantías | Mensual |
| Salud tecnológica e incidentes por activo | Mensual |
| Obsolescencia e inversión | Trimestral y anual |
| Auditoría y diferencias | Por campaña |

### Integraciones

| ID | Requisito | F |
| --- | --- | --- |
| RF-43 | Tickets: activo, incidentes, recurrencia, SLA, indisponibilidad | 2 |
| RF-44 | Planificación: tareas, responsables, plazos y evidencia **(propuesto: F2)** | 2 |
| RF-45 | Bóveda de credenciales: solo una referencia, nunca contraseñas | 2 |
| RF-46 | Dashboard gerencial: KPI, riesgos, presupuesto y reportes | 3 |
| RF-47 | Agentes y descubrimiento de red con conciliación | 3 |

### Permisos por perfil

| Perfil | Puede | No puede |
| --- | --- | --- |
| Dirección Axioma Z | Administrar, permisos, revisar, exportar, control global | Autorizar bajas en nombre del cliente |
| Supervisor | Validar, auditar, cerrar, funciones delegadas | Administrar permisos globales (propuesto) |
| Técnico | Registrar, mantener, mover, proponer bajas | Aprobar bajas |
| Practicante | Carga limitada | Aprobar, exportar masivo, ver secretos |
| Director de colegio | Consultar y ver reportes de su sede | Modificar (propuesto) |
| Representante del cliente | Aprobar asuntos patrimoniales según facultades | Editar datos técnicos (propuesto) |

## 4. Requisitos no funcionales

Las metas numéricas son **(propuestas)**: el documento deja RPO, RTO y métricas por definir.

| ID | Categoría | Requisito y meta |
| --- | --- | --- |
| RNF-01 | Autorización | Cada operación se valida en el servidor por organización, sede y rol |
| RNF-02 | Aislamiento | Ningún cliente accede a datos de otro; con pruebas negativas automatizadas |
| RNF-03 | Autenticación | MFA, sesión en cookie HttpOnly y Secure, revocación inmediata |
| RNF-04 | Cifrado en tránsito | HTTPS obligatorio |
| RNF-05 | Cifrado en reposo | Disco del servidor y respaldos cifrados |
| RNF-06 | Archivos | Adjuntos privados, descargados solo con permiso; validar tipo y tamaño (máx. 10 MB) |
| RNF-07 | Privacidad | Datos personales mínimos, retención definida; IP, MAC y ubicación nunca públicos |
| RNF-08 | Secretos | Ninguna contraseña en fichas ni en el repositorio |
| RNF-09 | Auditoría | Registro inalterable de acciones, exportaciones y cambios de permisos |
| RNF-10 | Respaldo | Diario y automático, con copia fuera del servidor; RPO 24 h |
| RNF-11 | Recuperación | RTO 4 h; prueba de restauración trimestral |
| RNF-12 | Rendimiento | Búsquedas y fichas bajo 2 s en el 95 % de los casos, con 20.000 activos |
| RNF-13 | Concurrencia | 50 usuarios simultáneos; control de ediciones en conflicto |
| RNF-14 | Disponibilidad | 99 % en horario hábil; reinicio automático de contenedores |
| RNF-15 | Usabilidad | Interfaz en español, adaptable a celular; escaneo a ficha en 3 pasos o menos |
| RNF-16 | Compatibilidad | Chrome, Edge y Safari actuales; instalable como PWA |
| RNF-17 | Mantenibilidad | Código modular, API documentada con OpenAPI, migraciones con Flyway, pruebas automatizadas |
| RNF-18 | Portabilidad | Todo el sistema levanta con Docker Compose y configuración por variables |
| RNF-19 | Observabilidad | Logs rotados, chequeos de salud y alerta si falla un respaldo |
| RNF-20 | Integridad | Sin borrado físico de activos; fechas en UTC y mostradas en hora de Chile |
| RNF-21 | Propiedad de datos | Exportación completa por cliente para entrega al término del servicio |

**Norma aplicable:** la Ley 21.719 de datos personales regirá desde el 15 de octubre de 2027 (aplazada por la Ley 21.855). Conviene diseñar desde ya para cumplirla y revisarlo con un abogado.

## 5. Modelo de datos

Una sola base y 22 tablas. La separación entre clientes se hace con `cliente_id`. Los atributos propios de cada categoría van en una columna `JSONB`, para no crear una tabla por tipo de equipo.

### 5.1 Tablas

| Tabla | Campos principales | Para qué |
| --- | --- | --- |
| cliente | nombre, codigo, ultimo\_correlativo | Multicliente y numeración |
| establecimiento | cliente\_id, nombre | Sedes |
| ubicacion | establecimiento\_id, padre\_id, tipo, nombre | Árbol edificio, piso, sala |
| usuario | email, nombre, rol, activo | Acceso |
| usuario\_alcance | usuario\_id, cliente\_id, establecimiento\_id | Qué puede ver |
| persona | cliente\_id, nombre, email, cargo | Custodios, aunque no usen el sistema |
| categoria | nombre, tipo, vida\_util\_anios, esquema\_atributos | Catálogo |
| activo | ver 5.2 | Ficha maestra |
| activo\_relacion | origen\_id, destino\_id, tipo, detalle | Redes, licencias instaladas, reemplazos |
| asignacion | activo\_id, persona\_id, desde, hasta | Custodia |
| movimiento | activo\_id, tipo, origen\_id, destino\_id, devolucion\_prevista | Traslados y préstamos |
| adquisicion | cliente\_id, proveedor, documento, fechas, garantia\_hasta | Compras y garantías |
| plan\_mantencion | categoria\_id, actividad, frecuencia\_dias, checklist | Preventivas |
| mantencion | tipo, estado, responsable, supervisor, plazos, resultado, costo, ticket\_ref, indisponibilidad | Intervenciones, incidentes y garantías |
| mantencion\_activo | mantencion\_id, activo\_id | Una tarea para varios equipos |
| baja | activo\_id, causal, estado, aprobador, borrado\_seguro, destino | Flujo de baja |
| campana\_auditoria | tipo, establecimiento\_id, filtros, estado | Auditorías y línea base |
| auditoria\_detalle | campana\_id, activo\_id, resultado, ubicacion\_observada, accion | Diferencias |
| carga\_item | origen (EXCEL o AGENTE), lote, datos JSONB, estado, activo\_id | Área temporal de conciliación |
| recomendacion | activo\_id, tipo, anio, prioridad, costo, cobertura, estado | Presupuesto |
| adjunto | entidad, entidad\_id, ruta, tipo, sha256 | Evidencias de cualquier módulo |
| log\_auditoria | usuario\_id, accion, entidad, entidad\_id, antes, despues, motivo, fecha | Trazabilidad |

### 5.2 Tabla activo

- **Identificación:** id (UUID), codigo, codigo\_cliente, serie, marca, modelo, categoria\_id, propietario, origen.
- **Ubicación:** cliente\_id, establecimiento\_id, ubicacion\_id. El custodio vigente sale de `asignacion`.
- **Estados:** estado\_operativo, condicion\_fisica, estado\_patrimonial, verificacion, criticidad.
- **Finanzas:** adquisicion\_id, fecha\_compra, valor\_compra, valor\_reposicion, fecha\_renovacion, fecha\_vencimiento.
- **Técnica:** atributos JSONB (CPU, RAM, disco, SO, IP, MAC, firmware).
- **Control:** version (bloqueo optimista), creado\_en, actualizado\_en.

### 5.3 Reglas en la base

- `codigo` único; serie única por cliente y marca cuando existe.
- Una sola asignación vigente y una sola baja en curso por activo (índices únicos parciales).
- Recomendación única por activo, tipo y año, salvo las rechazadas.
- El usuario de la aplicación no puede modificar ni borrar `log_auditoria`.
- El IST, el dashboard y los informes se calculan desde estas tablas.

## 6. Arquitectura

Un **monolito modular**: un solo backend, ordenado por módulos. Es lo más simple de operar en un servidor local.

Navegador o celular → Nginx (HTTPS, archivos de React) → API Spring Boot → PostgreSQL y volumen de evidencias.

| Capa | Tecnología sugerida |
| --- | --- |
| Frontend | React 19, TypeScript, Vite, React Router, TanStack Query, PWA |
| Escaneo | Librería ZXing en el navegador |
| Backend | Java 25 LTS, Spring Boot 4.2, Spring Security, Spring Data JPA, Flyway, Bean Validation |
| Documentos | Apache POI (Excel), ZXing (QR y barras), OpenPDF (PDF) |
| Base de datos | PostgreSQL 18 (ya existe la 19, recién publicada) |
| Servidor web | Nginx |

**Paquetes del backend:** organizacion, seguridad, activo, importacion, etiqueta, custodia, mantencion, baja, auditoria, presupuesto, informe, integracion.

**Ejemplos de API:**

| Método y ruta | Acción |
| --- | --- |
| GET /api/activos | Buscar con filtros y paginación |
| POST /api/activos | Alta |
| GET /api/activos/codigo/{codigo} | Resolver un escaneo |
| POST /api/activos/{id}/movimientos | Trasladar o prestar |
| POST /api/importaciones | Subir Excel |
| POST /api/bajas/{id}/aprobacion | Decisión del cliente |
| GET /api/informes/inventario | Exportar |

## 7. Docker y despliegue

### 7.1 Contenedores

| Servicio | Función | Expuesto |
| --- | --- | --- |
| proxy | Nginx con el build de React y proxy a /api | 80 y 443 |
| backend | API Spring Boot y tareas programadas | No |
| db | PostgreSQL | No |
| backup | pg\_dump y copia de evidencias cada noche | No |

### 7.2 Estructura del repositorio

```
axioma-assets/
  frontend/   Dockerfile, nginx.conf, src/
  backend/    Dockerfile, src/
  db/init/    creación del usuario de aplicación
  scripts/    backup.sh, restore.sh
  compose.yaml
  .env.example
```

### 7.3 compose.yaml base

```yaml
services:
  proxy:
    build: ./frontend
    ports: ["80:80", "443:443"]
    volumes: ["./certs:/etc/nginx/certs:ro"]
    depends_on:
      backend: { condition: service_healthy }
    networks: [web]
    restart: unless-stopped

  backend:
    build: ./backend
    environment:
      SPRING_DATASOURCE_URL: jdbc:postgresql://db:5432/axioma
      SPRING_DATASOURCE_USERNAME: axioma_app
      SPRING_DATASOURCE_PASSWORD: ${DB_APP_PASSWORD}
      SPRING_FLYWAY_USER: axioma_owner
      SPRING_FLYWAY_PASSWORD: ${DB_OWNER_PASSWORD}
      APP_STORAGE_PATH: /data/evidencias
    volumes: ["evidencias:/data/evidencias"]
    healthcheck:
      test: ["CMD", "wget", "-qO-", "http://localhost:8080/actuator/health"]
      interval: 15s
      retries: 10
    depends_on:
      db: { condition: service_healthy }
    networks: [web, datos]
    restart: unless-stopped

  db:
    image: postgres:18
    environment:
      POSTGRES_DB: axioma
      POSTGRES_USER: axioma_owner
      POSTGRES_PASSWORD: ${DB_OWNER_PASSWORD}
      DB_APP_PASSWORD: ${DB_APP_PASSWORD}
    volumes:
      - pgdata:/var/lib/postgresql
      - ./db/init:/docker-entrypoint-initdb.d:ro
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U axioma_owner -d axioma"]
      interval: 10s
      retries: 10
    networks: [datos]
    restart: unless-stopped

  backup:
    image: postgres:18
    entrypoint: ["/bin/bash", "/scripts/backup.sh"]
    environment:
      PGPASSWORD: ${DB_OWNER_PASSWORD}
    volumes:
      - ./scripts:/scripts:ro
      - ./respaldos:/respaldos
      - evidencias:/data/evidencias:ro
    depends_on:
      db: { condition: service_healthy }
    networks: [datos]
    restart: unless-stopped

networks:
  web:
  datos:
    internal: true

volumes:
  pgdata:
  evidencias:
```

Faltan por escribir los Dockerfiles, nginx.conf y los scripts.

### 7.4 Puntos críticos del servidor local

- **HTTPS es obligatorio.** Sin él, el navegador del celular no permite usar la cámara.
- **Se necesita un nombre de dominio.** El inicio de sesión con Google no acepta una IP privada como dirección de retorno.
- **Acceso desde otras sedes.** Hay que definir VPN (recomendada) o publicación segura en internet.
- **Sin internet no habrá login de Google.** Conviene una cuenta local de emergencia con segundo factor.
- **Hardware sugerido:** Linux, 4 núcleos, 16 GB de RAM, SSD, UPS y un disco o equipo aparte para respaldos.

## 8. Plan de desarrollo y aceptación

| Entrega | Contenido |
| --- | --- |
| 0. Base | Repositorio, Docker Compose, Flyway, login y roles |
| 1. MVP | Organizaciones, ubicaciones, fichas, importación, fotos, QR, búsqueda, permisos, auditoría de cambios, exportación |
| 2. Operación | Asignaciones, movimientos, mantenciones, garantías, bajas, auditorías, tickets, licencias y redes |
| 3. Inteligencia | Agentes, presupuesto, IST, informes automáticos, modo sin conexión |

**Criterios mínimos de aceptación:**

- Alta y escaneo de un activo sin duplicados.
- Un usuario de un cliente no puede ver ni modificar datos de otro.
- Toda modificación y traslado queda trazado.
- La exportación por sede es correcta.
- Una baja no avanza sin aprobación y evidencia.
- Un respaldo se restaura con éxito.
- La importación se concilia sin pérdida de filas.

## 9. Decisiones pendientes

- ¿Existe ya el sistema de tickets, el de planificación y la bóveda? Sin su API no se puede diseñar la integración.
- ¿Los directores y representantes del cliente tienen cuentas del mismo Google Workspace?
- ¿Cuántas sedes, activos y usuarios se esperan?
- ¿Desde dónde accederán las sedes al servidor?
- ¿Qué tamaño de etiqueta y qué impresora se usarán?
- ¿Qué se hará con los datos faltantes en el IST?
- ¿Quién puede autorizar bajas por cada cliente?
- ¿Cuál es el calendario, el presupuesto y el alcance contractual?
