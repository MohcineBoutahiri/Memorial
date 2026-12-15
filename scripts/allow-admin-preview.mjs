import {execFileSync} from 'node:child_process'
import {mkdirSync,mkdtempSync,writeFileSync,readFileSync,rmSync} from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'

const PROJECT='tknqwqrweynpzmifgyzd',PRODUCTION='https://memorial-indol.vercel.app'
export function previewOrigin(value){
 const url=new URL(value)
 if(url.protocol!=='https:'||!/^memorial-[a-z0-9]+-mohcineboutahiris-projects\.vercel\.app$/.test(url.hostname)||url.pathname!=='/'||url.search||url.hash||url.username||url.password||url.port)throw Error('Une origine Preview Memorial exacte est requise.')
 return url.origin
}
export function callbackConfig(remote,origin){
 if(remote.site_url!==PRODUCTION||!Array.isArray(remote.additional_redirect_urls)||remote.additional_redirect_urls.some(url=>typeof url!=='string'))throw Error('Configuration Auth inattendue ; aucune écriture.')
 return{project_id:'memorial',auth:{additional_redirect_urls:[...new Set([...remote.additional_redirect_urls,previewOrigin(origin)+'/**'])]}}
}
function parse(output){
 for(const line of output.trim().split(/\r?\n/).reverse()){try{const data=JSON.parse(line);if(Array.isArray(data.changes))return data}catch{}}
 throw Error('Réponse CLI illisible ; aucune concordance déclarée.')
}
export function allowPreview(value,apply=false){
 const origin=previewOrigin(value),base=path.resolve('.local-verification')
 mkdirSync(base,{recursive:true});const work=mkdtempSync(path.join(base,'auth-callback-'))
 const config=path.join(work,'supabase/config.jsonc'),npm=path.join(path.dirname(process.execPath),'node_modules/npm/bin/npm-cli.js')
 mkdirSync(path.dirname(config),{recursive:true});writeFileSync(config,JSON.stringify({project_id:'memorial'}))
 const env={...process.env};for(const key of ['DEBUG','NODE_DEBUG','SUPABASE_DEBUG','SUPABASE_YES'])delete env[key]
 const run=(args)=>{
  try{return execFileSync(process.execPath,[npm,'exec','--yes','--package=supabase@3.6.0','--','supabase',...args,'--workdir',work,'--output-format','json'],{encoding:'utf8',stdio:['ignore','pipe','pipe'],windowsHide:true,env})}
  catch(error){if(error.status===2&&args[1]==='diff')return String(error.stdout);throw Error('Opération CLI Auth non confirmée (sortie privée masquée).')}
 }
 const read=()=>{
  const saved=readFileSync(config,'utf8');writeFileSync(config,JSON.stringify({project_id:'memorial'}))
  try{
   const result=parse(run(['config','pull','--remote='+PROJECT,'--dry-run']))
   return{site_url:result.changes.find(c=>c.path?.join('.')==='auth.site_url')?.remote,additional_redirect_urls:result.changes.find(c=>c.path?.join('.')==='auth.additional_redirect_urls')?.remote}
  }finally{writeFileSync(config,saved)}
 }
 try{
  const before=read(),next=callbackConfig(before,origin)
  writeFileSync(config,JSON.stringify(next,null,2));run(['config','validate'])
  const diff=parse(run(['config','diff','--remote='+PROJECT,'--exit-code']))
  const declared=diff.changes.filter(c=>c.declared)
  if(declared.some(c=>c.path?.join('.')!=='auth.additional_redirect_urls'))throw Error('Modification inattendue hors des callbacks ; écriture refusée.')
  if(apply&&declared.length)run(['config','push','--remote='+PROJECT,'--yes'])
  if(apply){const after=read();if(after.site_url!==before.site_url||!next.auth.additional_redirect_urls.every(url=>after.additional_redirect_urls?.includes(url)))throw Error('Concordance des callbacks non confirmée.')}
  console.log(JSON.stringify({mode:apply?'appliqué et vérifié':'lecture seule',project:PROJECT,site_url:before.site_url,callback:origin+'/**',existing_urls_preserved:before.additional_redirect_urls.length,declared_changes:declared.length}))
 }finally{
  if(path.dirname(path.resolve(work))!==base||!work.startsWith(path.join(base,'auth-callback-')))throw Error('Nettoyage temporaire refusé : chemin inattendu.')
  rmSync(work,{recursive:true,force:true})
 }
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 try{if(process.argv.length<3||process.argv.length>4||(process.argv[3]&&process.argv[3]!=='--apply'))throw Error('Usage : node scripts/allow-admin-preview.mjs URL [--apply]');allowPreview(process.argv[2],process.argv[3]==='--apply')}
 catch(error){console.error(error.message);process.exitCode=1}
}
