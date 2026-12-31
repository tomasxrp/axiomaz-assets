import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react'
import { CircleAlert, CircleCheck, X } from 'lucide-react'

type Aviso = { id: number; texto: string; tipo: 'exito' | 'error' }
const Contexto = createContext<((texto: string, tipo?: Aviso['tipo']) => void) | undefined>(undefined)

export function ProveedorAvisos({ children }: { children: ReactNode }) {
  const [avisos, establecerAvisos] = useState<Aviso[]>([])
  const siguiente = useRef(0)
  const cerrar = useCallback((id: number) => establecerAvisos((actuales) => actuales.filter((aviso) => aviso.id !== id)), [])
  const avisar = useCallback((texto: string, tipo: Aviso['tipo'] = 'exito') => {
    const id = ++siguiente.current
    establecerAvisos((actuales) => [...actuales.slice(-2), { id, texto, tipo }])
    window.setTimeout(() => cerrar(id), tipo === 'error' ? 9000 : 5000)
  }, [cerrar])

  return (
    <Contexto.Provider value={avisar}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-3 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-50 flex flex-col items-center gap-2 lg:bottom-6 lg:left-auto lg:right-6 lg:items-end">
        {avisos.map((aviso) => (
          <div key={aviso.id} className="panel pointer-events-auto flex w-full max-w-sm items-center gap-3 py-1 pl-4 pr-1 text-sm shadow-flotante">
            {aviso.tipo === 'exito' ? <CircleCheck size={18} className="shrink-0 text-exito" aria-hidden /> : <CircleAlert size={18} className="shrink-0 text-peligro" aria-hidden />}
            <p className="min-w-0 flex-1 py-2">{aviso.texto}</p>
            <button type="button" onClick={() => cerrar(aviso.id)} aria-label="Cerrar aviso" className="grid h-11 w-11 shrink-0 place-items-center rounded-lg text-tenue hover:bg-hundido"><X size={16} aria-hidden /></button>
          </div>
        ))}
      </div>
    </Contexto.Provider>
  )
}

export function usarAvisos() {
  // oxlint-disable-next-line react-hooks/rules-of-hooks
  const avisar = useContext(Contexto)
  if (!avisar) throw new Error('usarAvisos debe utilizarse dentro de ProveedorAvisos')
  return avisar
}
