export type Tabla = { titulo: string; columnas: string[]; filas: (string | number)[][] }

const nombreArchivo = (titulo: string, extension: string) => `${titulo.normalize('NFD').replace(/\p{Diacritic}/gu, '').replace(/[^\w-]+/g, '-').toLowerCase()}.${extension}`

export function descargarArchivo(contenido: Blob, nombre: string) {
  const url = URL.createObjectURL(contenido)
  const enlace = document.createElement('a')
  enlace.href = url
  enlace.download = nombre
  document.body.appendChild(enlace)
  enlace.click()
  enlace.remove()
  // Safari en iPhone cancela la descarga si la dirección se libera enseguida.
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000)
}

export function aCsv({ columnas, filas }: Pick<Tabla, 'columnas' | 'filas'>) {
  const celda = (valor: string | number) => {
    // Un texto que empieza con estos signos se ejecutaría como fórmula al abrirlo en Excel.
    const texto = typeof valor === 'string' && /^[=+\-@\t\r]/.test(valor) ? `'${valor}` : String(valor)
    return /[";\n\r]/.test(texto) ? `"${texto.replaceAll('"', '""')}"` : texto
  }
  return [columnas, ...filas].map((fila) => fila.map(celda).join(';')).join('\r\n')
}

export function descargarCsv(tabla: Tabla) {
  descargarArchivo(new Blob(['\uFEFF', aCsv(tabla)], { type: 'text/csv;charset=utf-8' }), nombreArchivo(tabla.titulo, 'csv'))
}

export async function descargarExcel(tabla: Tabla) {
  const { default: escribir } = await import('write-excel-file/browser')
  const encabezado = tabla.columnas.map((value) => ({ value, fontWeight: 'bold' as const }))
  const filas = tabla.filas.map((fila) => fila.map((valor) => (typeof valor === 'number' ? { value: valor, type: Number } : { value: valor, type: String })))
  const columns = tabla.columnas.map((columna, indice) => ({ width: Math.min(45, Math.max(columna.length, ...tabla.filas.slice(0, 200).map((fila) => String(fila[indice]).length)) + 2) }))
  const contenido = await escribir([encabezado, ...filas], { columns, stickyRowsCount: 1 }).toBlob()
  descargarArchivo(contenido, nombreArchivo(tabla.titulo, 'xlsx'))
}

function separarCsv(texto: string) {
  const primera = texto.slice(0, texto.indexOf('\n') >>> 0)
  const separador = [';', ',', '\t'].sort((a, b) => primera.split(b).length - primera.split(a).length)[0]
  const filas: string[][] = [[]]
  let celda = ''
  let citada = false
  for (let i = 0; i < texto.length; i++) {
    const c = texto[i]
    if (citada) {
      if (c === '"' && texto[i + 1] === '"') { celda += '"'; i++ } else if (c === '"') citada = false
      else celda += c
    } else if (c === '"' && !celda) citada = true
    else if (c === separador) { filas[filas.length - 1].push(celda); celda = '' }
    else if (c === '\n') { filas[filas.length - 1].push(celda); celda = ''; filas.push([]) }
    else if (c !== '\r') celda += c
  }
  filas[filas.length - 1].push(celda)
  return filas
}

/** Lee la primera hoja de un .xlsx o un .csv y devuelve texto. */
export async function leerPlanilla(archivo: File): Promise<string[][]> {
  let filas: string[][]
  if (/\.csv$/i.test(archivo.name)) {
    const bytes = await archivo.arrayBuffer()
    let texto: string
    try {
      texto = new TextDecoder('utf-8', { fatal: true }).decode(bytes)
    } catch {
      // Excel en Windows suele guardar los CSV con esta codificación.
      texto = new TextDecoder('windows-1252').decode(bytes)
    }
    filas = separarCsv(texto.replace(/^\uFEFF/, ''))
  } else {
    const { readSheet } = await import('read-excel-file/browser')
    const datos = await readSheet(archivo)
    filas = datos.map((fila) => fila.map((valor) => (valor instanceof Date ? valor.toISOString().slice(0, 10) : valor === null || valor === undefined ? '' : String(valor))))
  }
  return filas.map((fila) => fila.map((valor) => valor.trim())).filter((fila) => fila.some(Boolean))
}
