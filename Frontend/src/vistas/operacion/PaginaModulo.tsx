import { useDeferredValue, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ChevronRight, CircleAlert, Plus } from 'lucide-react'
import type { ClaveModulo, Registro } from '../../api/contratos/esquemas'
import { mensajeError, usarRegistros, usarSesion } from '../../aplicacion/consultas'
import { Boton, Buscador, Cargando, EncabezadoPagina, EstadoVacio, Insignia, MensajeError, Segmentos } from '../../componentes/ui'
import { cumplimiento, enCurso, MODULO, plazo, tonoEstado } from '../../dominio/modulos'
import { mostrarDia, mostrarPlazo } from '../../lib/fechas'
import { coincide, dinero, mayuscula, numero } from '../../lib/formato'
import { DetalleRegistro } from './DetalleRegistro'
import { NuevoRegistro } from './NuevoRegistro'
import { SaludTecnologica } from './SaludTecnologica'

const POR_PAGINA = 30

function dato(registro: Registro) {
  if (registro.modulo === 'auditorias') {
    const { verificados, total, porcentaje } = cumplimiento(registro)
    return `${verificados} de ${total} · ${numero(porcentaje)} %`
  }
  if (registro.modulo === 'presupuesto') return dinero(Number(registro.datos.costo || 0))
  return ''
}

export function PaginaModulo({ clave }: { clave: ClaveModulo }) {
  const modulo = MODULO[clave]
  const consulta = usarRegistros()
  const { puede } = usarSesion()
  const [parametros, establecerParametros] = useSearchParams()
  const [texto, establecerTexto] = useState('')
  const [estado, establecerEstado] = useState('sin cerrar')
  const [cantidad, establecerCantidad] = useState(POR_PAGINA)
  const busqueda = useDeferredValue(texto)

  const propios = consulta.registros.filter((registro) => registro.modulo === clave)
  const base = propios.filter((registro) => coincide(busqueda, registro.folio, registro.titulo, registro.estado, ...Object.values(registro.datos)))
  const incluye = (registro: Registro, filtro: string) => filtro === 'todos' || (filtro === 'sin cerrar' ? enCurso(registro) : registro.estado === filtro)
  const filtrados = base.filter((registro) => incluye(registro, estado)).sort((a, b) => {
    const vencido = (registro: Registro) => Number(plazo(registro)?.vencido ?? false)
    return Number(enCurso(b)) - Number(enCurso(a)) || vencido(b) - vencido(a) || b.creadoEn.localeCompare(a.creadoEn)
  })
  // El detalle se busca en todas las sedes: puede venir de un enlace o de una alerta.
  const abierto = consulta.todos.find((registro) => registro.modulo === clave && registro.id === parametros.get('registro'))
  const creando = parametros.has('nuevo') && puede(modulo.crear)
  const cerrar = () => establecerParametros({}, { replace: true })
  const opciones = ['sin cerrar', 'todos', ...Object.keys(modulo.estados)].map((valor) => ({ valor, texto: mayuscula(valor), cantidad: base.filter((registro) => incluye(registro, valor)).length })).filter((opcion) => opcion.cantidad > 0 || opcion.valor === estado || opcion.valor === 'todos')

  return (
    <div className="space-y-5">
      <EncabezadoPagina titulo={modulo.titulo} descripcion={modulo.descripcion} acciones={puede(modulo.crear) && <Boton variante="principal" icono={Plus} onClick={() => establecerParametros({ nuevo: '1' })}>{modulo.accion}</Boton>} />
      {clave === 'presupuesto' && <SaludTecnologica />}
      {propios.length > 0 && (
        <div className="space-y-3">
          <Buscador valor={texto} alCambiar={establecerTexto} etiqueta={`Buscar en ${modulo.titulo.toLowerCase()}`} />
          <Segmentos etiqueta="Estado" valor={estado} alCambiar={(valor) => { establecerEstado(valor); establecerCantidad(POR_PAGINA) }} opciones={opciones} />
        </div>
      )}

      {consulta.isPending && <Cargando />}
      {consulta.isError && <MensajeError reintentar={() => void consulta.refetch()}>{mensajeError(consulta.error)}</MensajeError>}
      {consulta.data && filtrados.length === 0 && (
        <EstadoVacio titulo={propios.length ? 'Nada coincide con el filtro' : `Aún no hay registros`} accion={propios.length ? <Boton onClick={() => { establecerTexto(''); establecerEstado('todos') }}>Ver todos</Boton> : puede(modulo.crear) && <Boton variante="principal" onClick={() => establecerParametros({ nuevo: '1' })}>{modulo.accion}</Boton>} />
      )}

      {filtrados.length > 0 && (
        <ul className="panel divide-y divide-borde overflow-hidden">
          {filtrados.slice(0, cantidad).map((registro) => {
            const limite = plazo(registro)
            const extra = dato(registro)
            return (
              <li key={registro.id}>
                <button type="button" onClick={() => establecerParametros({ registro: registro.id })} className="flex w-full items-center gap-3 px-4 py-3 text-left text-sm hover:bg-hundido focus-visible:-outline-offset-2">
                  <span className="min-w-0 flex-1 md:grid md:grid-cols-[minmax(0,1fr)_12rem_10rem] md:items-center md:gap-4">
                    <span className="block min-w-0"><span className="block font-medium">{registro.titulo}</span><span className="block truncate text-tenue">{registro.folio} · {modulo.resumen(registro.datos)}</span></span>
                    <span className="block text-tenue max-md:mt-0.5 max-md:empty:hidden">
                      {limite ? <span title={mostrarDia(limite.fecha)} className={`flex items-center gap-1.5 ${limite.vencido ? 'font-medium text-peligro' : ''}`}>{limite.vencido && <CircleAlert size={15} aria-hidden />}{mayuscula(mostrarPlazo(limite.fecha))}</span> : null}
                      {extra && <span className="block tabular-nums">{extra}</span>}
                    </span>
                    <span className="block max-md:mt-1.5"><Insignia tono={tonoEstado(registro)}>{registro.estado}</Insignia></span>
                  </span>
                  <ChevronRight size={18} className="shrink-0 text-tenue" aria-hidden />
                </button>
              </li>
            )
          })}
        </ul>
      )}
      {filtrados.length > cantidad && <div className="text-center"><Boton onClick={() => establecerCantidad(cantidad + POR_PAGINA)}>Mostrar más</Boton></div>}

      {creando && <NuevoRegistro modulo={modulo} activoInicial={parametros.get('activo')} alCerrar={cerrar} alCrear={(id) => establecerParametros({ registro: id }, { replace: true })} />}
      {abierto && !creando && <DetalleRegistro key={abierto.id} registro={abierto} alCerrar={cerrar} />}
    </div>
  )
}
