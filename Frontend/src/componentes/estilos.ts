import type { Activo } from '../api/contratos/esquemas'
import type { Tono } from '../dominio/modulos'

export type VarianteBoton = 'principal' | 'secundario' | 'texto' | 'peligro' | 'advertencia'

const variantes: Record<VarianteBoton, string> = {
  principal: 'bg-marca text-white hover:bg-marca-fuerte',
  secundario: 'border border-control bg-superficie text-texto hover:bg-hundido',
  texto: 'text-marca-texto hover:bg-marca-suave',
  advertencia: 'border border-control bg-superficie text-peligro hover:bg-peligro-suave',
  peligro: 'bg-peligro-boton text-white hover:brightness-90',
}

export function claseBoton(variante: VarianteBoton = 'secundario', extra = '') {
  return `inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${variantes[variante]} ${extra}`
}

export const TONO: Record<Tono, string> = {
  neutro: 'bg-hundido text-tenue',
  info: 'bg-marca-suave text-marca-texto',
  exito: 'bg-exito-suave text-exito',
  aviso: 'bg-aviso-suave text-aviso',
  peligro: 'bg-peligro-suave text-peligro',
}

export function tonoOperativo(estado: Activo['estadoOperativo']): Tono {
  if (estado === 'operativo') return 'exito'
  if (estado === 'fuera de servicio' || estado === 'no localizado') return 'peligro'
  if (estado === 'en mantenimiento' || estado === 'en reparación') return 'info'
  return 'aviso'
}
