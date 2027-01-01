import { expect, test } from '@playwright/test'
import { entrar, salir } from './ayudas'

const RUTAS = ['/inicio', '/tareas', '/escanear', '/activos', '/activos/nuevo', '/activos/activo-001', '/activos/activo-001/editar', '/ubicaciones', '/etiquetas', '/red', '/importar', '/asignaciones', '/movimientos', '/mantenciones', '/tickets', '/garantias-compras', '/licencias', '/auditorias', '/auditorias?registro=aud-000001', '/bajas', '/bajas?registro=baj-000001', '/movimientos?nuevo=1', '/presupuesto', '/informes', '/informes?informe=inventario', '/bitacora', '/administracion', '/ajustes']

test('todas las pantallas abren sin errores ni desborde lateral', async ({ page }) => {
  test.setTimeout(120_000)
  const errores: string[] = []
  page.on('pageerror', (error) => errores.push(error.message))
  page.on('console', (mensaje) => { if (mensaje.type() === 'error') errores.push(mensaje.text()) })
  await entrar(page, 'Dirección Axioma Z')
  for (const ruta of RUTAS) {
    await page.goto(ruta)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    await expect(page.getByText('Cargando…')).toHaveCount(0)
    const sobra = await page.evaluate(() => {
      const contenedor = document.querySelector('dialog[open] .overflow-y-auto') ?? document.documentElement
      return contenedor.scrollWidth - contenedor.clientWidth
    })
    expect(sobra, `desborde en ${ruta}`).toBeLessThanOrEqual(0)
  }
  expect(errores).toEqual([])
})

test('sin sesión pide ingresar y luego vuelve a la página pedida', async ({ page }) => {
  await page.goto('/mantenciones')
  await expect(page).toHaveURL(/\/acceso/)
  await page.getByRole('button', { name: /^Técnico/ }).click()
  await expect(page).toHaveURL(/\/mantenciones/)
})

test('cada perfil ve solo lo suyo, también al cambiar de cuenta', async ({ page }) => {
  await entrar(page, 'Dirección Axioma Z')
  await page.goto('/activos')
  await expect(page.getByText('25 activos')).toBeVisible()
  await salir(page)
  await page.getByRole('button', { name: /Director de colegio/ }).click()
  await expect(page).toHaveURL(/\/inicio/)
  await page.goto('/activos')
  await expect(page.getByText('7 activos')).toBeVisible()
  await expect(page.getByRole('link', { name: 'Nuevo activo' })).toHaveCount(0)
  await page.goto('/administracion')
  await expect(page.getByRole('heading', { name: 'Sin acceso' })).toBeVisible()
})

test('registra un activo, lo encuentra y conserva el motivo de una corrección', async ({ page }) => {
  await entrar(page, 'Técnico')
  await page.getByRole('link', { name: 'Nuevo activo' }).click()
  await page.getByRole('button', { name: 'Registrar activo' }).click()
  await expect(page.getByText('Escribe un nombre para reconocer el equipo.')).toBeVisible()
  await page.getByLabel('Nombre').fill('Notebook de prueba')
  await page.getByLabel('Categoría').selectOption('Computación')
  await page.getByLabel('Número de serie').fill('PRUEBA-77')
  await page.getByLabel('Sede', { exact: true }).selectOption('Sede Central')
  await page.getByLabel('Ubicación').selectOption({ label: 'Edificio A · Segundo piso · Biblioteca' })
  await page.getByRole('button', { name: 'Registrar activo' }).click()
  await expect(page.getByRole('heading', { name: 'Notebook de prueba' })).toBeVisible()
  await expect(page.getByText('AZ-AC-000025', { exact: true })).toBeVisible()

  await page.goto('/escanear')
  await page.getByLabel('Escribir el código').fill('prueba-77')
  await page.getByRole('button', { name: 'Abrir ficha' }).click()
  await page.getByRole('link', { name: 'Editar' }).click()
  await page.getByLabel('Marca').fill('Lenovo')
  await page.getByLabel('Motivo del cambio').fill('Se leyó en la placa')
  await page.getByRole('button', { name: 'Guardar cambios' }).click()
  await page.getByRole('button', { name: /^Historial/ }).click()
  await expect(page.getByText('Motivo: Se leyó en la placa')).toBeVisible()
})

test('mueve un equipo desde su ficha hasta confirmar la recepción', async ({ page }) => {
  await entrar(page, 'Técnico')
  await page.goto('/activos/activo-009')
  await page.getByRole('link', { name: 'Mover o prestar' }).click()
  const dialogo = page.getByRole('dialog')
  await dialogo.getByLabel('Destino').selectOption({ label: 'Edificio A · Segundo piso · Biblioteca' })
  await dialogo.getByLabel('Motivo del movimiento').fill('Refuerzo en biblioteca')
  await dialogo.getByRole('button', { name: 'Registrar movimiento' }).click()
  await dialogo.getByRole('button', { name: 'Confirmar recepción' }).click()
  await dialogo.getByLabel('Recibido por').fill('Rosa Fuentes')
  await dialogo.getByRole('button', { name: 'Confirmar recepción' }).click()
  await expect(dialogo.getByText('Recibido', { exact: true })).toBeVisible()
  await page.goto('/activos/activo-009')
  await expect(page.getByText('Sede Central · Edificio A · Segundo piso · Biblioteca')).toBeVisible()
})

test('el representante autoriza una baja y el técnico no puede', async ({ page }) => {
  await entrar(page, 'Técnico')
  await page.goto('/bajas?registro=baj-000001')
  await expect(page.getByText('Lo puede hacer: representante del cliente.')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Autorizar baja' })).toHaveCount(0)
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await salir(page)
  await entrar(page, 'Representante del cliente')
  await page.goto('/bajas?registro=baj-000001')
  await page.getByRole('button', { name: 'Autorizar baja' }).click()
  await page.getByRole('button', { name: 'Autorizar baja' }).click()
  await expect(page.getByRole('dialog').getByText('Autorizada', { exact: true })).toBeVisible()
})

test('importa una planilla y obliga a decidir los conflictos', async ({ page }) => {
  await entrar(page, 'Supervisor')
  await page.goto('/importar')
  await page.locator('input[type=file]').setInputFiles({ name: 'inventario.csv', mimeType: 'text/csv', buffer: Buffer.from('Nombre;Serie;Sala\nEquipo A;IMP-1;Biblioteca\nEquipo B;IMP-1;\nEquipo C;PF3X91KA;') })
  await page.getByLabel('Sede de estos activos').selectOption('Sede Central')
  await page.getByLabel('Categoría cuando falte').selectOption('Computación')
  await page.getByRole('button', { name: 'Revisar filas' }).click()
  await expect(page.getByText('Falta')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Importar 3' })).toBeDisabled()
  await page.getByLabel('Decisión para la fila 3').selectOption('descartar')
  await page.getByLabel('Motivo del descarte').fill('Fila duplicada')
  await page.getByRole('button', { name: 'Importar 3' }).click()
  await expect(page.getByText('1 activo creado, 1 vinculado y 1 fila descartada.')).toBeVisible()
})

test('descarga un Excel y prepara la impresión de etiquetas', async ({ page }) => {
  await page.addInitScript(() => { window.print = () => { document.body.dataset.impreso = String(document.querySelectorAll('#impresion svg').length) } })
  await entrar(page, 'Técnico')
  await page.goto('/informes?informe=inventario')
  const descarga = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Excel' }).click()
  expect((await descarga).suggestedFilename()).toMatch(/^inventario-por-sede-.*\.xlsx$/)
  await page.goto('/etiquetas')
  await page.getByRole('checkbox', { name: /Notebook administración/ }).check()
  await page.getByRole('checkbox', { name: /Impresora multifunción/ }).check()
  await page.getByRole('button', { name: 'Imprimir' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Imprimir' }).click()
  await expect(page.locator('body')).toHaveAttribute('data-impreso', '4')
})
