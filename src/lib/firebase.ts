// Firebase se carga bajo demanda: si no hay configuración, la app funciona 100 % local.
import type { FirebaseApp } from 'firebase/app'
import type { Auth } from 'firebase/auth'
import type { Firestore } from 'firebase/firestore'

export interface FbConfig { apiKey: string; authDomain: string; projectId: string; appId: string; storageBucket?: string; messagingSenderId?: string }

const ok = (c: any): c is FbConfig => !!c && typeof c.apiKey === 'string' && c.apiKey.length > 10 && !!c.projectId && !!c.authDomain && !!c.appId

export async function loadConfig(): Promise<FbConfig | null> {
  // 1) variables de entorno de compilación, 2) archivo /firebase-config.json (editable sin recompilar), 3) pegado en Ajustes
  const env = (import.meta as any).env
  if (env?.VITE_FIREBASE_API_KEY) {
    const c = { apiKey: env.VITE_FIREBASE_API_KEY, authDomain: env.VITE_FIREBASE_AUTH_DOMAIN, projectId: env.VITE_FIREBASE_PROJECT_ID, appId: env.VITE_FIREBASE_APP_ID }
    if (ok(c)) return c
  }
  try {
    const r = await fetch('/firebase-config.json', { cache: 'no-cache' })
    if (r.ok) { const c = await r.json(); if (ok(c)) return c }
  } catch { /* sin red o sin archivo */ }
  try { const c = JSON.parse(localStorage.getItem('firebaseConfig') || 'null'); if (ok(c)) return c } catch { /* nada */ }
  return null
}

export function parseConfigText(text: string): FbConfig | null {
  // acepta JSON o el bloque "const firebaseConfig = { ... }" de la consola de Firebase
  const m = text.match(/\{[\s\S]*\}/); if (!m) return null
  const body = m[0].replace(/(\w+)\s*:/g, '"$1":').replace(/'/g, '"').replace(/,\s*}/g, '}')
  try { const c = JSON.parse(body); return ok(c) ? c : null } catch { return null }
}

let cache: { app: FirebaseApp; auth: Auth; db: Firestore } | null = null
export async function getFb() {
  if (cache) return cache
  const cfg = await loadConfig(); if (!cfg) return null
  const [{ initializeApp }, { getAuth }, { getFirestore }] = await Promise.all([import('firebase/app'), import('firebase/auth'), import('firebase/firestore')])
  const app = initializeApp(cfg)
  cache = { app, auth: getAuth(app), db: getFirestore(app) }
  return cache
}
