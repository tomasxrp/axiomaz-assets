import { useDeferredValue, useState } from 'react'
import { mensajeError, usarEventos, usarSedes } from '../../aplicacion/consultas'
import { HistorialEventos } from '../../componentes/HistorialEventos'
import { Boton, Buscador, Cargando, EncabezadoPagina, MensajeError } from '../../componentes/ui'
import { coincide } from '../../lib/formato'

export function PaginaBitacora() {
  const consulta = usarEventos()
  const { sedeId } = usarSedes()
  const [texto, establecerTexto] = useState('')
  const [persona, establecerPersona] = useState('')
  const [cantidad, establecerCantidad] = useState(50)
  const busqueda = useDeferredValue(texto)
  const personas = [...new Set(consulta.eventos.map((evento) => evento.usuario))].sort()
  const filtrados = consulta.eventos.filter((evento) => (!sedeId || evento.sedeId === sedeId) && (!persona || evento.usuario === persona) && coincide(busqueda, evento.accion, evento.referencia, evento.motivo))
  return (
    <div className="space-y-5">
      <EncabezadoPagina titulo="Bitácora" descripcion="Cada cambio con su autor, fecha y motivo. No se puede modificar." />
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-[minmax(0,1fr)_16rem]">
        <Buscador valor={texto} alCambiar={establecerTexto} etiqueta="Acción, folio o activo" />
        <select aria-label="Persona" value={persona} onChange={(evento) => establecerPersona(evento.target.value)} className="control"><option value="">Todas las personas</option>{personas.map((nombre) => <option key={nombre}>{nombre}</option>)}</select>
      </div>
      {consulta.isPending ? <Cargando /> : consulta.isError ? <MensajeError reintentar={() => void consulta.refetch()}>{mensajeError(consulta.error)}</MensajeError> : <HistorialEventos conReferencia eventos={filtrados.slice(0, cantidad)} />}
      {filtrados.length > cantidad && <div className="text-center"><Boton onClick={() => establecerCantidad(cantidad + 50)}>Mostrar más</Boton></div>}
    </div>
  )
}
