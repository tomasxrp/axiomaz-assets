# Guía para construir el backend

Ordena el trabajo: qué tablas, rutas y pruebas van en cada paso. El detalle de cada campo, estado y mensaje está en `../AXIOMA Z-backend-context.md` ("contexto" de aquí en adelante). La función de cada ruta está explicada en `ENDPOINTS.md`.

## Arrancar

Requiere Docker abierto y Java 25 o superior.

```bash
docker compose up -d --wait
./mvnw spring-boot:run -Dspring-boot.run.profiles=dev
./mvnw verify      # pruebas; levantan su propio PostgreSQL
```

- Salud: http://localhost:8080/actuator/health
- Documentación de la API: http://localhost:8080/swagger-ui/index.html
- PostgreSQL: `localhost:5433`, base `axioma`. Las claves locales están en `compose.yaml`.
- Para empezar con la base vacía: `docker compose down -v` (borra los datos locales).

Migra `axioma_owner` y la aplicación se conecta como `axioma_app`, que no puede cambiar el esquema. Una migración ya aplicada no se edita: se agrega otra.

## Organización del código

Un paquete por módulo dentro de `cl.axiomaz.assets`:

| Paquete | Contenido |
| --- | --- |
| `seguridad` | Sesión, Google, roles, permisos y control de sede |
| `comun` | Errores, reloj de Chile, normalización de textos |
| `organizacion` | Clientes, sedes, ubicaciones |
| `usuario` | Cuentas y alcance |
| `bitacora` | Eventos |
| `activo` | Fichas, correlativos, adjuntos, etiquetas |
| `registro` | Motor de estados, nueve módulos, conteo |
| `importacion` | Excel conciliado y equipos detectados |
| `informe` | Exportaciones y pesos del IST |

Cada ruta sigue el mismo camino: `Controller` (HTTP y DTO) → `Service` (`@Transactional`, permisos, reglas, evento) → `Repository`. Las entidades JPA no salen en el JSON: se responde con `record` que calcan `esquemas.ts`.

## Relaciones

Decidido: una sola tabla `registro` para los nueve módulos (opción A del contexto). Es la forma que ya usa el frontend, permite un solo motor de estados y conserva todas las funciones.

| Tabla | Se relaciona con | Cardinalidad |
| --- | --- | --- |
| `establecimiento` | `cliente` | Un cliente tiene muchas sedes |
| `ubicacion` | `establecimiento` | Una sede tiene muchas ubicaciones |
| `ubicacion` | `ubicacion` (`padre_id`, opcional) | Árbol edificio → piso → sala |
| `usuario_alcance` | `usuario` y `establecimiento` | Muchos a muchos |
| `activo` | `cliente`, `establecimiento`, `categoria` | Muchos activos por cada uno |
| `activo` | `ubicacion` (opcional) | Muchos activos por ubicación |
| `adjunto` | `activo` | Un activo tiene muchos adjuntos |
| `registro` | `establecimiento`; `activo` (opcional) | Muchos registros por cada uno |
| `registro` | `establecimiento` (`destino_establecimiento_id`, opcional) | Solo traslados |
| `registro_paso` | `registro` | Un registro tiene muchos pasos |
| `auditoria_detalle` | `registro`; `activo` (opcional en sobrantes) | Una auditoría tiene muchas líneas |
| `detectado` | `establecimiento`; `activo` (opcional) | Muchos equipos por sede |
| `log_auditoria` | `usuario`; `establecimiento` (opcional) | `entidad_id` va sin clave foránea: apunta a varias tablas |

Restricciones que conviene poner en la base, no solo en Java:

| Regla | Cómo |
| --- | --- |
| Código de cliente y de activo únicos | `UNIQUE` |
| Correo único sin distinguir mayúsculas | Índice único sobre `lower(correo)` |
| Nombre de ubicación único por nivel | `UNIQUE NULLS NOT DISTINCT (establecimiento_id, padre_id, nombre_norm)` |
| La ubicación pertenece a la sede | Clave foránea compuesta `(ubicacion_id, establecimiento_id)` |
| Serie única por cliente y marca | Índice único `(cliente_id, marca_norm, serie_norm) WHERE serie_norm <> ''` |
| Un registro abierto por activo | Índice único parcial `(modulo, activo_id)` para asignaciones, movimientos y bajas en estado no final |
| Una recomendación por activo y año | Índice único parcial `(activo_id, (datos->>'anio'))` en presupuesto no rechazado |
| Folio único | `UNIQUE (modulo, folio)` |
| Bitácora inalterable | `REVOKE UPDATE, DELETE, TRUNCATE ON log_auditoria FROM axioma_app` en la misma migración que la crea |

Las columnas `_norm` las calcula Java igual que `normalizar()` en `lib/formato.ts`: sin tildes, en minúsculas y sin espacios en los extremos.

## Orden de trabajo

### Paso 1. Base — hecho

Proyecto, PostgreSQL, Flyway con dos usuarios, salud, 401 sin sesión y pruebas con Testcontainers.

### Paso 2. Acceso y errores

**Migraciones V2 a V5:** `cliente`, `establecimiento`, `usuario` (con `clave_hash` opcional para la cuenta de emergencia), `usuario_alcance`.

| Ruta | Permiso |
| --- | --- |
| GET `/api/me` | Pública: Usuario o 401 |
| POST `/api/auth/login` | Pública |
| POST `/api/auth/logout` | Sesión |
| GET `/oauth2/authorization/google` y `/login/oauth2/code/google` | Las crea Spring Security |

1. Errores: un `@RestControllerAdvice` que devuelva `ProblemDetail` con `detail` en español.
2. CSRF: `csrf.spa()` en `SeguridadConfig`.
3. Cuenta local con BCrypt y límite de intentos. El primer `ADMIN` se crea desde variables de entorno, nunca con una clave en una migración.
4. Google: registrar el cliente por variables y rechazar correos que no estén activos en `usuario`. Al terminar, redirigir a `/inicio`.
5. Leer rol, sedes y `activo` desde la base en cada petición. Así una desactivación se aplica al instante.

**Listo cuando:** `/api/me` responde 401 y entrega la cookie `XSRF-TOKEN`; se puede entrar y salir; un POST sin el encabezado CSRF responde 403.

### Paso 3. Organización, permisos y bitácora

**Migraciones V6 y V7:** `ubicacion` y `log_auditoria`. El contexto deja la bitácora para el paso 4, pero estas rutas ya escriben eventos.

| Ruta | Permiso |
| --- | --- |
| GET `/api/clientes` | Sesión |
| POST `/api/clientes` | `administrar` |
| GET `/api/establecimientos` | Sesión |
| POST `/api/establecimientos` | `administrar` |
| GET `/api/ubicaciones` | Sesión |
| POST `/api/ubicaciones` | `operar` |
| PATCH `/api/ubicaciones/{id}` | `operar` |
| GET `/api/usuarios` | `administrar` |
| POST `/api/usuarios` | `administrar` |
| PUT `/api/usuarios/{id}` | `administrar` |
| GET `/api/eventos` | Sesión; sin `bitacora`, solo los de activos |

Empieza por dos piezas que usará todo lo demás:

- `Acceso`: `exigir(permiso)` responde 403; `exigirSede(id)` responde 404. La matriz se copia de `dominio/permisos.ts`.
- `Bitacora.anotar(...)`: escribe en la transacción del servicio que la llama.

**Listo cuando:** hay pruebas de que un usuario no ve ni modifica datos de otra sede, y de que `axioma_app` no puede alterar la bitácora.

### Paso 4. Activos

**Migraciones:** V8 `categoria` con sus ocho filas (hecha); V9 `activo` y `adjunto`.

| Ruta | Permiso |
| --- | --- |
| GET `/api/activos` | Sesión |
| POST `/api/activos` | `activos.crear` |
| PATCH `/api/activos/{id}` | `activos.editar` |
| GET `/api/adjuntos/{id}` | Sesión y sede del activo |
| POST `/api/etiquetas/impresiones` | Sesión |

Hazlo en este orden: listar, crear sin adjuntos, editar, adjuntos, etiquetas.

- Correlativo: bloquear la fila de `cliente` (`PESSIMISTIC_WRITE`) y aumentar `ultimo_correlativo`.
- `version` del contrato parte en 1, y `@Version` de JPA parte en 0 si no se inicializa.
- En el PATCH, recibir `cambios` como mapa o `JsonNode`. Un DTO normal no distingue un campo ausente de uno en `null`.
- `atributos` es `JSONB`: `@JdbcTypeCode(SqlTypes.JSON)`.
- Un único método `aplicar(activo, cambios, accion, motivo)` debe cambiar la ficha, subir la versión y anotar el evento. Lo reutilizan los pasos 5 y 6.

**Listo cuando:** dos altas simultáneas reciben códigos distintos, una edición antigua responde 409 y una foto no abre desde otra sede.

### Paso 5. Registros

**Migración V10:** `registro` (`datos` en `JSONB`), `registro_paso`, `auditoria_detalle`, `folio_modulo` (último número por módulo).

| Ruta | Permiso |
| --- | --- |
| GET `/api/registros` | Sesión |
| POST `/api/registros/{modulo}` | El de crear del módulo |
| POST `/api/registros/{id}/transiciones/{clave}` | El de la transición |
| POST `/api/registros/{id}/conteo` | `contar` |

Son cuatro rutas para nueve módulos. No hagas un controlador por módulo: define cada uno como datos (campos, estados, transiciones, efectos), igual que `dominio/modulos.ts`, y un solo motor que los ejecute.

| Orden | Módulo | Transiciones (`clave`) | Qué agrega al motor |
| --- | --- | --- | --- |
| 1 | `asignaciones` | `firmar`, `devolver`, `anular` | Estados, efectos y exclusividad |
| 2 | `movimientos` | `recibir`, `devolver`, `extender`, `anular` | Campos condicionales y sede de destino |
| 3 | `mantenciones` | `iniciar`, `terminar`, `cerrar`, `rechazar`, `reprogramar`, `cancelar` | Creación de la siguiente |
| 4 | `bajas` | `evaluar`, `informar`, `descartar`, `autorizar`, `rechazar`, `preparar`, `disponer`, `cerrar` | Transición condicional y autorización del cliente |
| 5 | `tickets` | `atender`, `escalar`, `resolver`, `cerrar`, `reabrir` | Activo opcional |
| 6 | `garantias-compras` | `recibir`, `reclamar`, `resolver`, `anular` | — |
| 7 | `licencias` | `puestos`, `renovar`, `terminar` | Sin activo |
| 8 | `presupuesto` | `presentar`, `aprobar`, `postergar`, `rechazar`, `ejecutar` | Único por activo y año |
| 9 | `auditorias` | `cerrar`, `validar` | Lista congelada y conteo |

Al avanzar o contar, bloquea la fila del registro para que dos personas no lo hagan a la vez.

**Listo cuando:** cada transición está probada con el rol correcto, con uno incorrecto y desde un estado inválido.

### Paso 6. Importación, red e informes

**Migración V11:** `detectado` y `peso_ist` con los pesos iniciales: disponibilidad 25, vigencia 20, ciberseguridad 20, mantenciones 15, condición 10, calidad 10.

| Ruta | Permiso |
| --- | --- |
| POST `/api/importaciones` | `importar` |
| POST `/api/informes/exportaciones` | `exportar` |
| GET `/api/detectados` | Sesión |
| POST `/api/detectados/{id}/conciliacion` | `importar` |
| GET `/api/ist/pesos` | Sesión |
| PUT `/api/ist/pesos` | `administrar` |

**Listo cuando:** están portados los casos de `ClienteMock.test.ts` y una fila inválida deshace toda la importación.

### Pasos 7 a 9. Conectar, publicar y escalar

Sigue la sección 10 del contexto y termina con la lista de la sección 11. El resto de las rutas pendientes, como la de los agentes, está en la sección 4.2.

La demostración en Docker de `Frontend/` también usa el puerto 8080: no puede correr junto con el backend.

## Decisiones sobre diferencias encontradas

Al comparar el contexto con `ClienteMock.ts` aparecen casos que hay que resolver a conciencia:

| Caso | Hoy | Qué hacer |
| --- | --- | --- |
| Conteo de auditoría | El contexto pide un evento por escritura; el mock no lo anota | Anotarlo |
| Registro que no cambia el activo (un ticket, por ejemplo) | El mock igual anota un evento en el activo y sube su versión | Anotar el evento, porque alimenta el historial de la ficha, y subir la versión solo si algo cambió. Si no, crear un ticket provoca un 409 a quien esté editando |
| Traslado o edición hacia una sede de otro cliente | El mock lo permite; el código conserva las siglas del cliente anterior | **Decidido:** no se permite |
| Mover un activo con una baja en curso | La exclusividad es por módulo: recibir un traslado borra el estado `baja autorizada` | **Decidido:** no se permite, ni por movimiento ni editando la ficha. Para que no haya otra vía, tampoco se crea una asignación con una baja abierta ni una baja con un movimiento abierto. Ver "Protección de la baja" en `ENDPOINTS.md` |
| Valores de selección y fechas | El mock no revisa opciones ni formato | Validarlos en el servidor |
| Renombrar una ubicación | El mock no revisa duplicados | Aplicar la regla del contexto |
| Sede ajena | El mock dice "No tienes acceso"; el contexto pide 404 | Responder 404 |
