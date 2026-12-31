import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { RouterProvider } from 'react-router-dom'
import { ProveedorApi } from './aplicacion/proveedores/ProveedorApi'
import { ProveedorAvisos } from './aplicacion/proveedores/ProveedorAvisos'
import { ProveedorSede } from './aplicacion/proveedores/ProveedorSede'
import { ProveedorTema } from './aplicacion/proveedores/ProveedorTema'
import { rutas } from './aplicacion/enrutador/rutas'

const clienteConsulta = new QueryClient({
  defaultOptions: { queries: { staleTime: 30_000, retry: 1 } },
})

export default function App() {
  return (
    <QueryClientProvider client={clienteConsulta}>
      <ProveedorApi>
        <ProveedorTema>
          <ProveedorSede>
            <ProveedorAvisos>
              <RouterProvider router={rutas} />
            </ProveedorAvisos>
          </ProveedorSede>
        </ProveedorTema>
      </ProveedorApi>
    </QueryClientProvider>
  )
}
