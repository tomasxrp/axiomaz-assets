import { useDeferredValue, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { Printer } from 'lucide-react'
import { mensajeError, usarActivos, usarEventos, usarSedes, usarUbicaciones } from '../../aplicacion/consultas'
import { DialogoEtiquetas } from '../../componentes/DialogoEtiquetas'
import { OpcionesUbicacion } from '../../componentes/OpcionesUbicacion'
import { Boton, Buscador, Cargando, EncabezadoPagina, EstadoVacio, MensajeError } from '../../componentes/ui'
import { descendientes, fueraDeInventario, lugar } from '../../dominio/catalogo'
import { coincide, plural } from '../../lib/formato'

export function PaginaEtiquetas() {
  const consulta = usarActivos()
  const { eventos } = usarEventos()
  const { sedes, sedeId } = usarSedes()
  const { ubicaciones } = usarUbicaciones()
  const estado = useLocation().state as { ids?: string[] } | null
  const [elegidos, establecerElegidos] = useState(() => new Set(estado?.ids ?? []))
  const [texto, establecerTexto] = useState('')
  const [ubicacion, establecerUbicacion] = useState('')
  const [soloNuevas, establecerSoloNuevas] = useState(false)
  const [abierto, establecerAbierto] = useState(false)
  const busqueda = useDeferredValue(texto)
  const impresas = new Set(eventos.filter((evento) => /etiqueta$/.test(evento.accion)).map((evento) => evento.entidadId))
  const lugares = ubicacion ? descendientes(ubicacion, ubicaciones) : null
  const visibles = consulta.activos.filter((activo) => !fueraDeInventario(activo) && (!lugares || lugares.has(activo.ubicacionId ?? '')) && (!soloNuevas || !impresas.has(activo.id)) && coincide(busqueda, activo.nombre, activo.codigo, activo.serie))
  const paraImprimir = consulta.activos.filter((activo) => elegidos.has(activo.id))
  const todosElegidos = visibles.length > 0 && visibles.every((activo) => elegidos.has(activo.id))

  function alternar(ids: string[], marcar: boolean) {
    establecerElegidos((actuales) => {
      const siguientes = new Set(actuales)
      ids.forEach((id) => (marcar ? siguientes.add(id) : siguientes.delete(id)))
      return siguientes
    })
  }

  return (
    <div className="space-y-5">
      <EncabezadoPagina titulo="Etiquetas" descripcion="Elige los activos e imprime sus códigos QR y de barras." />
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <Buscador valor={texto} alCambiar={establecerTexto} etiqueta="Nombre, código o serie" />
        <select aria-label="Ubicación" value={ubicacion} onChange={(evento) => establecerUbicacion(evento.target.value)} className="control"><option value="">Todas las ubicaciones</option><OpcionesUbicacion sedeId={sedeId} /></select>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-x-6">
        <label className="flex min-h-11 items-center gap-3 text-sm font-medium"><input type="checkbox" checked={todosElegidos} onChange={() => alternar(visibles.map((activo) => activo.id), !todosElegidos)} className="h-5 w-5 accent-[rgb(var(--marca))]" />Elegir los {visibles.length} de la lista</label>
        <label className="flex min-h-11 items-center gap-3 text-sm"><input type="checkbox" checked={soloNuevas} onChange={(evento) => establecerSoloNuevas(evento.target.checked)} className="h-5 w-5 accent-[rgb(var(--marca))]" />Solo sin etiqueta impresa</label>
      </div>
      {consulta.isPending ? <Cargando /> : consulta.isError ? <MensajeError reintentar={() => void consulta.refetch()}>{mensajeError(consulta.error)}</MensajeError> : visibles.length === 0 ? <EstadoVacio titulo="Ningún activo coincide" /> : (
        <ul className="panel divide-y divide-borde overflow-hidden">
          {visibles.map((activo) => (
            <li key={activo.id}><label className="flex min-h-16 cursor-pointer items-center gap-4 px-4 py-2 text-sm hover:bg-hundido">
              <input type="checkbox" checked={elegidos.has(activo.id)} onChange={(evento) => alternar([activo.id], evento.target.checked)} className="h-5 w-5 shrink-0 accent-[rgb(var(--marca))]" />
              <span className="min-w-0 flex-1"><span className="block truncate font-medium">{activo.nombre}</span><span className="block truncate text-tenue">{activo.codigo} · {lugar(activo, sedes, ubicaciones)}</span></span>
              {impresas.has(activo.id) && <span className="shrink-0 text-tenue">Impresa</span>}
            </label></li>
          ))}
        </ul>
      )}
      {paraImprimir.length > 0 && (
        <div className="panel sticky z-10 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] flex items-center justify-between gap-3 p-3 pl-4 shadow-flotante lg:bottom-4">
          <p className="text-sm font-medium">{plural(paraImprimir.length, 'elegida', 'elegidas')}</p>
          <div className="flex gap-2"><Boton variante="texto" onClick={() => establecerElegidos(new Set())}>Quitar</Boton><Boton variante="principal" icono={Printer} onClick={() => establecerAbierto(true)}>Imprimir</Boton></div>
        </div>
      )}
      {abierto && <DialogoEtiquetas activos={paraImprimir} alCerrar={() => establecerAbierto(false)} />}
    </div>
  )
}
