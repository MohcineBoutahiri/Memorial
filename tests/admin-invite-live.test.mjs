import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {mkdir,writeFile} from 'node:fs/promises'
import {createClient} from '@supabase/supabase-js'
const url=process.env.VITE_SUPABASE_URL,key=process.env.VITE_SUPABASE_PUBLISHABLE_KEY
const client=()=>createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}})
const endpoint=url+'/functions/v1/admin-invite'
const request=(token,body,origin='http://localhost:5176')=>fetch(endpoint,{method:'POST',headers:{apikey:key,...(token?{Authorization:'Bearer '+token}:{}),Origin:origin,'Content-Type':'application/json'},body:typeof body==='string'?body:JSON.stringify(body)})
test('Invitation réelle sans envoi : identité, rôle, origine, taille, paramètres et révocation',async()=>{
 const admin=client(),visitor=client()
 try{
  assert.equal((await request(null,{dry_run:true})).status,401)
  assert.equal((await request('invalid.jwt.token',{dry_run:true})).status,401)
  const v=await visitor.auth.signInWithPassword({email:process.env.E2E_VISITOR_EMAIL,password:process.env.E2E_VISITOR_PASSWORD});assert.ifError(v.error)
  assert.equal((await request(v.data.session.access_token,{dry_run:true})).status,403)
  const a=await admin.auth.signInWithPassword({email:process.env.E2E_ADMIN_EMAIL,password:process.env.E2E_ADMIN_PASSWORD});assert.ifError(a.error)
  const token=a.data.session.access_token
  const dry=await request(token,{dry_run:true});assert.equal(dry.status,200);assert.deepEqual(await dry.json(),{available:true})
  assert.equal((await request(token,{dry_run:true},'https://evil.example')).status,403)
  for(const body of [{email:'invalid'},null,[],{dry_run:'true'},{email:'never-sent@example.invalid',role:'admin'},{email:'never-sent@example.invalid',redirectTo:'https://evil.example'},'{'])assert.equal((await request(token,body)).status,400)
  assert.equal((await request(token,{email:'a'.repeat(5000)})).status,413)
  assert.ifError((await admin.auth.signOut({scope:'local'})).error)
  assert.ok([401,403].includes((await request(token,{dry_run:true})).status),'Revoked session refused')
 }finally{await visitor.auth.signOut({scope:'local'});await admin.auth.signOut({scope:'local'})}
})

test('Quota réel atomique : une réservation par cible et cinq par heure, sans appeler le service de messagerie',async()=>{
 const admin=client(),visitor=client(),run='e2e-phase21-'+Date.now()
 const emails=Array.from({length:6},(_,i)=>`${run}-${i}@example.invalid`)
 const entities=emails.map(email=>'invitation:'+createHash('md5').update(email).digest('hex'))
 try{
  assert.ifError((await admin.auth.signInWithPassword({email:process.env.E2E_ADMIN_EMAIL,password:process.env.E2E_ADMIN_PASSWORD})).error)
  assert.ifError((await visitor.auth.signInWithPassword({email:process.env.E2E_VISITOR_EMAIL,password:process.env.E2E_VISITOR_PASSWORD})).error)
  assert.ok((await visitor.rpc('admin_reserve_invite',{p_email:emails[0],p_probe:true})).error)
  assert.ifError((await admin.rpc('admin_reserve_invite',{p_email:emails[0],p_probe:true})).error)
  for(let i=0;i<5;i++){
   if(i===0){const simultaneous=await Promise.all([admin.rpc('admin_reserve_invite',{p_email:emails[0],p_probe:false}),admin.rpc('admin_reserve_invite',{p_email:emails[0],p_probe:false})]);for(const result of simultaneous)assert.ifError(result.error);assert.equal(simultaneous.filter(r=>r.data===true).length,1);assert.equal(simultaneous.filter(r=>r.data===false).length,1)}
   else{const reserve=await admin.rpc('admin_reserve_invite',{p_email:emails[i],p_probe:false});assert.ifError(reserve.error);assert.equal(reserve.data,true)}
  }
  const excess=await admin.rpc('admin_reserve_invite',{p_email:emails[5],p_probe:false});assert.ifError(excess.error);assert.equal(excess.data,false)
 }finally{
  const records=await admin.from('activity').select('id').eq('action','Réservation invitation').in('entity',entities);assert.ifError(records.error)
  await mkdir('.local-verification',{recursive:true});await writeFile('.local-verification/invite-quota-cleanup.json',JSON.stringify({ids:records.data.map(r=>r.id)}))
  await visitor.auth.signOut({scope:'local'});await admin.auth.signOut({scope:'local'})
 }
})
