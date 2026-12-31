type Rgb = [number, number, number]

export function hexARgb(hex: string): Rgb {
  const valor = Number.parseInt(hex.slice(1), 16)
  return [(valor >> 16) & 255, (valor >> 8) & 255, valor & 255]
}

function luminancia(color: Rgb) {
  const [r, g, b] = color.map((canal) => {
    const c = canal / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

export function contraste(a: Rgb, b: Rgb) {
  const [mayor, menor] = [luminancia(a), luminancia(b)].sort((x, y) => y - x)
  return (mayor + 0.05) / (menor + 0.05)
}

const mezclar = (a: Rgb, b: Rgb, cantidad: number) => a.map((canal, i) => Math.round(canal + (b[i] - canal) * cantidad)) as Rgb

/** Acerca el color a un destino hasta que se lea bien sobre el fondo. */
function hastaLeerse(color: Rgb, destino: Rgb, fondo: Rgb, minimo: number) {
  for (let cantidad = 0; cantidad < 1; cantidad += 0.02) {
    const candidato = mezclar(color, destino, cantidad)
    if (contraste(candidato, fondo) >= minimo) return candidato
  }
  return destino
}

const BLANCO: Rgb = [255, 255, 255]
const NEGRO: Rgb = [10, 15, 24]

/** Deriva de cualquier color elegido una paleta que conserva el contraste AA. */
export function paletaMarca(hex: string, oscuro: boolean) {
  const base = hexARgb(hex)
  const boton = hastaLeerse(base, NEGRO, BLANCO, 4.6)
  const superficie: Rgb = oscuro ? [24, 31, 42] : BLANCO
  const suave = mezclar(superficie, base, oscuro ? 0.2 : 0.1)
  return {
    marca: boton,
    'marca-fuerte': mezclar(boton, NEGRO, 0.2),
    'marca-suave': suave,
    'marca-texto': hastaLeerse(base, oscuro ? BLANCO : NEGRO, suave, 4.8),
  }
}
