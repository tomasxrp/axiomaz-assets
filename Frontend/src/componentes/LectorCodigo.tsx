import { useEffect, useRef, useState } from 'react'
import { Camera, CameraOff, Flashlight, ImageUp } from 'lucide-react'
import type { IScannerControls } from '@zxing/browser'
import { Boton } from './ui'
import { claseBoton } from './estilos'

function explicar(error: unknown) {
  const nombre = error instanceof Error ? error.name : ''
  if (nombre === 'NotAllowedError') return 'El navegador no tiene permiso para usar la cámara. Actívalo en los ajustes del sitio o escribe el código.'
  if (nombre === 'NotFoundError' || nombre === 'OverconstrainedError') return 'No encontramos una cámara en este dispositivo. Escribe el código o usa una foto.'
  if (nombre === 'NotReadableError') return 'Otra aplicación está usando la cámara. Ciérrala e inténtalo otra vez.'
  return 'No pudimos abrir la cámara. Escribe el código o usa una foto.'
}

/** Cámara para QR y códigos de barras. Con `continuo` sigue leyendo; si no, se detiene al primer código. */
export function LectorCodigo({ alLeer, continuo = false }: { alLeer: (texto: string) => void; continuo?: boolean }) {
  const video = useRef<HTMLVideoElement>(null)
  const controles = useRef<IScannerControls | null>(null)
  const montado = useRef(true)
  const ultima = useRef({ texto: '', momento: 0 })
  const avisarLectura = useRef(alLeer)
  const [activa, establecerActiva] = useState(false)
  const [linterna, establecerLinterna] = useState<boolean | null>(null)
  const [mensaje, establecerMensaje] = useState('')
  const camaraDisponible = Boolean(navigator.mediaDevices?.getUserMedia)

  useEffect(() => { avisarLectura.current = alLeer })
  useEffect(() => {
    montado.current = true
    return () => {
      montado.current = false
      controles.current?.stop()
    }
  }, [])

  function detener() {
    controles.current?.stop()
    controles.current = null
    establecerActiva(false)
    establecerLinterna(null)
  }

  function entregar(texto: string) {
    // La cámara lee el mismo código muchas veces por segundo.
    if (ultima.current.texto === texto && Date.now() - ultima.current.momento < 3000) return
    ultima.current = { texto, momento: Date.now() }
    navigator.vibrate?.(80)
    avisarLectura.current(texto)
  }

  async function activar() {
    if (!video.current) return
    establecerMensaje('')
    establecerActiva(true)
    try {
      const { BrowserMultiFormatReader } = await import('@zxing/browser')
      const control = await new BrowserMultiFormatReader().decodeFromConstraints(
        { video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 } } },
        video.current,
        (resultado, _error, propio) => {
          if (!resultado || !montado.current) return
          if (!continuo) {
            propio.stop()
            detener()
          }
          entregar(resultado.getText())
        },
      )
      if (!montado.current) return control.stop()
      controles.current = control
      if (control.switchTorch) establecerLinterna(false)
    } catch (error) {
      if (!montado.current) return
      establecerActiva(false)
      establecerMensaje(explicar(error))
    }
  }

  async function leerImagen(archivo: File | undefined) {
    if (!archivo) return
    const url = URL.createObjectURL(archivo)
    try {
      const { BrowserMultiFormatReader } = await import('@zxing/browser')
      const resultado = await new BrowserMultiFormatReader().decodeFromImageUrl(url)
      establecerMensaje('')
      ultima.current = { texto: '', momento: 0 }
      entregar(resultado.getText())
    } catch {
      establecerMensaje('No encontramos un código en esa foto. Acércate más y evita los reflejos.')
    } finally {
      URL.revokeObjectURL(url)
    }
  }

  return (
    <div>
      <div className="relative grid aspect-[4/3] max-h-[50dvh] w-full place-items-center overflow-hidden rounded-xl bg-slate-900 text-slate-300">
        <video ref={video} muted playsInline className={`absolute inset-0 h-full w-full object-cover ${activa ? '' : 'invisible'}`} />
        {activa
          ? <div aria-hidden className="relative h-3/5 w-3/5 rounded-2xl border-4 border-white/90 shadow-[0_0_0_2px_rgb(15_23_42/0.5)]" />
          : <div className="px-6 text-center text-sm"><Camera size={36} className="mx-auto mb-2" aria-hidden />La cámara está apagada</div>}
        {linterna !== null && (
          <button type="button" aria-label="Linterna" aria-pressed={linterna} onClick={async () => { await controles.current?.switchTorch?.(!linterna); establecerLinterna(!linterna) }} className={`absolute bottom-3 right-3 grid h-12 w-12 place-items-center rounded-full ${linterna ? 'bg-white text-slate-900' : 'bg-slate-900/70 text-white'}`}><Flashlight size={20} aria-hidden /></button>
        )}
      </div>
      <div className="mt-3 grid gap-2 min-[400px]:grid-cols-2">
        {activa
          ? <Boton icono={CameraOff} onClick={detener}>Apagar cámara</Boton>
          : <Boton variante="principal" icono={Camera} onClick={activar} disabled={!camaraDisponible}>Usar cámara</Boton>}
        <label className={`${claseBoton()} cursor-pointer focus-within:outline focus-within:outline-2 focus-within:outline-marca-texto`}>
          <ImageUp size={17} aria-hidden />Leer desde una foto
          <input type="file" accept="image/*" className="sr-only" onChange={(evento) => { void leerImagen(evento.target.files?.[0]); evento.target.value = '' }} />
        </label>
      </div>
      <p role="status" className="mt-2 text-sm text-tenue empty:hidden">
        {mensaje || (!camaraDisponible ? 'La cámara en vivo necesita una dirección segura (HTTPS). Mientras tanto puedes leer una foto o escribir el código.' : activa ? 'Encuadra el código dentro del marco.' : '')}
      </p>
    </div>
  )
}
