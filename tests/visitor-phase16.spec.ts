import {test,expect} from '@playwright/test'

const email=process.env.E2E_VISITOR_EMAIL,password=process.env.E2E_VISITOR_PASSWORD
const choices=[1,1,0,1,1]

async function login(page:import('@playwright/test').Page){
 await page.goto('/#/connexion?redirect=%2Fe%2F101')
 await page.getByLabel('Adresse e-mail',{exact:true}).fill(email!)
 await page.getByLabel('Mot de passe',{exact:true}).fill(password!)
 await page.getByRole('button',{name:'Se connecter',exact:true}).click()
 await expect(page.getByRole('complementary',{name:'Dossier de l’étape 1'})).toBeVisible({timeout:30000})
}

test('réponses vérifiées, cinq QR et fresque complète',async({page})=>{test.setTimeout(120000)
 test.skip(!email||!password,'Compte visiteur de test requis')
 await page.setViewportSize({width:1440,height:900})
 await login(page)
 for(let order=1;order<=5;order++){
  await page.goto(`/#/e/${100+order}`)
  const panel=page.getByRole('complementary',{name:`Dossier de l’étape ${order}`})
  await expect(panel.locator('.vm-exp-qr img')).toBeVisible()
  await panel.getByRole('button',{name:'Agrandir le QR code'}).click()
  await expect(page.getByRole('dialog',{name:'QR code'}).locator('.vm-exp-qr-large')).toBeVisible()
  await page.getByRole('button',{name:'Fermer',exact:true}).click()
  const arrival=panel.getByRole('button',{name:'Je suis arrivé·e au point'})
  if(await arrival.isVisible())await arrival.click()
  const verify=panel.getByRole('button',{name:'Vérifier ma réponse'})
  if(!(await panel.getByRole('radio').first().isDisabled())){
   await panel.getByRole('radio').nth(choices[order-1]!).check()
   await verify.click()
   await expect(panel.getByText('Bonne réponse.')).toBeVisible()
  }
  await expect(panel.getByRole('button',{name:order===5?'Voir la fresque':'Valider et continuer'})).toBeEnabled()
 }
 await page.goto('/#/enquete/1/fresque')
 await expect(page.locator('.vm-fresco-card')).toHaveCount(5)
 await expect(page.locator('.vm-fresco-summary')).toContainText('100 %')
 await page.screenshot({path:'docs/visiteur/captures/phase16-fresque-ordinateur.png'})
 await page.getByRole('button',{name:'Ouvrir mon carnet'}).click()
 await expect(page.getByRole('dialog',{name:'Mon carnet'})).toContainText('100 %')
 await page.getByRole('button',{name:'Fermer la fenêtre'}).click()
 await page.locator('summary[aria-label="Menu du profil"]').click()
 await page.getByRole('button',{name:'Profil',exact:true}).click()
 const profile=page.getByRole('dialog',{name:'Mon profil'})
 await expect(profile).toBeVisible()
 const first=await profile.getByLabel('Prénom').inputValue()
 const last=await profile.getByLabel('Nom',{exact:true}).inputValue()
 await profile.getByLabel('Prénom').fill(first)
 await profile.getByLabel('Nom',{exact:true}).fill(last)
 await profile.getByRole('button',{name:'Enregistrer les modifications'}).click()
 await expect(profile.getByRole('status')).toContainText('Profil enregistré.')
 await page.screenshot({path:'docs/visiteur/captures/phase16-profil-ordinateur.png'})
})

test('fresque et profil sur smartphone, repli 2D',async({page})=>{
 test.skip(!email||!password,'Compte visiteur de test requis')
 await page.setViewportSize({width:390,height:844})
 await page.addInitScript(()=>{const original=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t:any,...args:any[]){return /webgl/.test(t)?null:original.call(this,t,...args as [any])} as typeof original})
 await login(page)
 await page.goto('/#/enquete/1/fresque')
 await expect(page.locator('.vm-fresco-card')).toHaveCount(5)
 await page.screenshot({path:'docs/visiteur/captures/phase16-fresque-smartphone.png'})
 expect(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth)).toBe(false)
 await page.locator('summary[aria-label="Menu du profil"]').click()
 await page.getByRole('button',{name:'Profil',exact:true}).click()
 await expect(page.getByRole('dialog',{name:'Mon profil'})).toBeVisible()
 await page.screenshot({path:'docs/visiteur/captures/phase16-profil-smartphone.png'})
})

test('route directe de la fresque refusée sans progression',async({page})=>{
 test.skip(!process.env.E2E_ADMIN_EMAIL||!process.env.E2E_ADMIN_PASSWORD,'Compte de test distinct requis')
 await page.goto('/#/connexion?redirect=%2Fenquete%2F1%2Ffresque')
 await page.getByLabel('Adresse e-mail',{exact:true}).fill(process.env.E2E_ADMIN_EMAIL!)
 await page.getByLabel('Mot de passe',{exact:true}).fill(process.env.E2E_ADMIN_PASSWORD!)
 await page.getByRole('button',{name:'Se connecter',exact:true}).click()
 await expect(page.getByRole('heading',{name:'Explorer le Fort.'})).toBeVisible()
 await expect(page.locator('.vm-fresco-card')).toHaveCount(0)
})
