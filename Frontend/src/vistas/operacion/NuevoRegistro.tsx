import { useId, useRef, useState, type FormEvent } from 'react'
import { mensajeError, usarAccion, usarActivos, usarSedes, usarSesion } from '../../aplicacion/consultas'
import { usarApi } from '../../aplicacion/proveedores/ProveedorApi'
import { Dialogo } from '../../componentes/Dialogo'
import { FormularioCampos, valoresIniciales } from '../../componentes/FormularioCampos'
import { SelectorActivo } from '../../componentes/SelectorActivo'
import { Boton, CampoControl, MensajeError } from '../../componentes/ui'
import { validar, type Modulo } from '../../dominio/modulos'

export function NuevoRegistro({ modulo, activoInicial, alCerrar, alCrear }: { modulo: Modulo; activoInicial: string | null; alCerrar: () => void; alCrear: (id: string) => void }) {
  const api = usarApi()
  const id = useId()
  const { todos } = usarActivos()
  const { sedes, sedeId } = usarSedes()
  const { usuario } = usarSesion()
  const formulario = useRef<HTMLFormElement>(null)
  const [activoId, establecerActivoId] = useState(activoInicial)
  const [sede, establecerSede] = useState(sedeId || (sedes.length === 1 ? sedes[0].id : ''))
  const [datos, establecerDatos] = useState<Record<string, string>>(() => {
    // Quien crea el trabajo suele ser quien lo hace o lo reporta.
    const nombre = usuario?.nombre ?? ''
    return valoresIniciales(modulo.campos, { ...(modulo.clave === 'mantenciones' || modulo.clave === 'auditorias' ? { responsable: nombre } : {}), ...(modulo.clave === 'tickets' ? { solicitante: nombre } : {}) })
  })
  const [errores, establecerErrores] = useState<Record<string, string>>({})
  const [conCambios, establecerConCambios] = useState(false)
  const quitarError = (clave: string) => establecerErrores((actuales) => Object.fromEntries(Object.entries(actuales).filter(([campo]) => campo !== clave)))
  const activo = todos.find((item) => item.id === activoId)

  const crear = usarAccion(() => {
    const visibles = Object.fromEntries(modulo.campos.filter((campo) => campo.visible?.(datos) ?? true).map((campo) => [campo.clave, (datos[campo.clave] ?? '').trim()]))
    return api.crearRegistro(modulo.clave, { activoId, sedeId: activo?.sedeId ?? sede, datos: visibles })
  }, { errorEnPagina: true, exito: (registro) => `${registro.folio} creado.`, alTerminar: (registro) => alCrear(registro.id) })

  function enviar(evento: FormEvent) {
    evento.preventDefault()
    const nuevos = validar(modulo.campos, datos)
    if (modulo.activo === 'obligatorio' && !activoId) nuevos.activo = 'Elige un activo de la lista.'
    if (modulo.activo !== 'obligatorio' && !activoId && !sede) nuevos.sede = 'Elige la sede.'
    establecerErrores(nuevos)
    if (Object.keys(nuevos).length) requestAnimationFrame(() => (formulario.current?.querySelector<HTMLElement>('[aria-invalid="true"], [role="alert"]'))?.scrollIntoView({ block: 'center' }))
    else crear.mutate(undefined)
  }

  return (
    <Dialogo titulo={modulo.accion} alCerrar={alCerrar} conCambios={conCambios}
      pie={<><Boton onClick={() => { if (!conCambios || window.confirm('Hay datos sin guardar. ¿Quieres descartarlos?')) alCerrar() }}>Cancelar</Boton><Boton type="submit" form={id} variante="principal" cargando={crear.isPending}>{modulo.accion}</Boton></>}>
      <form ref={formulario} id={id} onSubmit={enviar} noValidate className="space-y-4">
        {modulo.activo !== 'no' && <SelectorActivo valor={activoId} alCambiar={(nuevo) => { establecerActivoId(nuevo); quitarError('activo') }} error={errores.activo} etiqueta={modulo.activo === 'opcional' ? 'Activo relacionado (opcional)' : 'Activo'} />}
        {modulo.activo !== 'obligatorio' && !activo && sedes.length > 1 && (
          <CampoControl etiqueta="Sede" error={errores.sede}><select value={sede} onChange={(evento) => { establecerSede(evento.target.value); establecerDatos((actuales) => ({ ...actuales, ...(modulo.clave === 'auditorias' ? { ubicacion: '' } : {}) })); quitarError('sede') }}><option value="" disabled>Selecciona</option>{sedes.map((item) => <option key={item.id} value={item.id}>{item.nombre}</option>)}</select></CampoControl>
        )}
        <FormularioCampos campos={modulo.campos} datos={datos} errores={errores} sedeId={modulo.clave === 'auditorias' ? sede : undefined} alCambiar={(clave, valor) => { establecerConCambios(true); establecerDatos((actuales) => ({ ...actuales, [clave]: valor })); quitarError(clave) }} />
        {crear.isError && <MensajeError>{mensajeError(crear.error)}</MensajeError>}
      </form>
    </Dialogo>
  )
}
