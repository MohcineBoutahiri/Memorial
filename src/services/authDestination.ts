/** Seules les destinations internes du parcours et du compte sont acceptées. */
export function safeDestination(value: unknown): string | null {
  if (typeof value !== 'string' || value.length > 2048 || /[\\\u0000-\u0020]/.test(value)) return null
  return /^\/(?:enquete\/[^/?#]+(?:\/etape\/[^/?#]+|\/fresque)?|e\/[^/?#]+|compte|profil|admin(?:\/[a-z-]+)?)(?:[?#].*)?$/.test(value) ? value : null
}

/** Une destination QR ou une étape demandée prime sur l'accueil du rôle. */
export function afterAuthentication(isAdmin: boolean, requested: unknown): string {
  const destination = safeDestination(requested)
  if (destination?.startsWith('/e/')) return destination
  if (destination?.startsWith('/enquete/') && destination !== '/enquete/1') return destination
  if (isAdmin) return destination?.startsWith('/admin') ? destination : '/admin'
  return destination?.startsWith('/enquete/') ? destination : '/enquete/1'
}
