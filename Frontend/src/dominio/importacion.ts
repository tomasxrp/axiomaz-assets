import type { FilaConciliada } from '../api/ApiCliente'
import { ESTADOS_OPERATIVOS, type Activo, type DatosActivo, type Sede, type Ubicacion } from '../api/contratos/esquemas'
import { esDia } from '../lib/fechas'
import { normalizar } from '../lib/formato'
import { CATEGORIAS } from './catalogo'

export const CAMPOS_IMPORTACION = [
  { clave: 'nombre', etiqueta: 'Nombre', alias: ['nombre', 'equipo', 'descripcion', 'activo', 'detalle'] },
  { clave: 'serie', etiqueta: 'Número de serie', alias: ['serie', 'n serie', 'numero de serie', 'serial', 's/n', 'sn'] },
  { clave: 'categoria', etiqueta: 'Categoría', alias: ['categoria', 'tipo', 'familia'] },
  { clave: 'marca', etiqueta: 'Marca', alias: ['marca', 'fabricante'] },
  { clave: 'modelo', etiqueta: 'Modelo', alias: ['modelo'] },
  { clave: 'codigoCliente', etiqueta: 'Código anterior', alias: ['codigo', 'inventario', 'patrimonial', 'placa'] },
  { clave: 'mac', etiqueta: 'MAC', alias: ['mac', 'direccion mac'] },
  { clave: 'ubicacion', etiqueta: 'Ubicación', alias: ['ubicacion', 'sala', 'oficina', 'lugar'] },
  { clave: 'estado', etiqueta: 'Estado operativo', alias: ['estado'] },
  { clave: 'propietario', etiqueta: 'Propietario', alias: ['propietario', 'dueno'] },
  { clave: 'fechaCompra', etiqueta: 'Fecha de compra', alias: ['fecha', 'compra'] },
  { clave: 'valorCompra', etiqueta: 'Valor de compra', alias: ['valor', 'precio', 'costo', 'monto'] },
] as const

export type ClaveImportacion = (typeof CAMPOS_IMPORTACION)[number]['clave']
export type Mapeo = Partial<Record<ClaveImportacion, number>>
export type Decision = Pick<FilaConciliada, 'activoId' | 'motivo'> & { decision: FilaConciliada['decision'] | '' }
export type FilaRevisada = { fila: number; datos: DatosActivo; avisos: string[]; conflicto: boolean; sugerida: Decision }

export function sugerirMapeo(encabezados: string[]): Mapeo {
  const usados = new Set<number>()
  const mapeo: Mapeo = {}
  const limpios = encabezados.map((encabezado) => normalizar(encabezado).replace(/[.º°_-]+/g, ' ').trim())
  for (const exacto of [true, false]) {
    for (const campo of CAMPOS_IMPORTACION) {
      if (mapeo[campo.clave] !== undefined) continue
      const indice = limpios.findIndex((encabezado, i) => !usados.has(i) && campo.alias.some((alias) => (exacto ? encabezado === alias : alias.length > 3 && encabezado.split(' ').some((palabra) => palabra === alias) || (!exacto && alias.length > 5 && encabezado.includes(alias)))))
      if (indice >= 0) { mapeo[campo.clave] = indice; usados.add(indice) }
    }
  }
  return mapeo
}

function leerFecha(texto: string) {
  if (esDia(texto)) return texto
  const partes = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/.exec(texto)
  const dia = partes ? `${partes[3]}-${partes[2].padStart(2, '0')}-${partes[1].padStart(2, '0')}` : ''
  return esDia(dia) ? dia : ''
}

/** En Chile el punto separa miles y la coma decimales. */
function leerMonto(texto: string) {
  const limpio = texto.replace(/[$\s]|clp/gi, '')
  if (!/^\d{1,3}(\.\d{3})+(,\d+)?$|^\d+([.,]\d{1,2})?$/.test(limpio)) return null
  const miles = /^\d{1,3}(\.\d{3})+(,\d+)?$/.test(limpio) ? limpio.replaceAll('.', '') : limpio
  return Math.round(Number(miles.replace(',', '.')))
}

export function revisarFilas(filas: string[][], mapeo: Mapeo, contexto: { sedeId: string; categoria: string; activos: Activo[]; sedes: Sede[]; ubicaciones: Ubicacion[] }): FilaRevisada[] {
  const { sedeId, categoria: categoriaBase, activos, sedes, ubicaciones } = contexto
  const clienteDe = (id: string) => sedes.find((sede) => sede.id === id)?.clienteId
  const propios = activos.filter((activo) => clienteDe(activo.sedeId) === clienteDe(sedeId))
  const vistas = new Map<string, number>()

  return filas.map((celdas, indice) => {
    const fila = indice + 2
    const leer = (clave: ClaveImportacion) => { const columna = mapeo[clave]; return columna === undefined ? '' : (celdas[columna] ?? '').trim() }
    const avisos: string[] = []
    const marca = leer('marca')
    const modelo = leer('modelo')
    const serie = leer('serie')
    const mac = leer('mac')
    const codigoCliente = leer('codigoCliente')
    const nombre = leer('nombre') || [marca, modelo].filter(Boolean).join(' ')

    const textoCategoria = normalizar(leer('categoria'))
    const categoria = CATEGORIAS.find((item) => normalizar(item.nombre) === textoCategoria)?.nombre ?? categoriaBase
    if (textoCategoria && normalizar(categoria) !== textoCategoria) avisos.push(`Categoría «${leer('categoria')}» no reconocida: se usará ${categoria}.`)

    const textoUbicacion = normalizar(leer('ubicacion'))
    const lugares = textoUbicacion ? ubicaciones.filter((ubicacion) => ubicacion.sedeId === sedeId && normalizar(ubicacion.nombre) === textoUbicacion) : []
    if (textoUbicacion && lugares.length !== 1) avisos.push(`Ubicación «${leer('ubicacion')}» ${lugares.length ? 'repetida' : 'no encontrada'}: quedará pendiente.`)

    const estado = ESTADOS_OPERATIVOS.find((valor) => normalizar(valor) === normalizar(leer('estado')))
    if (leer('estado') && !estado) avisos.push(`Estado «${leer('estado')}» no reconocido: quedará pendiente de revisión.`)
    const fechaCompra = leerFecha(leer('fechaCompra'))
    if (leer('fechaCompra') && !fechaCompra) avisos.push(`Fecha «${leer('fechaCompra')}» no válida: quedará pendiente.`)
    const valorCompra = leer('valorCompra') ? leerMonto(leer('valorCompra')) : null
    if (leer('valorCompra') && valorCompra === null) avisos.push(`Valor «${leer('valorCompra')}» no válido: quedará pendiente.`)

    const datos: DatosActivo = {
      nombre, serie, categoria, marca, modelo, codigoCliente, propietario: leer('propietario'), origen: 'EXCEL', sedeId,
      ubicacionId: lugares.length === 1 ? lugares[0].id : null, estadoOperativo: estado ?? 'pendiente de revisión', condicionFisica: 'no evaluado',
      verificacion: 'declarado', criticidad: 'media', fechaCompra, valorCompra, valorReposicion: null, garantiaHasta: '', atributos: mac ? { mac } : {}, adjuntos: [],
    }

    const existente = propios.find((activo) => (serie && normalizar(activo.serie) === normalizar(serie))
      || (codigoCliente && [activo.codigoCliente, activo.codigo].some((codigo) => codigo && normalizar(codigo) === normalizar(codigoCliente)))
      || (mac && normalizar(activo.atributos.mac ?? '') === normalizar(mac)))
    const claves = [serie && `serie ${serie}`, codigoCliente && `código ${codigoCliente}`, mac && `MAC ${mac}`].filter((clave): clave is string => Boolean(clave))
    const repetida = claves.find((clave) => vistas.has(normalizar(clave)))
    if (repetida) avisos.unshift(`La ${repetida} se repite en la fila ${vistas.get(normalizar(repetida))}.`)
    claves.forEach((clave) => { if (!vistas.has(normalizar(clave))) vistas.set(normalizar(clave), fila) })
    if (existente) avisos.unshift(`Coincide con ${existente.codigo}, ${existente.nombre}.`)
    if (!nombre) avisos.unshift('Sin nombre, marca ni modelo: no se puede crear.')

    const conflicto = Boolean(repetida) || Boolean(existente) || !nombre
    return { fila, datos, avisos, conflicto, sugerida: { decision: repetida || !nombre ? '' : existente ? 'vincular' : 'crear', activoId: existente?.id } }
  })
}

/** Explica qué falta para poder confirmar una fila, o devuelve vacío si está lista. */
export function faltaDecidir(fila: FilaRevisada, decision: Decision) {
  if (!decision.decision) return 'Elige qué hacer.'
  if (decision.decision === 'crear' && !fila.datos.nombre) return 'No se puede crear sin nombre.'
  if (decision.decision === 'vincular' && !decision.activoId) return 'Elige el activo existente.'
  if (decision.decision === 'descartar' && !decision.motivo?.trim()) return 'Escribe el motivo.'
  return ''
}
