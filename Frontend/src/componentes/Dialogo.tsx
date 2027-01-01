import { useEffect, useId, useRef, type ReactNode } from 'react'
import { X } from 'lucide-react'
import { BotonIcono } from './ui'

/**
 * Usa <dialog> nativo: atrapa el foco, cierra con Escape y devuelve el foco al cerrar.
 * En celular se muestra como hoja inferior.
 */
export function Dialogo({ titulo, descripcion, alCerrar, children, pie, ancho = 'sm:max-w-lg', conCambios = false }: { titulo: string; descripcion?: ReactNode; alCerrar: () => void; children: ReactNode; pie?: ReactNode; ancho?: string; conCambios?: boolean }) {
  const dialogo = useRef<HTMLDialogElement>(null)
  const encabezado = useRef<HTMLHeadingElement>(null)
  const id = useId()

  useEffect(() => {
    const elemento = dialogo.current
    if (elemento && !elemento.open) elemento.showModal()
    return () => elemento?.close()
  }, [])

  // El foco parte en el título, o en el campo marcado con data-foco, y vuelve ahí si cambia el paso.
  useEffect(() => {
    (dialogo.current?.querySelector<HTMLElement>('[data-foco]') ?? encabezado.current)?.focus()
  }, [titulo])

  function pedirCierre() {
    if (!conCambios || window.confirm('Hay datos sin guardar. ¿Quieres descartarlos?')) alCerrar()
  }

  return (
    <dialog
      ref={dialogo}
      aria-labelledby={id}
      onCancel={(evento) => { if (evento.target === dialogo.current) { evento.preventDefault(); pedirCierre() } }}
      onMouseDown={(evento) => { if (evento.target === dialogo.current) pedirCierre() }}
      className={`m-0 mt-auto max-h-[92dvh] w-full max-w-full overflow-hidden rounded-t-2xl bg-superficie p-0 text-texto shadow-flotante sm:m-auto sm:rounded-2xl ${ancho}`}
    >
      <div className="flex max-h-[92dvh] flex-col">
        <div className="flex items-start justify-between gap-3 border-b border-borde py-3 pl-5 pr-3">
          <div className="min-w-0 py-1.5">
            <h2 id={id} ref={encabezado} tabIndex={-1} className="text-lg font-semibold leading-snug">{titulo}</h2>
            {descripcion && <div className="mt-0.5 text-sm text-tenue">{descripcion}</div>}
          </div>
          <BotonIcono icono={X} etiqueta="Cerrar" onClick={pedirCierre} />
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-5">{children}</div>
        {pie && <div className="flex flex-col-reverse gap-2 border-t border-borde p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] sm:flex-row sm:justify-end sm:pb-4">{pie}</div>}
      </div>
    </dialog>
  )
}
