import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import vm from 'node:vm'
import ts from 'typescript'
const source=readFileSync(new URL('../supabase/functions/admin-invite/index.ts',import.meta.url),'utf8')
const compiled=ts.transpileModule(source.replace(/^import .*\n/,'const createClient=globalThis.createClient\n'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText.replace(/export \{\};?/,'')
function fixture({admin=true,valid=true,quota=true,quotaError=false,smtpError=false}={}){
 let handler,invites=0,privileged=0
 const client={auth:{getUser:async()=>valid?{data:{user:{id:'technical-user'}}}:{error:true}},rpc:async(name)=>name==='admin_reserve_invite'?(quotaError?{error:true}:{data:quota}):(admin?{data:{role:'admin'}}:{error:true}),from:()=>({insert:async()=>({})})}
 const server={auth:{admin:{inviteUserByEmail:async(email)=>{invites++;assert.equal(email,'technical@example.com');return smtpError?{error:{message:'private.smtp.internal'}}:{data:{user:{id:'invited-technical-user'}}}}}}}
 vm.runInNewContext(compiled,{Request,Response,JSON,Deno:{serve:(fn)=>handler=fn,env:{get:(key)=>key}},createClient:(_url,key)=>{if(key==='SUPABASE_SERVICE_ROLE_KEY'){privileged++;return server}return client}})
 const call=(body={},origin='https://memorial-indol.vercel.app',authorization='Bearer technical-token')=>handler(new Request('https://example.supabase.co/functions/v1/admin-invite',{method:'POST',headers:{Origin:origin,Authorization:authorization},body:JSON.stringify(body)}))
 return{call,counts:()=>({invites,privileged})}
}
test('Invitation préparée : authentification, autorisation et origine contrôlées avant tout client privilégié',async()=>{
 for(const [options,origin,authorization,status] of [[{},'https://evil.example','Bearer test',403],[{},undefined,'',401],[{valid:false},undefined,undefined,401],[{admin:false},undefined,undefined,403]]){
  const f=fixture(options);assert.equal((await f.call({},origin,authorization)).status,status);assert.deepEqual(f.counts(),{invites:0,privileged:0})
 }
})
test('Invitation : dry-run sans envoi, validation des paramètres et rejet du rôle/redirection injectés',async()=>{
 const f=fixture()
 assert.deepEqual(await(await f.call({dry_run:true})).json(),{available:true})
 assert.equal((await f.call({email:'invalid'})).status,400)
 assert.deepEqual(f.counts(),{invites:0,privileged:0})
 assert.equal((await f.call({email:'technical@example.com',role:'admin',redirectTo:'https://evil.example'})).status,400)
 assert.equal((await f.call(null)).status,400)
 assert.equal((await f.call({dry_run:'true'})).status,400)
 assert.equal((await f.call({email:'a'.repeat(5000)})).status,413)
 assert.deepEqual(f.counts(),{invites:0,privileged:0})
 assert.equal((await f.call({email:'technical@example.com'})).status,200)
 assert.deepEqual(f.counts(),{invites:1,privileged:1})
})

test('Invitation : quota atomique obligatoire, répétition refusée et panne SMTP sans fuite de détails',async()=>{
 for(const [options,status] of [[{quota:false},429],[{quotaError:true},503]]){
  const f=fixture(options);assert.equal((await f.call({email:'technical@example.com'})).status,status);assert.deepEqual(f.counts(),{invites:0,privileged:0})
 }
 const failed=fixture({smtpError:true});const response=await failed.call({email:'technical@example.com'});assert.equal(response.status,400);assert.equal((await response.text()).includes('private.smtp.internal'),false)
})
