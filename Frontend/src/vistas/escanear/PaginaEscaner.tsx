import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { usarActivos, usarSesion } from '../../aplicacion/consultas'
import { LectorCodigo } from '../../componentes/LectorCodigo'
import { Boton, CampoControl, EncabezadoPagina } from '../../componentes/ui'
import { claseBoton } from '../../componentes/estilos'
import { buscarPorCodigo } from '../../dominio/catalogo'

export function PaginaEscaner() {
  const navegar = useNavigate()
  const { todos, isPending } = usarActivos()
  const { puede } = usarSesion()
  const [codigo, establecerCodigo] = useState('')
  const [noEncontrado, establecerNoEncontrado] = useState('')

  function resolver(texto: string) {
    const activo = buscarPorCodigo(texto, todos)
    if (activo) navegar(`/activos/${activo.id}`)
    else establecerNoEncontrado(texto.trim())
  }

  const esEnlace = /^https?:/i.test(noEncontrado)

  return (
    <div className="mx-auto max-w-lg space-y-5">
      <EncabezadoPagina titulo="Escanear activo" descripcion="Lee el QR o el código de barras y abre su ficha." />
      <section className="panel p-4"><LectorCodigo alLeer={resolver} /></section>
      {noEncontrado && (
        <section role="alert" className="rounded-xl bg-aviso-suave p-4 text-sm text-aviso">
          <p className="break-all font-semibold">«{noEncontrado}» no corresponde a un activo de tus sedes.</p>
          {!esEnlace && puede('activos.crear') && <Link to={`/activos/nuevo?serie=${encodeURIComponent(noEncontrado)}`} className={claseBoton('secundario', 'mt-3 w-full')}>Registrar con esta serie</Link>}
        </section>
      )}
      <form className="panel space-y-3 p-4" onSubmit={(evento) => { evento.preventDefault(); if (codigo.trim()) resolver(codigo) }}>
        <CampoControl etiqueta="Escribir el código" ayuda="Código AZ, código del cliente o número de serie."><input type="text" value={codigo} onChange={(evento) => { establecerCodigo(evento.target.value); establecerNoEncontrado('') }} placeholder="AZ-AC-000001" autoCapitalize="characters" autoComplete="off" spellCheck={false} enterKeyHint="go" /></CampoControl>
        <Boton type="submit" disabled={!codigo.trim() || isPending} className="w-full">Abrir ficha</Boton>
      </form>
    </div>
  )
}
