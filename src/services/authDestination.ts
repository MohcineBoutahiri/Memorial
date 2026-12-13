/** Seules les destinations internes du parcours et du compte sont acceptées. */
export function safeDestination(value: unknown): string | null {
  if (typeof value !== 'string' || value.length > 2048 || /[\\\u0000-\u0020]/.test(value)) return null
  return /^\/(?:enquete\/[^/?#]+(?:\/etape\/[^/?#]+|\/fresque)?|e\/[^/?#]+|compte|profil|admin(?:\/[a-z-]+)?)(?:[?#].*)?$/.test(value) ? value : null
}
