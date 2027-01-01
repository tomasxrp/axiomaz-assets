import type { Activo, Evento, Pesos, Registro, Sede, Ubicacion } from '../api/contratos/esquemas'
import { diasHasta, hoy, mostrarDia, mostrarFechaHora } from '../lib/fechas'
import type { Tabla } from '../lib/descargas'
import { buscarCategoria, camposPendientes, fueraDeInventario, rutaUbicacion } from './catalogo'
import { calcularIst } from './ist'
import { cumplimiento, MODULO, plazo } from './modulos'

export type Fuentes = { activos: Activo[]; registros: Registro[]; eventos: Evento[]; sedes: Sede[]; ubicaciones: Ubicacion[]; pesos: Pesos; desde: string; hasta: string }
export type Informe = { clave: string; titulo: string; descripcion: string; conFechas: boolean; crear: (fuentes: Fuentes) => Omit<Tabla, 'titulo'> }

const nombreSede = (id: string | null, sedes: Sede[]) => sedes.find((sede) => sede.id === id)?.nombre ?? ''
const dia = (instante: string) => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Santiago', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(instante))
const redondo = (valor: number) => Math.round(valor * 10) / 10

export const INFORMES: Informe[] = [
  {
    clave: 'inventario', titulo: 'Inventario por sede', descripcion: 'Todos los activos vigentes, con su ubicación, estados y datos pendientes.', conFechas: false,
    crear: ({ activos, sedes, ubicaciones }) => ({
      columnas: ['Código', 'Nombre', 'Categoría', 'Marca', 'Modelo', 'Serie', 'Código del cliente', 'Sede', 'Ubicación', 'Custodio', 'Estado operativo', 'Condición física', 'Estado patrimonial', 'Verificación', 'Fecha de compra', 'Valor de compra', 'Datos pendientes'],
      filas: activos.filter((activo) => !fueraDeInventario(activo)).map((activo) => [activo.codigo, activo.nombre, activo.categoria, activo.marca, activo.modelo, activo.serie, activo.codigoCliente, nombreSede(activo.sedeId, sedes), rutaUbicacion(activo.ubicacionId, ubicaciones), activo.custodio, activo.estadoOperativo, activo.condicionFisica, activo.estadoPatrimonial, activo.verificacion, mostrarDia(activo.fechaCompra), activo.valorCompra ?? '', camposPendientes(activo).join(', ')]),
    }),
  },
  {
    clave: 'linea-base', titulo: 'Línea base por sede', descripcion: 'Resumen de lo verificado y lo pendiente a la fecha de corte.', conFechas: false,
    crear: ({ activos, registros, sedes }) => ({
      columnas: ['Sede', 'Fecha de corte', 'Activos', 'Verificados', 'Declarados', 'Pendientes de verificar', 'Con datos pendientes', 'Validación del cliente'],
      filas: sedes.map((sede) => {
        const propios = activos.filter((activo) => activo.sedeId === sede.id && !fueraDeInventario(activo))
        const base = registros.find((registro) => registro.modulo === 'auditorias' && registro.sedeId === sede.id && registro.datos.tipo === 'Línea base')
        const contar = (verificacion: Activo['verificacion']) => propios.filter((activo) => activo.verificacion === verificacion).length
        return [sede.nombre, mostrarDia(hoy()), propios.length, contar('verificado'), contar('declarado'), contar('pendiente'), propios.filter((activo) => camposPendientes(activo).length).length, base ? `${base.folio}: ${base.estado.toLowerCase()}` : 'Sin campaña']
      }),
    }),
  },
  {
    clave: 'movimientos', titulo: 'Altas, traslados, asignaciones y bajas', descripcion: 'Lo que cambió en el período.', conFechas: true,
    crear: ({ activos, registros, sedes, desde, hasta }) => {
      const dentro = (instante: string) => dia(instante) >= desde && dia(instante) <= hasta
      const altas = activos.filter((activo) => dentro(activo.creadoEn)).map((activo) => ({ orden: activo.creadoEn, fila: [mostrarFechaHora(activo.creadoEn), 'Alta', activo.codigo, activo.nombre, nombreSede(activo.sedeId, sedes), 'Registrado', ''] }))
      const otros = registros.filter((registro) => ['asignaciones', 'movimientos', 'bajas'].includes(registro.modulo) && dentro(registro.creadoEn)).map((registro) => ({ orden: registro.creadoEn, fila: [mostrarFechaHora(registro.creadoEn), MODULO[registro.modulo].titulo, registro.folio, registro.titulo, nombreSede(registro.sedeId, sedes), registro.estado, MODULO[registro.modulo].resumen(registro.datos)] }))
      return { columnas: ['Fecha', 'Tipo', 'Código', 'Activo', 'Sede', 'Estado', 'Detalle'], filas: [...altas, ...otros].sort((a, b) => b.orden.localeCompare(a.orden)).map((item) => item.fila) }
    },
  },
  {
    clave: 'mantenciones', titulo: 'Mantenciones y pendientes', descripcion: 'Trabajos con plazo en el período, su cumplimiento y su costo.', conFechas: true,
    crear: ({ registros, sedes, desde, hasta }) => ({
      columnas: ['Folio', 'Activo', 'Sede', 'Tipo', 'Actividad', 'Responsable', 'Plazo', 'Terminada', 'Cumplimiento', 'Estado', 'Costo'],
      filas: registros.filter((registro) => registro.modulo === 'mantenciones' && registro.datos.plazo >= desde && registro.datos.plazo <= hasta).map((registro) => {
        const fin = registro.datos.terminadaEl ?? ''
        const cumple = fin ? (fin <= registro.datos.plazo ? 'En plazo' : 'Fuera de plazo') : plazo(registro)?.vencido ? 'Atrasada' : 'Pendiente'
        return [registro.folio, registro.titulo, nombreSede(registro.sedeId, sedes), registro.datos.tipo, registro.datos.actividad, registro.datos.responsable, mostrarDia(registro.datos.plazo), mostrarDia(fin), registro.estado === 'Cancelada' ? 'Cancelada' : cumple, registro.estado, Number(registro.datos.costo || 0)]
      }),
    }),
  },
  {
    clave: 'garantias', titulo: 'Garantías', descripcion: 'Activos con garantía, desde la que vence antes.', conFechas: false,
    crear: ({ activos, sedes }) => ({
      columnas: ['Código', 'Activo', 'Sede', 'Garantía hasta', 'Días restantes', 'Situación'],
      filas: activos.filter((activo) => activo.garantiaHasta && !fueraDeInventario(activo)).sort((a, b) => a.garantiaHasta.localeCompare(b.garantiaHasta)).map((activo) => { const dias = diasHasta(activo.garantiaHasta); return [activo.codigo, activo.nombre, nombreSede(activo.sedeId, sedes), mostrarDia(activo.garantiaHasta), dias, dias < 0 ? 'Vencida' : dias <= 30 ? 'Por vencer' : 'Vigente'] }),
    }),
  },
  {
    clave: 'salud', titulo: 'Salud tecnológica', descripcion: 'Índice y sus seis dimensiones por sede.', conFechas: false,
    crear: ({ activos, registros, sedes, pesos }) => {
      const calculos = sedes.map((sede) => ({ sede, ist: calcularIst(activos.filter((activo) => activo.sedeId === sede.id), registros.filter((registro) => registro.sedeId === sede.id), pesos) }))
      const nombres = calculos[0]?.ist.dimensiones.map((dimension) => `${dimension.nombre} (${dimension.peso} %)`) ?? []
      return { columnas: ['Sede', 'Índice', ...nombres, 'Observación'], filas: calculos.map(({ sede, ist }) => [sede.nombre, ist.total === null ? 'Sin datos' : redondo(ist.total), ...ist.dimensiones.map((dimension) => (dimension.puntaje === null ? 'Sin datos' : redondo(dimension.puntaje))), ist.parcial ? 'Índice parcial' : '']) }
    },
  },
  {
    clave: 'incidentes', titulo: 'Incidentes por activo', descripcion: 'Tickets del período, recurrencia y horas sin servicio.', conFechas: true,
    crear: ({ activos, registros, sedes, desde, hasta }) => {
      const tickets = registros.filter((registro) => registro.modulo === 'tickets' && dia(registro.creadoEn) >= desde && dia(registro.creadoEn) <= hasta)
      const grupos = [...new Set(tickets.map((ticket) => ticket.activoId))].map((id) => ({ activo: activos.find((activo) => activo.id === id), propios: tickets.filter((ticket) => ticket.activoId === id) }))
      return { columnas: ['Código', 'Activo', 'Sede', 'Tickets', 'Sin resolver', 'Horas sin servicio'], filas: grupos.sort((a, b) => b.propios.length - a.propios.length).map(({ activo, propios }) => [activo?.codigo ?? '', activo?.nombre ?? 'Sin activo asociado', activo ? nombreSede(activo.sedeId, sedes) : '', propios.length, propios.filter((ticket) => ['Abierto', 'En atención'].includes(ticket.estado)).length, propios.reduce((suma, ticket) => suma + Number(ticket.datos.indisponibilidad || 0), 0)]) }
    },
  },
  {
    clave: 'obsolescencia', titulo: 'Obsolescencia e inversión', descripcion: 'Antigüedad frente a la vida útil y recomendaciones vigentes.', conFechas: false,
    crear: ({ activos, registros, sedes }) => ({
      columnas: ['Código', 'Activo', 'Sede', 'Categoría', 'Años de uso', 'Vida útil', 'Situación', 'Valor de reposición', 'Recomendación', 'Costo estimado'],
      filas: activos.filter((activo) => !fueraDeInventario(activo) && buscarCategoria(activo.categoria)?.vidaUtil).map((activo) => {
        const vida = buscarCategoria(activo.categoria)?.vidaUtil ?? 0
        const anios = activo.fechaCompra ? -diasHasta(activo.fechaCompra) / 365 : null
        const recomendacion = registros.find((registro) => registro.modulo === 'presupuesto' && registro.activoId === activo.id && registro.estado !== 'Rechazada')
        return { anios, fila: [activo.codigo, activo.nombre, nombreSede(activo.sedeId, sedes), activo.categoria, anios === null ? 'Sin fecha' : redondo(anios), vida, anios === null ? 'Sin datos' : anios >= vida ? 'Cumplió su vida útil' : anios >= vida * 0.8 ? 'Por cumplir' : 'Vigente', activo.valorReposicion ?? '', recomendacion ? `${recomendacion.titulo} (${recomendacion.estado.toLowerCase()})` : '', recomendacion ? Number(recomendacion.datos.costo) : ''] as (string | number)[] }
      }).sort((a, b) => (b.anios ?? -1) - (a.anios ?? -1)).map((item) => item.fila),
    }),
  },
  {
    clave: 'auditorias', titulo: 'Auditorías y diferencias', descripcion: 'Resultado de cada campaña, activo por activo.', conFechas: false,
    crear: ({ activos, registros, sedes }) => ({
      columnas: ['Campaña', 'Nombre', 'Sede', 'Estado', 'Cumplimiento %', 'Código', 'Activo', 'Resultado', 'Acciones correctivas'],
      filas: registros.filter((registro) => registro.modulo === 'auditorias').flatMap((registro) => {
        const comun = [registro.folio, registro.titulo, nombreSede(registro.sedeId, sedes), registro.estado, redondo(cumplimiento(registro).porcentaje)]
        const esperados = (registro.conteo?.esperados ?? []).map((item) => { const activo = activos.find((candidato) => candidato.id === item.activoId); return [...comun, activo?.codigo ?? '', activo?.nombre ?? '', item.resultado, registro.datos.acciones ?? ''] })
        const sobrantes = (registro.conteo?.sobrantes ?? []).map((item) => [...comun, item.codigo, activos.find((activo) => activo.id === item.activoId)?.nombre ?? '', 'sobrante', registro.datos.acciones ?? ''])
        return [...esperados, ...sobrantes]
      }),
    }),
  },
]
