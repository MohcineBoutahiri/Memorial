import { test, expect } from '@playwright/test'
import { mkdirSync } from 'node:fs'

const email = process.env.E2E_VISITOR_EMAIL
const password = process.env.E2E_VISITOR_PASSWORD
const captureDir = 'docs/visiteur/captures'

test('Preview réelle : cinq panneaux QR, agrandissement et carnet', async ({ page }) => {
  test.skip(!email || !password || !process.env.BASE_URL?.includes('.vercel.app'), 'Preview et compte de test requis')
  mkdirSync(captureDir, { recursive: true })
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/#/connexion?redirect=%2Fe%2F101')
  await page.getByLabel('Adresse e-mail', { exact: true }).fill(email!)
  await page.getByLabel('Mot de passe', { exact: true }).fill(password!)
  await page.getByRole('button', { name: 'Se connecter', exact: true }).click()
  await expect(page).toHaveURL(/#\/e\/101$/)
  for (let order = 1; order <= 5; order++) {
    await page.goto(`/#/e/${100 + order}`)
    const panel = page.getByRole('complementary', { name: `Dossier de l’étape ${order}` })
    const image = panel.locator('.vm-exp-qr img')
    await expect(image).toBeVisible()
    const box = await image.boundingBox()
    expect(box).not.toBeNull()
    expect(box!.y).toBeLessThan(800)
    if (order > 1) await expect(panel.getByText('Étape à venir')).toBeVisible()
    await page.screenshot({ path: `${captureDir}/phase15-preview-qr-${100 + order}.png` })
    if (order === 1) {
      await panel.getByRole('button', { name: 'Agrandir le QR code' }).click()
      await expect(page.getByRole('dialog', { name: 'QR code' }).locator('.vm-exp-qr-large')).toBeVisible()
      await page.screenshot({ path: `${captureDir}/phase15-preview-qr-101-agrandi.png` })
      await page.getByRole('button', { name: 'Fermer', exact: true }).click()
    }
  }
  await page.locator('summary[aria-label="Menu du profil"]').click()
  await page.getByRole('button', { name: 'Carnet', exact: true }).click()
  await page.getByRole('button', { name: 'QR codes' }).click()
  await expect(page.locator('.vm-exp-qr-list img')).toHaveCount(5)
  await page.screenshot({ path: `${captureDir}/phase15-preview-carnet-qr.png` })
})
