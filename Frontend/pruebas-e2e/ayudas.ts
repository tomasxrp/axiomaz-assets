import { expect, type Page } from '@playwright/test'

export async function entrar(pagina: Page, perfil: string) {
  await pagina.goto('/acceso')
  await pagina.getByRole('button', { name: new RegExp(perfil) }).click()
  await expect(pagina).toHaveURL(/\/inicio/)
}

export async function salir(pagina: Page) {
  const directo = pagina.getByRole('button', { name: 'Cerrar sesión' })
  if (!(await directo.isVisible())) await pagina.getByRole('button', { name: 'Más', exact: true }).click()
  await directo.click()
  await expect(pagina).toHaveURL(/\/acceso/)
}
