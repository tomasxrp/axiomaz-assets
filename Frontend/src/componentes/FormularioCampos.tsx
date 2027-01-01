import type { Campo } from '../dominio/modulos'
import { OpcionesUbicacion } from './OpcionesUbicacion'
import { CampoControl } from './ui'

type Datos = Record<string, string>

export function valoresIniciales(campos: Campo[], previos: Datos = {}) {
  return Object.fromEntries(campos.map((campo) => [campo.clave, previos[campo.clave] ?? campo.inicial?.() ?? '']))
}

export function FormularioCampos({ campos, datos, errores, alCambiar, sedeId, listas = {} }: { campos: Campo[]; datos: Datos; errores: Record<string, string>; alCambiar: (clave: string, valor: string) => void; sedeId?: string; listas?: Record<string, string[]> }) {
  return campos.filter((campo) => campo.visible?.(datos) ?? true).map((campo) => {
    const valor = datos[campo.clave] ?? ''
    const comun = { value: valor, name: campo.clave, onChange: (evento: { target: { value: string } }) => alCambiar(campo.clave, evento.target.value) }

    if (campo.tipo === 'casilla') {
      return <label key={campo.clave} className="flex min-h-11 items-center gap-3 text-sm"><input type="checkbox" checked={valor === 'Sí'} onChange={(evento) => alCambiar(campo.clave, evento.target.checked ? 'Sí' : '')} className="h-5 w-5 shrink-0 accent-[rgb(var(--marca))]" />{campo.etiqueta}</label>
    }
    if (campo.tipo === 'checklist') {
      const tareas = listas[campo.clave] ?? []
      const hechas = valor.split('\n').filter(Boolean)
      if (!tareas.length) return null
      return (
        <fieldset key={campo.clave}>
          <legend className="mb-1 text-sm font-medium">{campo.etiqueta}</legend>
          {tareas.map((tarea) => <label key={tarea} className="flex min-h-11 items-center gap-3 text-sm"><input type="checkbox" checked={hechas.includes(tarea)} onChange={(evento) => alCambiar(campo.clave, tareas.filter((item) => (item === tarea ? evento.target.checked : hechas.includes(item))).join('\n'))} className="h-5 w-5 shrink-0 accent-[rgb(var(--marca))]" />{tarea}</label>)}
        </fieldset>
      )
    }

    const control = campo.tipo === 'area' ? <textarea rows={3} {...comun} />
      : campo.tipo === 'seleccion' ? <select {...comun}><option value="" disabled={campo.obligatorio}>Selecciona</option>{campo.opciones?.map((opcion) => <option key={opcion}>{opcion}</option>)}</select>
        : campo.tipo === 'ubicacion' ? <select {...comun}><option value="">{campo.obligatorio ? 'Selecciona' : 'Toda la sede'}</option><OpcionesUbicacion sedeId={sedeId} /></select>
          : campo.tipo === 'fecha' ? <input type="date" {...comun} />
            : campo.tipo === 'numero' || campo.tipo === 'dinero' ? <input inputMode="numeric" autoComplete="off" {...comun} />
              : <input type="text" {...comun} />
    return <CampoControl key={campo.clave} etiqueta={campo.etiqueta} ayuda={campo.ayuda ?? (campo.tipo === 'dinero' ? 'En pesos, sin puntos.' : undefined)} error={errores[campo.clave]} opcional={!campo.obligatorio}>{control}</CampoControl>
  })
}
