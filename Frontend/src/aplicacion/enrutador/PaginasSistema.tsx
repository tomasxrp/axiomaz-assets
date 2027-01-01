import type { ReactNode } from 'react'
import { Link, useRouteError } from 'react-router-dom'
import { EncabezadoPagina, EstadoVacio } from '../../componentes/ui'
import { claseBoton } from '../../componentes/estilos'
import type { Permiso } from '../../dominio/permisos'
import { usarSesion } from '../consultas'

const irInicio = <Link to="/inicio" className={claseBoton('principal')}>Ir al inicio</Link>

export function PaginaNoEncontrada() {
  return <div className="space-y-5"><EncabezadoPagina titulo="Página no encontrada" /><EstadoVacio titulo="Esta dirección no existe" accion={irInicio}>Puede que el enlace esté incompleto o haya cambiado.</EstadoVacio></div>
}

export function PaginaFalla() {
  const error = useRouteError()
  console.error(error)
  return (
    <main className="mx-auto max-w-lg p-6 pt-20">
      <EstadoVacio titulo="Esta pantalla dejó de funcionar" accion={<button type="button" onClick={() => window.location.reload()} className={claseBoton('principal')}>Recargar</button>}>Tus datos guardados no se perdieron. Si vuelve a ocurrir, avisa a soporte.</EstadoVacio>
    </main>
  )
}

export function ConPermiso({ permiso, children }: { permiso: Permiso; children: ReactNode }) {
  const { puede } = usarSesion()
  if (puede(permiso)) return children
  return <div className="space-y-5"><EncabezadoPagina titulo="Sin acceso" /><EstadoVacio titulo="Tu perfil no incluye esta sección" accion={irInicio}>Si la necesitas, pide el permiso a la administración.</EstadoVacio></div>
}
