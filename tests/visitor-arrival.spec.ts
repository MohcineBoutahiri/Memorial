import {test,expect,type Page} from '@playwright/test'
import {createClient} from '@supabase/supabase-js'
import {mkdir} from 'node:fs/promises'

test('Arrivée : dossier visible, QR compact et progression serveur sur cinq étapes',async({page,browser},info)=>{
 test.setTimeout(240000)
 const admin=createClient(process.env.VITE_SUPABASE_URL!,process.env.VITE_SUPABASE_PUBLISHABLE_KEY!,{auth:{persistSession:false,autoRefreshToken:false}})
 let enquiryId:string|undefined;const archiveIds:string[]=[]
 const issues:string[]=[];page.on('pageerror',e=>issues.push(e.message))
 page.on('response',r=>{if(r.url().includes('/rest/v1/rpc/')&&r.status()>=400)issues.push('RPC HTTP '+r.status())})
 const login=async(p:Page,destination:string)=>{await p.goto('/#/connexion?redirect='+encodeURIComponent(destination));await p.getByLabel('Adresse e-mail',{exact:true}).fill(process.env.E2E_VISITOR_EMAIL!);await p.getByLabel('Mot de passe',{exact:true}).fill(process.env.E2E_VISITOR_PASSWORD!);await p.getByRole('button',{name:'Se connecter',exact:true}).click();await expect(p.getByRole('complementary',{name:'Dossier de l’étape 1'})).toBeVisible({timeout:30000})}
 const capture=async(name:string)=>{await mkdir('docs/visiteur/phase31',{recursive:true});await page.screenshot({path:`docs/visiteur/phase31/${info.project.name}-${name}.png`,mask:[page.locator('.vm-exp-account summary')],maskColor:'#d8dfd3'})}
 try{
  expect((await admin.auth.signInWithPassword({email:process.env.E2E_ADMIN_EMAIL!,password:process.env.E2E_ADMIN_PASSWORD!})).error).toBeNull()
  const pilot=await admin.from('enquetes').select('id').eq('public_id',1).single();expect(pilot.error).toBeNull()
  const source=await admin.from('etapes').select('*,questions(*,reponses(*)),archives(*)').eq('enquete_id',pilot.data!.id).order('ordre');expect(source.error).toBeNull();expect(source.data).toHaveLength(5)
  const created=await admin.from('enquetes').insert({titre:'E2E arrivée interface '+Date.now(),statut:'publie'}).select('id,public_id').single();expect(created.error).toBeNull();enquiryId=created.data!.id
  for(const s of source.data!){
   const q=Array.isArray(s.questions)?s.questions[0]:s.questions
   const saved=await admin.rpc('admin_save_step',{p_id:null,p_values:{enquete_id:enquiryId,ordre:s.ordre,titre:s.titre,consigne:s.consigne||s.contenu,lieu_id:s.lieu_id,indices:s.indices,statut:'publie'},p_question:{libelle:q.libelle,explication:q.explication},p_options:q.reponses.map((r:any)=>({id:r.code,texte:r.texte,correcte:r.correcte}))});expect(saved.error).toBeNull()
   for(const a of s.archives.filter((a:any)=>a.statut==='publie')){const {id,public_id,created_at,updated_at,...fields}=a;const copy=await admin.from('archives').insert({...fields,etape_id:saved.data}).select('id').single();expect(copy.error).toBeNull();archiveIds.push(copy.data!.id)}
  }
  const destination=`/enquete/${created.data!.public_id}/etape/1`
  await login(page,destination)
  await expect(page.locator('.vm-mini-progress')).toContainText('0 / 5')
  await expect(page.locator('.vm-stage canvas')).toBeVisible()
  await capture('avant-arrivee')
  for(let order=1;order<=5;order++){
   const panel=page.getByRole('complementary',{name:`Dossier de l’étape ${order}`})
   const canvas=await page.locator('.vm-stage canvas').elementHandle()
   const arrival=panel.getByRole('button',{name:'Je suis arrivé·e au point',exact:true})
   await expect(arrival).toBeVisible()
   if(order===2)await page.route('**/rest/v1/rpc/merge_visitor_progress',route=>route.abort())
   await arrival.click()
   await expect(arrival).toBeHidden()
   if(process.env.ARRIVAL_BASELINE){
    await capture('blocage-original-apres-clic')
    console.log(JSON.stringify(await panel.evaluate(el=>({scrollTop:el.scrollTop,panelHeight:el.clientHeight,qrHeight:el.querySelector('.vm-exp-qr')?.getBoundingClientRect().height,questionTop:el.querySelector('fieldset')?.getBoundingClientRect().top}))))
    return
   }
   if(order===2){
    await expect(panel.getByText('Votre arrivée est conservée sur cet appareil.',{exact:false})).toBeVisible()
    await page.unroute('**/rest/v1/rpc/merge_visitor_progress')
    await panel.getByRole('button',{name:'Réessayer la synchronisation'}).click()
    await expect(panel.locator('.vm-arrival-error')).toHaveCount(0)
   }
   await expect(panel.getByText('Arrivée confirmée',{exact:true})).toBeVisible()
   await expect(panel.locator('.vm-exp-qr')).toHaveClass(/is-compact/)
   const instruction=panel.locator('.vm-step-instruction')
   await expect(instruction).toBeInViewport()
   await expect(panel.locator('.vm-exp-qr img')).toHaveCSS('width','48px')
   expect(await canvas!.evaluate(el=>el===document.querySelector('.vm-stage canvas'))).toBe(true)
   await expect(page.locator('.vm-mini-progress')).toContainText(`${order-1} / 5`)
   if(order===1){
    await capture('apres-arrivee')
    const note='Note technique arrivée '+Date.now(),saved=page.waitForResponse(r=>r.url().includes('/rpc/merge_visitor_progress')&&r.request().postData()?.includes(note)===true)
    await panel.getByRole('textbox',{name:'Mes notes'}).fill(note);expect((await saved).ok()).toBe(true)
    const other=await browser.newContext();try{const p=await other.newPage();await login(p,destination);const again=p.getByRole('button',{name:'Je suis arrivé·e au point',exact:true});if(await again.isVisible())await again.click();await expect(p.getByRole('textbox',{name:'Mes notes'})).toHaveValue(new RegExp(note))}finally{await other.close()}
    await page.reload();await expect(panel.locator('.vm-step-instruction')).toBeVisible();await expect(arrival).toBeHidden()
   }
   await panel.getByRole('button',{name:'Agrandir le QR code'}).click();await expect(page.getByRole('dialog',{name:'QR code'})).toBeVisible();await page.getByRole('button',{name:'Fermer',exact:true}).click()
   await expect(panel.getByRole('heading',{name:'Archives et indices'})).toBeVisible()
   if(await panel.getByRole('button',{name:'Examiner',exact:true}).count()){await panel.getByRole('button',{name:'Examiner',exact:true}).first().click();await expect(page.getByRole('dialog')).toBeVisible();await page.getByRole('button',{name:'Fermer la fenêtre'}).click()}
   const radios=panel.getByRole('radio'),q=Array.isArray(source.data![order-1].questions)?source.data![order-1].questions[0]:source.data![order-1].questions
   const options=q.reponses.slice().sort((a:any,b:any)=>a.code.localeCompare(b.code))
   await radios.nth(options.findIndex((r:any)=>!r.correcte)).check();await panel.getByRole('button',{name:'Vérifier ma réponse'}).click();await expect(panel.getByText('Cette réponse ne permet pas',{exact:false})).toBeVisible();await expect(page.locator('.vm-mini-progress')).toContainText(`${order-1} / 5`)
   const next=panel.getByRole('button',{name:order===5?'Voir la fresque':'Valider et continuer',exact:true});await expect(next).toBeDisabled()
   await radios.nth(options.findIndex((r:any)=>r.correcte)).check();await panel.getByRole('button',{name:'Vérifier ma réponse'}).click();await expect(panel.getByText('Bonne réponse.',{exact:false})).toBeVisible();await expect(next).toBeEnabled();await next.click()
  }
  await expect(page.locator('.vm-fresco-card')).toHaveCount(5)
  expect(issues).toEqual([])
 }finally{if(archiveIds.length)expect((await admin.from('archives').delete().in('id',archiveIds)).error).toBeNull();if(enquiryId)expect((await admin.from('enquetes').delete().eq('id',enquiryId)).error).toBeNull();await admin.auth.signOut({scope:'local'})}
})
