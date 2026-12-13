import { createApp } from 'vue'
import { createPinia } from 'pinia'
import 'leaflet/dist/leaflet.css'
import './assets/main.css'
import App from './App.vue'
import { initializeAuth } from './services/auth'

// Le routeur doit lire le fragment reconstruit après le callback PKCE.
initializeAuth().catch(() => {}).finally(async () => {
  const { router } = await import('./router')
  createApp(App).use(createPinia()).use(router).mount('#app')
})
