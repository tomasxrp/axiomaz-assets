import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Check, Minus, Plus } from 'lucide-react'
import { ROLES, type Rol, type Usuario } from '../../api/contratos/esquemas'
import { mensajeError, usarAccion, usarSedes } from '../../aplicacion/consultas'
import { usarApi } from '../../aplicacion/proveedores/ProveedorApi'
import { Dialogo } from '../../componentes/Dialogo'
import { Boton, CampoControl, Cargando, EncabezadoPagina, Insignia, MensajeError, Segmentos } from '../../componentes/ui'
import { NOMBRES_ROL, PERMISOS, rolPuede, type Permiso } from '../../dominio/permisos'

type Abierto = { tipo: 'usuario'; usuario?: Usuario } | { tipo: 'cliente' } | { tipo: 'sede'; clienteId: string }

export function PaginaAdministracion() {
  const api = usarApi()
  const [vista, establecerVista] = useState<'usuarios' | 'clientes' | 'permisos'>('usuarios')
  const [abierto, establecerAbierto] = useState<Abierto | null>(null)
  const usuarios = useQuery({ queryKey: ['usuarios'], queryFn: () => api.listarUsuarios() })
  const clientes = useQuery({ queryKey: ['clientes'], queryFn: () => api.listarClientes() })
  const { sedes } = usarSedes()
  const cerrar = () => establecerAbierto(null)
  const falla = usuarios.error ?? clientes.error

  return (
    <div className="space-y-5">
      <EncabezadoPagina titulo="Clientes y usuarios" descripcion="Quién entra, qué puede hacer y en qué sedes."
        acciones={vista === 'usuarios' ? <Boton variante="principal" icono={Plus} onClick={() => establecerAbierto({ tipo: 'usuario' })}>Agregar usuario</Boton> : vista === 'clientes' && <Boton variante="principal" icono={Plus} onClick={() => establecerAbierto({ tipo: 'cliente' })}>Agregar cliente</Boton>} />
      <Segmentos etiqueta="Sección" valor={vista} alCambiar={establecerVista} opciones={[{ valor: 'usuarios', texto: 'Usuarios', cantidad: usuarios.data?.length }, { valor: 'clientes', texto: 'Clientes y sedes', cantidad: clientes.data?.length }, { valor: 'permisos', texto: 'Permisos por perfil' }]} />
      {falla && <MensajeError reintentar={() => { void usuarios.refetch(); void clientes.refetch() }}>{mensajeError(falla)}</MensajeError>}

      {vista === 'usuarios' && (usuarios.isPending ? <Cargando /> : (
        <ul className="panel divide-y divide-borde overflow-hidden">
          {usuarios.data?.map((usuario) => (
            <li key={usuario.id}><button type="button" onClick={() => establecerAbierto({ tipo: 'usuario', usuario })} className="flex w-full flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3 text-left text-sm hover:bg-hundido">
              <span className="min-w-[12rem] flex-1"><span className="block font-medium">{usuario.nombre}</span><span className="block break-all text-tenue">{usuario.correo}</span></span>
              <span className="text-tenue sm:w-72">{NOMBRES_ROL[usuario.rol]} · {usuario.sedesPermitidas.length} {usuario.sedesPermitidas.length === 1 ? 'sede' : 'sedes'}</span>
              <Insignia tono={usuario.activo ? 'exito' : 'neutro'}>{usuario.activo ? 'Activo' : 'Desactivado'}</Insignia>
            </button></li>
          ))}
        </ul>
      ))}

      {vista === 'clientes' && (clientes.isPending ? <Cargando /> : (
        <div className="grid grid-cols-1 items-start gap-5 md:grid-cols-2">
          {clientes.data?.map((cliente) => (
            <section key={cliente.id} className="panel p-5">
              <h2 className="font-semibold">{cliente.nombre}</h2><p className="text-sm text-tenue">Sus códigos empiezan con AZ-{cliente.codigo}</p>
              <ul className="my-4 divide-y divide-borde border-y border-borde text-sm">{sedes.filter((sede) => sede.clienteId === cliente.id).map((sede) => <li key={sede.id} className="py-2.5">{sede.nombre}</li>)}{!sedes.some((sede) => sede.clienteId === cliente.id) && <li className="py-2.5 text-tenue">Sin sedes todavía.</li>}</ul>
              <Boton icono={Plus} onClick={() => establecerAbierto({ tipo: 'sede', clienteId: cliente.id })}>Agregar sede</Boton>
            </section>
          ))}
        </div>
      ))}

      {vista === 'permisos' && (
        <>
          <div className="space-y-4 lg:hidden">{ROLES.map((rol) => <section key={rol} className="panel p-5 text-sm"><h2 className="mb-2 text-base font-semibold">{NOMBRES_ROL[rol]}</h2><ul className="space-y-1.5">{(Object.keys(PERMISOS) as Permiso[]).filter((permiso) => rolPuede(rol, permiso)).map((permiso) => <li key={permiso} className="flex gap-2"><Check size={17} className="mt-0.5 shrink-0 text-exito" aria-hidden />{PERMISOS[permiso]}</li>)}</ul></section>)}</div>
          <div className="panel hidden overflow-x-auto lg:block">
            <table className="w-full text-sm">
              <thead className="border-b border-borde text-tenue"><tr><th scope="col" className="px-4 py-3 text-left font-medium">Permiso</th>{ROLES.map((rol) => <th key={rol} scope="col" className="px-3 py-3 font-medium">{NOMBRES_ROL[rol]}</th>)}</tr></thead>
              <tbody className="divide-y divide-borde">{(Object.keys(PERMISOS) as Permiso[]).map((permiso) => <tr key={permiso}><th scope="row" className="px-4 py-3 text-left font-medium">{PERMISOS[permiso]}</th>{ROLES.map((rol) => <td key={rol} className="px-3 py-3">{rolPuede(rol, permiso) ? <Check size={18} className="mx-auto text-exito" aria-label="Sí" /> : <Minus size={18} className="mx-auto text-tenue" aria-label="No" />}</td>)}</tr>)}</tbody>
            </table>
          </div>
        </>
      )}

      {abierto?.tipo === 'usuario' && <EditarUsuario usuario={abierto.usuario} alCerrar={cerrar} />}
      {abierto?.tipo === 'cliente' && <NuevoCliente alCerrar={cerrar} />}
      {abierto?.tipo === 'sede' && <NuevaSede clienteId={abierto.clienteId} alCerrar={cerrar} />}
    </div>
  )
}

function EditarUsuario({ usuario, alCerrar }: { usuario?: Usuario; alCerrar: () => void }) {
  const api = usarApi()
  const { sedes } = usarSedes()
  const [datos, establecerDatos] = useState<Omit<Usuario, 'id'> & { id?: string }>(usuario ?? { nombre: '', correo: '', rol: 'TECNICO', sedesPermitidas: [], activo: true })
  const guardar = usarAccion(() => api.guardarUsuario(datos), { errorEnPagina: true, exito: 'Usuario guardado.', alTerminar: alCerrar })
  return (
    <Dialogo titulo={usuario ? usuario.nombre : 'Agregar usuario'} alCerrar={alCerrar} pie={<><Boton onClick={alCerrar}>Cancelar</Boton><Boton type="submit" form="usuario" variante="principal" cargando={guardar.isPending} disabled={!datos.nombre.trim() || !datos.correo.trim() || !datos.sedesPermitidas.length}>Guardar usuario</Boton></>}>
      <form id="usuario" className="space-y-4" onSubmit={(evento) => { evento.preventDefault(); guardar.mutate(undefined) }}>
        <CampoControl etiqueta="Nombre"><input type="text" autoComplete="off" value={datos.nombre} onChange={(evento) => establecerDatos({ ...datos, nombre: evento.target.value })} /></CampoControl>
        <CampoControl etiqueta="Correo" ayuda="Debe ser el mismo de su cuenta de Google."><input type="email" autoComplete="off" value={datos.correo} onChange={(evento) => establecerDatos({ ...datos, correo: evento.target.value })} /></CampoControl>
        <CampoControl etiqueta="Perfil"><select value={datos.rol} onChange={(evento) => establecerDatos({ ...datos, rol: evento.target.value as Rol })}>{ROLES.map((rol) => <option key={rol} value={rol}>{NOMBRES_ROL[rol]}</option>)}</select></CampoControl>
        <fieldset><legend className="text-sm font-medium">Sedes que puede ver</legend>{sedes.map((sede) => <label key={sede.id} className="flex min-h-11 items-center gap-3 text-sm"><input type="checkbox" checked={datos.sedesPermitidas.includes(sede.id)} onChange={(evento) => establecerDatos({ ...datos, sedesPermitidas: evento.target.checked ? [...datos.sedesPermitidas, sede.id] : datos.sedesPermitidas.filter((id) => id !== sede.id) })} className="h-5 w-5 accent-[rgb(var(--marca))]" />{sede.nombre}</label>)}</fieldset>
        <label className="flex min-h-11 items-center gap-3 border-t border-borde pt-3 text-sm font-medium"><input type="checkbox" checked={datos.activo} onChange={(evento) => establecerDatos({ ...datos, activo: evento.target.checked })} className="h-5 w-5 accent-[rgb(var(--marca))]" />Puede ingresar al sistema</label>
        {guardar.isError && <MensajeError>{mensajeError(guardar.error)}</MensajeError>}
      </form>
    </Dialogo>
  )
}

function NuevoCliente({ alCerrar }: { alCerrar: () => void }) {
  const api = usarApi()
  const [nombre, establecerNombre] = useState('')
  const [codigo, establecerCodigo] = useState('')
  const guardar = usarAccion(() => api.crearCliente({ nombre, codigo }), { errorEnPagina: true, exito: 'Cliente creado.', alTerminar: alCerrar })
  return (
    <Dialogo titulo="Agregar cliente" alCerrar={alCerrar} pie={<><Boton onClick={alCerrar}>Cancelar</Boton><Boton type="submit" form="cliente" variante="principal" cargando={guardar.isPending} disabled={!nombre.trim() || codigo.length < 2}>Crear cliente</Boton></>}>
      <form id="cliente" className="space-y-4" onSubmit={(evento) => { evento.preventDefault(); guardar.mutate(undefined) }}>
        <CampoControl etiqueta="Nombre"><input type="text" value={nombre} onChange={(evento) => establecerNombre(evento.target.value)} /></CampoControl>
        <CampoControl etiqueta="Código" ayuda="De 2 a 4 letras. Aparece en las etiquetas y no se puede cambiar después."><input type="text" autoCapitalize="characters" value={codigo} onChange={(evento) => establecerCodigo(evento.target.value.replace(/[^a-z]/gi, '').toUpperCase().slice(0, 4))} /></CampoControl>
        {guardar.isError && <MensajeError>{mensajeError(guardar.error)}</MensajeError>}
      </form>
    </Dialogo>
  )
}

function NuevaSede({ clienteId, alCerrar }: { clienteId: string; alCerrar: () => void }) {
  const api = usarApi()
  const [nombre, establecerNombre] = useState('')
  const guardar = usarAccion(() => api.crearSede({ nombre, clienteId }), { errorEnPagina: true, exito: 'Sede creada. Da acceso a quienes deban verla.', alTerminar: alCerrar })
  return (
    <Dialogo titulo="Agregar sede" alCerrar={alCerrar} pie={<><Boton onClick={alCerrar}>Cancelar</Boton><Boton type="submit" form="sede" variante="principal" cargando={guardar.isPending} disabled={!nombre.trim()}>Crear sede</Boton></>}>
      <form id="sede" className="space-y-4" onSubmit={(evento) => { evento.preventDefault(); guardar.mutate(undefined) }}>
        <CampoControl etiqueta="Nombre"><input type="text" value={nombre} onChange={(evento) => establecerNombre(evento.target.value)} /></CampoControl>
        {guardar.isError && <MensajeError>{mensajeError(guardar.error)}</MensajeError>}
      </form>
    </Dialogo>
  )
}
