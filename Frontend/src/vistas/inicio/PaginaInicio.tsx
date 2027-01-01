import { Link } from 'react-router-dom'
import { ArrowLeftRight, CircleAlert, CircleCheck, CircleDot, ScanLine, TicketCheck, TriangleAlert, Wrench } from 'lucide-react'
import { mensajeError, usarActivos, usarAlertas, usarRegistros, usarSedes, usarSesion } from '../../aplicacion/consultas'
import { ListaAlertas } from '../../componentes/ListaAlertas'
import { Barra, Cargando, EncabezadoPagina, EstadoVacio, MensajeError } from '../../componentes/ui'
import { claseBoton, tonoOperativo } from '../../componentes/estilos'
import { CATEGORIAS, fueraDeInventario } from '../../dominio/catalogo'
import { numero, plural } from '../../lib/formato'

const SITUACIONES = [
  { tono: 'exito', nombre: 'Operativos', color: 'bg-exito', texto: 'text-exito', icono: CircleCheck, filtro: 'operativos' },
  { tono: 'aviso', nombre: 'Con observaciones', color: 'bg-aviso', texto: 'text-aviso', icono: TriangleAlert, filtro: 'observados' },
  { tono: 'info', nombre: 'En intervención', color: 'bg-marca-texto', texto: 'text-marca-texto', icono: Wrench, filtro: 'intervencion' },
  { tono: 'peligro', nombre: 'Fuera de servicio', color: 'bg-peligro', texto: 'text-peligro', icono: CircleAlert, filtro: 'detenidos' },
] as const

export function PaginaInicio() {
  const consulta = usarActivos()
  const { registros } = usarRegistros()
  const { sedes, sedeId } = usarSedes()
  const { usuario, puede } = usarSesion()
  const alertas = usarAlertas()
  const activos = consulta.activos.filter((activo) => !fueraDeInventario(activo))
  const porSituacion = SITUACIONES.map((situacion) => ({ ...situacion, cantidad: activos.filter((activo) => tonoOperativo(activo.estadoOperativo) === situacion.tono).length }))
  const candidatos = activos.filter((activo) => ['propuesto para baja', 'baja autorizada'].includes(activo.estadoPatrimonial)).length
  const sinVerificar = activos.filter((activo) => activo.verificacion !== 'verificado').length
  const categorias = CATEGORIAS.map((categoria) => ({ nombre: categoria.nombre, cantidad: activos.filter((activo) => activo.categoria === categoria.nombre).length })).filter((categoria) => categoria.cantidad).sort((a, b) => b.cantidad - a.cantidad)
  const mayor = Math.max(1, ...categorias.map((categoria) => categoria.cantidad))
  const auditoria = registros.find((registro) => registro.modulo === 'auditorias' && registro.estado === 'Abierta')

  if (consulta.isPending) return <Cargando filas={5} />
  if (consulta.isError) return <MensajeError reintentar={() => void consulta.refetch()}>{mensajeError(consulta.error)}</MensajeError>

  return (
    <div className="space-y-6">
      <EncabezadoPagina titulo={`Hola, ${usuario?.nombre ?? ''}`} descripcion={sedeId ? sedes.find((sede) => sede.id === sedeId)?.nombre : sedes.length === 1 ? sedes[0].nombre : 'Resumen de todas tus sedes'} />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <section className="panel p-5" aria-labelledby="inventario">
          <div className="flex items-baseline justify-between gap-3">
            <h2 id="inventario" className="font-semibold">Estado del inventario</h2>
            <Link to="/activos" className="inline-flex min-h-11 items-center text-sm font-medium text-marca-texto hover:underline sm:min-h-0">Ver activos</Link>
          </div>
          <p className="mt-2"><span className="text-4xl font-semibold tracking-tight">{numero(activos.length)}</span> <span className="text-tenue">{activos.length === 1 ? 'activo registrado' : 'activos registrados'}</span></p>
          {activos.length > 0 && (
            <div className="mt-5 flex h-3 gap-0.5 overflow-hidden rounded" aria-hidden>
              {porSituacion.filter((situacion) => situacion.cantidad).map((situacion) => <div key={situacion.tono} title={`${situacion.nombre}: ${situacion.cantidad}`} className={situacion.color} style={{ flexGrow: situacion.cantidad }} />)}
            </div>
          )}
          <ul className="mt-3 grid grid-cols-1 gap-x-6 sm:grid-cols-2">
            {porSituacion.map(({ nombre, cantidad, icono: Icono, texto, filtro }) => (
              <li key={nombre}><Link to={`/activos?situacion=${filtro}`} className="flex min-h-11 items-center gap-2.5 text-sm hover:underline"><Icono size={17} className={texto} aria-hidden /><span className="flex-1">{nombre}</span><strong className="tabular-nums">{numero(cantidad)}</strong></Link></li>
            ))}
          </ul>
          <div className="mt-3 grid grid-cols-1 gap-x-6 border-t border-borde pt-2 text-sm sm:grid-cols-2">
            <Link to="/activos?situacion=baja" className="flex min-h-11 items-center justify-between hover:underline">Candidatos a baja <strong>{numero(candidatos)}</strong></Link>
            <Link to="/activos?situacion=sin-verificar" className="flex min-h-11 items-center justify-between hover:underline">Sin verificar en terreno <strong>{numero(sinVerificar)}</strong></Link>
          </div>
        </section>

        <section aria-labelledby="pendientes">
          <div className="flex items-baseline justify-between gap-3">
            <h2 id="pendientes" className="font-semibold">Requiere atención</h2>
            {alertas.length > 4 && <Link to="/tareas" className="inline-flex min-h-11 items-center text-sm font-medium text-marca-texto hover:underline sm:min-h-0">Ver las {alertas.length}</Link>}
          </div>
          <div className="mt-3">{alertas.length ? <ListaAlertas alertas={alertas.slice(0, 4)} /> : <EstadoVacio titulo="Todo al día">No hay plazos vencidos ni aprobaciones pendientes.</EstadoVacio>}</div>
        </section>
      </div>

      <section aria-label="Acciones frecuentes" className="grid grid-cols-2 gap-2 lg:grid-cols-4">
        <Link to="/escanear" className={claseBoton('secundario', 'min-h-12')}><ScanLine size={18} aria-hidden />Escanear</Link>
        {puede('tickets') && <Link to="/tickets?nuevo=1" className={claseBoton('secundario', 'min-h-12')}><TicketCheck size={18} aria-hidden />Crear ticket</Link>}
        {puede('operar') && <Link to="/movimientos?nuevo=1" className={claseBoton('secundario', 'min-h-12')}><ArrowLeftRight size={18} aria-hidden />Mover equipo</Link>}
        {puede('operar') && <Link to="/mantenciones?nuevo=1" className={claseBoton('secundario', 'min-h-12')}><Wrench size={18} aria-hidden />Mantención</Link>}
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <section className="panel p-5" aria-labelledby="categorias">
          <h2 id="categorias" className="font-semibold">Activos por categoría</h2>
          <ul className="mt-3">
            {categorias.map((categoria) => (
              <li key={categoria.nombre}>
                <Link to={`/activos?categoria=${encodeURIComponent(categoria.nombre)}`} title={`${categoria.nombre}: ${plural(categoria.cantidad, 'activo', 'activos')}`} className="-mx-2 grid min-h-11 grid-cols-[minmax(0,1fr)_2rem] items-center gap-x-3 rounded-lg px-2 py-1.5 text-sm hover:bg-hundido sm:grid-cols-[13rem_minmax(0,1fr)_2rem]">
                  <span className="truncate">{categoria.nombre}</span>
                  <span className="col-span-2 row-start-2 mt-1 sm:col-span-1 sm:col-start-2 sm:row-start-1 sm:mt-0"><span className="block h-2.5 rounded-r bg-marca-texto" style={{ width: `${(categoria.cantidad / mayor) * 100}%` }} /></span>
                  <strong className="text-right tabular-nums sm:col-start-3">{categoria.cantidad}</strong>
                </Link>
              </li>
            ))}
          </ul>
        </section>
        <section className="panel p-5" aria-labelledby="auditoria">
          <h2 id="auditoria" className="font-semibold">Auditoría en curso</h2>
          {auditoria?.conteo ? (() => {
            const contados = auditoria.conteo.esperados.filter((item) => item.resultado !== 'pendiente').length
            const total = auditoria.conteo.esperados.length
            return (
              <>
                <p className="mt-2 text-sm">{auditoria.titulo}</p>
                <p className="mb-2 mt-3 text-sm text-tenue">{contados} de {total} activos contados</p>
                <Barra porcentaje={(contados / total) * 100} etiqueta="Avance del conteo" />
                <Link to={`/auditorias?registro=${auditoria.id}`} className={claseBoton('secundario', 'mt-4 w-full')}><CircleDot size={17} aria-hidden />{puede('contar') ? 'Continuar conteo' : 'Ver avance'}</Link>
              </>
            )
          })() : <p className="mt-2 text-sm text-tenue">No hay campañas abiertas.</p>}
        </section>
      </div>
    </div>
  )
}
