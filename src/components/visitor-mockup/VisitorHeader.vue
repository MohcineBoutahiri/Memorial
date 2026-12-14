<script setup lang="ts">
import { ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Landmark, UserRound, LogOut, BookOpen, ChevronDown } from '@lucide/vue'
import { demo, experiencePath, path } from '../../visitor-mockup/model'
const route = useRoute(), router = useRouter(), menu = ref<HTMLDetailsElement>()
watch(() => route.fullPath, () => { if (menu.value) menu.value.open = false })
function closeMenu() { if (menu.value?.open) { menu.value.open = false; menu.value.querySelector('summary')?.focus() } }
function logout() { demo.connected = false; router.push(path('accueil')) }
</script>
<template>
  <header class="vm-header" @keydown.esc="closeMenu">
    <RouterLink :to="path('accueil')" class="vm-brand"><Landmark aria-hidden="true" /><span>Memorial<small>LES TRACES DE LA MÉMOIRE</small></span></RouterLink>
    <nav aria-label="Navigation visiteur" class="vm-nav">
      <RouterLink :to="experiencePath">L’enquête</RouterLink>
      <RouterLink :to="`${experiencePath}?modal=carnet`"><BookOpen aria-hidden="true" /> Carnet</RouterLink>
    </nav>
    <div class="vm-account">
      <details ref="menu">
        <summary aria-label="Menu du profil"><UserRound aria-hidden="true" /><span>{{ demo.connected ? demo.firstName || 'Mon compte' : 'Profil' }}</span><ChevronDown aria-hidden="true" /></summary>
        <nav aria-label="Mon compte" class="vm-dropdown"><RouterLink :to="`${experiencePath}?modal=profil`"><UserRound aria-hidden="true" /><span>Profil<small>Mes informations</small></span></RouterLink><RouterLink :to="`${experiencePath}?modal=carnet`"><BookOpen aria-hidden="true" /><span>Carnet<small>Mes notes et ma progression</small></span></RouterLink></nav>
      </details>
      <button v-if="demo.connected" class="vm-icon-button" aria-label="Se déconnecter de la maquette" @click="logout"><LogOut aria-hidden="true" /></button>
      <RouterLink v-else :to="path('connexion')" class="vm-header-login">Se connecter</RouterLink>
    </div>
  </header>
</template>
