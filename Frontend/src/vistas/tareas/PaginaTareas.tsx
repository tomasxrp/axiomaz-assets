import { useState } from 'react'
import { mensajeError, usarAlertas, usarRegistros } from '../../aplicacion/consultas'
import { ListaAlertas } from '../../componentes/ListaAlertas'
import { Cargando, EncabezadoPagina, EstadoVacio, MensajeError, Segmentos } from '../../componentes/ui'

export function PaginaTareas() {
  const alertas = usarAlertas()
  const consulta = usarRegistros()
  const mias = alertas.filter((alerta) => alerta.mia)
  const [vista, establecerVista] = useState<'mias' | 'todas'>('mias')
  const visibles = vista === 'mias' ? mias : alertas

  return (
    <div className="space-y-5">
      <EncabezadoPagina titulo="Tareas" descripcion="Lo vencido va primero." />
      <Segmentos etiqueta="Qué tareas mostrar" valor={vista} alCambiar={establecerVista} opciones={[{ valor: 'mias', texto: 'Puedo resolver', cantidad: mias.length }, { valor: 'todas', texto: 'Todas las alertas', cantidad: alertas.length }]} />
      {consulta.isPending ? <Cargando /> : consulta.isError ? <MensajeError reintentar={() => void consulta.refetch()}>{mensajeError(consulta.error)}</MensajeError>
        : visibles.length ? <ListaAlertas alertas={visibles} /> : <EstadoVacio titulo="Todo al día">No tienes nada pendiente en la sede elegida.</EstadoVacio>}
    </div>
  )
}
