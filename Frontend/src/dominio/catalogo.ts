import type { Activo, DatosActivo, Sede, Ubicacion } from '../api/contratos/esquemas'
import { normalizar } from '../lib/formato'

export type AtributoCategoria = { clave: string; etiqueta: string; opciones?: string[]; ejemplo?: string }
export type Categoria = { nombre: string; tipo: 'físico' | 'licencia' | 'servicio'; vidaUtil: number | null; atributos: AtributoCategoria[] }

const red: AtributoCategoria[] = [
  { clave: 'ip', etiqueta: 'Dirección IP', ejemplo: '10.20.1.10' },
  { clave: 'mac', etiqueta: 'MAC', ejemplo: '00:1A:2B:3C:4D:5E' },
]
const siNo = ['Sí', 'No']

export const CATEGORIAS: Categoria[] = [
  { nombre: 'Computación', tipo: 'físico', vidaUtil: 5, atributos: [
    { clave: 'cpu', etiqueta: 'Procesador' }, { clave: 'ram', etiqueta: 'Memoria RAM', ejemplo: '16 GB' },
    { clave: 'disco', etiqueta: 'Almacenamiento', ejemplo: 'SSD 512 GB' }, { clave: 'so', etiqueta: 'Sistema operativo' }, ...red,
    { clave: 'soporte', etiqueta: 'Sistema operativo con soporte', opciones: siNo },
    { clave: 'antivirus', etiqueta: 'Antivirus activo', opciones: siNo },
    { clave: 'parches', etiqueta: 'Parches al día', opciones: siNo },
  ] },
  { nombre: 'Impresión y audiovisual', tipo: 'físico', vidaUtil: 6, atributos: red },
  { nombre: 'Redes', tipo: 'físico', vidaUtil: 7, atributos: [...red, { clave: 'puertos', etiqueta: 'Puertos' }, { clave: 'firmware', etiqueta: 'Firmware' }, { clave: 'conectadoA', etiqueta: 'Conectado a' }] },
  { nombre: 'Servidores y energía', tipo: 'físico', vidaUtil: 6, atributos: [
    { clave: 'cpu', etiqueta: 'Procesador' }, { clave: 'ram', etiqueta: 'Memoria RAM' }, { clave: 'disco', etiqueta: 'Almacenamiento' }, { clave: 'so', etiqueta: 'Sistema operativo' }, ...red,
    { clave: 'soporte', etiqueta: 'Sistema operativo con soporte', opciones: siNo },
    { clave: 'antivirus', etiqueta: 'Antivirus activo', opciones: siNo },
    { clave: 'parches', etiqueta: 'Parches al día', opciones: siNo },
  ] },
  { nombre: 'Seguridad y telefonía', tipo: 'físico', vidaUtil: 7, atributos: red },
  { nombre: 'Periféricos y repuestos', tipo: 'físico', vidaUtil: 5, atributos: [] },
  { nombre: 'Software', tipo: 'licencia', vidaUtil: null, atributos: [{ clave: 'version', etiqueta: 'Versión' }, { clave: 'puestos', etiqueta: 'Puestos' }] },
  { nombre: 'Servicios', tipo: 'servicio', vidaUtil: null, atributos: [{ clave: 'contrato', etiqueta: 'N.º de contrato' }] },
]

export const buscarCategoria = (nombre: string) => CATEGORIAS.find((categoria) => categoria.nombre === nombre)

/** Datos que faltan validar. Se muestran como pendientes, nunca se inventan. */
export function camposPendientes(activo: Activo | DatosActivo) {
  const fisico = (buscarCategoria(activo.categoria)?.tipo ?? 'físico') === 'físico'
  return [
    fisico && !activo.serie && 'Número de serie',
    !activo.marca && 'Marca',
    fisico && !activo.modelo && 'Modelo',
    fisico && !activo.ubicacionId && 'Ubicación',
    !activo.fechaCompra && 'Fecha de compra',
    fisico && activo.condicionFisica === 'no evaluado' && 'Condición física',
  ].filter((campo): campo is string => Boolean(campo))
}

export function rutaUbicacion(id: string | null, ubicaciones: Ubicacion[]) {
  const nombres: string[] = []
  let actual = ubicaciones.find((ubicacion) => ubicacion.id === id)
  while (actual && nombres.length < 6) {
    nombres.unshift(actual.nombre)
    const padre = actual.padreId
    actual = ubicaciones.find((ubicacion) => ubicacion.id === padre)
  }
  return nombres.join(' · ')
}

export function lugar(activo: Pick<Activo, 'sedeId' | 'ubicacionId'>, sedes: Sede[], ubicaciones: Ubicacion[]) {
  const sede = sedes.find((item) => item.id === activo.sedeId)?.nombre ?? 'Sede no disponible'
  return [sede, rutaUbicacion(activo.ubicacionId, ubicaciones) || 'ubicación pendiente'].join(' · ')
}

/** Incluye la ubicación pedida y todo lo que cuelga de ella. */
export function descendientes(id: string, ubicaciones: Ubicacion[]) {
  const encontradas = new Set([id])
  let previas = 0
  while (previas !== encontradas.size) {
    previas = encontradas.size
    for (const ubicacion of ubicaciones) if (ubicacion.padreId && encontradas.has(ubicacion.padreId)) encontradas.add(ubicacion.id)
  }
  return encontradas
}

export function enlaceActivo(id: string) {
  return `${window.location.origin}/activos/${id}`
}

/** Resuelve lo leído por la cámara o escrito a mano: enlace del QR, código AZ, código del cliente o serie. */
export function buscarPorCodigo(texto: string, activos: Activo[]) {
  const limpio = texto.trim()
  if (!limpio) return undefined
  const id = /\/activos\/([^/?#]+)/.exec(limpio)?.[1]
  if (id) return activos.find((activo) => activo.id === id)
  const clave = normalizar(limpio)
  return activos.find((activo) => normalizar(activo.codigo) === clave)
    ?? activos.find((activo) => [activo.codigoCliente, activo.serie].some((valor) => valor && normalizar(valor) === clave))
}

export const fueraDeInventario = (activo: Activo) => activo.estadoPatrimonial === 'baja ejecutada'
