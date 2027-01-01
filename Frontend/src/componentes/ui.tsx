import { cloneElement, useEffect, useId, type ButtonHTMLAttributes, type ReactElement, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { CircleAlert, LoaderCircle, Search, X, type LucideIcon } from 'lucide-react'
import type { Tono } from '../dominio/modulos'
import { claseBoton, TONO, type VarianteBoton } from './estilos'

export function Boton({ variante, icono: Icono, cargando, className = '', children, ...resto }: ButtonHTMLAttributes<HTMLButtonElement> & { variante?: VarianteBoton; icono?: LucideIcon; cargando?: boolean }) {
  return (
    <button type="button" {...resto} disabled={resto.disabled || cargando} aria-busy={cargando || undefined} className={claseBoton(variante, className)}>
      {cargando ? <LoaderCircle size={17} className="shrink-0 animate-spin" aria-hidden /> : Icono && <Icono size={17} className="shrink-0" aria-hidden />}
      {children}
    </button>
  )
}

export function BotonIcono({ icono: Icono, etiqueta, className = '', ...resto }: ButtonHTMLAttributes<HTMLButtonElement> & { icono: LucideIcon; etiqueta: string }) {
  return (
    <button type="button" {...resto} aria-label={etiqueta} title={etiqueta} className={`grid h-11 w-11 shrink-0 place-items-center rounded-lg text-tenue hover:bg-hundido hover:text-texto ${className}`}>
      <Icono size={20} aria-hidden />
    </button>
  )
}

export function Insignia({ tono = 'neutro', children }: { tono?: Tono; children: ReactNode }) {
  return <span className={`inline-flex max-w-full items-center rounded-md px-2 py-0.5 text-xs font-semibold first-letter:uppercase ${TONO[tono]}`}><span className="block truncate first-letter:uppercase">{children}</span></span>
}

export function EncabezadoPagina({ titulo, descripcion, acciones, volver }: { titulo: string; descripcion?: ReactNode; acciones?: ReactNode; volver?: { ruta: string; texto: string } }) {
  useEffect(() => {
    document.title = `${titulo} · AXIOMA Z Assets`
  }, [titulo])
  return (
    <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
      <div className="min-w-0">
        {volver && <Link to={volver.ruta} className="mb-1 inline-flex min-h-11 items-center text-sm font-medium text-marca-texto hover:underline sm:min-h-8">← {volver.texto}</Link>}
        <h1 className="text-2xl font-semibold tracking-tight">{titulo}</h1>
        {descripcion && <div className="mt-1 text-sm text-tenue">{descripcion}</div>}
      </div>
      {acciones && <div className="flex shrink-0 flex-wrap gap-2 [&>*]:flex-1 sm:[&>*]:flex-none">{acciones}</div>}
    </header>
  )
}

export function EstadoVacio({ titulo, children, accion }: { titulo: string; children?: ReactNode; accion?: ReactNode }) {
  return (
    <div className="panel px-6 py-10 text-center">
      <p className="font-semibold">{titulo}</p>
      {children && <p className="mx-auto mt-1 max-w-md text-sm text-tenue">{children}</p>}
      {accion && <div className="mt-4 flex justify-center">{accion}</div>}
    </div>
  )
}

export function MensajeError({ children, reintentar }: { children: ReactNode; reintentar?: () => void }) {
  return (
    <div role="alert" className="flex flex-wrap items-center gap-3 rounded-lg bg-peligro-suave px-4 py-3 text-sm text-peligro">
      <CircleAlert size={18} className="shrink-0" aria-hidden />
      <p className="min-w-0 flex-1">{children}</p>
      {reintentar && <button type="button" onClick={reintentar} className="min-h-11 font-semibold underline">Reintentar</button>}
    </div>
  )
}

export function Cargando({ filas = 4 }: { filas?: number }) {
  return (
    <div role="status" className="space-y-3">
      <span className="sr-only">Cargando…</span>
      {Array.from({ length: filas }, (_, indice) => <div key={indice} className="h-20 animate-pulse rounded-xl bg-hundido" />)}
    </div>
  )
}

/** Une etiqueta, ayuda y error con su control, para que también los anuncie un lector de pantalla. */
export function CampoControl({ etiqueta, ayuda, error, opcional, children, className = '' }: { etiqueta: string; ayuda?: string; error?: string; opcional?: boolean; className?: string; children: ReactElement<{ id?: string; className?: string; 'aria-invalid'?: boolean; 'aria-describedby'?: string }> }) {
  const id = useId()
  const descripcion = error ? `${id}-error` : ayuda ? `${id}-ayuda` : undefined
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium">{etiqueta}{opcional && <span className="font-normal text-tenue"> (opcional)</span>}</label>
      {cloneElement(children, { id, className: `control ${children.props.className ?? ''}`, 'aria-invalid': Boolean(error), 'aria-describedby': descripcion })}
      {error ? <p id={`${id}-error`} className="mt-1 text-sm text-peligro">{error}</p> : ayuda && <p id={`${id}-ayuda`} className="mt-1 text-sm text-tenue">{ayuda}</p>}
    </div>
  )
}

export function Buscador({ valor, alCambiar, etiqueta, className = '', enfocar = false }: { valor: string; alCambiar: (valor: string) => void; etiqueta: string; className?: string; enfocar?: boolean }) {
  return (
    <div className={`relative ${className}`}>
      <Search size={18} aria-hidden className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-tenue" />
      <input type="search" data-foco={enfocar || undefined} value={valor} onChange={(evento) => alCambiar(evento.target.value)} aria-label={etiqueta} placeholder={etiqueta} enterKeyHint="search" className="control pl-10 pr-11 [&::-webkit-search-cancel-button]:hidden" />
      {valor && <button type="button" onClick={() => alCambiar('')} aria-label="Borrar búsqueda" className="absolute right-0 top-0 grid h-11 w-11 place-items-center text-tenue"><X size={17} aria-hidden /></button>}
    </div>
  )
}

export function Segmentos<T extends string>({ valor, opciones, alCambiar, etiqueta }: { valor: T; opciones: { valor: T; texto: string; cantidad?: number }[]; alCambiar: (valor: T) => void; etiqueta: string }) {
  return (
    <div role="group" aria-label={etiqueta} className="-mx-4 flex gap-1 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:px-0">
      {opciones.map((opcion) => (
        <button key={opcion.valor} type="button" aria-pressed={valor === opcion.valor} onClick={() => alCambiar(opcion.valor)} className={`min-h-11 shrink-0 rounded-lg px-3 text-sm font-medium sm:min-h-9 ${valor === opcion.valor ? 'bg-marca-suave text-marca-texto' : 'text-tenue hover:bg-hundido'}`}>
          {opcion.texto}{opcion.cantidad !== undefined && <span className="ml-1.5 tabular-nums opacity-80">{opcion.cantidad}</span>}
        </button>
      ))}
    </div>
  )
}

export function Barra({ porcentaje, etiqueta, tono = 'bg-marca' }: { porcentaje: number; etiqueta: string; tono?: string }) {
  const valor = Math.max(0, Math.min(100, porcentaje))
  return (
    <div role="progressbar" aria-label={etiqueta} aria-valuenow={Math.round(valor)} aria-valuemin={0} aria-valuemax={100} className="h-2 overflow-hidden rounded-full bg-hundido">
      <div className={`h-full rounded-full ${tono}`} style={{ width: `${valor}%` }} />
    </div>
  )
}

export function Datos({ filas }: { filas: [string, ReactNode][] }) {
  return (
    <dl className="grid grid-cols-1 gap-x-6 gap-y-3 text-sm min-[400px]:grid-cols-2">
      {filas.map(([nombre, valor]) => (
        <div key={nombre} className="min-w-0"><dt className="text-tenue">{nombre}</dt><dd className="mt-0.5 whitespace-pre-line break-words font-medium">{valor || <span className="font-normal text-tenue">Pendiente</span>}</dd></div>
      ))}
    </dl>
  )
}
