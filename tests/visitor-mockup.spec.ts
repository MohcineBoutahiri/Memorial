import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { mkdir } from 'node:fs/promises'

for (const [width, height] of [[1440, 900], [390, 844], [768, 1024], [1920, 1080]]) {
  test(`Maquette visiteur : accueil et connexion accessibles ${width} × ${height}`, async ({ page }) => {
    test.setTimeout(180000)
    await page.setViewportSize({ width, height })
    const errors: string[] = []
    page.on('pageerror', e => errors.push(e.message))
    await mkdir('docs/visiteur/captures', { recursive: true })
    for (const screen of ['accueil', 'connexion']) {
      await page.goto(`/#/maquette/${screen}`)
      await expect(page.locator('#vm-main')).toBeVisible()
      await page.evaluate(() => document.fonts.ready)
      await expect.poll(() => page.locator('.vm-shell img').evaluateAll(nodes => nodes.every(n => (n as HTMLImageElement).complete && (n as HTMLImageElement).naturalWidth > 0))).toBe(true)
      expect(await page.locator('.vm-shell').evaluate(el => el.scrollWidth <= el.clientWidth + 1), `${screen} déborde`).toBe(true)
      const a11y = await new AxeBuilder({ page }).include('.vm-shell').withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()
      expect(a11y.violations.map(v => ({ id: v.id, nodes: v.nodes.map(n => n.target) })), screen).toEqual([])
      if (width === 1440 || width === 390) {
        await page.locator('.vm-shell').evaluate(el => { (el as HTMLElement).style.height = 'auto'; (el as HTMLElement).style.overflow = 'visible'; document.body.style.overflow = 'visible' })
        await page.screenshot({ path: `docs/visiteur/captures/${screen}-${width}.png`, fullPage: true })
        await page.locator('.vm-shell').evaluate(el => { (el as HTMLElement).style.height = ''; (el as HTMLElement).style.overflow = ''; document.body.style.overflow = '' })
      }
    }
    expect(errors).toEqual([])
  })
}

