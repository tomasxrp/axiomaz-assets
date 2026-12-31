import { hoy, sumarDias } from '../../lib/fechas'
import { PESOS_IST } from '../../dominio/ist'
import type { Activo, ClaveModulo, Cliente, Detectado, Evento, Pesos, Registro, Rol, Sede, Ubicacion, Usuario } from '../contratos/esquemas'

export type BaseDemo = {
  version: number
  clientes: Cliente[]
  correlativos: Record<string, number>
  sedes: Sede[]
  ubicaciones: Ubicacion[]
  usuarios: Usuario[]
  activos: Activo[]
  registros: Registro[]
  eventos: Evento[]
  detectados: Detectado[]
  pesos: Pesos
}

export const VERSION_DEMO = 2
const CENTRAL = 'sede-central'
const NORTE = 'sede-norte'
const OTRO = 'sede-otro'

const instante = (dias: number, hora = 14) => new Date(Date.parse(`${sumarDias(hoy(), dias)}T00:00:00Z`) + hora * 3_600_000).toISOString()

type Fila = [nombre: string, categoria: string, marca: string, modelo: string, serie: string, ubicacion: string | null, custodio: string, operativo: Activo['estadoOperativo'], condicion: Activo['condicionFisica'], diasCompra: number | null, valor: number | null, atributos?: Record<string, string>]

const pc = (so: string, soporte: string, antivirus: string, parches: string, ip: string): Record<string, string> => ({ cpu: 'Core i5', ram: '16 GB', disco: 'SSD 512 GB', so, soporte, antivirus, parches, ip })

const filas: Fila[] = [
  ['Notebook administración', 'Computación', 'Lenovo', 'ThinkPad T14', 'PF3X91KA', 'c-adm', 'María Torres', 'operativo', 'bueno', -640, 890000, pc('Windows 11', 'Sí', 'Sí', 'Sí', '10.20.1.21')],
  ['Impresora multifunción', 'Impresión y audiovisual', 'HP', 'LaserJet Pro M479', 'VNB3K12094', 'c-rec', 'Administración', 'en mantenimiento', 'regular', -860, 420000, { ip: '10.20.1.40' }],
  ['Switch administrativo', 'Redes', 'Cisco', 'CBS350-24T', 'DNI2527014', 'c-srv', 'Infraestructura', 'operativo', 'bueno', -1150, 610000, { ip: '10.20.1.10', mac: '00:1A:2B:3C:4D:01', puertos: '24', conectadoA: 'Router de borde' }],
  ['Monitor 24 pulgadas', 'Periféricos y repuestos', 'Dell', 'P2423D', 'CN0V7F2J', 'c-adm', 'María Torres', 'operativo', 'bueno', -690, 210000],
  ['Teléfono IP recepción', 'Seguridad y telefonía', 'Yealink', 'T54W', '80312098', 'c-rec', 'Recepción', 'operativo', 'bueno', -710, 145000, { ip: '10.20.1.61' }],
  ['Proyector auditorio', 'Impresión y audiovisual', 'Epson', 'EB-X49', 'X8GT2300412', 'n-aud', 'Dirección', 'pendiente de revisión', 'regular', -1640, 480000],
  ['Servidor de archivos', 'Servidores y energía', 'Dell', 'PowerEdge T350', '7HX2QK3', 'c-srv', 'Infraestructura', 'operativo', 'bueno', -980, 2950000, { cpu: 'Xeon E-2336', ram: '32 GB', disco: '4 × 2 TB', so: 'Ubuntu Server 24.04', ip: '10.20.2.8', soporte: 'Sí', antivirus: 'No', parches: 'Sí' }],
  ['UPS sala de servidores', 'Servidores y energía', 'APC', 'Smart-UPS 1500', 'AS2134221870', 'c-srv', 'Infraestructura', 'con observaciones', 'regular', -1500, 690000],
  ['Computador laboratorio 01', 'Computación', 'HP', 'ProDesk 400 G7', '8CC1240P1X', 'c-lab', 'Laboratorio', 'operativo', 'bueno', -1320, 560000, pc('Windows 11', 'Sí', 'Sí', 'No', '10.20.3.11')],
  ['Computador laboratorio 02', 'Computación', 'HP', 'ProDesk 400 G7', '8CC1240P2B', 'c-lab', 'Laboratorio', 'operativo', 'bueno', -1320, 560000, pc('Windows 11', 'Sí', 'Sí', 'No', '10.20.3.12')],
  ['Computador laboratorio 03', 'Computación', 'HP', 'ProDesk 400 G5', '8CC9180T7L', 'c-lab', 'Laboratorio', 'fuera de servicio', 'malo', -2250, 480000, pc('Windows 10', 'No', 'No', 'No', '10.20.3.13')],
  ['Computador laboratorio 04', 'Computación', 'HP', 'ProDesk 400 G5', '', 'c-lab', 'Laboratorio', 'operativo', 'regular', null, null, pc('Windows 10', 'No', 'Sí', 'No', '10.20.3.14')],
  ['Punto de acceso biblioteca', 'Redes', 'Ubiquiti', 'U6 Pro', '78:45:58:A1', 'c-bib', 'Infraestructura', 'operativo', 'bueno', -420, 180000, { ip: '10.20.1.31', conectadoA: 'Switch administrativo' }],
  ['Cámara acceso principal', 'Seguridad y telefonía', 'Hikvision', 'DS-2CD2143', 'E89012437', 'c-rec', '', 'operativo', 'bueno', -900, 98000, { ip: '10.20.1.71' }],
  ['Notebook biblioteca', 'Computación', 'Acer', 'TravelMate P2', 'NXVLNAL0031', 'c-bib', 'Rosa Fuentes', 'con observaciones', 'regular', -1580, 520000, pc('Windows 11', 'Sí', 'Sí', 'Sí', '10.20.1.24')],
  ['Tablet de inventario', 'Computación', 'Samsung', 'Galaxy Tab A9', 'R9WX204ABC', null, '', 'operativo', 'nuevo', -40, 190000],
  ['Notebook inspectoría', 'Computación', 'Lenovo', 'ThinkBook 15', 'MP24XK77', 'n-ofi', 'Luis Araya', 'operativo', 'bueno', -510, 640000, pc('Windows 11', 'Sí', 'Sí', 'Sí', '10.30.1.21')],
  ['Switch sede norte', 'Redes', 'TP-Link', 'TL-SG3428', '2219844002', 'n-ofi', 'Infraestructura', 'operativo', 'bueno', -760, 240000, { ip: '10.30.1.10', puertos: '24' }],
  ['Impresora sala de profesores', 'Impresión y audiovisual', 'Brother', 'DCP-L5650', 'E78201K9N', 'n-pro', 'Sala de profesores', 'parcial', 'regular', -1410, 310000, { ip: '10.30.1.40' }],
  ['Computador caja', 'Computación', 'Dell', 'OptiPlex 3080', '4JK8ZB3', 'n-ofi', 'Tesorería', 'operativo', 'bueno', -1240, 590000, pc('Windows 11', 'Sí', 'Sí', 'Sí', '10.30.1.22')],
  ['Parlante auditorio', 'Impresión y audiovisual', 'JBL', 'EON715', 'P0817221', 'n-aud', 'Dirección', 'operativo', 'bueno', -350, 460000],
  ['Notebook docente', 'Computación', 'HP', 'ProBook 440 G8', '5CD1330RTT', 'n-pro', 'Carla Soto', 'no localizado', 'no evaluado', -1500, 610000, pc('Windows 10', 'No', 'Sí', 'No', '')],
  ['Monitor laboratorio', 'Periféricos y repuestos', 'Samsung', 'S22F350', 'ZZH8H4TK', 'c-lab', 'Laboratorio', 'fuera de servicio', 'irreparable', -2700, 95000],
  ['Router de borde', 'Redes', 'MikroTik', 'RB4011', 'E6E60D8A', 'c-srv', 'Infraestructura', 'operativo', 'bueno', -1020, 230000, { ip: '10.20.1.1', firmware: 'RouterOS 7' }],
  ['Notebook otro cliente', 'Computación', 'Lenovo', 'ThinkPad E14', 'PF9OTRO1', 'o-ofi', '', 'operativo', 'bueno', -200, 700000],
]

export function crearSemilla(): BaseDemo {
  const activos = filas.map(([nombre, categoria, marca, modelo, serie, ubicacionId, custodio, estadoOperativo, condicionFisica, diasCompra, valor, atributos], indice): Activo => {
    const otro = ubicacionId?.startsWith('o-')
    return {
      id: `activo-${String(indice + 1).padStart(3, '0')}`,
      codigo: otro ? 'AZ-DM-000001' : `AZ-AC-${String(indice + 1).padStart(6, '0')}`,
      codigoCliente: indice % 3 === 0 && !otro ? `INV-${1040 + indice}` : '',
      nombre, serie, categoria, marca, modelo,
      propietario: otro ? 'Cliente de demostración' : 'Red de Colegios Administración y Comercio',
      origen: indice % 4 === 0 ? 'EXCEL' : 'MANUAL',
      sedeId: otro ? OTRO : ubicacionId?.startsWith('n-') ? NORTE : CENTRAL,
      ubicacionId, custodio, estadoOperativo, condicionFisica,
      estadoPatrimonial: custodio ? 'asignado' : ubicacionId ? 'registrado' : 'almacenado',
      verificacion: indice === 21 ? 'pendiente' : indice % 5 === 4 ? 'declarado' : 'verificado',
      criticidad: ['Redes', 'Servidores y energía'].includes(categoria) ? 'alta' : categoria === 'Computación' ? 'media' : 'baja',
      fechaCompra: diasCompra === null ? '' : sumarDias(hoy(), diasCompra),
      valorCompra: valor,
      valorReposicion: valor === null ? null : Math.round((valor * 1.1) / 1000) * 1000,
      garantiaHasta: indice === 0 ? sumarDias(hoy(), 12) : diasCompra !== null && diasCompra > -700 ? sumarDias(hoy(), diasCompra + 1095) : '',
      atributos: atributos ?? {},
      adjuntos: [],
      version: 1,
      creadoEn: instante(-60 + indice),
      actualizadoEn: instante(-20),
    }
  })

  const registros: Registro[] = []
  const agregar = (modulo: ClaveModulo, folio: string, titulo: string, numero: number | null, sedeId: string, estado: string, dias: number, datos: Record<string, string>, conteo: Registro['conteo'] = null) => {
    registros.push({
      id: folio.toLowerCase(), modulo, folio, titulo, activoId: numero === null ? null : activos[numero - 1].id, sedeId, estado, datos, conteo,
      creadoEn: instante(dias), creadoPor: 'Supervisor demo',
      pasos: [{ fecha: instante(dias), usuario: 'Supervisor demo', accion: 'Registro creado', detalle: '' }],
    })
  }
  const dia = (dias: number) => sumarDias(hoy(), dias)

  agregar('asignaciones', 'ASG-000001', activos[0].nombre, 1, CENTRAL, 'Vigente', -300, { persona: 'María Torres', desde: dia(-300), recibidoPor: 'María Torres' })
  agregar('asignaciones', 'ASG-000002', activos[15].nombre, 16, CENTRAL, 'Pendiente de firma', -2, { persona: 'Pedro Rojas', desde: dia(-2), accesorios: 'Funda y cargador' })
  agregar('movimientos', 'MOV-000001', activos[13].nombre, 14, CENTRAL, 'En tránsito', -1, { tipo: 'Traslado', origenNombre: 'Sede Central · Edificio A · Primer piso · Recepción', destino: 'n-ofi', destinoSedeId: NORTE, destinoNombre: 'Sede Norte · Edificio único · Primer piso · Oficina', razon: 'Reemplazo de cámara dañada' })
  agregar('movimientos', 'MOV-000002', activos[20].nombre, 21, NORTE, 'Prestado', -12, { tipo: 'Préstamo', persona: 'Centro de estudiantes', devolucion: dia(-3), razon: 'Acto de fin de año' })
  agregar('mantenciones', 'MNT-000001', activos[1].nombre, 2, CENTRAL, 'En curso', -9, { tipo: 'Correctiva', actividad: 'Atasco de papel recurrente', responsable: 'Técnico demo', programada: dia(-8), plazo: dia(-2), checklist: 'Revisar rodillos\nLimpiar bandeja\nImprimir página de prueba' })
  agregar('mantenciones', 'MNT-000002', activos[6].nombre, 7, CENTRAL, 'Programada', -5, { tipo: 'Preventiva', actividad: 'Revisión trimestral del servidor', responsable: 'Técnico demo', programada: dia(4), plazo: dia(10), frecuencia: 'Trimestral', checklist: 'Verificar discos\nProbar respaldo\nActualizar sistema' })
  agregar('mantenciones', 'MNT-000003', activos[8].nombre, 9, CENTRAL, 'En revisión', -6, { tipo: 'Preventiva', actividad: 'Limpieza interna', responsable: 'Técnico demo', programada: dia(-4), plazo: dia(1), hallazgos: 'Polvo en ventilador; se limpia.', resultado: 'Operativo', terminadaEl: dia(-1), costo: '0' })
  agregar('mantenciones', 'MNT-000004', activos[2].nombre, 3, CENTRAL, 'Cerrada', -40, { tipo: 'Preventiva', actividad: 'Actualización de firmware', responsable: 'Técnico demo', programada: dia(-38), plazo: dia(-31), hallazgos: 'Sin novedades.', resultado: 'Operativo', terminadaEl: dia(-36), costo: '25000' })
  agregar('garantias-compras', 'COM-000001', 'Notebook ThinkPad T14', 1, CENTRAL, 'Recibida', -640, { detalle: 'Notebook ThinkPad T14', proveedor: 'Proveedor de demostración', documento: 'Factura 10422', fecha: dia(-640), monto: '890000', garantia: dia(12), recepcion: dia(-630), recibidoPor: 'Administración' })
  agregar('garantias-compras', 'COM-000002', 'Teclados y mouse para laboratorio', null, CENTRAL, 'Por recibir', -4, { detalle: 'Teclados y mouse para laboratorio', proveedor: 'Proveedor de demostración', documento: 'OC 2032', fecha: dia(-4), monto: '320000' })
  agregar('licencias', 'LIC-000001', 'Suite de productividad', null, CENTRAL, 'Vigente', -200, { software: 'Suite de productividad', proveedor: 'Proveedor de demostración', puestos: '25', usados: '18', vence: dia(165) })
  agregar('licencias', 'LIC-000002', 'Antivirus corporativo', null, CENTRAL, 'Vigente', -340, { software: 'Antivirus corporativo', puestos: '40', usados: '37', vence: dia(25) })
  agregar('tickets', 'TCK-000001', 'Notebook sin conexión a la red', 15, CENTRAL, 'Abierto', 0, { asunto: 'Notebook sin conexión a la red', prioridad: 'Alta', solicitante: 'Rosa Fuentes', detalle: 'No detecta la red inalámbrica desde esta mañana.' })
  agregar('tickets', 'TCK-000002', 'Instalar impresora en sala de profesores', 19, NORTE, 'Resuelto', -7, { asunto: 'Instalar impresora en sala de profesores', prioridad: 'Baja', solicitante: 'Carla Soto', solucion: 'Controlador instalado en tres equipos.' })
  const esperados = activos.filter((activo) => activo.ubicacionId === 'c-lab').map((activo, indice) => ({ activoId: activo.id, resultado: indice < 3 ? 'verificado' as const : 'pendiente' as const, nota: '' }))
  agregar('auditorias', 'AUD-000001', 'Conteo laboratorio de computación', null, CENTRAL, 'Abierta', -3, { nombre: 'Conteo laboratorio de computación', tipo: 'Auditoría', ubicacion: 'c-lab', ubicacionNombre: 'Laboratorio', responsable: 'Técnico demo', plazo: dia(2) }, { esperados, sobrantes: [] })
  agregar('bajas', 'BAJ-000001', activos[22].nombre, 23, CENTRAL, 'Esperando autorización', -10, { causal: 'Irreparable', diagnostico: 'Panel quebrado, sin repuesto disponible.', alternativa: 'Dar de baja y reponer', costoReparar: '110000', informe: 'Reparar cuesta más que reponer. Se recomienda la baja.' })
  agregar('bajas', 'BAJ-000002', activos[10].nombre, 11, CENTRAL, 'Propuesta', -1, { causal: 'Fin de vida útil', diagnostico: 'Falla de placa madre en equipo de más de seis años.' })
  agregar('presupuesto', 'INV-000001', 'Renovar equipos del laboratorio con Windows 10', 11, CENTRAL, 'Presentada', -15, { recomendacion: 'Renovar equipos del laboratorio con Windows 10', justificacion: 'El sistema operativo ya no recibe soporte.', prioridad: 'Alta', costo: '1240000', anio: String(Number(hoy().slice(0, 4)) + 1), cobertura: 'Adicional' })
  agregar('presupuesto', 'INV-000002', 'Cambiar baterías de la UPS', 8, CENTRAL, 'Propuesta', -5, { recomendacion: 'Cambiar baterías de la UPS', justificacion: 'La autonomía bajó a cuatro minutos.', prioridad: 'Media', costo: '260000', anio: String(Number(hoy().slice(0, 4)) + 1), cobertura: 'Incluido en el canon' })
  activos[13].estadoPatrimonial = 'en tránsito'
  activos[20].estadoPatrimonial = 'en préstamo'
  activos[22].estadoPatrimonial = 'propuesto para baja'
  activos[10].estadoPatrimonial = 'propuesto para baja'

  const usuario = (numero: number, nombre: string, correo: string, rol: Rol, sedesPermitidas: string[]): Usuario => ({ id: `usuario-${numero}`, nombre, correo: `${correo}@demo.local`, rol, sedesPermitidas, activo: true })

  return {
    version: VERSION_DEMO,
    clientes: [
      { id: 'cliente-ac', nombre: 'Red de Colegios Administración y Comercio', codigo: 'AC' },
      { id: 'cliente-dm', nombre: 'Cliente de demostración', codigo: 'DM' },
    ],
    correlativos: { 'cliente-ac': 24, 'cliente-dm': 1 },
    sedes: [
      { id: CENTRAL, clienteId: 'cliente-ac', nombre: 'Sede Central' },
      { id: NORTE, clienteId: 'cliente-ac', nombre: 'Sede Norte' },
      { id: OTRO, clienteId: 'cliente-dm', nombre: 'Casa matriz' },
    ],
    ubicaciones: [
      { id: 'c-a', sedeId: CENTRAL, padreId: null, tipo: 'edificio', nombre: 'Edificio A' },
      { id: 'c-a1', sedeId: CENTRAL, padreId: 'c-a', tipo: 'piso', nombre: 'Primer piso' },
      { id: 'c-rec', sedeId: CENTRAL, padreId: 'c-a1', tipo: 'sala', nombre: 'Recepción' },
      { id: 'c-adm', sedeId: CENTRAL, padreId: 'c-a1', tipo: 'sala', nombre: 'Administración' },
      { id: 'c-a2', sedeId: CENTRAL, padreId: 'c-a', tipo: 'piso', nombre: 'Segundo piso' },
      { id: 'c-lab', sedeId: CENTRAL, padreId: 'c-a2', tipo: 'sala', nombre: 'Laboratorio' },
      { id: 'c-bib', sedeId: CENTRAL, padreId: 'c-a2', tipo: 'sala', nombre: 'Biblioteca' },
      { id: 'c-srv', sedeId: CENTRAL, padreId: 'c-a2', tipo: 'sala', nombre: 'Sala de servidores' },
      { id: 'n-a', sedeId: NORTE, padreId: null, tipo: 'edificio', nombre: 'Edificio único' },
      { id: 'n-a1', sedeId: NORTE, padreId: 'n-a', tipo: 'piso', nombre: 'Primer piso' },
      { id: 'n-aud', sedeId: NORTE, padreId: 'n-a1', tipo: 'sala', nombre: 'Auditorio' },
      { id: 'n-ofi', sedeId: NORTE, padreId: 'n-a1', tipo: 'sala', nombre: 'Oficina' },
      { id: 'n-pro', sedeId: NORTE, padreId: 'n-a1', tipo: 'sala', nombre: 'Sala de profesores' },
      { id: 'o-ofi', sedeId: OTRO, padreId: null, tipo: 'sala', nombre: 'Oficina' },
    ],
    usuarios: [
      usuario(1, 'Administrador demo', 'admin', 'ADMIN', [CENTRAL, NORTE, OTRO]),
      usuario(2, 'Supervisor demo', 'supervisor', 'SUPERVISOR', [CENTRAL, NORTE]),
      usuario(3, 'Técnico demo', 'tecnico', 'TECNICO', [CENTRAL, NORTE]),
      usuario(4, 'Practicante demo', 'practicante', 'PRACTICANTE', [CENTRAL]),
      usuario(5, 'Director demo', 'director', 'DIRECTOR', [NORTE]),
      usuario(6, 'Representante demo', 'representante', 'REPRESENTANTE', [CENTRAL, NORTE]),
    ],
    activos,
    registros,
    eventos: activos.map((activo) => ({ id: `evento-${activo.id}`, fecha: activo.creadoEn, usuario: 'Supervisor demo', accion: 'Alta del activo', entidad: 'activo', entidadId: activo.id, sedeId: activo.sedeId, referencia: `${activo.codigo} · ${activo.nombre}`, cambios: [], motivo: activo.origen === 'EXCEL' ? 'Carga inicial desde Excel' : '' })),
    detectados: [
      { id: 'det-1', sedeId: CENTRAL, nombre: 'SW-ADM-01', ip: '10.20.1.10', mac: '00:1A:2B:3C:4D:01', sistema: 'Cisco IOS', vistoEn: instante(0, 11), estado: 'vinculado', activoId: 'activo-003', motivo: '' },
      { id: 'det-2', sedeId: CENTRAL, nombre: 'DESKTOP-7K2L', ip: '10.20.1.44', mac: '3C:52:82:11:0A:9F', sistema: 'Windows 11', vistoEn: instante(0, 11), estado: 'pendiente', activoId: null, motivo: '' },
      { id: 'det-3', sedeId: CENTRAL, nombre: 'srv-archivos', ip: '10.20.2.8', mac: 'D0:8E:79:22:41:0C', sistema: 'Ubuntu 24.04', vistoEn: instante(0, 11), estado: 'pendiente', activoId: null, motivo: '' },
      { id: 'det-4', sedeId: NORTE, nombre: 'BRN-PROF', ip: '10.30.1.40', mac: '00:80:77:5B:10:22', sistema: 'Impresora Brother', vistoEn: instante(-1, 11), estado: 'pendiente', activoId: null, motivo: '' },
    ],
    pesos: { ...PESOS_IST },
  }
}
