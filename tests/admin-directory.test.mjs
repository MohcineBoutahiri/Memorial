import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createClient} from '@supabase/supabase-js'
const url=process.env.VITE_SUPABASE_URL,key=process.env.VITE_SUPABASE_PUBLISHABLE_KEY
const client=()=>createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}})
test('Annuaire : administrateur autorisé, anonyme, visiteur et session révoquée refusés',async()=>{
 const anon=client(),visitor=client(),admin=client()
 try{
  assert.ok((await anon.rpc('admin_profile_directory')).error)
  assert.ifError((await visitor.auth.signInWithPassword({email:process.env.E2E_VISITOR_EMAIL,password:process.env.E2E_VISITOR_PASSWORD})).error)
  assert.ok((await visitor.rpc('admin_profile_directory')).error)
  const login=await admin.auth.signInWithPassword({email:process.env.E2E_ADMIN_EMAIL,password:process.env.E2E_ADMIN_PASSWORD});assert.ifError(login.error)
  const directory=await admin.rpc('admin_profile_directory');assert.ifError(directory.error)
  assert.ok(directory.data.length>0)
  for(const profile of directory.data){assert.equal(typeof profile.display_name,'string');assert.ok(profile.created_at);assert.ok(['admin','visiteur'].includes(profile.role));assert.equal('raw_user_meta_data' in profile,false)}
  const token=login.data.session.access_token
  assert.ifError((await admin.auth.signOut({scope:'local'})).error)
  const response=await fetch(url+'/rest/v1/rpc/admin_profile_directory',{method:'POST',headers:{apikey:key,Authorization:'Bearer '+token,'Content-Type':'application/json'},body:'{}'})
  assert.ok(response.status>=400)
 }finally{await visitor.auth.signOut({scope:'local'});await admin.auth.signOut({scope:'local'})}
})
test('Réorganisation atomique : ordre permuté et destinations QR conservées',async()=>{
 const admin=client()
 try{
  assert.ifError((await admin.auth.signInWithPassword({email:process.env.E2E_ADMIN_EMAIL,password:process.env.E2E_ADMIN_PASSWORD})).error)
  const enquiry=await admin.from('enquetes').insert({titre:'E2E réorganisation '+Date.now(),statut:'brouillon'}).select('id').single();assert.ifError(enquiry.error)
  const ids=[]
  for(const order of [1,2]){
   const step=await admin.rpc('admin_save_step',{p_id:null,p_values:{enquete_id:enquiry.data.id,ordre:order,titre:'E2E ordre '+order,consigne:'Fixture technique',statut:'brouillon',lieu_id:null},p_question:{libelle:'Quel ordre ?',explication:'Ordre technique de contrôle'},p_options:[{id:'a',texte:'Premier',correcte:true},{id:'b',texte:'Second',correcte:false}]});assert.ifError(step.error);ids.push(step.data)
  }
  const before=await admin.from('qr_codes').select('code,etape_id').in('etape_id',ids).order('code');assert.ifError(before.error)
  assert.ifError((await admin.rpc('admin_reorder_step',{p_id:ids[1],p_direction:-1})).error)
  const ordered=await admin.from('etapes').select('id,ordre').eq('enquete_id',enquiry.data.id).order('ordre');assert.ifError(ordered.error)
  assert.deepEqual(ordered.data.map(s=>s.id),[ids[1],ids[0]])
  const after=await admin.from('qr_codes').select('code,etape_id').in('etape_id',ids).order('code');assert.ifError(after.error);assert.deepEqual(after.data,before.data)
 }finally{await admin.auth.signOut({scope:'local'})}
})
