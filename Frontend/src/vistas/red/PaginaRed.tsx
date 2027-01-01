import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import type { Detectado } from '../../api/contratos/esquemas'
import type { DecisionDetectado } from '../../api/ApiCliente'
import { mensajeError, usarAccion, usarActivos, usarSedes, usarSesion, usarUbicaciones } from '../../aplicacion/consultas'
import { usarApi } from '../../aplicacion/proveedores/ProveedorApi'
import { Dialogo } from '../../componentes/Dialogo'
import { SelectorActivo } from '../../componentes/SelectorActivo'
import { tonoOperativo } from '../../componentes/estilos'
import { Boton, CampoControl, Cargando, EncabezadoPagina, EstadoVacio, Insignia, MensajeError, Segmentos } from '../../componentes/ui'
import { fueraDeInventario, lugar } from '../../dominio/catalogo'
import { mostrarFechaHora } from '../../lib/fechas'
import { normalizar } from '../../lib/formato'

const DECISIONES = { vincular: 'Es un activo existente', crear: 'Es un equipo nuevo', descartar: 'No corresponde' }

export function PaginaRed() {
  const api = usarApi()
  const { activos } = usarActivos()
  const { sedes, sedeId } = usarSedes()
  const { ubicaciones } = usarUbicaciones()
  const { puede } = usarSesion()
  const consulta = useQuery({ queryKey: ['detectados'], queryFn: () => api.listarDetectados() })
  const [vista, establecerVista] = useState<'equipos' | 'detectados'>('equipos')
  const [abierto, establecerAbierto] = useState<Detectado | null>(null)
  const detectados = (consulta.data ?? []).filter((equipo) => !sedeId || equipo.sedeId === sedeId)
  const equipos = activos.filter((activo) => !fueraDeInventario(activo) && (activo.categoria === 'Redes' || activo.atributos.ip)).sort((a, b) => (a.atributos.ip ?? '').localeCompare(b.atributos.ip ?? '', 'es', { numeric: true }))

  return (
    <div className="space-y-5">
      <EncabezadoPagina titulo="Red e infraestructura" descripcion="Equipos con dirección de red y lo que detectan los agentes." />
      <Segmentos etiqueta="Sección" valor={vista} alCambiar={establecerVista} opciones={[{ valor: 'equipos', texto: 'Equipos en red', cantidad: equipos.length }, { valor: 'detectados', texto: 'Por conciliar', cantidad: detectados.filter((equipo) => equipo.estado === 'pendiente').length }]} />
      {vista === 'equipos' ? (equipos.length ? (
        <ul className="panel divide-y divide-borde overflow-hidden">
          {equipos.map((activo) => (
            <li key={activo.id}><Link to={`/activos/${activo.id}`} className="block px-4 py-3 text-sm hover:bg-hundido md:grid md:grid-cols-[minmax(0,1.3fr)_9rem_minmax(0,1fr)_10rem] md:items-center md:gap-4">
              <span className="block min-w-0"><span className="block font-medium">{activo.nombre}</span><span className="block truncate text-tenue">{lugar(activo, sedes, ubicaciones)}</span></span>
              <span className="block tabular-nums">{activo.atributos.ip || <span className="text-tenue">IP pendiente</span>}</span>
              <span className="block text-tenue">{activo.atributos.conectadoA && `Conectado a ${activo.atributos.conectadoA}`}</span>
              <span className="mt-1.5 block md:mt-0"><Insignia tono={tonoOperativo(activo.estadoOperativo)}>{activo.estadoOperativo}</Insignia></span>
            </Link></li>
          ))}
        </ul>
      ) : <EstadoVacio titulo="Sin equipos en red">Registra la dirección IP en los datos técnicos de cada ficha.</EstadoVacio>)
        : consulta.isPending ? <Cargando /> : consulta.isError ? <MensajeError reintentar={() => void consulta.refetch()}>{mensajeError(consulta.error)}</MensajeError> : detectados.length ? (
          <ul className="panel divide-y divide-borde">
            {[...detectados].sort((a, b) => Number(b.estado === 'pendiente') - Number(a.estado === 'pendiente')).map((equipo) => (
              <li key={equipo.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 text-sm">
                <span className="min-w-[13rem] flex-1"><span className="block font-medium">{equipo.nombre}</span><span className="block text-tenue">{equipo.ip} · {equipo.mac}</span><span className="block text-tenue">{equipo.sistema} · visto el {mostrarFechaHora(equipo.vistoEn)}</span>{equipo.motivo && <span className="block text-tenue">Motivo: {equipo.motivo}</span>}</span>
                {equipo.estado === 'pendiente' ? (puede('importar') ? <Boton onClick={() => establecerAbierto(equipo)} className="max-sm:w-full">Conciliar</Boton> : <Insignia tono="aviso">Pendiente</Insignia>) : equipo.activoId ? <Link to={`/activos/${equipo.activoId}`} className="inline-flex min-h-11 items-center font-medium text-marca-texto hover:underline">Ver activo vinculado</Link> : <Insignia>Descartado</Insignia>}
              </li>
            ))}
          </ul>
        ) : <EstadoVacio titulo="Nada detectado">Cuando los agentes de red estén activos, lo que encuentren aparecerá aquí.</EstadoVacio>}
      {abierto && <Conciliar equipo={abierto} alCerrar={() => establecerAbierto(null)} />}
    </div>
  )
}

function Conciliar({ equipo, alCerrar }: { equipo: Detectado; alCerrar: () => void }) {
  const api = usarApi()
  const { todos } = usarActivos()
  const sugerido = todos.find((activo) => activo.atributos.ip === equipo.ip || (activo.atributos.mac && normalizar(activo.atributos.mac) === normalizar(equipo.mac)))
  const [decision, establecerDecision] = useState<keyof typeof DECISIONES>(sugerido ? 'vincular' : 'crear')
  const [activoId, establecerActivoId] = useState<string | null>(sugerido?.id ?? null)
  const [motivo, establecerMotivo] = useState('')
  const resolver = usarAccion((elegida: DecisionDetectado) => api.resolverDetectado(equipo.id, elegida), { errorEnPagina: true, exito: `${equipo.nombre} conciliado.`, alTerminar: alCerrar })
  const listo = decision === 'crear' || (decision === 'vincular' ? activoId : motivo.trim())
  return (
    <Dialogo titulo={`Conciliar ${equipo.nombre}`} descripcion={`${equipo.ip} · ${equipo.sistema}`} alCerrar={alCerrar}
      pie={<><Boton onClick={alCerrar}>Cancelar</Boton><Boton variante="principal" disabled={!listo} cargando={resolver.isPending} onClick={() => resolver.mutate(decision === 'crear' ? { decision } : decision === 'vincular' ? { decision, activoId: activoId ?? '' } : { decision, motivo })}>Conciliar</Boton></>}>
      <div className="space-y-4">
        <fieldset><legend className="mb-1 text-sm font-medium">¿Qué es este equipo?</legend>{(Object.keys(DECISIONES) as (keyof typeof DECISIONES)[]).map((clave) => <label key={clave} className="flex min-h-11 items-center gap-3 text-sm"><input type="radio" name="decision" checked={decision === clave} onChange={() => establecerDecision(clave)} className="h-5 w-5 accent-[rgb(var(--marca))]" />{DECISIONES[clave]}</label>)}</fieldset>
        {decision === 'vincular' && <SelectorActivo valor={activoId} alCambiar={establecerActivoId} />}
        {decision === 'vincular' && sugerido?.id === activoId && sugerido && <p className="text-sm text-tenue">Sugerido porque tiene la misma dirección de red.</p>}
        {decision === 'crear' && <p className="text-sm text-tenue">Se creará una ficha con los datos detectados. La serie, la marca y la ubicación quedarán pendientes.</p>}
        {decision === 'descartar' && <CampoControl etiqueta="Motivo"><textarea rows={2} value={motivo} onChange={(evento) => establecerMotivo(evento.target.value)} /></CampoControl>}
        {resolver.isError && <MensajeError>{mensajeError(resolver.error)}</MensajeError>}
      </div>
    </Dialogo>
  )
}
