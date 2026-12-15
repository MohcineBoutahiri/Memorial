import {test,expect,type Page} from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import {mkdir} from 'node:fs/promises'

async function login(page:Page){
 await page.goto('/#/connexion?redirect=/admin')
 await page.getByLabel('Adresse e-mail',{exact:true}).fill(process.env.E2E_ADMIN_EMAIL!)
 await page.getByLabel('Mot de passe',{exact:true}).fill(process.env.E2E_ADMIN_PASSWORD!)
 await page.getByRole('button',{name:'Se connecter',exact:true}).click()
 await expect(page.locator('.admin-main h1')).toHaveText('Tableau de bord')
 await expect(page.locator('.admin-loading')).toBeHidden({timeout:30000})
}
async function capture(page:Page,name:string){
 await mkdir('docs/admin/phase2',{recursive:true})
 await page.screenshot({path:`docs/admin/phase2/${name}.png`,fullPage:false,maskColor:'#d8dfd3',mask:[page.locator('[data-private],.account-name,.detail-panel input,.avatar img')]})
}
test('Interface finale : données réelles, fiches, onglets, recherche et accès rapides',async({page})=>{
 test.setTimeout(150000)
 await page.setViewportSize({width:1440,height:900})
 await login(page)
 await expect(page.locator('.overview-metric')).toHaveCount(4)
 await expect(page.locator('.registration-chart')).toBeVisible()
 await capture(page,'dashboard-1440')
 await page.getByRole('button',{name:'Réduire la navigation'}).click()
 await capture(page,'sidebar-reduite-1440')
 await page.getByRole('button',{name:'Développer la navigation'}).click()
 await page.locator('.recent-users button').first().click()
 const detail=page.getByRole('dialog')
 await expect(detail).toContainText('Dernière connexion')
 await expect(detail.getByRole('status')).toHaveCount(0)
 await detail.getByRole('button',{name:'Progression',exact:true}).click()
 await expect(detail).toContainText('Les notes personnelles et le contenu du carnet restent privés.')
 await capture(page,'fiche-utilisateur-1440')
 await detail.getByRole('button',{name:'Fermer la fiche'}).click()
 await page.getByRole('textbox',{name:'Recherche globale'}).fill('Fort')
 await page.getByRole('textbox',{name:'Recherche globale'}).press('Enter')
 await expect(page.locator('.global-results a').first()).toBeVisible()
 await page.locator('.global-results a').first().click()
 await expect(page.getByRole('searchbox')).toHaveValue('Fort')
 await page.goto('/#/admin/enquetes')
 await expect(page.locator('.admin-loading')).toBeHidden({timeout:30000})
 await page.getByRole('combobox',{name:'Statut',exact:true}).selectOption('publie')
 await page.locator('tbody tr').first().getByRole('button',{name:'Détails',exact:true}).click()
 await capture(page,'detail-enquete-1440')
 for(const tab of ['Étapes','Questions','Archives','QR codes','Statistiques','Prévisualisation']){
  await detail.getByRole('button',{name:tab,exact:true}).click()
  await expect(detail.getByRole('button',{name:tab,exact:true})).toHaveAttribute('aria-pressed','true')
 }
 await detail.getByRole('button',{name:'Étapes',exact:true}).click()
 await detail.getByRole('link',{name:'Gérer les étapes de cette enquête'}).click()
 await expect(page.getByRole('combobox',{name:'Enquête',exact:true})).not.toHaveValue('')
 await page.locator('tbody tr').first().getByRole('button',{name:'Modifier',exact:true}).click()
 await expect(page.getByRole('dialog').getByLabel('Contenu historique',{exact:true})).toBeVisible()
 await capture(page,'edition-etape-1440')
 await page.keyboard.press('Escape')
 await page.goto('/#/admin/statistiques')
 await expect(page.getByRole('heading',{name:'Progression vérifiée'})).toBeVisible()
 await expect(page.getByText('Chargement des statistiques…',{exact:true})).toBeHidden()
 await expect(page.getByRole('heading',{name:'Validation par étape'})).toBeVisible()
 const csv=page.waitForEvent('download')
 await page.getByRole('button',{name:'Exporter CSV'}).click()
 expect((await csv).suggestedFilename()).toBe('memorial-statistiques.csv')
 await page.goto('/#/admin/archives')
 await expect(page.locator('.admin-loading')).toBeHidden({timeout:30000})
 await page.getByRole('combobox',{name:'Statut',exact:true}).selectOption('publie')
 await page.getByRole('button',{name:'Galerie',exact:true}).click()
 await expect.poll(()=>page.locator('.media-thumbnail img').first().evaluate((img:HTMLImageElement)=>img.complete&&img.naturalWidth>0)).toBe(true)
 await capture(page,'mediatheque-galerie-1440')
 await page.goto('/#/admin/enquetes?create=1')
 await expect(page.getByRole('dialog').getByLabel('Titre',{exact:true})).toHaveValue('')
 await page.keyboard.press('Escape')
})

test('Interface finale : captures réelles ordinateur et smartphone et accessibilité des fiches',async({page})=>{
 test.setTimeout(180000)
 await login(page)
 for(const [width,height] of [[1440,900],[390,844]]){
  await page.setViewportSize({width,height})
  for(const section of ['','utilisateurs','enquetes','etapes','questions','lieux','archives','qr','statistiques','activite']){
   await page.goto('/#/admin'+(section?'/'+section:''))
   const titles:Record<string,string>={'':'Tableau de bord',utilisateurs:'Utilisateurs',enquetes:'Enquêtes',etapes:'Étapes',questions:'Questions',lieux:'Lieux et carte',archives:'Archives et médias',qr:'QR codes',statistiques:'Statistiques',activite:'Journal d’activité'}
   await expect(page.locator('.admin-main h1')).toHaveText(titles[section]!)
   await expect(page.locator('.admin-loading')).toBeHidden({timeout:30000})
   await expect(page.locator('.admin-main [role=alert]')).toHaveCount(0)
   if(section==='utilisateurs')await expect(page.getByText('Inviter un utilisateur',{exact:true})).toBeVisible()
   expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true)
   await capture(page,(section||'dashboard')+'-'+width)
   if(!section&&width===390){await page.getByRole('button',{name:'Ouvrir la navigation'}).click();await capture(page,'navigation-mobile-390');await page.keyboard.press('Escape')}
  }
  await page.goto('/#/admin/profil')
  await expect(page.getByRole('dialog')).toBeVisible()
  await expect(page.getByRole('dialog').getByText('Dernière connexion',{exact:true})).toBeVisible()
  await capture(page,'profil-administrateur-'+width)
  const axe=await new AxeBuilder({page}).include('.admin-shell').withTags(['wcag2a','wcag2aa','wcag21aa']).analyze()
  expect(axe.violations.map(v=>({id:v.id,targets:v.nodes.map(n=>n.target)}))).toEqual([])
  await page.keyboard.press('Escape')
 }
})

for(const failure of [false,true])test('Avatar Google : '+(failure?'repli après échec réseau':'chargement de l’image fournie')+' sans modifier de compte',async({page})=>{
 let requested=false
 const avatarUrl='https://lh3.googleusercontent.com/memorial-avatar-test'
 await page.route(avatarUrl,route=>{requested=true;return failure?route.abort():route.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32"><rect width="32" height="32" fill="#5b8a72"/><circle cx="16" cy="12" r="6" fill="#f4efe6"/></svg>'})})
 await page.route(/\/auth\/v1\/(token|user)(?:\?|$)/,async(route)=>{
  const response=await route.fetch()
  if(!response.headers()['content-type']?.includes('json'))return route.fulfill({response})
  const body=await response.json()
  const user=body.user||((body.id&&body.user_metadata)?body:null)
  if(user)user.user_metadata={...user.user_metadata,avatar_url:avatarUrl}
  await route.fulfill({response,json:body})
 })
 await login(page)
 const avatar=page.locator('.admin-account:not(.create-menu) .avatar')
 await expect.poll(()=>requested).toBe(true)
 if(failure){await expect(avatar.locator('img')).toHaveCount(0);await expect(avatar).toHaveText(/\S+/)}
 else{await expect.poll(()=>avatar.locator('img').evaluate((img:HTMLImageElement)=>img.complete&&img.naturalWidth>0)).toBe(true)}
 await page.unrouteAll({behavior:'wait'})
})
