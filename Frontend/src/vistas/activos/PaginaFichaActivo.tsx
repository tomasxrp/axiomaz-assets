import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { ScanLine, Trash2 } from 'lucide-react'
import { CONDICIONES, CRITICIDADES, ESTADOS_OPERATIVOS, VERIFICACIONES, type Activo, type DatosActivo } from '../../api/contratos/esquemas'
import { mensajeError, usarAccion, usarActivos, usarSedes, usarSesion } from '../../aplicacion/consultas'
import { usarApi } from '../../aplicacion/proveedores/ProveedorApi'
import { LectorCodigo } from '../../componentes/LectorCodigo'
import { OpcionesUbicacion } from '../../componentes/OpcionesUbicacion'
import { SubirArchivos } from '../../componentes/SubirArchivos'
import { Boton, BotonIcono, CampoControl, Cargando, EncabezadoPagina, EstadoVacio, MensajeError } from '../../componentes/ui'
import { buscarCategoria, camposPendientes, CATEGORIAS } from '../../dominio/catalogo'
import { hoy } from '../../lib/fechas'
import { mayuscula, normalizar } from '../../lib/formato'

const CLAVE_BORRADOR = 'axioma-borrador-activo'

function fichaVacia(sedeId: string, serie: string): DatosActivo {
  return { nombre: '', serie, categoria: '', marca: '', modelo: '', codigoCliente: '', propietario: '', origen: 'MANUAL', sedeId, ubicacionId: null, estadoOperativo: 'pendiente de revisión', condicionFisica: 'no evaluado', verificacion: 'verificado', criticidad: 'media', fechaCompra: '', valorCompra: null, valorReposicion: null, garantiaHasta: '', atributos: {}, adjuntos: [] }
}

function leerBorrador(): DatosActivo | null {
  try {
    const guardado = JSON.parse(localStorage.getItem(CLAVE_BORRADOR) ?? 'null') as DatosActivo | null
    return guardado && typeof guardado.nombre === 'string' && guardado.atributos ? { ...guardado, adjuntos: [] } : null
  } catch {
    return null
  }
}

const soloDatos = ({ nombre, serie, categoria, marca, modelo, codigoCliente, propietario, origen, sedeId, ubicacionId, estadoOperativo, condicionFisica, verificacion, criticidad, fechaCompra, valorCompra, valorReposicion, garantiaHasta, atributos, adjuntos }: Activo): DatosActivo =>
  ({ nombre, serie, categoria, marca, modelo, codigoCliente, propietario, origen, sedeId, ubicacionId, estadoOperativo, condicionFisica, verificacion, criticidad, fechaCompra, valorCompra, valorReposicion, garantiaHasta, atributos, adjuntos })

export function PaginaFichaActivo() {
  const { id } = useParams()
  const { todos, isPending } = usarActivos()
  const { sedes, sedeId, isPending: cargandoSedes } = usarSedes()
  const activo = todos.find((item) => item.id === id)
  if (isPending || cargandoSedes) return <Cargando />
  if (id && !activo) return <EstadoVacio titulo="No encontramos esta ficha" />
  return <Formulario activo={activo} sedeInicial={sedeId || (sedes.length === 1 ? sedes[0].id : '')} />
}

function Formulario({ activo, sedeInicial }: { activo?: Activo; sedeInicial: string }) {
  const api = usarApi()
  const navegar = useNavigate()
  const { todos } = usarActivos()
  const { sedes } = usarSedes()
  const { puede } = usarSesion()
  const [parametros] = useSearchParams()
  const serieLeida = parametros.get('serie') ?? ''
  const [borrador] = useState(() => (activo || serieLeida ? null : leerBorrador()))
  const [datos, establecerDatos] = useState<DatosActivo>(() => (activo ? soloDatos(activo) : borrador ?? fichaVacia(sedeInicial, serieLeida)))
  const [recuperado, establecerRecuperado] = useState(Boolean(borrador))
  const [motivo, establecerMotivo] = useState('')
  const [errores, establecerErrores] = useState<Record<string, string>>({})
  const [escaneando, establecerEscaneando] = useState(false)
  const [errorArchivo, establecerErrorArchivo] = useState('')
  const tocado = useRef(false)
  const formulario = useRef<HTMLFormElement>(null)

  useEffect(() => {
    if (activo || !tocado.current) return
    try {
      localStorage.setItem(CLAVE_BORRADOR, JSON.stringify({ ...datos, adjuntos: [] }))
    } catch {
      // Sin espacio, el borrador sigue disponible mientras la página esté abierta.
    }
  }, [activo, datos])

  useEffect(() => {
    const avisarSalida = (evento: BeforeUnloadEvent) => { if (activo && tocado.current) evento.preventDefault() }
    window.addEventListener('beforeunload', avisarSalida)
    return () => window.removeEventListener('beforeunload', avisarSalida)
  }, [activo])

  const guardar = usarAccion(async () => {
    if (!activo) return api.crearActivo(datos)
    const original = soloDatos(activo)
    const cambios = Object.fromEntries((Object.keys(datos) as (keyof DatosActivo)[]).filter((clave) => JSON.stringify(datos[clave]) !== JSON.stringify(original[clave])).map((clave) => [clave, datos[clave]])) as Partial<DatosActivo>
    return api.actualizarActivo(activo.id, cambios, motivo, activo.version)
  }, {
    errorEnPagina: true,
    exito: (guardado) => (activo ? 'Cambios guardados.' : `Activo registrado con el código ${guardado.codigo}.`),
    alTerminar: (guardado) => {
      tocado.current = false
      if (!activo) localStorage.removeItem(CLAVE_BORRADOR)
      navegar(`/activos/${guardado.id}`, { replace: true })
    },
  })

  function cambiar(cambios: Partial<DatosActivo>) {
    tocado.current = true
    establecerDatos((actuales) => ({ ...actuales, ...cambios }))
    establecerErrores((actuales) => Object.fromEntries(Object.entries(actuales).filter(([clave]) => !(clave in cambios))))
  }

  function enviar(evento: FormEvent) {
    evento.preventDefault()
    const nuevos: Record<string, string> = {}
    if (!datos.nombre.trim()) nuevos.nombre = 'Escribe un nombre para reconocer el equipo.'
    if (!datos.categoria) nuevos.categoria = 'Elige una categoría.'
    if (!datos.sedeId) nuevos.sedeId = 'Elige la sede.'
    if (datos.fechaCompra > hoy()) nuevos.fechaCompra = 'La compra no puede ser futura.'
    if (datos.fechaCompra && datos.garantiaHasta && datos.garantiaHasta < datos.fechaCompra) nuevos.garantiaHasta = 'La garantía no puede terminar antes de la compra.'
    if (activo && !motivo.trim()) nuevos.motivo = 'Explica por qué cambias la ficha.'
    establecerErrores(nuevos)
    if (Object.keys(nuevos).length) {
      requestAnimationFrame(() => formulario.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus())
      return
    }
    guardar.mutate(undefined)
  }

  const texto = (clave: 'nombre' | 'serie' | 'marca' | 'modelo' | 'codigoCliente' | 'propietario' | 'fechaCompra' | 'garantiaHasta') => ({ value: datos[clave], onChange: (evento: { target: { value: string } }) => cambiar({ [clave]: evento.target.value }) })
  const monto = (clave: 'valorCompra' | 'valorReposicion') => ({ inputMode: 'numeric' as const, value: datos[clave] ?? '', onChange: (evento: { target: { value: string } }) => { const limpio = evento.target.value.replace(/\D/g, ''); cambiar({ [clave]: limpio ? Number(limpio) : null }) } })
  const categoria = buscarCategoria(datos.categoria)
  const clienteDe = (sede: string) => sedes.find((item) => item.id === sede)?.clienteId
  const repetido = datos.serie.trim() ? todos.find((item) => item.id !== activo?.id && clienteDe(item.sedeId) === clienteDe(datos.sedeId) && normalizar(item.serie) === normalizar(datos.serie)) : undefined
  const pendientes = camposPendientes(datos)
  const seccion = 'panel grid grid-cols-1 gap-4 p-5 sm:grid-cols-2'

  return (
    <form ref={formulario} onSubmit={enviar} noValidate className="mx-auto max-w-3xl space-y-5">
      <EncabezadoPagina titulo={activo ? 'Editar ficha' : 'Nuevo activo'} descripcion={activo ? `${activo.codigo} · ${activo.nombre}` : 'Solo el nombre, la categoría y la sede son obligatorios. Lo demás queda pendiente de validar.'} volver={activo ? { ruta: `/activos/${activo.id}`, texto: 'Volver a la ficha' } : { ruta: '/activos', texto: 'Activos' }} />
      {recuperado && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-marca-suave py-1 pl-4 pr-1 text-sm text-marca-texto"><p className="py-2">Recuperamos el registro que dejaste a medias.</p><Boton variante="texto" onClick={() => { localStorage.removeItem(CLAVE_BORRADOR); tocado.current = false; establecerDatos(fichaVacia(sedeInicial, '')); establecerRecuperado(false) }}>Empezar de cero</Boton></div>
      )}

      <section className={seccion}>
        <h2 className="font-semibold sm:col-span-2">Identificación</h2>
        <CampoControl etiqueta="Nombre" error={errores.nombre} className="sm:col-span-2"><input type="text" placeholder="Notebook administración" {...texto('nombre')} /></CampoControl>
        <CampoControl etiqueta="Categoría" error={errores.categoria}><select value={datos.categoria} onChange={(evento) => cambiar({ categoria: evento.target.value })}><option value="" disabled>Selecciona</option>{CATEGORIAS.map((item) => <option key={item.nombre}>{item.nombre}</option>)}</select></CampoControl>
        <div>
          <div className="flex items-end gap-1">
            <CampoControl etiqueta={categoria?.tipo === 'servicio' ? 'Identificador del servicio' : 'Número de serie'} opcional className="min-w-0 flex-1"><input type="text" autoCapitalize="characters" autoComplete="off" spellCheck={false} {...texto('serie')} /></CampoControl>
            <BotonIcono icono={ScanLine} etiqueta="Escanear la serie" aria-pressed={escaneando} onClick={() => establecerEscaneando(!escaneando)} className="border border-control" />
          </div>
          {repetido && <p role="alert" className="mt-1 text-sm text-aviso">Esta serie ya aparece en {repetido.codigo}, {repetido.nombre}.</p>}
        </div>
        {escaneando && <div className="sm:col-span-2"><LectorCodigo alLeer={(serie) => { cambiar({ serie }); establecerEscaneando(false) }} /></div>}
        <CampoControl etiqueta="Marca" opcional><input type="text" {...texto('marca')} /></CampoControl>
        <CampoControl etiqueta="Modelo" opcional><input type="text" {...texto('modelo')} /></CampoControl>
        <CampoControl etiqueta="Código anterior del cliente" opcional><input type="text" autoComplete="off" {...texto('codigoCliente')} /></CampoControl>
        <CampoControl etiqueta="Propietario" opcional><input type="text" autoComplete="off" {...texto('propietario')} /></CampoControl>
      </section>

      <section className={seccion}>
        <h2 className="font-semibold sm:col-span-2">Dónde está</h2>
        <CampoControl etiqueta="Sede" error={errores.sedeId}><select value={datos.sedeId} onChange={(evento) => cambiar({ sedeId: evento.target.value, ubicacionId: null })}><option value="" disabled>Selecciona</option>{sedes.map((sede) => <option key={sede.id} value={sede.id}>{sede.nombre}</option>)}</select></CampoControl>
        <CampoControl etiqueta="Ubicación" opcional><select value={datos.ubicacionId ?? ''} disabled={!datos.sedeId} onChange={(evento) => cambiar({ ubicacionId: evento.target.value || null })}><option value="">Pendiente</option>{datos.sedeId && <OpcionesUbicacion sedeId={datos.sedeId} />}</select></CampoControl>
      </section>

      <section className={seccion}>
        <h2 className="font-semibold sm:col-span-2">Cómo está</h2>
        <CampoControl etiqueta="Estado operativo"><select value={datos.estadoOperativo} onChange={(evento) => cambiar({ estadoOperativo: evento.target.value as Activo['estadoOperativo'] })}>{ESTADOS_OPERATIVOS.map((valor) => <option key={valor} value={valor}>{mayuscula(valor)}</option>)}</select></CampoControl>
        <CampoControl etiqueta="Condición física"><select value={datos.condicionFisica} onChange={(evento) => cambiar({ condicionFisica: evento.target.value as Activo['condicionFisica'] })}>{CONDICIONES.map((valor) => <option key={valor} value={valor}>{mayuscula(valor)}</option>)}</select></CampoControl>
        <CampoControl etiqueta="Criticidad"><select value={datos.criticidad} onChange={(evento) => cambiar({ criticidad: evento.target.value as Activo['criticidad'] })}>{CRITICIDADES.map((valor) => <option key={valor} value={valor}>{mayuscula(valor)}</option>)}</select></CampoControl>
        <CampoControl etiqueta="Verificación" ayuda="Verificado: lo viste en terreno. Declarado: lo informó el cliente."><select value={datos.verificacion} onChange={(evento) => cambiar({ verificacion: evento.target.value as Activo['verificacion'] })}>{VERIFICACIONES.map((valor) => <option key={valor} value={valor}>{mayuscula(valor)}</option>)}</select></CampoControl>
      </section>

      {!activo && (
        <section className="panel p-5">
          <h2 className="mb-3 font-semibold">Fotos y documentos</h2>
          <SubirArchivos alAgregar={(nuevos) => { establecerErrorArchivo(''); cambiar({ adjuntos: [...datos.adjuntos, ...nuevos] }) }} alFallar={establecerErrorArchivo} />
          {errorArchivo && <p role="alert" className="mt-2 text-sm text-peligro">{errorArchivo}</p>}
          {datos.adjuntos.length > 0 && <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">{datos.adjuntos.map((adjunto) => <li key={adjunto.id} className="relative overflow-hidden rounded-lg border border-borde text-sm">{adjunto.tipo.startsWith('image/') ? <img src={adjunto.url} alt={adjunto.nombre} className="aspect-square w-full object-cover" /> : <p className="grid aspect-square place-items-center break-all p-3 text-center">{adjunto.nombre}</p>}<BotonIcono icono={Trash2} etiqueta={`Quitar ${adjunto.nombre}`} onClick={() => cambiar({ adjuntos: datos.adjuntos.filter((item) => item.id !== adjunto.id) })} className="absolute right-1 top-1 bg-superficie" /></li>)}</ul>}
        </section>
      )}

      <details className="panel" open={Boolean(activo)}>
        <summary className="min-h-11 cursor-pointer px-5 py-4 font-semibold">Compra, garantía y datos técnicos</summary>
        <div className="grid grid-cols-1 gap-4 p-5 pt-1 sm:grid-cols-2">
          <CampoControl etiqueta="Fecha de compra" opcional error={errores.fechaCompra}><input type="date" max={hoy()} {...texto('fechaCompra')} /></CampoControl>
          <CampoControl etiqueta="Garantía hasta" opcional error={errores.garantiaHasta}><input type="date" {...texto('garantiaHasta')} /></CampoControl>
          <CampoControl etiqueta="Valor de compra" opcional ayuda="En pesos."><input {...monto('valorCompra')} /></CampoControl>
          <CampoControl etiqueta="Valor de reposición" opcional ayuda="En pesos."><input {...monto('valorReposicion')} /></CampoControl>
          {categoria?.atributos.map((atributo) => {
            const valor = datos.atributos[atributo.clave] ?? ''
            const alCambiar = (evento: { target: { value: string } }) => cambiar({ atributos: { ...datos.atributos, [atributo.clave]: evento.target.value } })
            return <CampoControl key={atributo.clave} etiqueta={atributo.etiqueta} opcional>{atributo.opciones ? <select value={valor} onChange={alCambiar}><option value="">Sin dato</option>{atributo.opciones.map((opcion) => <option key={opcion}>{opcion}</option>)}</select> : <input type="text" placeholder={atributo.ejemplo} autoComplete="off" value={valor} onChange={alCambiar} />}</CampoControl>
          })}
        </div>
      </details>

      {activo && <section className="panel p-5"><CampoControl etiqueta="Motivo del cambio" ayuda="Queda en el historial junto con los valores anteriores." error={errores.motivo}><textarea rows={2} value={motivo} onChange={(evento) => { establecerMotivo(evento.target.value); establecerErrores((actuales) => ({ ...actuales, motivo: '' })) }} /></CampoControl></section>}
      {guardar.isError && <MensajeError>{mensajeError(guardar.error)}</MensajeError>}
      {!activo && datos.categoria && pendientes.length > 0 && <p className="text-sm text-tenue">Quedará pendiente: {pendientes.join(', ').toLowerCase()}.</p>}
      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Boton onClick={() => navegar(activo ? `/activos/${activo.id}` : '/activos')}>Cancelar</Boton>
        <Boton type="submit" variante="principal" cargando={guardar.isPending} disabled={!puede(activo ? 'activos.editar' : 'activos.crear')}>{activo ? 'Guardar cambios' : 'Registrar activo'}</Boton>
      </div>
    </form>
  )
}
