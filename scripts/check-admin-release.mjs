import {readFileSync,readdirSync,statSync,existsSync} from 'node:fs'
import {parseEnv} from 'node:util'
import {execFileSync} from 'node:child_process'
const values=new Set()
for(const name of ['.env','.env.local','.env.test','.env.mail-test']){
 if(!existsSync(name))continue
 execFileSync('git',['check-ignore','--quiet',name])
 for(const [key,value] of Object.entries(parseEnv(readFileSync(name,'utf8')))){
  if(/SECRET|PASSWORD|TOKEN|SERVICE_ROLE|DATABASE_URL|GOOGLE_CLIENT_ID/i.test(key)&&value.length>=8)values.add(value)
 }
}
const files=[]
function walk(path){for(const name of readdirSync(path)){const file=path+'/'+name;if(statSync(file).isDirectory())walk(file);else files.push(file)}}
walk('dist')
const staged=execFileSync('git',['diff','--cached','--name-only','-z'],{encoding:'utf8'}).split('\0').filter(Boolean)
files.push(...staged.filter(p=>existsSync(p)&&/\.(?:[cm]?js|ts|vue|css|html|json|md|sql|ya?ml|txt)$/.test(p)))
if(staged.some(p=>/^\.env(?:$|\.)/.test(p)&&p!=='.env.example'))throw Error('Fichier privé présent dans l’index Git.')
for(const file of files){const contents=readFileSync(file,'utf8');for(const secret of values)if(contents.includes(secret))throw Error('Valeur privée détectée : publication interrompue (valeur masquée).')}
console.log(`Contrôle réussi : ${files.length} fichiers vérifiés, environnements privés ignorés, aucune valeur privée détectée.`)
