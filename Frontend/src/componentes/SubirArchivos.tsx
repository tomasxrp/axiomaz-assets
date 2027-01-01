import { useState } from 'react'
import { Camera, FileUp } from 'lucide-react'
import type { Adjunto } from '../api/contratos/esquemas'
import { prepararAdjunto } from '../lib/archivos'
import { claseBoton } from './estilos'

export function SubirArchivos({ alAgregar, alFallar, ocupado = false }: { alAgregar: (adjuntos: Adjunto[]) => void; alFallar: (mensaje: string) => void; ocupado?: boolean }) {
  const [preparando, establecerPreparando] = useState(false)

  async function agregar(entrada: HTMLInputElement) {
    const archivos = [...(entrada.files ?? [])]
    entrada.value = ''
    if (!archivos.length) return
    establecerPreparando(true)
    const resultados = await Promise.allSettled(archivos.map(prepararAdjunto))
    establecerPreparando(false)
    const listos = resultados.flatMap((resultado) => (resultado.status === 'fulfilled' ? [resultado.value] : []))
    const fallas = resultados.flatMap((resultado) => (resultado.status === 'rejected' ? [(resultado.reason as Error).message] : []))
    if (listos.length) alAgregar(listos)
    if (fallas.length) alFallar(fallas.join(' '))
  }

  const clase = claseBoton('secundario', `flex-1 cursor-pointer focus-within:outline focus-within:outline-2 focus-within:outline-marca-texto sm:flex-none ${ocupado || preparando ? 'pointer-events-none opacity-50' : ''}`)
  return (
    <div>
      <div className="flex flex-wrap gap-2">
        <label className={`${clase} lg:hidden`}><Camera size={17} aria-hidden />Tomar foto<input type="file" accept="image/*" capture="environment" disabled={ocupado || preparando} className="sr-only" onChange={(evento) => void agregar(evento.target)} /></label>
        <label className={clase}><FileUp size={17} aria-hidden />{preparando ? 'Preparando…' : 'Elegir archivos'}<input type="file" accept="image/*,application/pdf" multiple disabled={ocupado || preparando} className="sr-only" onChange={(evento) => void agregar(evento.target)} /></label>
      </div>
      <p className="mt-2 text-sm text-tenue">Fotos o PDF de hasta 10 MB.</p>
    </div>
  )
}
