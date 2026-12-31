import type { Activo, Pesos, Registro } from '../api/contratos/esquemas'
import { diasHasta } from '../lib/fechas'
import { buscarCategoria, camposPendientes, fueraDeInventario } from './catalogo'

export const DIMENSIONES = [
  { clave: 'disponibilidad', nombre: 'Disponibilidad operativa', peso: 25, fuente: 'Activos operativos sobre el total' },
  { clave: 'vigencia', nombre: 'Vigencia tecnológica', peso: 20, fuente: 'Antigüedad frente a la vida útil' },
  { clave: 'ciberseguridad', nombre: 'Ciberseguridad', peso: 20, fuente: 'Soporte, antivirus y parches' },
  { clave: 'mantenciones', nombre: 'Cumplimiento de mantenciones', peso: 15, fuente: 'Cerradas dentro de plazo' },
  { clave: 'condicion', nombre: 'Condición física', peso: 10, fuente: 'Condición registrada' },
  { clave: 'calidad', nombre: 'Calidad del inventario', peso: 10, fuente: 'Fichas completas y verificadas' },
] as const

export const PESOS_IST: Pesos = Object.fromEntries(DIMENSIONES.map((dimension) => [dimension.clave, dimension.peso]))

const promedio = (valores: number[]) => (valores.length ? valores.reduce((suma, valor) => suma + valor, 0) / valores.length : null)
const CONDICION: Record<string, number> = { nuevo: 100, bueno: 85, regular: 55, malo: 25, irreparable: 0 }

export function calcularIst(todos: Activo[], registros: Registro[], pesos: Pesos) {
  const activos = todos.filter((activo) => !fueraDeInventario(activo))
  const puntajes: Record<string, number | null> = {
    disponibilidad: promedio(activos.map((activo) => (activo.estadoOperativo === 'operativo' ? 100 : activo.estadoOperativo === 'con observaciones' ? 70 : activo.estadoOperativo === 'parcial' ? 50 : 0))),
    vigencia: promedio(activos.flatMap((activo) => {
      const vida = buscarCategoria(activo.categoria)?.vidaUtil
      if (!vida || !activo.fechaCompra) return []
      return [Math.max(0, Math.min(100, 100 * (1 - -diasHasta(activo.fechaCompra) / (vida * 365))))]
    })),
    ciberseguridad: promedio(activos.flatMap((activo) => ['soporte', 'antivirus', 'parches'].flatMap((clave) => (activo.atributos[clave] ? [activo.atributos[clave] === 'Sí' ? 100 : 0] : [])))),
    mantenciones: promedio(registros.filter((registro) => registro.modulo === 'mantenciones' && registro.estado !== 'Cancelada').flatMap((registro) => {
      if (registro.estado === 'Cerrada') return [(registro.datos.terminadaEl ?? '') <= registro.datos.plazo ? 100 : 0]
      return diasHasta(registro.datos.plazo) < 0 ? [0] : []
    })),
    condicion: promedio(activos.flatMap((activo) => (activo.condicionFisica in CONDICION ? [CONDICION[activo.condicionFisica]] : []))),
    calidad: promedio(activos.map((activo) => (camposPendientes(activo).length === 0 ? 50 : 0) + (activo.verificacion === 'verificado' ? 50 : 0))),
  }
  const dimensiones = DIMENSIONES.map((dimension) => ({ ...dimension, peso: pesos[dimension.clave] ?? dimension.peso, puntaje: puntajes[dimension.clave] }))
  const conDatos = dimensiones.filter((dimension) => dimension.puntaje !== null)
  const pesoTotal = conDatos.reduce((suma, dimension) => suma + dimension.peso, 0)
  const total = pesoTotal ? conDatos.reduce((suma, dimension) => suma + (dimension.puntaje ?? 0) * dimension.peso, 0) / pesoTotal : null
  return { total, dimensiones, parcial: conDatos.length < dimensiones.length }
}
