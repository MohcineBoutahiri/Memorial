import { openAuthDatabase } from './auth.js'

const email = process.argv[2]?.trim().toLowerCase()
const revoke = process.argv[3] === '--revoke'
if (!email || !email.includes('@') || (process.argv[3] && !revoke) || process.argv.length > 4) {
  console.error('Usage : npm run auth:admin -- adresse@exemple.fr [--revoke]')
  process.exitCode = 1
} else {
  const database = openAuthDatabase()
  try {
    const user = database.prepare('SELECT id FROM user WHERE email = ?').get(email)
    if (!user) throw new Error('Compte introuvable : créez-le avant de modifier ses permissions.')
    database.exec('BEGIN')
    try {
      database.prepare('UPDATE user SET isAdmin = ? WHERE id = ?').run(revoke ? 0 : 1, user.id)
      database.prepare('DELETE FROM session WHERE userId = ?').run(user.id)
      database.exec('COMMIT')
    } catch (error) { database.exec('ROLLBACK'); throw error }
    console.log(revoke ? 'Droit administrateur retiré ; sessions révoquées.' : 'Droit administrateur attribué ; reconnectez-vous.')
  } finally { database.close() }
}
