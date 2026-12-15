import { test, expect } from '@playwright/test'
import { mkdirSync } from 'node:fs'
import { createClient } from '@supabase/supabase-js'

const captureDir = 'docs/visiteur/captures'

for (const account of ['VISITOR','ADMIN']) test(`Preview réelle : cinq panneaux QR, agrandissement et carnet (${account})`, async ({ page }) => {
  const email=process.env[`E2E_${account}_EMAIL`],password=process.env[`E2E_${account}_PASSWORD`]
  test.skip(!email || !password || !process.env.BASE_URL?.includes('.vercel.app'), 'Preview et compte de test requis')
  const client=createClient(process.env.VITE_SUPABASE_URL!,process.env.VITE_SUPABASE_PUBLISHABLE_KEY!,{auth:{persistSession:false,autoRefreshToken:false}})
  let done:number[]=[]
  try{
    const login=await client.auth.signInWithPassword({email:email!,password:password!});expect(login.error).toBeNull()
    const enquiry=await client.from('enquetes').select('id').eq('public_id',1).single();expect(enquiry.error).toBeNull()
    const progress=await client.from('visitor_progress').select('snapshot').eq('user_id',login.data.user!.id).eq('enquete_id',enquiry.data!.id).maybeSingle();expect(progress.error).toBeNull()
    done=progress.data?.snapshot?.done||[]
    if(account==='ADMIN')expect(done).toEqual([])
  }finally{await client.auth.signOut({scope:'local'})}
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
    if (order > 1 && !done.includes(order-1)) {
      await expect(panel.getByText('Étape à venir')).toBeVisible()
      await expect(panel.getByRole('button',{name:'Ouvrir étape',exact:true})).toBeDisabled()
    }else{
      await expect(panel.getByText('Étape à venir')).toBeHidden()
      await expect(panel.locator('.vm-exp-qr')).toHaveClass(/is-compact/)
      await expect(panel.getByRole('region',{name:'Dossier d’enquête',exact:true})).toBeVisible()
      await expect(panel.getByRole('button',{name:'Ouvrir étape',exact:true,includeHidden:true})).toBeHidden()
    }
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
