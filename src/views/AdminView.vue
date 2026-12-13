<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { adminStatus, AuthError } from '../services/auth'
import { useRouter } from 'vue-router'
const router = useRouter()
const message = ref('')
const error = ref('')
const loading = ref(true)
async function check() {
  loading.value = true; error.value = ''; message.value = ''
  try { message.value = (await adminStatus()).message }
  catch (e) {
    if (e instanceof AuthError && e.status === 401) await router.replace('/connexion')
    else if (e instanceof AuthError && e.status === 403) await router.replace('/compte?acces=refuse')
    else error.value = (e as Error).message
  } finally { loading.value = false }
}
onMounted(check)
</script>

<template>
  <h1>Administration</h1>
  <p v-if="loading" role="status">Vérification de vos accès…</p>
  <p v-else-if="message" class="auth-notice" role="status">{{ message }}</p>
  <template v-if="error">
    <p class="auth-error" role="alert">{{ error }}</p>
    <button class="btn ghost" @click="check">Réessayer</button>
  </template>
  <p>Votre espace d’administration est protégé. Les outils d’édition seront ajoutés dans un prochain lot.</p>
  <RouterLink class="btn ghost" to="/profil">Mon profil et déconnexion</RouterLink>
</template>
