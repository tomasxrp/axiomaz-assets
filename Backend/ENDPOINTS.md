# Estructura, tablas y endpoints

Dónde va cada archivo, qué columnas tiene cada tabla y qué hace la función detrás de cada ruta. El orden de construcción y las tablas están en `GUIA.md`; los campos exactos de cada JSON, en `../AXIOMA Z-backend-context.md`, sección 3.

## Estructura del proyecto

Un paquete por módulo, y dentro de él sus entidades. Todo va en `src/main/java/cl/axiomaz/assets/`.

```text
comun/          Textos, Fechas
                errores/   ManejadorErrores, DatoInvalidoException, SinSesionException,
                           SinPermisoException, NoEncontradoException, ConflictoException
seguridad/      SeguridadConfig, AuthController, AuthService, CuentaGoogleService,
                UsuarioActual, Acceso, Permiso, Rol
                dto/       LoginRequest
organizacion/   cliente/          Cliente, ClienteController, ClienteService, ClienteRepository, dto/
                establecimiento/  Establecimiento, EstablecimientoController, EstablecimientoService,
                                  EstablecimientoRepository, dto/
                ubicacion/        Ubicacion, UbicacionController, UbicacionService, UbicacionRepository, dto/
usuario/        Usuario, UsuarioController, UsuarioService, UsuarioRepository, AlcanceService
                dto/       UsuarioRequestDTO, UsuarioResponseDTO
bitacora/       Evento, EventoController, EventoRepository, Bitacora
                dto/       EventoResponseDTO, CambioDTO
activo/         Activo, ActivoController, ActivoService, ActivoRepository
                Adjunto, AdjuntoController, AdjuntoService, AdjuntoRepository
                categoria/ Categoria, CategoriaRepository
                EtiquetaController, EtiquetaService
                dto/       DatosActivo, ActualizarActivoRequest, ActivoResponse, AdjuntoDto, IdsRequest
registro/       Registro, RegistroController, RegistroService, RegistroRepository
                RegistroPaso, AuditoriaDetalle
                FolioModulo, FolioModuloRepository, ConteoService
                motor/     DefinicionModulo, Campo, Transicion, Validador
                modulos/   Asignaciones, Movimientos, Mantenciones, GarantiasCompras, Licencias,
                           Tickets, Auditorias, Bajas, Presupuesto
                dto/       NuevoRegistroRequest, RegistroResponse, LecturaRequest, ConteoResponse
importacion/    ImportacionController, ImportacionService
                Detectado, DetectadoController, DetectadoService, DetectadoRepository
                dto/       ImportacionRequest, ImportacionResponse, DecisionRequest, DetectadoResponse
informe/        InformeController, InformeService
                PesoIst, PesoIstRepository, IstController, IstService
                dto/       ExportacionRequest
```

Las migraciones van en `src/main/resources/db/migration/`. Las pruebas repiten los mismos paquetes en `src/test/java/cl/axiomaz/assets/`.

| Archivo | Responsabilidad |
| --- | --- |
| Entidad (`Cliente`) | La tabla y sus relaciones |
| `Controller` | Ruta HTTP y formato de entrada; sin reglas |
| `Service` | Permisos, reglas, transacción y bitácora |
| `Repository` | Consultas a la base |
| `dto/` | Lo que entra y sale en JSON |

- Un módulo usa el servicio de otro, no su repositorio.
- La API devuelve DTO, nunca entidades.

## Tablas

Son 15. Todos los textos usan el tipo `text`, y los `id` son UUID generados en Java, salvo donde se indica.

| Tabla | Entidad | Paquete | Migración |
| --- | --- | --- | --- |
| `cliente` | `Cliente` | `organizacion` | V2 |
| `establecimiento` (en el JSON, `Sede`) | `Establecimiento` | `organizacion` | V3 |
| `usuario` | `Usuario` | `usuario` | V4 |
| `usuario_alcance` | `@ManyToMany` en `Usuario` | `usuario` | V5 |
| `ubicacion` | `Ubicacion` | `organizacion` | V6 |
| `log_auditoria` | `Evento` | `bitacora` | V7 |
| `categoria` | `Categoria` | `activo` | V8 |
| `activo` | `Activo` | `activo` | V9 |
| `adjunto` | `Adjunto` | `activo` | V9 |
| `folio_modulo` | `FolioModulo` | `registro` | V10 |
| `registro` | `Registro` | `registro` | V10 |
| `registro_paso` | `RegistroPaso` | `registro` | V10 |
| `auditoria_detalle` | `AuditoriaDetalle` | `registro` | V10 |
| `detectado` | `Detectado` | `importacion` | V11 |
| `peso_ist` | `PesoIst` | `informe` | V11 |

En el JSON cambian algunos nombres: `establecimiento_id` viaja como `sedeId`. Un texto sin dato se guarda como `''`; una fecha de día sin dato se guarda como `NULL` y se responde `""`.

### Tabla `cliente`

| Columna | Tipo | Nulo | Clave | Detalle |
| --- | --- | --- | --- | --- |
| `id` | uuid | No | PK | |
| `nombre` | text | No | | |
| `codigo` | text | No | Única | 2 a 4 letras mayúsculas |
| `ultimo_correlativo` | integer | No | | Parte en 0. Último número usado en los códigos de activo |

### Tabla `establecimiento`

| Columna | Tipo | Nulo | Clave | Detalle |
| --- | --- | --- | --- | --- |
| `id` | uuid | No | PK | |
| `cliente_id` | uuid | No | FK `cliente` | |
| `nombre` | text | No | | |

### Tabla `usuario`

| Columna | Tipo | Nulo | Clave | Detalle |
| --- | --- | --- | --- | --- |
| `id` | uuid | No | PK | |
| `nombre` | text | No | | |
| `correo` | text | No | | Único sin distinguir mayúsculas |
| `rol` | text | No | | `ADMIN`, `SUPERVISOR`, `TECNICO`, `PRACTICANTE`, `DIRECTOR`, `REPRESENTANTE` |
| `activo` | boolean | No | | `false` quita el acceso |
| `clave_hash` | text | Sí | | BCrypt. Solo en la cuenta de emergencia; nunca sale en el JSON |

### Tabla `usuario_alcance`

La clave primaria son las dos columnas juntas.

| Columna | Tipo | Nulo | Clave | Detalle |
| --- | --- | --- | --- | --- |
| `usuario_id` | uuid | No | FK `usuario` | |
| `establecimiento_id` | uuid | No | FK `establecimiento` | Sede que puede ver |

### Tabla `ubicacion`

| Columna | Tipo | Nulo | Clave | Detalle |
| --- | --- | --- | --- | --- |
| `id` | uuid | No | PK | |
| `establecimiento_id` | uuid | No | FK `establecimiento` | |
| `padre_id` | uuid | Sí | FK `ubicacion` | `NULL` en el primer nivel. Debe ser de la misma sede |
| `tipo` | text | No | | `edificio`, `piso`, `sala` |
| `nombre` | text | No | | |
| `nombre_norm` | text | No | | Nombre normalizado, para impedir repetidos |

### Tabla `log_auditoria`

| Columna | Tipo | Nulo | Clave | Detalle |
| --- | --- | --- | --- | --- |
| `id` | uuid | No | PK | |
| `orden` | bigint identity | No | | Lo genera la base. Ordena eventos con la misma fecha; no va en el JSON |
| `fecha` | timestamptz | No | | |
| `usuario_id` | uuid | Sí | FK `usuario` | `NULL` si lo hizo el sistema |
| `usuario_nombre` | text | No | | Nombre en ese momento; es el `usuario` del JSON |
| `accion` | text | No | | Por ejemplo, "Alta del activo" |
| `entidad` | text | No | | `cliente`, `sede`, `ubicacion`, `usuario`, `activo`, `importacion`, `informe`, `red`, `ist` o la clave del módulo |
| `entidad_id` | text | No | | Sin clave foránea: apunta a varias tablas. En el IST vale `ist` |
| `establecimiento_id` | uuid | Sí | FK `establecimiento` | `NULL`: solo lo ve `ADMIN` |
| `referencia` | text | No | | Código o folio y nombre |
| `cambios` | jsonb | No | | Lista de `{ campo, antes, despues }`; `[]` si no hay |
| `motivo` | text | No | | |

### Tabla `categoria`

| Columna | Tipo | Nulo | Clave | Detalle |
| --- | --- | --- | --- | --- |
| `id` | smallint | No | PK | Del 1 al 8, fijo en la migración |
| `nombre` | text | No | Única | Igual que en `dominio/catalogo.ts`; es la `categoria` del JSON |
| `tipo` | text | No | | `físico`, `licencia`, `servicio` |
| `vida_util_anios` | integer | Sí | | `NULL` en Software y Servicios |
| `esquema_atributos` | jsonb | No | | Lista de claves permitidas en `atributos` |

### Tabla `activo`

| Columna | Tipo | Nulo | Clave | Detalle |
| --- | --- | --- | --- | --- |
| `id` | uuid | No | PK | No debe cambiar: va impreso en el QR |
| `codigo` | text | No | Única | `AZ-{cliente}-{6 dígitos}` |
| `codigo_cliente` | text | No | | Código patrimonial previo |
| `nombre` | text | No | | |
| `serie` | text | No | | |
| `serie_norm` | text | No | | Serie normalizada |
| `marca` | text | No | | |
| `marca_norm` | text | No | | Marca normalizada |
| `modelo` | text | No | | |
| `propietario` | text | No | | |
| `categoria_id` | smallint | No | FK `categoria` | |
| `origen` | text | No | | `MANUAL`, `EXCEL`, `AGENTE` |
| `cliente_id` | uuid | No | FK `cliente` | No va en el JSON. No cambia nunca |
| `establecimiento_id` | uuid | No | FK `establecimiento` | Debe ser del mismo cliente |
| `ubicacion_id` | uuid | Sí | FK `ubicacion` | Debe ser de la misma sede |
| `custodio` | text | No | | Nombre, o `''` |
| `estado_operativo` | text | No | | `operativo`, `con observaciones`, `parcial`, `fuera de servicio`, `en mantenimiento`, `en reparación`, `no localizado`, `pendiente de revisión` |
| `condicion_fisica` | text | No | | `nuevo`, `bueno`, `regular`, `malo`, `irreparable`, `no evaluado` |
| `estado_patrimonial` | text | No | | `registrado`, `asignado`, `en préstamo`, `en tránsito`, `almacenado`, `propuesto para baja`, `baja autorizada`, `baja ejecutada` |
| `verificacion` | text | No | | `verificado`, `declarado`, `pendiente` |
| `criticidad` | text | No | | `alta`, `media`, `baja` |
| `fecha_compra` | date | Sí | | |
| `garantia_hasta` | date | Sí | | |
| `valor_compra` | bigint | Sí | | Pesos enteros |
| `valor_reposicion` | bigint | Sí | | Pesos enteros |
| `atributos` | jsonb | No | | Datos técnicos, de texto a texto; `{}` si no hay |
| `version` | integer | No | | Parte en 1. `@Version` de JPA |
| `creado_en` | timestamptz | No | | |
| `actualizado_en` | timestamptz | No | | |

### Tabla `adjunto`

| Columna | Tipo | Nulo | Clave | Detalle |
| --- | --- | --- | --- | --- |
| `id` | uuid | No | PK | Forma la `url` del JSON: `/api/adjuntos/{id}` |
| `activo_id` | uuid | No | FK `activo` | |
| `nombre` | text | No | | Nombre original |
| `tipo` | text | No | | `image/jpeg` o `application/pdf` |
| `ruta` | text | No | Única | Ruta interna del archivo; no va en el JSON |
| `tamano_bytes` | bigint | No | | Máximo 10 MB |
| `sha256` | text | No | | Huella para comprobar que no se alteró |
| `creado_en` | timestamptz | No | | Es la `fecha` del JSON |

### Tabla `folio_modulo`

| Columna | Tipo | Nulo | Clave | Detalle |
| --- | --- | --- | --- | --- |
| `modulo` | text | No | PK | Una fila por cada uno de los nueve módulos |
| `ultimo` | integer | No | | Parte en 0. Se bloquea la fila para sacar el siguiente |

### Tabla `registro`

| Columna | Tipo | Nulo | Clave | Detalle |
| --- | --- | --- | --- | --- |
| `id` | uuid | No | PK | |
| `modulo` | text | No | FK `folio_modulo` | `asignaciones`, `movimientos`, `mantenciones`, `garantias-compras`, `licencias`, `tickets`, `auditorias`, `bajas`, `presupuesto` |
| `folio` | text | No | Única | `{PREFIJO}-{6 dígitos}` |
| `titulo` | text | No | | |
| `activo_id` | uuid | Sí | FK `activo` | Según el módulo |
| `establecimiento_id` | uuid | No | FK `establecimiento` | Sede al crear el registro |
| `destino_establecimiento_id` | uuid | Sí | FK `establecimiento` | Solo traslados. También viaja como `datos.destinoSedeId` |
| `estado` | text | No | | Uno de los estados del módulo |
| `datos` | jsonb | No | | Campos del módulo, de texto a texto |
| `creado_en` | timestamptz | No | | |
| `creado_por_id` | uuid | No | FK `usuario` | |
| `creado_por_nombre` | text | No | | Es el `creadoPor` del JSON |

Contenido de `datos` en cada módulo. `motivo` nunca va aquí: queda en el paso y en el evento.

| Módulo | Al crear | Los agrega el servidor | En las transiciones |
| --- | --- | --- | --- |
| `asignaciones` | `persona`, `desde`, `accesorios`, `observaciones` | | `recibidoPor`, `estadoDevolucion` |
| `movimientos` | `tipo`, `destino`, `persona`, `devolucion`, `razon` | `origenNombre`, `destinoSedeId`, `destinoNombre` | `recibidoPor`, `estadoDevolucion`, `devolucion` |
| `mantenciones` | `tipo`, `actividad`, `responsable`, `programada`, `plazo`, `frecuencia`, `checklist` | `terminadaEl` | `hecho`, `hallazgos`, `piezas`, `costo`, `resultado`, `programada`, `plazo` |
| `garantias-compras` | `detalle`, `proveedor`, `documento`, `fecha`, `monto`, `garantia` | | `recepcion`, `recibidoPor`, `reclamo`, `reemplazo`, `solucion` |
| `licencias` | `software`, `proveedor`, `puestos`, `usados`, `vence`, `equipos` | | `puestos`, `usados`, `vence` |
| `tickets` | `asunto`, `prioridad`, `solicitante`, `detalle` | | `escaladoA`, `solucion`, `indisponibilidad` |
| `auditorias` | `nombre`, `tipo`, `ubicacion`, `responsable`, `plazo` | `ubicacionNombre` | `acciones`, `marcarFaltantes`, `observacionCliente` |
| `bajas` | `causal`, `diagnostico`, `investigacion` | | `alternativa`, `costoReparar`, `informe`, `comentarioCliente`, `respaldo`, `borrado`, `destinoFinal`, `receptor`, `acta`, `fechaRetiro` |
| `presupuesto` | `recomendacion`, `justificacion`, `prioridad`, `costo`, `anio`, `cobertura` | | `costoReal` |

### Tabla `registro_paso`

| Columna | Tipo | Nulo | Clave | Detalle |
| --- | --- | --- | --- | --- |
| `id` | uuid | No | PK | |
| `registro_id` | uuid | No | FK `registro` | |
| `orden` | integer | No | | 1, 2, 3… No va en el JSON |
| `fecha` | timestamptz | No | | |
| `usuario_id` | uuid | No | FK `usuario` | |
| `usuario_nombre` | text | No | | Es el `usuario` del JSON |
| `accion` | text | No | | Etiqueta visible de la transición |
| `detalle` | text | No | | Resumen de los campos recibidos |

### Tabla `auditoria_detalle`

Guarda las dos listas de `conteo`: esperados y sobrantes.

| Columna | Tipo | Nulo | Clave | Detalle |
| --- | --- | --- | --- | --- |
| `id` | uuid | No | PK | |
| `registro_id` | uuid | No | FK `registro` | |
| `tipo` | text | No | | `esperado`, `sobrante` |
| `orden` | integer | No | | Posición en su lista |
| `activo_id` | uuid | Sí | FK `activo` | `NULL` solo en sobrantes no reconocidos |
| `codigo` | text | Sí | | Solo en sobrantes: lo leído |
| `resultado` | text | Sí | | Solo en esperados: `pendiente`, `verificado`, `deterioro`, `ubicación incorrecta`, `faltante` |
| `nota` | text | No | | |

### Tabla `detectado`

| Columna | Tipo | Nulo | Clave | Detalle |
| --- | --- | --- | --- | --- |
| `id` | uuid | No | PK | |
| `establecimiento_id` | uuid | No | FK `establecimiento` | |
| `nombre` | text | No | | |
| `ip` | text | No | | |
| `mac` | text | No | | |
| `sistema` | text | No | | |
| `visto_en` | timestamptz | No | | |
| `estado` | text | No | | `pendiente`, `vinculado`, `descartado` |
| `activo_id` | uuid | Sí | FK `activo` | Se llena al crear o vincular |
| `motivo` | text | No | | Obligatorio al descartar |

### Tabla `peso_ist`

| Columna | Tipo | Nulo | Clave | Detalle |
| --- | --- | --- | --- | --- |
| `clave` | text | No | PK | `disponibilidad`, `vigencia`, `ciberseguridad`, `mantenciones`, `condicion`, `calidad` |
| `valor` | numeric(5,2) | No | | Los seis suman 100 |

### Restricciones e índices

Van en la migración que crea cada tabla. Protegen las reglas aunque dos peticiones lleguen a la vez.

```sql
-- V2 a V5
ALTER TABLE cliente ADD CHECK (codigo ~ '^[A-Z]{2,4}$');
ALTER TABLE establecimiento ADD UNIQUE (id, cliente_id);
CREATE UNIQUE INDEX usuario_correo ON usuario (lower(correo));
ALTER TABLE usuario_alcance ADD PRIMARY KEY (usuario_id, establecimiento_id);

-- V6 y V7
ALTER TABLE ubicacion ADD UNIQUE (id, establecimiento_id);
ALTER TABLE ubicacion ADD FOREIGN KEY (padre_id, establecimiento_id) REFERENCES ubicacion (id, establecimiento_id);
ALTER TABLE ubicacion ADD UNIQUE NULLS NOT DISTINCT (establecimiento_id, padre_id, nombre_norm);
CREATE INDEX log_orden ON log_auditoria (orden DESC);
CREATE INDEX log_entidad ON log_auditoria (entidad_id);
REVOKE UPDATE, DELETE, TRUNCATE ON log_auditoria FROM axioma_app;

-- V9: la sede debe ser del cliente y la ubicación debe ser de la sede
ALTER TABLE activo ADD FOREIGN KEY (establecimiento_id, cliente_id) REFERENCES establecimiento (id, cliente_id);
ALTER TABLE activo ADD FOREIGN KEY (ubicacion_id, establecimiento_id) REFERENCES ubicacion (id, establecimiento_id);
CREATE UNIQUE INDEX activo_serie ON activo (cliente_id, marca_norm, serie_norm) WHERE serie_norm <> '';
CREATE INDEX activo_sede ON activo (establecimiento_id);
CREATE INDEX adjunto_activo ON adjunto (activo_id);

-- V10
CREATE UNIQUE INDEX registro_abierto ON registro (modulo, activo_id)
  WHERE modulo IN ('asignaciones', 'movimientos', 'bajas')
    AND estado NOT IN ('Finalizada', 'Anulada', 'Recibido', 'Devuelto', 'Anulado', 'Cerrada', 'Rechazada');
CREATE UNIQUE INDEX presupuesto_anual ON registro (activo_id, (datos ->> 'anio'))
  WHERE modulo = 'presupuesto' AND estado <> 'Rechazada';
CREATE INDEX registro_sede ON registro (establecimiento_id);
CREATE INDEX registro_destino ON registro (destino_establecimiento_id);
ALTER TABLE registro_paso ADD UNIQUE (registro_id, orden);
ALTER TABLE auditoria_detalle ADD UNIQUE (registro_id, tipo, orden);
ALTER TABLE auditoria_detalle ADD UNIQUE (registro_id, activo_id);
CREATE UNIQUE INDEX auditoria_sobrante ON auditoria_detalle (registro_id, codigo) WHERE tipo = 'sobrante';

-- V11
CREATE INDEX detectado_sede ON detectado (establecimiento_id);
```

Las listas de valores fijos, como `rol` o `estado_operativo`, conviene limitarlas también con un `CHECK (columna IN (…))`.

## Reglas comunes de los endpoints

- El controlador solo recibe, valida el formato y llama al servicio. Las reglas van en el servicio.
- Toda función que escribe lleva `@Transactional`, y su evento se guarda en esa misma transacción.
- Respuestas: 200 con datos, 201 al crear, 204 sin contenido.
- Errores: 400 dato inválido, 401 sin sesión, 403 sin permiso, 404 inexistente o de otra sede, 409 conflicto. Siempre con `detail` en español.
- El servicio lanza `DatoInvalidoException` (400), `NoEncontradoException` (404) o `ConflictoException` (409) con el mensaje para la persona. El formato se valida en el DTO con `@Valid` (400). Solo `ManejadorErrores` arma la respuesta: los controladores no llevan `@ExceptionHandler`.

Funciones que usan casi todas las rutas:

| Función | Qué hace |
| --- | --- |
| `UsuarioActual.obtener()` | Lee de la base el usuario de la sesión, con rol y sedes vigentes. Si está desactivado, 401 |
| `Acceso.exigir(permiso)` | Revisa la matriz de roles. Si no lo tiene, 403 |
| `Acceso.exigirSede(sedeId)` | Revisa que la sede esté permitida. Si no, 404 |
| `Bitacora.anotar(evento)` | Guarda quién, qué, sobre qué, cambios y motivo |
| `ActivoService.aplicar(activo, cambios, accion, motivo)` | Único lugar que modifica una ficha: compara valores, sube `version` si algo cambió y anota el evento |
| `Textos.normalizar(texto)` | Quita tildes, mayúsculas y espacios de los extremos, para comparar |
| `Fechas.hoy()` | Día actual en `America/Santiago` |

## 1. Acceso: `AuthController`

**Archivo:** `seguridad/AuthController.java` · **Tablas:** `usuario`, `usuario_alcance`

### GET `/api/me` → `me()`
- **Permiso:** ninguno.
- **Hace:** devuelve el usuario de la sesión. Sin sesión, 401. En ambos casos entrega la cookie `XSRF-TOKEN`.
- **Responde:** Usuario.

### POST `/api/auth/login` → `iniciarSesion(LoginRequest)`
- **Recibe:** `{ correo, contraseña }`.
- **Hace:**
  1. Revisa el límite de intentos.
  2. Busca una cuenta activa con ese correo y compara la clave con BCrypt.
  3. Cambia el identificador de sesión y guarda la autenticación en ella.
- **Responde:** Usuario.
- **Errores:** 401 con el mismo mensaje si falla el correo o la clave; 429 por exceso de intentos.

### POST `/api/auth/logout` → configuración de Spring Security
- **Hace:** invalida la sesión y borra la cookie. Se configura con `.logout(...)`; no necesita controlador.
- **Responde:** 204, sin redirigir.

### GET `/oauth2/authorization/google` y `/login/oauth2/code/google` → Spring Security
- Las rutas las crea Spring. Tú escribes `CuentaGoogleService.loadUser()`:
  1. Exige que Google informe el correo como verificado.
  2. Busca una cuenta activa con ese correo. Si no existe, rechaza: nunca la crea.
- Si sale bien, redirige a `/inicio`.

## 2. Clientes: `ClienteController`

**Archivo:** `organizacion/ClienteController.java` · **Tablas:** `cliente`

### GET `/api/clientes` → `listar()`
- **Permiso:** sesión.
- **Hace:** `ADMIN` recibe todos; los demás, solo los clientes de sus sedes.
- **Responde:** Cliente[].

### POST `/api/clientes` → `crear(ClienteRequest)`
- **Permiso:** `administrar`.
- **Recibe:** `{ nombre, codigo }`.
- **Hace:**
  1. Limpia el nombre y pasa el código a mayúsculas.
  2. Exige entre 2 y 4 letras de la A a la Z.
  3. Guarda con `ultimo_correlativo = 0` y anota "Creó un cliente".
- **Responde:** Cliente.
- **Errores:** 400 por datos; 409 si el código ya existe.

## 3. Sedes: `EstablecimientoController`

**Archivo:** `organizacion/EstablecimientoController.java` · **Tablas:** `establecimiento`, `usuario_alcance`

### GET `/api/establecimientos` → `listar()`
- **Permiso:** sesión.
- **Hace:** devuelve solo las sedes permitidas.
- **Responde:** Sede[].

### POST `/api/establecimientos` → `crear(SedeRequest)`
- **Permiso:** `administrar`.
- **Recibe:** `{ nombre, clienteId }`.
- **Hace:** comprueba que el cliente exista, guarda la sede, da acceso a todos los `ADMIN` y anota "Creó una sede".
- **Responde:** Sede.
- **Errores:** 400 sin nombre; 404 si no existe el cliente.

## 4. Ubicaciones: `UbicacionController`

**Archivo:** `organizacion/UbicacionController.java` · **Tablas:** `ubicacion`

### GET `/api/ubicaciones` → `listar()`
- **Permiso:** sesión.
- **Hace:** devuelve las ubicaciones de las sedes permitidas, en lista plana. El árbol lo arma el frontend.
- **Responde:** Ubicación[].

### POST `/api/ubicaciones` → `crear(UbicacionRequest)`
- **Permiso:** `operar`.
- **Recibe:** `{ sedeId, padreId, tipo, nombre }`.
- **Hace:**
  1. Exige acceso a la sede.
  2. Si hay `padreId`, comprueba que sea de la misma sede.
  3. Rechaza un nombre repetido en el mismo nivel.
  4. Guarda y anota "Creó una ubicación".
- **Responde:** Ubicación.
- **Errores:** 400, 404, 409 por nombre repetido.

### PATCH `/api/ubicaciones/{id}` → `renombrar(id, NombreRequest)`
- **Permiso:** `operar`.
- **Recibe:** `{ nombre }`.
- **Hace:** exige la sede, revisa que el nombre no se repita, lo cambia y anota "Renombró una ubicación" con el valor anterior y el nuevo.
- **Responde:** Ubicación.

## 5. Usuarios: `UsuarioController`

**Archivo:** `usuario/UsuarioController.java` · **Tablas:** `usuario`, `usuario_alcance`

### GET `/api/usuarios` → `listar()`
- **Permiso:** `administrar`.
- **Hace:** devuelve todas las cuentas con sus sedes. Nunca incluye la clave.
- **Responde:** Usuario[].

### POST `/api/usuarios` → `crear(UsuarioRequest)`
- **Permiso:** `administrar`.
- **Recibe:** `{ nombre, correo, rol, sedesPermitidas, activo }`.
- **Hace:** valida correo, rol y que las sedes existan; guarda la cuenta y su alcance; anota "Creó una cuenta". Un `ADMIN` recibe siempre todas las sedes.
- **Responde:** Usuario.
- **Errores:** 400; 409 si el correo ya existe.

### PUT `/api/usuarios/{id}` → `actualizar(id, UsuarioRequest)`
- **Permiso:** `administrar`.
- **Hace:**
  1. Impide que alguien se desactive o se cambie el rol a sí mismo.
  2. Reemplaza los datos y las sedes.
  3. Anota "Cambió permisos de una cuenta" con rol, acceso y cantidad de sedes, antes y después.
- **Responde:** Usuario.
- **Errores:** 400, 404, 409.

## 6. Bitácora: `EventoController`

**Archivo:** `bitacora/EventoController.java` · **Tablas:** `log_auditoria`

### GET `/api/eventos` → `listar()`
- **Permiso:** sesión.
- **Hace:** filtra por sedes permitidas y ordena del más nuevo al más antiguo. Sin el permiso `bitacora`, solo entrega `entidad = "activo"`. Los eventos sin sede solo los ve `ADMIN`.
- **Responde:** Evento[].

No hay rutas para crear, editar ni borrar eventos.

## 7. Activos: `ActivoController`

**Archivo:** `activo/ActivoController.java` · **Tablas:** `activo`, `categoria`, `cliente`, `adjunto`

### GET `/api/activos` → `listar()`
- **Permiso:** sesión.
- **Hace:** devuelve los activos de las sedes permitidas, incluidos los dados de baja. Carga los adjuntos en una sola consulta, no una por activo.
- **Responde:** Activo[].

### POST `/api/activos` → `crear(DatosActivo)`
- **Permiso:** `activos.crear`.
- **Hace:**
  1. Exige acceso a la sede.
  2. Valida nombre, categoría del catálogo, listas de valores y que la ubicación sea de la sede.
  3. Rechaza una serie repetida para el mismo cliente y marca.
  4. Bloquea la fila del cliente, aumenta el correlativo y arma `AZ-{cliente}-{6 dígitos}`.
  5. Guarda con patrimonial `registrado`, sin custodio y `version = 1`.
  6. Guarda los adjuntos y anota "Alta del activo".
- **Responde:** Activo.
- **Errores:** 400, 404, 409 por serie, 413 por archivo.

### PATCH `/api/activos/{id}` → `actualizar(id, ActualizarActivoRequest)`
- **Permiso:** `activos.editar`.
- **Recibe:** `{ cambios, motivo, version }`. Un campo ausente no se toca; uno en `null` se borra.
- **Hace:**
  1. Busca el activo en las sedes permitidas.
  2. Rechaza si tiene la baja ejecutada, si la `version` no coincide o si falta el motivo.
  3. Ignora los campos que asigna el servidor.
  4. Si cambia la sede, exige acceso a la nueva y **que sea del mismo cliente**.
  5. Si cambia la sede o la ubicación, **rechaza cuando hay una baja en curso**.
  6. Repite las validaciones del alta, sincroniza adjuntos y llama a `aplicar(...)` con "Corrigió la ficha".
- **Responde:** Activo.
- **Errores:** 400, 404, 409.

## 8. Adjuntos: `AdjuntoController`

**Archivo:** `activo/AdjuntoController.java` · **Tablas:** `adjunto`

### GET `/api/adjuntos/{id}` → `descargar(id)`
- **Permiso:** sesión y acceso a la sede del activo.
- **Hace:** busca el adjunto, valida la sede y entrega el archivo con su tipo y `Cache-Control: private`.
- **Responde:** el archivo.
- **Errores:** 404.

La subida no tiene ruta: llega en `adjuntos` al crear o editar un activo. La resuelve `AdjuntoService.sincronizar(activo, adjuntos)`: decodifica los nuevos, acepta solo JPEG o PDF según su contenido, hasta 10 MB, y comprueba que los existentes sean de ese activo.

## 9. Etiquetas: `EtiquetaController`

**Archivo:** `activo/EtiquetaController.java` · **Tablas:** `log_auditoria`

### POST `/api/etiquetas/impresiones` → `registrarImpresion(IdsRequest)`
- **Permiso:** sesión.
- **Recibe:** `{ ids }`.
- **Hace:** por cada activo permitido anota "Imprimió la etiqueta", o "Reimprimió la etiqueta" si ya existía una impresión. No cambies esos textos: el frontend los reconoce.
- **Responde:** 204.

## 10. Registros: `RegistroController`

**Archivo:** `registro/RegistroController.java` · **Tablas:** `registro`, `registro_paso`, `auditoria_detalle`, `folio_modulo`, `activo`

Cuatro rutas atienden asignaciones, movimientos, mantenciones, compras, licencias, tickets, auditorías, bajas y presupuesto.

### GET `/api/registros` → `listar()`
- **Permiso:** sesión.
- **Hace:** devuelve los registros cuya sede, o sede de destino, esté permitida. Incluye pasos y conteo.
- **Responde:** Registro[].

### POST `/api/registros/{modulo}` → `crear(modulo, NuevoRegistroRequest)`
- **Permiso:** el de crear de cada módulo (tabla siguiente).
- **Recibe:** `{ activoId, sedeId, datos }`.
- **Hace:**
  1. Busca la definición del módulo. Si no existe, 404.
  2. Si hay activo, bloquea su fila y usa su sede. Exige acceso a la sede.
  3. Rechaza activos con baja ejecutada.
  4. Valida campos obligatorios, opciones, fechas y números.
  5. Aplica las reglas propias del módulo.
  6. Genera folio, título y estado inicial, y guarda el paso "Registro creado".
  7. Anota el evento y aplica el efecto sobre el activo.
- **Responde:** Registro.
- **Errores:** 400, 403, 404, 409 si ya hay uno en curso.

| `{modulo}` | Permiso | Reglas propias al crear |
| --- | --- | --- |
| `asignaciones` | `operar` | Una abierta por activo. No se permite con una baja en curso |
| `movimientos` | `operar` | Uno abierto por activo. **No se permite con una baja en curso.** En traslados, el destino debe ser otro lugar, con acceso y **del mismo cliente** |
| `mantenciones` | `operar` | El plazo no puede ser anterior a la fecha programada |
| `garantias-compras` | `operar` | Activo opcional |
| `licencias` | `operar` | Sin activo. Los usados no superan los puestos |
| `tickets` | `tickets` | Activo opcional |
| `auditorias` | `cerrar` | Congela la lista de activos esperados. Falla si no hay ninguno |
| `bajas` | `bajas.proponer` | Una abierta por activo. No se permite con un movimiento abierto. Pérdida, robo o siniestro exigen investigación |
| `presupuesto` | `presupuesto` | Una por activo y año, sin contar las rechazadas |

### POST `/api/registros/{id}/transiciones/{clave}` → `avanzar(id, clave, datos)`
- **Permiso:** el de la transición.
- **Recibe:** un mapa plano de campos, o `{}`.
- **Hace:**
  1. Bloquea el registro y después su activo, siempre en ese orden. Si no es visible, 404.
  2. Comprueba que la transición exista y salga del estado actual. Si no, 409.
  3. Exige el permiso y valida los campos.
  4. Combina los campos en `datos`, salvo `motivo`, que queda en el paso y en el evento.
  5. Cambia el estado, agrega el paso y anota el evento.
  6. Aplica el efecto sobre el activo.
- **Responde:** Registro.

Transiciones y su función. "Vuelve al uso" es `asignado` si tiene custodio y `registrado` si no.

| Módulo | `{clave}` | Permiso | Qué hace |
| --- | --- | --- | --- |
| `asignaciones` | `firmar` | `operar` | Pasa a Vigente; pone el custodio y deja el activo `asignado` |
| | `devolver` | `operar` | Finaliza; quita el custodio y deja el activo `almacenado` |
| | `anular` | `operar` | Anula antes de la firma |
| `movimientos` | `recibir` | `operar` | Cambia sede y ubicación al destino; vuelve al uso |
| | `devolver` | `operar` | Termina el préstamo; vuelve al uso |
| | `extender` | `operar` | Cambia la fecha de devolución |
| | `anular` | `operar` | Anula el traslado; vuelve al uso |
| `mantenciones` | `iniciar` | `operar` | Deja el activo `en mantenimiento` |
| | `terminar` | `operar` | Guarda hallazgos, costo, resultado y `terminadaEl`; pasa a revisión |
| | `cerrar` | `cerrar` | Aplica el resultado al activo y crea la siguiente si se repite |
| | `rechazar` | `cerrar` | Devuelve el trabajo al técnico |
| | `reprogramar` | `operar` | Cambia fecha y plazo |
| | `cancelar` | `operar` | Cancela; si estaba `en mantenimiento`, queda `pendiente de revisión` |
| `garantias-compras` | `recibir` | `operar` | Copia fecha de compra, garantía y valor al activo |
| | `reclamar` | `operar` | Abre un reclamo de garantía |
| | `resolver` | `operar` | Cierra el reclamo y vuelve a Recibida |
| | `anular` | `operar` | Anula una compra por recibir |
| `licencias` | `puestos` | `operar` | Actualiza puestos contratados y usados |
| | `renovar` | `operar` | Cambia el vencimiento |
| | `terminar` | `operar` | Da término |
| `tickets` | `atender` | `operar` | Pasa a En atención |
| | `escalar` | `operar` | Guarda a quién se escaló |
| | `resolver` | `operar` | Guarda la solución y las horas sin servicio |
| | `cerrar` | `operar` | Cierra |
| | `reabrir` | `tickets` | Vuelve a Abierto |
| `auditorias` | `cerrar` | `cerrar` | Lo pendiente pasa a `faltante`, y a `no localizado` si se pidió; lo contado queda `verificado` |
| | `validar` | `patrimonio.aprobar` | El cliente valida |
| `bajas` | `evaluar` | `operar` | Guarda la alternativa recomendada |
| | `informar` | `bajas.evaluar` | Envía al cliente; solo si se recomendó dar de baja |
| | `descartar` | `operar` | Descarta; vuelve al uso |
| | `autorizar` | `patrimonio.aprobar` | Deja el activo con `baja autorizada` |
| | `rechazar` | `patrimonio.aprobar` | Rechaza; vuelve al uso |
| | `preparar` | `operar` | Registra respaldo y borrado seguro |
| | `disponer` | `operar` | Registra destino y receptor |
| | `cerrar` | `cerrar` | `baja ejecutada`, `fuera de servicio` y sin custodio |
| `presupuesto` | `presentar` | `presupuesto` | Presenta al cliente |
| | `aprobar` | `patrimonio.aprobar` | El cliente aprueba |
| | `postergar` | `patrimonio.aprobar` | El cliente posterga |
| | `rechazar` | `patrimonio.aprobar` | El cliente rechaza |
| | `ejecutar` | `presupuesto` | Guarda el costo real |

**Protección de la baja.** Un activo puede entrar en baja con una asignación o mantención ya abierta. Por eso, mientras haya una baja en curso, solo el módulo `bajas` cambia `estadoPatrimonial`; los demás aplican el resto de sus efectos. Con la baja ejecutada, ningún registro modifica la ficha.

### POST `/api/registros/{id}/conteo` → `contar(id, LecturaRequest)`
- **Permiso:** `contar`.
- **Recibe:** `{ codigo }` al escanear, o `{ activoId, resultado, nota? }` al corregir a mano.
- **Hace:**
  1. Bloquea la auditoría y exige que esté Abierta.
  2. Con `codigo`, busca por enlace del QR, código AZ, código del cliente o serie.
  3. Si estaba pendiente, `verificado`; si ya se contó, `repetido`; si no estaba en la lista, `sobrante`.
  4. Con `activoId`, guarda resultado y nota: `actualizado`.
  5. Anota el evento, salvo que sea `repetido`.
- **Responde:** `{ registro, aviso }`.
- **Errores:** 404; 409 si la campaña ya cerró.

## 11. Importaciones: `ImportacionController`

**Archivo:** `importacion/ImportacionController.java` · **Tablas:** `activo`

### POST `/api/importaciones` → `importar(ImportacionRequest)`
- **Permiso:** `importar`.
- **Recibe:** `{ archivo, filas }`. Cada fila trae `fila`, `decision`, `datos` y, según el caso, `activoId` o `motivo`.
- **Hace:** recorre las filas en una sola transacción.
  - `crear`: usa la misma función interna que el alta de activos.
  - `vincular`: completa serie, código del cliente, marca, modelo y fecha de compra, solo si están vacíos.
  - `descartar`: exige motivo.
  - Al final anota "Importó activos" con el resumen y los descartes.
- **Responde:** `{ creados, vinculados, descartados }`.
- **Errores:** si falla una fila, no guarda ninguna y responde `Fila N: …`.

## 12. Informes: `InformeController`

**Archivo:** `informe/InformeController.java` · **Tablas:** `log_auditoria`

### POST `/api/informes/exportaciones` → `registrarExportacion(ExportacionRequest)`
- **Permiso:** `exportar`.
- **Recibe:** `{ nombre, filas }`, donde `filas` es un número.
- **Hace:** anota "Exportó un informe". El archivo lo genera el navegador.
- **Responde:** 204.

## 13. Equipos detectados: `DetectadoController`

**Archivo:** `importacion/DetectadoController.java` · **Tablas:** `detectado`, `activo`

### GET `/api/detectados` → `listar()`
- **Permiso:** sesión.
- **Hace:** devuelve los equipos detectados en las sedes permitidas.
- **Responde:** Detectado[].

### POST `/api/detectados/{id}/conciliacion` → `conciliar(id, DecisionRequest)`
- **Permiso:** `importar`.
- **Recibe:** `{ decision }`, más `activoId` o `motivo` según el caso.
- **Hace:** bloquea el equipo y exige que esté pendiente.
  - `crear`: da de alta un activo con origen `AGENTE` y categoría Computación; queda `vinculado`.
  - `vincular`: agrega IP, MAC y sistema operativo al activo elegido, sin borrar sus otros atributos.
  - `descartar`: exige motivo; queda `descartado`.
  - Anota "Concilió un equipo detectado".
- **Responde:** Detectado.
- **Errores:** 400, 404, 409 si ya fue conciliado.

## 14. Índice de salud: `IstController`

**Archivo:** `informe/IstController.java` · **Tablas:** `peso_ist`

### GET `/api/ist/pesos` → `obtenerPesos()`
- **Permiso:** sesión.
- **Responde:** los seis pesos. El índice lo calcula el frontend.

### PUT `/api/ist/pesos` → `guardarPesos(PesosRequest)`
- **Permiso:** `administrar`.
- **Hace:** exige las seis claves, sin negativos y con suma 100; guarda y anota "Cambió los pesos del IST".
- **Responde:** Pesos.
- **Errores:** 400.

## 15. Salud: Actuator

### GET `/actuator/health`
- Ya funciona. La usa Docker para saber si el servicio está listo.
