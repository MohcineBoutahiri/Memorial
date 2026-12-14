import { test, expect } from '@playwright/test'
import jsQR from 'jsqr'
import { PNG } from 'pngjs'

const email = process.env.E2E_VISITOR_EMAIL
const password = process.env.E2E_VISITOR_PASSWORD
const stable = 'https://memorial-indol.vercel.app'

async function login(page: import('@playwright/test').Page, destination: string) {
  await page.goto('/#/connexion?redirect=' + encodeURIComponent(destination))
  await page.getByLabel('Adresse e-mail', { exact: true }).fill(email!)
  await page.getByLabel('Mot de passe', { exact: true }).fill(password!)
  await page.getByRole('button', { name: 'Se connecter', exact: true }).click()
}

function decoded(dataUrl: string) {
  const png = PNG.sync.read(Buffer.from(dataUrl.split(',')[1]!, 'base64'))
  return jsQR(new Uint8ClampedArray(png.data), png.width, png.height)?.data
}

test('QR Supabase visibles, agrandis et décodables sans changer les liens imprimés', async ({ page }) => {
  test.skip(!email || !password, 'Compte de test visiteur privé requis')
  await login(page, '/e/101')
  for (let order = 1; order <= 5; order++) {
    const code = String(100 + order)
    await page.goto('/#/e/' + code)
    const panel = page.getByRole('complementary', { name: `Dossier de l’étape ${order}` })
    await expect(panel).toBeVisible()
    const image = panel.locator('.vm-exp-qr img')
    await expect(image).toBeVisible()
    expect(decoded((await image.getAttribute('src'))!)).toBe(`${stable}/#/e/${code}`)
    await panel.getByRole('button', { name: 'Agrandir le QR code' }).click()
    const dialog = page.getByRole('dialog', { name: 'QR code' })
    await expect(dialog).toContainText(`Etape ${order}`)
    expect(decoded((await dialog.locator('.vm-exp-qr-large').getAttribute('src'))!)).toBe(`${stable}/#/e/${code}`)
    await dialog.getByRole('button', { name: 'Fermer', exact: true }).click()
    await expect(panel).toBeVisible()
  }
  await page.locator('summary[aria-label="Menu du profil"]').click()
  await page.getByRole('button', { name: 'Carnet', exact: true }).click()
  await page.getByRole('button', { name: 'QR codes' }).click()
  const carnet = page.getByRole('dialog', { name: 'Mon carnet' })
  await expect(carnet.locator('.vm-exp-qr-list li')).toHaveCount(5)
  await page.screenshot({ path: 'docs/visiteur/captures/phase14-carnet-qr-ordinateur.png' })
  await carnet.getByRole('button', { name: 'Agrandir' }).first().click()
  await expect(page.getByRole('dialog', { name: 'QR code' })).toBeVisible()
  await page.getByRole('button', { name: 'Fermer', exact: true }).click()
  await expect(carnet).toBeVisible()
})

test('Panneau et carnet QR sur smartphone', async ({ page }) => {
  test.skip(!email || !password, 'Compte de test visiteur privé requis')
  await page.setViewportSize({ width: 390, height: 844 })
  await login(page, '/e/101')
  await expect(page.locator('.vm-exp-panel .vm-exp-qr img')).toBeVisible()
  await page.screenshot({ path: 'docs/visiteur/captures/phase14-panneau-qr-mobile.png' })
  await page.locator('summary[aria-label="Menu du profil"]').click()
  await page.getByRole('button', { name: 'Carnet', exact: true }).click()
  await page.getByRole('button', { name: 'QR codes' }).click()
  await expect(page.locator('.vm-exp-qr-list img')).toHaveCount(5)
  await page.screenshot({ path: 'docs/visiteur/captures/phase14-carnet-qr-mobile.png' })
  expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false)
})

test('QR temporaire Preview pointe vers cette Preview et conserve le retour apres connexion', async ({ page }) => {
  test.skip(!email || !password || !process.env.BASE_URL?.includes('.vercel.app'), 'URL Preview et compte de test requis')
  await login(page, '/e/101?qrPreview=1')
  const image = page.locator('.vm-exp-panel .vm-exp-qr img')
  await expect(image).toBeVisible()
  const destination = `${new URL(process.env.BASE_URL!).origin}/#/e/101?qrPreview=1`
  expect(decoded((await image.getAttribute('src'))!)).toBe(destination)
  await page.locator('summary[aria-label="Menu du profil"]').click()
  await page.getByRole('button', { name: 'Carnet', exact: true }).click()
  await page.getByRole('button', { name: 'QR codes' }).click()
  await expect(page.getByLabel('Mode de test : QR temporaires vers cette Preview')).toBeChecked()
  const fresh = await page.context().browser()!.newContext()
  try {
    const scan = await fresh.newPage()
    await scan.goto(destination)
    await expect(scan).toHaveURL(/#\/connexion\?redirect=/)
    await scan.getByLabel('Adresse e-mail', { exact: true }).fill(email!)
    await scan.getByLabel('Mot de passe', { exact: true }).fill(password!)
    await scan.getByRole('button', { name: 'Se connecter', exact: true }).click()
    await expect(scan.getByRole('complementary', { name: 'Dossier de l’étape 1' })).toBeVisible()
  } finally { await fresh.close() }
})
