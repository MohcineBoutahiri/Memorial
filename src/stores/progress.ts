import {defineStore} from 'pinia'
import {ref,watch} from 'vue'
import {authUser} from '../services/auth'
import {supabase} from '../services/supabase'
import {enquiryUuid} from '../services/api'
export interface Saved {unlocked:number[];done:number[];viewed:number[];saved:number[];clues:number[];answers:Record<number,string>;notes:Record<number,string>}
const LEGACY='traces-memoire:progression:v1'
export function normalize(raw:any):Saved{
 const numbers=(v:any)=>Array.isArray(v)?[...new Set(v.filter((n:any)=>Number.isInteger(n)&&n>0))] as number[]:[]
 const strings=(v:any)=>Object.fromEntries(Object.entries(v&&typeof v==='object'&&!Array.isArray(v)?v:{}).filter(([k,value])=>/^\d+$/.test(k)&&typeof value==='string').map(([k,v])=>[k,String(v).slice(0,10000)]))
 return{unlocked:numbers(raw?.unlocked),done:numbers(raw?.done),viewed:numbers(raw?.viewed),saved:numbers(raw?.saved),clues:numbers(raw?.clues),answers:strings(raw?.answers),notes:strings(raw?.notes)}
}
function merge(a:Saved,b:Saved):Saved{const notes={...a.notes};for(const[k,v]of Object.entries(b.notes)){const previous=notes[Number(k)];notes[Number(k)]=previous&&v&&previous!==v&&!previous.includes(v)&&!v.includes(previous)?previous+'\n\n— Autre version conservée —\n'+v:v||previous||''}return normalize({unlocked:[...a.unlocked,...b.unlocked],done:[...a.done,...b.done],viewed:[...a.viewed,...b.viewed],saved:[...a.saved,...b.saved],clues:[...a.clues,...b.clues],answers:{...a.answers,...b.answers},notes})}
function load(key:string):Saved{try{return normalize(JSON.parse(localStorage.getItem(key)||'null'))}catch{return normalize(null)}}
export const useProgress=defineStore('progress',()=>{
 const activeEnquete=ref(1),syncStatus=ref('Enregistré sur cet appareil'),syncing=ref(false)
 let owner=authUser.value?.id||null,paused=false,timer:ReturnType<typeof setTimeout>|undefined,generation=0
 const key=()=>owner?`memorial:progress:${owner}:${activeEnquete.value}`:activeEnquete.value===1?LEGACY:`memorial:guest:${activeEnquete.value}`
 const s=load(key()),unlocked=ref(s.unlocked),done=ref(s.done),viewed=ref(s.viewed),saved=ref(s.saved),clues=ref(s.clues),answers=ref(s.answers),notes=ref(s.notes)
 const snapshot=():Saved=>normalize({unlocked:unlocked.value,done:done.value,viewed:viewed.value,saved:saved.value,clues:clues.value,answers:answers.value,notes:notes.value})
 function persist(){try{localStorage.setItem(key(),JSON.stringify(snapshot()))}catch{syncStatus.value='Stockage local indisponible : gardez cette page ouverte.'}}
 function apply(s:Saved){paused=true;unlocked.value=s.unlocked;done.value=s.done;viewed.value=s.viewed;saved.value=s.saved;clues.value=s.clues;answers.value=s.answers;notes.value=s.notes;paused=false;persist()}
 async function synchronize(){
  if(!owner)return;const user=owner,requestGeneration=generation;syncing.value=true
  try{const id=await enquiryUuid(activeEnquete.value);if(requestGeneration!==generation)return;const {data,error}=await supabase.rpc('merge_visitor_progress',{p_enquete_id:id,p_snapshot:snapshot()});if(error)throw error;if(requestGeneration!==generation||owner!==user)return;apply(merge(normalize(data),snapshot()));syncStatus.value='Progression synchronisée avec votre compte'}catch{if(requestGeneration===generation)syncStatus.value='Sauvegarde locale conservée. Synchronisation à réessayer.'}finally{syncing.value=false}
 }
 function schedule(){clearTimeout(timer);if(owner)timer=setTimeout(()=>{void synchronize()},900)}
 watch([unlocked,done,viewed,saved,clues,answers,notes],()=>{if(paused)return;persist();syncStatus.value=owner?'Sauvegarde locale effectuée · synchronisation…':'Enregistré sur cet appareil';schedule()},{deep:true,flush:'sync'})
 watch(authUser,(u)=>{const next=u?.id||null;if(next===owner)return;generation++;clearTimeout(timer);persist();owner=next;apply(load(key()));if(next)void synchronize();else syncStatus.value='Enregistré sur cet appareil'})
 async function activate(id:number){if(activeEnquete.value===id)return;generation++;clearTimeout(timer);persist();activeEnquete.value=id;apply(load(key()));if(owner)await synchronize()}
 const isUnlocked=(ordre:number)=>unlocked.value.includes(ordre),isDone=(ordre:number)=>done.value.includes(ordre)
 const isReachable=(ordre:number)=>ordre===1||isDone(ordre-1)
 function unlock(o:number){if(!isUnlocked(o))unlocked.value.push(o)}
 function complete(o:number){if(!isDone(o))done.value.push(o)}
 function answer(id:number,value:string){answers.value[id]=value}
 function reset(){if(!confirm('Recommencer le carnet local ? Une copie est conservée sur cet appareil. La sauvegarde du compte reste disponible.'))return;try{localStorage.setItem(key()+':avant-reinitialisation:'+Date.now(),JSON.stringify(snapshot()))}catch{}apply(normalize(null));syncStatus.value='Carnet local réinitialisé ; la copie du compte est conservée.'}
 if(owner)void synchronize()
 return{activeEnquete,unlocked,done,viewed,saved,clues,answers,notes,isUnlocked,isDone,isReachable,unlock,complete,answer,reset,activate,synchronize,syncStatus,syncing}
})
