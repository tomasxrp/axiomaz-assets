/* oxlint-disable react/only-export-components -- este archivo solo define rutas */
import { lazy } from 'react'
import { createBrowserRouter, Navigate, type RouteObject } from 'react-router-dom'
import { MODULOS } from '../../api/contratos/esquemas'
import { PaginaAcceso } from '../../vistas/acceso/PaginaAcceso'
import { PaginaInicio } from '../../vistas/inicio/PaginaInicio'
import { DiseñoAplicacion } from '../diseno/DiseñoAplicacion'
import { ConPermiso, PaginaFalla, PaginaNoEncontrada } from './PaginasSistema'

const PaginaTareas = lazy(() => import('../../vistas/tareas/PaginaTareas').then((m) => ({ default: m.PaginaTareas })))
const PaginaActivos = lazy(() => import('../../vistas/activos/PaginaActivos').then((m) => ({ default: m.PaginaActivos })))
const PaginaDetalleActivo = lazy(() => import('../../vistas/activos/PaginaDetalleActivo').then((m) => ({ default: m.PaginaDetalleActivo })))
const PaginaFichaActivo = lazy(() => import('../../vistas/activos/PaginaFichaActivo').then((m) => ({ default: m.PaginaFichaActivo })))
const PaginaUbicaciones = lazy(() => import('../../vistas/ubicaciones/PaginaUbicaciones').then((m) => ({ default: m.PaginaUbicaciones })))
const PaginaEtiquetas = lazy(() => import('../../vistas/etiquetas/PaginaEtiquetas').then((m) => ({ default: m.PaginaEtiquetas })))
const PaginaEscaner = lazy(() => import('../../vistas/escanear/PaginaEscaner').then((m) => ({ default: m.PaginaEscaner })))
const PaginaImportar = lazy(() => import('../../vistas/importar/PaginaImportar').then((m) => ({ default: m.PaginaImportar })))
const PaginaModulo = lazy(() => import('../../vistas/operacion/PaginaModulo').then((m) => ({ default: m.PaginaModulo })))
const PaginaInformes = lazy(() => import('../../vistas/informes/PaginaInformes').then((m) => ({ default: m.PaginaInformes })))
const PaginaRed = lazy(() => import('../../vistas/red/PaginaRed').then((m) => ({ default: m.PaginaRed })))
const PaginaBitacora = lazy(() => import('../../vistas/bitacora/PaginaBitacora').then((m) => ({ default: m.PaginaBitacora })))
const PaginaAdministracion = lazy(() => import('../../vistas/administracion/PaginaAdministracion').then((m) => ({ default: m.PaginaAdministracion })))
const PaginaAjustes = lazy(() => import('../../vistas/ajustes/PaginaAjustes').then((m) => ({ default: m.PaginaAjustes })))

export const definicionRutas: RouteObject[] = [
  { path: '/acceso', element: <PaginaAcceso />, errorElement: <PaginaFalla /> },
  {
    path: '/',
    element: <DiseñoAplicacion />,
    errorElement: <PaginaFalla />,
    children: [
      { index: true, element: <Navigate to="/inicio" replace /> },
      { path: 'inicio', element: <PaginaInicio /> },
      { path: 'tareas', element: <PaginaTareas /> },
      { path: 'activos', element: <PaginaActivos /> },
      { path: 'activos/nuevo', element: <ConPermiso permiso="activos.crear"><PaginaFichaActivo key="nuevo" /></ConPermiso> },
      { path: 'activos/:id', element: <PaginaDetalleActivo /> },
      { path: 'activos/:id/editar', element: <ConPermiso permiso="activos.editar"><PaginaFichaActivo key="editar" /></ConPermiso> },
      { path: 'ubicaciones', element: <PaginaUbicaciones /> },
      { path: 'etiquetas', element: <PaginaEtiquetas /> },
      { path: 'escanear', element: <PaginaEscaner /> },
      { path: 'importar', element: <ConPermiso permiso="importar"><PaginaImportar /></ConPermiso> },
      { path: 'importar-exportar', element: <Navigate to="/importar" replace /> },
      ...MODULOS.map((clave) => ({ path: clave, element: <PaginaModulo key={clave} clave={clave} /> })),
      { path: 'informes', element: <PaginaInformes /> },
      { path: 'red', element: <PaginaRed /> },
      { path: 'bitacora', element: <ConPermiso permiso="bitacora"><PaginaBitacora /></ConPermiso> },
      { path: 'administracion', element: <ConPermiso permiso="administrar"><PaginaAdministracion /></ConPermiso> },
      { path: 'ajustes', element: <PaginaAjustes /> },
      { path: '*', element: <PaginaNoEncontrada /> },
    ],
  },
]

export const rutas = createBrowserRouter(definicionRutas)
