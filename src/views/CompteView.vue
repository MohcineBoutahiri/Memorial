<script setup lang="ts">
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { authUser, signOut, updateIdentity } from '../services/auth'
import { useProgress } from '../stores/progress'
const route = useRoute()
const progress=useProgress()
const router = useRouter()
const busy = ref(false)
const error = ref('')
const firstName = ref(authUser.value?.firstName || '')
const lastName = ref(authUser.value?.lastName || '')
const incomplete = ref(!firstName.value || !lastName.value)
const saved = ref(false)
async function logout() {
  busy.value = true; error.value = ''
  try { await signOut(); await router.replace('/') }
  catch (e) { error.value = (e as Error).message }
  finally { busy.value = false }
}
async function saveIdentity() {
  error.value = ''; saved.value = false
  if (!firstName.value.trim() || !lastName.value.trim()) { error.value = 'Renseignez votre prénom et votre nom.'; return }
  busy.value = true
  try { await updateIdentity(firstName.value, lastName.value); incomplete.value = false; saved.value = true }
  catch (e) { error.value = (e as Error).message }
  finally { busy.value = false }
}
</script>

<template>
  <h1>Mon profil</h1>
  <p v-if="route.query.acces === 'refuse'" class="auth-notice" role="status">L’administration est réservée aux comptes autorisés.</p>
  <dl v-if="authUser">
    <dt>Prénom</dt><dd>{{ authUser.firstName || 'À renseigner' }}</dd>
    <dt>Nom</dt><dd>{{ authUser.lastName || 'À renseigner' }}</dd>
    <dt>E-mail</dt><dd>{{ authUser.email }}</dd>
    <dt>Compte créé le</dt><dd>{{ new Date(authUser.createdAt).toLocaleDateString('fr-FR') }}</dd>
    <dt>Accès</dt><dd>{{ authUser.isAdmin ? 'Administrateur' : 'Compte standard' }}</dd>
  </dl>
  <form v-if="incomplete" class="identity" @submit.prevent="saveIdentity">
    <p class="small muted">Votre compte utilise le nom affiché « {{ authUser?.name }} ». Complétez votre prénom et votre nom pour votre profil.</p>
    <label for="profile-firstname">Prénom<input id="profile-firstname" v-model="firstName" autocomplete="given-name" required maxlength="100" :disabled="busy" /></label>
    <label for="profile-lastname">Nom<input id="profile-lastname" v-model="lastName" autocomplete="family-name" required maxlength="100" :disabled="busy" /></label>
    <button class="btn ghost" :disabled="busy">Enregistrer mon profil</button>
  </form>
  <p v-if="saved" role="status">Votre profil est enregistré.</p>
  <section class="follow-up" aria-labelledby="follow-up-title">
    <h2 id="follow-up-title">Mon enquête</h2>
    <p>{{progress.done.length}} étape(s) classée(s) dans l’enquête {{progress.activeEnquete}}.</p>
    <p class="small muted" role="status">{{progress.syncStatus}}</p>
    <button class="btn ghost" :disabled="progress.syncing" @click="progress.synchronize">Synchroniser mon carnet</button>
    <RouterLink class="btn ghost" :to="`/enquete/${progress.activeEnquete}`">Retrouver mon enquête</RouterLink>
  </section>
  <RouterLink v-if="authUser?.isAdmin" class="btn ghost" to="/admin">Ouvrir l’administration</RouterLink>
  <p v-if="error" class="auth-error" role="alert">{{ error }}</p>
  <button class="btn red" :disabled="busy" @click="logout">{{ busy ? 'Veuillez patienter…' : 'Se déconnecter' }}</button>
</template>

<style scoped>
dl { display: grid; gap: 6px; margin: 24px 0; overflow-wrap: anywhere; }
dt { color: var(--mute); font-size: 14px; }
dd { margin: 0 0 12px; }
.follow-up { padding: 20px 0; border-top: 1px dashed var(--line); margin-bottom: 16px; }
.follow-up h2 { font-size: 24px; }
.identity { padding: 16px 0; }
</style>
