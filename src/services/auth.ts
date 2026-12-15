import { ref } from 'vue'
import { supabase, supabaseUrl, supabaseKey, ensureConfigured, configured } from './supabase'
import { afterAuthentication, safeDestination } from './authDestination'
export interface AuthUser { id: string; name: string; firstName: string; lastName: string; email: string; isAdmin: boolean; createdAt: string; avatarUrl?: string; provider?: string }
export const authUser = ref<AuthUser | null>(null)
export const authReady = ref(false)
export const authNotice = ref('')
export class AuthError extends Error { constructor(public status: number, public code = '') { super(status === 0 ? 'Le service est injoignable. Votre carnet reste sur cet appareil. Réessayez.' : status === 429 ? 'Trop de tentatives. Patientez avant de réessayer.' : status === 401 ? 'E-mail ou mot de passe incorrect, ou adresse non confirmée.' : 'La demande a échoué. Vérifiez vos informations et réessayez.') } }
const pendingKey = 'memorial:auth-destination'
let request: Promise<AuthUser | null> | null = null
let init: Promise<void> | null = null
function remember(destination: string) { try { sessionStorage.setItem(pendingKey,destination) } catch { /* destination également dans l’URL de retour */ } }
function callbackUrl(destination?: string | null, recovery = false) {
 const target = safeDestination(destination) || '/enquete/1'; remember(target)
 const url = new URL(import.meta.env.BASE_URL,window.location.origin)
 url.searchParams.set('next',target)
 if(recovery) url.searchParams.set('recovery','1')
 return url.href
}
export function initializeAuth() {
 if(init) return init
 init=(async()=>{
  const url = new URL(location.href)
  const code=url.searchParams.get('code')
  if(code) {
   const {data:callbackData,error}=await supabase.auth.exchangeCodeForSession(code)
   let stored: string | null=null;try{stored=sessionStorage.getItem(pendingKey);sessionStorage.removeItem(pendingKey)}catch{}
   const target=safeDestination(url.searchParams.get('next')) || safeDestination(stored) || '/enquete/1'
   let route=url.searchParams.get('recovery')==='1'?'/mot-de-passe':target
   if(!error&&callbackData.user&&route!=='/mot-de-passe'){
    const {data:roleProfile}=await supabase.from('profiles').select('role').eq('id',callbackData.user.id).maybeSingle()
    route=afterAuthentication(roleProfile?.role==='admin',target)
   }
   history.replaceState(null,'',url.pathname+'#'+(error?'/connexion?erreur=callback&redirect='+encodeURIComponent(target):route))
  } else if(url.searchParams.has('error') || url.hash.includes('error_description=')) {
   history.replaceState(null,'',url.pathname+'#/connexion?erreur=callback&redirect='+encodeURIComponent(safeDestination(url.searchParams.get('next'))||'/enquete/1'))
  }
 })()
 return init
}
async function loadSession() {
 try {
  ensureConfigured();await initializeAuth()
  const {data:sessionData}=await supabase.auth.getSession()
  if(!sessionData.session){authUser.value=null;return null}
  const {data,error}=await supabase.auth.getUser()
  if(error){if(error.status===401||error.status===403){authUser.value=null;return null}throw new AuthError(0)}
  const {data:profile,error:profileError}=await supabase.from('profiles').select('id,first_name,last_name,email,role,created_at').eq('id',data.user.id).single()
  if(profileError) throw new AuthError(0)
  authUser.value={id:profile.id,name:[profile.first_name,profile.last_name].filter(Boolean).join(' ')||data.user.user_metadata.full_name||'Mon compte',firstName:profile.first_name,lastName:profile.last_name,email:profile.email,isAdmin:profile.role==='admin',createdAt:profile.created_at,avatarUrl:typeof data.user.user_metadata.avatar_url==='string'&&data.user.user_metadata.avatar_url.startsWith('https://')?data.user.user_metadata.avatar_url:undefined,provider:data.user.app_metadata?.provider}
  return authUser.value
 } finally {authReady.value=true}
}
export function refreshSession(){if(!request)request=loadSession().finally(()=>{request=null});return request}
export async function signIn(email:string,password:string){ensureConfigured();const{error}=await supabase.auth.signInWithPassword({email:email.trim().toLowerCase(),password});if(error)throw new AuthError(!error.status?0:error.status===429?429:401);return refreshSession()}
export async function signUp(firstName:string,lastName:string,email:string,password:string,destination?:string|null){ensureConfigured();const{data,error}=await supabase.auth.signUp({email:email.trim().toLowerCase(),password,options:{data:{first_name:firstName.trim(),last_name:lastName.trim()},emailRedirectTo:callbackUrl(destination)}});if(error)throw new AuthError(error.status||400);if(!data.session)return null;return refreshSession()}
export async function updateIdentity(firstName:string,lastName:string){if(!authUser.value)throw new AuthError(401);const{error}=await supabase.from('profiles').update({first_name:firstName.trim(),last_name:lastName.trim()}).eq('id',authUser.value.id);if(error)throw new AuthError(400);return refreshSession()}
export async function signOut(){const{error}=await supabase.auth.signOut({scope:'local'});if(error)throw new AuthError(0);authUser.value=null}
export async function authConfiguration(){ensureConfigured();try{const r=await fetch(supabaseUrl+'/auth/v1/settings',{headers:{apikey:supabaseKey},signal:AbortSignal.timeout(10000)});if(!r.ok)throw new Error();const settings=await r.json();return{googleEnabled:settings.external?.google===true}}catch{throw new AuthError(0)}}
export async function signInGoogle(destination?:string|null){ensureConfigured();const{error}=await supabase.auth.signInWithOAuth({provider:'google',options:{redirectTo:callbackUrl(destination),queryParams:{prompt:'select_account'}}});if(error)throw new AuthError(error.status||400)}
export async function requestPasswordReset(email:string,destination?:string|null){const{error}=await supabase.auth.resetPasswordForEmail(email.trim(),{redirectTo:callbackUrl(destination,true)});if(error)throw new AuthError(error.status||400)}
export async function changePassword(password:string){const{error}=await supabase.auth.updateUser({password});if(error)throw new AuthError(error.status||400)}
export async function adminStatus(){const user=await refreshSession();if(!user)throw new AuthError(401);if(!user.isAdmin)throw new AuthError(403);return{message:'Accès administrateur autorisé.'}}
if(configured) supabase.auth.onAuthStateChange((event)=>{if(event==='SIGNED_OUT')authUser.value=null;else if(event==='SIGNED_IN'||event==='TOKEN_REFRESHED')setTimeout(()=>{void refreshSession().catch(()=>{})},0)})
