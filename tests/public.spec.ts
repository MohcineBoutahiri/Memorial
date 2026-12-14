import {test,expect} from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
const visitorEmail=process.env.E2E_VISITOR_EMAIL,visitorPassword=process.env.E2E_VISITOR_PASSWORD
test('Accueil et connexion restent accessibles sans compte',async({page})=>{
 await page.goto('/')
 await expect(page.getByRole('heading',{name:/Le passé laisse/})).toBeVisible()
 await expect(page.getByRole('list').filter({has:page.getByRole('heading',{name:'L’indice'})})).toBeVisible()
 await page.goto('/#/connexion')
 await expect(page.getByLabel('Adresse e-mail',{exact:true})).toBeVisible()
 await expect(page.getByRole('button',{name:'Continuer avec Google'})).toBeVisible()
 const a11y=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa']).analyze()
 expect(a11y.violations).toEqual([])
})
test('Enquête, QR et administration demandent une session',async({page})=>{
 for(const path of ['/enquete/1','/enquete/1/etape/2','/enquete/1/fresque','/e/101','/admin']){
  await page.goto('/#'+path)
  await expect(page).toHaveURL(/#\/connexion/)
  await expect(page.getByRole('button',{name:'Se connecter',exact:true})).toBeVisible()
 }
 await page.goto('/#/e/105')
 await expect(page).toHaveURL(/redirect=(?:%2Fe%2F105|\/e\/105)/)
})
test('Inscription et récupération conservent les contrôles de saisie',async({page})=>{
 await page.goto('/#/connexion')
 await page.getByRole('button',{name:/Première visite/}).click()
 await page.getByLabel('Prénom',{exact:true}).fill('Camille')
 await page.getByLabel('Nom',{exact:true}).fill('Martin')
 await page.getByLabel('Adresse e-mail',{exact:true}).fill('test@example.invalid')
 await page.getByLabel('Mot de passe',{exact:true}).fill('Mot de passe de test long 2026')
 await page.getByLabel('Confirmer le mot de passe',{exact:true}).fill('Différent et assez long 2026')
 await page.getByRole('button',{name:'Créer mon compte'}).click()
 await expect(page.getByRole('alert')).toContainText('identiques')
 await page.getByRole('button',{name:'Retour à la connexion'}).click()
 await page.getByRole('button',{name:'Mot de passe oublié ?'}).click()
 await expect(page.getByRole('button',{name:'Demander un lien'})).toBeVisible()
})
test('QR ultérieur retrouve son étape sans contourner le compte',async({page})=>{
 test.skip(!visitorEmail||!visitorPassword,'Compte Supabase de test privé requis')
 await page.goto('/#/connexion?redirect=%2Fe%2F105')
 await page.getByLabel('Adresse e-mail',{exact:true}).fill(visitorEmail!)
 await page.getByLabel('Mot de passe',{exact:true}).fill(visitorPassword!)
 await page.getByRole('button',{name:'Se connecter',exact:true}).click()
 await expect(page.getByRole('complementary',{name:'Dossier de l’étape 5'})).toBeVisible()
 await expect(page.getByRole('navigation',{name:'Les lieux de l’enquête'}).getByRole('button')).toHaveCount(5)
})
for(const name of ['Confirmation réelle dans la messagerie','Connexion Google réelle','Réinitialisation par lien reçu'])test(name,async()=>{test.skip(true,'Vérification manuelle via les services externes Google et SMTP ; aucun succès simulé.')})
