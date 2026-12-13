import test from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { randomBytes } from 'node:crypto'
import { getMigrations } from 'better-auth/db/migration'
import { verifyPassword } from 'better-auth/crypto'
import { createAuth, openAuthDatabase } from './auth.js'
import { createApp } from './app.js'

async function fixture(t, extra = {}) {
  let app
  const server = createServer((req, res) => app(req, res))
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  const base = `http://127.0.0.1:${server.address().port}`
  const database = openAuthDatabase(':memory:')
  t.after(async () => { server.closeAllConnections(); await new Promise((resolve) => server.close(resolve)); database.close() })
  const env = { BETTER_AUTH_URL: base, FRONTEND_URL: base, BETTER_AUTH_SECRET: randomBytes(32).toString('hex'), ...extra }
  const auth = createAuth({ database, env })
  await (await getMigrations(auth.options)).runMigrations()
  app = createApp({ auth, env })
  const call = (path, body, cookie, origin = base) => fetch(base + path, {
    ...(body === undefined ? {} : { method: 'POST', body: JSON.stringify(body) }),
    headers: { Origin: origin, 'Content-Type': 'application/json', ...(cookie ? { Cookie: cookie } : {}) }, redirect: 'manual',
  })
  const cookieOf = (res) => res.headers.getSetCookie().map((c) => c.split(';')[0]).join('; ')
  return { database, auth, call, cookieOf, base }
}
const account = { name: 'Équipe historique', email: 'equipe@example.test', password: 'Une phrase de passe pour les essais 2026' }

test('Compte e-mail : hachage, session, permissions, protection des champs et déconnexion', async (t) => {
  const { call, database, cookieOf } = await fixture(t)
  assert.equal((await call('/api/admin/status')).status, 401)
  assert.equal((await call('/api/me')).status, 401)
  const created = await call('/api/auth/sign-up/email', { ...account, isAdmin: true, createdAt: '1900-01-01' })
  assert.equal(created.status, 200, await created.clone().text())
  const user = (await created.json()).user
  assert.equal(user.isAdmin, false)
  assert.ok(Math.abs(Date.now() - new Date(user.createdAt).getTime()) < 60_000)
  const stored = database.prepare('SELECT password FROM account WHERE providerId = ?').get('credential')
  assert.notEqual(stored.password, account.password)
  assert.equal(await verifyPassword({ hash: stored.password, password: account.password }), true)
  const cookie = cookieOf(created)
  assert.match(created.headers.get('set-cookie'), /httponly/i)
  assert.match(created.headers.get('set-cookie'), /samesite=lax/i)
  assert.equal((await call('/api/me', undefined, cookie)).status, 200)
  assert.equal((await call('/api/admin/status', undefined, cookie)).status, 403)
  const forged = await call('/api/auth/update-user', { isAdmin: true }, cookie)
  assert.ok([200, 400].includes(forged.status))
  assert.equal(database.prepare('SELECT isAdmin FROM user WHERE id = ?').get(user.id).isAdmin, 0)
  database.prepare('UPDATE user SET isAdmin = 1 WHERE id = ?').run(user.id)
  const admin = await call('/api/admin/status', undefined, cookie)
  assert.equal(admin.status, 200)
  assert.equal((await admin.json()).user.isAdmin, true)
  database.prepare('UPDATE user SET isAdmin = 0 WHERE id = ?').run(user.id)
  assert.equal((await call('/api/admin/status', undefined, cookie)).status, 403)
  assert.equal((await call('/api/auth/sign-out', {}, cookie)).status, 200)
  assert.equal((await call('/api/me', undefined, cookie)).status, 401)
  assert.equal((await call('/api/admin/status', undefined, cookie)).status, 401)
  const login = await call('/api/auth/sign-in/email', { email: account.email, password: account.password })
  assert.equal(login.status, 200)
  assert.equal((await call('/api/me', undefined, cookieOf(login))).status, 200)
})

test('Identifiants erronés, mot de passe court, origine étrangère et redirection externe refusés', async (t) => {
  const { call, cookieOf } = await fixture(t)
  assert.equal((await call('/api/auth/sign-up/email', { ...account, password: 'court' })).status, 400)
  const created = await call('/api/auth/sign-up/email', account)
  assert.equal(created.status, 200)
  const bad = await call('/api/auth/sign-in/email', { email: account.email, password: 'mauvais mot de passe' })
  assert.equal(bad.status, 401)
  const unknown = await call('/api/auth/sign-in/email', { email: 'inconnu@example.test', password: account.password })
  assert.equal(unknown.status, 401)
  assert.equal((await bad.json()).code, (await unknown.json()).code)
  assert.equal((await call('/api/auth/sign-out', {}, cookieOf(created), 'https://externe.example')).status, 403)
  const redirect = await call('/api/auth/sign-in/email', { email: account.email, password: account.password, callbackURL: 'https://externe.example/' })
  assert.equal(redirect.status, 403)
})

test('Session expirée ou falsifiée refusée ; routes visiteur toujours publiques', async (t) => {
  const { call, database, cookieOf } = await fixture(t)
  const created = await call('/api/auth/sign-up/email', account)
  const cookie = cookieOf(created)
  database.exec('UPDATE session SET expiresAt = 0')
  assert.equal((await call('/api/me', undefined, cookie)).status, 401)
  assert.equal((await call('/api/admin/status', undefined, 'better-auth.session_token=faux')).status, 401)
  assert.equal((await call('/api/enquetes/1')).status, 200)
  assert.equal((await call('/api/etapes/101')).status, 200)
  assert.equal((await call('/api/enquetes/999')).status, 404)
  assert.equal((await call('/api/etapes/999')).status, 404)
  assert.equal((await (await call('/api/lieux')).json()).length, 5)
})

test('Google : configuration facultative et lancement OAuth avec état ; callback invalide refusé', async (t) => {
  const { call, base } = await fixture(t, { GOOGLE_CLIENT_ID: 'test-client-id', GOOGLE_CLIENT_SECRET: 'test-client-secret' })
  assert.equal((await (await call('/api/auth/config')).json()).googleEnabled, true)
  const start = await call('/api/auth/sign-in/social', { provider: 'google', callbackURL: base + '/#/compte' })
  assert.equal(start.status, 200)
  const url = new URL((await start.json()).url)
  assert.equal(url.origin, 'https://accounts.google.com')
  assert.equal(url.searchParams.get('redirect_uri'), base + '/api/auth/callback/google')
  assert.ok(url.searchParams.get('state'))
  assert.ok(url.searchParams.get('code_challenge'))
  const callback = await call('/api/auth/callback/google?code=invalide&state=invalide')
  assert.ok([302, 400, 401].includes(callback.status))
  assert.equal((await call('/api/me')).status, 401)
})

test('Google désactivé sans secrets ; limitation des tentatives active', async (t) => {
  const { call } = await fixture(t)
  assert.equal((await (await call('/api/auth/config')).json()).googleEnabled, false)
  assert.notEqual((await call('/api/auth/sign-in/social', { provider: 'google' })).status, 200)
  const statuses = []
  for (let i = 0; i < 12; i++) statuses.push((await call('/api/auth/sign-in/email', { email: 'absent@example.test', password: 'mot de passe invalide' })).status)
  assert.ok(statuses.includes(429), JSON.stringify(statuses))
})

test('Configuration serveur : secret requis et HTTPS en production', () => {
  assert.throws(() => createAuth({ env: {} }), /BETTER_AUTH_SECRET/)
  assert.throws(() => createAuth({ env: { BETTER_AUTH_SECRET: 'a'.repeat(32), NODE_ENV: 'production' } }), /HTTPS/)
})

test('Profil : prénom et nom conservés, complétion d’un ancien compte sans élévation de droits', async (t) => {
  const { call, cookieOf, database } = await fixture(t)
  const created = await call('/api/auth/sign-up/email', account)
  const cookie = cookieOf(created)
  const old = (await (await call('/api/me', undefined, cookie)).json()).user
  assert.equal(old.firstName, '')
  assert.equal(old.lastName, '')
  const update = await call('/api/auth/update-user', { firstName: 'Camille', lastName: 'Martin', name: 'Camille Martin' }, cookie)
  assert.equal(update.status, 200)
  const profile = (await (await call('/api/me', undefined, cookie)).json()).user
  assert.equal(profile.firstName, 'Camille')
  assert.equal(profile.lastName, 'Martin')
  assert.equal(profile.email, account.email)
  assert.equal(profile.createdAt, old.createdAt)
  assert.equal(profile.isAdmin, false)
  const row = database.prepare('SELECT firstName, lastName FROM user WHERE id = ?').get(profile.id)
  assert.equal(row.firstName, 'Camille')
  assert.equal(row.lastName, 'Martin')
  const newAccount = await call('/api/auth/sign-up/email', { ...account, email: 'nouveau@example.test', firstName: 'Léa', lastName: 'Durand' })
  assert.equal(newAccount.status, 200)
  const newUser = (await newAccount.json()).user
  assert.equal(newUser.firstName, 'Léa')
  assert.equal(newUser.lastName, 'Durand')
})
