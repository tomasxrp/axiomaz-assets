import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { paletaMarca } from '../../lib/color'

export type ModoTema = 'sistema' | 'claro' | 'oscuro'

type ContextoTema = {
  colorPrincipal: string
  establecerColorPrincipal: (color: string) => void
  modo: ModoTema
  establecerModo: (modo: ModoTema) => void
}

export const COLOR_INICIAL = '#0EA5E9'
const Contexto = createContext<ContextoTema | undefined>(undefined)
const consultaOscuro = '(prefers-color-scheme: dark)'

export function ProveedorTema({ children }: { children: ReactNode }) {
  const [colorPrincipal, establecerColorPrincipal] = useState(() => {
    const guardado = localStorage.getItem('axioma-color')
    return guardado && /^#[0-9a-f]{6}$/i.test(guardado) ? guardado : COLOR_INICIAL
  })
  const [modo, establecerModo] = useState<ModoTema>(() => {
    const guardado = localStorage.getItem('axioma-tema')
    return guardado === 'claro' || guardado === 'oscuro' ? guardado : 'sistema'
  })
  const [sistemaOscuro, establecerSistemaOscuro] = useState(() => window.matchMedia(consultaOscuro).matches)

  useEffect(() => {
    const consulta = window.matchMedia(consultaOscuro)
    const alCambiar = () => establecerSistemaOscuro(consulta.matches)
    consulta.addEventListener('change', alCambiar)
    return () => consulta.removeEventListener('change', alCambiar)
  }, [])

  const oscuro = modo === 'oscuro' || (modo === 'sistema' && sistemaOscuro)

  useEffect(() => {
    const raiz = document.documentElement
    raiz.dataset.tema = oscuro ? 'oscuro' : 'claro'
    Object.entries(paletaMarca(colorPrincipal, oscuro)).forEach(([nombre, canales]) => raiz.style.setProperty(`--${nombre}`, canales.join(' ')))
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', oscuro ? '#181F2A' : '#FFFFFF')
    localStorage.setItem('axioma-color', colorPrincipal)
    localStorage.setItem('axioma-tema', modo)
  }, [colorPrincipal, modo, oscuro])

  const valor = useMemo(() => ({ colorPrincipal, establecerColorPrincipal, modo, establecerModo }), [colorPrincipal, modo])
  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>
}

export function usarTema() {
  // oxlint-disable-next-line react-hooks/rules-of-hooks
  const contexto = useContext(Contexto)
  if (!contexto) throw new Error('usarTema debe utilizarse dentro de ProveedorTema')
  return contexto
}
