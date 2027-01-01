import type { Activo, Registro, Usuario } from '../api/contratos/esquemas'
import { diasHasta, mostrarPlazo } from '../lib/fechas'
import { mayuscula } from '../lib/formato'
import { fueraDeInventario } from './catalogo'
import { MODULO, plazo } from './modulos'
import { puede } from './permisos'

export type Alerta = { id: string; titulo: string; detalle: string; ruta: string; urgente: boolean; mia: boolean; orden: number }

/** Reúne lo que requiere atención y marca lo que puede resolver la persona conectada. */
export function reunirAlertas(activos: Activo[], registros: Registro[], usuario: Usuario | null | undefined): Alerta[] {
  const alertas: Alerta[] = []
  for (const registro of registros) {
    const modulo = MODULO[registro.modulo]
    const ruta = `/${registro.modulo}?registro=${registro.id}`
    const limite = plazo(registro)
    const pasos = modulo.transiciones.filter((paso) => paso.de.includes(registro.estado) && (paso.visible?.(registro) ?? true) && puede(usuario, paso.permiso))
    const accionable = pasos.length > 0
    if (limite?.vencido || (limite && limite.dias <= 30 && registro.modulo !== 'mantenciones' && registro.modulo !== 'auditorias') || (limite && limite.dias <= 3)) {
      const sujeto = registro.modulo === 'garantias-compras' ? 'Garantía' : mayuscula(modulo.singular)
      if (registro.modulo === 'garantias-compras' && limite.vencido) continue
      alertas.push({ id: registro.id, titulo: `${sujeto} ${mostrarPlazo(limite.fecha)}`, detalle: `${registro.folio} · ${registro.titulo}`, ruta, urgente: limite.vencido, mia: accionable, orden: limite.dias })
    } else if (['Pendiente de firma', 'En revisión', 'Esperando autorización', 'Presentada', 'Propuesta', 'Evaluada', 'Autorizada', 'Retiro preparado', 'Dispuesta', 'Por recibir'].includes(registro.estado) && accionable) {
      alertas.push({ id: registro.id, titulo: `${pasos[0].etiqueta}`, detalle: `${registro.folio} · ${registro.titulo}`, ruta, urgente: false, mia: true, orden: 40 })
    } else if (registro.modulo === 'tickets' && registro.estado === 'Abierto') {
      const alta = registro.datos.prioridad === 'Alta'
      alertas.push({ id: registro.id, titulo: alta ? 'Ticket de prioridad alta' : 'Ticket sin atender', detalle: `${registro.folio} · ${registro.titulo}`, ruta, urgente: alta, mia: accionable, orden: alta ? -1 : 35 })
    }
  }
  const conCompra = new Set(registros.filter((registro) => registro.modulo === 'garantias-compras' && registro.activoId).map((registro) => registro.activoId))
  for (const activo of activos) {
    if (!activo.garantiaHasta || fueraDeInventario(activo) || conCompra.has(activo.id)) continue
    const dias = diasHasta(activo.garantiaHasta)
    if (dias >= 0 && dias <= 30) alertas.push({ id: activo.id, titulo: `Garantía ${mostrarPlazo(activo.garantiaHasta)}`, detalle: `${activo.codigo} · ${activo.nombre}`, ruta: `/activos/${activo.id}`, urgente: false, mia: puede(usuario, 'operar'), orden: dias })
  }
  return alertas.sort((a, b) => Number(b.urgente) - Number(a.urgente) || a.orden - b.orden)
}
