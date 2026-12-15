<script setup lang="ts">
import {ref,watch} from 'vue'
import {qrLink,qrSvg,qrPreviewOrigin} from '../../services/admin'
const props=defineProps<{code:string}>()
const svg=ref(''),error=ref(false)
watch([()=>props.code,qrPreviewOrigin],async()=>{try{svg.value=await qrSvg(await qrLink(props.code));error.value=false}catch{error.value=true}},{immediate:true})
</script>
<template><div class="qr-thumbnail" role="img" :aria-label="'QR code '+code"><span v-if="error">QR indisponible</span><div v-else v-html="svg"/></div></template>
