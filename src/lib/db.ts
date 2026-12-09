import { createStore, get, set, del, entries, getMany, keys } from 'idb-keyval'
import type { Subject, Unit, Note, Page, ImageRec } from '../types'

const stores = {
  subjects: createStore('apuntes-subjects', 'kv'),
  units: createStore('apuntes-units', 'kv'),
  notes: createStore('apuntes-notes', 'kv'),
  pages: createStore('apuntes-pages', 'kv'),
  images: createStore('apuntes-images', 'kv'),
  dirty: createStore('apuntes-dirty', 'kv'),   // cola de sincronización: "col/id" -> timestamp
  meta: createStore('apuntes-meta', 'kv'),
}
export type Col = 'subjects' | 'units' | 'notes' | 'pages' | 'images'

export const dbPut = async (col: Col, rec: { id: string; [k: string]: any }, markDirty = true) => {
  await set(rec.id, rec, stores[col])
  if (markDirty) await set(`${col}/${rec.id}`, Date.now(), stores.dirty)
}
export const dbGet = <T,>(col: Col, id: string) => get<T>(id, stores[col])
export const dbAll = async <T,>(col: Col): Promise<T[]> => (await entries(stores[col])).map(e => e[1] as T)
export const dbDelRaw = (col: Col, id: string) => del(id, stores[col])
export const dirtyList = async () => (await keys(stores.dirty)) as string[]
export const dirtyClear = (k: string) => del(k, stores.dirty)
export const dirtyMark = (k: string) => set(k, Date.now(), stores.dirty)
export const metaGet = <T,>(k: string) => get<T>(k, stores.meta)
export const metaSet = (k: string, v: unknown) => set(k, v, stores.meta)
export const dbMany = <T,>(col: Col, ids: string[]) => getMany<T>(ids, stores[col])

export type { Subject, Unit, Note, Page, ImageRec }
