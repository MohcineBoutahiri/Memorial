import {readFile, writeFile, mkdir, mkdtemp, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join, dirname, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {parseEnv} from 'node:util';
import {spawn} from 'node:child_process';

export const PROJECT='tknqwqrweynpzmifgyzd';
const ROOT=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const IDS=['confirmation','recovery','invite','email_change','magic_link'];
const PRODUCTION='https://memorial-indol.vercel.app';
const CALLBACK=`https://${PROJECT}.supabase.co/auth/v1/callback`;
class ConfigurationError extends Error {}

export async function localEnvironment(root=ROOT, inherited=process.env) {
 const env={};
 for(const file of ['.env','.env.local']) {
  try {
   const parsed=parseEnv(await readFile(join(root,file),'utf8'));
   for(const [key,value] of Object.entries(parsed)) {
    // Un emplacement Google local vide ne masque pas un identifiant déjà renseigné.
    if(['GOOGLE_CLIENT_ID','GOOGLE_CLIENT_SECRET'].includes(key) && !value.trim() && env[key]?.trim()) continue;
    env[key]=value;
   }
  }
  catch(error) {if(error.code!=='ENOENT') throw new ConfigurationError('Lecture des fichiers privés impossible.');}
 }
 // Les valeurs explicites du terminal priment ; .env.local prime sur .env.
 return {...env,...inherited};
}

export async function prepareConfiguration(env, root=ROOT) {
 if(Object.keys(env).some(key=>key.startsWith('VITE_') && /GOOGLE|CLIENT_SECRET|SERVICE_ROLE/.test(key)))
  throw new ConfigurationError('Variable privée interdite sous le préfixe VITE_.');
 if(env.GOOGLE_ORIGIN_PROD!==PRODUCTION || env.GOOGLE_ORIGIN_LOCAL!=='http://localhost:5176' || env.GOOGLE_CALLBACK_URL!==CALLBACK)
  throw new ConfigurationError('Origines ou callback différents du projet Memorial attendu.');
 if(env.VITE_SUPABASE_URL && env.VITE_SUPABASE_URL!==`https://${PROJECT}.supabase.co`)
  throw new ConfigurationError('Le projet Supabase local ne correspond pas à Memorial.');
 const previews=(env.SUPABASE_AUTH_PREVIEW_URLS || '').split(',').map(s=>s.trim()).filter(Boolean);
 if(previews.some(value=>!/^https:\/\/memorial-[a-z0-9]+-mohcineboutahiris-projects\.vercel\.app$/.test(value)))
  throw new ConfigurationError('Preview invalide : une origine Memorial exacte est requise, sans wildcard ni chemin.');
 const redirects=[...new Set([PRODUCTION,'http://localhost:5173','http://localhost:5176','http://127.0.0.1:5176',...previews])].map(origin=>origin+'/**');
 const manifest=JSON.parse(await readFile(join(root,'supabase/templates/manifest.json'),'utf8'));
 if(manifest.length!==IDS.length || IDS.some(id=>!manifest.some(t=>t.id===id))) throw new ConfigurationError('Liste de modèles incorrecte.');
 const templates=[];
 for(const id of IDS) {
  const entry=manifest.find(t=>t.id===id);
  if(entry.file!==`${id}.html` || typeof entry.subject!=='string') throw new ConfigurationError('Modèle invalide.');
  const html=await readFile(join(root,'supabase/templates',entry.file),'utf8');
  if(!html.includes('{{ .ConfirmationURL }}') || /<script\b/i.test(html)) throw new ConfigurationError('Modèle sans lien de sécurité ou contenant un script.');
  templates.push({...entry,html});
 }
 const credentialsReady=Boolean(env.GOOGLE_CLIENT_ID?.trim() && env.GOOGLE_CLIENT_SECRET?.trim());
 const config={project_id:'memorial',auth:{
  site_url:env.GOOGLE_ORIGIN_PROD,additional_redirect_urls:redirects,
  external:{google:{enabled:true,client_id:'env(GOOGLE_CLIENT_ID)',secret:'env(GOOGLE_CLIENT_SECRET)',redirect_uri:'env(GOOGLE_CALLBACK_URL)'}},
  email:{template:Object.fromEntries(templates.map(t=>[t.id,{subject:t.subject,content_path:`./supabase/templates/${t.file}`}]))},
 }};
 return {config,templates,credentialsReady,previews};
}

// Aucun shell, aucun secret dans les arguments, stdout/stderr jamais retransmis.
export function declaredDiffExit(code,output) {
 if(code!==0 && code!==2) return code ?? 1;
 for(const line of output.split(/\r?\n/)) {
  try {
   const result=JSON.parse(line);
   if(Array.isArray(result.changes)) {
    // La CLI inclut aussi des remote_only non déclarés, volontairement préservés.
    return result.changes.some(change=>change.declared===true)?2:0;
   }
  } catch { /* aucune sortie brute publiée */ }
 }
 return 1; // une sortie inconnue ne vaut jamais confirmation.
}

export function cliRunner(args, {env,cwd}) {
 return new Promise((resolveResult,reject)=>{
  if(!process.env.npm_execpath) {reject(new ConfigurationError('Lancez ce script via npm run auth:configure.'));return;}
  const childEnv={...env};
  for(const key of ['DEBUG','NODE_DEBUG','SUPABASE_DEBUG','SUPABASE_YES']) delete childEnv[key];
  const isDiff=args[0]==='config' && args[1]==='diff';
  const isPush=args[0]==='config' && args[1]==='push';
  let diffOutput='';
  const child=spawn(process.execPath,[process.env.npm_execpath,'exec','--yes','--package=supabase@3.6.0','--','supabase',...args,...(isDiff||isPush?['--output-format','json']:[])],{
   cwd,env:childEnv,stdio:['ignore','pipe','pipe'],windowsHide:true,
  });
  // Drainer sans imprimer ni conserver les diff/réponses susceptibles de contenir des secrets.
  child.stdout.on('data',data=>{if(isDiff||isPush)diffOutput+=data;});child.stderr.on('data',data=>{if(isPush)diffOutput+=data;});
  const timer=setTimeout(()=>child.kill(),180000);
  child.on('error',()=>{clearTimeout(timer);reject(new ConfigurationError('CLI Supabase indisponible.'));});
  child.on('close',code=>{
   clearTimeout(timer);
   if(isPush && code!==0 && diffOutput.includes('entitlement_required') && diffOutput.includes('auth.email_templates')) {resolveResult(78);return;}
   resolveResult(isDiff?declaredDiffExit(code,diffOutput):code ?? 1);
  });
 });
}

export async function configure({mode='dry-run',env,root=ROOT,runner=cliRunner,log=console.log,includeEmailTemplates=true}={}) {
 if(!['dry-run','check','apply'].includes(mode)) throw new ConfigurationError('Mode inconnu.');
 const variables=env || await localEnvironment(root);
 const plan=await prepareConfiguration(variables,root);
 if(!includeEmailTemplates) delete plan.config.auth.email;
 log(`Projet unique : ${PROJECT}`);
 log(`Google Cloud (configuration manuelle) : ${variables.GOOGLE_ORIGIN_PROD}, ${variables.GOOGLE_ORIGIN_LOCAL}`);
 log(`Callback : ${CALLBACK}`);
 log(`Site URL : ${plan.config.auth.site_url}`);
 log(`Redirect URLs : ${plan.config.auth.additional_redirect_urls.join(', ')}`);
 log('Client ID : '+(variables.GOOGLE_CLIENT_ID?.trim()?'renseigné (masqué)':'manquant'));
 log('Client Secret : '+(variables.GOOGLE_CLIENT_SECRET?.trim()?'renseigné (masqué)':'manquant'));
 log(includeEmailTemplates?'Modèles français : '+IDS.join(', '):'Modèles français exclus explicitement : aucun modèle distant ne sera modifié.');
 log('SMTP, quotas, comptes, rôles, base, Storage et Vercel : aucune propriété déclarée pour modification.');
 if(mode==='dry-run') {log('DRY-RUN LOCAL : aucun appel distant, aucune activation effectuée.');return;}
 if(!plan.credentialsReady) throw new ConfigurationError('Renseignez GOOGLE_CLIENT_ID et GOOGLE_CLIENT_SECRET dans .env.local avant la vérification distante.');
 if(!/^[a-zA-Z0-9_-]+\.apps\.googleusercontent\.com$/.test(variables.GOOGLE_CLIENT_ID.trim())) throw new ConfigurationError('Format du Client ID Google invalide.');
 const temporary=await mkdtemp(join(tmpdir(),'memorial-auth-'));
 try {
  await mkdir(join(temporary,'supabase/templates'),{recursive:true});
  // Les secrets restent dans l’environnement du processus enfant, jamais sur disque temporaire.
  await writeFile(join(temporary,'supabase/config.jsonc'),JSON.stringify(plan.config,null,2),{mode:0o600});
  for(const template of plan.templates) await writeFile(join(temporary,'supabase/templates',template.file),template.html,{mode:0o600});
  const options={cwd:temporary,env:{...variables,GOOGLE_CLIENT_ID:variables.GOOGLE_CLIENT_ID.trim(),GOOGLE_CLIENT_SECRET:variables.GOOGLE_CLIENT_SECRET.trim()}};
  const common=['--workdir',temporary];
  if(await runner(['config','validate',...common],options)!==0) throw new ConfigurationError('Configuration refusée par la CLI ; aucune application distante.');
  const diff=await runner(['config','diff',`--remote=${PROJECT}`,'--exit-code',...common],options);
  if(diff!==0 && diff!==2) throw new ConfigurationError('Accès de gestion Auth refusé ou service indisponible. Exécutez npx supabase@3.6.0 login avec un compte autorisé sur Memorial. Aucun paramètre appliqué.');
  log(diff===0?'Lecture distante réussie : aucune différence déclarée.':'Lecture distante réussie : changements Auth prévus (diff masqué pour protéger les secrets).');
  if(mode==='check') {log('CHECK : lecture seule ; aucun paramètre appliqué.');return;}
  const pushed=await runner(['config','push',`--remote=${PROJECT}`,'--yes',...common],options);
  if(pushed===78) throw new ConfigurationError('Supabase refuse les modèles avec l’offre et le fournisseur intégrés actuels. Utilisez --without-email-templates pour Google et les URL seuls. SMTP inchangé ; aucune souscription effectuée.');
  if(pushed!==0) throw new ConfigurationError('Application non confirmée. Vérifiez le tableau de bord Memorial avant de réessayer ; aucune réussite distante déclarée.');
  const after=await runner(['config','diff',`--remote=${PROJECT}`,'--exit-code',...common],options);
  if(after!==0) throw new ConfigurationError('Application demandée mais concordance distante non confirmée. Contrôlez les réglages Auth Memorial.');
  log('Configuration Auth appliquée et concordance des propriétés déclarées lisibles vérifiée. Le secret reste masqué par Supabase : le consentement Google réel reste à tester.');
 } finally {
  if(dirname(resolve(temporary))!==resolve(tmpdir()) || !temporary.startsWith(join(tmpdir(),'memorial-auth-')))
   throw new ConfigurationError('Nettoyage temporaire refusé : chemin inattendu.');
  await rm(temporary,{recursive:true,force:true});
 }
}

if(process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
 const flags=process.argv.slice(2);
 try {
  const modes=flags.filter(flag=>['--dry-run','--check','--apply'].includes(flag));
  if(modes.length>1 || new Set(flags).size!==flags.length || flags.some(flag=>!['--dry-run','--check','--apply','--without-email-templates'].includes(flag))) throw new ConfigurationError('Utilisation : npm run auth:configure -- --dry-run | --check | --apply [--without-email-templates]');
  await configure({mode:modes[0]==='--apply'?'apply':modes[0]==='--check'?'check':'dry-run',includeEmailTemplates:!flags.includes('--without-email-templates')});
 } catch(error) {
  // Les seules erreurs publiées sont nos messages statiques ; jamais l’erreur brute de la CLI/fichiers.
  const safe=error instanceof ConfigurationError;
  console.error(safe?error.message:'Configuration locale illisible ou incomplète. Aucun succès distant déclaré.');
  process.exitCode=1;
 }
}
