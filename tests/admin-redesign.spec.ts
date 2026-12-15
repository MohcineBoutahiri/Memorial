import {test,expect} from '@playwright/test'
import {mkdir} from 'node:fs/promises'
import AxeBuilder from '@axe-core/playwright'

for(const [width,height] of [[1920,1080],[1440,900],[1280,800],[768,1024],[390,844]]){
 test(`Administration : navigation, filtres et clavier ${width} × ${height}`,async({page})=>{
  test.setTimeout(150000)
  await page.setViewportSize({width,height})
  await page.goto('/#/connexion?redirect=/admin')
  await page.getByLabel('Adresse e-mail',{exact:true}).fill(process.env.E2E_ADMIN_EMAIL!)
  await page.getByLabel('Mot de passe',{exact:true}).fill(process.env.E2E_ADMIN_PASSWORD!)
  await page.getByRole('button',{name:'Se connecter',exact:true}).click()
  const sections=[['','Tableau de bord'],['enquetes','Enquêtes'],['etapes','Étapes'],['lieux','Lieux et carte'],['questions','Questions'],['archives','Archives et médias'],['qr','QR codes'],['utilisateurs','Utilisateurs'],['statistiques','Statistiques'],['parametres','Paramètres']]
  for(const [section,title] of sections){
   await page.goto('/#/admin'+(section?'/'+section:''))
   await expect(page.locator('.admin-main h1')).toHaveText(title)
   await expect(page.locator('.admin-loading')).toBeHidden({timeout:30000})
   await expect(page.locator('.admin-main [role=alert]')).toHaveCount(0)
   expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),title+' déborde').toBe(true)
   expect(await page.locator('.admin-main input,.admin-main select,.admin-main textarea').evaluateAll(nodes=>nodes.every(node=>{const box=node.getBoundingClientRect();return box.width===0||(box.left>=0&&box.right<=innerWidth+1)})),title+' : un champ dépasse du viewport').toBe(true)
   if(!section){await mkdir('docs/admin/phase2',{recursive:true});await page.screenshot({path:`docs/admin/phase2/dashboard-${width}.png`,maskColor:'#d8dfd3',mask:[page.locator('[data-private],.account-name,.avatar img')]})}
   const accessibility=await new AxeBuilder({page}).include('.admin-shell').withTags(['wcag2a','wcag2aa','wcag21aa']).analyze()
   expect(accessibility.violations.map(v=>({id:v.id,targets:v.nodes.map(n=>n.target)})),title).toEqual([])
  }
  await page.goto('/#/admin/enquetes')
  await expect(page.locator('.admin-main h1')).toHaveText('Enquêtes')
  await expect(page.locator('.admin-loading')).toBeHidden()
  const next=page.getByRole('button',{name:'Page suivante',exact:true})
  if(await next.isEnabled()){await next.click();await expect(page.locator('.pagination')).toContainText('Page 2');await page.getByRole('button',{name:'Page précédente',exact:true}).click()}
  await page.getByRole('combobox',{name:'Statut',exact:true}).selectOption('publie')
  await expect(page.locator('tbody .status-pill')).toHaveText(['Publié'])
  await page.getByRole('combobox',{name:'Statut',exact:true}).selectOption('')
  const search=page.getByRole('searchbox')
  await search.fill('aucun-contenu-correspondant-987654321')
  await expect(page.getByRole('heading',{name:'Aucun résultat',exact:true})).toBeVisible()
  await page.getByRole('button',{name:'Réinitialiser les filtres'}).click()
  await expect(search).toHaveValue('')
  await page.getByRole('button',{name:'Créer',exact:true}).click()
  await expect(page.getByRole('dialog')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toBeHidden()
  if(width<900){
   const toggle=page.getByRole('button',{name:'Ouvrir la navigation'})
   await toggle.click()
   await expect(page.getByRole('dialog',{name:'Administration',exact:true})).toBeVisible()
   await page.keyboard.press('Shift+Tab')
   await expect(page.locator('.sidebar-bottom button')).toBeFocused()
   await page.keyboard.press('Tab')
   await expect(page.getByRole('button',{name:'Fermer le menu'})).toBeFocused()
   await page.keyboard.press('Escape')
   await expect(toggle).toBeFocused()
  }else{
   await page.getByRole('button',{name:'Réduire la navigation'}).click()
   await page.reload()
   await expect(page.locator('.admin-shell')).toHaveClass(/collapsed/)
   await page.getByRole('button',{name:'Développer la navigation'}).click()
  }
  await expect(page.locator('.admin-loading')).toBeHidden()
  const axe=await new AxeBuilder({page}).include('.admin-shell').withTags(['wcag2a','wcag2aa','wcag21aa']).analyze()
  expect(axe.violations.map(v=>({id:v.id,targets:v.nodes.map(n=>n.target)}))).toEqual([])
 })
}
