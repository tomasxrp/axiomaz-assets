import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Building, DoorOpen, Layers, Pencil, Plus } from 'lucide-react'
import type { Sede, Ubicacion } from '../../api/contratos/esquemas'
import { mensajeError, usarAccion, usarActivos, usarSedes, usarSesion, usarUbicaciones } from '../../aplicacion/consultas'
import { usarApi } from '../../aplicacion/proveedores/ProveedorApi'
import { Dialogo } from '../../componentes/Dialogo'
import { Boton, BotonIcono, CampoControl, Cargando, EncabezadoPagina, EstadoVacio, MensajeError } from '../../componentes/ui'
import { descendientes, fueraDeInventario } from '../../dominio/catalogo'
import { plural } from '../../lib/formato'

const ICONO = { edificio: Building, piso: Layers, sala: DoorOpen }
const HIJOS: Record<string, Ubicacion['tipo'][]> = { sede: ['edificio', 'piso', 'sala'], edificio: ['piso', 'sala'], piso: ['sala'], sala: [] }
const NOMBRE_TIPO = { edificio: 'Edificio o pabellón', piso: 'Piso o sector', sala: 'Sala, oficina o laboratorio' }

type Edicion = { sede: Sede; padre: Ubicacion | null; actual?: Ubicacion }

export function PaginaUbicaciones() {
  const { sedes, sedeId, isPending } = usarSedes()
  const { ubicaciones, isPending: cargando, isError, error, refetch } = usarUbicaciones()
  const { todos } = usarActivos()
  const { puede } = usarSesion()
  const [edicion, establecerEdicion] = useState<Edicion | null>(null)
  const vigentes = todos.filter((activo) => !fueraDeInventario(activo))
  const editable = puede('operar')

  function dibujarRama({ sede, padreId }: { sede: Sede; padreId: string | null }) {
    const ramas = ubicaciones.filter((ubicacion) => ubicacion.sedeId === sede.id && ubicacion.padreId === padreId).sort((a, b) => a.nombre.localeCompare(b.nombre, 'es', { numeric: true }))
    if (!ramas.length) return null
    return (
      <ul className={padreId ? 'ml-4 border-l border-borde pl-2 sm:ml-5 sm:pl-4' : ''}>
        {ramas.map((ubicacion) => {
          const Icono = ICONO[ubicacion.tipo]
          const lugares = descendientes(ubicacion.id, ubicaciones)
          const cantidad = vigentes.filter((activo) => lugares.has(activo.ubicacionId ?? '')).length
          return (
            <li key={ubicacion.id}>
              <div className="flex items-center">
                <Link to={`/activos?ubicacion=${ubicacion.id}`} className="flex min-h-11 min-w-0 flex-1 items-center gap-2.5 rounded-lg px-2 text-sm hover:bg-hundido"><Icono size={17} className="shrink-0 text-tenue" aria-hidden /><span className="min-w-0 flex-1 py-1.5 font-medium">{ubicacion.nombre}</span><span className="shrink-0 tabular-nums text-tenue">{cantidad}<span className="max-sm:sr-only"> {cantidad === 1 ? 'activo' : 'activos'}</span></span></Link>
                {editable && <BotonIcono icono={Pencil} etiqueta={`Renombrar ${ubicacion.nombre}`} onClick={() => establecerEdicion({ sede, padre: null, actual: ubicacion })} />}
                {editable && (HIJOS[ubicacion.tipo].length ? <BotonIcono icono={Plus} etiqueta={`Agregar dentro de ${ubicacion.nombre}`} onClick={() => establecerEdicion({ sede, padre: ubicacion })} /> : <span className="w-11" />)}
              </div>
              {dibujarRama({ sede, padreId: ubicacion.id })}
            </li>
          )
        })}
      </ul>
    )
  }

  return (
    <div className="space-y-5">
      <EncabezadoPagina titulo="Ubicaciones" descripcion="Toca una ubicación para ver sus activos." />
      {(isPending || cargando) && <Cargando />}
      {isError && <MensajeError reintentar={() => void refetch()}>{mensajeError(error)}</MensajeError>}
      <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-2">
        {!cargando && sedes.filter((sede) => !sedeId || sede.id === sedeId).map((sede) => {
          const sinLugar = vigentes.filter((activo) => activo.sedeId === sede.id && !activo.ubicacionId).length
          return (
            <section key={sede.id} className="panel p-4" aria-label={sede.nombre}>
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2 px-2">
                <div><h2 className="text-lg font-semibold">{sede.nombre}</h2><p className="text-sm text-tenue">{plural(vigentes.filter((activo) => activo.sedeId === sede.id).length, 'activo', 'activos')}{sinLugar > 0 && `, ${sinLugar} sin ubicación`}</p></div>
                {editable && <Boton icono={Plus} onClick={() => establecerEdicion({ sede, padre: null })}>Agregar</Boton>}
              </div>
              {dibujarRama({ sede, padreId: null }) ?? <EstadoVacio titulo="Sede sin ubicaciones">Agrega el primer edificio, piso o sala.</EstadoVacio>}
            </section>
          )
        })}
      </div>
      {edicion && <EditarUbicacion {...edicion} alCerrar={() => establecerEdicion(null)} />}
    </div>
  )
}

function EditarUbicacion({ sede, padre, actual, alCerrar }: Edicion & { alCerrar: () => void }) {
  const api = usarApi()
  const tipos = HIJOS[padre?.tipo ?? 'sede']
  const [nombre, establecerNombre] = useState(actual?.nombre ?? '')
  const [tipo, establecerTipo] = useState(tipos[0])
  const guardar = usarAccion(() => (actual ? api.renombrarUbicacion(actual.id, nombre) : api.crearUbicacion({ sedeId: sede.id, padreId: padre?.id ?? null, tipo, nombre })), { errorEnPagina: true, exito: 'Ubicación guardada.', alTerminar: alCerrar })
  return (
    <Dialogo titulo={actual ? 'Renombrar ubicación' : 'Nueva ubicación'} descripcion={actual ? sede.nombre : `Dentro de ${padre?.nombre ?? sede.nombre}`} alCerrar={alCerrar} pie={<><Boton onClick={alCerrar}>Cancelar</Boton><Boton type="submit" form="ubicacion" variante="principal" cargando={guardar.isPending} disabled={!nombre.trim()}>Guardar</Boton></>}>
      <form id="ubicacion" className="space-y-4" onSubmit={(evento) => { evento.preventDefault(); guardar.mutate(undefined) }}>
        {!actual && tipos.length > 1 && <CampoControl etiqueta="Tipo"><select value={tipo} onChange={(evento) => establecerTipo(evento.target.value as Ubicacion['tipo'])}>{tipos.map((valor) => <option key={valor} value={valor}>{NOMBRE_TIPO[valor]}</option>)}</select></CampoControl>}
        <CampoControl etiqueta="Nombre"><input type="text" value={nombre} onChange={(evento) => establecerNombre(evento.target.value)} /></CampoControl>
        {guardar.isError && <MensajeError>{mensajeError(guardar.error)}</MensajeError>}
      </form>
    </Dialogo>
  )
}
