import { reactive, watch } from 'vue'
import pilot from '../data/enquete-pilote.json'
import type { Archive, Indice } from '../types'

export const screens = [
  ['accueil', 'Découvrir'], ['connexion', 'Connexion'], ['experience', 'L’expérience 3D'],
] as const
export const path = (screen: string) => `/maquette/${screen}`
export const experiencePath = '/maquette/experience'
export const asset = (file: string) => /^https?:\/\//i.test(file) ? file : `${import.meta.env.BASE_URL}${file}`
export const steps = pilot.etapes.map(e => ({
  id: e.id, order: e.ordre, title: e.titre, instruction: e.consigne, place: e.lieu.nom,
  document: e.documents[0]! as Archive & {src:string}, x: e.lieu.plan.x, y: e.lieu.plan.y,
  question: e.question, indices: e.indices as Indice[], documents: e.documents as Archive[],
}))
const key = 'memorial:visitor-mockup:v1'
export const demo = reactive({ saved: [] as number[], visited: [] as number[], answers: {} as Record<number, string>, notes: {} as Record<number, string>, note: '', firstName: 'Camille', lastName: '', connected: false })
try {
  const value = JSON.parse(localStorage.getItem(key) || '{}')
  for (const field of ['saved', 'visited'] as const) if (Array.isArray(value[field])) demo[field] = [...new Set<number>(value[field].filter((id: unknown) => steps.some(s => s.id === id)))]
  for (const field of ['note', 'firstName', 'lastName'] as const) if (typeof value[field] === 'string') demo[field] = value[field].slice(0, 4000)
  for (const field of ['answers', 'notes'] as const) if (value[field] && typeof value[field] === 'object' && !Array.isArray(value[field])) for (const step of steps) {
    const raw = value[field][step.id]
    if (typeof raw === 'string') demo[field][step.id] = raw.slice(0, field === 'notes' ? 4000 : 80)
  }
} catch { /* Une maquette vierge reste utilisable sans stockage. */ }
export const storageState = reactive({ error: false })
watch(demo, () => {
  try { const { connected: _, ...local } = demo; localStorage.setItem(key, JSON.stringify(local)); storageState.error = false }
  catch { storageState.error = true }
})
export function saveDocument(id: number) { if (!demo.saved.includes(id)) demo.saved.push(id) }
export function visit(id: number) { if (!demo.visited.includes(id)) demo.visited.push(id) }
