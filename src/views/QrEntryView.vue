<script setup lang="ts">
import { onMounted,ref } from 'vue'
import { useRouter } from 'vue-router'
import { fetchEtape } from '../services/api'
import { useProgress } from '../stores/progress'
import { stage } from '../three/stage'
const props=defineProps<{etapeId:string}>();const router=useRouter(),p=useProgress()
const notFound=ref(false),error=ref(''),loading=ref(true)
async function read(){loading.value=true;notFound.value=false;error.value='';try{const res=await fetchEtape(props.etapeId);if(!res){notFound.value=true;return}await p.activate(res.enqueteId);if(p.isReachable(res.etape.ordre)){p.unlock(res.etape.ordre);stage.ping(res.etape.ordre)}await router.replace(`/enquete/${res.enqueteId}/etape/${res.etape.ordre}`)}catch(e){error.value=(e as Error).message}finally{loading.value=false}}
onMounted(read)
</script>
<template><div class="sheet stack"><p v-if="loading" role="status">Lecture du QR code…</p><p v-else-if="notFound" role="alert">Ce QR code ne correspond à aucune étape publiée.</p><template v-else-if="error"><p role="alert">{{error}}</p><button class="btn red" @click="read">Réessayer</button></template><RouterLink v-if="!loading" class="btn ghost" to="/">Retour à l’accueil</RouterLink></div></template>
