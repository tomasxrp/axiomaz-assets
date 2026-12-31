import { z } from 'zod'
import type { ApiCliente, CredencialesAcceso, DecisionDetectado, FilaConciliada, LecturaConteo, NuevoRegistro } from '../ApiCliente'
import {
  esquemaActivo, esquemaCliente, esquemaDetectado, esquemaEvento, esquemaPesos, esquemaRegistro, esquemaSede, esquemaUbicacion, esquemaUsuario,
  type ClaveModulo, type Cliente, type DatosActivo, type Pesos, type Sede, type Ubicacion, type Usuario,
} from '../contratos/esquemas'

export class ErrorApi extends Error {
  estado: number
  constructor(mensaje: string, estado: number) {
    super(mensaje)
    this.name = 'ErrorApi'
    this.estado = estado
  }
}

const MENSAJES: Record<number, string> = {
  401: 'Tu sesión terminó. Vuelve a ingresar.',
  403: 'Tu perfil no permite esta acción.',
  404: 'No encontramos lo que buscas.',
  409: 'Otra persona cambió estos datos. Recarga la página antes de guardar.',
  413: 'El archivo supera el tamaño permitido.',
}

const nada = z.unknown()

/** Token CSRF que Spring Security entrega en una cookie legible. */
function tokenCsrf() {
  const token = /(?:^|; )XSRF-TOKEN=([^;]+)/.exec(document.cookie)?.[1]
  return token ? { 'X-XSRF-TOKEN': decodeURIComponent(token) } : undefined
}

async function pedir<T>(ruta: string, esquema: z.ZodType<T>, metodo = 'GET', cuerpo?: unknown): Promise<T> {
  let respuesta: Response
  try {
    respuesta = await fetch(`/api${ruta}`, {
      method: metodo,
      credentials: 'include',
      headers: { Accept: 'application/json', ...(cuerpo === undefined ? {} : { 'Content-Type': 'application/json' }), ...(metodo === 'GET' ? {} : tokenCsrf()) },
      body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo),
      signal: AbortSignal.timeout(30_000),
    })
  } catch {
    throw new ErrorApi('No hay conexión con el servidor. Revisa la red e inténtalo otra vez.', 0)
  }
  if (!respuesta.ok) {
    // Spring entrega los errores como ProblemDetail: { title, detail }.
    const problema = await respuesta.json().catch(() => null) as { detail?: string } | null
    throw new ErrorApi((respuesta.status < 500 && problema?.detail) || MENSAJES[respuesta.status] || 'El servidor tuvo un problema. Inténtalo en unos minutos.', respuesta.status)
  }
  const texto = await respuesta.text()
  let cuerpoRecibido: unknown
  try {
    cuerpoRecibido = texto ? JSON.parse(texto) : undefined
  } catch {
    throw new ErrorApi('El servidor no respondió como se esperaba. Avisa a soporte.', respuesta.status)
  }
  const resultado = esquema.safeParse(cuerpoRecibido)
  if (!resultado.success) {
    console.error(`Respuesta inesperada de ${ruta}`, resultado.error)
    throw new ErrorApi('El servidor respondió con datos que esta versión no reconoce.', respuesta.status)
  }
  return resultado.data
}

export class ClienteHttp implements ApiCliente {
  iniciarSesion({ correo, contraseña }: CredencialesAcceso) { return pedir('/auth/login', esquemaUsuario, 'POST', { correo, contraseña }) }

  async obtenerUsuarioActual() {
    try {
      return await pedir('/me', esquemaUsuario)
    } catch (error) {
      if (error instanceof ErrorApi && error.estado === 401) return null
      throw error
    }
  }

  async cerrarSesion() { await pedir('/auth/logout', nada, 'POST') }

  listarClientes() { return pedir('/clientes', z.array(esquemaCliente)) }
  crearCliente(datos: Omit<Cliente, 'id'>) { return pedir('/clientes', esquemaCliente, 'POST', datos) }
  listarSedes() { return pedir('/establecimientos', z.array(esquemaSede)) }
  crearSede(datos: Omit<Sede, 'id'>) { return pedir('/establecimientos', esquemaSede, 'POST', datos) }
  listarUbicaciones() { return pedir('/ubicaciones', z.array(esquemaUbicacion)) }
  crearUbicacion(datos: Omit<Ubicacion, 'id'>) { return pedir('/ubicaciones', esquemaUbicacion, 'POST', datos) }
  renombrarUbicacion(id: string, nombre: string) { return pedir(`/ubicaciones/${id}`, esquemaUbicacion, 'PATCH', { nombre }) }
  listarUsuarios() { return pedir('/usuarios', z.array(esquemaUsuario)) }
  guardarUsuario(datos: Omit<Usuario, 'id'> & { id?: string }) { return pedir(datos.id ? `/usuarios/${datos.id}` : '/usuarios', esquemaUsuario, datos.id ? 'PUT' : 'POST', datos) }

  listarActivos() { return pedir('/activos', z.array(esquemaActivo)) }
  crearActivo(datos: DatosActivo) { return pedir('/activos', esquemaActivo, 'POST', datos) }
  actualizarActivo(id: string, cambios: Partial<DatosActivo>, motivo: string, version: number) { return pedir(`/activos/${id}`, esquemaActivo, 'PATCH', { cambios, motivo, version }) }
  importarActivos(archivo: string, filas: FilaConciliada[]) { return pedir('/importaciones', z.object({ creados: z.number(), vinculados: z.number(), descartados: z.number() }), 'POST', { archivo, filas }) }
  async registrarImpresion(ids: string[]) { await pedir('/etiquetas/impresiones', nada, 'POST', { ids }) }
  async registrarExportacion(nombre: string, filas: number) { await pedir('/informes/exportaciones', nada, 'POST', { nombre, filas }) }

  listarRegistros() { return pedir('/registros', z.array(esquemaRegistro)) }
  crearRegistro(modulo: ClaveModulo, nuevo: NuevoRegistro) { return pedir(`/registros/${modulo}`, esquemaRegistro, 'POST', nuevo) }
  avanzarRegistro(id: string, transicion: string, datos: Record<string, string>) { return pedir(`/registros/${id}/transiciones/${transicion}`, esquemaRegistro, 'POST', datos) }
  registrarConteo(id: string, lectura: LecturaConteo) { return pedir(`/registros/${id}/conteo`, z.object({ registro: esquemaRegistro, aviso: z.enum(['verificado', 'repetido', 'sobrante', 'actualizado']) }), 'POST', lectura) }

  listarEventos() { return pedir('/eventos', z.array(esquemaEvento)) }
  listarDetectados() { return pedir('/detectados', z.array(esquemaDetectado)) }
  resolverDetectado(id: string, decision: DecisionDetectado) { return pedir(`/detectados/${id}/conciliacion`, esquemaDetectado, 'POST', decision) }
  obtenerPesosIst() { return pedir('/ist/pesos', esquemaPesos) }
  guardarPesosIst(pesos: Pesos) { return pedir('/ist/pesos', esquemaPesos, 'PUT', pesos) }
}
