import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeftRight, ChevronRight, FileText, PackageX, Pencil, Printer, TicketCheck, UserRoundCheck, Wrench } from 'lucide-react'
import type { ClaveModulo } from '../../api/contratos/esquemas'
import { mensajeError, usarAccion, usarActivos, usarEventos, usarRegistros, usarSedes, usarSesion, usarUbicaciones } from '../../aplicacion/consultas'
import { usarApi } from '../../aplicacion/proveedores/ProveedorApi'
import { usarAvisos } from '../../aplicacion/proveedores/ProveedorAvisos'
import { DialogoEtiquetas } from '../../componentes/DialogoEtiquetas'
import { HistorialEventos } from '../../componentes/HistorialEventos'
import { SubirArchivos } from '../../componentes/SubirArchivos'
import { Cargando, Datos, EncabezadoPagina, EstadoVacio, Insignia, MensajeError, Segmentos, Boton } from '../../componentes/ui'
import { claseBoton, TONO, tonoOperativo } from '../../componentes/estilos'
import { buscarCategoria, camposPendientes, fueraDeInventario, lugar } from '../../dominio/catalogo'
import { enCurso, MODULO, tonoEstado } from '../../dominio/modulos'
import type { Permiso } from '../../dominio/permisos'
import { mostrarDia, mostrarFechaHora, mostrarPlazo } from '../../lib/fechas'
import { dinero, mayuscula } from '../../lib/formato'

const ACCIONES: { modulo: ClaveModulo; texto: string; permiso: Permiso; icono: typeof Wrench }[] = [
  { modulo: 'asignaciones', texto: 'Asignar', permiso: 'operar', icono: UserRoundCheck },
  { modulo: 'movimientos', texto: 'Mover o prestar', permiso: 'operar', icono: ArrowLeftRight },
  { modulo: 'mantenciones', texto: 'Mantención', permiso: 'operar', icono: Wrench },
  { modulo: 'tickets', texto: 'Crear ticket', permiso: 'tickets', icono: TicketCheck },
  { modulo: 'bajas', texto: 'Proponer baja', permiso: 'bajas.proponer', icono: PackageX },
]

export function PaginaDetalleActivo() {
  const { id } = useParams()
  const api = usarApi()
  const avisar = usarAvisos()
  const consulta = usarActivos()
  const { todos: registros } = usarRegistros()
  const { eventos } = usarEventos()
  const { sedes } = usarSedes()
  const { ubicaciones } = usarUbicaciones()
  const { puede } = usarSesion()
  const [vista, establecerVista] = useState<'ficha' | 'registros' | 'archivos' | 'historial'>('ficha')
  const [etiqueta, establecerEtiqueta] = useState(false)
  const activo = consulta.todos.find((item) => item.id === id)
  const adjuntar = usarAccion(({ adjuntos, version }: { adjuntos: NonNullable<typeof activo>['adjuntos']; version: number }) => api.actualizarActivo(id ?? '', { adjuntos }, 'Actualización de fotos y documentos', version), { exito: 'Archivos actualizados.' })

  if (consulta.isPending) return <Cargando />
  if (consulta.isError) return <MensajeError reintentar={() => void consulta.refetch()}>{mensajeError(consulta.error)}</MensajeError>
  if (!activo) return <div className="space-y-5"><EncabezadoPagina titulo="Activo no disponible" volver={{ ruta: '/activos', texto: 'Activos' }} /><EstadoVacio titulo="No encontramos esta ficha">Puede que no exista o que pertenezca a una sede a la que no tienes acceso.</EstadoVacio></div>

  const propios = registros.filter((registro) => registro.activoId === activo.id)
  const historial = eventos.filter((evento) => evento.entidadId === activo.id)
  const pendientes = camposPendientes(activo)
  const retirado = fueraDeInventario(activo)
  const editable = puede('activos.editar') && !retirado
  const atributos = buscarCategoria(activo.categoria)?.atributos ?? []
  const dato = (valor: number | null) => (valor === null ? '' : dinero(valor))

  return (
    <div className="space-y-5">
      <EncabezadoPagina titulo={activo.nombre} volver={{ ruta: '/activos', texto: 'Activos' }}
        descripcion={<><span className="font-medium text-texto">{activo.codigo}</span> · {lugar(activo, sedes, ubicaciones)}</>}
        acciones={<><Boton icono={Printer} onClick={() => establecerEtiqueta(true)}>Etiqueta</Boton>{editable && <Link to={`/activos/${activo.id}/editar`} className={claseBoton()}><Pencil size={17} aria-hidden />Editar</Link>}</>} />

      <dl className="panel grid grid-cols-1 divide-y divide-borde text-sm sm:grid-cols-3 sm:divide-x sm:divide-y-0">
        {([['Estado operativo', activo.estadoOperativo, tonoOperativo(activo.estadoOperativo)], ['Condición física', activo.condicionFisica, 'neutro'], ['Estado patrimonial', activo.estadoPatrimonial, /baja/.test(activo.estadoPatrimonial) ? 'peligro' : 'neutro']] as const).map(([nombre, valor, tono]) => (
          <div key={nombre} className="flex items-center justify-between gap-3 px-4 py-3 sm:block"><dt className="text-tenue">{nombre}</dt><dd className="sm:mt-1.5"><Insignia tono={tono}>{valor}</Insignia></dd></div>
        ))}
      </dl>

      {pendientes.length > 0 && !retirado && <p className={`rounded-lg px-4 py-3 text-sm ${TONO.aviso}`}><strong>Falta validar:</strong> {pendientes.join(', ').toLowerCase()}.</p>}

      {!retirado && (
        <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
          {ACCIONES.filter((accion) => puede(accion.permiso)).map(({ modulo, texto, icono: Icono }) => {
            const abierto = MODULO[modulo].exclusivo && propios.find((registro) => registro.modulo === modulo && enCurso(registro))
            return <Link key={modulo} to={abierto ? `/${modulo}?registro=${abierto.id}` : `/${modulo}?nuevo=1&activo=${activo.id}`} className={claseBoton('secundario', 'last:odd:col-span-2')}><Icono size={17} className="shrink-0" aria-hidden />{abierto ? `Ver ${MODULO[modulo].singular}` : texto}</Link>
          })}
        </div>
      )}

      <Segmentos etiqueta="Partes de la ficha" valor={vista} alCambiar={establecerVista} opciones={[{ valor: 'ficha', texto: 'Ficha' }, { valor: 'registros', texto: 'Registros', cantidad: propios.length }, { valor: 'archivos', texto: 'Fotos y documentos', cantidad: activo.adjuntos.length }, { valor: 'historial', texto: 'Historial', cantidad: historial.length }]} />

      {vista === 'ficha' && (
        <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-2">
          <section className="panel p-5"><h2 className="mb-4 font-semibold">Identificación</h2><Datos filas={[['Número de serie', activo.serie], ['Categoría', activo.categoria], ['Marca', activo.marca], ['Modelo', activo.modelo], ['Código del cliente', activo.codigoCliente || 'Sin código previo'], ['Propietario', activo.propietario], ['Custodio', activo.custodio || 'Sin asignar'], ['Criticidad', mayuscula(activo.criticidad)], ['Verificación', mayuscula(activo.verificacion)], ['Origen del registro', { MANUAL: 'Registro manual', EXCEL: 'Carga desde Excel', AGENTE: 'Detectado en la red' }[activo.origen]]]} /></section>
          <div className="space-y-5">
            <section className="panel p-5"><h2 className="mb-4 font-semibold">Compra y garantía</h2><Datos filas={[['Fecha de compra', mostrarDia(activo.fechaCompra)], ['Valor de compra', dato(activo.valorCompra)], ['Valor de reposición', dato(activo.valorReposicion)], ['Garantía', activo.garantiaHasta && `${mostrarDia(activo.garantiaHasta)}\n${mayuscula(mostrarPlazo(activo.garantiaHasta))}`]]} /></section>
            {atributos.length > 0 && <section className="panel p-5"><h2 className="mb-4 font-semibold">Datos técnicos</h2><Datos filas={atributos.map((atributo) => [atributo.etiqueta, activo.atributos[atributo.clave]])} /></section>}
            <p className="text-sm text-tenue">Actualizada el {mostrarFechaHora(activo.actualizadoEn)}</p>
          </div>
        </div>
      )}

      {vista === 'registros' && (propios.length ? (
        <ul className="panel divide-y divide-borde overflow-hidden">
          {propios.map((registro) => (
            <li key={registro.id}><Link to={`/${registro.modulo}?registro=${registro.id}`} className="flex min-h-16 items-center gap-3 px-4 py-3 text-sm hover:bg-hundido">
              <span className="min-w-0 flex-1"><span className="block font-medium">{mayuscula(MODULO[registro.modulo].singular)} {registro.folio}</span><span className="block truncate text-tenue">{MODULO[registro.modulo].resumen(registro.datos)}</span></span>
              <Insignia tono={tonoEstado(registro)}>{registro.estado}</Insignia><ChevronRight size={18} className="shrink-0 text-tenue" aria-hidden />
            </Link></li>
          ))}
        </ul>
      ) : <EstadoVacio titulo="Sin registros">Las asignaciones, movimientos, mantenciones y tickets aparecerán aquí.</EstadoVacio>)}

      {vista === 'archivos' && (
        <section className="space-y-4">
          {editable && <SubirArchivos ocupado={adjuntar.isPending} alAgregar={(nuevos) => adjuntar.mutate({ adjuntos: [...activo.adjuntos, ...nuevos], version: activo.version })} alFallar={(mensaje) => avisar(mensaje, 'error')} />}
          {activo.adjuntos.length ? (
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {activo.adjuntos.map((adjunto) => (
                <li key={adjunto.id} className="panel overflow-hidden text-sm">
                  <a href={adjunto.url} download={adjunto.nombre} className="block">
                    {adjunto.tipo.startsWith('image/') ? <img src={adjunto.url} alt={adjunto.nombre} loading="lazy" className="aspect-[4/3] w-full object-cover" /> : <span className="grid aspect-[4/3] place-items-center bg-hundido text-tenue"><FileText size={36} aria-hidden /></span>}
                    <span className="block truncate px-3 pt-2 font-medium">{adjunto.nombre}</span><span className="block px-3 pb-3 text-tenue">{mostrarFechaHora(adjunto.fecha)}</span>
                  </a>
                </li>
              ))}
            </ul>
          ) : <EstadoVacio titulo="Sin archivos">Agrega fotos del equipo, facturas o actas.</EstadoVacio>}
        </section>
      )}

      {vista === 'historial' && <HistorialEventos eventos={historial} />}
      {etiqueta && <DialogoEtiquetas activos={[activo]} alCerrar={() => establecerEtiqueta(false)} />}
    </div>
  )
}
