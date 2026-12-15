import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createClient} from '@supabase/supabase-js'
const client=()=>createClient(process.env.VITE_SUPABASE_URL,process.env.VITE_SUPABASE_PUBLISHABLE_KEY,{auth:{persistSession:false,autoRefreshToken:false}})
test('RPC finales : anonymes/visiteurs refusés, résumé sans carnet et session révoquée refusée',async()=>{
 const anon=client(),visitor=client(),admin=client()
 try{
  const a=await admin.auth.signInWithPassword({email:process.env.E2E_ADMIN_EMAIL,password:process.env.E2E_ADMIN_PASSWORD});assert.ifError(a.error)
  const v=await visitor.auth.signInWithPassword({email:process.env.E2E_VISITOR_EMAIL,password:process.env.E2E_VISITOR_PASSWORD});assert.ifError(v.error)
  const calls=[['admin_progress_summary',{}],['admin_step_results',{}],['admin_directory_status',{}],['admin_user_details',{p_id:a.data.user.id}],['admin_update_profile',{p_id:a.data.user.id,p_first_name:'Forbidden',p_last_name:'Forbidden'}],['admin_delete_empty_draft',{p_id:'00000000-0000-0000-0000-000000000000'}]]
  for(const [rpc,args] of calls){assert.ok((await anon.rpc(rpc,args)).error,rpc+' anonymous');assert.ok((await visitor.rpc(rpc,args)).error,rpc+' visitor')}
  const summary=await admin.rpc('admin_progress_summary');assert.ifError(summary.error)
  for(const row of summary.data){assert.deepEqual(Object.keys(row).sort(),['user_id','enquete_id','updated_at','validated','total','correct_answers'].sort());assert.ok(row.validated<=row.total)}
  assert.ifError((await admin.rpc('admin_step_results')).error)
  assert.ok((await anon.functions.invoke('admin-invite',{body:{dry_run:true}})).error)
  assert.ok((await visitor.functions.invoke('admin-invite',{body:{dry_run:true}})).error)
  const invite=await admin.functions.invoke('admin-invite',{body:{dry_run:true}});assert.ifError(invite.error);assert.deepEqual(invite.data,{available:true})
  assert.ok((await admin.rpc('admin_set_role',{target_id:a.data.user.id,new_role:'visiteur'})).error,'Self-demotion refused')
  const token=a.data.session.access_token;assert.ifError((await admin.auth.signOut({scope:'local'})).error)
  const response=await fetch(process.env.VITE_SUPABASE_URL+'/rest/v1/rpc/admin_progress_summary',{method:'POST',headers:{apikey:process.env.VITE_SUPABASE_PUBLISHABLE_KEY,Authorization:'Bearer '+token,'Content-Type':'application/json'},body:'{}'})
  assert.ok(response.status>=400)
 }finally{await visitor.auth.signOut({scope:'local'});await admin.auth.signOut({scope:'local'})}
})

test('Brouillon technique vide : création et suppression autorisées ; aucun contenu historique touché',async()=>{
 const admin=client();let id
 try{
  assert.ifError((await admin.auth.signInWithPassword({email:process.env.E2E_ADMIN_EMAIL,password:process.env.E2E_ADMIN_PASSWORD})).error)
  const created=await admin.from('enquetes').insert({titre:'E2E phase2 brouillon vide '+Date.now(),statut:'brouillon'}).select('id').single();assert.ifError(created.error);id=created.data.id
  assert.ifError((await admin.rpc('admin_delete_empty_draft',{p_id:id})).error)
  const read=await admin.from('enquetes').select('id').eq('id',id);assert.ifError(read.error);assert.deepEqual(read.data,[]);id=null
 }finally{if(id)await admin.rpc('admin_delete_empty_draft',{p_id:id});await admin.auth.signOut({scope:'local'})}
})

test('Question technique : réponse fausse et progression falsifiée refusées, réussite acquise conservée après édition',async()=>{
 const admin=client(),visitor=client();let enquiryId,stepId
 try{
  assert.ifError((await admin.auth.signInWithPassword({email:process.env.E2E_ADMIN_EMAIL,password:process.env.E2E_ADMIN_PASSWORD})).error)
  assert.ifError((await visitor.auth.signInWithPassword({email:process.env.E2E_VISITOR_EMAIL,password:process.env.E2E_VISITOR_PASSWORD})).error)
  const enquiry=await admin.from('enquetes').insert({titre:'E2E phase2 validation '+Date.now(),statut:'publie'}).select('id').single();assert.ifError(enquiry.error);enquiryId=enquiry.data.id
  const values={enquete_id:enquiryId,ordre:1,titre:'E2E validation serveur',consigne:'Fixture technique',contenu:'Contenu historique technique à préserver',statut:'publie',lieu_id:null}
  const question={libelle:'Question technique de validation',explication:'Explication technique'}
  const options=[{id:'a',texte:'Incorrect',correcte:false},{id:'b',texte:'Correct',correcte:true}]
  const created=await admin.rpc('admin_save_step',{p_id:null,p_values:values,p_question:question,p_options:options});assert.ifError(created.error);stepId=created.data
  const step=await admin.from('etapes').select('contenu,questions(public_id),qr_codes(code)').eq('id',stepId).single();assert.ifError(step.error)
  assert.equal(step.data.contenu,values.contenu)
  const qid=(Array.isArray(step.data.questions)?step.data.questions[0]:step.data.questions).public_id
  const wrong=await visitor.rpc('validate_visitor_answer',{p_enquete_id:enquiryId,p_question_id:qid,p_code:'a'});assert.ifError(wrong.error);assert.equal(wrong.data.correct,false);assert.equal(wrong.data.step_complete,false);assert.deepEqual(wrong.data.done,[])
  const forged=await visitor.rpc('merge_visitor_progress',{p_enquete_id:enquiryId,p_snapshot:{unlocked:[1],done:[1],verified:{[qid]:true},answers:{[qid]:'b'},notes:{}}});assert.ifError(forged.error);assert.deepEqual(forged.data.done,[]);assert.notEqual(forged.data.verified[qid],true)
  const right=await visitor.rpc('validate_visitor_answer',{p_enquete_id:enquiryId,p_question_id:qid,p_code:'b'});assert.ifError(right.error);assert.equal(right.data.correct,true);assert.equal(right.data.step_complete,true)
  const {contenu,...oldClientValues}=values
  assert.ifError((await admin.rpc('admin_save_step',{p_id:stepId,p_values:oldClientValues,p_question:question,p_options:options.map(o=>({...o,correcte:!o.correcte}))})).error)
  const after=await admin.from('etapes').select('contenu,qr_codes(code)').eq('id',stepId).single();assert.ifError(after.error);assert.equal(after.data.contenu,contenu);assert.deepEqual(after.data.qr_codes,step.data.qr_codes)
  const preserved=await visitor.rpc('merge_visitor_progress',{p_enquete_id:enquiryId,p_snapshot:{unlocked:[1],answers:{},notes:{}}});assert.ifError(preserved.error);assert.equal(preserved.data.verified[qid],true);assert.deepEqual(preserved.data.done,[1])
  assert.ifError((await admin.from('etapes').update({statut:'archive'}).eq('id',stepId)).error)
  const hiddenStep=await visitor.from('etapes').select('id').eq('id',stepId);assert.ifError(hiddenStep.error);assert.deepEqual(hiddenStep.data,[])
  assert.ifError((await admin.from('etapes').update({statut:'publie'}).eq('id',stepId)).error)
  const restored=await visitor.from('etapes').select('id').eq('id',stepId);assert.ifError(restored.error);assert.equal(restored.data.length,1)
  assert.ifError((await admin.from('enquetes').update({statut:'archive'}).eq('id',enquiryId)).error)
  const hiddenEnquiry=await visitor.from('enquetes').select('id').eq('id',enquiryId);assert.ifError(hiddenEnquiry.error);assert.deepEqual(hiddenEnquiry.data,[])
  assert.ifError((await admin.from('enquetes').update({statut:'brouillon'}).eq('id',enquiryId)).error)
  assert.ok((await admin.rpc('admin_delete_empty_draft',{p_id:enquiryId})).error,'Draft with a step must survive')
  assert.ifError((await admin.from('etapes').delete().eq('id',stepId)).error);stepId=null
  assert.ok((await admin.rpc('admin_delete_empty_draft',{p_id:enquiryId})).error,'Draft with another account’s progress must survive')
 }finally{
  if(stepId)assert.ifError((await admin.from('etapes').delete().eq('id',stepId)).error)
  if(enquiryId)assert.ifError((await admin.from('enquetes').delete().eq('id',enquiryId)).error)
  await visitor.auth.signOut({scope:'local'});await admin.auth.signOut({scope:'local'})
 }
})

test('Rôle du compte technique : attribution puis retrait, sans modifier de compte personnel',async()=>{
 const admin=client(),visitor=client();let target,promoted=false
 try{
  assert.ifError((await admin.auth.signInWithPassword({email:process.env.E2E_ADMIN_EMAIL,password:process.env.E2E_ADMIN_PASSWORD})).error)
  const login=await visitor.auth.signInWithPassword({email:process.env.E2E_VISITOR_EMAIL,password:process.env.E2E_VISITOR_PASSWORD});assert.ifError(login.error);target=login.data.user.id
  const initial=await visitor.from('profiles').select('role').eq('id',target).single();assert.ifError(initial.error);assert.equal(initial.data.role,'visiteur')
  assert.ifError((await admin.rpc('admin_set_role',{target_id:target,new_role:'admin'})).error);promoted=true
  assert.ifError((await visitor.rpc('admin_progress_summary')).error)
  assert.ifError((await admin.rpc('admin_set_role',{target_id:target,new_role:'visiteur'})).error);promoted=false
  assert.ok((await visitor.rpc('admin_progress_summary')).error)
 }finally{
  if(promoted)assert.ifError((await admin.rpc('admin_set_role',{target_id:target,new_role:'visiteur'})).error)
  await visitor.auth.signOut({scope:'local'});await admin.auth.signOut({scope:'local'})
 }
})
