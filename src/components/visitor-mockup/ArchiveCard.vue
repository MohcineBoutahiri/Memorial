<script setup lang="ts">
import { Bookmark, Check, ArrowUpRight } from '@lucide/vue'
import ArchiveVisual from './ArchiveVisual.vue'
import { asset, demo, path, saveDocument } from '../../visitor-mockup/model'
defineProps<{ id: number; title: string; src: string; order: number; compact?: boolean }>()
</script>
<template>
  <article class="vm-archive" :class="{ 'vm-archive-compact': compact }">
    <RouterLink :to="{path: path('etape'), query: {id}}" class="vm-archive-picture"><ArchiveVisual :src="src" :alt="title" loading="lazy" /></RouterLink>
    <div class="vm-archive-copy"><span class="vm-overline">DOCUMENT · ÉTAPE {{ order.toString().padStart(2, '0') }}</span><h3>{{ title }}</h3><p>Fonds du Mémorial · Photographie</p><div class="vm-row"><RouterLink :to="{path: path('etape'), query: {id}}" class="vm-text-link">Revoir l’étape <ArrowUpRight aria-hidden="true" /></RouterLink><button class="vm-icon-button" :aria-label="demo.saved.includes(id) ? `${title} enregistré` : `Enregistrer ${title}`" :disabled="demo.saved.includes(id)" @click="saveDocument(id)"><Check v-if="demo.saved.includes(id)" aria-hidden="true" /><Bookmark v-else aria-hidden="true" /></button></div></div>
  </article>
</template>
