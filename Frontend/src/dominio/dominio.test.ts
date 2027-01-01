import { describe, expect, it } from 'vitest'
import { crearSemilla } from '../api/mock/semilla'
import { esquemaActivo, esquemaRegistro, esquemaUsuario } from '../api/contratos/esquemas'
import { contraste, hexARgb, paletaMarca } from '../lib/color'
import { aCsv, leerPlanilla } from '../lib/descargas'
import { esDia, mostrarDia, sumarDias } from '../lib/fechas'
import { coincide } from '../lib/formato'
import { buscarPorCodigo } from './catalogo'
import { faltaDecidir, revisarFilas, sugerirMapeo } from './importacion'
import { calcularIst, PESOS_IST } from './ist'

const base = crearSemilla()

describe('datos de demostración', () => {
  it('cumplen los contratos', () => {
    base.activos.forEach((activo) => esquemaActivo.parse(activo))
    base.registros.forEach((registro) => esquemaRegistro.parse(registro))
    base.usuarios.forEach((usuario) => esquemaUsuario.parse(usuario))
  })
})

describe('búsqueda', () => {
  it('resuelve enlaces, códigos y series sin distinguir mayúsculas', () => {
    expect(buscarPorCodigo('https://otro.dominio/activos/activo-003', base.activos)?.codigo).toBe('AZ-AC-000003')
    expect(buscarPorCodigo(' az-ac-000003 ', base.activos)?.id).toBe('activo-003')
    expect(buscarPorCodigo('dni2527014', base.activos)?.id).toBe('activo-003')
    expect(buscarPorCodigo('', base.activos)).toBeUndefined()
  })
  it('ignora tildes y orden de palabras', () => expect(coincide('administracion notebook', 'Notebook Administración')).toBe(true))
})

describe('fechas', () => {
  it('no corre el día al mostrarlo ni acepta fechas imposibles', () => {
    expect(mostrarDia('2027-01-01')).toBe('01-01-2027')
    expect(sumarDias('2026-12-31', 1)).toBe('2027-01-01')
    expect(esDia('2026-02-30')).toBe(false)
  })
})

describe('IST', () => {
  it('pondera las dimensiones y avisa cuando faltan datos', () => {
    const ist = calcularIst(base.activos, base.registros, PESOS_IST)
    const esperado = ist.dimensiones.reduce((suma, dimension) => suma + (dimension.puntaje ?? 0) * dimension.peso, 0) / 100
    expect(ist.total).toBeCloseTo(esperado)
    expect(ist.parcial).toBe(false)
    expect(calcularIst([], [], PESOS_IST)).toMatchObject({ total: null, parcial: true })
  })
})

describe('planillas', () => {
  it('escapa el CSV y neutraliza fórmulas', () => {
    expect(aCsv({ columnas: ['A', 'B'], filas: [['=1+1', 'uno; "dos"'], ['x', -5]] })).toBe('A;B\r\n\'=1+1;"uno; ""dos"""\r\nx;-5')
  })
  it('lee CSV con comillas y con codificación de Windows', async () => {
    const latino = new Uint8Array([...'Nombre;Ubicaci'].map((c) => c.charCodeAt(0)).concat(0xf3, ...[...'n\r\n"Uno; dos";Sala'].map((c) => c.charCodeAt(0))))
    expect(await leerPlanilla(new File([latino], 'x.csv'))).toEqual([['Nombre', 'Ubicación'], ['Uno; dos', 'Sala']])
  })
  it('concilia sin perder filas y exige decidir los conflictos', () => {
    const encabezados = ['Descripción', 'N° Serie', 'Tipo', 'Sala', 'Fecha de compra', 'Valor']
    const mapeo = sugerirMapeo(encabezados)
    expect(mapeo).toMatchObject({ nombre: 0, serie: 1, categoria: 2, ubicacion: 3, fechaCompra: 4, valorCompra: 5 })
    const filas = [
      ['Equipo nuevo', 'S-1', 'Computación', 'Biblioteca', '05/03/2025', '$1.250.000'],
      ['Repetido', 's-1', 'Computación', '', '', ''],
      ['Ya existe', 'PF3X91KA', '', 'Sala fantasma', '31/02/2025', ''],
      ['', '', '', '', '', '500'],
    ]
    const revisadas = revisarFilas(filas, mapeo, { sedeId: 'sede-central', categoria: 'Computación', activos: base.activos, sedes: base.sedes, ubicaciones: base.ubicaciones })
    expect(revisadas).toHaveLength(4)
    expect(revisadas[0]).toMatchObject({ conflicto: false, avisos: [], datos: { ubicacionId: 'c-bib', fechaCompra: '2025-03-05', valorCompra: 1250000, verificacion: 'declarado' } })
    expect(revisadas[2].sugerida).toEqual({ decision: 'vincular', activoId: 'activo-001' })
    expect(revisadas[2].datos).toMatchObject({ fechaCompra: '', ubicacionId: null })
    expect(revisadas.map((fila) => Boolean(faltaDecidir(fila, fila.sugerida)))).toEqual([false, true, false, true])
  })
})

describe('color de marca', () => {
  it.each(['#0EA5E9', '#FFFF00', '#000000', '#FFFFFF', '#E11D48'])('%s conserva el contraste AA en ambos temas', (hex) => {
    for (const oscuro of [false, true]) {
      const paleta = paletaMarca(hex, oscuro)
      expect(contraste(paleta.marca, hexARgb('#FFFFFF'))).toBeGreaterThanOrEqual(4.5)
      expect(contraste(paleta['marca-texto'], paleta['marca-suave'])).toBeGreaterThanOrEqual(4.5)
    }
  })
})
