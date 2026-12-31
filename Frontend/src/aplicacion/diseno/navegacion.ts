import { ArrowLeftRight, BadgeCheck, Boxes, Building2, ChartNoAxesColumn, ClipboardCheck, FileSpreadsheet, History, House, KeyRound, ListTodo, MapPin, Network, PackageX, ScanLine, Settings, Tags, TicketCheck, UserRoundCheck, Wallet, Wrench, type LucideIcon } from 'lucide-react'
import type { Permiso } from '../../dominio/permisos'

export type Enlace = { etiqueta: string; ruta: string; icono: LucideIcon; permiso?: Permiso }

export const GRUPOS: { nombre: string; enlaces: Enlace[] }[] = [
  { nombre: 'Mi trabajo', enlaces: [
    { etiqueta: 'Inicio', ruta: '/inicio', icono: House },
    { etiqueta: 'Tareas', ruta: '/tareas', icono: ListTodo },
    { etiqueta: 'Escanear', ruta: '/escanear', icono: ScanLine },
  ] },
  { nombre: 'Inventario', enlaces: [
    { etiqueta: 'Activos', ruta: '/activos', icono: Boxes },
    { etiqueta: 'Ubicaciones', ruta: '/ubicaciones', icono: MapPin },
    { etiqueta: 'Etiquetas', ruta: '/etiquetas', icono: Tags },
    { etiqueta: 'Red', ruta: '/red', icono: Network },
    { etiqueta: 'Importar', ruta: '/importar', icono: FileSpreadsheet, permiso: 'importar' },
  ] },
  { nombre: 'Operación', enlaces: [
    { etiqueta: 'Asignaciones', ruta: '/asignaciones', icono: UserRoundCheck },
    { etiqueta: 'Movimientos', ruta: '/movimientos', icono: ArrowLeftRight },
    { etiqueta: 'Mantenciones', ruta: '/mantenciones', icono: Wrench },
    { etiqueta: 'Tickets', ruta: '/tickets', icono: TicketCheck },
    { etiqueta: 'Garantías y compras', ruta: '/garantias-compras', icono: BadgeCheck },
    { etiqueta: 'Licencias', ruta: '/licencias', icono: KeyRound },
  ] },
  { nombre: 'Control', enlaces: [
    { etiqueta: 'Auditorías', ruta: '/auditorias', icono: ClipboardCheck },
    { etiqueta: 'Bajas', ruta: '/bajas', icono: PackageX },
    { etiqueta: 'Presupuesto', ruta: '/presupuesto', icono: Wallet },
    { etiqueta: 'Informes', ruta: '/informes', icono: ChartNoAxesColumn },
    { etiqueta: 'Bitácora', ruta: '/bitacora', icono: History, permiso: 'bitacora' },
  ] },
  { nombre: 'Sistema', enlaces: [
    { etiqueta: 'Clientes y usuarios', ruta: '/administracion', icono: Building2, permiso: 'administrar' },
    { etiqueta: 'Ajustes', ruta: '/ajustes', icono: Settings },
  ] },
]

