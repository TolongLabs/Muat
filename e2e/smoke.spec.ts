import { expect, test } from '@playwright/test'

const routes = [
  { path: '/', label: 'Plan' },
  { path: '/crew', label: 'Crew view' },
  { path: '/proof', label: 'Proof' }
] as const

test('the Muat shell loads on all three routes', async ({ page }) => {
  test.setTimeout(90_000)

  for (const { path, label } of routes) {
    await test.step(`load ${path}`, async () => {
      const response = await page.goto(path)
      expect(response?.status()).toBe(200)

      const header = page.getByRole('banner')
      await expect(header.getByText('Muat', { exact: true })).toBeVisible()
      await expect(header.getByText('Adaptive Bulky Load Planner', { exact: true })).toBeVisible()
      const nav = header.getByRole('navigation', { name: 'Primary' })
      await expect(nav.getByRole('link', { name: label, exact: true })).toHaveAttribute(
        'aria-current',
        'page'
      )
    })
  }
})
