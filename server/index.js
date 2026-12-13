import { createAuth, openAuthDatabase } from './auth.js'
import { createApp } from './app.js'

const database = openAuthDatabase()
const auth = createAuth({ database })
const app = createApp({ auth })
const port = process.env.PORT || 3000
const server = app.listen(port, () => console.log(`API prête sur http://localhost:${port}`))
function close() { server.close(() => { database.close(); process.exit(0) }) }
process.on('SIGINT', close)
process.on('SIGTERM', close)
