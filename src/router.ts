import { createRouter, createWebHashHistory } from 'vue-router'
import Accueil from './views/AccueilView.vue'
import Enquete from './views/EnqueteView.vue'
import EtapeView from './views/EtapeView.vue'
import Fresque from './views/FresqueView.vue'
import QrEntry from './views/QrEntryView.vue'
import { refreshSession } from './services/auth'

export const router = createRouter({
  // Historique « hash » : fonctionne aussi en fichier unique, sans configuration serveur.
  history: createWebHashHistory(),
  routes: [
    { path: '/connexion', name: 'connexion', component: () => import('./views/ConnexionView.vue'), meta: { authLayout: true } },
    { path: '/profil', alias: '/compte', name: 'compte', component: () => import('./views/CompteView.vue'), meta: { authLayout: true, requiresAuth: true } },
    { path: '/admin', name: 'admin', component: () => import('./views/AdminView.vue'), meta: { authLayout: true, requiresAuth: true, requiresAdmin: true } },
    { path: '/', name: 'accueil', component: Accueil },
    { path: '/enquete/:id', name: 'enquete', component: Enquete, meta: { requiresAuth: true }, props: (r) => ({ id: Number(r.params.id) }) },
    { path: '/enquete/:id/etape/:ordre', name: 'etape', component: EtapeView, meta: { requiresAuth: true }, props: (r) => ({ id: Number(r.params.id), ordre: Number(r.params.ordre) }) },
    { path: '/enquete/:id/fresque', name: 'fresque', component: Fresque, meta: { requiresAuth: true }, props: (r) => ({ id: Number(r.params.id) }) },
    // URL encodée dans les QR codes posés sur place (cf. dossier v1.1, p. 16).
    { path: '/e/:etapeId', name: 'qr', component: QrEntry, meta: { requiresAuth: true }, props: (r) => ({ etapeId: Number(r.params.etapeId) }) },
  ],
  scrollBehavior: () => ({ top: 0 }),
})

router.beforeEach(async (to) => {
  if (!to.meta.requiresAuth) return true
  try {
    const user = await refreshSession()
    if (!user) return { name: 'connexion', query: { redirect: to.fullPath } }
    if (to.meta.requiresAdmin && !user.isAdmin) return { name: 'compte', query: { acces: 'refuse' } }
  } catch { return { name: 'connexion', query: { erreur: 'service', redirect: to.fullPath } } }
})

router.afterEach((to) => {
  if (to.meta.authLayout) requestAnimationFrame(() => {
    document.getElementById('auth-main')?.focus({ preventScroll: true })
    document.querySelector('.auth-shell')?.scrollTo({ top: 0 })
  })
})
