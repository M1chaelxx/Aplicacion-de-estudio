import { dbAll, dbPut, dbGet, dirtyList, dirtyClear, dirtyMark, metaGet, metaSet, Col } from './db'
import { getFb } from './firebase'
import { packInk, unpackInk } from './ink'
import { cacheImage } from '../components/blocks/ImageBlock'
import { useApp } from '../store/useApp'
import type { Page, Subject, Unit, Note, ImageRec, Stroke } from '../types'

export type SyncStatus = 'checking' | 'noconfig' | 'signedout' | 'idle' | 'syncing' | 'offline' | 'error'
export interface SyncInfo { status: SyncStatus; user?: { uid: string; email: string; name: string }; msg?: string; pending: number }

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

let timer: any = null, running = false, unsub: (() => void)[] = [], uidNow = ''

async function pushAll() {
  const fb = await getFb(); const u = fb?.auth.currentUser
  if (!fb || !u) return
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
      await Promise.race([setDoc(doc(fb.db, 'users', u.uid, col, id), data), new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 20000))])
      const again: any = await dbGet(col, id)
      if (again && again.updatedAt === rec.updatedAt) await dirtyClear(k)
      n--; set({ pending: n })
    }
    set({ status: 'idle', pending: (await dirtyList()).length })
  } catch (e: any) {
    set({ status: navigator.onLine ? 'error' : 'offline', msg: e?.message })
  } finally { running = false }
}

export const schedulePush = () => { clearTimeout(timer); timer = setTimeout(pushAll, 1500) }

let reloadT: any = null
const scheduleReload = () => { clearTimeout(reloadT); reloadT = setTimeout(() => useApp.getState().reloadFromDb(), 300) }

async function startPull(uid: string) {
  const fb = await getFb(); if (!fb) return
  const { collection, query, where, onSnapshot } = await import('firebase/firestore')
  for (const col of ['subjects', 'units', 'notes', 'pages', 'images'] as Col[]) {
    const since = (await metaGet<number>(`pull:${uid}:${col}`)) ?? 0
    const q = query(collection(fb.db, 'users', uid, col), where('updatedAt', '>', since))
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
      if (maxT > since) await metaSet(`pull:${uid}:${col}`, maxT)
      if (changed) scheduleReload()
    }, e => set({ status: 'error', msg: e.message })))
  }
}

export async function initSync() {
  const fb = await getFb()
  if (!fb) { set({ status: 'noconfig' }); return }
  const { onAuthStateChanged, getRedirectResult } = await import('firebase/auth')
  getRedirectResult(fb.auth).catch(() => { /* sin redirección pendiente */ })
  onAuthStateChanged(fb.auth, async u => {
    unsub.forEach(f => f()); unsub = []
    if (!u) { uidNow = ''; set({ status: 'signedout', user: undefined }); return }
    uidNow = u.uid
    set({ status: 'syncing', user: { uid: u.uid, email: u.email || '', name: u.displayName || u.email || '' } })
    // primera vez en este equipo con esta cuenta: se sube todo lo local
    if (!(await metaGet(`seeded:${u.uid}`))) {
      for (const col of ['subjects', 'units', 'notes', 'pages', 'images'] as Col[]) for (const r of await dbAll<{ id: string }>(col)) await dirtyMark(`${col}/${r.id}`)
      await metaSet(`seeded:${u.uid}`, true)
    }
    await startPull(u.uid)
    await pushAll()
  })
  window.addEventListener('online', () => { schedulePush(); if (uidNow) set({ status: 'idle' }) })
  window.addEventListener('offline', () => set({ status: 'offline' }))
}

export async function signIn() {
  const fb = await getFb(); if (!fb) return
  const { GoogleAuthProvider, signInWithPopup, signInWithRedirect } = await import('firebase/auth')
  const prov = new GoogleAuthProvider()
  try { await signInWithPopup(fb.auth, prov) }
  catch (e: any) {
    if (['auth/popup-blocked', 'auth/operation-not-supported-in-this-environment', 'auth/cancelled-popup-request'].includes(e.code)) await signInWithRedirect(fb.auth, prov)
    else set({ status: 'error', msg: e.message })
  }
}
export async function signOutUser() { const fb = await getFb(); if (fb) { const { signOut } = await import('firebase/auth'); await signOut(fb.auth) } }
export const syncNow = () => pushAll()
export type { Subject, Unit, Note }
