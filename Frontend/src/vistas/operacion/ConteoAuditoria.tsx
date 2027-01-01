import { useState } from 'react'
import { ScanLine } from 'lucide-react'
import type { Esperado, Registro } from '../../api/contratos/esquemas'
import type { LecturaConteo, RespuestaConteo } from '../../api/ApiCliente'
import { mensajeError, usarAccion, usarActivos, usarSedes, usarSesion, usarUbicaciones } from '../../aplicacion/consultas'
import { usarApi } from '../../aplicacion/proveedores/ProveedorApi'
import { LectorCodigo } from '../../componentes/LectorCodigo'
import { Barra, Boton, Insignia, MensajeError, Segmentos } from '../../componentes/ui'
import { lugar } from '../../dominio/catalogo'
import { cumplimiento, type Tono } from '../../dominio/modulos'
import { numero } from '../../lib/formato'

const TONO_RESULTADO: Record<Esperado['resultado'], Tono> = { pendiente: 'neutro', verificado: 'exito', deterioro: 'aviso', 'ubicación incorrecta': 'aviso', faltante: 'peligro' }
const AVISO: Record<RespuestaConteo['aviso'], { texto: string; clase: string }> = {
  verificado: { texto: 'contado', clase: 'bg-exito-suave text-exito' },
  repetido: { texto: 'ya estaba contado', clase: 'bg-hundido text-texto' },
  sobrante: { texto: 'no estaba en la lista: queda como sobrante', clase: 'bg-aviso-suave text-aviso' },
  actualizado: { texto: 'actualizado', clase: 'bg-hundido text-texto' },
}

export function ConteoAuditoria({ registro }: { registro: Registro }) {
  const api = usarApi()
  const { todos } = usarActivos()
  const { sedes } = usarSedes()
  const { ubicaciones } = usarUbicaciones()
  const { puede } = usarSesion()
  const [camara, establecerCamara] = useState(false)
  const [codigo, establecerCodigo] = useState('')
  const [vista, establecerVista] = useState<'pendientes' | 'contados' | 'sobrantes'>(registro.estado === 'Abierta' ? 'pendientes' : 'contados')
  const [ultimo, establecerUltimo] = useState<{ codigo: string; aviso: RespuestaConteo['aviso'] } | null>(null)
  const contar = usarAccion((lectura: LecturaConteo) => api.registrarConteo(registro.id, lectura), { errorEnPagina: true })
  const conteo = registro.conteo ?? { esperados: [], sobrantes: [] }
  const { verificados, total, porcentaje } = cumplimiento(registro)
  const abierta = registro.estado === 'Abierta' && puede('contar')
  const pendientes = conteo.esperados.filter((item) => item.resultado === 'pendiente')
  const contados = conteo.esperados.filter((item) => item.resultado !== 'pendiente')
  const lista = vista === 'pendientes' ? pendientes : contados

  function leer(texto: string) {
    if (!texto.trim()) return
    contar.mutate({ codigo: texto }, { onSuccess: ({ aviso }) => {
      const id = /\/activos\/([^/?#]+)/.exec(texto)?.[1]
      establecerUltimo({ codigo: todos.find((activo) => activo.id === id)?.codigo ?? texto.trim(), aviso })
      establecerCodigo('')
    } })
  }

  return (
    <section className="space-y-4">
      <div>
        <p className="mb-2 flex flex-wrap items-baseline justify-between gap-x-3 text-sm"><span><strong className="text-2xl font-semibold">{numero(porcentaje)} %</strong> de cumplimiento</span><span className="text-tenue">{verificados} de {total} verificados</span></p>
        <Barra porcentaje={porcentaje} etiqueta="Cumplimiento" />
      </div>
      {abierta && (
        <div className="space-y-3">
          {camara && <LectorCodigo continuo alLeer={leer} />}
          <form className="flex gap-2" onSubmit={(evento) => { evento.preventDefault(); leer(codigo) }}>
            <input aria-label="Código o serie" placeholder="Código o serie" autoComplete="off" autoCapitalize="characters" value={codigo} onChange={(evento) => establecerCodigo(evento.target.value)} className="control min-w-0 flex-1" />
            <Boton type="submit" disabled={!codigo.trim() || contar.isPending}>Contar</Boton>
            {!camara && <Boton variante="principal" icono={ScanLine} onClick={() => establecerCamara(true)}><span className="max-sm:sr-only">Cámara</span></Boton>}
          </form>
          <div aria-live="assertive">{ultimo && <p className={`rounded-lg px-4 py-3 text-sm font-medium ${AVISO[ultimo.aviso].clase}`}><span className="break-all">{ultimo.codigo}</span>: {AVISO[ultimo.aviso].texto}.</p>}</div>
          {contar.isError && <MensajeError>{mensajeError(contar.error)}</MensajeError>}
        </div>
      )}
      <Segmentos etiqueta="Resultado del conteo" valor={vista} alCambiar={establecerVista} opciones={[...(pendientes.length || registro.estado === 'Abierta' ? [{ valor: 'pendientes' as const, texto: 'Por contar', cantidad: pendientes.length }] : []), { valor: 'contados', texto: registro.estado === 'Abierta' ? 'Contados' : 'Esperados', cantidad: contados.length }, { valor: 'sobrantes', texto: 'Sobrantes', cantidad: conteo.sobrantes.length }]} />
      {vista === 'sobrantes' ? (
        conteo.sobrantes.length ? <ul className="divide-y divide-borde rounded-lg border border-borde text-sm">{conteo.sobrantes.map((item) => <li key={item.codigo} className="break-all px-4 py-3"><span className="font-medium">{item.codigo}</span><span className="block break-normal text-tenue">{item.activoId ? todos.find((activo) => activo.id === item.activoId)?.nombre : 'No está en el inventario'}</span></li>)}</ul> : <p className="text-sm text-tenue">No se encontraron sobrantes.</p>
      ) : lista.length ? (
        <ul className="divide-y divide-borde rounded-lg border border-borde text-sm">
          {lista.map((item) => {
            const activo = todos.find((candidato) => candidato.id === item.activoId)
            return (
              <li key={item.activoId} className="flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3">
                <span className="min-w-[10rem] flex-1"><span className="block font-medium">{activo?.nombre ?? 'Activo no disponible'}</span><span className="block text-tenue">{activo && `${activo.codigo} · ${lugar(activo, sedes, ubicaciones)}`}</span></span>
                {abierta ? (
                  <select aria-label={`Resultado de ${activo?.nombre}`} value={item.resultado} disabled={contar.isPending} onChange={(evento) => contar.mutate({ activoId: item.activoId, resultado: evento.target.value as Esperado['resultado'] })} className="control w-full sm:w-48">
                    <option value="pendiente">Por contar</option><option value="verificado">Verificado</option><option value="deterioro">Con deterioro</option><option value="ubicación incorrecta">Ubicación incorrecta</option>
                  </select>
                ) : <Insignia tono={TONO_RESULTADO[item.resultado]}>{item.resultado}</Insignia>}
              </li>
            )
          })}
        </ul>
      ) : <p className="text-sm text-tenue">{vista === 'pendientes' ? 'Todo contado. Ya se puede cerrar la campaña.' : 'Aún no se cuenta ningún activo.'}</p>}
    </section>
  )
}
