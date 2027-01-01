import { createContext, useContext, type ReactNode } from 'react'
import type { ApiCliente } from '../../api/ApiCliente'
import { crearClienteApi } from '../../api/crearClienteApi'

const ContextoApi = createContext<ApiCliente | undefined>(undefined)
const clienteApi = crearClienteApi()

export function ProveedorApi({ children }: { children: ReactNode }) {
  return <ContextoApi.Provider value={clienteApi}>{children}</ContextoApi.Provider>
}

export function usarApi() {
  // oxlint-disable-next-line react-hooks/rules-of-hooks
  const contexto = useContext(ContextoApi)
  if (!contexto) throw new Error('usarApi debe utilizarse dentro de ProveedorApi')
  return contexto
}
