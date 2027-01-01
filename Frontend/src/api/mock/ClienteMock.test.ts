import { beforeEach, describe, expect, it } from 'vitest'
import type { Rol } from '../contratos/esquemas'
import { hoy, sumarDias } from '../../lib/fechas'
import { ClienteMock } from './ClienteMock'

const api = new ClienteMock()
const entrar = (rol: Rol) => api.iniciarSesion({ correo: '', contraseña: '', rol })
const buscar = async (codigo: string) => (await api.listarActivos()).find((activo) => activo.codigo === codigo)!
const avanzar = async (rol: Rol, id: string, paso: string, datos = {}) => { await entrar(rol); return api.avanzarRegistro(id, paso, datos) }

beforeEach(() => localStorage.clear())

describe('sesión y alcance', () => {
  it('sin ingresar no hay usuario ni datos', async () => {
    expect(await api.obtenerUsuarioActual()).toBeNull()
    await expect(api.listarActivos()).rejects.toThrow('sesión')
  })

  it('cada usuario ve solo sus sedes', async () => {
    await entrar('DIRECTOR')
    expect(new Set((await api.listarActivos()).map((activo) => activo.sedeId))).toEqual(new Set(['sede-norte']))
    expect((await api.listarSedes()).map((sede) => sede.id)).toEqual(['sede-norte'])
  })

  it('un usuario sin acceso a la sede no puede registrar en ella', async () => {
    await entrar('TECNICO')
    const base = await buscar('AZ-AC-000001')
    await expect(api.crearActivo({ ...base, serie: 'X1', sedeId: 'sede-otro', ubicacionId: null })).rejects.toThrow('acceso')
  })

  it('el director no puede modificar', async () => {
    await entrar('DIRECTOR')
    const [activo] = await api.listarActivos()
    await expect(api.actualizarActivo(activo.id, { nombre: 'X' }, 'prueba', activo.version)).rejects.toThrow('perfil')
  })
})

describe('fichas', () => {
  it('asigna códigos correlativos por cliente e impide series repetidas', async () => {
    await entrar('TECNICO')
    const base = await buscar('AZ-AC-000001')
    const nuevo = await api.crearActivo({ ...base, serie: 'NUEVA-1' })
    expect(nuevo.codigo).toBe('AZ-AC-000025')
    expect(nuevo.custodio).toBe('')
    await expect(api.crearActivo({ ...base, serie: 'nueva-1' })).rejects.toThrow('AZ-AC-000025')
  })

  it('detecta ediciones en conflicto y guarda el valor anterior', async () => {
    await entrar('TECNICO')
    const activo = await buscar('AZ-AC-000001')
    await api.actualizarActivo(activo.id, { modelo: 'T14s' }, 'Modelo mal escrito', activo.version)
    await expect(api.actualizarActivo(activo.id, { modelo: 'Otro' }, 'x', activo.version)).rejects.toThrow('Otra persona')
    const [evento] = await api.listarEventos()
    expect(evento.cambios).toEqual([{ campo: 'Modelo', antes: 'ThinkPad T14', despues: 'T14s' }])
    expect(evento.motivo).toBe('Modelo mal escrito')
  })
})

describe('flujos', () => {
  it('la baja solo avanza con la autorización del cliente', async () => {
    await entrar('TECNICO')
    const activo = await buscar('AZ-AC-000002')
    const { id } = await api.crearRegistro('bajas', { activoId: activo.id, sedeId: activo.sedeId, datos: { causal: 'Irreparable', diagnostico: 'Fusor quemado' } })
    await avanzar('TECNICO', id, 'evaluar', { alternativa: 'Dar de baja sin reponer' })
    await expect(avanzar('TECNICO', id, 'informar', { informe: 'x' })).rejects.toThrow('perfil')
    await avanzar('ADMIN', id, 'informar', { informe: 'No conviene reparar' })
    await expect(avanzar('ADMIN', id, 'autorizar')).rejects.toThrow('perfil')
    await avanzar('REPRESENTANTE', id, 'autorizar')
    await avanzar('TECNICO', id, 'preparar', { respaldo: 'No aplica', borrado: 'No aplica' })
    await avanzar('TECNICO', id, 'disponer', { destinoFinal: 'Reciclaje', receptor: 'Gestor' })
    await expect(avanzar('SUPERVISOR', id, 'cerrar', { fechaRetiro: hoy() })).rejects.toThrow('Completa')
    await avanzar('SUPERVISOR', id, 'cerrar', { acta: '15', fechaRetiro: hoy() })
    const final = await buscar('AZ-AC-000002')
    expect(final.estadoPatrimonial).toBe('baja ejecutada')
    await expect(api.crearRegistro('tickets', { activoId: final.id, sedeId: final.sedeId, datos: { asunto: 'x', prioridad: 'Alta', solicitante: 'y' } })).rejects.toThrow('dado de baja')
  })

  it('el traslado cambia la ubicación recién al recibirlo, y no admite dos a la vez', async () => {
    await entrar('TECNICO')
    const activo = await buscar('AZ-AC-000001')
    const nuevo = { activoId: activo.id, sedeId: activo.sedeId, datos: { tipo: 'Traslado', destino: 'n-ofi', razon: 'Cambio de oficina' } }
    const movimiento = await api.crearRegistro('movimientos', nuevo)
    expect((await buscar(activo.codigo)).sedeId).toBe('sede-central')
    await expect(api.crearRegistro('movimientos', nuevo)).rejects.toThrow(movimiento.folio)
    await api.avanzarRegistro(movimiento.id, 'recibir', { recibidoPor: 'Luis' })
    expect(await buscar(activo.codigo)).toMatchObject({ sedeId: 'sede-norte', ubicacionId: 'n-ofi', estadoPatrimonial: 'asignado' })
  })

  it('al cerrar una preventiva periódica se programa la siguiente', async () => {
    await avanzar('TECNICO', 'mnt-000002', 'iniciar')
    await avanzar('TECNICO', 'mnt-000002', 'terminar', { hallazgos: 'Sin novedades', resultado: 'Operativo' })
    await expect(avanzar('TECNICO', 'mnt-000002', 'cerrar')).rejects.toThrow('perfil')
    await avanzar('SUPERVISOR', 'mnt-000002', 'cerrar')
    const siguiente = (await api.listarRegistros()).find((registro) => registro.folio === 'MNT-000005')
    expect(siguiente).toMatchObject({ estado: 'Programada', datos: { programada: sumarDias(hoy(), 91), plazo: sumarDias(hoy(), 97) } })
    expect(siguiente?.datos.hallazgos).toBeUndefined()
  })

  it('la auditoría clasifica repetidos, sobrantes y faltantes', async () => {
    await entrar('TECNICO')
    expect((await api.registrarConteo('aud-000001', { codigo: 'AZ-AC-000012' })).aviso).toBe('verificado')
    expect((await api.registrarConteo('aud-000001', { codigo: 'AZ-AC-000012' })).aviso).toBe('repetido')
    expect((await api.registrarConteo('aud-000001', { codigo: 'DESCONOCIDO' })).aviso).toBe('sobrante')
    const cerrada = await avanzar('SUPERVISOR', 'aud-000001', 'cerrar', { acciones: 'Buscar monitor', marcarFaltantes: 'Sí' })
    expect(cerrada.conteo?.esperados.filter((item) => item.resultado === 'faltante')).toHaveLength(1)
    expect((await buscar('AZ-AC-000023')).estadoOperativo).toBe('no localizado')
  })
})

describe('importación', () => {
  it('no importa ninguna fila si una falla', async () => {
    await entrar('SUPERVISOR')
    const base = await buscar('AZ-AC-000001')
    const antes = (await api.listarActivos()).length
    await expect(api.importarActivos('prueba.xlsx', [
      { fila: 2, decision: 'crear', datos: { ...base, serie: 'IMP-1' } },
      { fila: 3, decision: 'crear', datos: { ...base, serie: 'IMP-1' } },
    ])).rejects.toThrow('Fila 3')
    expect(await api.listarActivos()).toHaveLength(antes)
  })
})
