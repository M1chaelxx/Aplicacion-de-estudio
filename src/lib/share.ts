import { getFb } from './firebase'
import { getCode } from './sync'
import { encodePage, decodePage } from './sync'
import { dbGet, dbPut } from './db'
import type { Note, Page, ImageRec } from '../types'

const token = () => Array.from(crypto.getRandomValues(new Uint8Array(15)), b => 'abcdefghijkmnpqrstuvwxyz23456789'[b % 32]).join('')

export const shareUrl = (t: string) => `${location.origin}/#/s/${t}`

export async function publishShare(note: Note, author: string): Promise<string> {
  const fb = await getFb(); const code = getCode()
  if (!fb || !fb.auth.currentUser || !code) throw new Error('Primero vinculá la sincronización (Ajustes › Código de sincronización).')
  const { doc, setDoc, collection, getDocs, deleteDoc } = await import('firebase/firestore')
  const t = note.shareToken || token()
  await setDoc(doc(fb.db, 'shares', t), { ownerCode: code, title: note.title, author, pageIds: note.pageIds, updatedAt: Date.now() })
  // páginas
  const imgIds = new Set<string>()
  for (const pid of note.pageIds) {
    const p = await dbGet<Page>('pages', pid); if (!p) continue
    p.blocks.forEach(b => { if (b.type === 'image' && b.data?.imgId) imgIds.add(b.data.imgId) })
    await setDoc(doc(fb.db, 'shares', t, 'pages', pid), { ...(await encodePage(p)).doc, ownerCode: code })
  }
  for (const id of imgIds) { const im = await dbGet<ImageRec>('images', id); if (im) await setDoc(doc(fb.db, 'shares', t, 'images', id), { ...im, ownerCode: code }) }
  // limpiar páginas que ya no están
  const old = await getDocs(collection(fb.db, 'shares', t, 'pages'))
  for (const d of old.docs) if (!note.pageIds.includes(d.id)) await deleteDoc(d.ref)
  if (!note.shareToken) await dbPut('notes', { ...note, shareToken: t, updatedAt: Date.now() })
  return t
}

export async function revokeShare(note: Note) {
  const fb = await getFb(); if (!fb || !note.shareToken) return
  const { doc, collection, getDocs, deleteDoc } = await import('firebase/firestore')
  for (const sub of ['pages', 'images']) { const s = await getDocs(collection(fb.db, 'shares', note.shareToken, sub)); for (const d of s.docs) await deleteDoc(d.ref) }
  await deleteDoc(doc(fb.db, 'shares', note.shareToken))
  await dbPut('notes', { ...note, shareToken: undefined, updatedAt: Date.now() })
}

export async function loadShare(t: string) {
  const fb = await getFb(); if (!fb) throw new Error('Esta página todavía no tiene Firebase configurado.')
  const { doc, getDoc, collection, getDocs } = await import('firebase/firestore')
  const head = await getDoc(doc(fb.db, 'shares', t))
  if (!head.exists()) throw new Error('El enlace no existe o dejó de estar compartido.')
  const h: any = head.data()
  const pages: Page[] = []
  for (const pid of h.pageIds as string[]) { const d = await getDoc(doc(fb.db, 'shares', t, 'pages', pid)); if (d.exists()) pages.push(await decodePage(d.data())) }
  const imgs = await getDocs(collection(fb.db, 'shares', t, 'images'))
  return { title: h.title as string, author: (h.author || '') as string, pages, images: imgs.docs.map(d => d.data() as ImageRec) }
}
