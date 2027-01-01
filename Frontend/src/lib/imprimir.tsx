import type { ReactNode } from 'react'
import { flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'

let limpiarAnterior: (() => void) | undefined

/**
 * Imprime en la misma página, ocultando la aplicación. En Android, imprimir un iframe
 * saca la página completa, y en iPhone el contenido se borra antes de la vista previa.
 */
export function imprimir(contenido: ReactNode, pagina: string) {
  limpiarAnterior?.()
  const caja = document.createElement('div')
  caja.id = 'impresion'
  const estilo = document.createElement('style')
  estilo.textContent = `
    @page { ${pagina} }
    @media screen { #impresion { display: none; } }
    @media print {
      html, body { background: #fff !important; min-width: 0 !important; min-height: 0 !important; color: #000; }
      #root { display: none !important; }
    }`
  document.head.appendChild(estilo)
  document.body.appendChild(caja)
  const raiz = createRoot(caja)
  flushSync(() => raiz.render(contenido))

  limpiarAnterior = () => {
    window.removeEventListener('pointerdown', limpiar)
    window.removeEventListener('keydown', limpiar)
    raiz.unmount()
    caja.remove()
    estilo.remove()
    limpiarAnterior = undefined
  }
  const limpiar = () => limpiarAnterior?.()
  window.print()
  // Se limpia cuando la persona vuelve a usar la aplicación: no todos los celulares esperan a print().
  window.setTimeout(() => {
    window.addEventListener('pointerdown', limpiar)
    window.addEventListener('keydown', limpiar)
  }, 500)
}
