import { useDeferredValue, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Dialogo } from '../../componentes/Dialogo'
import { Buscador } from '../../componentes/ui'
import { buscarPorCodigo, lugar } from '../../dominio/catalogo'
import { MODULO } from '../../dominio/modulos'
import { coincide } from '../../lib/formato'
import { usarActivos, usarRegistros, usarSedes, usarSesion, usarUbicaciones } from '../consultas'
import { GRUPOS } from './navegacion'

type Resultado = { id: string; titulo: string; detalle: string; ruta: string }

export function BusquedaGlobal({ alCerrar }: { alCerrar: () => void }) {
  const navegar = useNavigate()
  const { todos } = usarActivos()
  const { todos: registros } = usarRegistros()
  const { sedes } = usarSedes()
  const { ubicaciones } = usarUbicaciones()
  const { puede } = usarSesion()
  const [texto, establecerTexto] = useState('')
  const [marcado, establecerMarcado] = useState(0)
  const busqueda = useDeferredValue(texto)

  const paginas: Resultado[] = GRUPOS.flatMap((grupo) => grupo.enlaces)
    .filter((enlace) => (!enlace.permiso || puede(enlace.permiso)) && coincide(busqueda, enlace.etiqueta))
    .map((enlace) => ({ id: enlace.ruta, titulo: enlace.etiqueta, detalle: 'Ir a la sección', ruta: enlace.ruta }))
  const exacto = buscarPorCodigo(busqueda, todos)
  const activos: Resultado[] = busqueda ? [...new Set([...(exacto ? [exacto] : []), ...todos.filter((activo) => coincide(busqueda, activo.nombre, activo.codigo, activo.codigoCliente, activo.serie, activo.marca, activo.modelo, activo.custodio))])]
    .slice(0, 8).map((activo) => ({ id: activo.id, titulo: activo.nombre, detalle: `${activo.codigo} · ${lugar(activo, sedes, ubicaciones)}`, ruta: `/activos/${activo.id}` })) : []
  const operaciones: Resultado[] = busqueda ? registros.filter((registro) => coincide(busqueda, registro.folio, registro.titulo, registro.datos.persona ?? '')).slice(0, 5)
    .map((registro) => ({ id: registro.id, titulo: `${registro.folio} · ${registro.titulo}`, detalle: `${MODULO[registro.modulo].titulo} · ${registro.estado}`, ruta: `/${registro.modulo}?registro=${registro.id}` })) : []
  const grupos = [{ nombre: 'Activos', filas: activos }, { nombre: 'Registros', filas: operaciones }, { nombre: 'Secciones', filas: paginas.slice(0, busqueda ? 5 : 20) }].filter((grupo) => grupo.filas.length)
  const resultados = grupos.flatMap((grupo) => grupo.filas)

  useEffect(() => { document.getElementById(`resultado-${marcado}`)?.scrollIntoView({ block: 'nearest' }) }, [marcado])

  function abrir(resultado: Resultado | undefined) {
    if (!resultado) return
    alCerrar()
    navegar(resultado.ruta)
  }

  return (
    <Dialogo titulo="Buscar" alCerrar={alCerrar} ancho="sm:max-w-xl">
      <div onKeyDown={(evento) => {
        if (evento.key === 'ArrowDown') { evento.preventDefault(); establecerMarcado(Math.min(marcado + 1, resultados.length - 1)) }
        if (evento.key === 'ArrowUp') { evento.preventDefault(); establecerMarcado(Math.max(marcado - 1, 0)) }
        if (evento.key === 'Enter' && evento.target instanceof HTMLInputElement) { evento.preventDefault(); abrir(resultados[marcado]) }
      }}>
        <Buscador enfocar valor={texto} alCambiar={(valor) => { establecerTexto(valor); establecerMarcado(0) }} etiqueta="Activo, serie, folio, persona o sección" />
      </div>
      <div className="mt-3 min-h-60">
        {resultados.length === 0 && <p className="py-6 text-center text-sm text-tenue">Nada coincide con «{busqueda}».</p>}
        {grupos.map((grupo) => (
          <section key={grupo.nombre} className="mt-3">
            <h3 className="mb-1 text-sm font-semibold text-tenue">{grupo.nombre}</h3>
            <ul>
              {grupo.filas.map((resultado) => {
                const indice = resultados.indexOf(resultado)
                return (
                  <li key={resultado.id}>
                    <button id={`resultado-${indice}`} type="button" onClick={() => abrir(resultado)} onMouseMove={() => establecerMarcado(indice)} className={`block min-h-11 w-full rounded-lg px-3 py-2 text-left text-sm ${indice === marcado ? 'bg-marca-suave' : ''}`}>
                      <span className="block truncate font-medium">{resultado.titulo}</span>
                      <span className="block truncate text-tenue">{resultado.detalle}</span>
                    </button>
                  </li>
                )
              })}
            </ul>
          </section>
        ))}
      </div>
    </Dialogo>
  )
}
