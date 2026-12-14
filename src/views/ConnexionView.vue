<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { authConfiguration, refreshSession, signIn, signInGoogle, signUp } from '../services/auth'
import { afterAuthentication, safeDestination } from '../services/authDestination'

const route = useRoute()
const router = useRouter()
const mode = ref<'choice' | 'login' | 'register'>('choice')
const register = computed(() => mode.value === 'register')
const destination = computed(() => safeDestination(route.query.redirect))
const publicDestination = computed(() => /^\/(enquete|e)\//.test(destination.value || '') ? destination.value! : '/enquete/1')
const firstName = ref('')
const lastName = ref('')
const email = ref('')
const password = ref('')
const confirm = ref('')
const busy = ref(false)
const googleEnabled = ref(false)
const error = ref(route.query.erreur === 'google' ? 'La connexion Google n’a pas abouti. Vous pouvez réessayer.'
  : route.query.erreur === 'service' ? 'Le serveur de connexion est indisponible. Réessayez dans un instant.' : '')
const notice = ref(route.query.erreur === 'callback' ? 'Le lien de connexion n’a pas pu être utilisé. Connectez-vous par e-mail ou demandez un nouveau lien.' : '')

onMounted(async () => {
  try {
    const [config, user] = await Promise.all([authConfiguration(), refreshSession()])
    googleEnabled.value = config.googleEnabled
    if (user) await router.replace(afterAuthentication(user.isAdmin, destination.value))
  }
  catch { error.value = 'Le service de connexion est indisponible. Vérifiez votre connexion puis réessayez.' }
})
async function submit() {
  if (busy.value) return
  error.value = ''
  if (register.value && password.value !== confirm.value) { error.value = 'Les deux mots de passe doivent être identiques.'; return }
  busy.value = true
  try {
    if (register.value && (!firstName.value.trim() || !lastName.value.trim())) throw new Error('Renseignez votre prénom et votre nom.')
    const user = register.value ? await signUp(firstName.value, lastName.value, email.value, password.value, destination.value) : await signIn(email.value, password.value)
    if (!user) { password.value = ''; confirm.value = ''; notice.value = 'Consultez votre messagerie pour confirmer votre adresse, puis connectez-vous. Votre destination est conservée.'; return }
    password.value = ''; confirm.value = ''
    await router.replace(afterAuthentication(user.isAdmin, destination.value))
  } catch (e) { error.value = (e as Error).message }
  finally { busy.value = false }
}
async function google() {
  busy.value = true; error.value = ''
  try { await signInGoogle(destination.value) }
  catch (e) { error.value = (e as Error).message; busy.value = false }
}
function switchMode(next: 'login' | 'register') { mode.value = next; error.value = ''; password.value = ''; confirm.value = '' }
</script>

<template>
  <h1>{{ register ? 'Créer un compte' : 'Se connecter' }}</h1>
  <p class="muted">La visite est accessible sans compte. Connectez-vous pour sauvegarder et retrouver votre progression.</p>
  <p v-if="notice" class="auth-notice" role="status">{{notice}}</p>
  <p v-if="destination" class="auth-notice">Après connexion, vous retrouverez le point du parcours que vous avez demandé.</p>
  <p v-if="error" id="auth-error" class="auth-error" role="alert">{{ error }}</p>
  <div class="connection-choices" aria-label="Choisir un mode de connexion">
    <button class="btn ghost" :disabled="busy || !googleEnabled" :aria-describedby="!googleEnabled ? 'google-hint' : undefined" @click="google">Continuer avec Google</button>
    <p v-if="!googleEnabled" id="google-hint" class="small muted">La connexion Google sera disponible après configuration du service.</p>
    <button class="btn" :disabled="busy" :aria-pressed="mode === 'login'" @click="switchMode('login')">Se connecter par e-mail</button>
    <button class="btn ghost" :disabled="busy" :aria-pressed="register" @click="switchMode('register')">Créer un compte</button>
  </div>
  <form v-if="mode !== 'choice'" :aria-busy="busy" :aria-describedby="error ? 'auth-error' : undefined" @submit.prevent="submit">
    <fieldset class="auth-fields" :disabled="busy" style="border: 0; padding: 0; margin: 0; min-width: 0">
      <legend class="small muted">{{ register ? 'Votre nouveau compte' : 'Vos identifiants' }}</legend>
      <label v-if="register" for="account-firstname">Prénom
        <input id="account-firstname" v-model="firstName" autocomplete="given-name" required maxlength="100" />
      </label>
      <label v-if="register" for="account-lastname">Nom
        <input id="account-lastname" v-model="lastName" autocomplete="family-name" required maxlength="100" />
      </label>
      <label for="account-email">Adresse e-mail
        <input id="account-email" v-model="email" type="email" autocomplete="email" autocapitalize="none" required maxlength="254" />
      </label>
      <label for="account-password">Mot de passe
        <input id="account-password" v-model="password" type="password" :autocomplete="register ? 'new-password' : 'current-password'" required :minlength="register ? 12 : undefined" maxlength="128" :aria-describedby="register ? 'password-hint' : undefined" />
      </label>
      <p v-if="register" id="password-hint" class="small muted">De 12 à 128 caractères. Utilisez un mot de passe propre à ce compte.</p>
      <label v-if="register" for="account-confirm">Confirmer le mot de passe
        <input id="account-confirm" v-model="confirm" type="password" autocomplete="new-password" required minlength="12" maxlength="128" />
      </label>
      <button class="btn red" type="submit">{{ busy ? 'Connexion en cours…' : register ? 'Créer mon compte' : 'Me connecter' }}</button>
    </fieldset>
  </form>
  <p><RouterLink to="/mot-de-passe">Mot de passe oublié ?</RouterLink></p>
  <RouterLink class="btn ghost" :to="publicDestination">Continuer la visite sans compte</RouterLink>
</template>

<style scoped>
.connection-choices { display: grid; gap: 12px; margin: 20px 0; }
.connection-choices p { margin: 0; }
form { padding-top: 20px; border-top: 1px dashed var(--line); }
</style>
