import {chromium,expect} from '@playwright/test'
import {readFileSync,existsSync} from 'node:fs'
import {parseEnv} from 'node:util'
const base=process.env.BASE_URL
if(!base?.startsWith('https://'))throw Error('BASE_URL HTTPS requise')
const secrets=[]
for(const name of ['.env','.env.local','.env.test'])if(existsSync(name))for(const[key,value]of Object.entries(parseEnv(readFileSync(name,'utf8'))))if(/SECRET|PASSWORD|TOKEN|SERVICE_ROLE|DATABASE_URL|GOOGLE_CLIENT_ID/i.test(key)&&value.length>=8)secrets.push(value)
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
try{
 const context=await browser.newContext({permissions:['clipboard-read','clipboard-write']})
 const page=await context.newPage(),assets=[]
 page.on('response',response=>{if(response.url().startsWith(base)&&/\.(js|css)(?:\?|$)/.test(response.url()))assets.push(response.text())})
 await page.goto(base+'/#/')
 await expect(page.getByRole('heading').first()).toBeVisible()
 await page.goto(base+'/#/connexion?redirect=/admin/qr')
 await page.getByRole('button',{name:'Se connecter par e-mail',exact:true}).click()
 await page.getByLabel('Adresse e-mail',{exact:true}).fill(process.env.E2E_ADMIN_EMAIL)
 await page.getByLabel('Mot de passe',{exact:true}).fill(process.env.E2E_ADMIN_PASSWORD)
 await page.getByRole('button',{name:'Me connecter',exact:true}).click()
 await expect(page.locator('.admin-main h1')).toHaveText('QR codes')
 await expect(page.locator('.admin-loading')).toBeHidden()
 await page.getByRole('searchbox').fill('101')
 await page.getByRole('combobox',{name:'Par page',exact:true}).selectOption('50')
 await page.locator('tbody tr').filter({has:page.getByText('QR 101',{exact:true})}).getByRole('button',{name:'Copier le lien'}).click()
 await expect.poll(()=>page.evaluate(()=>navigator.clipboard.readText())).toBe('https://memorial-indol.vercel.app/#/e/101')
 const loaded=await Promise.all(assets)
 for(const body of loaded)if(secrets.some(value=>body.includes(value)))throw Error('Valeur privée détectée dans les ressources distantes (masquée).')
 if(!loaded.length)throw Error('Aucune ressource distante vérifiée')
 console.log(`Preview : copie du lien historique validée ; ${loaded.length} ressources JS/CSS réellement chargées contrôlées sans valeur privée connue.`)
}finally{await browser.close()}
