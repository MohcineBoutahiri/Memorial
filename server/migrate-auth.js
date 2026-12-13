import { getMigrations } from 'better-auth/db/migration'
import { createAuth, openAuthDatabase } from './auth.js'

const database = openAuthDatabase()
try {
  const auth = createAuth({ database })
  const { runMigrations } = await getMigrations(auth.options)
  await runMigrations()
  console.log('Schéma d’authentification à jour.')
} finally { database.close() }
