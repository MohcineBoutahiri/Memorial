import {test,expect} from '@playwright/test'
import {readFileSync} from 'node:fs'
const rows=JSON.parse(readFileSync('public/qr-codes/manifest.json','utf8'))
for(const row of rows)test('Destination du QR '+row.code+' protégée sans session',async({page})=>{
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message))
 await page.goto('/#/e/'+row.code);await expect(page).toHaveURL(/#\/connexion/)
 await expect(page).toHaveURL(new RegExp(row.code))
 await expect(page.getByRole('button',{name:'Se connecter',exact:true})).toBeVisible();expect(errors).toEqual([])
})
test('Origine distante publique et en-têtes de sécurité',async({request,page})=>{
 test.skip(!process.env.BASE_URL,'Contrôle spécifique au déploiement distant')
 const response=await request.get('/');expect(response.status()).toBe(200);expect(response.headers()['content-security-policy']).toContain("frame-ancestors 'none'");expect(response.headers()['x-content-type-options']).toBe('nosniff')
 const local:string[]=[];page.on('request',r=>{if(/^https?:\/\/(localhost|127\.0\.0\.1)/.test(r.url()))local.push(r.url())});await page.goto('/');await expect(page.getByRole('button',{name:'Découvrir'})).toBeVisible();expect(local).toEqual([])
})
