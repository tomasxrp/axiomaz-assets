import type { Adjunto } from '../api/contratos/esquemas'
import { nuevoId } from './formato'

const MAXIMO = 10 * 1024 * 1024
const LADO = 1280

function comoDataUrl(archivo: Blob) {
  return new Promise<string>((resolver, rechazar) => {
    const lector = new FileReader()
    lector.onload = () => resolver(String(lector.result))
    lector.onerror = () => rechazar(lector.error)
    lector.readAsDataURL(archivo)
  })
}

/** Reduce las fotos del celular antes de guardarlas. Los PDF se conservan tal cual. */
export async function prepararAdjunto(archivo: File): Promise<Adjunto> {
  if (archivo.size > MAXIMO) throw new Error(`${archivo.name} supera los 10 MB.`)
  const base = { id: nuevoId(), nombre: archivo.name, fecha: new Date().toISOString() }
  if (archivo.type === 'application/pdf') return { ...base, tipo: archivo.type, url: await comoDataUrl(archivo) }
  if (!/^image\/(jpeg|png|webp|heic|heif)$/.test(archivo.type)) throw new Error(`${archivo.name}: usa una foto o un PDF.`)
  let imagen: ImageBitmap
  try {
    imagen = await createImageBitmap(archivo)
  } catch {
    throw new Error(`${archivo.name}: este navegador no puede abrir ese formato de foto.`)
  }
  const escala = Math.min(1, LADO / Math.max(imagen.width, imagen.height))
  const lienzo = document.createElement('canvas')
  lienzo.width = Math.round(imagen.width * escala)
  lienzo.height = Math.round(imagen.height * escala)
  const contexto = lienzo.getContext('2d')
  if (!contexto) throw new Error('No fue posible preparar la foto.')
  contexto.fillStyle = '#fff'
  contexto.fillRect(0, 0, lienzo.width, lienzo.height)
  contexto.drawImage(imagen, 0, 0, lienzo.width, lienzo.height)
  imagen.close()
  return { ...base, tipo: 'image/jpeg', url: lienzo.toDataURL('image/jpeg', 0.72) }
}
