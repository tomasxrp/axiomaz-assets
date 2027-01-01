const ZONA = 'America/Santiago'
const diaIso = new Intl.DateTimeFormat('en-CA', { timeZone: ZONA, year: 'numeric', month: '2-digit', day: '2-digit' })
const fechaHora = new Intl.DateTimeFormat('es-CL', { timeZone: ZONA, day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false })
const MS_DIA = 86_400_000

/** Día actual en Chile, como AAAA-MM-DD. */
export function hoy() {
  return diaIso.format(new Date())
}

export function sumarDias(dia: string, dias: number) {
  return new Date(Date.parse(`${dia}T00:00:00Z`) + dias * MS_DIA).toISOString().slice(0, 10)
}

/** Días desde hoy hasta la fecha: negativo si ya pasó. */
export function diasHasta(dia: string) {
  return Math.round((Date.parse(`${dia}T00:00:00Z`) - Date.parse(`${hoy()}T00:00:00Z`)) / MS_DIA)
}

export function esDia(valor: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(valor)) return false
  const instante = Date.parse(`${valor}T00:00:00Z`)
  return !Number.isNaN(instante) && new Date(instante).toISOString().slice(0, 10) === valor
}

/** Una fecha sin hora no se convierte de zona: cambiaría de día. */
export function mostrarDia(dia: string) {
  return esDia(dia) ? dia.split('-').reverse().join('-') : dia
}

export function mostrarFechaHora(instante: string) {
  return fechaHora.format(new Date(instante)).replaceAll('/', '-')
}

export function mostrarPlazo(dia: string) {
  const dias = diasHasta(dia)
  if (dias === 0) return 'vence hoy'
  if (dias === 1) return 'vence mañana'
  if (dias === -1) return 'venció ayer'
  return dias > 0 ? `vence en ${dias} días` : `venció hace ${-dias} días`
}
