import { Suspense, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { Link, Navigate, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { Bell, Boxes, House, ListTodo, LogOut, Menu, Plus, ScanLine, Search, WifiOff, type LucideIcon } from 'lucide-react'
import { Dialogo } from '../../componentes/Dialogo'
import { Boton, BotonIcono, Cargando, MensajeError } from '../../componentes/ui'
import { claseBoton } from '../../componentes/estilos'
import { NOMBRES_ROL } from '../../dominio/permisos'
import { mensajeError, usarAlertas, usarSedes, usarSesion } from '../consultas'
import { usarApi } from '../proveedores/ProveedorApi'
import { BusquedaGlobal } from './BusquedaGlobal'
import { GRUPOS } from './navegacion'

function escucharConexion(alCambiar: () => void) {
  window.addEventListener('online', alCambiar)
  window.addEventListener('offline', alCambiar)
  return () => {
    window.removeEventListener('online', alCambiar)
    window.removeEventListener('offline', alCambiar)
  }
}

function SelectorSede({ className = '' }: { className?: string }) {
  const { sedes, sedeId, establecerSede } = usarSedes()
  if (sedes.length < 2) return <p className={`truncate text-sm font-medium ${className}`}>{sedes[0]?.nombre}</p>
  return (
    <select aria-label="Sede de trabajo" value={sedeId} onChange={(evento) => establecerSede(evento.target.value)} className={`control ${className}`}>
      <option value="">Todas las sedes</option>
      {sedes.map((sede) => <option key={sede.id} value={sede.id}>{sede.nombre}</option>)}
    </select>
  )
}

function Contador({ cantidad }: { cantidad: number }) {
  if (!cantidad) return null
  return <span className="grid h-5 min-w-5 place-items-center rounded-full bg-peligro-boton px-1 text-xs font-bold tabular-nums text-white">{cantidad > 99 ? '99+' : cantidad}</span>
}

function EnlaceInferior({ ruta, texto, icono: Icono, cantidad = 0 }: { ruta: string; texto: string; icono: LucideIcon; cantidad?: number }) {
  return (
    <NavLink to={ruta} className={({ isActive }) => `relative flex flex-col items-center justify-center gap-0.5 rounded-lg text-xs font-medium ${isActive ? 'text-marca-texto' : 'text-tenue'}`}>
      <Icono size={22} aria-hidden />{texto}
      <span className="absolute left-1/2 top-1 ml-1.5"><Contador cantidad={cantidad} /></span>
    </NavLink>
  )
}

export function DiseñoAplicacion() {
  const { usuario, isPending, isError, error, refetch, puede } = usarSesion()
  const ubicacion = useLocation()
  if (isPending) return <main className="mx-auto max-w-3xl p-6"><Cargando /></main>
  if (isError) return <main className="mx-auto max-w-lg p-6"><MensajeError reintentar={() => void refetch()}>{mensajeError(error)}</MensajeError></main>
  if (!usuario) return <Navigate to="/acceso" replace state={{ desde: `${ubicacion.pathname}${ubicacion.search}` }} />
  return <Marco usuario={{ nombre: usuario.nombre, rol: NOMBRES_ROL[usuario.rol] }} puede={puede} />
}

function Marco({ usuario, puede }: { usuario: { nombre: string; rol: string }; puede: ReturnType<typeof usarSesion>['puede'] }) {
  const api = usarApi()
  const consultas = useQueryClient()
  const navegar = useNavigate()
  const { pathname } = useLocation()
  const alertas = usarAlertas()
  const conectado = useSyncExternalStore(escucharConexion, () => navigator.onLine)
  const principal = useRef<HTMLElement>(null)
  const primeraVista = useRef(true)
  const [abierto, establecerAbierto] = useState<'busqueda' | 'menu' | null>(null)
  const mias = alertas.filter((alerta) => alerta.mia).length
  const grupos = GRUPOS.map((grupo) => ({ ...grupo, enlaces: grupo.enlaces.filter((enlace) => !enlace.permiso || puede(enlace.permiso)) })).filter((grupo) => grupo.enlaces.length)

  useEffect(() => {
    const manejarAtajo = (evento: KeyboardEvent) => {
      if ((evento.ctrlKey || evento.metaKey) && evento.key.toLowerCase() === 'k' && !document.querySelector('dialog[open]')) {
        evento.preventDefault()
        establecerAbierto('busqueda')
      }
    }
    window.addEventListener('keydown', manejarAtajo)
    return () => window.removeEventListener('keydown', manejarAtajo)
  }, [])

  useEffect(() => {
    if (primeraVista.current) {
      primeraVista.current = false
      return
    }
    window.scrollTo(0, 0)
    principal.current?.focus({ preventScroll: true })
  }, [pathname])

  async function salir() {
    try {
      await api.cerrarSesion()
    } finally {
      // Nada de la cuenta anterior debe quedar a la vista de la siguiente.
      consultas.clear()
      consultas.setQueryData(['sesion'], null)
      navegar('/acceso', { replace: true })
    }
  }

  return (
    <div className="min-h-dvh">
      <a href="#contenido" className="fixed left-3 top-3 z-50 -translate-y-20 rounded-lg bg-marca px-4 py-3 text-sm font-semibold text-white focus:translate-y-0">Saltar al contenido</a>

      <aside className="fixed inset-y-0 left-0 z-20 hidden w-64 flex-col border-r border-borde bg-superficie lg:flex">
        <Link to="/inicio" className="flex h-16 shrink-0 items-center gap-3 border-b border-borde px-5 font-semibold"><span className="grid h-9 w-9 place-items-center rounded-lg bg-marca text-sm font-bold text-white">AZ</span>AXIOMA Z Assets</Link>
        <nav className="min-h-0 flex-1 space-y-4 overflow-y-auto px-3 py-4" aria-label="Navegación principal">
          {grupos.map((grupo) => (
            <div key={grupo.nombre}>
              <p className="mb-1 px-3 text-xs font-medium text-tenue">{grupo.nombre}</p>
              {grupo.enlaces.map(({ etiqueta, ruta, icono: Icono }) => (
                <NavLink key={ruta} to={ruta} className={({ isActive }) => `flex min-h-9 items-center gap-3 rounded-lg px-3 text-sm ${isActive ? 'bg-marca-suave font-semibold text-marca-texto' : 'font-medium text-tenue hover:bg-hundido hover:text-texto'}`}>
                  <Icono size={17} aria-hidden /><span className="flex-1">{etiqueta}</span>
                  {ruta === '/tareas' && <Contador cantidad={mias} />}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>
        <div className="flex items-center gap-2 border-t border-borde p-3 pl-5">
          <div className="min-w-0 flex-1 text-sm"><p className="truncate font-medium">{usuario.nombre}</p><p className="truncate text-xs text-tenue">{usuario.rol}</p></div>
          <BotonIcono icono={LogOut} etiqueta="Cerrar sesión" onClick={salir} />
        </div>
      </aside>

      <div className="lg:pl-64">
        <header className="sticky top-0 z-10 border-b border-borde bg-superficie pt-[env(safe-area-inset-top)]">
          <div className="mx-auto flex h-16 max-w-7xl items-center gap-2 px-4 lg:px-8">
            <Link to="/inicio" aria-label="AXIOMA Z Assets, ir al inicio" className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-marca text-sm font-bold text-white lg:hidden">AZ</Link>
            <div className="min-w-0 flex-1 sm:max-w-56"><SelectorSede /></div>
            <button type="button" onClick={() => establecerAbierto('busqueda')} className="ml-auto hidden min-h-11 w-full max-w-sm items-center gap-2 rounded-lg border border-control px-3 text-left text-sm text-tenue hover:bg-hundido md:flex">
              <Search size={17} aria-hidden /><span className="flex-1 truncate">Buscar activo, folio o sección</span><kbd className="font-sans text-xs">Ctrl K</kbd>
            </button>
            <BotonIcono icono={Search} etiqueta="Buscar" onClick={() => establecerAbierto('busqueda')} className="ml-auto md:hidden" />
            <Link to="/tareas" aria-label={`Tareas y alertas: ${alertas.length}`} className="relative hidden h-11 w-11 shrink-0 place-items-center rounded-lg text-tenue hover:bg-hundido lg:grid"><Bell size={20} aria-hidden />{alertas.some((alerta) => alerta.urgente) && <span className="absolute right-2.5 top-2.5 h-2.5 w-2.5 rounded-full border-2 border-superficie bg-peligro-boton" />}</Link>
            {puede('activos.crear') && <Link to="/activos/nuevo" aria-label="Nuevo activo" className={claseBoton('principal', 'shrink-0 max-sm:w-11 max-sm:px-0')}><Plus size={18} aria-hidden /><span className="hidden sm:inline">Nuevo activo</span></Link>}
          </div>
          {!conectado && <p role="status" className="flex items-center justify-center gap-2 bg-aviso-suave px-4 py-2 text-sm font-medium text-aviso"><WifiOff size={16} aria-hidden />Sin conexión: puedes consultar lo ya cargado, pero no guardar en el servidor.</p>}
        </header>

        <main id="contenido" ref={principal} tabIndex={-1} className="mx-auto max-w-7xl px-4 pb-[calc(7rem+env(safe-area-inset-bottom))] pt-5 lg:px-8 lg:pb-12 lg:pt-8">
          <Suspense fallback={<Cargando />}><Outlet /></Suspense>
        </main>
      </div>

      <nav className="fixed inset-x-0 bottom-0 z-20 border-t border-borde bg-superficie pb-[env(safe-area-inset-bottom)] lg:hidden" aria-label="Navegación móvil">
        <div className="mx-auto grid h-[4.5rem] max-w-lg grid-cols-5 px-2">
          <EnlaceInferior ruta="/inicio" texto="Inicio" icono={House} />
          <EnlaceInferior ruta="/activos" texto="Activos" icono={Boxes} />
          <NavLink to="/escanear" className="flex flex-col items-center justify-end gap-0.5 pb-3 text-xs font-medium text-marca-texto"><span className="-mt-6 grid h-14 w-14 place-items-center rounded-full border-4 border-superficie bg-marca text-white"><ScanLine size={24} aria-hidden /></span>Escanear</NavLink>
          <EnlaceInferior ruta="/tareas" texto="Tareas" icono={ListTodo} cantidad={mias} />
          <button type="button" onClick={() => establecerAbierto('menu')} aria-haspopup="dialog" className="flex flex-col items-center justify-center gap-0.5 rounded-lg text-xs font-medium text-tenue"><Menu size={22} aria-hidden />Más</button>
        </div>
      </nav>

      {abierto === 'busqueda' && <BusquedaGlobal alCerrar={() => establecerAbierto(null)} />}
      {abierto === 'menu' && (
        <Dialogo titulo={usuario.nombre} descripcion={usuario.rol} alCerrar={() => establecerAbierto(null)} pie={<Boton icono={LogOut} onClick={salir}>Cerrar sesión</Boton>}>
          <nav aria-label="Todas las secciones" className="space-y-5">
            {grupos.map((grupo) => (
              <div key={grupo.nombre}>
                <p className="mb-1.5 text-sm font-medium text-tenue">{grupo.nombre}</p>
                <div className="grid grid-cols-2 gap-2">
                  {grupo.enlaces.map(({ etiqueta, ruta, icono: Icono }) => (
                    <NavLink key={ruta} to={ruta} onClick={() => establecerAbierto(null)} className={({ isActive }) => `flex min-h-12 items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium ${isActive ? 'bg-marca-suave text-marca-texto' : 'bg-hundido'}`}><Icono size={18} className="shrink-0" aria-hidden /><span className="min-w-0">{etiqueta}</span></NavLink>
                  ))}
                </div>
              </div>
            ))}
          </nav>
        </Dialogo>
      )}
    </div>
  )
}
