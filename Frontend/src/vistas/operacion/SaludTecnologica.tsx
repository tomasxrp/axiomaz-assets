import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { mensajeError, usarAccion, usarActivos, usarRegistros, usarSesion } from '../../aplicacion/consultas'
import { usarApi } from '../../aplicacion/proveedores/ProveedorApi'
import { Dialogo } from '../../componentes/Dialogo'
import { Barra, Boton, CampoControl, MensajeError } from '../../componentes/ui'
import { calcularIst, DIMENSIONES, PESOS_IST } from '../../dominio/ist'
import { dinero, numero } from '../../lib/formato'

export function SaludTecnologica() {
  const api = usarApi()
  const { activos } = usarActivos()
  const { registros } = usarRegistros()
  const { puede } = usarSesion()
  const consulta = useQuery({ queryKey: ['pesos-ist'], queryFn: () => api.obtenerPesosIst() })
  const [editando, establecerEditando] = useState(false)
  const pesos = consulta.data ?? PESOS_IST
  const ist = calcularIst(activos, registros, pesos)
  const inversiones = registros.filter((registro) => registro.modulo === 'presupuesto' && registro.estado !== 'Rechazada')
  const anios = [...new Set(inversiones.map((registro) => registro.datos.anio))].sort()
  const suma = (filas: typeof inversiones) => filas.reduce((total, registro) => total + Number(registro.datos.costoReal || registro.datos.costo || 0), 0)

  return (
    <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
      <section className="panel p-5" aria-labelledby="ist">
        <div className="flex items-start justify-between gap-3">
          <h2 id="ist" className="font-semibold">Índice de Salud Tecnológica</h2>
          {puede('administrar') && <Boton variante="texto" className="-my-2.5 -mr-3" onClick={() => establecerEditando(true)}>Cambiar pesos</Boton>}
        </div>
        <p className="mt-2"><strong className="text-4xl font-semibold tracking-tight">{ist.total === null ? '—' : numero(ist.total)}</strong> <span className="text-tenue">de 100</span></p>
        <ul className="mt-4 space-y-3">
          {ist.dimensiones.map((dimension) => (
            <li key={dimension.clave} title={dimension.fuente} className="text-sm">
              <p className="mb-1 flex justify-between gap-3"><span>{dimension.nombre} <span className="text-tenue">· pesa {dimension.peso} %</span></span><strong className="tabular-nums">{dimension.puntaje === null ? 'Sin datos' : numero(dimension.puntaje)}</strong></p>
              <Barra porcentaje={dimension.puntaje ?? 0} etiqueta={dimension.nombre} tono="bg-marca-texto" />
            </li>
          ))}
        </ul>
        {ist.parcial && <p className="mt-4 text-sm text-tenue">Índice parcial: las dimensiones sin datos no se cuentan y su peso se reparte entre las demás.</p>}
      </section>
      <section className="panel p-5" aria-labelledby="inversion">
        <h2 id="inversion" className="font-semibold">Inversión recomendada</h2>
        {anios.length ? anios.map((anio) => {
          const filas = inversiones.filter((registro) => registro.datos.anio === anio)
          return (
            <div key={anio} className="mt-4 text-sm">
              <p className="text-tenue">{anio}</p><p className="text-2xl font-semibold tracking-tight">{dinero(suma(filas))}</p>
              <dl className="mt-2 space-y-1">{([['Aprobado o ejecutado', filas.filter((registro) => ['Aprobada', 'Ejecutada'].includes(registro.estado))], ['Dentro del canon', filas.filter((registro) => registro.datos.cobertura === 'Incluido en el canon')], ['Adicional', filas.filter((registro) => registro.datos.cobertura === 'Adicional')]] as const).map(([nombre, grupo]) => <div key={nombre} className="flex justify-between gap-3"><dt className="text-tenue">{nombre}</dt><dd className="tabular-nums">{dinero(suma(grupo))}</dd></div>)}</dl>
            </div>
          )
        }) : <p className="mt-2 text-sm text-tenue">Aún no hay recomendaciones.</p>}
      </section>
      {editando && <EditarPesos iniciales={pesos} alCerrar={() => establecerEditando(false)} />}
    </div>
  )
}

function EditarPesos({ iniciales, alCerrar }: { iniciales: Record<string, number>; alCerrar: () => void }) {
  const api = usarApi()
  const [pesos, establecerPesos] = useState<Record<string, string>>(() => Object.fromEntries(DIMENSIONES.map((dimension) => [dimension.clave, String(iniciales[dimension.clave] ?? 0)])))
  const total = Object.values(pesos).reduce((suma, peso) => suma + Number(peso || 0), 0)
  const guardar = usarAccion(() => api.guardarPesosIst(Object.fromEntries(Object.entries(pesos).map(([clave, peso]) => [clave, Number(peso || 0)]))), { errorEnPagina: true, exito: 'Pesos actualizados.', alTerminar: alCerrar })
  return (
    <Dialogo titulo="Pesos del índice" descripcion="Deben sumar 100 %." alCerrar={alCerrar} pie={<><Boton onClick={alCerrar}>Cancelar</Boton><Boton variante="principal" disabled={total !== 100} cargando={guardar.isPending} onClick={() => guardar.mutate(undefined)}>Guardar pesos</Boton></>}>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">{DIMENSIONES.map((dimension) => <CampoControl key={dimension.clave} etiqueta={`${dimension.nombre} (%)`}><input inputMode="numeric" value={pesos[dimension.clave]} onChange={(evento) => establecerPesos({ ...pesos, [dimension.clave]: evento.target.value.replace(/\D/g, '').slice(0, 3) })} /></CampoControl>)}</div>
      <p role="status" className={`mt-4 text-sm font-medium ${total === 100 ? 'text-exito' : 'text-peligro'}`}>Suma: {total} %</p>
      {guardar.isError && <div className="mt-3"><MensajeError>{mensajeError(guardar.error)}</MensajeError></div>}
    </Dialogo>
  )
}
