import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { ChevronRight } from 'lucide-react'
import type { Rol } from '../../api/contratos/esquemas'
import { mensajeError, usarSesion } from '../../aplicacion/consultas'
import { usarApi } from '../../aplicacion/proveedores/ProveedorApi'
import { Boton, CampoControl, MensajeError } from '../../componentes/ui'
import { claseBoton } from '../../componentes/estilos'
import { NOMBRES_ROL } from '../../dominio/permisos'

const modoReal = import.meta.env.VITE_API_MODE === 'http'

const ALCANCE: Record<Rol, string> = {
  ADMIN: 'Administra clientes, permisos e informes',
  SUPERVISOR: 'Valida trabajos, audita y cierra',
  TECNICO: 'Registra, mueve y mantiene equipos',
  PRACTICANTE: 'Crea fichas, tickets y cuenta en terreno',
  DIRECTOR: 'Consulta su sede y descarga informes',
  REPRESENTANTE: 'Autoriza bajas e inversiones',
}

export function PaginaAcceso() {
  const api = usarApi()
  const navegar = useNavigate()
  const consultas = useQueryClient()
  const { usuario } = usarSesion()
  const [correo, establecerCorreo] = useState('')
  const [contraseña, establecerContraseña] = useState('')
  const estado = useLocation().state as { desde?: string } | null
  const destino = estado?.desde?.startsWith('/') ? estado.desde : '/inicio'

  const acceso = useMutation({
    mutationFn: (rol?: Rol) => api.iniciarSesion({ correo, contraseña, rol }),
    onSuccess: (nuevo) => {
      consultas.clear()
      consultas.setQueryData(['sesion'], nuevo)
      navegar(destino, { replace: true })
    },
  })

  if (usuario && !acceso.isPending) return <Navigate to={destino} replace />

  return (
    <main className="grid min-h-dvh place-items-center p-4 py-8">
      <section className="w-full max-w-md">
        <span className="grid h-12 w-12 place-items-center rounded-xl bg-marca font-bold text-white">AZ</span>
        <h1 className="mt-4 text-2xl font-semibold tracking-tight">AXIOMA Z Assets</h1>
        <p className="mt-1 text-tenue">{modoReal ? 'Ingresa con tu cuenta de trabajo.' : 'Demostración: elige un perfil para ver lo que puede hacer.'}</p>
        <div className="mt-6 space-y-3">
          {acceso.isError && <MensajeError>{mensajeError(acceso.error)}</MensajeError>}
          {modoReal ? (
            <>
              <a href="/oauth2/authorization/google" className={claseBoton('principal', 'w-full')}>Continuar con Google</a>
              <details className="panel">
                <summary className="min-h-11 cursor-pointer px-4 py-3 text-sm font-medium">Usar cuenta de emergencia</summary>
                <form className="space-y-4 p-4 pt-1" onSubmit={(evento) => { evento.preventDefault(); acceso.mutate(undefined) }}>
                  <CampoControl etiqueta="Correo"><input type="email" required autoComplete="username" value={correo} onChange={(evento) => establecerCorreo(evento.target.value)} /></CampoControl>
                  <CampoControl etiqueta="Contraseña"><input type="password" required autoComplete="current-password" value={contraseña} onChange={(evento) => establecerContraseña(evento.target.value)} /></CampoControl>
                  <Boton type="submit" cargando={acceso.isPending} className="w-full">Ingresar</Boton>
                </form>
              </details>
            </>
          ) : (
            <ul className="panel divide-y divide-borde overflow-hidden">
              {(Object.keys(NOMBRES_ROL) as Rol[]).map((rol) => (
                <li key={rol}>
                  <button type="button" disabled={acceso.isPending} onClick={() => acceso.mutate(rol)} className="flex min-h-16 w-full items-center gap-3 px-4 py-3 text-left hover:bg-hundido focus-visible:-outline-offset-2 disabled:opacity-60">
                    <span className="min-w-0 flex-1"><span className="block font-medium">{NOMBRES_ROL[rol]}</span><span className="block text-sm text-tenue">{ALCANCE[rol]}</span></span>
                    <ChevronRight size={18} className="shrink-0 text-tenue" aria-hidden />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
        {!modoReal && <p className="mt-4 text-sm text-tenue">Los datos son ficticios y se guardan solo en este navegador.</p>}
      </section>
    </main>
  )
}
