import { COLOR_INICIAL, usarTema, type ModoTema } from '../../aplicacion/proveedores/ProveedorTema'
import { usarSedes, usarSesion } from '../../aplicacion/consultas'
import { Boton, Datos, EncabezadoPagina, Segmentos } from '../../componentes/ui'
import { NOMBRES_ROL, PERMISOS, rolPuede, type Permiso } from '../../dominio/permisos'

export function PaginaAjustes() {
  const { colorPrincipal, establecerColorPrincipal, modo, establecerModo } = usarTema()
  const { usuario } = usarSesion()
  const { sedes } = usarSedes()
  return (
    <div className="max-w-3xl space-y-5">
      <EncabezadoPagina titulo="Ajustes" descripcion="Se aplican solo en este dispositivo." />
      <section className="panel space-y-5 p-5">
        <h2 className="font-semibold">Apariencia</h2>
        <div><p className="mb-1.5 text-sm font-medium">Tema</p><Segmentos<ModoTema> etiqueta="Tema" valor={modo} alCambiar={establecerModo} opciones={[{ valor: 'sistema', texto: 'Como el dispositivo' }, { valor: 'claro', texto: 'Claro' }, { valor: 'oscuro', texto: 'Oscuro' }]} /></div>
        <div>
          <label htmlFor="color" className="mb-1.5 block text-sm font-medium">Color principal</label>
          <div className="flex items-center gap-3"><input id="color" type="color" value={colorPrincipal} onChange={(evento) => establecerColorPrincipal(evento.target.value)} className="h-11 w-16 cursor-pointer rounded-lg border border-control bg-superficie p-1" /><Boton onClick={() => establecerColorPrincipal(COLOR_INICIAL)} disabled={colorPrincipal.toUpperCase() === COLOR_INICIAL}>Restablecer</Boton></div>
          <p className="mt-1.5 text-sm text-tenue">El tono se ajusta solo para que los textos se lean bien.</p>
        </div>
      </section>
      {usuario && (
        <section className="panel space-y-4 p-5">
          <h2 className="font-semibold">Tu cuenta</h2>
          <Datos filas={[['Nombre', usuario.nombre], ['Correo', usuario.correo], ['Perfil', NOMBRES_ROL[usuario.rol]], ['Sedes', sedes.map((sede) => sede.nombre).join('\n')], ['Puedes', (Object.keys(PERMISOS) as Permiso[]).filter((permiso) => rolPuede(usuario.rol, permiso)).map((permiso) => PERMISOS[permiso]).join('\n')]]} />
        </section>
      )}
    </div>
  )
}
