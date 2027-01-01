import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useSearchParams } from 'react-router-dom'
import { ChevronRight, FileDown, FileSpreadsheet, Printer } from 'lucide-react'
import { mensajeError, usarAccion, usarActivos, usarEventos, usarRegistros, usarSedes, usarSesion, usarUbicaciones } from '../../aplicacion/consultas'
import { usarApi } from '../../aplicacion/proveedores/ProveedorApi'
import { Boton, CampoControl, Cargando, EncabezadoPagina, EstadoVacio, MensajeError } from '../../componentes/ui'
import { INFORMES } from '../../dominio/informes'
import { PESOS_IST } from '../../dominio/ist'
import { descargarCsv, descargarExcel, type Tabla } from '../../lib/descargas'
import { hoy, mostrarDia, sumarDias } from '../../lib/fechas'
import { numero, plural } from '../../lib/formato'
import { imprimir } from '../../lib/imprimir'

export function PaginaInformes() {
  const [parametros, establecerParametros] = useSearchParams()
  const informe = INFORMES.find((item) => item.clave === parametros.get('informe'))
  if (informe) return <VistaInforme key={informe.clave} informe={informe} />
  return (
    <div className="space-y-5">
      <EncabezadoPagina titulo="Informes" descripcion="Se arman con los datos actuales de la sede elegida arriba." />
      <ul className="panel divide-y divide-borde overflow-hidden">
        {INFORMES.map((item) => <li key={item.clave}><button type="button" onClick={() => establecerParametros({ informe: item.clave })} className="flex min-h-16 w-full items-center gap-3 px-4 py-3 text-left hover:bg-hundido focus-visible:-outline-offset-2"><span className="min-w-0 flex-1"><span className="block font-medium">{item.titulo}</span><span className="block text-sm text-tenue">{item.descripcion}</span></span><ChevronRight size={18} className="shrink-0 text-tenue" aria-hidden /></button></li>)}
      </ul>
    </div>
  )
}

const celda = (valor: string | number) => (typeof valor === 'number' ? numero(valor) : valor)

function VistaInforme({ informe }: { informe: (typeof INFORMES)[number] }) {
  const api = usarApi()
  const consulta = usarActivos()
  const { registros, isPending } = usarRegistros()
  const { eventos } = usarEventos()
  const { sedes, sedeId } = usarSedes()
  const { ubicaciones } = usarUbicaciones()
  const { puede } = usarSesion()
  const pesos = useQuery({ queryKey: ['pesos-ist'], queryFn: () => api.obtenerPesosIst() })
  const [desde, establecerDesde] = useState(() => sumarDias(hoy(), -30))
  const [hasta, establecerHasta] = useState(hoy)
  const [ocupado, establecerOcupado] = useState(false)
  const elegidas = useMemo(() => sedes.filter((sede) => !sedeId || sede.id === sedeId), [sedes, sedeId])
  const { activos } = consulta
  const tabla: Tabla = useMemo(() => ({ titulo: informe.titulo, ...informe.crear({ activos, registros, eventos, sedes: elegidas, ubicaciones, pesos: pesos.data ?? PESOS_IST, desde, hasta }) }), [informe, activos, registros, eventos, elegidas, ubicaciones, pesos.data, desde, hasta])
  const alcance = [elegidas.map((sede) => sede.nombre).join(', '), informe.conFechas ? `del ${mostrarDia(desde)} al ${mostrarDia(hasta)}` : `al ${mostrarDia(hoy())}`].join(' · ')
  const archivo = { ...tabla, titulo: `${tabla.titulo} ${hoy()}` }

  const exportar = usarAccion(async (formato: 'excel' | 'csv' | 'pdf') => {
    if (formato === 'excel') await descargarExcel(archivo)
    else if (formato === 'csv') descargarCsv(archivo)
    else {
      imprimir(
        <div style={{ fontFamily: 'Arial, sans-serif', color: '#000', fontSize: tabla.columnas.length > 10 ? '6.5pt' : '8.5pt' }}>
          <h1 style={{ fontSize: '15pt', fontWeight: 700 }}>{tabla.titulo}</h1><p style={{ margin: '1mm 0 4mm' }}>AXIOMA Z Assets · {alcance} · {plural(tabla.filas.length, 'fila', 'filas')}</p>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}><thead><tr>{tabla.columnas.map((columna) => <th key={columna} style={{ textAlign: 'left', padding: '1mm', borderBottom: '0.4mm solid #000', verticalAlign: 'bottom' }}>{columna}</th>)}</tr></thead><tbody>{tabla.filas.map((fila, i) => <tr key={i} style={{ breakInside: 'avoid' }}>{fila.map((valor, j) => <td key={j} style={{ padding: '1mm', borderBottom: '0.1mm solid #999', verticalAlign: 'top', overflowWrap: 'anywhere' }}>{celda(valor)}</td>)}</tr>)}</tbody></table>
        </div>, 'size: A4 landscape; margin: 12mm;')
    }
    await api.registrarExportacion(`${tabla.titulo} (${formato})`, tabla.filas.length)
  })

  async function pedir(formato: 'excel' | 'csv' | 'pdf') {
    establecerOcupado(true)
    try { await exportar.mutateAsync(formato) } catch { /* usarAccion ya avisó el error. */ } finally { establecerOcupado(false) }
  }

  return (
    <div className="space-y-5">
      <EncabezadoPagina titulo={informe.titulo} descripcion={alcance} volver={{ ruta: '/informes', texto: 'Informes' }}
        acciones={puede('exportar') && tabla.filas.length > 0 && <><Boton variante="principal" icono={FileSpreadsheet} disabled={ocupado} onClick={() => void pedir('excel')}>Excel</Boton><Boton icono={Printer} disabled={ocupado} onClick={() => void pedir('pdf')}>PDF</Boton><Boton icono={FileDown} disabled={ocupado} onClick={() => void pedir('csv')}>CSV</Boton></>} />
      {informe.conFechas && (
        <div className="grid max-w-md grid-cols-1 gap-3 min-[400px]:grid-cols-2">
          <CampoControl etiqueta="Desde"><input type="date" max={hasta} value={desde} onChange={(evento) => { if (evento.target.value) establecerDesde(evento.target.value) }} /></CampoControl>
          <CampoControl etiqueta="Hasta"><input type="date" min={desde} value={hasta} onChange={(evento) => { if (evento.target.value) establecerHasta(evento.target.value) }} /></CampoControl>
        </div>
      )}
      {consulta.isError && <MensajeError reintentar={() => void consulta.refetch()}>{mensajeError(consulta.error)}</MensajeError>}
      {consulta.isPending || isPending ? <Cargando /> : tabla.filas.length === 0 ? <EstadoVacio titulo="Sin datos para este informe">Prueba con otra sede{informe.conFechas ? ' o con más días' : ''}.</EstadoVacio> : (
        <>
          <div tabIndex={0} role="region" aria-label={`Tabla: ${informe.titulo}`} className="panel max-h-[70dvh] overflow-auto">
            <table className="w-full text-left text-sm">
              <thead><tr>{tabla.columnas.map((columna) => <th key={columna} scope="col" className="sticky top-0 whitespace-nowrap border-b border-borde bg-superficie px-3 py-3 font-medium text-tenue">{columna}</th>)}</tr></thead>
              <tbody className="divide-y divide-borde">{tabla.filas.slice(0, 100).map((fila, i) => <tr key={i}>{fila.map((valor, j) => <td key={j} className={`min-w-[6rem] max-w-xs px-3 py-2.5 align-top ${typeof valor === 'number' ? 'tabular-nums' : ''} ${/^\S{1,20}$/.test(String(valor)) ? 'whitespace-nowrap' : ''}`}>{celda(valor)}</td>)}</tr>)}</tbody>
            </table>
          </div>
          <p className="text-sm text-tenue">{plural(tabla.filas.length, 'fila', 'filas')}{tabla.filas.length > 100 && '. Aquí ves las primeras 100; el archivo las incluye todas'}. Para guardar un PDF, elige «Guardar como PDF» en la ventana de impresión.</p>
        </>
      )}
    </div>
  )
}
