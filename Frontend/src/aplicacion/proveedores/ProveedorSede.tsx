import { createContext, useContext, useMemo, useState, type ReactNode } from 'react'

const Contexto = createContext<{ sede: string; establecerSede: (sede: string) => void } | undefined>(undefined)

/** Sede con la que se está trabajando. Vacío significa todas las autorizadas. */
export function ProveedorSede({ children }: { children: ReactNode }) {
  const [sede, establecer] = useState(() => localStorage.getItem('axioma-sede') ?? '')
  const valor = useMemo(() => ({
    sede,
    establecerSede: (nueva: string) => {
      establecer(nueva)
      localStorage.setItem('axioma-sede', nueva)
    },
  }), [sede])
  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>
}

export function usarSedeElegida() {
  // oxlint-disable-next-line react-hooks/rules-of-hooks
  const contexto = useContext(Contexto)
  if (!contexto) throw new Error('usarSedeElegida debe utilizarse dentro de ProveedorSede')
  return contexto
}
