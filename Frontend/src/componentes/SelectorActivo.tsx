import { useDeferredValue, useId, useState } from 'react'
import { ScanLine, X } from 'lucide-react'
import type { Activo } from '../api/contratos/esquemas'
import { usarActivos, usarSedes, usarUbicaciones } from '../aplicacion/consultas'
import { buscarPorCodigo, fueraDeInventario, lugar } from '../dominio/catalogo'
import { coincide } from '../lib/formato'
import { LectorCodigo } from './LectorCodigo'
import { Buscador, BotonIcono } from './ui'

/** Busca un activo por texto o cámara. */
export function SelectorActivo({ valor, alCambiar, error, etiqueta = 'Activo', filtro }: { valor: string | null; alCambiar: (id: string | null) => void; error?: string; etiqueta?: string; filtro?: (activo: Activo) => boolean }) {
  const { activos, todos } = usarActivos()
  const { sedes } = usarSedes()
  const { ubicaciones } = usarUbicaciones()
  const [texto, establecerTexto] = useState('')
  const [escaneando, establecerEscaneando] = useState(false)
  const [noEncontrado, establecerNoEncontrado] = useState('')
  const busqueda = useDeferredValue(texto)
  const id = useId()
  const elegido = todos.find((activo) => activo.id === valor)
  const resultados = activos.filter((activo) => !fueraDeInventario(activo) && (filtro?.(activo) ?? true) && coincide(busqueda, activo.nombre, activo.codigo, activo.codigoCliente, activo.serie, activo.marca, activo.modelo, activo.custodio)).slice(0, 5)

  if (elegido) {
    return (
      <div>
        <p className="mb-1.5 text-sm font-medium">{etiqueta}</p>
        <div className="flex items-center gap-2 rounded-lg border border-control py-1 pl-3 pr-1">
          <div className="min-w-0 flex-1 text-sm"><p className="truncate font-medium">{elegido.nombre}</p><p className="truncate text-tenue">{elegido.codigo} · {lugar(elegido, sedes, ubicaciones)}</p></div>
          <BotonIcono icono={X} etiqueta="Cambiar activo" onClick={() => alCambiar(null)} />
        </div>
      </div>
    )
  }

  return (
    <div role="group" aria-labelledby={id}>
      <p id={id} className="mb-1.5 text-sm font-medium">{etiqueta}</p>
      <div className="flex gap-1">
        <Buscador valor={texto} alCambiar={establecerTexto} etiqueta="Buscar por nombre, código o serie" className="flex-1" />
        <BotonIcono icono={ScanLine} etiqueta="Escanear código" aria-pressed={escaneando} onClick={() => establecerEscaneando(!escaneando)} className="border border-control" />
      </div>
      {escaneando && (
        <div className="mt-3">
          <LectorCodigo alLeer={(codigo) => {
            const activo = buscarPorCodigo(codigo, todos)
            if (activo) { establecerEscaneando(false); establecerNoEncontrado(''); alCambiar(activo.id) } else establecerNoEncontrado(`No hay un activo con el código «${codigo}».`)
          }} />
          {noEncontrado && <p role="alert" className="mt-2 text-sm text-peligro">{noEncontrado}</p>}
        </div>
      )}
      <ul className="mt-2 divide-y divide-borde overflow-hidden rounded-lg border border-borde">
        {resultados.map((activo) => (
          <li key={activo.id}>
            <button type="button" onClick={() => alCambiar(activo.id)} className="block min-h-11 w-full px-3 py-2 text-left text-sm hover:bg-hundido">
              <span className="block truncate font-medium">{activo.nombre}</span>
              <span className="block truncate text-tenue">{activo.codigo} · {lugar(activo, sedes, ubicaciones)}</span>
            </button>
          </li>
        ))}
        {resultados.length === 0 && <li className="px-3 py-3 text-sm text-tenue">Ningún activo coincide.</li>}
      </ul>
      {error && <p role="alert" className="mt-1 text-sm text-peligro">{error}</p>}
    </div>
  )
}
