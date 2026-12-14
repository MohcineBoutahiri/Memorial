<script setup lang="ts">
import { asset } from '../../visitor-mockup/model'
defineProps<{ src: string; alt: string; loading?: 'lazy' | 'eager' }>()
</script>
<template>
  <span v-if="src === 'archives/p1-entree.jpg'" class="vm-scan"><img :src="asset(src)" :alt="alt" :loading="loading" /></span>
  <img v-else :src="asset(src)" :alt="alt" :loading="loading" />
</template>
