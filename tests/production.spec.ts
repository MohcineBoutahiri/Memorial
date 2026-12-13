import {test,expect} from '@playwright/test'
import {readFileSync} from 'node:fs'
const rows=JSON.parse(readFileSync('public/qr-codes/manifest.json','utf8'))
for(const [index,row] of rows.entries())test('Destination publique du QR '+row.code,async({page})=>{
 await page.addInitScript((index)=>{localStorage.setItem('traces-memoire:progression:v1',JSON.stringify({done:Array.from({length:index},(_,i)=>i+1),unlocked:Array.from({length:index+1},(_,i)=>i+1),notes:{},answers:{}}))},index)
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message))
 await page.goto('/#/e/'+row.code);await expect(page).toHaveURL(new RegExp('enquete/1/etape/'+(index+1)))
 await expect(page.getByRole('heading',{name:row.title,exact:true})).toBeVisible();await expect(page.locator('#note')).toBeVisible();expect(errors).toEqual([])
})
test('Origine distante publique et en-têtes de sécurité',async({request,page})=>{
 test.skip(!process.env.BASE_URL,'Contrôle spécifique au déploiement distant')
 const response=await request.get('/');expect(response.status()).toBe(200);expect(response.headers()['content-security-policy']).toContain("frame-ancestors 'none'");expect(response.headers()['x-content-type-options']).toBe('nosniff')
 const local:string[]=[];page.on('request',r=>{if(/^https?:\/\/(localhost|127\.0\.0\.1)/.test(r.url()))local.push(r.url())});await page.goto('/');await expect(page.getByRole('button',{name:'Commencer l’enquête',exact:true})).toBeVisible();expect(local).toEqual([])
})
