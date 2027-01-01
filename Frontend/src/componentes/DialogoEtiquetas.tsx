import { useState } from 'react'
import { Printer } from 'lucide-react'
import type { Activo } from '../api/contratos/esquemas'
import { usarAccion } from '../aplicacion/consultas'
import { usarApi } from '../aplicacion/proveedores/ProveedorApi'
import { plural } from '../lib/formato'
import { imprimir } from '../lib/imprimir'
import { Dialogo } from './Dialogo'
import { Etiqueta, type FormatoEtiqueta } from './Etiqueta'
import { Boton, CampoControl } from './ui'

const CLAVE = 'axioma-etiqueta'
const TAMAÑOS = [[80, 50], [60, 40], [50, 25]] as const

function leerFormato(): FormatoEtiqueta {
  try {
    const guardado = JSON.parse(localStorage.getItem(CLAVE) ?? '') as FormatoEtiqueta
    if (guardado.ancho >= 30 && guardado.alto >= 15 && ['ambos', 'qr', 'barras'].includes(guardado.contenido)) return guardado
  } catch {
    // Sin preferencia guardada se usa el tamaño más común.
  }
  return { ancho: 80, alto: 50, contenido: 'ambos' }
}

export function DialogoEtiquetas({ activos, alCerrar }: { activos: Activo[]; alCerrar: () => void }) {
  const api = usarApi()
  const [inicial] = useState(leerFormato)
  const [medida, establecerMedida] = useState(TAMAÑOS.some(([ancho, alto]) => ancho === inicial.ancho && alto === inicial.alto) ? `${inicial.ancho}x${inicial.alto}` : 'otra')
  const [ancho, establecerAncho] = useState(String(inicial.ancho))
  const [alto, establecerAlto] = useState(String(inicial.alto))
  const [contenido, establecerContenido] = useState(inicial.contenido)
  const registrar = usarAccion((ids: string[]) => api.registrarImpresion(ids))
  const formato: FormatoEtiqueta = { ancho: Number(ancho), alto: Number(alto), contenido }
  const valido = formato.ancho >= 30 && formato.ancho <= 150 && formato.alto >= 15 && formato.alto <= 120

  function mandarAImprimir() {
    localStorage.setItem(CLAVE, JSON.stringify(formato))
    imprimir(activos.map((activo) => <Etiqueta key={activo.id} activo={activo} formato={formato} />), `size: ${formato.ancho}mm ${formato.alto}mm; margin: 0;`)
    registrar.mutate(activos.map((activo) => activo.id))
  }

  return (
    <Dialogo titulo={`Imprimir ${plural(activos.length, 'etiqueta', 'etiquetas')}`} descripcion="Usa el mismo tamaño de papel en la impresora, a escala 100 %." alCerrar={alCerrar}
      pie={<><Boton onClick={alCerrar}>Cerrar</Boton><Boton variante="principal" icono={Printer} disabled={!valido} onClick={mandarAImprimir}>Imprimir</Boton></>}>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <CampoControl etiqueta="Tamaño"><select value={medida} onChange={(evento) => { establecerMedida(evento.target.value); if (evento.target.value !== 'otra') { const [a, b] = evento.target.value.split('x'); establecerAncho(a); establecerAlto(b) } }}>{TAMAÑOS.map(([a, b]) => <option key={a} value={`${a}x${b}`}>{a} × {b} mm</option>)}<option value="otra">Otra medida</option></select></CampoControl>
        <CampoControl etiqueta="Códigos"><select value={contenido} onChange={(evento) => establecerContenido(evento.target.value as FormatoEtiqueta['contenido'])}><option value="ambos">QR y barras</option><option value="qr">Solo QR</option><option value="barras">Solo barras</option></select></CampoControl>
        {medida === 'otra' && <>
          <CampoControl etiqueta="Ancho en mm" error={formato.ancho >= 30 && formato.ancho <= 150 ? undefined : 'Entre 30 y 150.'}><input inputMode="numeric" value={ancho} onChange={(evento) => establecerAncho(evento.target.value)} /></CampoControl>
          <CampoControl etiqueta="Alto en mm" error={formato.alto >= 15 && formato.alto <= 120 ? undefined : 'Entre 15 y 120.'}><input inputMode="numeric" value={alto} onChange={(evento) => establecerAlto(evento.target.value)} /></CampoControl>
        </>}
      </div>
      {valido && <div className="mt-5 overflow-x-auto rounded-lg bg-hundido p-4"><div className="mx-auto w-fit shadow"><Etiqueta activo={activos[0]} formato={formato} /></div></div>}
      {activos.length > 1 && <p className="mt-2 text-sm text-tenue">Vista previa de la primera.</p>}
    </Dialogo>
  )
}
