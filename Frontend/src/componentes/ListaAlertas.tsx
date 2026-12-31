import { Link } from 'react-router-dom'
import { ChevronRight, CircleAlert, Clock } from 'lucide-react'
import type { Alerta } from '../dominio/alertas'

export function ListaAlertas({ alertas }: { alertas: Alerta[] }) {
  return (
    <ul className="panel divide-y divide-borde overflow-hidden">
      {alertas.map((alerta) => (
        <li key={alerta.id}>
          <Link to={alerta.ruta} className="flex min-h-16 items-center gap-3 px-4 py-3 hover:bg-hundido focus-visible:-outline-offset-2">
            {alerta.urgente ? <CircleAlert size={20} className="shrink-0 text-peligro" aria-label="Urgente" /> : <Clock size={20} className="shrink-0 text-tenue" aria-hidden />}
            <span className="min-w-0 flex-1 text-sm"><span className={`block font-medium ${alerta.urgente ? 'text-peligro' : ''}`}>{alerta.titulo}</span><span className="block truncate text-tenue">{alerta.detalle}</span></span>
            <ChevronRight size={18} className="shrink-0 text-tenue" aria-hidden />
          </Link>
        </li>
      ))}
    </ul>
  )
}
