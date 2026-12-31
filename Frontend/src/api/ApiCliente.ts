import type { Activo, ClaveModulo, Cliente, DatosActivo, Detectado, Esperado, Evento, Pesos, Registro, Rol, Sede, Ubicacion, Usuario } from './contratos/esquemas'

export type CredencialesAcceso = { correo: string; contraseña: string; rol?: Rol }

export type FilaConciliada = {
  fila: number
  decision: 'crear' | 'vincular' | 'descartar'
  activoId?: string
  motivo?: string
  datos: DatosActivo
}

export type ResultadoImportacion = { creados: number; vinculados: number; descartados: number }

export type DecisionDetectado =
  | { decision: 'crear' }
  | { decision: 'vincular'; activoId: string }
  | { decision: 'descartar'; motivo: string }

export type LecturaConteo =
  | { codigo: string }
  | { activoId: string; resultado: Esperado['resultado']; nota?: string }

export type RespuestaConteo = { registro: Registro; aviso: 'verificado' | 'repetido' | 'sobrante' | 'actualizado' }

export type NuevoRegistro = { activoId: string | null; sedeId: string; datos: Record<string, string> }

export interface ApiCliente {
  iniciarSesion(credenciales: CredencialesAcceso): Promise<Usuario>
  /** Devuelve null cuando no hay una sesión vigente. */
  obtenerUsuarioActual(): Promise<Usuario | null>
  cerrarSesion(): Promise<void>

  listarClientes(): Promise<Cliente[]>
  crearCliente(datos: Omit<Cliente, 'id'>): Promise<Cliente>
  listarSedes(): Promise<Sede[]>
  crearSede(datos: Omit<Sede, 'id'>): Promise<Sede>
  listarUbicaciones(): Promise<Ubicacion[]>
  crearUbicacion(datos: Omit<Ubicacion, 'id'>): Promise<Ubicacion>
  renombrarUbicacion(id: string, nombre: string): Promise<Ubicacion>
  listarUsuarios(): Promise<Usuario[]>
  guardarUsuario(datos: Omit<Usuario, 'id'> & { id?: string }): Promise<Usuario>

  listarActivos(): Promise<Activo[]>
  crearActivo(datos: DatosActivo): Promise<Activo>
  actualizarActivo(id: string, cambios: Partial<DatosActivo>, motivo: string, version: number): Promise<Activo>
  importarActivos(archivo: string, filas: FilaConciliada[]): Promise<ResultadoImportacion>
  registrarImpresion(ids: string[]): Promise<void>
  registrarExportacion(nombre: string, filas: number): Promise<void>

  listarRegistros(): Promise<Registro[]>
  crearRegistro(modulo: ClaveModulo, nuevo: NuevoRegistro): Promise<Registro>
  avanzarRegistro(id: string, transicion: string, datos: Record<string, string>): Promise<Registro>
  registrarConteo(id: string, lectura: LecturaConteo): Promise<RespuestaConteo>

  listarEventos(): Promise<Evento[]>
  listarDetectados(): Promise<Detectado[]>
  resolverDetectado(id: string, decision: DecisionDetectado): Promise<Detectado>
  obtenerPesosIst(): Promise<Pesos>
  guardarPesosIst(pesos: Pesos): Promise<Pesos>
}
