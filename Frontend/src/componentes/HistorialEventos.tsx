import type { Evento } from '../api/contratos/esquemas'
import { mostrarFechaHora } from '../lib/fechas'
import { EstadoVacio } from './ui'

export function HistorialEventos({ eventos, conReferencia = false }: { eventos: Evento[]; conReferencia?: boolean }) {
  if (!eventos.length) return <EstadoVacio titulo="Sin movimientos">Los cambios quedarán registrados aquí.</EstadoVacio>
  return (
    <ol className="panel divide-y divide-borde">
      {eventos.map((evento) => (
        <li key={evento.id} className="px-4 py-3 text-sm sm:grid sm:grid-cols-[11rem_minmax(0,1fr)] sm:gap-4">
          <p className="text-tenue"><time dateTime={evento.fecha}>{mostrarFechaHora(evento.fecha)}</time><span className="sm:block"><span className="sm:hidden"> · </span>{evento.usuario}</span></p>
          <div className="min-w-0">
            <p className="font-medium">{evento.accion}</p>
            {conReferencia && <p className="break-words text-tenue">{evento.referencia}</p>}
            {evento.cambios.map((cambio) => <p key={cambio.campo} className="mt-1 break-words"><span className="text-tenue">{cambio.campo}:</span> {cambio.antes} → <strong className="font-medium">{cambio.despues}</strong></p>)}
            {evento.motivo && <p className="mt-1 break-words text-tenue">Motivo: {evento.motivo}</p>}
          </div>
        </li>
      ))}
    </ol>
  )
}
