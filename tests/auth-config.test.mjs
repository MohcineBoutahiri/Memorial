import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,access,mkdtemp,writeFile,rm} from 'node:fs/promises';
import {join,dirname,resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {configure,prepareConfiguration,localEnvironment,declaredDiffExit,PROJECT} from '../scripts/configure-supabase-auth.mjs';

test('diff CLI : préserver les remote_only omis, refuser une divergence déclarée ou une sortie invalide',()=>{
 assert.equal(declaredDiffExit(2,JSON.stringify({changes:[{declared:false,class:'remote_only'}],masked:[['auth','external','google','secret']]})),0);
 assert.equal(declaredDiffExit(2,JSON.stringify({changes:[{declared:true,class:'update'}]})),2);
 assert.equal(declaredDiffExit(1,JSON.stringify({changes:[]})),1);
 assert.equal(declaredDiffExit(0,'invalid'),1);
});

const env={GOOGLE_CLIENT_ID:'dedicated-test.apps.googleusercontent.com',GOOGLE_CLIENT_SECRET:'FAKE_SECRET_DO_NOT_DEPLOY',
 GOOGLE_ORIGIN_PROD:'https://memorial-indol.vercel.app',GOOGLE_ORIGIN_LOCAL:'http://localhost:5176',
 GOOGLE_CALLBACK_URL:`https://${PROJECT}.supabase.co/auth/v1/callback`,
 VITE_SUPABASE_URL:`https://${PROJECT}.supabase.co`,SUPABASE_AUTH_PREVIEW_URLS:''};

test('dry-run hors ligne : secrets absents du plan et des journaux',async()=>{
 const logs=[];let calls=0;
 await configure({env,log:s=>logs.push(s),runner:()=>{calls++;throw Error('forbidden');}});
 assert.equal(calls,0);
 for(const value of [env.GOOGLE_CLIENT_ID,env.GOOGLE_CLIENT_SECRET])assert.ok(!logs.join('\n').includes(value));
 const {config}=await prepareConfiguration(env);
 assert.deepEqual(Object.keys(config).sort(),['auth','project_id']);
 assert.deepEqual(Object.keys(config.auth).sort(),['additional_redirect_urls','email','external','site_url']);
 assert.deepEqual(Object.keys(config.auth.email),['template']);
 assert.ok(!JSON.stringify(config).includes(env.GOOGLE_CLIENT_SECRET));
 assert.equal(config.auth.external.google.secret,'env(GOOGLE_CLIENT_SECRET)');
});

test('configuration refusée : autre projet, callback externe, Preview wildcard, préfixe public',async()=>{
 for(const invalid of [{VITE_SUPABASE_URL:'https://other.supabase.co'},{GOOGLE_CALLBACK_URL:'https://other.invalid/callback'},
  {SUPABASE_AUTH_PREVIEW_URLS:'https://*.vercel.app'},{SUPABASE_AUTH_PREVIEW_URLS:'https://another-project.vercel.app'},
  {VITE_GOOGLE_CLIENT_SECRET:env.GOOGLE_CLIENT_SECRET}]){
  await assert.rejects(prepareConfiguration({...env,...invalid}));
 }
});

test('identifiants manquants : aucune CLI ni écriture distante',async()=>{
 let called=false;
 await assert.rejects(configure({mode:'apply',env:{...env,GOOGLE_CLIENT_SECRET:''},log:()=>{},runner:()=>{called=true;}}),/Renseignez/);
 assert.equal(called,false);
});

test('offre sans modèles : exclusion explicite, aucun réglage e-mail ou SMTP envoyé',async()=>{
 let inspected=false;
 await configure({mode:'check',env,includeEmailTemplates:false,log:()=>{},runner:async(args,options)=>{
  const config=JSON.parse(await readFile(join(options.cwd,'supabase/config.jsonc'),'utf8'));
  assert.equal(config.auth.email,undefined);
  assert.equal(config.auth.external.google.enabled,true);
  inspected=true;return 0;
 }});
 assert.ok(inspected);
 await assert.rejects(configure({mode:'apply',env,log:()=>{},runner:async args=>args[1]==='push'?78:0}),/--without-email-templates/);
});

test('accès refusé : pas de push et nettoyage du répertoire temporaire',async()=>{
 const calls=[];let directory;
 await assert.rejects(configure({mode:'apply',env,log:()=>{},runner:async(args,options)=>{
  calls.push(args);directory=options.cwd;
  const file=await readFile(join(directory,'supabase/config.jsonc'),'utf8');
  assert.ok(!file.includes(env.GOOGLE_CLIENT_SECRET));
  assert.ok(!args.join(' ').includes(env.GOOGLE_CLIENT_ID));
  return args[1]==='validate'?0:1;
 }}),/Accès de gestion Auth refusé/);
 assert.equal(calls.length,2);
 assert.ok(calls.every(args=>!args.includes('push')));
 await assert.rejects(access(directory));
});

test('check reste en lecture seule ; apply demande et vérifie la concordance',async()=>{
 for(const mode of ['check','apply']){
  const calls=[];const logs=[];
  await configure({mode,env,log:s=>logs.push(s),runner:async(args,options)=>{
   calls.push(args);
   const config=JSON.parse(await readFile(join(options.cwd,'supabase/config.jsonc'),'utf8'));
   for(const id of ['confirmation','recovery','invite','email_change','magic_link'])
    assert.ok((await readFile(join(options.cwd,config.auth.email.template[id].content_path),'utf8')).includes('{{ .ConfirmationURL }}'));
   if(args[1]==='diff') return calls.filter(c=>c[1]==='diff').length===1?2:0;
   return 0;
  }});
  assert.equal(calls.filter(args=>args[1]==='push').length,mode==='apply'?1:0);
  if(mode==='apply')assert.ok(calls.find(args=>args[1]==='push').includes('--yes'));
  assert.ok(calls.filter(args=>['diff','push'].includes(args[1])).every(args=>args.includes(`--remote=${PROJECT}`)));
  assert.ok(!logs.join('\n').includes(env.GOOGLE_CLIENT_SECRET));
 }
});

test('un push échoué ou une divergence finale ne sont jamais présentés comme une réussite',async()=>{
 for(const failedStep of ['push','final-diff']){
  let diff=0;const logs=[];
  await assert.rejects(configure({mode:'apply',env,log:s=>logs.push(s),runner:async args=>{
   if(args[1]==='diff')return ++diff===1?2:2;
   if(args[1]==='push' && failedStep==='push')return 1;
   return 0;
  }}));
  assert.ok(!logs.some(s=>s.startsWith('Configuration Auth appliquée')));
 }
});

test('priorité terminal > .env.local > .env, sans modifier les fichiers privés',async()=>{
 const directory=await mkdtemp(join(tmpdir(),'memorial-auth-env-'));
 try{
  await writeFile(join(directory,'.env'),'PRESERVED=yes\nGOOGLE_CLIENT_SECRET=legacy\n');
  await writeFile(join(directory,'.env.local'),'GOOGLE_CLIENT_SECRET=local\n');
  assert.equal((await localEnvironment(directory,{})).GOOGLE_CLIENT_SECRET,'local');
  assert.equal((await localEnvironment(directory,{GOOGLE_CLIENT_SECRET:'terminal'})).GOOGLE_CLIENT_SECRET,'terminal');
  assert.equal((await localEnvironment(directory,{})).PRESERVED,'yes');
  assert.equal(await readFile(join(directory,'.env.local'),'utf8'),'GOOGLE_CLIENT_SECRET=local\n');
  await writeFile(join(directory,'.env.local'),'GOOGLE_CLIENT_SECRET=\n');
  assert.equal((await localEnvironment(directory,{})).GOOGLE_CLIENT_SECRET,'legacy');
 }finally{
  assert.equal(dirname(resolve(directory)),resolve(tmpdir()));
  await rm(directory,{recursive:true,force:true});
 }
});
