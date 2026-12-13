import { betterAuth } from 'better-auth'
import { DatabaseSync } from 'node:sqlite'
import { mkdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'

export function openAuthDatabase(path = process.env.AUTH_DB_PATH || 'server/data/auth.sqlite') {
  if (path !== ':memory:') mkdirSync(dirname(resolve(path)), { recursive: true })
  const db = new DatabaseSync(path)
  db.exec('PRAGMA foreign_keys = ON; PRAGMA journal_mode = WAL;')
  return db
}

export function createAuth({ database, env = process.env }) {
  const baseURL = env.BETTER_AUTH_URL || 'http://localhost:3000'
  const frontendURL = env.FRONTEND_URL || 'http://localhost:5173'
  if (!env.BETTER_AUTH_SECRET || env.BETTER_AUTH_SECRET.length < 32) {
    throw new Error('Définissez BETTER_AUTH_SECRET (au moins 32 caractères) dans .env avant de démarrer l’authentification.')
  }
  if (env.NODE_ENV === 'production' && (!baseURL.startsWith('https://') || !frontendURL.startsWith('https://'))) {
    throw new Error('BETTER_AUTH_URL et FRONTEND_URL doivent utiliser HTTPS en production.')
  }
  if (!!env.GOOGLE_CLIENT_ID !== !!env.GOOGLE_CLIENT_SECRET) {
    throw new Error('GOOGLE_CLIENT_ID et GOOGLE_CLIENT_SECRET doivent être renseignés ensemble.')
  }
  return betterAuth({
    appName: 'Les Traces de la Mémoire',
    baseURL,
    secret: env.BETTER_AUTH_SECRET,
    database,
    trustedOrigins: [new URL(frontendURL).origin],
    advanced: {
      useSecureCookies: env.NODE_ENV === 'production',
      // Ce champ est écrasé par Express, jamais accepté depuis le client.
      ipAddress: { ipAddressHeaders: ['x-auth-client-ip'] },
    },
    emailAndPassword: { enabled: true, minPasswordLength: 12, maxPasswordLength: 128 },
    user: {
      additionalFields: {
        firstName: { type: 'string', defaultValue: '' },
        lastName: { type: 'string', defaultValue: '' },
        // Jamais accepté depuis un formulaire, un profil Google ou une requête API.
        isAdmin: { type: 'boolean', defaultValue: false, input: false },
      },
    },
    account: { accountLinking: { enabled: false } },
    session: { expiresIn: 60 * 60 * 8, cookieCache: { enabled: false } },
    rateLimit: { enabled: true, storage: 'database', window: 60, max: 30 },
    socialProviders: env.GOOGLE_CLIENT_ID ? {
      google: {
        clientId: env.GOOGLE_CLIENT_ID, clientSecret: env.GOOGLE_CLIENT_SECRET,
        mapProfileToUser: (profile) => ({ firstName: profile.given_name || '', lastName: profile.family_name || '' }),
      },
    } : {},
  })
}

export function publicUser(user) {
  return { id: user.id, name: user.name, firstName: user.firstName || '', lastName: user.lastName || '', email: user.email, isAdmin: user.isAdmin === true, createdAt: user.createdAt }
}
