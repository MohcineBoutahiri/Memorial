import { ref } from 'vue'
import { safeDestination } from './authDestination'

export interface AuthUser {
  id: string
  name: string
  firstName: string
  lastName: string
  email: string
  isAdmin: boolean
  createdAt: string
}

const base = (import.meta.env.VITE_AUTH_API_URL || '').replace(/\/$/, '')
export const authUser = ref<AuthUser | null>(null)
export const authReady = ref(false)
let sessionRequest: Promise<AuthUser | null> | null = null

export class AuthError extends Error {
  constructor(public status: number, public code = '') {
    super(status === 0 ? 'Le serveur est injoignable. Réessayez dans un instant.'
      : status === 429 ? 'Trop de tentatives. Patientez une minute avant de réessayer.'
      : status === 401 ? 'E-mail ou mot de passe incorrect.'
      : status === 403 ? 'Cette opération n’est pas autorisée.'
      : code === 'USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL' || code === 'USER_ALREADY_EXISTS' ? 'Impossible de créer ce compte. Essayez de vous connecter.'
      : 'La demande a échoué. Vérifiez les informations saisies puis réessayez.')
  }
}

async function request<T>(path: string, body?: unknown): Promise<T> {
  let response: Response
  try {
    response = await fetch(`${base}${path}`, {
      credentials: 'include',
      signal: AbortSignal.timeout(15000),
      ...(body === undefined ? {} : { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }),
    })
  } catch { throw new AuthError(0) }
  const data = await response.json().catch(() => null)
  if (!response.ok) throw new AuthError(response.status, data?.code)
  if (!data) throw new AuthError(0)
  return data as T
}

async function loadSession() {
  try {
    const data = await request<{ user: AuthUser }>('/api/me')
    authUser.value = data.user
  } catch (error) {
    authUser.value = null
    if (!(error instanceof AuthError) || error.status !== 401) throw error
  } finally { authReady.value = true }
  return authUser.value
}

export function refreshSession() {
  if (!sessionRequest) sessionRequest = loadSession().finally(() => { sessionRequest = null })
  return sessionRequest
}

export async function signIn(email: string, password: string) {
  await request('/api/auth/sign-in/email', { email: email.trim().toLowerCase(), password })
  return refreshSession()
}
export async function signUp(firstName: string, lastName: string, email: string, password: string) {
  await request('/api/auth/sign-up/email', { name: `${firstName.trim()} ${lastName.trim()}`, firstName: firstName.trim(), lastName: lastName.trim(), email: email.trim().toLowerCase(), password })
  return refreshSession()
}
export async function updateIdentity(firstName: string, lastName: string) {
  await request('/api/auth/update-user', { name: `${firstName.trim()} ${lastName.trim()}`, firstName: firstName.trim(), lastName: lastName.trim() })
  return refreshSession()
}
export async function signOut() {
  await request('/api/auth/sign-out', {})
  authUser.value = null
}
export const authConfiguration = () => request<{ googleEnabled: boolean }>('/api/auth/config')
export const adminStatus = () => request<{ message: string }>('/api/admin/status')

export async function signInGoogle(destination?: string | null) {
  const callback = new URL(window.location.href)
  const target = safeDestination(destination) || '/profil'
  callback.hash = target
  const errorCallback = new URL(callback)
  errorCallback.hash = `/connexion?erreur=google&redirect=${encodeURIComponent(target)}`
  const result = await request<{ url: string }>('/api/auth/sign-in/social', {
    provider: 'google', callbackURL: callback.href, errorCallbackURL: errorCallback.href,
  })
  const url = new URL(result.url)
  if (url.protocol !== 'https:' || url.hostname !== 'accounts.google.com') throw new AuthError(0)
  window.location.assign(url.href)
}
