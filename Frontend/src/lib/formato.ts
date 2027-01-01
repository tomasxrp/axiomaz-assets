const pesos = new Intl.NumberFormat('es-CL', { style: 'currency', currency: 'CLP', maximumFractionDigits: 0 })
const decimal = new Intl.NumberFormat('es-CL', { maximumFractionDigits: 1 })

export const dinero = (valor: number) => pesos.format(valor)
export const numero = (valor: number) => decimal.format(valor)
export const mayuscula = (texto: string) => texto.charAt(0).toUpperCase() + texto.slice(1)
export const plural = (cantidad: number, uno: string, varios: string) => `${numero(cantidad)} ${cantidad === 1 ? uno : varios}`

/** Para comparar textos sin distinguir mayúsculas ni tildes. */
export function normalizar(texto: string) {
  return texto.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim()
}

export function coincide(busqueda: string, ...valores: string[]) {
  const texto = normalizar(valores.join(' '))
  return normalizar(busqueda).split(/\s+/).every((parte) => texto.includes(parte))
}

/** crypto.randomUUID solo existe con HTTPS; en una red local por HTTP hay que generarlo a mano. */
export function nuevoId(): string {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID()
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  bytes[6] = (bytes[6] & 0x0f) | 0x40
  bytes[8] = (bytes[8] & 0x3f) | 0x80
  const hex = [...bytes].map((byte) => byte.toString(16).padStart(2, '0')).join('')
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`
}
