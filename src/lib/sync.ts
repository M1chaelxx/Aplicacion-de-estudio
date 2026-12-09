import { dbAll, dbPut, dbGet, dirtyList, dirtyClear, dirtyMark, metaGet, metaSet, Col } from './db'
import { getFb } from './firebase'
import { packInk, unpackInk } from './ink'
import { cacheImage } from '../components/blocks/ImageBlock'
import { useApp } from '../store/useApp'
import type { Page, Subject, Unit, Note, ImageRec, Stroke } from '../types'

export type SyncStatus = 'checking' | 'noconfig' | 'nocode' | 'idle' | 'syncing' | 'offline' | 'error'
export interface SyncInfo { status: SyncStatus; code?: string; msg?: string; pending: number }

let info: SyncInfo = { status: 'checking', pending: 0 }
const listeners = new Set<(i: SyncInfo) => void>()
const set = (p: Partial<SyncInfo>) => { info = { ...info, ...p }; listeners.forEach(l => l(info)) }
export const getSync = () => info
export const onSync = (l: (i: SyncInfo) => void) => { listeners.add(l); l(info); return () => { listeners.delete(l) } }

const MAX_DOC = 900_000 // bytes (el límite de Firestore es 1 MiB)
const bytes = (o: unknown) => new TextEncoder().encode(JSON.stringify(o)).length

// ---------- codificación página <-> documento ----------
export async function encodePage(p: Page): Promise<{ doc: any; tooBig?: boolean }> {
  const base = { id: p.id, noteId: p.noteId, background: p.background, size: p.size ?? 'continua', width: p.width ?? 1100, height: p.height, text: p.text.slice(0, 3000), updatedAt: p.updatedAt, deleted: !!p.deleted, blocksJson: JSON.stringify(p.blocks) }
  for (const tol of [0.5, 1.2, 2.5, 5]) {
    const doc = { ...base, inkZ: await packInk(p.ink, tol) }
    if (bytes(doc) < MAX_DOC) return { doc }
  }
  return { doc: { ...base, inkZ: '' }, tooBig: true }
}
export async function decodePage(d: any): Promise<Page> {
  return { id: d.id, noteId: d.noteId, background: d.background, size: d.size, width: d.width, height: d.height, text: d.text || '', updatedAt: d.updatedAt, deleted: !!d.deleted,
    blocks: JSON.parse(d.blocksJson || '[]'), ink: (await unpackInk(d.inkZ || '').catch(() => [])) as Stroke[] }
}
const clean = (o: any) => JSON.parse(JSON.stringify(o))

let timer: any = null, running = false, unsub: (() => void)[] = []

const CODE_KEY = 'syncCode'
export const normCode = (c: string) => c.toLowerCase().replace(/[^a-z0-9]/g, '')
export const fmtCode = (c: string) => c.match(/.{1,5}/g)?.join('-') ?? c
export const getCode = () => localStorage.getItem(CODE_KEY) || ''
export const newCode = () => Array.from(crypto.getRandomValues(new Uint8Array(20)), b => 'abcdefghijkmnpqrstuvwxyz23456789'[b % 32]).join('')

async function pushAll() {
  const fb = await getFb(); const code = getCode()
  if (!fb || !fb.auth.currentUser || !code) return
  if (!navigator.onLine) { set({ status: 'offline' }); return }
  if (running) return
  running = true
  try {
    const { doc, setDoc } = await import('firebase/firestore')
    const keys = await dirtyList()
    set({ status: keys.length ? 'syncing' : 'idle', pending: keys.length })
    let n = keys.length
    for (const k of keys) {
      const [col, id] = k.split('/') as [Col, string]
      const rec: any = await dbGet(col, id)
      if (!rec) { await dirtyClear(k); n--; continue }
      let data: any
      if (col === 'pages') { const e = await encodePage(rec); data = e.doc; if (e.tooBig) set({ msg: 'Una página es demasiado grande para la nube (más de 1 MiB); se guarda solo en este equipo.' }) }
      else data = clean(rec)
      await Promise.race([setDoc(doc(fb.db, 'spaces', code, col, id), data), new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 20000))])
      const again: any = await dbGet(col, id)
      if (again && again.updatedAt === rec.updatedAt) await dirtyClear(k)
      n--; set({ pending: n })
    }
    set({ status: 'idle', pending: (await dirtyList()).length, msg: undefined })
  } catch (e: any) {
    set({ status: navigator.onLine ? 'error' : 'offline', msg: e?.message })
  } finally { running = false }
}

export const schedulePush = () => { clearTimeout(timer); timer = setTimeout(pushAll, 1500) }

let reloadT: any = null
const scheduleReload = () => { clearTimeout(reloadT); reloadT = setTimeout(() => useApp.getState().reloadFromDb(), 300) }

async function startPull(code: string) {
  const fb = await getFb(); if (!fb) return
  const { collection, query, where, onSnapshot } = await import('firebase/firestore')
  for (const col of ['subjects', 'units', 'notes', 'pages', 'images'] as Col[]) {
    const since = (await metaGet<number>(`pull:${code}:${col}`)) ?? 0
    const q = query(collection(fb.db, 'spaces', code, col), where('updatedAt', '>', since))
    unsub.push(onSnapshot(q, async snap => {
      let maxT = since, changed = false
      for (const ch of snap.docChanges()) {
        if (ch.type === 'removed') continue
        const d: any = ch.doc.data()
        maxT = Math.max(maxT, d.updatedAt || 0)
        const local: any = await dbGet(col, d.id)
        if (local && local.updatedAt >= d.updatedAt) continue
        if (col === 'pages') { if (useApp.getState().saveState === 'saving' && useApp.getState().pageId === d.id) continue; await dbPut('pages', await decodePage(d), false) }
        else { await dbPut(col, d, false); if (col === 'images') cacheImage((d as ImageRec).id, (d as ImageRec).src) }
        changed = true
      }
      if (maxT > since) await metaSet(`pull:${code}:${col}`, maxT)
      if (changed) scheduleReload()
    }, e => set({ status: 'error', msg: e.message })))
  }
}

/** (Re)inicia la sincronización con el código guardado en este equipo. */
async function startFlow() {
  unsub.forEach(f => f()); unsub = []
  const code = getCode()
  if (!code) { set({ status: 'nocode', code: '' }); return }
  set({ status: 'syncing', code })
  // primera vez en este equipo con este código: se sube todo lo local
  if (!(await metaGet(`seeded:${code}`))) {
    for (const col of ['subjects', 'units', 'notes', 'pages', 'images'] as Col[]) for (const r of await dbAll<{ id: string }>(col)) await dirtyMark(`${col}/${r.id}`)
    await metaSet(`seeded:${code}`, true)
  }
  await startPull(code)
  await pushAll()
}

export async function initSync() {
  const fb = await getFb()
  if (!fb) { set({ status: 'noconfig' }); return }
  const { onAuthStateChanged, signInAnonymously } = await import('firebase/auth')
  onAuthStateChanged(fb.auth, u => { if (u) startFlow() })
  try { if (!fb.auth.currentUser) await signInAnonymously(fb.auth) }
  catch (e: any) { set({ status: 'error', msg: e.code === 'auth/operation-not-allowed' || e.code === 'auth/admin-restricted-operation' ? 'Falta activar «Anónimo» en Firebase › Authentication › Sign-in method.' : e.message }) }
  window.addEventListener('online', () => { schedulePush() })
  window.addEventListener('offline', () => set({ status: 'offline' }))
}

/** Vincula este equipo con un código (nuevo o ingresado). */
export async function setSyncCode(code: string | null) {
  if (code) localStorage.setItem(CODE_KEY, normCode(code)); else localStorage.removeItem(CODE_KEY)
  await startFlow()
}
export const syncNow = () => pushAll()
export type { Subject, Unit, Note }
