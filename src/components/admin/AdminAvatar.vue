<script setup lang="ts">
import {computed,ref,watch} from 'vue'
const props=defineProps<{name:string;src?:string}>()
const failed=ref(false)
watch(()=>props.src,()=>failed.value=false)
const initials=computed(()=>props.name.trim().split(/\s+/).slice(0,2).map(s=>s[0]).join('').toUpperCase()||'M')
</script>
<template><span class="avatar"><img v-if="src&&!failed" :src="src" alt="" referrerpolicy="no-referrer" @error="failed=true"><span v-else>{{initials}}</span></span></template>
