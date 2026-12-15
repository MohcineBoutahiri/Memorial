import {createClient} from 'npm:@supabase/supabase-js@2.120.0'

// La clé privilégiée est injectée par Supabase et ne quitte jamais cette fonction.
Deno.serve(async(request:Request)=>{
 const origin=request.headers.get('origin')||''
 const allowed=origin==='https://memorial-indol.vercel.app'||/^https:\/\/memorial-[a-z0-9-]+-mohcineboutahiris-projects\.vercel\.app$/.test(origin)||/^http:\/\/(localhost|127\.0\.0\.1):5176$/.test(origin)
 const headers={'Content-Type':'application/json','Cache-Control':'no-store','Vary':'Origin',...(allowed?{'Access-Control-Allow-Origin':origin}:{}),'Access-Control-Allow-Headers':'authorization, apikey, content-type, x-client-info','Access-Control-Allow-Methods':'POST, OPTIONS'}
 const reply=(status:number,body:Record<string,unknown>)=>new Response(JSON.stringify(body),{status,headers})
 if(request.method==='OPTIONS')return new Response(null,{status:allowed?204:403,headers})
 if(request.method!=='POST')return reply(405,{error:'Méthode refusée.'})
 if(origin&&!allowed)return reply(403,{error:'Origine refusée.'})
 const authorization=request.headers.get('authorization')||''
 if(!authorization.startsWith('Bearer '))return reply(401,{error:'Connexion requise.'})
 const url=Deno.env.get('SUPABASE_URL')!,key=Deno.env.get('SUPABASE_ANON_KEY')!
 const client=createClient(url,key,{global:{headers:{Authorization:authorization}},auth:{persistSession:false,autoRefreshToken:false}})
 const identity=await client.auth.getUser(authorization.slice(7))
 if(identity.error||!identity.data.user)return reply(401,{error:'Session invalide.'})
 // Vérification réelle du rôle ET de la session dans auth.sessions, via la RPC protégée.
 const permission=await client.rpc('admin_user_details',{p_id:identity.data.user.id})
 if(permission.error||permission.data?.role!=='admin')return reply(403,{error:'Accès administrateur requis.'})
 try{
  if(Number(request.headers.get('content-length')||0)>4096)return reply(413,{error:'Requête trop volumineuse.'})
  const raw=await request.text();if(raw.length>4096)return reply(413,{error:'Requête trop volumineuse.'})
  const body=JSON.parse(raw)
  if(!body||Array.isArray(body)||typeof body!=='object'||Object.keys(body).some(key=>!['email','dry_run'].includes(key))||('dry_run' in body&&typeof body.dry_run!=='boolean'))return reply(400,{error:'Paramètres non autorisés.'})
  if(body.dry_run===true)return reply(200,{available:true})
  if(typeof body.email!=='string'||body.email.length>254||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email))return reply(400,{error:'Adresse e-mail invalide.'})
  const quota=await client.rpc('admin_reserve_invite',{p_email:body.email.trim(),p_probe:false})
  if(quota.error)return reply(503,{error:'Le contrôle des invitations est indisponible.'})
  if(quota.data!==true)return reply(429,{error:'Limite atteinte : cinq invitations par heure et une tentative par adresse sur dix minutes. Réessayez plus tard.'})
  const privileged=createClient(url,Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,{auth:{persistSession:false,autoRefreshToken:false}})
  // Aucun rôle fourni par le navigateur. Le trigger existant crée un visiteur.
  // L’invitation utilise la Site URL Supabase de production déjà validée.
  const result=await privileged.auth.admin.inviteUserByEmail(body.email.trim())
  if(result.error)return reply(400,{error:'Invitation refusée. Vérifiez l’adresse, son existence et les limites d’envoi.'})
  await client.from('activity').insert({action:'Invitation utilisateur',entity:result.data.user.id})
  return reply(200,{invited:true})
 }catch{return reply(400,{error:'Requête invalide ou invitation indisponible.'})}
})
