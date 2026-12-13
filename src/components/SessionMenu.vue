<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, useId, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { authReady, authUser, signOut } from '../services/auth'

defineProps<{ darkText?: boolean }>()
const route = useRoute()
const router = useRouter()
const root = ref<HTMLElement>()
const trigger = ref<HTMLButtonElement>()
const profile = ref<{ $el: HTMLElement }>()
const open = ref(false)
const busy = ref(false)
const error = ref('')
const menuId = useId()
const firstName = computed(() => authUser.value?.firstName || authUser.value?.name || 'Mon compte')
function close(restoreFocus = false) { open.value = false; if (restoreFocus) trigger.value?.focus() }
async function openWithKeyboard() { open.value = true; await nextTick(); profile.value?.$el.focus() }
function outside(event: PointerEvent) { if (!root.value?.contains(event.target as Node)) close() }
function leave(event: FocusEvent) { if (!root.value?.contains(event.relatedTarget as Node | null)) close() }
async function logout() {
  busy.value = true; error.value = ''
  try { await signOut(); close(); await router.replace('/') }
  catch (e) { error.value = (e as Error).message }
  finally { busy.value = false }
}
watch(() => route.fullPath, () => { close(); error.value = '' })
watch(authUser, () => close())
onMounted(() => document.addEventListener('pointerdown', outside))
onBeforeUnmount(() => document.removeEventListener('pointerdown', outside))
</script>

<template>
  <div ref="root" class="session" :class="{ 'dark-text': darkText }" @keydown.esc.stop.prevent="close(true)" @focusout="leave">
    <span v-if="!authReady" class="session-pending" role="status">Connexion…</span>
    <RouterLink v-else-if="!authUser" class="session-trigger" to="/connexion">Se connecter</RouterLink>
    <template v-else>
      <button ref="trigger" class="session-trigger" :aria-expanded="open" :aria-controls="menuId" @click="open = !open" @keydown.down.prevent="openWithKeyboard">
        <span class="session-name">{{ firstName }}</span><span aria-hidden="true">⌄</span>
      </button>
      <nav v-if="open" :id="menuId" class="session-panel" aria-label="Compte">
        <RouterLink ref="profile" to="/profil">Mon profil</RouterLink>
        <button :disabled="busy" @click="logout">{{ busy ? 'Déconnexion…' : 'Se déconnecter' }}</button>
        <p v-if="error" class="session-error" role="alert">{{ error }}</p>
      </nav>
    </template>
  </div>
</template>

<style scoped>
.session { position: relative; flex: none; color: #fffaf2; }
.session-trigger { display: flex; align-items: center; justify-content: center; gap: 8px; min-height: 42px; max-width: 180px; padding: 9px 13px; border: 1px solid rgb(255 255 255 / .4); border-radius: 22px; background: rgb(25 14 31 / .55); color: inherit; font: 600 14px/1.3 var(--sans); text-decoration: none; cursor: pointer; }
.session-name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.session-trigger:hover { background: rgb(25 14 31 / .85); }
.session-pending { font-size: 13px; }
.session-panel { position: absolute; z-index: 1100; right: 0; top: calc(100% + 10px); width: min(250px, calc(100vw - 32px)); padding: 8px; border: 1px solid var(--line); border-radius: 8px; background: var(--sheet); color: var(--ink); box-shadow: 0 8px 30px rgb(0 0 0 / .3); }
.session-panel a, .session-panel button { display: block; width: 100%; padding: 12px; min-height: 44px; border: 0; border-radius: 4px; background: transparent; color: inherit; font: 500 15px/1.4 var(--sans); text-decoration: none; text-align: left; cursor: pointer; }
.session-panel a:hover, .session-panel button:hover { background: var(--paper); }
.session-error { font-size: 13px; padding: 8px; color: #861b23; }
.dark-text { color: var(--ink); }
.dark-text .session-trigger { background: var(--sheet); border-color: var(--line); }
.dark-text .session-trigger:hover { background: var(--paper); }
@media (max-width: 480px) { .session-trigger { max-width: 128px; padding: 9px 10px; font-size: 13px; } }
@media (max-width: 380px) { .session-trigger { max-width: 90px; } }
</style>
