# AXIOMA Z Assets: contexto para desarrollar el backend

Describe cómo funciona el frontend, qué espera del servidor y en qué orden conviene construir la API para conectarla sin cambiar las pantallas. Complementa a `AXIOMA Z-context.md`, que contiene los requisitos (RF, RNF), el modelo de datos y el despliegue.

**Estado al 31-12-2026.** El frontend funciona completo con datos de demostración. `Backend/` está vacío. El modo conectado (`http`) está escrito, pero nunca se ha probado contra un servidor real, ni con Google, ni con Nginx.

**Si algo no coincide, manda el código.** Estas son las fuentes, todas dentro de `Frontend/src/`:

| Archivo | Qué define |
| --- | --- |
| `api/ApiCliente.ts` | Operaciones que usan las pantallas |
| `api/http/ClienteHttp.ts` | Rutas, métodos, cuerpos y manejo de errores |
| `api/contratos/esquemas.ts` | Forma exacta de cada respuesta |
| `api/mock/ClienteMock.ts` | Reglas de negocio que debe replicar el servidor |
| `api/mock/ClienteMock.test.ts` | Casos que sirven como criterios de aceptación |
| `dominio/modulos.ts` | Campos, estados, transiciones y efectos de cada módulo |
| `dominio/permisos.ts` | Qué puede hacer cada rol |

## 1. Cómo funciona el frontend

```
Pantalla (vistas/) → hook (aplicacion/consultas.ts) → ApiCliente
                                                       ├─ ClienteMock  (demostración, localStorage)
                                                       └─ ClienteHttp  → /api → backend
```

- La variable `VITE_API_MODE` elige el cliente: `mock` (por defecto) o `http`. Se fija **al compilar**, no al ejecutar. El Dockerfile compila con `http` si no se indica otra cosa.
- Las pantallas solo conocen `ApiCliente`. Si el servidor cumple este contrato, no hay que modificarlas.
- El frontend pide **listas completas** y calcula en el navegador los filtros, el tablero, las alertas, el IST y los informes. Hoy no necesita rutas para eso.
- Después de cada cambio exitoso vuelve a pedir las listas que está mostrando. Por eso cada respuesta debe reflejar ya todos los efectos del cambio.
- El navegador oculta lo que el rol no permite, pero eso es solo comodidad. **El servidor debe validar siempre sesión, rol y sede.**
- El Excel se lee en el navegador. El servidor recibe las filas ya conciliadas, no el archivo.
- Las etiquetas, los códigos QR y los informes en Excel o PDF se generan en el navegador. El servidor solo registra que ocurrieron.
- El QR contiene `{origen}/activos/{id}`. El dominio y los `id` de los activos no deben cambiar después de imprimir etiquetas.

## 2. Convenciones HTTP

| Tema | Regla |
| --- | --- |
| Base | Todo bajo `/api`, en el mismo origen que la web. No hace falta CORS |
| Formato | JSON en UTF-8, con nombres en camelCase |
| Sesión | Cookie `HttpOnly`, `Secure` y `SameSite=Lax`. No se usan tokens en el navegador |
| CSRF | El servidor entrega la cookie legible `XSRF-TOKEN`. El frontend la devuelve en `X-XSRF-TOKEN` en todo lo que no sea GET |
| Primer contacto | `GET /api/me` debe dejar la cookie `XSRF-TOKEN` incluso cuando responde 401; si no, falla el primer inicio de sesión |
| Tiempo máximo | 30 segundos por petición |
| Identificadores | Texto; se recomienda UUID |
| Fechas de día | `AAAA-MM-DD`, o `""` si no se conoce |
| Fecha y hora | ISO-8601 en UTC, por ejemplo `2026-12-31T15:04:05Z` |
| "Hoy" | Se calcula en `America/Santiago`, no en UTC |
| Dinero | Pesos enteros, sin decimales |
| Datos vacíos | `""` en los textos. `null` solo donde la sección 3 lo indica |

**Respuestas.** El frontend valida cada respuesta. Un campo ausente, un `null` inesperado o un valor de lista con otra escritura rechaza la respuesta completa. Los campos adicionales se ignoran. Una ruta que devuelve datos no puede responder vacía.

**Errores.** Usar `ProblemDetail` (`application/problem+json`). En los códigos menores a 500 el texto de `detail` **se muestra tal cual a la persona**: debe estar en español, decir qué hacer y no revelar datos internos. Hay que reemplazar los textos en inglés que Spring pone por defecto.

```json
{ "status": 409, "detail": "La serie ABC123 ya está registrada en AZ-AC-000012." }
```

| Código | Cuándo | Si no hay `detail`, el frontend muestra |
| --- | --- | --- |
| 400 | Datos inválidos o faltantes | Mensaje general de problema del servidor |
| 401 | Sin sesión, o credenciales incorrectas en el acceso | Tu sesión terminó. Vuelve a ingresar. |
| 403 | El rol no lo permite, o falla el CSRF | Tu perfil no permite esta acción. |
| 404 | No existe, o pertenece a una sede sin acceso | No encontramos lo que buscas. |
| 409 | Versión antigua, duplicado o estado que ya cambió | Otra persona cambió estos datos. |
| 413 | Archivo demasiado grande | El archivo supera el tamaño permitido. |
| 500+ | Falla interna; `detail` se ignora | El servidor tuvo un problema. |

## 3. Entidades del contrato

Son las formas que viajan en JSON, no necesariamente las tablas. Todos los campos son obligatorios en la respuesta.

### Usuario

| Campo | Tipo |
| --- | --- |
| `id`, `nombre` | texto no vacío |
| `correo` | correo válido |
| `rol` | `ADMIN`, `SUPERVISOR`, `TECNICO`, `PRACTICANTE`, `DIRECTOR`, `REPRESENTANTE` |
| `sedesPermitidas` | lista de `id` de sedes. También debe venir completa para `ADMIN` |
| `activo` | booleano |

### Cliente, Sede y Ubicación

| Entidad | Campos |
| --- | --- |
| Cliente | `id`, `nombre`, `codigo` (2 a 4 letras mayúsculas) |
| Sede | `id`, `clienteId`, `nombre` |
| Ubicación | `id`, `sedeId`, `padreId` (o `null`), `tipo` (`edificio`, `piso`, `sala`), `nombre` |

### Activo

| Campo | Tipo o valores | Lo asigna |
| --- | --- | --- |
| `id` | texto | Servidor |
| `codigo` | `AZ-{cliente}-{6 dígitos}` | Servidor |
| `nombre` | texto no vacío | Persona |
| `codigoCliente`, `serie`, `marca`, `modelo`, `propietario` | texto | Persona |
| `categoria` | nombre exacto del catálogo (sección 3.1) | Persona |
| `origen` | `MANUAL`, `EXCEL`, `AGENTE` | Viene en los datos |
| `sedeId` | texto | Persona |
| `ubicacionId` | texto o `null` | Persona |
| `custodio` | nombre como texto, o `""` | Servidor, por asignaciones |
| `estadoOperativo` | `operativo`, `con observaciones`, `parcial`, `fuera de servicio`, `en mantenimiento`, `en reparación`, `no localizado`, `pendiente de revisión` | Persona y efectos |
| `condicionFisica` | `nuevo`, `bueno`, `regular`, `malo`, `irreparable`, `no evaluado` | Persona |
| `estadoPatrimonial` | `registrado`, `asignado`, `en préstamo`, `en tránsito`, `almacenado`, `propuesto para baja`, `baja autorizada`, `baja ejecutada` | Servidor, por efectos |
| `verificacion` | `verificado`, `declarado`, `pendiente` | Persona y auditorías |
| `criticidad` | `alta`, `media`, `baja` | Persona |
| `fechaCompra`, `garantiaHasta` | fecha de día o `""` | Persona y compras |
| `valorCompra`, `valorReposicion` | número o `null` | Persona y compras |
| `atributos` | mapa de texto a texto | Persona |
| `adjuntos` | lista de Adjunto | Persona |
| `version` | número, parte en 1 | Servidor |
| `creadoEn`, `actualizadoEn` | fecha y hora | Servidor |

Los valores van en minúsculas, con tildes y espacios, exactamente como aparecen.

**DatosActivo**, lo que envía el frontend al crear o importar, es un Activo sin `id`, `codigo`, `custodio`, `estadoPatrimonial`, `version`, `creadoEn` ni `actualizadoEn`. Si alguno llega, el servidor debe ignorarlo o rechazarlo.

**Adjunto:** `id`, `nombre`, `tipo` (MIME), `url`, `fecha`.

### 3.1 Catálogo de categorías

Hoy está fijo en `dominio/catalogo.ts`. Si el backend crea la tabla `categoria`, debe cargarla con estos mismos nombres y claves.

| Categoría | Tipo | Vida útil (años) | Claves de `atributos` |
| --- | --- | --- | --- |
| Computación | físico | 5 | `cpu`, `ram`, `disco`, `so`, `ip`, `mac`, `soporte`, `antivirus`, `parches` |
| Impresión y audiovisual | físico | 6 | `ip`, `mac` |
| Redes | físico | 7 | `ip`, `mac`, `puertos`, `firmware`, `conectadoA` |
| Servidores y energía | físico | 6 | `cpu`, `ram`, `disco`, `so`, `ip`, `mac`, `soporte`, `antivirus`, `parches` |
| Seguridad y telefonía | físico | 7 | `ip`, `mac` |
| Periféricos y repuestos | físico | 5 | — |
| Software | licencia | — | `version`, `puestos` |
| Servicios | servicio | — | `contrato` |

`soporte`, `antivirus` y `parches` valen `Sí` o `No`. Alimentan la dimensión de ciberseguridad del IST.

### Registro

Es la forma común de los nueve módulos de operación.

| Campo | Tipo |
| --- | --- |
| `id`, `titulo` | texto |
| `modulo` | `asignaciones`, `movimientos`, `mantenciones`, `garantias-compras`, `licencias`, `tickets`, `auditorias`, `bajas`, `presupuesto` |
| `folio` | `{PREFIJO}-{6 dígitos}`, correlativo por módulo |
| `activoId` | texto o `null` |
| `sedeId` | texto; si hay activo, es la sede del activo al crear el registro |
| `estado` | uno de los estados del módulo (sección 6) |
| `datos` | mapa de texto a texto. **Los números y fechas también van como texto** |
| `conteo` | `null`, salvo en auditorías |
| `creadoEn`, `creadoPor` | fecha y hora; nombre de la persona |
| `pasos` | lista de `{ fecha, usuario, accion, detalle }`, del más antiguo al más nuevo |

En auditorías, `conteo` es:

```json
{
  "esperados": [{ "activoId": "…", "resultado": "pendiente", "nota": "" }],
  "sobrantes": [{ "codigo": "AZ-AC-000031", "activoId": null }]
}
```

`resultado` puede ser `pendiente`, `verificado`, `deterioro`, `ubicación incorrecta` o `faltante`.

### Evento, Detectado y Pesos

| Entidad | Campos |
| --- | --- |
| Evento | `id`, `fecha`, `usuario` (nombre), `accion`, `entidad`, `entidadId`, `sedeId` (o `null`), `referencia`, `cambios` (lista de `{ campo, antes, despues }`, todo texto), `motivo` |
| Detectado | `id`, `sedeId`, `nombre`, `ip`, `mac`, `sistema`, `vistoEn`, `estado` (`pendiente`, `vinculado`, `descartado`), `activoId` (o `null`), `motivo` |
| Pesos | `disponibilidad`, `vigencia`, `ciberseguridad`, `mantenciones`, `condicion`, `calidad`: números que suman 100 |

## 4. Rutas de la API

"Sesión" significa cualquier usuario activo. Todas las listas se filtran por las sedes permitidas.

### 4.1 Rutas que el frontend ya llama

**Acceso**

| Método y ruta | Cuerpo | Respuesta | Permiso |
| --- | --- | --- | --- |
| GET `/api/me` | — | Usuario, o 401 sin sesión | — |
| POST `/api/auth/login` | `{ correo, contraseña }` | Usuario | Cuenta local de emergencia |
| POST `/api/auth/logout` | — | vacía | Sesión |
| GET `/oauth2/authorization/google` | — | Redirección a Google | — |
| GET `/login/oauth2/code/google` | — | Redirección a `/inicio` | Lo llama Google |

La clave JSON es literalmente `contraseña`, con ñ. En Java conviene `@JsonProperty("contraseña") String clave`.

**Organización y usuarios**

| Método y ruta | Cuerpo | Respuesta | Permiso |
| --- | --- | --- | --- |
| GET `/api/clientes` | — | Cliente[] | Sesión |
| POST `/api/clientes` | `{ nombre, codigo }` | Cliente | `administrar` |
| GET `/api/establecimientos` | — | Sede[] | Sesión |
| POST `/api/establecimientos` | `{ nombre, clienteId }` | Sede | `administrar` |
| GET `/api/ubicaciones` | — | Ubicación[] | Sesión |
| POST `/api/ubicaciones` | `{ sedeId, padreId, tipo, nombre }` | Ubicación | `operar` |
| PATCH `/api/ubicaciones/{id}` | `{ nombre }` | Ubicación | `operar` |
| GET `/api/usuarios` | — | Usuario[] | `administrar` |
| POST `/api/usuarios` | Usuario sin `id` | Usuario | `administrar` |
| PUT `/api/usuarios/{id}` | Usuario completo | Usuario | `administrar` |

**Activos, importación y etiquetas**

| Método y ruta | Cuerpo | Respuesta | Permiso |
| --- | --- | --- | --- |
| GET `/api/activos` | — | Activo[] | Sesión |
| POST `/api/activos` | DatosActivo | Activo | `activos.crear` |
| PATCH `/api/activos/{id}` | `{ cambios, motivo, version }` | Activo | `activos.editar` |
| POST `/api/importaciones` | `{ archivo, filas }` | `{ creados, vinculados, descartados }` | `importar` |
| POST `/api/etiquetas/impresiones` | `{ ids }` | vacía | Sesión |
| POST `/api/informes/exportaciones` | `{ nombre, filas }` (`filas` es un número) | vacía | `exportar` |

- `cambios` trae solo los campos de DatosActivo que se modificaron. Hay que distinguir un campo **ausente** (no se toca) de uno en `null` (se borra).
- Cada fila importada es `{ fila, decision, activoId?, motivo?, datos }`. `decision` es `crear`, `vincular` o `descartar`, y `datos` es un DatosActivo.

**Operación**

| Método y ruta | Cuerpo | Respuesta | Permiso |
| --- | --- | --- | --- |
| GET `/api/registros` | — | Registro[] de todos los módulos | Sesión |
| POST `/api/registros/{modulo}` | `{ activoId, sedeId, datos }` | Registro | El de crear del módulo |
| POST `/api/registros/{id}/transiciones/{clave}` | Mapa plano de campos, o `{}` | Registro | El de la transición |
| POST `/api/registros/{id}/conteo` | `{ codigo }` o `{ activoId, resultado, nota? }` | `{ registro, aviso }` | `contar` |

`aviso` es `verificado`, `repetido`, `sobrante` o `actualizado`.

**Trazabilidad, red e IST**

| Método y ruta | Cuerpo | Respuesta | Permiso |
| --- | --- | --- | --- |
| GET `/api/eventos` | — | Evento[], del más nuevo al más antiguo | Sesión; sin `bitacora`, solo `entidad = "activo"` |
| GET `/api/detectados` | — | Detectado[] | Sesión |
| POST `/api/detectados/{id}/conciliacion` | `{ decision: "crear" }`, `{ decision: "vincular", activoId }` o `{ decision: "descartar", motivo }` | Detectado | `importar` |
| GET `/api/ist/pesos` | — | Pesos | Sesión |
| PUT `/api/ist/pesos` | Pesos | Pesos | `administrar` |

### 4.2 Rutas necesarias que el frontend todavía no llama

| Ruta sugerida | Para qué | Cuándo |
| --- | --- | --- |
| GET `/api/adjuntos/{id}` | Entregar el archivo tras validar el permiso. El navegador la usa por medio de `adjunto.url` | Desde el MVP |
| GET `/actuator/health` | Chequeo del contenedor. Nginx no lo publica | Desde el MVP |
| POST `/api/agentes/detecciones` | Recibir equipos de los agentes, con credencial propia (RF-47) | Fase 3 |
| GET `/api/clientes/{id}/exportacion` | Entrega completa de datos al cliente (RNF-21) | Antes de cerrar un contrato |
| PATCH de clientes y establecimientos | Editar y desactivar (RF-01). Tampoco existe la pantalla | Por definir |
| Tickets, planificación y bóveda | Integraciones (RF-43 a RF-45) | Cuando se conozcan sus API |

## 5. Permisos

| Permiso | ADMIN | SUPERVISOR | TECNICO | PRACTICANTE | DIRECTOR | REPRESENTANTE |
| --- | :-: | :-: | :-: | :-: | :-: | :-: |
| `activos.crear` | Sí | Sí | Sí | Sí |  |  |
| `activos.editar` | Sí | Sí | Sí |  |  |  |
| `operar` | Sí | Sí | Sí |  |  |  |
| `tickets` | Sí | Sí | Sí | Sí |  |  |
| `contar` | Sí | Sí | Sí | Sí |  |  |
| `cerrar` | Sí | Sí |  |  |  |  |
| `bajas.proponer` | Sí | Sí | Sí |  |  |  |
| `bajas.evaluar` | Sí |  |  |  |  |  |
| `patrimonio.aprobar` |  |  |  |  |  | Sí |
| `presupuesto` | Sí | Sí |  |  |  |  |
| `importar` | Sí | Sí | Sí |  |  |  |
| `exportar` | Sí | Sí | Sí |  | Sí | Sí |
| `bitacora` | Sí | Sí |  |  |  | Sí |
| `administrar` | Sí |  |  |  |  |  |

Reglas que no se deben relajar:

- Solo `REPRESENTANTE` tiene `patrimonio.aprobar`. Ni siquiera `ADMIN` puede autorizar una baja.
- El rol no basta: además, el registro o activo debe pertenecer a una sede permitida.
- Un cambio de rol, de sedes o una desactivación debe aplicarse de inmediato a las sesiones abiertas.

## 6. Módulos de operación

`*` = obligatorio. `†` = solo se muestra y se exige bajo una condición, explicada después de las tablas. Los tipos entre paréntesis son los del formulario; en JSON todo es texto.

### asignaciones

Folio `ASG-000001`. Crear: `operar`. Activo: obligatorio. Un solo registro abierto por activo.

- **Campos al crear:** `persona`\*, `desde`\* (fecha), `accesorios`, `observaciones` (area)
- **Estados:** Pendiente de firma, Vigente, Finalizada (final), Anulada (final)

| Transición | Etiqueta visible | De → a | Permiso | Campos |
| --- | --- | --- | --- | --- |
| `firmar` | Registrar acta firmada | Pendiente de firma → Vigente | `operar` | `recibidoPor`\* |
| `devolver` | Registrar devolución | Vigente → Finalizada | `operar` | `estadoDevolucion`\* (area) |
| `anular` | Anular asignación | Pendiente de firma → Anulada | `operar` | `motivo`\* (area) |

### movimientos

Folio `MOV-000001`. Crear: `operar`. Activo: obligatorio. Un solo registro abierto por activo.

- **Campos al crear:** `tipo`\* (Traslado, Préstamo), `destino`\* (ubicacion) †, `persona`\* †, `devolucion`\* (fecha) †, `razon`\* (area)
- **Estados:** En tránsito, Prestado, Recibido (final), Devuelto (final), Anulado (final)

| Transición | Etiqueta visible | De → a | Permiso | Campos |
| --- | --- | --- | --- | --- |
| `recibir` | Confirmar recepción | En tránsito → Recibido | `operar` | `recibidoPor`\* |
| `devolver` | Registrar devolución | Prestado → Devuelto | `operar` | `estadoDevolucion`\* (area) |
| `extender` | Extender plazo | Prestado → Prestado | `operar` | `devolucion`\* (fecha), `motivo`\* (area) |
| `anular` | Anular movimiento | En tránsito → Anulado | `operar` | `motivo`\* (area) |

### mantenciones

Folio `MNT-000001`. Crear: `operar`. Activo: obligatorio.

- **Campos al crear:** `tipo`\* (Preventiva, Correctiva), `actividad`\*, `responsable`\*, `programada`\* (fecha), `plazo`\* (fecha), `frecuencia` (No se repite, Semanal, Mensual, Trimestral, Semestral, Anual) †, `checklist` (area)
- **Estados:** Programada, En curso, En revisión, Cerrada (final), Cancelada (final)

| Transición | Etiqueta visible | De → a | Permiso | Campos |
| --- | --- | --- | --- | --- |
| `iniciar` | Iniciar trabajo | Programada → En curso | `operar` | — |
| `terminar` | Terminar y enviar a revisión | En curso → En revisión | `operar` | `hecho` (checklist), `hallazgos`\* (area), `piezas`, `costo` (dinero), `resultado`\* (Operativo, Con observaciones, Fuera de servicio) |
| `cerrar` | Aprobar y cerrar | En revisión → Cerrada | `cerrar` | — |
| `rechazar` | Devolver al técnico | En revisión → En curso | `cerrar` | `motivo`\* (area) |
| `reprogramar` | Reprogramar | Programada → Programada | `operar` | `programada`\* (fecha), `plazo`\* (fecha), `motivo`\* (area) |
| `cancelar` | Cancelar mantención | Programada / En curso → Cancelada | `operar` | `motivo`\* (area) |

### garantias-compras

Folio `COM-000001`. Crear: `operar`. Activo: opcional.

- **Campos al crear:** `detalle`\*, `proveedor`\*, `documento`\*, `fecha`\* (fecha), `monto` (dinero), `garantia` (fecha)
- **Estados:** Por recibir, Recibida, En reclamo, Anulada (final)

| Transición | Etiqueta visible | De → a | Permiso | Campos |
| --- | --- | --- | --- | --- |
| `recibir` | Registrar recepción | Por recibir → Recibida | `operar` | `recepcion`\* (fecha), `recibidoPor`\* |
| `reclamar` | Abrir reclamo de garantía | Recibida → En reclamo | `operar` | `reclamo`\* (area), `reemplazo` |
| `resolver` | Resolver reclamo | En reclamo → Recibida | `operar` | `solucion`\* (area) |
| `anular` | Anular compra | Por recibir → Anulada | `operar` | `motivo`\* (area) |

### licencias

Folio `LIC-000001`. Crear: `operar`. Activo: no.

- **Campos al crear:** `software`\*, `proveedor`, `puestos`\* (numero), `usados`\* (numero), `vence`\* (fecha), `equipos` (area)
- **Estados:** Vigente, Terminada (final)

| Transición | Etiqueta visible | De → a | Permiso | Campos |
| --- | --- | --- | --- | --- |
| `puestos` | Actualizar puestos | Vigente → Vigente | `operar` | `puestos`\* (numero), `usados`\* (numero) |
| `renovar` | Renovar | Vigente → Vigente | `operar` | `vence`\* (fecha) |
| `terminar` | Dar término | Vigente → Terminada | `operar` | `motivo`\* (area) |

### tickets

Folio `TCK-000001`. Crear: `tickets`. Activo: opcional.

- **Campos al crear:** `asunto`\*, `prioridad`\* (Alta, Media, Baja), `solicitante`\*, `detalle` (area)
- **Estados:** Abierto, En atención, Resuelto, Cerrado (final)

| Transición | Etiqueta visible | De → a | Permiso | Campos |
| --- | --- | --- | --- | --- |
| `atender` | Tomar ticket | Abierto → En atención | `operar` | — |
| `escalar` | Escalar | En atención → En atención | `operar` | `escaladoA`\*, `motivo`\* (area) |
| `resolver` | Marcar resuelto | En atención → Resuelto | `operar` | `solucion`\* (area), `indisponibilidad` (numero) |
| `cerrar` | Cerrar | Resuelto → Cerrado | `operar` | — |
| `reabrir` | Reabrir | Resuelto / Cerrado → Abierto | `tickets` | `motivo`\* (area) |

### auditorias

Folio `AUD-000001`. Crear: `cerrar`. Activo: no.

- **Campos al crear:** `nombre`\*, `tipo`\* (Auditoría, Línea base), `ubicacion` (ubicacion), `responsable`\*, `plazo`\* (fecha)
- **Estados:** Abierta, Cerrada, Validada (final)

| Transición | Etiqueta visible | De → a | Permiso | Campos |
| --- | --- | --- | --- | --- |
| `cerrar` | Cerrar campaña | Abierta → Cerrada | `cerrar` | `acciones`\* (area), `marcarFaltantes` (casilla) |
| `validar` | Validar como cliente | Cerrada → Validada | `patrimonio.aprobar` | `observacionCliente` (area) |

### bajas

Folio `BAJ-000001`. Crear: `bajas.proponer`. Activo: obligatorio. Un solo registro abierto por activo.

- **Campos al crear:** `causal`\* (Irreparable, Fin de vida útil, Obsolescencia, Pérdida, Robo, Siniestro), `diagnostico`\* (area), `investigacion`\* †
- **Estados:** Propuesta, Evaluada, Esperando autorización, Autorizada, Retiro preparado, Dispuesta, Cerrada (final), Rechazada (final)

| Transición | Etiqueta visible | De → a | Permiso | Campos |
| --- | --- | --- | --- | --- |
| `evaluar` | Evaluar alternativas | Propuesta → Evaluada | `operar` | `alternativa`\* (Dar de baja y reponer, Dar de baja sin reponer, Reparar, Reutilizar), `costoReparar` (dinero) |
| `informar` | Emitir informe al cliente | Evaluada → Esperando autorización | `bajas.evaluar` | `informe`\* (area) |
| `descartar` | Descartar propuesta | Propuesta / Evaluada → Rechazada | `operar` | `motivo`\* (area) |
| `autorizar` | Autorizar baja | Esperando autorización → Autorizada | `patrimonio.aprobar` | `comentarioCliente` (area) |
| `rechazar` | Rechazar baja | Esperando autorización → Rechazada | `patrimonio.aprobar` | `motivo`\* (area) |
| `preparar` | Preparar retiro | Autorizada → Retiro preparado | `operar` | `respaldo`\* (Realizado, No aplica), `borrado`\* (Realizado, No aplica) |
| `disponer` | Registrar destino | Retiro preparado → Dispuesta | `operar` | `destinoFinal`\* (Reciclaje, Reutilización, Retiro, Enajenación), `receptor`\* |
| `cerrar` | Cerrar con acta | Dispuesta → Cerrada | `cerrar` | `acta`\*, `fechaRetiro`\* (fecha) |

### presupuesto

Folio `INV-000001`. Crear: `presupuesto`. Activo: opcional.

- **Campos al crear:** `recomendacion`\*, `justificacion`\* (area), `prioridad`\* (Alta, Media, Baja), `costo`\* (dinero), `anio`\* (numero), `cobertura`\* (Incluido en el canon, Adicional)
- **Estados:** Propuesta, Presentada, Aprobada, Postergada, Rechazada (final), Ejecutada (final)

| Transición | Etiqueta visible | De → a | Permiso | Campos |
| --- | --- | --- | --- | --- |
| `presentar` | Presentar al cliente | Propuesta / Postergada → Presentada | `presupuesto` | — |
| `aprobar` | Aprobar | Presentada → Aprobada | `patrimonio.aprobar` | — |
| `postergar` | Postergar | Presentada → Postergada | `patrimonio.aprobar` | `motivo`\* (area) |
| `rechazar` | Rechazar | Presentada → Rechazada | `patrimonio.aprobar` | `motivo`\* (area) |
| `ejecutar` | Marcar ejecutada | Aprobada → Ejecutada | `presupuesto` | `costoReal`\* (dinero) |

### 6.1 Condiciones y validaciones

- **movimientos:** `destino` solo en traslados; `persona` y `devolucion` solo en préstamos. La devolución no puede ser anterior a hoy. El destino debe ser distinto de la ubicación actual, y quien registra necesita acceso a la sede de destino.
- **movimientos, estado inicial:** `En tránsito` si es traslado, `Prestado` si es préstamo. En los demás módulos es el primer estado de su lista.
- **mantenciones:** `frecuencia` solo en preventivas. `plazo` no puede ser anterior a `programada`.
- **licencias:** `usados` no puede superar a `puestos`.
- **bajas:** `investigacion` solo si la causal es Pérdida, Robo o Siniestro. `informar` solo si `alternativa` comienza con "Dar de baja".
- **presupuesto:** una sola recomendación por activo y año, sin contar las rechazadas.
- Los campos `numero` y `dinero` aceptan solo enteros sin signo. `hecho` trae los puntos cumplidos del checklist, uno por línea. `marcarFaltantes` vale `Sí` o viene vacío.

### 6.2 Efectos sobre el activo

"Volver al uso" significa `asignado` si el activo tiene custodio y `registrado` si no.

| Módulo | Al llegar a | Cambio en el activo |
| --- | --- | --- |
| asignaciones | Vigente | `custodio` = `persona`; patrimonial `asignado` |
| asignaciones | Finalizada | `custodio` vacío; patrimonial `almacenado` |
| movimientos | En tránsito / Prestado | patrimonial `en tránsito` / `en préstamo` |
| movimientos | Recibido | cambia `sedeId` y `ubicacionId` al destino; vuelve al uso |
| movimientos | Devuelto / Anulado | vuelve al uso |
| mantenciones | En curso | operativo `en mantenimiento` |
| mantenciones | Cerrada | operativo según `resultado` |
| mantenciones | Cancelada | si estaba `en mantenimiento`, pasa a `pendiente de revisión` |
| garantias-compras | Recibida | `fechaCompra`; y `garantiaHasta` y `valorCompra` si se informaron |
| auditorias | Cerrada | contados: `verificacion` = `verificado`; faltantes: `no localizado` solo si se marcó |
| bajas | Propuesta | patrimonial `propuesto para baja` |
| bajas | Rechazada | vuelve al uso |
| bajas | Autorizada | patrimonial `baja autorizada` |
| bajas | Cerrada | patrimonial `baja ejecutada`; operativo `fuera de servicio`; `custodio` vacío |

### 6.3 Lo que calcula el servidor

- **Al crear:** `folio`, `titulo`, estado inicial, `creadoPor` y un primer paso "Registro creado".
- **`titulo`:** según el módulo, `detalle`, `software`, `asunto`, `nombre` o `recomendacion`. En los demás, el nombre del activo.
- **movimientos:** agrega a `datos` `origenNombre`, y en traslados también `destinoSedeId` y `destinoNombre`. La sede de destino también ve el registro.
- **auditorias:** al crear congela en `conteo.esperados` los activos de la sede o de la ubicación con todo lo que contiene, sin las bajas ejecutadas. Si no hay ninguno, responde error. Si se eligió ubicación, agrega `ubicacionNombre`.
- **mantenciones, `terminar`:** agrega `terminadaEl` con la fecha de hoy.
- **mantenciones, `cerrar`:** si hay frecuencia, crea la siguiente. Parte hoy + 7, 30, 91, 182 o 365 días y conserva los días de margen del plazo.
- **Cada transición:** combina los campos recibidos en `datos`, salvo `motivo`, que queda en el paso y en el evento. Agrega un paso cuya `accion` es la etiqueta visible y cuyo `detalle` resume los campos.

## 7. Reglas de negocio

**Activos**

- El correlativo es por cliente, permanente y no se reutiliza. Hay que incrementarlo con bloqueo para que dos altas simultáneas no choquen.
- La serie es única por cliente y marca, sin distinguir mayúsculas ni tildes. Una serie vacía no cuenta.
- La ubicación debe pertenecer a la sede elegida.
- Editar exige `motivo` y la `version` vigente; si no coincide, 409.
- `version` aumenta con cada cambio, incluidos los que provoca un registro.
- Un activo con baja ejecutada no se edita ni admite registros nuevos. Nada se borra.

**Importación**

- Es una sola transacción: si falla una fila, no se guarda ninguna. El mensaje empieza con `Fila N: `.
- Vincular solo completa `serie`, `codigoCliente`, `marca`, `modelo` y `fechaCompra` cuando están vacíos. Lo observado en terreno prevalece.
- Descartar exige motivo, y el motivo queda en la bitácora.

**Conteo**

- Solo con la campaña en estado `Abierta`.
- `codigo` puede ser el enlace completo del QR, el código AZ, el código del cliente o la serie, en ese orden de búsqueda.
- Leer dos veces lo mismo devuelve `repetido`. Lo que no estaba en la lista queda como `sobrante`.
- Al cerrar, lo pendiente pasa a `faltante`.

**Organización**

- El código de cliente es único. Al crear una sede, los `ADMIN` reciben acceso a ella.
- No se repite el nombre de una ubicación dentro del mismo nivel.
- El correo de usuario es único. Un administrador no puede quitarse su propio acceso ni su rol.

**Bitácora**

- Cada escritura genera un evento **en la misma transacción**. Nadie puede modificarla ni borrarla.
- Si un registro cambia un activo, se generan dos eventos: el del registro y el del activo, con valores anteriores y nuevos.
- El historial de un activo se arma con los eventos cuyo `entidadId` es el del activo.
- Los eventos sin sede (`sedeId` nulo) solo los ve `ADMIN`.
- **Textos que no se pueden cambiar:** `Imprimió la etiqueta` y `Reimprimió la etiqueta`. La pantalla Etiquetas reconoce lo ya impreso porque la acción termina en "etiqueta".

**Equipos detectados**

- Crear genera un activo con origen `AGENTE`, categoría Computación y datos pendientes de revisión.
- Vincular agrega `ip`, `mac` y `so` a los atributos existentes. Uno ya conciliado no se procesa otra vez.

**Adjuntos**

- Los nuevos llegan dentro del JSON, con `url` como `data:<tipo>;base64,…`. Al editar llega la lista completa: los existentes conservan la `url` del servidor.
- El servidor guarda el archivo en `/data/evidencias`, asigna `id` y `fecha`, y responde con `url = /api/adjuntos/{id}`.
- Debe revisar el tipo por contenido y no por nombre (JPEG o PDF), el máximo de 10 MB, y que toda `url` existente pertenezca a ese mismo activo.

## 8. Relación con las 22 tablas

El documento de requisitos propone una tabla por proceso; el frontend usa una sola forma, Registro. Hay dos caminos:

| Opción | A favor | En contra |
| --- | --- | --- |
| **A. Tabla común** `registro` con `datos JSONB`, más `registro_paso` y `auditoria_detalle` | Calca el contrato: un solo motor para nueve módulos | Menos restricciones en la base; se aparta del modelo de 22 tablas |
| B. Tablas separadas y un adaptador que arma Registro | Respeta el modelo; consultas SQL más claras | Mucho más código y conversiones |

**Recomendación: A**, con columnas reales para `modulo`, `folio`, `activo_id`, `establecimiento_id` y `estado`, y con índices únicos parciales para "un solo registro abierto por activo" y "una recomendación por activo y año". Es una decisión previa a la primera migración.

| Contrato | Tablas |
| --- | --- |
| Usuario | `usuario`, `usuario_alcance` |
| Cliente, Sede, Ubicación | `cliente` (con `ultimo_correlativo`), `establecimiento`, `ubicacion` |
| Activo, Adjunto | `activo`, `categoria`, `adjunto` |
| Registro | opción A: `registro`, `registro_paso`, `auditoria_detalle` |
| Evento | `log_auditoria` |
| Detectado | `carga_item` con origen `AGENTE` |
| Pesos | una tabla de configuración, que falta en el modelo |

`custodio` es texto en el contrato. Si se crea la tabla `persona`, el servidor debe seguir respondiendo el nombre.

## 9. Problemas conocidos antes de conectar

**Impiden o complican la conexión**

1. **Google en desarrollo.** `vite.config.ts` reenvía `/api` y `/oauth2`, pero no `/login/oauth2`. Además, la forma abreviada del proxy cambia el encabezado `Host`, por lo que Spring armaría la dirección de retorno con el puerto 8080. Hay que agregar la ruta y conservar el `Host` original (`changeOrigin: false`).
2. **Encabezados del proxy.** Tras Nginx, Spring necesita `server.forward-headers-strategy` para generar direcciones `https`. Nginx envía `$host`, sin puerto: si se publica en uno distinto de 80 o 443, debe usar `$http_host`.
3. **Tamaño de los adjuntos.** Un PDF de 10 MB ocupa unos 13,4 MB en base64 y supera el límite de 12 MB de Nginx. Hay que subirlo a unos 20 MB y revisar los límites de lectura de JSON del servidor. Varios archivos juntos también pueden excederlo. A futuro conviene `multipart`.
4. **HTTPS.** `nginx.conf` solo escucha en el puerto 80. Sin HTTPS no funcionan la cámara del celular ni la instalación.
5. **Compose general.** No existe. El de `Frontend/` es solo para la demostración. El servicio debe llamarse `backend` y escuchar en 8080.

**Limitaciones del frontend actual**

6. **Volumen.** Las listas completas sirven para empezar, pero no cumplirán los 2 segundos con 20.000 activos (RNF-12). `/api/eventos` crece sin límite y será la primera en notarse. Paginar exige cambiar también el frontend.
7. **Evidencias.** Solo el activo tiene adjuntos. Mantenciones, actas y bajas guardan texto, así que el criterio "una baja no avanza sin evidencia" todavía no se cumple con archivos.
8. **Sesión vencida.** Un 401 durante el uso muestra el mensaje, pero no lleva de inmediato a la pantalla de acceso.
9. **Acceso.** Después de Google siempre se llega a `/inicio`, aunque se haya escaneado un QR. La cuenta de emergencia no tiene pantalla de segundo factor.
10. **Sin conexión.** La aplicación abre sin red, pero no guarda cambios para enviarlos después (RF-22, fase 3).

## 10. Pasos para desarrollar el backend

Cada paso termina con algo comprobable. No conviene avanzar sin cumplirlo.

**Paso 0. Decidir**

- Opción A o B de la sección 8.
- Dominio definitivo, porque queda impreso en los QR y registrado en Google.
- Si directores y representantes tienen cuentas del mismo Google Workspace.
- Quién autoriza bajas en cada cliente.

**Paso 1. Base del proyecto**

- Spring Boot con Web, Security, OAuth2 Client, Data JPA, Validation, Flyway y Actuator; PostgreSQL en Docker.
- Dos usuarios de base: el dueño ejecuta las migraciones y la aplicación no puede modificar `log_auditoria`.
- *Listo cuando:* una base vacía migra sola y `/actuator/health` responde bien.

**Paso 2. Seguridad y errores**

- Sesión por cookie, CSRF para SPA (`csrf.spa()` en Spring Security 7), Google, cuenta de emergencia y `ProblemDetail` en español.
- Sin sesión, `/api/**` responde 401 en JSON y nunca redirige al acceso de Google.
- Google solo identifica: la cuenta debe existir y estar activa en `usuario`. Un comando o migración crea el primer `ADMIN`.
- *Listo cuando:* `/api/me` responde 401 con la cookie CSRF, y tras ingresar devuelve el Usuario.

**Paso 3. Organización, usuarios y permisos**

- Clientes, sedes, ubicaciones, usuarios y la tabla de permisos de la sección 5.
- Un único componente que valide rol y sede, usado por todos los servicios.
- *Listo cuando:* las pruebas negativas confirman que un usuario no ve ni modifica otra sede o cliente.

**Paso 4. Activos, bitácora y adjuntos**

- Alta, edición con versión y motivo, correlativos, serie única, eventos y archivos privados.
- *Listo cuando:* dos altas simultáneas reciben códigos distintos y una edición antigua responde 409.

**Paso 5. Registros**

- Un motor de estados que lea la definición de cada módulo; luego los nueve módulos y sus efectos.
- Orden sugerido: asignaciones, movimientos, mantenciones, bajas y el resto.
- *Listo cuando:* cada transición se prueba con el rol correcto, con uno incorrecto y desde un estado inválido.

**Paso 6. Auditorías, importación y complementos**

- Conteo, importación, impresiones, exportaciones, detectados y pesos del IST.
- *Listo cuando:* están portados los 11 casos de `ClienteMock.test.ts`.

**Paso 7. Conectar en desarrollo**

1. Resolver el punto 1 de la sección 9 en `vite.config.ts`.
2. Registrar en Google la dirección de retorno `http://localhost:5173/login/oauth2/code/google`.
3. Crear `Frontend/.env.local` con `VITE_API_MODE=http`.
4. Levantar el backend en el puerto 8080 y luego ejecutar `npm run dev` en `Frontend/`.
5. Recorrer la lista de la sección 11. Si aparece "datos que esta versión no reconoce", la consola del navegador indica la ruta y el campo exacto.

**Paso 8. Producción**

- Compose general con proxy, backend, base y respaldo; HTTPS; límite de tamaño ajustado; restauración de un respaldo probada.
- Registrar en Google la dirección de retorno del dominio definitivo.
- *Listo cuando:* un celular escanea una etiqueta impresa y abre la ficha por HTTPS.

**Paso 9. Escalar**

- Búsqueda y paginación en el servidor, empezando por eventos y activos, junto con los cambios del frontend.

Conviene publicar OpenAPI desde el paso 3 y comparar sus esquemas con `esquemas.ts` en cada cambio.

## 11. Lista de comprobación de la conexión

- [ ] `GET /api/me` sin sesión responde 401 en JSON y entrega `XSRF-TOKEN`.
- [ ] Se puede entrar con Google y con la cuenta de emergencia, y cerrar sesión.
- [ ] Un POST sin `X-XSRF-TOKEN` responde 403.
- [ ] Cada lista carga con la base vacía (`[]`, no `null`).
- [ ] Los valores con tildes llegan intactos: `en reparación`, `pendiente de revisión`, `ubicación incorrecta`.
- [ ] Los errores se leen en español y sin detalles internos.
- [ ] Se crea un activo con foto, y la foto no abre sin sesión ni desde otra sede.
- [ ] Editar la misma ficha en dos ventanas produce 409 en la segunda.
- [ ] Un traslado cambia la ubicación recién al recibirlo.
- [ ] Un `ADMIN` no puede autorizar una baja; un `REPRESENTANTE` sí.
- [ ] Una importación con una fila inválida no guarda nada.
- [ ] Una auditoría completa clasifica repetidos, sobrantes y faltantes.
- [ ] Una etiqueta impresa figura como ya impresa al volver a la pantalla.
- [ ] Un usuario desactivado pierde el acceso de inmediato.
- [ ] Ningún usuario obtiene datos de otro cliente, ni siquiera escribiendo el `id` en la ruta.
