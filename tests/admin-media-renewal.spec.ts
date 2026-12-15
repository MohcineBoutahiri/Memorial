import {test,expect} from '@playwright/test'
import {createClient} from '@supabase/supabase-js'
import {readFile} from 'node:fs/promises'

test('Archive technique privée : aperçu et renouvellement du lien signé après 45 secondes simulées',async({page})=>{
 test.setTimeout(90000)
 const admin=createClient(process.env.VITE_SUPABASE_URL!,process.env.VITE_SUPABASE_PUBLISHABLE_KEY!,{auth:{persistSession:false,autoRefreshToken:false}})
 const title='E2E phase21 renouvellement '+Date.now(),path='memorial/'+crypto.randomUUID()+'.png'
 let enquiryId:string|undefined,stepId:string|undefined,archiveId:string|undefined,uploaded=false
 try{
  expect((await admin.auth.signInWithPassword({email:process.env.E2E_ADMIN_EMAIL!,password:process.env.E2E_ADMIN_PASSWORD!})).error).toBeNull()
  const enquiry=await admin.from('enquetes').insert({titre:title,statut:'brouillon'}).select('id').single();expect(enquiry.error).toBeNull();enquiryId=enquiry.data!.id
  const step=await admin.rpc('admin_save_step',{p_id:null,p_values:{enquete_id:enquiryId,ordre:1,titre:title,consigne:'Fixture technique',statut:'brouillon'},p_question:{libelle:'Question technique',explication:'Explication technique'},p_options:[{id:'a',texte:'Oui',correcte:true},{id:'b',texte:'Non',correcte:false}]});expect(step.error).toBeNull();stepId=step.data
  // Image technique existante ; aucune archive historique ni photo personnelle importée.
  expect((await admin.storage.from('memorial-medias').upload(path,await readFile('public/qr-codes/101.png'),{contentType:'image/png'})).error).toBeNull();uploaded=true
  const archive=await admin.from('archives').insert({etape_id:stepId,titre:title,nature:'reconstitution',source:'Fixture technique de test',droits:'Test uniquement',statut:'brouillon',chemin:path}).select('id').single();expect(archive.error).toBeNull();archiveId=archive.data!.id
  await page.clock.install()
  await page.goto('/#/connexion?redirect=/admin/archives')
  await page.getByLabel('Adresse e-mail',{exact:true}).fill(process.env.E2E_ADMIN_EMAIL!)
  await page.getByLabel('Mot de passe',{exact:true}).fill(process.env.E2E_ADMIN_PASSWORD!)
  await page.getByRole('button',{name:'Se connecter',exact:true}).click()
  await expect(page.locator('.admin-main h1')).toHaveText('Archives et médias')
  await expect(page.locator('.admin-loading')).toBeHidden({timeout:30000})
  await page.getByRole('searchbox').fill(title)
  await page.locator('tbody tr').getByRole('button',{name:'Voir le document'}).click()
  await expect(page.locator('.admin-loading')).toBeHidden({timeout:30000})
  await expect.poll(()=>page.locator('#media-preview img').evaluate((img:HTMLImageElement)=>img.complete&&img.naturalWidth>0)).toBe(true)
  const renewed=page.waitForResponse(response=>response.url().includes('/storage/v1/object/sign/memorial-medias/')&&response.request().method()==='POST')
  await page.clock.fastForward(46000)
  expect((await renewed).ok()).toBe(true)
  await page.getByRole('button',{name:'Fermer l’aperçu'}).click()
  await expect(page.locator('#media-preview')).toHaveCount(0)
 }finally{
  if(archiveId)expect((await admin.from('archives').delete().eq('id',archiveId)).error).toBeNull()
  if(uploaded)expect((await admin.storage.from('memorial-medias').remove([path])).error).toBeNull()
  if(stepId)expect((await admin.from('etapes').delete().eq('id',stepId)).error).toBeNull()
  if(enquiryId)expect((await admin.from('enquetes').delete().eq('id',enquiryId)).error).toBeNull()
  await admin.auth.signOut({scope:'local'})
 }
})
