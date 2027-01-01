import { z } from 'zod'

// Zod acelera generando código con eval, que la política de seguridad de contenido bloquea.
z.config({ jitless: true })

export const ROLES = ['ADMIN', 'SUPERVISOR', 'TECNICO', 'PRACTICANTE', 'DIRECTOR', 'REPRESENTANTE'] as const
export const ESTADOS_OPERATIVOS = ['operativo', 'con observaciones', 'parcial', 'fuera de servicio', 'en mantenimiento', 'en reparación', 'no localizado', 'pendiente de revisión'] as const
export const CONDICIONES = ['nuevo', 'bueno', 'regular', 'malo', 'irreparable', 'no evaluado'] as const
export const ESTADOS_PATRIMONIALES = ['registrado', 'asignado', 'en préstamo', 'en tránsito', 'almacenado', 'propuesto para baja', 'baja autorizada', 'baja ejecutada'] as const
export const CRITICIDADES = ['alta', 'media', 'baja'] as const
export const VERIFICACIONES = ['verificado', 'declarado', 'pendiente'] as const
export const MODULOS = ['asignaciones', 'movimientos', 'mantenciones', 'garantias-compras', 'licencias', 'tickets', 'auditorias', 'bajas', 'presupuesto'] as const

export const esquemaUsuario = z.object({
  id: z.string().min(1),
  nombre: z.string().min(1),
  correo: z.email(),
  rol: z.enum(ROLES),
  sedesPermitidas: z.array(z.string()).default([]),
  activo: z.boolean().default(true),
})

export const esquemaCliente = z.object({
  id: z.string(),
  nombre: z.string().min(1),
  codigo: z.string().regex(/^[A-Z]{2,4}$/),
})

export const esquemaSede = z.object({ id: z.string(), clienteId: z.string(), nombre: z.string().min(1) })

export const esquemaUbicacion = z.object({
  id: z.string(),
  sedeId: z.string(),
  padreId: z.string().nullable(),
  tipo: z.enum(['edificio', 'piso', 'sala']),
  nombre: z.string().min(1),
})

export const esquemaAdjunto = z.object({
  id: z.string(),
  nombre: z.string(),
  tipo: z.string(),
  url: z.string(),
  fecha: z.string(),
})

export const esquemaActivo = z.object({
  id: z.string(),
  codigo: z.string(),
  codigoCliente: z.string(),
  nombre: z.string().min(1),
  serie: z.string(),
  categoria: z.string(),
  marca: z.string(),
  modelo: z.string(),
  propietario: z.string(),
  origen: z.enum(['MANUAL', 'EXCEL', 'AGENTE']),
  sedeId: z.string(),
  ubicacionId: z.string().nullable(),
  custodio: z.string(),
  estadoOperativo: z.enum(ESTADOS_OPERATIVOS),
  condicionFisica: z.enum(CONDICIONES),
  estadoPatrimonial: z.enum(ESTADOS_PATRIMONIALES),
  verificacion: z.enum(VERIFICACIONES),
  criticidad: z.enum(CRITICIDADES),
  fechaCompra: z.string(),
  valorCompra: z.number().nullable(),
  valorReposicion: z.number().nullable(),
  garantiaHasta: z.string(),
  atributos: z.record(z.string(), z.string()),
  adjuntos: z.array(esquemaAdjunto),
  version: z.number(),
  creadoEn: z.string(),
  actualizadoEn: z.string(),
})

export const esquemaEsperado = z.object({
  activoId: z.string(),
  resultado: z.enum(['pendiente', 'verificado', 'deterioro', 'ubicación incorrecta', 'faltante']),
  nota: z.string(),
})

export const esquemaRegistro = z.object({
  id: z.string(),
  modulo: z.enum(MODULOS),
  folio: z.string(),
  titulo: z.string(),
  activoId: z.string().nullable(),
  sedeId: z.string(),
  estado: z.string(),
  datos: z.record(z.string(), z.string()),
  conteo: z.object({
    esperados: z.array(esquemaEsperado),
    sobrantes: z.array(z.object({ codigo: z.string(), activoId: z.string().nullable() })),
  }).nullable(),
  creadoEn: z.string(),
  creadoPor: z.string(),
  pasos: z.array(z.object({ fecha: z.string(), usuario: z.string(), accion: z.string(), detalle: z.string() })),
})

export const esquemaEvento = z.object({
  id: z.string(),
  fecha: z.string(),
  usuario: z.string(),
  accion: z.string(),
  entidad: z.string(),
  entidadId: z.string(),
  sedeId: z.string().nullable(),
  referencia: z.string(),
  cambios: z.array(z.object({ campo: z.string(), antes: z.string(), despues: z.string() })),
  motivo: z.string(),
})

export const esquemaDetectado = z.object({
  id: z.string(),
  sedeId: z.string(),
  nombre: z.string(),
  ip: z.string(),
  mac: z.string(),
  sistema: z.string(),
  vistoEn: z.string(),
  estado: z.enum(['pendiente', 'vinculado', 'descartado']),
  activoId: z.string().nullable(),
  motivo: z.string(),
})

export const esquemaPesos = z.record(z.string(), z.number())

export type Usuario = z.infer<typeof esquemaUsuario>
export type Rol = Usuario['rol']
export type Cliente = z.infer<typeof esquemaCliente>
export type Sede = z.infer<typeof esquemaSede>
export type Ubicacion = z.infer<typeof esquemaUbicacion>
export type Adjunto = z.infer<typeof esquemaAdjunto>
export type Activo = z.infer<typeof esquemaActivo>
export type Registro = z.infer<typeof esquemaRegistro>
export type Esperado = z.infer<typeof esquemaEsperado>
export type Evento = z.infer<typeof esquemaEvento>
export type Detectado = z.infer<typeof esquemaDetectado>
export type ClaveModulo = (typeof MODULOS)[number]
export type Pesos = Record<string, number>

/** Lo que una persona puede completar en una ficha. El resto lo asigna el servidor. */
export type DatosActivo = Omit<Activo, 'id' | 'codigo' | 'version' | 'creadoEn' | 'actualizadoEn' | 'custodio' | 'estadoPatrimonial'>
