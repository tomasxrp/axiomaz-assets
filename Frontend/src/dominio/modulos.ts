import type { Activo, ClaveModulo, Registro } from '../api/contratos/esquemas'
import { diasHasta, hoy, sumarDias } from '../lib/fechas'
import type { Permiso } from './permisos'

type Datos = Record<string, string>

export type Campo = {
  clave: string
  etiqueta: string
  tipo?: 'texto' | 'area' | 'fecha' | 'numero' | 'dinero' | 'seleccion' | 'ubicacion' | 'checklist' | 'casilla'
  opciones?: readonly string[]
  obligatorio?: boolean
  ayuda?: string
  inicial?: () => string
  visible?: (datos: Datos) => boolean
}

export type Tono = 'neutro' | 'info' | 'exito' | 'aviso' | 'peligro'

export type Transicion = {
  clave: string
  de: string[]
  a: string
  etiqueta: string
  permiso: Permiso
  campos?: Campo[]
  peligro?: boolean
  visible?: (registro: Registro) => boolean
}

export type Modulo = {
  clave: ClaveModulo
  titulo: string
  singular: string
  descripcion: string
  accion: string
  prefijo: string
  crear: Permiso
  activo: 'obligatorio' | 'opcional' | 'no'
  /** Un activo solo puede tener un registro en curso de este módulo. */
  exclusivo?: boolean
  campos: Campo[]
  estados: Record<string, { tono: Tono; final?: boolean }>
  estadoInicial: (datos: Datos) => string
  transiciones: Transicion[]
  /** Nombre visible cuando el registro no se titula con el activo. */
  titular?: (datos: Datos) => string
  resumen: (datos: Datos) => string
  fechaLimite?: (registro: Registro) => string | undefined
  efectos?: Record<string, (registro: Registro, activo: Activo) => Partial<Activo>>
}

const motivo: Campo = { clave: 'motivo', etiqueta: 'Motivo', tipo: 'area', obligatorio: true }
const volverAlUso = (activo: Activo): Partial<Activo> => ({ estadoPatrimonial: activo.custodio ? 'asignado' : 'registrado' })

export const MODULO: Record<ClaveModulo, Modulo> = {
  asignaciones: {
    clave: 'asignaciones', titulo: 'Asignaciones', singular: 'asignación', prefijo: 'ASG', accion: 'Nueva asignación',
    descripcion: 'Quién tiene cada equipo y su acta de entrega.',
    crear: 'operar', activo: 'obligatorio', exclusivo: true,
    campos: [
      { clave: 'persona', etiqueta: 'Custodio', obligatorio: true, ayuda: 'Persona o área que recibe el equipo.' },
      { clave: 'desde', etiqueta: 'Fecha de entrega', tipo: 'fecha', obligatorio: true, inicial: hoy },
      { clave: 'accesorios', etiqueta: 'Accesorios entregados' },
      { clave: 'observaciones', etiqueta: 'Observaciones', tipo: 'area' },
    ],
    estados: { 'Pendiente de firma': { tono: 'aviso' }, Vigente: { tono: 'exito' }, Finalizada: { tono: 'neutro', final: true }, Anulada: { tono: 'neutro', final: true } },
    estadoInicial: () => 'Pendiente de firma',
    transiciones: [
      { clave: 'firmar', de: ['Pendiente de firma'], a: 'Vigente', etiqueta: 'Registrar acta firmada', permiso: 'operar', campos: [{ clave: 'recibidoPor', etiqueta: 'Firmada por', obligatorio: true }] },
      { clave: 'devolver', de: ['Vigente'], a: 'Finalizada', etiqueta: 'Registrar devolución', permiso: 'operar', campos: [{ clave: 'estadoDevolucion', etiqueta: 'Cómo se devuelve el equipo', tipo: 'area', obligatorio: true }] },
      { clave: 'anular', de: ['Pendiente de firma'], a: 'Anulada', etiqueta: 'Anular asignación', permiso: 'operar', peligro: true, campos: [motivo] },
    ],
    resumen: (datos) => `Custodio: ${datos.persona}`,
    efectos: {
      Vigente: (registro) => ({ custodio: registro.datos.persona, estadoPatrimonial: 'asignado' }),
      Finalizada: () => ({ custodio: '', estadoPatrimonial: 'almacenado' }),
    },
  },
  movimientos: {
    clave: 'movimientos', titulo: 'Movimientos', singular: 'movimiento', prefijo: 'MOV', accion: 'Registrar movimiento',
    descripcion: 'Traslados, préstamos y devoluciones.',
    crear: 'operar', activo: 'obligatorio', exclusivo: true,
    campos: [
      { clave: 'tipo', etiqueta: 'Tipo de movimiento', tipo: 'seleccion', opciones: ['Traslado', 'Préstamo'], obligatorio: true, inicial: () => 'Traslado' },
      { clave: 'destino', etiqueta: 'Destino', tipo: 'ubicacion', obligatorio: true, visible: (datos) => datos.tipo !== 'Préstamo' },
      { clave: 'persona', etiqueta: 'A quién se presta', obligatorio: true, visible: (datos) => datos.tipo === 'Préstamo' },
      { clave: 'devolucion', etiqueta: 'Devolución prevista', tipo: 'fecha', obligatorio: true, inicial: () => sumarDias(hoy(), 7), visible: (datos) => datos.tipo === 'Préstamo' },
      { clave: 'razon', etiqueta: 'Motivo del movimiento', tipo: 'area', obligatorio: true },
    ],
    estados: { 'En tránsito': { tono: 'info' }, Prestado: { tono: 'info' }, Recibido: { tono: 'exito', final: true }, Devuelto: { tono: 'exito', final: true }, Anulado: { tono: 'neutro', final: true } },
    estadoInicial: (datos) => (datos.tipo === 'Préstamo' ? 'Prestado' : 'En tránsito'),
    transiciones: [
      { clave: 'recibir', de: ['En tránsito'], a: 'Recibido', etiqueta: 'Confirmar recepción', permiso: 'operar', campos: [{ clave: 'recibidoPor', etiqueta: 'Recibido por', obligatorio: true }] },
      { clave: 'devolver', de: ['Prestado'], a: 'Devuelto', etiqueta: 'Registrar devolución', permiso: 'operar', campos: [{ clave: 'estadoDevolucion', etiqueta: 'Cómo se devuelve el equipo', tipo: 'area', obligatorio: true }] },
      { clave: 'extender', de: ['Prestado'], a: 'Prestado', etiqueta: 'Extender plazo', permiso: 'operar', campos: [{ clave: 'devolucion', etiqueta: 'Nueva fecha de devolución', tipo: 'fecha', obligatorio: true, inicial: () => sumarDias(hoy(), 7) }, motivo] },
      { clave: 'anular', de: ['En tránsito'], a: 'Anulado', etiqueta: 'Anular movimiento', permiso: 'operar', peligro: true, campos: [motivo] },
    ],
    resumen: (datos) => (datos.tipo === 'Préstamo' ? `Préstamo a ${datos.persona}` : `${datos.origenNombre ?? 'Origen'} → ${datos.destinoNombre ?? 'Destino'}`),
    fechaLimite: (registro) => (registro.estado === 'Prestado' ? registro.datos.devolucion : undefined),
    efectos: {
      'En tránsito': () => ({ estadoPatrimonial: 'en tránsito' }),
      Prestado: () => ({ estadoPatrimonial: 'en préstamo' }),
      Recibido: (registro, activo) => ({ ...volverAlUso(activo), sedeId: registro.datos.destinoSedeId, ubicacionId: registro.datos.destino || null }),
      Devuelto: (_, activo) => volverAlUso(activo),
      Anulado: (_, activo) => volverAlUso(activo),
    },
  },
  mantenciones: {
    clave: 'mantenciones', titulo: 'Mantenciones', singular: 'mantención', prefijo: 'MNT', accion: 'Programar mantención',
    descripcion: 'Trabajo preventivo y correctivo, con revisión del supervisor.',
    crear: 'operar', activo: 'obligatorio',
    campos: [
      { clave: 'tipo', etiqueta: 'Tipo', tipo: 'seleccion', opciones: ['Preventiva', 'Correctiva'], obligatorio: true, inicial: () => 'Preventiva' },
      { clave: 'actividad', etiqueta: 'Actividad', obligatorio: true, ayuda: 'Por ejemplo: limpieza interna, actualización de firmware.' },
      { clave: 'responsable', etiqueta: 'Responsable', obligatorio: true },
      { clave: 'programada', etiqueta: 'Fecha programada', tipo: 'fecha', obligatorio: true, inicial: hoy },
      { clave: 'plazo', etiqueta: 'Plazo máximo', tipo: 'fecha', obligatorio: true, inicial: () => sumarDias(hoy(), 7) },
      { clave: 'frecuencia', etiqueta: 'Repetir', tipo: 'seleccion', opciones: ['No se repite', 'Semanal', 'Mensual', 'Trimestral', 'Semestral', 'Anual'], inicial: () => 'No se repite', visible: (datos) => datos.tipo === 'Preventiva', ayuda: 'Al cerrarla se programa la siguiente.' },
      { clave: 'checklist', etiqueta: 'Lista de verificación', tipo: 'area', ayuda: 'Una tarea por línea.' },
    ],
    estados: { Programada: { tono: 'info' }, 'En curso': { tono: 'aviso' }, 'En revisión': { tono: 'info' }, Cerrada: { tono: 'exito', final: true }, Cancelada: { tono: 'neutro', final: true } },
    estadoInicial: () => 'Programada',
    transiciones: [
      { clave: 'iniciar', de: ['Programada'], a: 'En curso', etiqueta: 'Iniciar trabajo', permiso: 'operar' },
      { clave: 'terminar', de: ['En curso'], a: 'En revisión', etiqueta: 'Terminar y enviar a revisión', permiso: 'operar', campos: [
        { clave: 'hecho', etiqueta: 'Tareas realizadas', tipo: 'checklist' },
        { clave: 'hallazgos', etiqueta: 'Hallazgos', tipo: 'area', obligatorio: true },
        { clave: 'piezas', etiqueta: 'Piezas utilizadas' },
        { clave: 'costo', etiqueta: 'Costo total', tipo: 'dinero' },
        { clave: 'resultado', etiqueta: 'Cómo queda el equipo', tipo: 'seleccion', opciones: ['Operativo', 'Con observaciones', 'Fuera de servicio'], obligatorio: true },
      ] },
      { clave: 'cerrar', de: ['En revisión'], a: 'Cerrada', etiqueta: 'Aprobar y cerrar', permiso: 'cerrar' },
      { clave: 'rechazar', de: ['En revisión'], a: 'En curso', etiqueta: 'Devolver al técnico', permiso: 'cerrar', campos: [motivo] },
      { clave: 'reprogramar', de: ['Programada'], a: 'Programada', etiqueta: 'Reprogramar', permiso: 'operar', campos: [
        { clave: 'programada', etiqueta: 'Nueva fecha programada', tipo: 'fecha', obligatorio: true, inicial: hoy },
        { clave: 'plazo', etiqueta: 'Nuevo plazo máximo', tipo: 'fecha', obligatorio: true, inicial: () => sumarDias(hoy(), 7) }, motivo] },
      { clave: 'cancelar', de: ['Programada', 'En curso'], a: 'Cancelada', etiqueta: 'Cancelar mantención', permiso: 'operar', peligro: true, campos: [motivo] },
    ],
    resumen: (datos) => `${datos.tipo}: ${datos.actividad}`,
    fechaLimite: (registro) => (['Programada', 'En curso'].includes(registro.estado) ? registro.datos.plazo : undefined),
    efectos: {
      'En curso': () => ({ estadoOperativo: 'en mantenimiento' }),
      Cerrada: (registro) => ({ estadoOperativo: ({ Operativo: 'operativo', 'Con observaciones': 'con observaciones', 'Fuera de servicio': 'fuera de servicio' } as const)[registro.datos.resultado] ?? 'pendiente de revisión' }),
      Cancelada: (_, activo) => (activo.estadoOperativo === 'en mantenimiento' ? { estadoOperativo: 'pendiente de revisión' } : {}),
    },
  },
  'garantias-compras': {
    clave: 'garantias-compras', titulo: 'Garantías y compras', singular: 'compra', prefijo: 'COM', accion: 'Registrar compra',
    descripcion: 'Proveedores, recepción, garantías y reclamos.',
    crear: 'operar', activo: 'opcional',
    campos: [
      { clave: 'detalle', etiqueta: 'Qué se compró', obligatorio: true },
      { clave: 'proveedor', etiqueta: 'Proveedor', obligatorio: true },
      { clave: 'documento', etiqueta: 'Factura u orden de compra', obligatorio: true },
      { clave: 'fecha', etiqueta: 'Fecha de compra', tipo: 'fecha', obligatorio: true, inicial: hoy },
      { clave: 'monto', etiqueta: 'Monto', tipo: 'dinero' },
      { clave: 'garantia', etiqueta: 'Garantía hasta', tipo: 'fecha' },
    ],
    estados: { 'Por recibir': { tono: 'aviso' }, Recibida: { tono: 'exito' }, 'En reclamo': { tono: 'peligro' }, Anulada: { tono: 'neutro', final: true } },
    estadoInicial: () => 'Por recibir',
    transiciones: [
      { clave: 'recibir', de: ['Por recibir'], a: 'Recibida', etiqueta: 'Registrar recepción', permiso: 'operar', campos: [{ clave: 'recepcion', etiqueta: 'Fecha de recepción', tipo: 'fecha', obligatorio: true, inicial: hoy }, { clave: 'recibidoPor', etiqueta: 'Recibido por', obligatorio: true }] },
      { clave: 'reclamar', de: ['Recibida'], a: 'En reclamo', etiqueta: 'Abrir reclamo de garantía', permiso: 'operar', campos: [{ clave: 'reclamo', etiqueta: 'Falla reclamada', tipo: 'area', obligatorio: true }, { clave: 'reemplazo', etiqueta: 'Equipo de reemplazo' }] },
      { clave: 'resolver', de: ['En reclamo'], a: 'Recibida', etiqueta: 'Resolver reclamo', permiso: 'operar', campos: [{ clave: 'solucion', etiqueta: 'Solución entregada', tipo: 'area', obligatorio: true }] },
      { clave: 'anular', de: ['Por recibir'], a: 'Anulada', etiqueta: 'Anular compra', permiso: 'operar', peligro: true, campos: [motivo] },
    ],
    titular: (datos) => datos.detalle,
    resumen: (datos) => `${datos.proveedor} · ${datos.documento}`,
    fechaLimite: (registro) => (registro.estado === 'Anulada' ? undefined : registro.datos.garantia || undefined),
    efectos: { Recibida: (registro) => ({ fechaCompra: registro.datos.fecha, ...(registro.datos.garantia ? { garantiaHasta: registro.datos.garantia } : {}), ...(registro.datos.monto ? { valorCompra: Number(registro.datos.monto) } : {}) }) },
  },
  licencias: {
    clave: 'licencias', titulo: 'Licencias', singular: 'licencia', prefijo: 'LIC', accion: 'Nueva licencia',
    descripcion: 'Software, puestos contratados y vigencias.',
    crear: 'operar', activo: 'no',
    campos: [
      { clave: 'software', etiqueta: 'Software o suscripción', obligatorio: true },
      { clave: 'proveedor', etiqueta: 'Proveedor' },
      { clave: 'puestos', etiqueta: 'Puestos contratados', tipo: 'numero', obligatorio: true },
      { clave: 'usados', etiqueta: 'Puestos en uso', tipo: 'numero', obligatorio: true, inicial: () => '0' },
      { clave: 'vence', etiqueta: 'Vigente hasta', tipo: 'fecha', obligatorio: true, inicial: () => sumarDias(hoy(), 365) },
      { clave: 'equipos', etiqueta: 'Dónde se usa', tipo: 'area', ayuda: 'No escribas claves ni contraseñas: van en la bóveda.' },
    ],
    estados: { Vigente: { tono: 'exito' }, Terminada: { tono: 'neutro', final: true } },
    estadoInicial: () => 'Vigente',
    transiciones: [
      { clave: 'puestos', de: ['Vigente'], a: 'Vigente', etiqueta: 'Actualizar puestos', permiso: 'operar', campos: [{ clave: 'puestos', etiqueta: 'Puestos contratados', tipo: 'numero', obligatorio: true }, { clave: 'usados', etiqueta: 'Puestos en uso', tipo: 'numero', obligatorio: true }] },
      { clave: 'renovar', de: ['Vigente'], a: 'Vigente', etiqueta: 'Renovar', permiso: 'operar', campos: [{ clave: 'vence', etiqueta: 'Nueva vigencia', tipo: 'fecha', obligatorio: true, inicial: () => sumarDias(hoy(), 365) }] },
      { clave: 'terminar', de: ['Vigente'], a: 'Terminada', etiqueta: 'Dar término', permiso: 'operar', peligro: true, campos: [motivo] },
    ],
    titular: (datos) => datos.software,
    resumen: (datos) => `${datos.usados} de ${datos.puestos} puestos en uso`,
    fechaLimite: (registro) => (registro.estado === 'Vigente' ? registro.datos.vence : undefined),
  },
  tickets: {
    clave: 'tickets', titulo: 'Tickets', singular: 'ticket', prefijo: 'TCK', accion: 'Crear ticket',
    descripcion: 'Incidentes y solicitudes de soporte.',
    crear: 'tickets', activo: 'opcional',
    campos: [
      { clave: 'asunto', etiqueta: 'Qué ocurre', obligatorio: true },
      { clave: 'prioridad', etiqueta: 'Prioridad', tipo: 'seleccion', opciones: ['Alta', 'Media', 'Baja'], obligatorio: true, inicial: () => 'Media' },
      { clave: 'solicitante', etiqueta: 'Quién lo reporta', obligatorio: true },
      { clave: 'detalle', etiqueta: 'Detalle', tipo: 'area' },
    ],
    estados: { Abierto: { tono: 'aviso' }, 'En atención': { tono: 'info' }, Resuelto: { tono: 'exito' }, Cerrado: { tono: 'neutro', final: true } },
    estadoInicial: () => 'Abierto',
    transiciones: [
      { clave: 'atender', de: ['Abierto'], a: 'En atención', etiqueta: 'Tomar ticket', permiso: 'operar' },
      { clave: 'escalar', de: ['En atención'], a: 'En atención', etiqueta: 'Escalar', permiso: 'operar', campos: [{ clave: 'escaladoA', etiqueta: 'Escalar a', obligatorio: true }, motivo] },
      { clave: 'resolver', de: ['En atención'], a: 'Resuelto', etiqueta: 'Marcar resuelto', permiso: 'operar', campos: [{ clave: 'solucion', etiqueta: 'Solución aplicada', tipo: 'area', obligatorio: true }, { clave: 'indisponibilidad', etiqueta: 'Horas sin servicio', tipo: 'numero' }] },
      { clave: 'cerrar', de: ['Resuelto'], a: 'Cerrado', etiqueta: 'Cerrar', permiso: 'operar' },
      { clave: 'reabrir', de: ['Resuelto', 'Cerrado'], a: 'Abierto', etiqueta: 'Reabrir', permiso: 'tickets', campos: [motivo] },
    ],
    titular: (datos) => datos.asunto,
    resumen: (datos) => `Prioridad ${datos.prioridad?.toLowerCase()} · ${datos.solicitante}`,
  },
  auditorias: {
    clave: 'auditorias', titulo: 'Auditorías', singular: 'auditoría', prefijo: 'AUD', accion: 'Nueva campaña',
    descripcion: 'Conteo en terreno contra la lista de activos esperados.',
    crear: 'cerrar', activo: 'no',
    campos: [
      { clave: 'nombre', etiqueta: 'Nombre de la campaña', obligatorio: true },
      { clave: 'tipo', etiqueta: 'Tipo', tipo: 'seleccion', opciones: ['Auditoría', 'Línea base'], obligatorio: true, inicial: () => 'Auditoría', ayuda: 'La línea base la valida después el representante del cliente.' },
      { clave: 'ubicacion', etiqueta: 'Limitar a una ubicación', tipo: 'ubicacion', ayuda: 'Déjalo vacío para contar toda la sede.' },
      { clave: 'responsable', etiqueta: 'Responsable', obligatorio: true },
      { clave: 'plazo', etiqueta: 'Fecha límite', tipo: 'fecha', obligatorio: true, inicial: () => sumarDias(hoy(), 14) },
    ],
    estados: { Abierta: { tono: 'info' }, Cerrada: { tono: 'exito' }, Validada: { tono: 'exito', final: true } },
    estadoInicial: () => 'Abierta',
    transiciones: [
      { clave: 'cerrar', de: ['Abierta'], a: 'Cerrada', etiqueta: 'Cerrar campaña', permiso: 'cerrar', campos: [
        { clave: 'acciones', etiqueta: 'Acciones correctivas', tipo: 'area', obligatorio: true },
        { clave: 'marcarFaltantes', etiqueta: 'Marcar los activos sin contar como «no localizado»', tipo: 'casilla' },
      ] },
      { clave: 'validar', de: ['Cerrada'], a: 'Validada', etiqueta: 'Validar como cliente', permiso: 'patrimonio.aprobar', campos: [{ clave: 'observacionCliente', etiqueta: 'Observaciones', tipo: 'area' }] },
    ],
    titular: (datos) => datos.nombre,
    resumen: (datos) => `${datos.tipo} · ${datos.responsable}`,
    fechaLimite: (registro) => (registro.estado === 'Abierta' ? registro.datos.plazo : undefined),
  },
  bajas: {
    clave: 'bajas', titulo: 'Bajas', singular: 'baja', prefijo: 'BAJ', accion: 'Proponer baja',
    descripcion: 'Axioma Z recomienda; el cliente autoriza.',
    crear: 'bajas.proponer', activo: 'obligatorio', exclusivo: true,
    campos: [
      { clave: 'causal', etiqueta: 'Causal', tipo: 'seleccion', opciones: ['Irreparable', 'Fin de vida útil', 'Obsolescencia', 'Pérdida', 'Robo', 'Siniestro'], obligatorio: true },
      { clave: 'diagnostico', etiqueta: 'Diagnóstico', tipo: 'area', obligatorio: true },
      { clave: 'investigacion', etiqueta: 'N.º de denuncia o investigación', obligatorio: true, visible: (datos) => ['Pérdida', 'Robo', 'Siniestro'].includes(datos.causal) },
    ],
    estados: {
      Propuesta: { tono: 'aviso' }, Evaluada: { tono: 'info' }, 'Esperando autorización': { tono: 'aviso' }, Autorizada: { tono: 'info' },
      'Retiro preparado': { tono: 'info' }, Dispuesta: { tono: 'info' }, Cerrada: { tono: 'exito', final: true }, Rechazada: { tono: 'peligro', final: true },
    },
    estadoInicial: () => 'Propuesta',
    transiciones: [
      { clave: 'evaluar', de: ['Propuesta'], a: 'Evaluada', etiqueta: 'Evaluar alternativas', permiso: 'operar', campos: [{ clave: 'alternativa', etiqueta: 'Recomendación', tipo: 'seleccion', opciones: ['Dar de baja y reponer', 'Dar de baja sin reponer', 'Reparar', 'Reutilizar'], obligatorio: true }, { clave: 'costoReparar', etiqueta: 'Costo de reparar', tipo: 'dinero' }] },
      { clave: 'informar', de: ['Evaluada'], a: 'Esperando autorización', etiqueta: 'Emitir informe al cliente', permiso: 'bajas.evaluar', visible: (registro) => registro.datos.alternativa?.startsWith('Dar de baja') ?? false, campos: [{ clave: 'informe', etiqueta: 'Informe técnico y económico', tipo: 'area', obligatorio: true }] },
      { clave: 'descartar', de: ['Propuesta', 'Evaluada'], a: 'Rechazada', etiqueta: 'Descartar propuesta', permiso: 'operar', peligro: true, campos: [motivo] },
      { clave: 'autorizar', de: ['Esperando autorización'], a: 'Autorizada', etiqueta: 'Autorizar baja', permiso: 'patrimonio.aprobar', campos: [{ clave: 'comentarioCliente', etiqueta: 'Comentario', tipo: 'area' }] },
      { clave: 'rechazar', de: ['Esperando autorización'], a: 'Rechazada', etiqueta: 'Rechazar baja', permiso: 'patrimonio.aprobar', peligro: true, campos: [motivo] },
      { clave: 'preparar', de: ['Autorizada'], a: 'Retiro preparado', etiqueta: 'Preparar retiro', permiso: 'operar', campos: [{ clave: 'respaldo', etiqueta: 'Respaldo de datos', tipo: 'seleccion', opciones: ['Realizado', 'No aplica'], obligatorio: true }, { clave: 'borrado', etiqueta: 'Borrado seguro', tipo: 'seleccion', opciones: ['Realizado', 'No aplica'], obligatorio: true }] },
      { clave: 'disponer', de: ['Retiro preparado'], a: 'Dispuesta', etiqueta: 'Registrar destino', permiso: 'operar', campos: [{ clave: 'destinoFinal', etiqueta: 'Destino', tipo: 'seleccion', opciones: ['Reciclaje', 'Reutilización', 'Retiro', 'Enajenación'], obligatorio: true }, { clave: 'receptor', etiqueta: 'Quién lo recibe', obligatorio: true }] },
      { clave: 'cerrar', de: ['Dispuesta'], a: 'Cerrada', etiqueta: 'Cerrar con acta', permiso: 'cerrar', campos: [{ clave: 'acta', etiqueta: 'N.º de acta', obligatorio: true }, { clave: 'fechaRetiro', etiqueta: 'Fecha de retiro', tipo: 'fecha', obligatorio: true, inicial: hoy }] },
    ],
    resumen: (datos) => `${datos.causal}: ${datos.diagnostico}`,
    efectos: {
      Propuesta: () => ({ estadoPatrimonial: 'propuesto para baja' }),
      Rechazada: (_, activo) => volverAlUso(activo),
      Autorizada: () => ({ estadoPatrimonial: 'baja autorizada' }),
      Cerrada: () => ({ estadoPatrimonial: 'baja ejecutada', estadoOperativo: 'fuera de servicio', custodio: '' }),
    },
  },
  presupuesto: {
    clave: 'presupuesto', titulo: 'Presupuesto', singular: 'recomendación', prefijo: 'INV', accion: 'Nueva recomendación',
    descripcion: 'Inversiones recomendadas y salud tecnológica.',
    crear: 'presupuesto', activo: 'opcional',
    campos: [
      { clave: 'recomendacion', etiqueta: 'Recomendación', obligatorio: true },
      { clave: 'justificacion', etiqueta: 'Justificación', tipo: 'area', obligatorio: true },
      { clave: 'prioridad', etiqueta: 'Prioridad', tipo: 'seleccion', opciones: ['Alta', 'Media', 'Baja'], obligatorio: true, inicial: () => 'Media' },
      { clave: 'costo', etiqueta: 'Costo estimado', tipo: 'dinero', obligatorio: true },
      { clave: 'anio', etiqueta: 'Año', tipo: 'numero', obligatorio: true, inicial: () => String(Number(hoy().slice(0, 4)) + 1) },
      { clave: 'cobertura', etiqueta: 'Cobertura', tipo: 'seleccion', opciones: ['Incluido en el canon', 'Adicional'], obligatorio: true, inicial: () => 'Adicional' },
    ],
    estados: { Propuesta: { tono: 'aviso' }, Presentada: { tono: 'info' }, Aprobada: { tono: 'exito' }, Postergada: { tono: 'neutro' }, Rechazada: { tono: 'peligro', final: true }, Ejecutada: { tono: 'exito', final: true } },
    estadoInicial: () => 'Propuesta',
    transiciones: [
      { clave: 'presentar', de: ['Propuesta', 'Postergada'], a: 'Presentada', etiqueta: 'Presentar al cliente', permiso: 'presupuesto' },
      { clave: 'aprobar', de: ['Presentada'], a: 'Aprobada', etiqueta: 'Aprobar', permiso: 'patrimonio.aprobar' },
      { clave: 'postergar', de: ['Presentada'], a: 'Postergada', etiqueta: 'Postergar', permiso: 'patrimonio.aprobar', campos: [motivo] },
      { clave: 'rechazar', de: ['Presentada'], a: 'Rechazada', etiqueta: 'Rechazar', permiso: 'patrimonio.aprobar', peligro: true, campos: [motivo] },
      { clave: 'ejecutar', de: ['Aprobada'], a: 'Ejecutada', etiqueta: 'Marcar ejecutada', permiso: 'presupuesto', campos: [{ clave: 'costoReal', etiqueta: 'Costo real', tipo: 'dinero', obligatorio: true }] },
    ],
    titular: (datos) => datos.recomendacion,
    resumen: (datos) => `Prioridad ${datos.prioridad?.toLowerCase()} · ${datos.anio} · ${datos.cobertura}`,
  },
}

export const enCurso = (registro: Registro) => !MODULO[registro.modulo].estados[registro.estado]?.final

export function tonoEstado(registro: Registro): Tono {
  return MODULO[registro.modulo].estados[registro.estado]?.tono ?? 'neutro'
}

export function plazo(registro: Registro) {
  const fecha = MODULO[registro.modulo].fechaLimite?.(registro)
  if (!fecha) return null
  const dias = diasHasta(fecha)
  return { fecha, dias, vencido: dias < 0 }
}

export function etiquetaDato(modulo: Modulo, clave: string) {
  const campos = [...modulo.campos, ...modulo.transiciones.flatMap((transicion) => transicion.campos ?? [])]
  return campos.find((campo) => campo.clave === clave)
}

/** Valida un formulario y devuelve los errores por campo. La usan la interfaz y el servicio de demostración. */
export function validar(campos: Campo[], datos: Datos) {
  const errores: Record<string, string> = {}
  for (const campo of campos) {
    if (campo.visible && !campo.visible(datos)) continue
    const valor = (datos[campo.clave] ?? '').trim()
    if (campo.obligatorio && !valor) errores[campo.clave] = 'Completa este dato.'
    else if (valor && (campo.tipo === 'numero' || campo.tipo === 'dinero') && !/^\d+$/.test(valor)) errores[campo.clave] = 'Usa solo números enteros.'
  }
  if (datos.programada && datos.plazo && datos.plazo < datos.programada && !errores.plazo) errores.plazo = 'El plazo no puede ser anterior a la fecha programada.'
  if (campos.some((campo) => campo.clave === 'usados') && Number(datos.usados) > Number(datos.puestos)) errores.usados = 'No puede superar los puestos contratados.'
  if (campos.some((campo) => campo.clave === 'devolucion') && !errores.devolucion && datos.devolucion && datos.devolucion < hoy() && (datos.tipo === 'Préstamo' || !datos.tipo)) errores.devolucion = 'Elige una fecha desde hoy.'
  return errores
}

export const DIAS_FRECUENCIA: Record<string, number> = { Semanal: 7, Mensual: 30, Trimestral: 91, Semestral: 182, Anual: 365 }

export function cumplimiento(registro: Registro) {
  const esperados = registro.conteo?.esperados ?? []
  const verificados = esperados.filter((item) => item.resultado === 'verificado' || item.resultado === 'deterioro').length
  return { verificados, total: esperados.length, porcentaje: esperados.length ? (verificados / esperados.length) * 100 : 0 }
}
