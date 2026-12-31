import { useDeferredValue, useEffect, useState } from 'react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { ChevronRight, SlidersHorizontal, Tags } from 'lucide-react'
import { ESTADOS_OPERATIVOS, VERIFICACIONES, type Activo } from '../../api/contratos/esquemas'
import { mensajeError, usarActivos, usarSedes, usarSesion, usarUbicaciones } from '../../aplicacion/consultas'
import { Boton, Buscador, CampoControl, Cargando, EncabezadoPagina, EstadoVacio, Insignia, MensajeError, Segmentos } from '../../componentes/ui'
import { claseBoton, tonoOperativo } from '../../componentes/estilos'
import { OpcionesUbicacion } from '../../componentes/OpcionesUbicacion'
import { camposPendientes, CATEGORIAS, descendientes, fueraDeInventario, lugar } from '../../dominio/catalogo'
import { coincide, mayuscula, plural } from '../../lib/formato'

const POR_PAGINA = 25

const SITUACION: Record<string, { texto: string; incluye: (activo: Activo) => boolean }> = {
  todos: { texto: 'Todos', incluye: (activo) => !fueraDeInventario(activo) },
  operativos: { texto: 'Operativos', incluye: (activo) => !fueraDeInventario(activo) && tonoOperativo(activo.estadoOperativo) === 'exito' },
  observados: { texto: 'Con observaciones', incluye: (activo) => !fueraDeInventario(activo) && tonoOperativo(activo.estadoOperativo) === 'aviso' },
  intervencion: { texto: 'En intervención', incluye: (activo) => !fueraDeInventario(activo) && tonoOperativo(activo.estadoOperativo) === 'info' },
  detenidos: { texto: 'Fuera de servicio', incluye: (activo) => !fueraDeInventario(activo) && tonoOperativo(activo.estadoOperativo) === 'peligro' },
  pendientes: { texto: 'Datos pendientes', incluye: (activo) => !fueraDeInventario(activo) && camposPendientes(activo).length > 0 },
  'sin-verificar': { texto: 'Sin verificar', incluye: (activo) => !fueraDeInventario(activo) && activo.verificacion !== 'verificado' },
  baja: { texto: 'Candidatos a baja', incluye: (activo) => ['propuesto para baja', 'baja autorizada'].includes(activo.estadoPatrimonial) },
  retirados: { texto: 'Dados de baja', incluye: fueraDeInventario },
}

export function PaginaActivos() {
  const consulta = usarActivos()
  const { sedes, sedeId } = usarSedes()
  const { ubicaciones } = usarUbicaciones()
  const { puede } = usarSesion()
  const navegar = useNavigate()
  const [parametros, establecerParametros] = useSearchParams()
  const leer = (clave: string) => parametros.get(clave) ?? ''
  const [texto, establecerTexto] = useState(leer('q'))
  const [cantidad, establecerCantidad] = useState(POR_PAGINA)
  const [filtrosAbiertos, establecerFiltrosAbiertos] = useState(false)
  const busqueda = useDeferredValue(texto)

  // Los filtros viven en la dirección: se conservan al volver y se pueden compartir.
  function filtrar(clave: string, valor: string) {
    establecerCantidad(POR_PAGINA)
    establecerParametros((actuales) => {
      const siguientes = new URLSearchParams(actuales)
      if (valor) siguientes.set(clave, valor)
      else siguientes.delete(clave)
      return siguientes
    }, { replace: true })
  }

  useEffect(() => {
    const espera = window.setTimeout(() => {
      establecerParametros((actuales) => {
        if ((actuales.get('q') ?? '') === texto) return actuales
        const siguientes = new URLSearchParams(actuales)
        if (texto) siguientes.set('q', texto)
        else siguientes.delete('q')
        return siguientes
      }, { replace: true })
    }, 300)
    return () => window.clearTimeout(espera)
  }, [texto, establecerParametros])

  const antiguo = leer('activo')
  if (antiguo) return <Navigate to={`/activos/${antiguo}`} replace />

  const situacion = leer('situacion') in SITUACION ? leer('situacion') : 'todos'
  const ubicacion = leer('ubicacion')
  const lugares = ubicacion ? descendientes(ubicacion, ubicaciones) : null
  const base = consulta.activos.filter((activo) =>
    (!leer('categoria') || activo.categoria === leer('categoria'))
    && (!leer('estado') || activo.estadoOperativo === leer('estado'))
    && (!leer('verificacion') || activo.verificacion === leer('verificacion'))
    && (!lugares || lugares.has(activo.ubicacionId ?? ''))
    && coincide(busqueda, activo.nombre, activo.codigo, activo.codigoCliente, activo.serie, activo.marca, activo.modelo, activo.custodio, lugar(activo, sedes, ubicaciones)))
  const filtrados = base.filter(SITUACION[situacion].incluye)
  const visibles = filtrados.slice(0, cantidad)
  const activosFiltro = ['categoria', 'estado', 'verificacion', 'ubicacion'].filter((clave) => leer(clave)).length

  function limpiar() {
    establecerTexto('')
    establecerParametros({}, { replace: true })
  }

  return (
    <div className="space-y-5">
      <EncabezadoPagina titulo="Activos" descripcion={consulta.data && plural(filtrados.length, 'activo', 'activos')} acciones={filtrados.length > 0 && <Boton icono={Tags} onClick={() => navegar('/etiquetas', { state: { ids: filtrados.map((activo) => activo.id) } })}>Etiquetar {filtrados.length}</Boton>} />

      <div className="space-y-3">
        <div className="flex gap-2">
          <Buscador valor={texto} alCambiar={(valor) => { establecerTexto(valor); establecerCantidad(POR_PAGINA) }} etiqueta="Nombre, código, serie, custodio o sala" className="flex-1" />
          <Boton icono={SlidersHorizontal} aria-expanded={filtrosAbiertos} onClick={() => establecerFiltrosAbiertos(!filtrosAbiertos)}><span className="max-sm:sr-only">Filtros</span>{activosFiltro > 0 && <span className="tabular-nums">{activosFiltro}</span>}</Boton>
        </div>
        {filtrosAbiertos && (
          <section aria-label="Filtros" className="panel grid grid-cols-1 gap-4 p-4 sm:grid-cols-2 lg:grid-cols-4">
            <CampoControl etiqueta="Categoría"><select value={leer('categoria')} onChange={(evento) => filtrar('categoria', evento.target.value)}><option value="">Todas</option>{CATEGORIAS.map((categoria) => <option key={categoria.nombre}>{categoria.nombre}</option>)}</select></CampoControl>
            <CampoControl etiqueta="Ubicación"><select value={ubicacion} onChange={(evento) => filtrar('ubicacion', evento.target.value)}><option value="">Todas</option><OpcionesUbicacion sedeId={sedeId} /></select></CampoControl>
            <CampoControl etiqueta="Estado operativo"><select value={leer('estado')} onChange={(evento) => filtrar('estado', evento.target.value)}><option value="">Todos</option>{ESTADOS_OPERATIVOS.map((estado) => <option key={estado} value={estado}>{mayuscula(estado)}</option>)}</select></CampoControl>
            <CampoControl etiqueta="Verificación"><select value={leer('verificacion')} onChange={(evento) => filtrar('verificacion', evento.target.value)}><option value="">Todas</option>{VERIFICACIONES.map((valor) => <option key={valor} value={valor}>{mayuscula(valor)}</option>)}</select></CampoControl>
          </section>
        )}
        <Segmentos etiqueta="Situación" valor={situacion} alCambiar={(valor) => filtrar('situacion', valor === 'todos' ? '' : valor)} opciones={Object.entries(SITUACION).map(([valor, { texto: nombre, incluye }]) => ({ valor, texto: nombre, cantidad: base.filter(incluye).length })).filter((opcion) => opcion.cantidad > 0 || opcion.valor === situacion || opcion.valor === 'todos')} />
      </div>

      {consulta.isPending && <Cargando filas={6} />}
      {consulta.isError && <MensajeError reintentar={() => void consulta.refetch()}>{mensajeError(consulta.error)}</MensajeError>}
      {consulta.data && filtrados.length === 0 && (
        <EstadoVacio titulo="Ningún activo coincide" accion={busqueda || activosFiltro || situacion !== 'todos' ? <Boton onClick={limpiar}>Quitar filtros</Boton> : puede('activos.crear') && <Link to="/activos/nuevo" className={claseBoton('principal')}>Registrar el primero</Link>}>Revisa la búsqueda, los filtros o la sede elegida arriba.</EstadoVacio>
      )}

      {visibles.length > 0 && (
        <>
          <ul className="panel divide-y divide-borde overflow-hidden md:hidden">
            {visibles.map((activo) => (
              <li key={activo.id}>
                <Link to={`/activos/${activo.id}`} className="flex items-center gap-3 px-4 py-3 active:bg-hundido focus-visible:-outline-offset-2">
                  <span className="min-w-0 flex-1 text-sm">
                    <span className="block font-medium">{activo.nombre}</span>
                    <span className="block truncate text-tenue">{activo.codigo} · {activo.marca || 'Marca pendiente'}</span>
                    <span className="block truncate text-tenue">{lugar(activo, sedes, ubicaciones)}</span>
                    <span className="mt-1.5 flex"><Insignia tono={tonoOperativo(activo.estadoOperativo)}>{activo.estadoOperativo}</Insignia></span>
                  </span>
                  <ChevronRight size={18} className="shrink-0 text-tenue" aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
          <div className="panel hidden overflow-x-auto md:block">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-borde text-tenue"><tr>{['Activo', 'Marca y modelo', 'Ubicación', 'Custodio', 'Estado'].map((columna, indice) => <th key={columna} scope="col" className={`px-4 py-3 font-medium ${indice === 1 || indice === 3 ? 'hidden xl:table-cell' : ''}`}>{columna}</th>)}</tr></thead>
              <tbody className="divide-y divide-borde">
                {visibles.map((activo) => (
                  <tr key={activo.id} className="relative hover:bg-hundido">
                    <td className="px-4 py-3"><Link to={`/activos/${activo.id}`} className="font-medium after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:outline focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-marca-texto">{activo.nombre}</Link><p className="whitespace-nowrap text-tenue">{activo.codigo}</p></td>
                    <td className="hidden px-4 py-3 xl:table-cell">{activo.marca || <span className="text-tenue">Pendiente</span>}<p className="text-tenue">{activo.modelo}</p></td>
                    <td className="px-4 py-3">{lugar(activo, sedes, ubicaciones)}</td>
                    <td className="hidden px-4 py-3 xl:table-cell">{activo.custodio || <span className="text-tenue">Sin asignar</span>}</td>
                    <td className="px-4 py-3"><Insignia tono={tonoOperativo(activo.estadoOperativo)}>{activo.estadoOperativo}</Insignia></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {visibles.length < filtrados.length && <div className="text-center"><p className="mb-2 text-sm text-tenue">{visibles.length} de {filtrados.length}</p><Boton onClick={() => establecerCantidad(cantidad + POR_PAGINA)}>Mostrar más</Boton></div>}
        </>
      )}
    </div>
  )
}
