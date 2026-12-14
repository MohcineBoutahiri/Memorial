import { createRouter, createWebHashHistory } from 'vue-router'
import Accueil from './views/AccueilView.vue'
import Enquete from './views/EnqueteView.vue'
import EtapeView from './views/EtapeView.vue'
import Fresque from './views/FresqueView.vue'
import QrEntry from './views/QrEntryView.vue'
import { refreshSession } from './services/auth'
import { demo } from './visitor-mockup/model'

export const router = createRouter({
  // Historique « hash » : fonctionne aussi en fichier unique, sans configuration serveur.
  history: createWebHashHistory(),
  routes: [
    { path: '/maquette/experience', name: 'maquette-experience', component: () => import('./views/VisitorExperienceView.vue'), meta: { visitorMockup: true } },
    { path: '/maquette/e/:id', name: 'maquette-qr', redirect: to => ({ path: '/maquette/connexion', query: { redirect: `/maquette/experience?step=${to.params.id}` } }) },
    { path: '/maquette/depart', redirect: '/maquette/experience' },
    { path: '/maquette/etape', redirect: to => ({ path: '/maquette/experience', query: { step: to.query.id || '101' } }) },
    { path: '/maquette/fresque', redirect: '/maquette/experience' },
    { path: '/maquette/carnet', redirect: '/maquette/experience?modal=carnet' },
    { path: '/maquette/profil', redirect: '/maquette/experience?modal=profil' },
    { path: '/maquette/:screen?', name: 'maquette-visiteur', component: () => import('./views/VisitorMockupView.vue'), meta: { visitorMockup: true } },
    { path: '/connexion', name: 'connexion', component: () => import('./views/ConnexionView.vue'), meta: { authLayout: true } },
    { path: '/mot-de-passe', component: () => import('./views/PasswordView.vue'), meta: { authLayout: true } },
    { path: '/profil', alias: '/compte', name: 'compte', component: () => import('./views/CompteView.vue'), meta: { authLayout: true, requiresAuth: true } },
    { path: '/admin/:section?', name: 'admin', component: () => import('./views/AdminView.vue'), meta: { adminLayout: true, requiresAuth: true, requiresAdmin: true } },
    { path: '/', name: 'accueil', component: Accueil },
    { path: '/enquete/:id', name: 'enquete', component: Enquete, props: (r) => ({ id: Number(r.params.id) }) },
    { path: '/enquete/:id/etape/:ordre', name: 'etape', component: EtapeView, props: (r) => ({ id: Number(r.params.id), ordre: Number(r.params.ordre) }) },
    { path: '/enquete/:id/fresque', name: 'fresque', component: Fresque, props: (r) => ({ id: Number(r.params.id) }) },
    // URL encodée dans les QR codes posés sur place (cf. dossier v1.1, p. 16).
    { path: '/e/:etapeId', name: 'qr', component: QrEntry, props: (r) => ({ etapeId: String(r.params.etapeId) }) },
    { path: '/:pathMatch(.*)*', component: () => import('./views/NotFoundView.vue'), meta: { authLayout: true } },
  ],
  scrollBehavior: () => ({ top: 0 }),
})

router.beforeEach(async (to) => {
  if (to.name === 'maquette-experience' && !demo.connected) return { path: '/maquette/connexion', query: { redirect: to.fullPath } }
  if (!to.meta.requiresAuth && to.query.preview !== '1') return true
  try {
    const user = await refreshSession()
    if (!user) return { name: 'connexion', query: { redirect: to.fullPath } }
    if ((to.meta.requiresAdmin || to.query.preview === '1') && !user.isAdmin) return { name: 'compte', query: { acces: 'refuse' } }
  } catch { return { name: 'connexion', query: { erreur: 'service', redirect: to.fullPath } } }
})

router.afterEach((to) => {
  if (to.meta.authLayout) requestAnimationFrame(() => {
    document.getElementById('auth-main')?.focus({ preventScroll: true })
    document.querySelector('.auth-shell')?.scrollTo({ top: 0 })
  })
})
