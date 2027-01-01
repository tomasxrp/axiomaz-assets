import { usarSedes, usarUbicaciones } from '../aplicacion/consultas'
import { rutaUbicacion } from '../dominio/catalogo'

/** Opciones de un <select> agrupadas por sede. */
export function OpcionesUbicacion({ sedeId }: { sedeId?: string }) {
  const { sedes } = usarSedes()
  const { ubicaciones } = usarUbicaciones()
  return sedes.filter((sede) => !sedeId || sede.id === sedeId).map((sede) => (
    <optgroup key={sede.id} label={sede.nombre}>
      {ubicaciones.filter((ubicacion) => ubicacion.sedeId === sede.id)
        .map((ubicacion) => ({ id: ubicacion.id, ruta: rutaUbicacion(ubicacion.id, ubicaciones) }))
        .sort((a, b) => a.ruta.localeCompare(b.ruta, 'es', { numeric: true }))
        .map((ubicacion) => <option key={ubicacion.id} value={ubicacion.id}>{ubicacion.ruta}</option>)}
    </optgroup>
  ))
}
