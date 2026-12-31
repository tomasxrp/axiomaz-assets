import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Download, FileSpreadsheet } from 'lucide-react'
import type { ResultadoImportacion } from '../../api/ApiCliente'
import { mensajeError, usarAccion, usarActivos, usarSedes, usarUbicaciones } from '../../aplicacion/consultas'
import { usarApi } from '../../aplicacion/proveedores/ProveedorApi'
import { claseBoton, TONO } from '../../componentes/estilos'
import { SelectorActivo } from '../../componentes/SelectorActivo'
import { Boton, CampoControl, EncabezadoPagina, Insignia, MensajeError, Segmentos } from '../../componentes/ui'
import { CATEGORIAS } from '../../dominio/catalogo'
import { CAMPOS_IMPORTACION, faltaDecidir, revisarFilas, sugerirMapeo, type Decision, type Mapeo } from '../../dominio/importacion'
import { descargarExcel, leerPlanilla } from '../../lib/descargas'
import { plural } from '../../lib/formato'

const CLAVE = 'axioma-importacion'
const PASOS = ['Archivo', 'Columnas', 'Conciliar']
type Lote = { archivo: string; encabezados: string[]; filas: string[][]; mapeo: Mapeo; sedeId: string; categoria: string; decisiones: Record<number, Decision>; paso: 1 | 2 }

function leerLote(): Lote | null {
  try {
    const guardado = JSON.parse(localStorage.getItem(CLAVE) ?? 'null') as Lote | null
    return guardado && Array.isArray(guardado.filas) && Array.isArray(guardado.encabezados) && guardado.decisiones ? guardado : null
  } catch {
    return null
  }
}

export function PaginaImportar() {
  const api = usarApi()
  const { todos } = usarActivos()
  const { sedes, sedeId } = usarSedes()
  const { ubicaciones } = usarUbicaciones()
  const [lote, establecerLote] = useState(leerLote)
  const [error, establecerError] = useState('')
  const [leyendo, establecerLeyendo] = useState(false)
  const [filtro, establecerFiltro] = useState<'todas' | 'por decidir' | 'con avisos'>('todas')
  const [cantidad, establecerCantidad] = useState(30)
  const [resultado, establecerResultado] = useState<ResultadoImportacion | null>(null)

  // El área temporal sobrevive a una recarga: conciliar puede tomar varias visitas a terreno.
  useEffect(() => {
    try {
      if (lote) localStorage.setItem(CLAVE, JSON.stringify(lote))
      else localStorage.removeItem(CLAVE)
    } catch {
      // Sin espacio, el lote sigue disponible mientras la página esté abierta.
    }
  }, [lote])

  const revisadas = useMemo(() => (lote?.paso === 2 ? revisarFilas(lote.filas, lote.mapeo, { sedeId: lote.sedeId, categoria: lote.categoria, activos: todos, sedes, ubicaciones }) : []), [lote, todos, sedes, ubicaciones])
  const decidida = (fila: (typeof revisadas)[number]) => lote?.decisiones[fila.fila] ?? fila.sugerida
  const faltan = revisadas.filter((fila) => faltaDecidir(fila, decidida(fila)))
  const conAvisos = revisadas.filter((fila) => fila.avisos.length)
  const visibles = filtro === 'todas' ? revisadas : filtro === 'con avisos' ? conAvisos : faltan

  const confirmar = usarAccion(() => api.importarActivos(lote?.archivo ?? '', revisadas.map((fila) => {
    const { decision, activoId, motivo } = decidida(fila)
    return { fila: fila.fila, datos: fila.datos, decision: decision || 'descartar', activoId, motivo }
  })), { errorEnPagina: true, alTerminar: (salida) => { establecerResultado(salida); establecerLote(null) } })

  async function abrir(archivo: File | undefined) {
    if (!archivo) return
    establecerError('')
    establecerResultado(null)
    if (!/\.(xlsx|csv)$/i.test(archivo.name)) return establecerError('Usa un archivo .xlsx o .csv. Si tienes un .xls antiguo, guárdalo como .xlsx desde Excel.')
    if (archivo.size > 10 * 1024 * 1024) return establecerError('El archivo supera los 10 MB.')
    establecerLeyendo(true)
    try {
      const [encabezados, ...filas] = await leerPlanilla(archivo)
      if (!encabezados || !filas.length) return establecerError('La primera hoja no tiene filas con datos.')
      establecerLote({ archivo: archivo.name, encabezados, filas, mapeo: sugerirMapeo(encabezados), sedeId: sedeId || (sedes.length === 1 ? sedes[0].id : ''), categoria: '', decisiones: {}, paso: 1 })
    } catch {
      establecerError('No pudimos leer el archivo. Ábrelo en Excel, guárdalo de nuevo como .xlsx y vuelve a intentarlo.')
    } finally {
      establecerLeyendo(false)
    }
  }

  const decidir = (fila: number, decision: Decision) => establecerLote((actual) => actual && { ...actual, decisiones: { ...actual.decisiones, [fila]: decision } })
  const paso = lote?.paso ?? 0

  return (
    <div className="space-y-5">
      <EncabezadoPagina titulo="Importar inventario" descripcion={lote ? `${lote.archivo} · ${plural(lote.filas.length, 'fila', 'filas')}` : 'Nada entra al inventario hasta que confirmes cada fila.'} acciones={lote && <Boton onClick={() => { if (window.confirm('¿Descartar este archivo y lo que ya decidiste?')) establecerLote(null) }}>Descartar archivo</Boton>} />
      <ol className="flex gap-2 text-sm">{PASOS.map((nombre, indice) => <li key={nombre} aria-current={indice === paso ? 'step' : undefined} className={`flex-1 border-t-4 pt-2 ${indice <= paso ? 'border-marca font-medium' : 'border-borde text-tenue'}`}>{nombre}</li>)}</ol>

      {resultado && (
        <section role="status" className={`rounded-xl p-5 ${TONO.exito}`}>
          <h2 className="font-semibold">Importación lista</h2>
          <p className="mt-1 text-sm">{plural(resultado.creados, 'activo creado', 'activos creados')}, {plural(resultado.vinculados, 'vinculado', 'vinculados')} y {plural(resultado.descartados, 'fila descartada', 'filas descartadas')}.</p>
          <Link to="/activos?verificacion=declarado" className={claseBoton('secundario', 'mt-4')}>Ver activos por verificar</Link>
        </section>
      )}

      {!lote && (
        <section className="panel p-6 text-center sm:p-10">
          <FileSpreadsheet size={36} className="mx-auto text-tenue" aria-hidden />
          <p className="mt-3 font-semibold">Elige el inventario que recibiste</p>
          <p className="mx-auto mt-1 max-w-md text-sm text-tenue">Excel (.xlsx) o CSV, con los nombres de las columnas en la primera fila.</p>
          <div className="mt-5 flex flex-col justify-center gap-2 sm:flex-row">
            <label className={`${claseBoton('principal')} cursor-pointer focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-marca-texto`}>{leyendo ? 'Leyendo…' : 'Elegir archivo'}<input type="file" accept=".xlsx,.csv" className="sr-only" disabled={leyendo} onChange={(evento) => { void abrir(evento.target.files?.[0]); evento.target.value = '' }} /></label>
            <Boton icono={Download} onClick={() => void descargarExcel({ titulo: 'Plantilla de inventario', columnas: CAMPOS_IMPORTACION.map((campo) => campo.etiqueta), filas: [] })}>Descargar plantilla</Boton>
          </div>
          {error && <div className="mt-5 text-left"><MensajeError>{error}</MensajeError></div>}
        </section>
      )}

      {lote?.paso === 1 && (
        <>
          <section className="panel grid grid-cols-1 gap-4 p-5 sm:grid-cols-2">
            <CampoControl etiqueta="Sede de estos activos"><select value={lote.sedeId} onChange={(evento) => establecerLote({ ...lote, sedeId: evento.target.value })}><option value="" disabled>Selecciona</option>{sedes.map((sede) => <option key={sede.id} value={sede.id}>{sede.nombre}</option>)}</select></CampoControl>
            <CampoControl etiqueta="Categoría cuando falte" ayuda="Se usa si la fila no trae una categoría conocida."><select value={lote.categoria} onChange={(evento) => establecerLote({ ...lote, categoria: evento.target.value })}><option value="" disabled>Selecciona</option>{CATEGORIAS.map((categoria) => <option key={categoria.nombre}>{categoria.nombre}</option>)}</select></CampoControl>
          </section>
          <section className="panel p-5">
            <h2 className="font-semibold">Qué contiene cada columna</h2>
            <p className="mb-4 mt-1 text-sm text-tenue">Ya emparejamos las que reconocimos. Revisa el ejemplo de cada una.</p>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {CAMPOS_IMPORTACION.map((campo) => {
                const columna = lote.mapeo[campo.clave]
                const ejemplo = columna === undefined ? '' : lote.filas.find((fila) => fila[columna])?.[columna]
                return <CampoControl key={campo.clave} etiqueta={campo.etiqueta} ayuda={ejemplo ? `Ejemplo: ${ejemplo}` : columna === undefined ? undefined : 'Columna vacía'}><select value={columna ?? ''} onChange={(evento) => establecerLote({ ...lote, decisiones: {}, mapeo: { ...lote.mapeo, [campo.clave]: evento.target.value === '' ? undefined : Number(evento.target.value) } })}><option value="">No viene en el archivo</option>{lote.encabezados.map((encabezado, indice) => <option key={indice} value={indice}>{encabezado || `Columna ${indice + 1}`}</option>)}</select></CampoControl>
              })}
            </div>
          </section>
          <div className="flex justify-end"><Boton variante="principal" className="max-sm:w-full" disabled={!lote.sedeId || !lote.categoria || (lote.mapeo.nombre === undefined && lote.mapeo.modelo === undefined)} onClick={() => establecerLote({ ...lote, paso: 2 })}>Revisar filas</Boton></div>
        </>
      )}

      {lote?.paso === 2 && (
        <>
          <Segmentos etiqueta="Filas" valor={filtro} alCambiar={establecerFiltro} opciones={[{ valor: 'todas', texto: 'Todas', cantidad: revisadas.length }, { valor: 'por decidir', texto: 'Por decidir', cantidad: faltan.length }, { valor: 'con avisos', texto: 'Con avisos', cantidad: conAvisos.length }]} />
          {visibles.length === 0 && <p className="panel p-6 text-center text-sm text-tenue">No hay filas en este grupo.</p>}
          <ul className="space-y-3">
            {visibles.slice(0, cantidad).map((fila) => {
              const decision = decidida(fila)
              const falta = faltaDecidir(fila, decision)
              return (
                <li key={fila.fila} className="panel grid grid-cols-1 gap-4 p-4 text-sm lg:grid-cols-[minmax(0,1fr)_22rem]">
                  <div className="min-w-0">
                    <p className="flex flex-wrap items-center gap-2"><span className="text-tenue">Fila {fila.fila}</span>{falta ? <Insignia tono="aviso">Por decidir</Insignia> : fila.conflicto && <Insignia tono="info">Revisada</Insignia>}</p>
                    <p className="mt-1 font-medium">{fila.datos.nombre || 'Sin nombre'}</p>
                    <p className="break-words text-tenue">{[fila.datos.categoria, fila.datos.marca, fila.datos.modelo, fila.datos.serie && `Serie ${fila.datos.serie}`, fila.datos.codigoCliente].filter(Boolean).join(' · ')}</p>
                    {fila.avisos.map((aviso) => <p key={aviso} className="mt-1.5 text-aviso">{aviso}</p>)}
                  </div>
                  <div className="space-y-3">
                    <select aria-label={`Decisión para la fila ${fila.fila}`} value={decision.decision} onChange={(evento) => decidir(fila.fila, { ...decision, decision: evento.target.value as Decision['decision'] })} className="control">
                      <option value="" disabled>Elige qué hacer</option><option value="crear" disabled={!fila.datos.nombre}>Crear activo nuevo</option><option value="vincular">Vincular a uno existente</option><option value="descartar">Descartar</option>
                    </select>
                    {decision.decision === 'vincular' && <SelectorActivo valor={decision.activoId ?? null} alCambiar={(id) => decidir(fila.fila, { ...decision, activoId: id ?? undefined })} />}
                    {decision.decision === 'descartar' && <input type="text" aria-label="Motivo del descarte" placeholder="Motivo del descarte" value={decision.motivo ?? ''} onChange={(evento) => decidir(fila.fila, { ...decision, motivo: evento.target.value })} className="control" />}
                    {falta && decision.decision && <p className="text-aviso">{falta}</p>}
                  </div>
                </li>
              )
            })}
          </ul>
          {visibles.length > cantidad && <div className="text-center"><Boton onClick={() => establecerCantidad(cantidad + 30)}>Mostrar más</Boton></div>}
          {confirmar.isError && <MensajeError>{mensajeError(confirmar.error)}</MensajeError>}
          <div className="panel sticky z-10 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] flex flex-wrap items-center justify-between gap-3 p-3 pl-4 shadow-flotante lg:bottom-4">
            <p className="text-sm font-medium">{faltan.length ? `Faltan ${plural(faltan.length, 'decisión', 'decisiones')}` : 'Todo conciliado'}</p>
            <div className="flex gap-2"><Boton onClick={() => establecerLote({ ...lote, paso: 1 })}>Columnas</Boton><Boton variante="principal" disabled={faltan.length > 0} cargando={confirmar.isPending} onClick={() => confirmar.mutate(undefined)}>Importar {revisadas.length}</Boton></div>
          </div>
        </>
      )}
    </div>
  )
}
