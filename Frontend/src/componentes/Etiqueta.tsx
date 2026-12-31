import JsBarcode from 'jsbarcode'
import QRCode from 'qrcode'
import type { Activo } from '../api/contratos/esquemas'
import { enlaceActivo } from '../dominio/catalogo'

export type FormatoEtiqueta = { ancho: number; alto: number; contenido: 'ambos' | 'qr' | 'barras' }

export function CodigoQr({ texto, lado }: { texto: string; lado: string }) {
  const { modules } = QRCode.create(texto, { errorCorrectionLevel: 'M' })
  let trazo = ''
  for (let y = 0; y < modules.size; y++) for (let x = 0; x < modules.size; x++) if (modules.get(y, x)) trazo += `M${x} ${y}h1v1h-1z`
  // Margen de 2 módulos: la etiqueta blanca aporta el resto de la zona de silencio.
  return <svg viewBox={`-2 -2 ${modules.size + 4} ${modules.size + 4}`} style={{ width: lado, height: lado, flexShrink: 0, background: '#fff' }} shapeRendering="crispEdges" role="img" aria-label="Código QR"><path d={trazo} fill="#000" /></svg>
}

export function CodigoBarras({ texto, alto }: { texto: string; alto: string }) {
  const salida: { encodings?: { data: string }[] } = {}
  JsBarcode(salida, texto, { format: 'CODE128' })
  const datos = salida.encodings?.map((parte) => parte.data).join('') ?? ''
  let trazo = ''
  for (const tramo of datos.matchAll(/1+/g)) trazo += `M${tramo.index} 0h${tramo[0].length}v10h-${tramo[0].length}z`
  return <svg viewBox={`-10 0 ${datos.length + 20} 10`} preserveAspectRatio="none" style={{ width: '100%', height: alto, display: 'block', background: '#fff' }} shapeRendering="crispEdges" role="img" aria-label={`Código de barras ${texto}`}><path d={trazo} fill="#000" /></svg>
}

/** Las medidas van en mm para que la vista previa y el papel sean iguales. Sin custodio ni ubicación: cambian y son datos privados. */
export function Etiqueta({ activo, formato }: { activo: Activo; formato: FormatoEtiqueta }) {
  const { ancho, alto, contenido } = formato
  const margen = Math.min(3, alto * 0.06)
  const altoBarras = contenido === 'qr' ? 0 : alto * (contenido === 'ambos' ? 0.24 : 0.4)
  const util = alto - margen * 2 - (altoBarras ? altoBarras + 1 : 0)
  const letra = Math.min(util * 0.2, ancho * 0.055)
  return (
    <div style={{ boxSizing: 'border-box', width: `${ancho}mm`, height: `${alto}mm`, padding: `${margen}mm`, overflow: 'hidden', background: '#fff', color: '#000', fontFamily: 'Arial, sans-serif', breakInside: 'avoid', breakAfter: 'page', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
      <div style={{ display: 'flex', gap: '2mm', alignItems: 'center', height: `${util}mm` }}>
        {contenido !== 'barras' && <CodigoQr texto={enlaceActivo(activo.id)} lado={`${Math.min(util, ancho * 0.42)}mm`} />}
        <div style={{ minWidth: 0, flex: 1, lineHeight: 1.15 }}>
          <div style={{ fontSize: `${letra * 1.05}mm`, fontWeight: 700, whiteSpace: 'nowrap' }}>{activo.codigo}</div>
          <div style={{ fontSize: `${letra * 0.85}mm`, marginTop: '0.6mm', maxHeight: `${letra * 2.1}mm`, overflow: 'hidden' }}>{activo.nombre}</div>
          {activo.serie && <div style={{ fontSize: `${letra * 0.7}mm`, marginTop: '0.6mm', whiteSpace: 'nowrap', overflow: 'hidden' }}>S/N {activo.serie}</div>}
        </div>
      </div>
      {altoBarras > 0 && <CodigoBarras texto={activo.codigo} alto={`${altoBarras}mm`} />}
    </div>
  )
}
