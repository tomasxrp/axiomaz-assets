/* oxlint-disable react-hooks/rules-of-hooks -- los hooks de este proyecto usan el prefijo «usar» */
import { useMemo } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { reunirAlertas } from '../dominio/alertas'
import { puede, type Permiso } from '../dominio/permisos'
import { usarApi } from './proveedores/ProveedorApi'
import { usarAvisos } from './proveedores/ProveedorAvisos'
import { usarSedeElegida } from './proveedores/ProveedorSede'

export const mensajeError = (error: unknown) => (error instanceof Error ? error.message : 'Algo salió mal. Inténtalo otra vez.')

export function usarSesion() {
  const api = usarApi()
  const consulta = useQuery({ queryKey: ['sesion'], queryFn: () => api.obtenerUsuarioActual(), staleTime: 60_000 })
  const usuario = consulta.data ?? null
  return { ...consulta, usuario, puede: (permiso: Permiso) => puede(usuario, permiso) }
}

export function usarSedes() {
  const api = usarApi()
  const consulta = useQuery({ queryKey: ['sedes'], queryFn: () => api.listarSedes() })
  const { sede, establecerSede } = usarSedeElegida()
  const sedes = consulta.data ?? []
  // Una sede guardada por otra cuenta puede no estar autorizada para esta.
  const sedeId = sedes.some((item) => item.id === sede) ? sede : ''
  return { ...consulta, sedes, sedeId, establecerSede }
}

export function usarUbicaciones() {
  const api = usarApi()
  const consulta = useQuery({ queryKey: ['ubicaciones'], queryFn: () => api.listarUbicaciones() })
  return { ...consulta, ubicaciones: consulta.data ?? [] }
}

export function usarActivos() {
  const api = usarApi()
  const consulta = useQuery({ queryKey: ['activos'], queryFn: () => api.listarActivos() })
  const { sedeId } = usarSedes()
  const activos = useMemo(() => consulta.data?.filter((activo) => !sedeId || activo.sedeId === sedeId) ?? [], [consulta.data, sedeId])
  /** `todos` ignora la sede elegida: se usa para buscar por código o resolver un enlace. */
  return { ...consulta, activos, todos: consulta.data ?? [] }
}

export function usarRegistros() {
  const api = usarApi()
  const consulta = useQuery({ queryKey: ['registros'], queryFn: () => api.listarRegistros() })
  const { sedeId } = usarSedes()
  const registros = useMemo(() => consulta.data?.filter((registro) => !sedeId || registro.sedeId === sedeId || registro.datos.destinoSedeId === sedeId) ?? [], [consulta.data, sedeId])
  return { ...consulta, registros, todos: consulta.data ?? [] }
}

export function usarEventos() {
  const api = usarApi()
  const consulta = useQuery({ queryKey: ['eventos'], queryFn: () => api.listarEventos() })
  return { ...consulta, eventos: consulta.data ?? [] }
}

export function usarAlertas() {
  const { activos } = usarActivos()
  const { registros } = usarRegistros()
  const { usuario } = usarSesion()
  return useMemo(() => reunirAlertas(activos, registros, usuario), [activos, registros, usuario])
}

/** Ejecuta un cambio, actualiza todo lo que pueda depender de él y avisa el resultado. */
export function usarAccion<Entrada, Salida>(
  ejecutar: (entrada: Entrada) => Promise<Salida>,
  opciones: { exito?: string | ((salida: Salida) => string); alTerminar?: (salida: Salida) => void; errorEnPagina?: boolean } = {},
) {
  const consultas = useQueryClient()
  const avisar = usarAvisos()
  return useMutation({
    mutationFn: ejecutar,
    onSuccess: async (salida) => {
      await consultas.invalidateQueries()
      if (opciones.exito) avisar(typeof opciones.exito === 'function' ? opciones.exito(salida) : opciones.exito)
      opciones.alTerminar?.(salida)
    },
    onError: (error) => {
      if (!opciones.errorEnPagina) avisar(mensajeError(error), 'error')
    },
  })
}
