import type { Rol, Usuario } from '../api/contratos/esquemas'

export const PERMISOS = {
  'activos.crear': 'Crear activos',
  'activos.editar': 'Corregir fichas',
  operar: 'Asignar, mover y mantener',
  tickets: 'Crear tickets',
  contar: 'Contar en auditorías',
  cerrar: 'Validar y cerrar',
  'bajas.proponer': 'Proponer bajas',
  'bajas.evaluar': 'Emitir informe de baja',
  'patrimonio.aprobar': 'Autorizar asuntos patrimoniales',
  presupuesto: 'Gestionar presupuesto',
  importar: 'Importar y conciliar',
  exportar: 'Exportar',
  bitacora: 'Ver bitácora',
  administrar: 'Administrar permisos y clientes',
} as const

export type Permiso = keyof typeof PERMISOS

export const NOMBRES_ROL: Record<Rol, string> = {
  ADMIN: 'Dirección Axioma Z',
  SUPERVISOR: 'Supervisor',
  TECNICO: 'Técnico',
  PRACTICANTE: 'Practicante',
  DIRECTOR: 'Director de colegio',
  REPRESENTANTE: 'Representante del cliente',
}

const matriz: Record<Rol, readonly Permiso[]> = {
  // Dirección administra todo, pero no autoriza bajas en nombre del cliente.
  ADMIN: ['activos.crear', 'activos.editar', 'operar', 'tickets', 'contar', 'cerrar', 'bajas.proponer', 'bajas.evaluar', 'presupuesto', 'importar', 'exportar', 'bitacora', 'administrar'],
  SUPERVISOR: ['activos.crear', 'activos.editar', 'operar', 'tickets', 'contar', 'cerrar', 'bajas.proponer', 'presupuesto', 'importar', 'exportar', 'bitacora'],
  TECNICO: ['activos.crear', 'activos.editar', 'operar', 'tickets', 'contar', 'bajas.proponer', 'importar', 'exportar'],
  PRACTICANTE: ['activos.crear', 'tickets', 'contar'],
  DIRECTOR: ['exportar'],
  REPRESENTANTE: ['patrimonio.aprobar', 'exportar', 'bitacora'],
}

export function puede(usuario: Usuario | null | undefined, permiso: Permiso) {
  return Boolean(usuario && matriz[usuario.rol].includes(permiso))
}

export function rolPuede(rol: Rol, permiso: Permiso) {
  return matriz[rol].includes(permiso)
}
