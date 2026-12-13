import { createClient } from '@supabase/supabase-js'
export const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || ''
export const supabaseKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || ''
export const configured = !!supabaseUrl && !!supabaseKey
export const supabase = createClient(supabaseUrl || 'https://configuration-missing.invalid', supabaseKey || 'configuration-missing', {
 auth: { flowType: 'pkce', persistSession: true, autoRefreshToken: true, detectSessionInUrl: false },
})
export function ensureConfigured() { if (!configured) throw new Error('La connexion Supabase n’est pas configurée. Consultez le guide d’installation.') }
