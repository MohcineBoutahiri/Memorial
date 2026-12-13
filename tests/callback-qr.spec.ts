import {test,expect} from '@playwright/test'
import {readFileSync} from 'node:fs'
import jsQR from 'jsqr'
import {PNG} from 'pngjs'
test('Annulation OAuth : retour lisible et QR conservé',async({page})=>{
 await page.goto('/?error=access_denied&error_description=cancelled&next=%2Fe%2F103')
 await expect(page).toHaveURL(/#\/connexion\?erreur=callback/)
 await expect(page.getByRole('status')).toContainText('Le lien de connexion')
 await expect(page.getByRole('link',{name:'Continuer la visite sans compte'})).toHaveAttribute('href','#/e/103')
})
test('Code invalide : erreur de callback sans session',async({page})=>{
 await page.goto('/?code=invalid-test-code&next=%2Fe%2F101')
 await expect(page).toHaveURL(/#\/connexion\?erreur=callback/)
 await expect(page.getByRole('link',{name:'Continuer la visite sans compte'})).toHaveAttribute('href','#/e/101')
 await page.goto('/#/admin');await expect(page).toHaveURL(/connexion/)
})
test('Redirection externe rejetée',async({page})=>{
 await page.goto('/?error=access_denied&next=https%3A%2F%2Fexample.com')
 await expect(page).toHaveURL(/connexion/)
 await expect(page.getByRole('link',{name:'Continuer la visite sans compte'})).toHaveAttribute('href','#/enquete/1')
})
test('Les cinq exports QR se décodent et se téléchargent',async({page})=>{
 const entries=JSON.parse(readFileSync('public/qr-codes/manifest.json','utf8'))
 expect(entries.map((r:any)=>r.code)).toEqual(['101','102','103','104','105'])
 for(const row of entries){const png=PNG.sync.read(readFileSync('public/qr-codes/'+row.code+'.png'));expect(png.width).toBeGreaterThanOrEqual(1200);expect(jsQR(new Uint8ClampedArray(png.data),png.width,png.height)?.data).toBe(row.url);expect(row.url).toBe('https://memorial-indol.vercel.app/#/e/'+row.code)}
 await page.goto('/qr-codes/index.html');await expect(page.getByRole('heading',{level:2})).toHaveCount(5)
 const [download]=await Promise.all([page.waitForEvent('download'),page.getByRole('link',{name:'PNG haute résolution'}).first().click()]);expect(download.suggestedFilename()).toBe('101.png')
 await page.evaluate(()=>{window.print=()=>{document.body.dataset.printed='true'}});await page.getByRole('button',{name:'Imprimer la planche A4'}).click();await expect(page.locator('body')).toHaveAttribute('data-printed','true')
})
