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
