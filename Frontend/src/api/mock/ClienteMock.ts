import type { ApiCliente, CredencialesAcceso, DecisionDetectado, FilaConciliada, LecturaConteo, NuevoRegistro, RespuestaConteo } from '../ApiCliente'
import type { Activo, ClaveModulo, Cliente, DatosActivo, Evento, Pesos, Registro, Sede, Ubicacion, Usuario } from '../contratos/esquemas'
import { buscarPorCodigo, descendientes, fueraDeInventario, lugar } from '../../dominio/catalogo'
import { DIAS_FRECUENCIA, enCurso, MODULO, validar } from '../../dominio/modulos'
import { puede, type Permiso } from '../../dominio/permisos'
import { hoy, sumarDias } from '../../lib/fechas'
import { normalizar, nuevoId } from '../../lib/formato'
import { crearSemilla, VERSION_DEMO, type BaseDemo } from './semilla'

const CLAVE_BASE = 'axioma-demo'
const CLAVE_SESION = 'axioma-sesion'

const NOMBRE_CAMPO: Partial<Record<keyof Activo, string>> = {
  nombre: 'Nombre', serie: 'Serie', categoria: 'Categoría', marca: 'Marca', modelo: 'Modelo', propietario: 'Propietario', codigoCliente: 'Código del cliente',
  sedeId: 'Sede', ubicacionId: 'Ubicación', custodio: 'Custodio', estadoOperativo: 'Estado operativo', condicionFisica: 'Condición física', estadoPatrimonial: 'Estado patrimonial',
  verificacion: 'Verificación', criticidad: 'Criticidad', fechaCompra: 'Fecha de compra', valorCompra: 'Valor de compra', valorReposicion: 'Valor de reposición', garantiaHasta: 'Garantía hasta',
  atributos: 'Datos técnicos', adjuntos: 'Fotos y documentos',
}

function esperar(ms = 180) {
  return new Promise((resolver) => setTimeout(resolver, import.meta.env.MODE === 'test' ? 0 : ms))
}

/** Servicio de demostración: aplica las mismas reglas que debe validar el servidor y guarda en este navegador. */
export class ClienteMock implements ApiCliente {
  private memoria: BaseDemo | null = null

  private leer(): BaseDemo {
    try {
      const guardada = localStorage.getItem(CLAVE_BASE)
      if (guardada) {
        const base = JSON.parse(guardada) as BaseDemo
        if (base.version === VERSION_DEMO) return base
      }
    } catch {
      // Una base ilegible se reemplaza por la de demostración.
    }
    return structuredClone(this.memoria ??= crearSemilla())
  }

  private guardar(base: BaseDemo) {
    try {
      localStorage.setItem(CLAVE_BASE, JSON.stringify(base))
    } catch {
      throw new Error('No queda espacio en este navegador para la demostración. Quita algunas fotos e inténtalo otra vez.')
    }
  }

  private sesion(base: BaseDemo): Usuario {
    const usuario = base.usuarios.find((item) => item.id === localStorage.getItem(CLAVE_SESION) && item.activo)
    if (!usuario) throw new Error('Tu sesión terminó. Vuelve a ingresar.')
    return usuario
  }

  private async abrir(permiso?: Permiso) {
    await esperar()
    const base = this.leer()
    const usuario = this.sesion(base)
    if (permiso) this.exigir(usuario, permiso)
    return { base, usuario }
  }

  private exigir(usuario: Usuario, permiso: Permiso) {
    if (!puede(usuario, permiso)) throw new Error('Tu perfil no permite esta acción.')
  }

  private exigirSede(usuario: Usuario, sedeId: string) {
    if (!usuario.sedesPermitidas.includes(sedeId)) throw new Error('No tienes acceso a esa sede.')
  }

  private anotar(base: BaseDemo, usuario: Usuario, evento: Partial<Evento> & Pick<Evento, 'accion' | 'entidad' | 'entidadId' | 'referencia'>) {
    base.eventos.unshift({ id: nuevoId(), fecha: new Date().toISOString(), usuario: usuario.nombre, sedeId: null, cambios: [], motivo: '', ...evento })
  }

  private describir(base: BaseDemo, campo: keyof Activo, activo: Activo) {
    const valor = activo[campo]
    if (campo === 'sedeId') return base.sedes.find((sede) => sede.id === valor)?.nombre ?? '—'
    if (campo === 'ubicacionId') return valor ? lugar(activo, base.sedes, base.ubicaciones) : 'Pendiente'
    if (campo === 'adjuntos') return `${activo.adjuntos.length} archivos`
    if (campo === 'atributos') return Object.entries(activo.atributos).filter(([, dato]) => dato).map(([clave, dato]) => `${clave}: ${dato}`).join(', ') || '—'
    return valor === '' || valor === null ? '—' : String(valor)
  }

  private aplicar(base: BaseDemo, usuario: Usuario, activo: Activo, cambios: Partial<Activo>, accion: string, motivo: string) {
    const siguiente: Activo = { ...activo, ...cambios }
    const detalle = (Object.keys(cambios) as (keyof Activo)[])
      .filter((campo) => NOMBRE_CAMPO[campo] && JSON.stringify(activo[campo]) !== JSON.stringify(siguiente[campo]))
      .map((campo) => ({ campo: NOMBRE_CAMPO[campo] ?? campo, antes: this.describir(base, campo, activo), despues: this.describir(base, campo, siguiente) }))
    siguiente.version += 1
    siguiente.actualizadoEn = new Date().toISOString()
    base.activos = base.activos.map((item) => (item.id === activo.id ? siguiente : item))
    this.anotar(base, usuario, { accion, entidad: 'activo', entidadId: activo.id, sedeId: siguiente.sedeId, referencia: `${activo.codigo} · ${siguiente.nombre}`, cambios: detalle, motivo })
    return siguiente
  }

  private revisarFicha(base: BaseDemo, datos: DatosActivo, propio?: Activo) {
    if (!datos.nombre.trim()) throw new Error('El activo necesita un nombre.')
    if (!datos.categoria) throw new Error('Elige una categoría.')
    if (datos.ubicacionId && base.ubicaciones.find((ubicacion) => ubicacion.id === datos.ubicacionId)?.sedeId !== datos.sedeId) throw new Error('La ubicación no pertenece a la sede elegida.')
    const clienteId = base.sedes.find((sede) => sede.id === datos.sedeId)?.clienteId
    if (!clienteId) throw new Error('Elige una sede.')
    if (datos.serie.trim()) {
      const repetido = base.activos.find((item) => item.id !== propio?.id
        && base.sedes.find((sede) => sede.id === item.sedeId)?.clienteId === clienteId
        && normalizar(item.serie) === normalizar(datos.serie) && normalizar(item.marca) === normalizar(datos.marca))
      if (repetido) throw new Error(`La serie ${datos.serie} ya está registrada en ${repetido.codigo}.`)
    }
    return clienteId
  }

  private insertar(base: BaseDemo, usuario: Usuario, datos: DatosActivo, motivo = '') {
    this.exigirSede(usuario, datos.sedeId)
    const clienteId = this.revisarFicha(base, datos)
    const correlativo = (base.correlativos[clienteId] ?? 0) + 1
    base.correlativos[clienteId] = correlativo
    const cliente = base.clientes.find((item) => item.id === clienteId)
    const ahora = new Date().toISOString()
    const activo: Activo = {
      ...datos, serie: datos.serie.trim(), nombre: datos.nombre.trim(),
      id: nuevoId(), codigo: `AZ-${cliente?.codigo}-${String(correlativo).padStart(6, '0')}`,
      custodio: '', estadoPatrimonial: 'registrado', version: 1, creadoEn: ahora, actualizadoEn: ahora,
    }
    base.activos.push(activo)
    this.anotar(base, usuario, { accion: 'Alta del activo', entidad: 'activo', entidadId: activo.id, sedeId: activo.sedeId, referencia: `${activo.codigo} · ${activo.nombre}`, motivo })
    return activo
  }

  async iniciarSesion({ correo, rol }: CredencialesAcceso) {
    await esperar(300)
    const base = this.leer()
    const usuario = base.usuarios.find((item) => item.activo && (rol ? item.rol === rol : normalizar(item.correo) === normalizar(correo)))
    if (!usuario) throw new Error('No encontramos una cuenta activa con esos datos.')
    localStorage.setItem(CLAVE_SESION, usuario.id)
    this.guardar(base)
    return usuario
  }

  async obtenerUsuarioActual() {
    const base = this.leer()
    return base.usuarios.find((item) => item.id === localStorage.getItem(CLAVE_SESION) && item.activo) ?? null
  }

  async cerrarSesion() {
    localStorage.removeItem(CLAVE_SESION)
  }

  async listarSedes() {
    const { base, usuario } = await this.abrir()
    return base.sedes.filter((sede) => usuario.sedesPermitidas.includes(sede.id))
  }

  async listarClientes() {
    const { base, usuario } = await this.abrir()
    if (usuario.rol === 'ADMIN') return base.clientes
    const permitidos = new Set(base.sedes.filter((sede) => usuario.sedesPermitidas.includes(sede.id)).map((sede) => sede.clienteId))
    return base.clientes.filter((cliente) => permitidos.has(cliente.id))
  }

  async crearCliente(datos: Omit<Cliente, 'id'>) {
    const { base, usuario } = await this.abrir('administrar')
    const codigo = datos.codigo.trim().toUpperCase()
    if (!datos.nombre.trim()) throw new Error('El cliente necesita un nombre.')
    if (!/^[A-Z]{2,4}$/.test(codigo)) throw new Error('El código debe tener entre 2 y 4 letras.')
    if (base.clientes.some((cliente) => cliente.codigo === codigo)) throw new Error('Ese código ya pertenece a otro cliente.')
    const cliente = { id: nuevoId(), nombre: datos.nombre.trim(), codigo }
    base.clientes.push(cliente)
    this.anotar(base, usuario, { accion: 'Creó un cliente', entidad: 'cliente', entidadId: cliente.id, referencia: cliente.nombre })
    this.guardar(base)
    return cliente
  }

  async crearSede(datos: Omit<Sede, 'id'>) {
    const { base, usuario } = await this.abrir('administrar')
    if (!datos.nombre.trim() || !datos.clienteId) throw new Error('Indica el nombre y el cliente.')
    const sede = { id: nuevoId(), clienteId: datos.clienteId, nombre: datos.nombre.trim() }
    base.sedes.push(sede)
    base.usuarios = base.usuarios.map((item) => (item.rol === 'ADMIN' ? { ...item, sedesPermitidas: [...item.sedesPermitidas, sede.id] } : item))
    this.anotar(base, usuario, { accion: 'Creó una sede', entidad: 'sede', entidadId: sede.id, sedeId: sede.id, referencia: sede.nombre })
    this.guardar(base)
    return sede
  }

  async listarUbicaciones() {
    const { base, usuario } = await this.abrir()
    return base.ubicaciones.filter((ubicacion) => usuario.sedesPermitidas.includes(ubicacion.sedeId))
  }

  async crearUbicacion(datos: Omit<Ubicacion, 'id'>) {
    const { base, usuario } = await this.abrir('operar')
    this.exigirSede(usuario, datos.sedeId)
    const nombre = datos.nombre.trim()
    if (!nombre) throw new Error('La ubicación necesita un nombre.')
    if (base.ubicaciones.some((item) => item.sedeId === datos.sedeId && item.padreId === datos.padreId && normalizar(item.nombre) === normalizar(nombre))) throw new Error('Ya existe una ubicación con ese nombre en el mismo nivel.')
    const ubicacion = { ...datos, nombre, id: nuevoId() }
    base.ubicaciones.push(ubicacion)
    this.anotar(base, usuario, { accion: 'Creó una ubicación', entidad: 'ubicacion', entidadId: ubicacion.id, sedeId: ubicacion.sedeId, referencia: nombre })
    this.guardar(base)
    return ubicacion
  }

  async renombrarUbicacion(id: string, nombre: string) {
    const { base, usuario } = await this.abrir('operar')
    const ubicacion = base.ubicaciones.find((item) => item.id === id)
    if (!ubicacion || !nombre.trim()) throw new Error('La ubicación necesita un nombre.')
    this.exigirSede(usuario, ubicacion.sedeId)
    const antes = ubicacion.nombre
    ubicacion.nombre = nombre.trim()
    this.anotar(base, usuario, { accion: 'Renombró una ubicación', entidad: 'ubicacion', entidadId: id, sedeId: ubicacion.sedeId, referencia: ubicacion.nombre, cambios: [{ campo: 'Nombre', antes, despues: ubicacion.nombre }] })
    this.guardar(base)
    return ubicacion
  }

  async listarUsuarios() {
    const { base } = await this.abrir('administrar')
    return base.usuarios
  }

  async guardarUsuario(datos: Omit<Usuario, 'id'> & { id?: string }) {
    const { base, usuario } = await this.abrir('administrar')
    if (!datos.nombre.trim() || !/^\S+@\S+\.\S+$/.test(datos.correo)) throw new Error('Revisa el nombre y el correo.')
    if (base.usuarios.some((item) => item.id !== datos.id && normalizar(item.correo) === normalizar(datos.correo))) throw new Error('Ya existe una cuenta con ese correo.')
    if (datos.id === usuario.id && (!datos.activo || datos.rol !== usuario.rol)) throw new Error('No puedes quitarte tu propio acceso de administración.')
    const guardado: Usuario = { ...datos, id: datos.id ?? nuevoId() }
    const previo = base.usuarios.find((item) => item.id === guardado.id)
    base.usuarios = previo ? base.usuarios.map((item) => (item.id === guardado.id ? guardado : item)) : [...base.usuarios, guardado]
    const cambios = previo ? [
      { campo: 'Rol', antes: previo.rol, despues: guardado.rol },
      { campo: 'Acceso', antes: previo.activo ? 'Activo' : 'Desactivado', despues: guardado.activo ? 'Activo' : 'Desactivado' },
      { campo: 'Sedes', antes: String(previo.sedesPermitidas.length), despues: String(guardado.sedesPermitidas.length) },
    ].filter((cambio) => cambio.antes !== cambio.despues) : []
    this.anotar(base, usuario, { accion: previo ? 'Cambió permisos de una cuenta' : 'Creó una cuenta', entidad: 'usuario', entidadId: guardado.id, referencia: guardado.nombre, cambios })
    this.guardar(base)
    return guardado
  }

  async listarActivos() {
    const { base, usuario } = await this.abrir()
    return base.activos.filter((activo) => usuario.sedesPermitidas.includes(activo.sedeId))
  }

  async crearActivo(datos: DatosActivo) {
    const { base, usuario } = await this.abrir('activos.crear')
    const activo = this.insertar(base, usuario, datos)
    this.guardar(base)
    return activo
  }

  async actualizarActivo(id: string, cambios: Partial<DatosActivo>, motivo: string, version: number) {
    const { base, usuario } = await this.abrir('activos.editar')
    const activo = base.activos.find((item) => item.id === id)
    if (!activo) throw new Error('El activo ya no está disponible.')
    this.exigirSede(usuario, activo.sedeId)
    if (cambios.sedeId) this.exigirSede(usuario, cambios.sedeId)
    if (fueraDeInventario(activo)) throw new Error('Un activo dado de baja no se puede modificar.')
    if (activo.version !== version) throw new Error('Otra persona cambió esta ficha mientras la editabas. Recárgala antes de guardar.')
    if (!motivo.trim()) throw new Error('Indica el motivo del cambio.')
    this.revisarFicha(base, { ...activo, ...cambios }, activo)
    const siguiente = this.aplicar(base, usuario, activo, cambios, 'Corrigió la ficha', motivo.trim())
    this.guardar(base)
    return siguiente
  }

  async importarActivos(archivo: string, filas: FilaConciliada[]) {
    const { base, usuario } = await this.abrir('importar')
    const resultado = { creados: 0, vinculados: 0, descartados: 0 }
    // La base solo se guarda al final: si una fila falla, no se importa ninguna.
    for (const fila of filas) {
      try {
        if (fila.decision === 'descartar') {
          if (!fila.motivo?.trim()) throw new Error('falta el motivo del descarte.')
          resultado.descartados += 1
        } else if (fila.decision === 'vincular') {
          const activo = base.activos.find((item) => item.id === fila.activoId)
          if (!activo) throw new Error('elige el activo existente.')
          this.exigirSede(usuario, activo.sedeId)
          // Solo se completan datos vacíos: lo observado en terreno prevalece sobre lo declarado.
          const completar: Partial<Activo> = {}
          if (!activo.serie && fila.datos.serie) completar.serie = fila.datos.serie
          if (!activo.codigoCliente && fila.datos.codigoCliente) completar.codigoCliente = fila.datos.codigoCliente
          if (!activo.marca && fila.datos.marca) completar.marca = fila.datos.marca
          if (!activo.modelo && fila.datos.modelo) completar.modelo = fila.datos.modelo
          if (!activo.fechaCompra && fila.datos.fechaCompra) completar.fechaCompra = fila.datos.fechaCompra
          this.revisarFicha(base, { ...activo, ...completar }, activo)
          this.aplicar(base, usuario, activo, completar, 'Vinculó una fila importada', `${archivo}, fila ${fila.fila}`)
          resultado.vinculados += 1
        } else {
          this.insertar(base, usuario, fila.datos, `${archivo}, fila ${fila.fila}`)
          resultado.creados += 1
        }
      } catch (error) {
        throw new Error(`Fila ${fila.fila}: ${error instanceof Error ? error.message : 'no se pudo procesar.'}`)
      }
    }
    const descartes = filas.filter((fila) => fila.decision === 'descartar').map((fila) => `fila ${fila.fila}: ${fila.motivo}`).join('; ')
    this.anotar(base, usuario, { accion: 'Importó activos', entidad: 'importacion', entidadId: nuevoId(), sedeId: filas[0]?.datos.sedeId ?? null, referencia: `${archivo}: ${resultado.creados} creados, ${resultado.vinculados} vinculados, ${resultado.descartados} descartados`, motivo: descartes && `Descartes: ${descartes}` })
    this.guardar(base)
    return resultado
  }

  async registrarImpresion(ids: string[]) {
    const { base, usuario } = await this.abrir()
    for (const activo of base.activos.filter((item) => ids.includes(item.id) && usuario.sedesPermitidas.includes(item.sedeId))) {
      const previa = base.eventos.some((evento) => evento.entidadId === activo.id && evento.accion.endsWith('etiqueta'))
      this.anotar(base, usuario, { accion: previa ? 'Reimprimió la etiqueta' : 'Imprimió la etiqueta', entidad: 'activo', entidadId: activo.id, sedeId: activo.sedeId, referencia: `${activo.codigo} · ${activo.nombre}` })
    }
    this.guardar(base)
  }

  async registrarExportacion(nombre: string, cantidad: number) {
    const { base, usuario } = await this.abrir('exportar')
    this.anotar(base, usuario, { accion: 'Exportó un informe', entidad: 'informe', entidadId: nuevoId(), referencia: `${nombre}: ${cantidad} filas` })
    this.guardar(base)
  }

  private visible(usuario: Usuario, registro: Registro) {
    return usuario.sedesPermitidas.includes(registro.sedeId) || usuario.sedesPermitidas.includes(registro.datos.destinoSedeId ?? '')
  }

  async listarRegistros() {
    const { base, usuario } = await this.abrir()
    return base.registros.filter((registro) => this.visible(usuario, registro))
  }

  private insertarRegistro(base: BaseDemo, usuario: Usuario, clave: ClaveModulo, nuevo: NuevoRegistro) {
    const modulo = MODULO[clave]
    const activo = nuevo.activoId ? base.activos.find((item) => item.id === nuevo.activoId) : undefined
    if (modulo.activo === 'obligatorio' && !activo) throw new Error('Elige un activo.')
    const sedeId = activo?.sedeId ?? nuevo.sedeId
    this.exigirSede(usuario, sedeId)
    if (activo && fueraDeInventario(activo)) throw new Error('Ese activo ya fue dado de baja.')
    const error = Object.values(validar(modulo.campos, nuevo.datos))[0]
    if (error) throw new Error(error)
    if (activo && modulo.exclusivo) {
      const abierto = base.registros.find((registro) => registro.modulo === clave && registro.activoId === activo.id && enCurso(registro))
      if (abierto) throw new Error(`${activo.codigo} ya tiene un registro en curso: ${abierto.folio}.`)
    }
    if (clave === 'presupuesto' && activo && base.registros.some((registro) => registro.modulo === clave && registro.activoId === activo.id && registro.datos.anio === nuevo.datos.anio && registro.estado !== 'Rechazada')) {
      throw new Error(`${activo.codigo} ya tiene una recomendación para ${nuevo.datos.anio}.`)
    }
    const datos = { ...nuevo.datos }
    if (clave === 'movimientos' && activo) {
      datos.origenNombre = lugar(activo, base.sedes, base.ubicaciones)
      if (datos.tipo === 'Traslado') {
        const destino = base.ubicaciones.find((ubicacion) => ubicacion.id === datos.destino)
        if (!destino) throw new Error('Elige el destino.')
        this.exigirSede(usuario, destino.sedeId)
        if (destino.id === activo.ubicacionId) throw new Error('El activo ya está en ese lugar.')
        datos.destinoSedeId = destino.sedeId
        datos.destinoNombre = lugar({ sedeId: destino.sedeId, ubicacionId: destino.id }, base.sedes, base.ubicaciones)
      }
    }
    let conteo: Registro['conteo'] = null
    if (clave === 'auditorias') {
      const lugares = datos.ubicacion ? descendientes(datos.ubicacion, base.ubicaciones) : null
      const esperados = base.activos.filter((item) => item.sedeId === sedeId && !fueraDeInventario(item) && (!lugares || lugares.has(item.ubicacionId ?? '')))
      if (!esperados.length) throw new Error('No hay activos que contar en ese lugar.')
      conteo = { esperados: esperados.map((item) => ({ activoId: item.id, resultado: 'pendiente', nota: '' })), sobrantes: [] }
      if (datos.ubicacion) datos.ubicacionNombre = base.ubicaciones.find((ubicacion) => ubicacion.id === datos.ubicacion)?.nombre ?? ''
    }
    const numeros = base.registros.filter((registro) => registro.modulo === clave).map((registro) => Number(registro.folio.split('-')[1]))
    const ahora = new Date().toISOString()
    const registro: Registro = {
      id: nuevoId(), modulo: clave, folio: `${modulo.prefijo}-${String(Math.max(0, ...numeros) + 1).padStart(6, '0')}`,
      titulo: modulo.titular?.(datos) || activo?.nombre || modulo.singular,
      activoId: activo?.id ?? null, sedeId, estado: modulo.estadoInicial(datos), datos, conteo, creadoEn: ahora, creadoPor: usuario.nombre,
      pasos: [{ fecha: ahora, usuario: usuario.nombre, accion: 'Registro creado', detalle: '' }],
    }
    base.registros.unshift(registro)
    this.anotar(base, usuario, { accion: `Creó ${modulo.singular}`, entidad: clave, entidadId: registro.id, sedeId, referencia: `${registro.folio} · ${registro.titulo}` })
    this.efecto(base, usuario, registro, 'Registro creado')
    return registro
  }

  private efecto(base: BaseDemo, usuario: Usuario, registro: Registro, accion: string) {
    const activo = base.activos.find((item) => item.id === registro.activoId)
    if (!activo) return
    const cambios = MODULO[registro.modulo].efectos?.[registro.estado]?.(registro, activo) ?? {}
    this.aplicar(base, usuario, activo, cambios, `${MODULO[registro.modulo].titulo}: ${accion.toLowerCase()}`, registro.folio)
  }

  async crearRegistro(clave: ClaveModulo, nuevo: NuevoRegistro) {
    const { base, usuario } = await this.abrir(MODULO[clave].crear)
    const registro = this.insertarRegistro(base, usuario, clave, nuevo)
    this.guardar(base)
    return registro
  }

  async avanzarRegistro(id: string, clave: string, datos: Record<string, string>) {
    const { base, usuario } = await this.abrir()
    const registro = base.registros.find((item) => item.id === id && this.visible(usuario, item))
    if (!registro) throw new Error('El registro ya no está disponible.')
    const modulo = MODULO[registro.modulo]
    const paso = modulo.transiciones.find((item) => item.clave === clave)
    if (!paso || !paso.de.includes(registro.estado) || paso.visible?.(registro) === false) throw new Error('Alguien ya actualizó este registro. Vuelve a abrirlo.')
    this.exigir(usuario, paso.permiso)
    const error = Object.values(validar(paso.campos ?? [], datos))[0]
    if (error) throw new Error(error)
    const detalle = (paso.campos ?? []).filter((campo) => datos[campo.clave]).map((campo) => `${campo.etiqueta}: ${campo.tipo === 'casilla' ? 'Sí' : datos[campo.clave].replaceAll('\n', ', ')}`).join(' · ')
    // El motivo pertenece al paso, no a la ficha del registro.
    registro.datos = { ...registro.datos, ...Object.fromEntries(Object.entries(datos).filter(([campo]) => campo !== 'motivo')) }
    if (registro.modulo === 'mantenciones' && clave === 'terminar') registro.datos.terminadaEl = hoy()
    registro.estado = paso.a
    registro.pasos.push({ fecha: new Date().toISOString(), usuario: usuario.nombre, accion: paso.etiqueta, detalle })
    this.anotar(base, usuario, { accion: paso.etiqueta, entidad: registro.modulo, entidadId: registro.id, sedeId: registro.sedeId, referencia: `${registro.folio} · ${registro.titulo}`, motivo: datos.motivo ?? '' })
    this.efecto(base, usuario, registro, paso.etiqueta)
    if (registro.modulo === 'auditorias' && clave === 'cerrar' && registro.conteo) this.cerrarConteo(base, usuario, registro, datos.marcarFaltantes === 'Sí')
    const dias = DIAS_FRECUENCIA[registro.datos.frecuencia ?? '']
    if (registro.modulo === 'mantenciones' && clave === 'cerrar' && dias && registro.activoId) {
      const margen = Math.round((Date.parse(registro.datos.plazo) - Date.parse(registro.datos.programada)) / 86_400_000)
      const programada = sumarDias(hoy(), dias)
      const heredados = Object.fromEntries(modulo.campos.map((campo) => [campo.clave, registro.datos[campo.clave] ?? '']))
      this.insertarRegistro(base, usuario, 'mantenciones', { activoId: registro.activoId, sedeId: registro.sedeId, datos: { ...heredados, programada, plazo: sumarDias(programada, Math.max(0, margen)) } })
    }
    this.guardar(base)
    return registro
  }

  private cerrarConteo(base: BaseDemo, usuario: Usuario, registro: Registro, marcar: boolean) {
    for (const esperado of registro.conteo?.esperados ?? []) {
      const activo = base.activos.find((item) => item.id === esperado.activoId)
      if (esperado.resultado === 'pendiente') {
        esperado.resultado = 'faltante'
        if (activo && marcar) this.aplicar(base, usuario, activo, { estadoOperativo: 'no localizado' }, 'Faltante en auditoría', registro.folio)
      } else if (activo && esperado.resultado !== 'faltante') {
        this.aplicar(base, usuario, activo, { verificacion: 'verificado' }, 'Verificado en auditoría', registro.folio)
      }
    }
  }

  async registrarConteo(id: string, lectura: LecturaConteo): Promise<RespuestaConteo> {
    const { base, usuario } = await this.abrir('contar')
    const registro = base.registros.find((item) => item.id === id && this.visible(usuario, item))
    if (!registro?.conteo || registro.estado !== 'Abierta') throw new Error('Esta campaña ya está cerrada.')
    let aviso: RespuestaConteo['aviso'] = 'actualizado'
    if ('activoId' in lectura) {
      const esperado = registro.conteo.esperados.find((item) => item.activoId === lectura.activoId)
      if (!esperado) throw new Error('Ese activo no está en la lista esperada.')
      esperado.resultado = lectura.resultado
      esperado.nota = lectura.nota ?? esperado.nota
    } else {
      const activo = buscarPorCodigo(lectura.codigo, base.activos.filter((item) => usuario.sedesPermitidas.includes(item.sedeId)))
      const esperado = registro.conteo.esperados.find((item) => item.activoId === activo?.id)
      if (esperado) {
        aviso = esperado.resultado === 'pendiente' ? 'verificado' : 'repetido'
        if (aviso === 'verificado') esperado.resultado = 'verificado'
      } else {
        const codigo = activo?.codigo ?? lectura.codigo.trim()
        aviso = registro.conteo.sobrantes.some((item) => item.codigo === codigo) ? 'repetido' : 'sobrante'
        if (aviso === 'sobrante') registro.conteo.sobrantes.push({ codigo, activoId: activo?.id ?? null })
      }
    }
    this.guardar(base)
    return { registro, aviso }
  }

  async listarEventos() {
    const { base, usuario } = await this.abrir()
    const propios = base.eventos.filter((evento) => (evento.sedeId ? usuario.sedesPermitidas.includes(evento.sedeId) : usuario.rol === 'ADMIN'))
    // Sin permiso de bitácora solo se ve el historial de los activos.
    return puede(usuario, 'bitacora') ? propios : propios.filter((evento) => evento.entidad === 'activo')
  }

  async listarDetectados() {
    const { base, usuario } = await this.abrir()
    return base.detectados.filter((equipo) => usuario.sedesPermitidas.includes(equipo.sedeId))
  }

  async resolverDetectado(id: string, decision: DecisionDetectado) {
    const { base, usuario } = await this.abrir('importar')
    const equipo = base.detectados.find((item) => item.id === id)
    if (!equipo || equipo.estado !== 'pendiente') throw new Error('Ese equipo ya fue conciliado.')
    this.exigirSede(usuario, equipo.sedeId)
    if (decision.decision === 'descartar') {
      if (!decision.motivo.trim()) throw new Error('Indica el motivo del descarte.')
      equipo.estado = 'descartado'
      equipo.motivo = decision.motivo.trim()
    } else {
      const tecnicos = { ip: equipo.ip, mac: equipo.mac, so: equipo.sistema }
      if (decision.decision === 'vincular') {
        const activo = base.activos.find((item) => item.id === decision.activoId)
        if (!activo) throw new Error('Elige el activo que corresponde.')
        this.exigirSede(usuario, activo.sedeId)
        this.aplicar(base, usuario, activo, { atributos: { ...activo.atributos, ...tecnicos } }, 'Vinculó un equipo detectado', equipo.nombre)
        equipo.activoId = activo.id
      } else {
        const activo = this.insertar(base, usuario, {
          nombre: equipo.nombre, serie: '', categoria: 'Computación', marca: '', modelo: '', codigoCliente: '', propietario: '', origen: 'AGENTE', sedeId: equipo.sedeId, ubicacionId: null,
          estadoOperativo: 'pendiente de revisión', condicionFisica: 'no evaluado', verificacion: 'pendiente', criticidad: 'media', fechaCompra: '', valorCompra: null, valorReposicion: null, garantiaHasta: '', atributos: tecnicos, adjuntos: [],
        }, 'Detectado en la red')
        equipo.activoId = activo.id
      }
      equipo.estado = 'vinculado'
    }
    this.anotar(base, usuario, { accion: `Concilió un equipo detectado`, entidad: 'red', entidadId: id, sedeId: equipo.sedeId, referencia: `${equipo.nombre} · ${equipo.estado}`, motivo: equipo.motivo })
    this.guardar(base)
    return equipo
  }

  async obtenerPesosIst() {
    const { base } = await this.abrir()
    return base.pesos
  }

  async guardarPesosIst(pesos: Pesos) {
    const { base, usuario } = await this.abrir('administrar')
    if (Object.values(pesos).some((peso) => !(peso >= 0)) || Math.round(Object.values(pesos).reduce((suma, peso) => suma + peso, 0)) !== 100) throw new Error('Los pesos deben sumar 100 %.')
    base.pesos = pesos
    this.anotar(base, usuario, { accion: 'Cambió los pesos del IST', entidad: 'ist', entidadId: 'ist', referencia: 'Índice de Salud Tecnológica' })
    this.guardar(base)
    return pesos
  }
}
