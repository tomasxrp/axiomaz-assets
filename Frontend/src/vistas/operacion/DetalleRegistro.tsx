import { useId, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { CircleAlert, Printer } from 'lucide-react'
import type { Registro } from '../../api/contratos/esquemas'
import { mensajeError, usarAccion, usarActivos, usarSedes, usarSesion, usarUbicaciones } from '../../aplicacion/consultas'
import { usarApi } from '../../aplicacion/proveedores/ProveedorApi'
import { Dialogo } from '../../componentes/Dialogo'
import { FormularioCampos, valoresIniciales } from '../../componentes/FormularioCampos'
import { Boton, Datos, Insignia, MensajeError } from '../../componentes/ui'
import { lugar } from '../../dominio/catalogo'
import { etiquetaDato, MODULO, plazo, tonoEstado, validar, type Transicion } from '../../dominio/modulos'
import { NOMBRES_ROL, rolPuede } from '../../dominio/permisos'
import { ROLES } from '../../api/contratos/esquemas'
import { mostrarDia, mostrarFechaHora, mostrarPlazo } from '../../lib/fechas'
import { dinero, mayuscula } from '../../lib/formato'
import { imprimir } from '../../lib/imprimir'
import { ConteoAuditoria } from './ConteoAuditoria'

function filasRegistro(registro: Registro): [string, string][] {
  const modulo = MODULO[registro.modulo]
  const filas = Object.entries(registro.datos).flatMap(([clave, valor]): [string, string][] => {
    const campo = etiquetaDato(modulo, clave)
    if (!campo || !valor || campo.tipo === 'ubicacion') return []
    return [[campo.etiqueta, campo.tipo === 'fecha' ? mostrarDia(valor) : campo.tipo === 'dinero' ? dinero(Number(valor)) : valor]]
  })
  if (registro.datos.origenNombre) filas.unshift(['Origen', registro.datos.origenNombre])
  if (registro.datos.destinoNombre) filas.splice(1, 0, ['Destino', registro.datos.destinoNombre])
  if (registro.datos.ubicacionNombre) filas.push(['Ubicación', registro.datos.ubicacionNombre])
  if (registro.datos.terminadaEl) filas.push(['Terminada el', mostrarDia(registro.datos.terminadaEl)])
  return filas
}

export function DetalleRegistro({ registro, alCerrar }: { registro: Registro; alCerrar: () => void }) {
  const api = usarApi()
  const id = useId()
  const modulo = MODULO[registro.modulo]
  const { todos } = usarActivos()
  const { sedes } = usarSedes()
  const { ubicaciones } = usarUbicaciones()
  const { usuario, puede } = usarSesion()
  const [paso, establecerPaso] = useState<Transicion | null>(null)
  const [datos, establecerDatos] = useState<Record<string, string>>({})
  const [errores, establecerErrores] = useState<Record<string, string>>({})
  const [conCambios, establecerConCambios] = useState(false)
  const activo = todos.find((item) => item.id === registro.activoId)
  const limite = plazo(registro)
  const posibles = modulo.transiciones.filter((item) => item.de.includes(registro.estado) && (item.visible?.(registro) ?? true))
  const disponibles = posibles.filter((item) => puede(item.permiso))
  const conActa = ['asignaciones', 'movimientos', 'bajas'].includes(registro.modulo)
  const siguiente = posibles.find((item) => !item.peligro)

  const avanzar = usarAccion(({ clave, valores }: { clave: string; valores: Record<string, string> }) => api.avanzarRegistro(registro.id, clave, valores), {
    errorEnPagina: true,
    exito: (nuevo) => `${nuevo.folio}: ${nuevo.estado.toLowerCase()}.`,
    alTerminar: () => { establecerPaso(null); establecerConCambios(false) },
  })

  function elegir(elegido: Transicion) {
    avanzar.reset()
    if (!elegido.campos?.length) return avanzar.mutate({ clave: elegido.clave, valores: {} })
    // Al actualizar un dato se parte del valor vigente; una fecha nueva parte de la sugerida.
    const vigentes = Object.fromEntries(elegido.campos.filter((campo) => campo.tipo !== 'fecha' && registro.datos[campo.clave]).map((campo) => [campo.clave, registro.datos[campo.clave]]))
    establecerDatos(valoresIniciales(elegido.campos, vigentes))
    establecerErrores({})
    establecerPaso(elegido)
  }

  function enviar(evento: FormEvent) {
    evento.preventDefault()
    if (!paso) return
    const nuevos = validar(paso.campos ?? [], datos)
    establecerErrores(nuevos)
    if (Object.keys(nuevos).length) requestAnimationFrame(() => document.getElementById(id)?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus())
    else avanzar.mutate({ clave: paso.clave, valores: datos })
  }

  function imprimirActa() {
    const filas: [string, string][] = [['Estado', registro.estado], ...(activo ? [['Activo', `${activo.codigo} · ${activo.nombre}`], ['Marca y modelo', `${activo.marca} ${activo.modelo}`.trim() || 'Pendiente'], ['Serie', activo.serie || 'Pendiente']] as [string, string][] : []), ...filasRegistro(registro)]
    imprimir(
      <div style={{ fontFamily: 'Arial, sans-serif', fontSize: '11pt', color: '#000' }}>
        <p style={{ fontSize: '9pt' }}>AXIOMA Z Assets · {sedes.find((sede) => sede.id === registro.sedeId)?.nombre}</p>
        <h1 style={{ fontSize: '17pt', fontWeight: 700, margin: '3mm 0 6mm' }}>{registro.modulo === 'asignaciones' ? 'Acta de entrega' : `Acta de ${modulo.singular}`} {registro.folio}</h1>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}><tbody>{filas.map(([nombre, valor]) => <tr key={nombre} style={{ breakInside: 'avoid' }}><th style={{ textAlign: 'left', verticalAlign: 'top', width: '34%', padding: '2mm 3mm 2mm 0', borderBottom: '0.2mm solid #999' }}>{nombre}</th><td style={{ padding: '2mm 0', borderBottom: '0.2mm solid #999', whiteSpace: 'pre-line' }}>{valor}</td></tr>)}</tbody></table>
        <div style={{ display: 'flex', gap: '20mm', marginTop: '28mm', breakInside: 'avoid' }}>{['Entrega', 'Recibe'].map((firma) => <div key={firma} style={{ flex: 1, borderTop: '0.3mm solid #000', paddingTop: '2mm' }}>{firma}: nombre, firma y fecha</div>)}</div>
      </div>, 'size: A4; margin: 18mm;')
  }

  return (
    <Dialogo titulo={paso ? paso.etiqueta : registro.titulo} descripcion={`${mayuscula(modulo.singular)} ${registro.folio}`} alCerrar={alCerrar} conCambios={conCambios} ancho={registro.conteo ? 'sm:max-w-2xl' : 'sm:max-w-xl'}
      pie={paso
        ? <><Boton onClick={() => { establecerPaso(null); establecerConCambios(false); avanzar.reset() }}>Volver</Boton><Boton type="submit" form={id} variante={paso.peligro ? 'peligro' : 'principal'} cargando={avanzar.isPending}>{paso.etiqueta}</Boton></>
        : (conActa || disponibles.length > 0) && <>{conActa && <Boton icono={Printer} onClick={imprimirActa} className="sm:mr-auto">Imprimir acta</Boton>}{[...disponibles].reverse().map((item) => <Boton key={item.clave} variante={item.peligro ? 'advertencia' : item === disponibles[0] ? 'principal' : 'secundario'} disabled={avanzar.isPending} onClick={() => elegir(item)}>{item.etiqueta}</Boton>)}</>}>
      {avanzar.isError && <div className="mb-4"><MensajeError>{mensajeError(avanzar.error)}</MensajeError></div>}
      {paso ? (
        <form id={id} onSubmit={enviar} noValidate className="space-y-4">
          <FormularioCampos campos={paso.campos ?? []} datos={datos} errores={errores} listas={{ hecho: (registro.datos.checklist ?? '').split('\n').map((tarea) => tarea.trim()).filter(Boolean) }} alCambiar={(clave, valor) => { establecerConCambios(true); establecerDatos((actuales) => ({ ...actuales, [clave]: valor })); establecerErrores((actuales) => Object.fromEntries(Object.entries(actuales).filter(([campo]) => campo !== clave))) }} />
        </form>
      ) : (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-sm">
            <Insignia tono={tonoEstado(registro)}>{registro.estado}</Insignia>
            {limite && <span className={`flex items-center gap-1.5 ${limite.vencido ? 'font-medium text-peligro' : 'text-tenue'}`}>{limite.vencido && <CircleAlert size={16} aria-hidden />}{mayuscula(mostrarPlazo(limite.fecha))}</span>}
          </div>
          {siguiente && !disponibles.length && usuario && <p className="rounded-lg bg-hundido px-4 py-3 text-sm">Siguiente paso: <strong className="font-medium">{siguiente.etiqueta.toLowerCase()}</strong>. Lo puede hacer: {ROLES.filter((rol) => rolPuede(rol, siguiente.permiso)).map((rol) => NOMBRES_ROL[rol].toLowerCase()).join(', ')}.</p>}
          {activo && <Link to={`/activos/${activo.id}`} className="block rounded-lg border border-borde px-4 py-3 text-sm hover:bg-hundido"><span className="block font-medium text-marca-texto">{activo.nombre}</span><span className="block text-tenue">{activo.codigo} · {lugar(activo, sedes, ubicaciones)}</span></Link>}
          {registro.conteo && <ConteoAuditoria registro={registro} />}
          <Datos filas={filasRegistro(registro)} />
          <section>
            <h3 className="mb-3 font-semibold">Recorrido</h3>
            <ol className="space-y-4 border-l-2 border-borde pl-4">
              {[...registro.pasos].reverse().map((item) => <li key={item.fecha + item.accion} className="text-sm"><p className="font-medium">{item.accion}</p><p className="text-tenue">{mostrarFechaHora(item.fecha)} · {item.usuario}</p>{item.detalle && <p className="mt-1 break-words">{item.detalle}</p>}</li>)}
            </ol>
          </section>
        </div>
      )}
    </Dialogo>
  )
}
