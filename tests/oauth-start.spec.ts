import {test,expect} from '@playwright/test'

test('Départ Google : requête PKCE vers Supabase (réseau simulé, pas de consentement réel)',async({page})=>{
 await page.route('**/auth/v1/settings',route=>route.fulfill({json:{external:{google:true,email:true}}}))
 let authorization:URL|undefined
 await page.route('**/auth/v1/authorize?**',async route=>{
  authorization=new URL(route.request().url())
  await route.fulfill({contentType:'text/html',body:'<!doctype html><title>Requête OAuth interceptée par le test</title>'})
 })
 await page.goto('/#/connexion?redirect=%2Fe%2F103')
 const google=page.getByRole('button',{name:'Continuer avec Google',exact:true})
 await expect(google).toBeEnabled()
 await google.click()
 await expect.poll(()=>authorization?.searchParams.get('provider')).toBe('google')
 expect(authorization!.origin).toBe('https://tknqwqrweynpzmifgyzd.supabase.co')
 expect(authorization!.searchParams.get('code_challenge_method')?.toLowerCase()).toBe('s256')
 expect(authorization!.searchParams.get('code_challenge')).toMatch(/^[a-zA-Z0-9_-]{43}$/)
 expect(authorization!.searchParams.has('client_id')).toBe(false)
 expect(authorization!.searchParams.has('client_secret')).toBe(false)
 const callback=new URL(authorization!.searchParams.get('redirect_to')!)
 expect(callback.origin).toBe(new URL(test.info().project.use.baseURL!).origin)
 expect(callback.hash).toBe('')
 expect(callback.searchParams.get('next')).toBe('/e/103')
})
