<script setup lang="ts">
import {onBeforeUnmount,onMounted,ref,watch} from 'vue'
import {archivePreview} from '../../services/admin'
const props=defineProps<{path?:string;title:string}>()
const url=ref(''),failed=ref(false)
let timer:ReturnType<typeof setInterval>
async function refresh(){if(!props.path)return;try{url.value=await archivePreview(props.path);failed.value=false}catch{failed.value=true}}
watch(()=>props.path,refresh)
onMounted(()=>{void refresh();timer=setInterval(()=>{if(!document.hidden)void refresh()},45000)})
onBeforeUnmount(()=>clearInterval(timer))
</script>
<template><div class="media-thumbnail"><img v-if="url&&!failed" :src="url" :alt="title" loading="lazy" @error="failed=true"><span v-else>Aperçu indisponible</span></div></template>
