import { ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import type { Enquete } from '../types'
import { fetchEnquete } from '../services/api'
import { useProgress } from '../stores/progress'
export function useEnquete(id:()=>number){
 const enquete=ref<Enquete|null>(null),error=ref<string|null>(null),loading=ref(true)
 const route=useRoute();let generation=0
 const progress=useProgress()
 watch(id,(value)=>{void progress.activate(value)},{immediate:true})
 async function reload(){const current=++generation;loading.value=true;error.value=null;enquete.value=null;try{const result=await fetchEnquete(id(),route.query.preview==='1');if(current===generation)enquete.value=result}catch(e){if(current===generation)error.value=(e as Error).message}finally{if(current===generation)loading.value=false}}
 watch(()=>[id(),route.query.preview],reload,{immediate:true})
 return{enquete,error,loading,reload}
}
