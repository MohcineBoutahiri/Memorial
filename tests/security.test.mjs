import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createClient} from '@supabase/supabase-js'
const url=process.env.VITE_SUPABASE_URL,key=process.env.VITE_SUPABASE_PUBLISHABLE_KEY
const client=()=>createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}})
test('Supabase : permissions réelles et révocation administrateur',async()=>{
 const visitor=client(),admin=client(),anon=client()
 try{
 const v=await visitor.auth.signInWithPassword({email:process.env.E2E_VISITOR_EMAIL,password:process.env.E2E_VISITOR_PASSWORD});assert.ifError(v.error)
 const a=await admin.auth.signInWithPassword({email:process.env.E2E_ADMIN_EMAIL,password:process.env.E2E_ADMIN_PASSWORD});assert.ifError(a.error)
 const user=v.data.user.id,target=a.data.user.id
 assert.ok((await anon.from('profiles').select('*')).error)
 assert.deepEqual((await visitor.from('profiles').select('id').eq('id',target)).data,[])
 assert.ok((await visitor.from('profiles').update({role:'admin'}).eq('id',user)).error)
 assert.ok((await visitor.rpc('admin_set_role',{target_id:user,new_role:'admin'})).error)
 assert.ok((await anon.rpc('admin_set_role',{target_id:user,new_role:'admin'})).error)
 assert.ok((await visitor.from('enquetes').insert({titre:'Unauthorized fixture',statut:'brouillon'})).error)
 assert.ok((await visitor.storage.from('memorial-medias').upload('memorial/unauthorized.txt',new Blob(['test']))).error)
 assert.ifError((await visitor.from('profiles').update({first_name:'Test',last_name:'Memorial'}).eq('id',user)).error)
 assert.deepEqual((await visitor.from('visitor_progress').select('user_id').eq('user_id',target)).data,[])
 assert.ifError((await admin.from('profiles').select('id')).error)
 const token=a.data.session.access_token
 assert.ifError((await admin.auth.signOut({scope:'local'})).error)
 const response=await fetch(url+'/rest/v1/rpc/admin_set_role',{method:'POST',headers:{apikey:key,Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({target_id:user,new_role:'admin'})})
 assert.ok(response.status>=400,'A signed-out administrator must not change roles with an old JWT')
 const bad=await fetch(url+'/rest/v1/profiles',{headers:{apikey:key,Authorization:'Bearer invalid.jwt.token'}});assert.ok(bad.status>=400)
 console.log('Anonymous access, role escalation, cross-account reads, visitor writes, invalid JWT and revoked admin session rejected.')
 }finally{await visitor.auth.signOut();await admin.auth.signOut()}
})

test('Storage : import administrateur, publication et retrait',async()=>{
 const admin=client(),anon=client(),visitor=client();let enquiryId
 try{
 assert.ifError((await admin.auth.signInWithPassword({email:process.env.E2E_ADMIN_EMAIL,password:process.env.E2E_ADMIN_PASSWORD})).error)
 assert.ifError((await visitor.auth.signInWithPassword({email:process.env.E2E_VISITOR_EMAIL,password:process.env.E2E_VISITOR_PASSWORD})).error)
 const e=await admin.from('enquetes').insert({titre:'E2E Storage '+Date.now(),statut:'brouillon'}).select('id').single();assert.ifError(e.error);enquiryId=e.data.id
 const step=await admin.rpc('admin_save_step',{p_id:null,p_values:{enquete_id:enquiryId,ordre:1,titre:'Image synthétique de contrôle',consigne:'Fixture de test, aucun document historique.',statut:'brouillon',lieu_id:null},p_question:{libelle:'Cette image est-elle une archive ?',explication:'Non, il s’agit d’un QR généré pour tester le stockage.'},p_options:[{id:'a',texte:'Non',correcte:true},{id:'b',texte:'Oui',correcte:false}]});assert.ifError(step.error)
 const {readFileSync}=await import('node:fs');const path='memorial/e2e-'+crypto.randomUUID()+'.png';assert.ifError((await admin.storage.from('memorial-medias').upload(path,readFileSync('public/qr-codes/101.png'),{contentType:'image/png'})).error)
 const archive=await admin.from('archives').insert({etape_id:step.data,titre:'E2E image synthétique',type:'photographie',nature:'reconstitution',source:'QR généré par le projet',droits:'Fixture technique du projet Memorial',chemin:path,statut:'brouillon'}).select('id').single();assert.ifError(archive.error)
 assert.ok((await anon.storage.from('memorial-medias').createSignedUrl(path,60)).error)
 assert.ok((await visitor.storage.from('memorial-medias').createSignedUrl(path,60)).error)
 assert.ifError((await admin.from('archives').update({statut:'publie'}).eq('id',archive.data.id)).error)
 assert.ifError((await admin.from('etapes').update({statut:'publie'}).eq('id',step.data)).error)
 assert.ifError((await admin.from('enquetes').update({statut:'publie'}).eq('id',enquiryId)).error)
 const signed=await anon.storage.from('memorial-medias').createSignedUrl(path,60);assert.ifError(signed.error);assert.equal((await fetch(signed.data.signedUrl)).status,200)
 assert.ifError((await admin.from('enquetes').update({statut:'brouillon'}).eq('id',enquiryId)).error)
 assert.ok((await anon.storage.from('memorial-medias').createSignedUrl(path,60)).error)
 console.log('Private draft denied; published synthetic media fetched; withdrawn media denied for new signed URLs. Fixture retained in draft.')
 }finally{if(enquiryId)await admin.from('enquetes').update({statut:'brouillon'}).eq('id',enquiryId);await admin.auth.signOut();await visitor.auth.signOut()}
})
