import express from 'express'
import cors from 'cors'
import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { toNodeHandler, fromNodeHeaders } from 'better-auth/node'
import { publicUser } from './auth.js'

export function createApp({ auth, env = process.env }) {
  const app = express()
  app.disable('x-powered-by')
  app.use((req, _res, next) => {
    req.headers['x-auth-client-ip'] = req.ip || req.socket.remoteAddress
    next()
  })
  const frontend = new URL(env.FRONTEND_URL || 'http://localhost:5173')
  app.use('/api', (_req, res, next) => { res.set('Cache-Control', 'no-store'); next() })
  // Les cookies ne sont autorisés que pour le front connu.
  app.use('/api/auth', cors({ origin: frontend.origin, credentials: true }))
  app.use('/api/admin', cors({ origin: frontend.origin, credentials: true }))
  app.use('/api/me', cors({ origin: frontend.origin, credentials: true }))
  app.get('/api/auth/config', (_req, res) => res.json({ googleEnabled: !!env.GOOGLE_CLIENT_ID }))
  // Express 5 : handler avant tout body parser, pour conserver le flux de requête.
  app.all('/api/auth/*splat', toNodeHandler(auth))
  app.use(express.json({ limit: '32kb' }))

  const requireSession = async (req, res, next) => {
    const session = await auth.api.getSession({ headers: fromNodeHeaders(req.headers) })
    if (!session) return res.status(401).json({ error: 'Connexion requise.' })
    req.authUser = session.user
    next()
  }
  app.get('/api/me', requireSession, (req, res) => res.json({ user: publicUser(req.authUser) }))
  app.use('/api/admin', requireSession, (req, res, next) => {
    if (req.authUser.isAdmin !== true) return res.status(403).json({ error: 'Accès réservé à l’administration.' })
    next()
  })
  app.get('/api/admin/status', (req, res) => res.json({ user: publicUser(req.authUser), message: 'Accès administrateur autorisé.' }))

  app.use(['/api/enquetes', '/api/etapes', '/api/lieux'], cors())
  const enquetes = async () => [JSON.parse(await readFile(new URL('../src/data/enquete-pilote.json', import.meta.url), 'utf8'))]
  app.get('/api/enquetes', async (_req, res) => {
    const list = (await enquetes()).filter((e) => e.statut === 'publie')
    res.json(list.map(({ id, titre, questionCentrale }) => ({ id, titre, questionCentrale })))
  })
  app.get('/api/enquetes/:id', async (req, res) => {
    const e = (await enquetes()).find((x) => x.id === Number(req.params.id) && x.statut === 'publie')
    e ? res.json(e) : res.status(404).json({ error: 'Enquête introuvable' })
  })
  app.get('/api/etapes/:id', async (req, res) => {
    for (const e of await enquetes()) {
      const etape = e.etapes.find((s) => s.id === Number(req.params.id))
      if (etape) return res.json({ enqueteId: e.id, etape })
    }
    res.status(404).json({ error: 'Étape introuvable' })
  })
  app.get('/api/lieux', async (_req, res) => {
    const lieux = (await enquetes()).flatMap((e) => e.etapes.map((s) => s.lieu).filter(Boolean))
    res.json(lieux.filter((l) => l.accessible))
  })
  app.use('/api', (_req, res) => res.status(404).json({ error: 'Route introuvable.' }))
  // Hébergement futur : administration et API sur la même origine.
  if (env.SERVE_FRONTEND === 'true') app.use(express.static(fileURLToPath(new URL('../dist/', import.meta.url))))
  app.use((err, _req, res, _next) => {
    console.error('Erreur serveur :', err.name)
    res.status(err.status === 400 ? 400 : 500).json({ error: err.status === 400 ? 'Requête invalide.' : 'Service temporairement indisponible.' })
  })
  return app
}
