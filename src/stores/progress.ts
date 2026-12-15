import {defineStore} from 'pinia'
import {ref,watch} from 'vue'
import {authUser} from '../services/auth'
import {supabase} from '../services/supabase'
import {enquiryUuid} from '../services/api'
export interface Saved {unlocked:number[];done:number[];viewed:number[];saved:number[];clues:number[];answers:Record<number,string>;verified:number[];notes:Record<number,string>}
const LEGACY='traces-memoire:progression:v1'
export function normalize(raw:any):Saved{
 const numbers=(v:any)=>Array.isArray(v)?[...new Set(v.filter((n:any)=>Number.isInteger(n)&&n>0))] as number[]:[]
 const strings=(v:any)=>Object.fromEntries(Object.entries(v&&typeof v==='object'&&!Array.isArray(v)?v:{}).filter(([k,value])=>/^\d+$/.test(k)&&typeof value==='string').map(([k,v])=>[k,String(v).slice(0,10000)]))
 return{unlocked:numbers(raw?.unlocked),done:numbers(raw?.done),viewed:numbers(raw?.viewed),saved:numbers(raw?.saved),clues:numbers(raw?.clues),answers:strings(raw?.answers),verified:Array.isArray(raw?.verified)?numbers(raw.verified):Object.entries(raw?.verified??{}).filter(([,v])=>v===true).map(([k])=>Number(k)).filter(n=>Number.isInteger(n)&&n>0),notes:strings(raw?.notes)}
}
function load(key:string):Saved{try{return normalize(JSON.parse(localStorage.getItem(key)||'null'))}catch{return normalize(null)}}
// Une arrivée locale ouvre le dossier ; elle ne certifie jamais une réponse ou une étape.
function preservePending(server:Saved,local:Saved,arrivals:number[]=[],choices:Record<number,string>={}):Saved{return normalize({...server,unlocked:[...server.unlocked,...local.unlocked,...arrivals],answers:{...server.answers,...choices,...local.answers},viewed:[...server.viewed,...local.viewed],saved:[...server.saved,...local.saved],clues:[...server.clues,...local.clues],notes:{...server.notes,...local.notes}})}
export const useProgress=defineStore('progress',()=>{
 const activeEnquete=ref(1),syncStatus=ref('Enregistré sur cet appareil'),syncing=ref(false),serverReady=ref(false)
 let owner=authUser.value?.id||null,paused=false,timer:ReturnType<typeof setTimeout>|undefined,generation=0
 const key=()=>owner?`memorial:progress:${owner}:${activeEnquete.value}`:activeEnquete.value===1?LEGACY:`memorial:guest:${activeEnquete.value}`
 const s=load(key()),unlocked=ref(s.unlocked),done=ref(s.done),viewed=ref(s.viewed),saved=ref(s.saved),clues=ref(s.clues),answers=ref(s.answers),verified=ref(s.verified),notes=ref(s.notes)
 const snapshot=():Saved=>normalize({unlocked:unlocked.value,done:done.value,viewed:viewed.value,saved:saved.value,clues:clues.value,answers:answers.value,verified:verified.value,notes:notes.value})
 function persist(){try{localStorage.setItem(key(),JSON.stringify(snapshot()))}catch{syncStatus.value='Stockage local indisponible : gardez cette page ouverte.'}}
 function apply(s:Saved){paused=true;unlocked.value=s.unlocked;done.value=s.done;viewed.value=s.viewed;saved.value=s.saved;clues.value=s.clues;answers.value=s.answers;verified.value=s.verified;notes.value=s.notes;paused=false;persist()}
 async function synchronize(){
  if(!owner)return false;const user=owner,requestGeneration=generation;syncing.value=true
  try{const id=await enquiryUuid(activeEnquete.value);if(requestGeneration!==generation)return false;const sent=snapshot();const {data,error}=await supabase.rpc('merge_visitor_progress',{p_enquete_id:id,p_snapshot:sent});if(error)throw error;if(requestGeneration!==generation||owner!==user)return false;const local=snapshot();const pending=normalize({...local,answers:Object.fromEntries(Object.entries(local.answers).filter(([k,v])=>v!==sent.answers[Number(k)])),unlocked:local.unlocked.filter(n=>!sent.unlocked.includes(n)),viewed:local.viewed.filter(n=>!sent.viewed.includes(n)),saved:local.saved.filter(n=>!sent.saved.includes(n)),clues:local.clues.filter(n=>!sent.clues.includes(n)),notes:Object.fromEntries(Object.entries(local.notes).filter(([k,v])=>v!==sent.notes[Number(k)]))});apply(preservePending(normalize(data),pending,local.unlocked,data?.answers&&typeof data.answers==='object'&&!Array.isArray(data.answers)?{}:local.answers));serverReady.value=true;syncStatus.value='Progression synchronisée avec votre compte';return true}catch{if(requestGeneration===generation){serverReady.value=false;syncStatus.value='Sauvegarde locale conservée. Synchronisation à réessayer.'}return false}finally{syncing.value=false}
 }
 function schedule(){clearTimeout(timer);if(owner)timer=setTimeout(()=>{void synchronize()},900)}
 watch([unlocked,done,viewed,saved,clues,answers,verified,notes],()=>{if(paused)return;persist();syncStatus.value=owner?'Sauvegarde locale effectuée · synchronisation…':'Enregistré sur cet appareil';schedule()},{deep:true,flush:'sync'})
 watch(authUser,(u)=>{const next=u?.id||null;if(next===owner)return;generation++;clearTimeout(timer);persist();owner=next;serverReady.value=false;apply(load(key()));if(next)void synchronize();else syncStatus.value='Enregistré sur cet appareil'})
 async function activate(id:number){if(activeEnquete.value===id)return;generation++;clearTimeout(timer);persist();activeEnquete.value=id;serverReady.value=false;apply(load(key()));if(owner)await synchronize()}
 const isUnlocked=(ordre:number)=>unlocked.value.includes(ordre),isDone=(ordre:number)=>serverReady.value&&done.value.includes(ordre),isVerified=(id:number)=>serverReady.value&&verified.value.includes(id)
 const isReachable=(ordre:number)=>ordre===1||isDone(ordre-1)
 function unlock(o:number){if(!isUnlocked(o))unlocked.value.push(o)}
 function complete(o:number){if(!isDone(o))done.value.push(o)}
 async function verify(questionId:number,code:string){if(!owner)throw new Error('Connexion requise.');const id=await enquiryUuid(activeEnquete.value);const {data,error}=await supabase.rpc('validate_visitor_answer',{p_enquete_id:id,p_question_id:questionId,p_code:code});if(error)throw new Error('La réponse n’a pas pu être vérifiée. Réessayez.');answers.value[questionId]=code;verified.value=Object.entries(data.verified??{}).filter(([,v])=>v===true).map(([k])=>Number(k));done.value=(data.done??[]).filter((n:number)=>Number.isInteger(n));serverReady.value=true;return{correct:data.correct===true,stepComplete:data.step_complete===true}}
 function answer(id:number,value:string){answers.value[id]=value}
 function reset(){if(!confirm('Recommencer le carnet local ? Une copie est conservée sur cet appareil. La sauvegarde du compte reste disponible.'))return;try{localStorage.setItem(key()+':avant-reinitialisation:'+Date.now(),JSON.stringify(snapshot()))}catch{}apply(normalize(null));syncStatus.value='Carnet local réinitialisé ; la copie du compte est conservée.'}
 if(owner)void synchronize()
 return{activeEnquete,unlocked,done,viewed,saved,clues,answers,verified,notes,serverReady,isUnlocked,isDone,isVerified,isReachable,unlock,complete,verify,answer,reset,activate,synchronize,syncStatus,syncing}
})
