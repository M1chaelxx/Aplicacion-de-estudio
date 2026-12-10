import { create } from 'zustand'
import { Subject, Unit, Note, Page, Block, Stroke, Background, PageSize, PAGE_SIZES, View, uid } from '../types'
import { dbPut, dbAll, dbGet, metaGet, metaSet } from '../lib/db'
import { TEMPLATES } from '../lib/templates'

export type Tool = 'select' | 'pen' | 'hl' | 'eraser' | 'laser'
export interface PenSettings { color: string; width: number; hlColor: string; hlWidth: number; kind: string }
export interface Snapshot { blocks: Block[]; ink: Stroke[]; background: Background; height: number; width?: number; size?: PageSize }
const viewMem: Record<string, View> = {}

interface State {
  ready: boolean
  viewer: boolean            // modo solo lectura (enlace compartido): no guarda nada
  subjects: Subject[]; units: Unit[]; notes: Note[]
  noteId: string | null; pageId: string | null
  page: Page | null
  selectedId: string | null
  tool: Tool
  pen: PenSettings
  theme: 'light' | 'dark'
  author: string
  classMode: boolean
  revealed: Record<string, number>
  zoom: number
  view: View
  saveState: 'saved' | 'saving'
  past: Snapshot[]; future: Snapshot[]
  syncTick: number
  init(): Promise<void>
  // organización
  addSubject(name: string): Promise<void>
  addUnit(subjectId: string, name: string, auto?: boolean): Promise<string>
  addQuickNote(subjectId: string): Promise<void>
  formulaDock: boolean
  setFormulaDock(v: boolean): void
  addNote(unitId: string, title: string, template?: string): Promise<void>
  rename(kind: 'subject' | 'unit' | 'note', id: string, name: string): Promise<void>
  setNoteAuthor(id: string, author: string): Promise<void>
  remove(kind: 'subject' | 'unit' | 'note', id: string): Promise<void>
  openNote(id: string, pageId?: string): Promise<void>
  openPage(id: string): Promise<void>
  addPage(): Promise<void>
  removePage(id: string): Promise<void>
  // hoja
  mutate(fn: (p: Page) => Page, opts?: { history?: boolean }): void
  addBlock(b: Omit<Block, 'id' | 'z'> & { id?: string }): string
  updateBlock(id: string, patch: Partial<Block>, history?: boolean): void
  updateBlockData(id: string, data: any, history?: boolean): void
  deleteBlock(id: string): void
  duplicateBlock(id: string): void
  bringToFront(id: string): void
  addStroke(s: Stroke): void
  removeStrokes(ids: string[]): void
  setBackground(b: Background): void
  growPage(): void
  undo(): void
  redo(): void
  select(id: string | null): void
  setTool(t: Tool): void
  setPen(p: Partial<PenSettings>): void
  setTheme(t: 'light' | 'dark'): void
  setAuthor(a: string): void
  setClassMode(on: boolean): void
  reveal(id: string, n: number): void
  setZoom(z: number): void
  setView(v: Partial<View>): void
  setPageSize(size: PageSize): void
  setViewer(v: boolean): void
  reloadFromDb(): Promise<void>
  externalPage(p: Page): void
}

const now = () => Date.now()
const textOf = (blocks: Block[]) => blocks.map(b => {
  if (b.type === 'text') return (b.data.html || '').replace(/<[^>]+>/g, ' ')
  if (b.type === 'formula') return (b.data.lines || []).join(' ')
  if (b.type === 'graph') return (b.data.fns || []).map((f: any) => f.expr).join(' ')
  return ''
}).join(' ').replace(/\s+/g, ' ').trim()

let saveTimer: any = null
const snap = (p: Page): Snapshot => ({ blocks: p.blocks, ink: p.ink, background: p.background, height: p.height, width: p.width, size: p.size })

const newPage = (noteId: string, blocks: Block[] = []): Page =>
  ({ id: uid(), noteId, background: 'plain', size: 'continua', width: 1100, height: 1500, blocks, ink: [], text: textOf(blocks), updatedAt: now() })

export const useApp = create<State>((set, get) => {
  const flush = async () => {
    const p = get().page
    if (!p || get().viewer) return
    await dbPut('pages', p)
    const n = get().notes.find(n => n.id === p.noteId)
    if (n) await dbPut('notes', { ...n, updatedAt: now() })
    set({ saveState: 'saved', syncTick: get().syncTick + 1 })
  }
  const scheduleSave = () => {
    if (get().viewer) return
    set({ saveState: 'saving' })
    clearTimeout(saveTimer)
    saveTimer = setTimeout(flush, 500)
  }
  const saveEntity = async (col: 'subjects' | 'units' | 'notes', rec: any) => { await dbPut(col, rec); set({ syncTick: get().syncTick + 1 }) }
  const commit = (fn: (p: Page) => Page, history = true) => {
    const p = get().page
    if (!p) return
    const next = fn(p)
    next.updatedAt = now()
    next.text = textOf(next.blocks)
    set(history
      ? { page: next, past: [...get().past.slice(-80), snap(p)], future: [] }
      : { page: next })
    scheduleSave()
  }

  return {
    ready: false, viewer: false, subjects: [], units: [], notes: [], noteId: null, pageId: null, page: null,
    selectedId: null, tool: 'select',
    pen: { color: 'auto', width: 3, hlColor: '#ffe14d', hlWidth: 18, kind: 'lapiz' },
    theme: 'light', author: '', classMode: false, revealed: {}, zoom: 1, view: { x: 120, y: 90, z: 1 }, saveState: 'saved',
    past: [], future: [], syncTick: 0,

    async init() {
      const theme = (localStorage.getItem('theme') as any) ||
        (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')
      document.documentElement.dataset.theme = theme
      const author = localStorage.getItem('author') || ''
      const [subjects, units, notes] = await Promise.all([dbAll<Subject>('subjects'), dbAll<Unit>('units'), dbAll<Note>('notes')])
      set({ subjects: subjects.filter(x => !x.deleted), units: units.filter(x => !x.deleted), notes: notes.filter(x => !x.deleted), theme, author, ready: true })
      const last = await metaGet<string>('lastNote')
      if (last && get().notes.find(n => n.id === last)) await get().openNote(last)
    },

    async reloadFromDb() {
      const [subjects, units, notes] = await Promise.all([dbAll<Subject>('subjects'), dbAll<Unit>('units'), dbAll<Note>('notes')])
      set({ subjects: subjects.filter(x => !x.deleted), units: units.filter(x => !x.deleted), notes: notes.filter(x => !x.deleted) })
      const id = get().pageId
      if (id && get().saveState === 'saved') {
        const p = await dbGet<Page>('pages', id)
        if (p && !p.deleted && p.updatedAt > (get().page?.updatedAt ?? 0)) set({ page: p })
      }
    },
    setViewer: v => set({ viewer: v }),
    externalPage(p) { set({ page: p, pageId: p.id, past: [], future: [], selectedId: null }) },

    async addSubject(name) {
      const colors = ['#2f6fed', '#e5484d', '#30a46c', '#f5a524', '#8e4ec6', '#0ea5a5']
      const s: Subject = { id: uid(), name, color: colors[get().subjects.length % colors.length], order: get().subjects.length, updatedAt: now() }
      set({ subjects: [...get().subjects, s] }); await saveEntity('subjects', s)
      await get().addQuickNote(s.id)          // con crear la materia ya hay un apunte listo para escribir
    },
    async addUnit(subjectId, name, auto = false) {
      const u: Unit = { id: uid(), subjectId, name, ...(auto ? { auto: true } : {}), order: get().units.filter(u => u.subjectId === subjectId).length, updatedAt: now() }
      set({ units: [...get().units, u] }); await saveEntity('units', u)
      return u.id
    },
    async addQuickNote(subjectId) {
      let unit = get().units.find(u => u.subjectId === subjectId && u.auto)
      const unitId = unit ? unit.id : await get().addUnit(subjectId, 'General', true)
      const n = get().notes.filter(n => get().units.find(u => u.id === n.unitId)?.subjectId === subjectId).length + 1
      await get().addNote(unitId, `Apunte ${n}`, localStorage.getItem('tpl') || 'blank')
    },
    formulaDock: false,
    setFormulaDock: v => set({ formulaDock: v }),
    async addNote(unitId, title, template = 'blank') {
      const n: Note = { id: uid(), unitId, title, author: get().author || undefined, pageIds: [], updatedAt: now() }
      const blocks = (TEMPLATES.find(t => t.id === template) || TEMPLATES[0]).build()
      const p = newPage(n.id, blocks)
      n.pageIds = [p.id]
      await dbPut('pages', p)
      set({ notes: [...get().notes, n] }); await saveEntity('notes', n)
      await get().openNote(n.id)
    },
    async rename(kind, id, name) {
      if (kind === 'subject') { const s = get().subjects.find(x => x.id === id)!; const r = { ...s, name, updatedAt: now() }; set({ subjects: get().subjects.map(x => x.id === id ? r : x) }); await saveEntity('subjects', r) }
      if (kind === 'unit') { const s = get().units.find(x => x.id === id)!; const r = { ...s, name, updatedAt: now() }; set({ units: get().units.map(x => x.id === id ? r : x) }); await saveEntity('units', r) }
      if (kind === 'note') { const s = get().notes.find(x => x.id === id)!; const r = { ...s, title: name, updatedAt: now() }; set({ notes: get().notes.map(x => x.id === id ? r : x) }); await saveEntity('notes', r) }
    },
    async setNoteAuthor(id, author) {
      const s = get().notes.find(x => x.id === id)!; const r = { ...s, author, updatedAt: now() }
      set({ notes: get().notes.map(x => x.id === id ? r : x) }); await saveEntity('notes', r)
    },
    async remove(kind, id) {
      const t = now()
      const kill = async (col: 'subjects' | 'units' | 'notes', rec: any) => dbPut(col, { ...rec, deleted: true, updatedAt: t })
      const st = get()
      let unitIds: string[] = [], noteIds: string[] = []
      if (kind === 'subject') { unitIds = st.units.filter(u => u.subjectId === id).map(u => u.id); await kill('subjects', st.subjects.find(x => x.id === id)) }
      if (kind === 'unit') { unitIds = [id] }
      noteIds = st.notes.filter(n => unitIds.includes(n.unitId) || (kind === 'note' && n.id === id)).map(n => n.id)
      if (kind === 'unit') await kill('units', st.units.find(x => x.id === id))
      for (const uidd of unitIds) if (kind === 'subject') await kill('units', st.units.find(x => x.id === uidd))
      for (const nid of noteIds) {
        const n = st.notes.find(x => x.id === nid)!
        await kill('notes', n)
        for (const pid of n.pageIds) { const p = await dbGet<Page>('pages', pid); if (p) await dbPut('pages', { ...p, deleted: true, ink: [], blocks: [], updatedAt: t }) }
      }
      set({
        subjects: st.subjects.filter(x => !(kind === 'subject' && x.id === id)),
        units: st.units.filter(x => !(unitIds.includes(x.id))),
        notes: st.notes.filter(x => !noteIds.includes(x.id)),
        ...(st.noteId && noteIds.includes(st.noteId) ? { noteId: null, pageId: null, page: null } : {}),
        syncTick: st.syncTick + 1,
      })
    },
    async openNote(id, pageId) {
      await flush()
      const n = get().notes.find(x => x.id === id)
      if (!n) return
      const pid = pageId || n.pageIds[0]
      const p = await dbGet<Page>('pages', pid)
      set({ noteId: id, pageId: pid, page: p || newPage(id), past: [], future: [], selectedId: null, view: viewMem[pid] || { x: 120, y: 90, z: 1 } })
      metaSet('lastNote', id)
    },
    async openPage(id) {
      await flush()
      const p = await dbGet<Page>('pages', id)
      if (p) set({ pageId: id, page: p, past: [], future: [], selectedId: null, view: viewMem[id] || { x: 120, y: 90, z: 1 } })
    },
    async addPage() {
      await flush()
      const n = get().notes.find(x => x.id === get().noteId)!
      const cur = get().page
      const p = newPage(n.id); p.background = cur?.background || 'plain'
      if (cur) { p.size = cur.size || 'continua'; p.width = cur.width ?? 1100; p.height = cur.height }
      await dbPut('pages', p)
      const r = { ...n, pageIds: [...n.pageIds, p.id], updatedAt: now() }
      set({ notes: get().notes.map(x => x.id === n.id ? r : x), pageId: p.id, page: p, past: [], future: [] })
      await saveEntity('notes', r)
    },
    async removePage(id) {
      const n = get().notes.find(x => x.id === get().noteId)!
      if (n.pageIds.length <= 1) return
      const p = await dbGet<Page>('pages', id)
      if (p) await dbPut('pages', { ...p, deleted: true, ink: [], blocks: [], updatedAt: now() })
      const r = { ...n, pageIds: n.pageIds.filter(x => x !== id), updatedAt: now() }
      set({ notes: get().notes.map(x => x.id === n.id ? r : x) }); await saveEntity('notes', r)
      await get().openPage(r.pageIds[0])
    },

    mutate: (fn, o) => commit(fn, o?.history !== false),
    addBlock(b) {
      const id = b.id || uid()
      commit(p => ({ ...p, blocks: [...p.blocks, { ...b, id, z: Math.max(0, ...p.blocks.map(x => x.z)) + 1 }] }))
      set({ selectedId: id, tool: 'select' })
      return id
    },
    updateBlock: (id, patch, history = true) => commit(p => ({ ...p, blocks: p.blocks.map(b => b.id === id ? { ...b, ...patch } : b) }), history),
    updateBlockData: (id, data, history = true) => commit(p => ({ ...p, blocks: p.blocks.map(b => b.id === id ? { ...b, data: { ...b.data, ...data } } : b) }), history),
    deleteBlock(id) {
      commit(p => ({ ...p, blocks: p.blocks.filter(b => b.id !== id), ink: p.ink.filter(s => s.blockId !== id) }))
      set({ selectedId: null })
    },
    duplicateBlock(id) {
      const b = get().page?.blocks.find(x => x.id === id); if (!b) return
      const nid = uid()
      commit(p => ({
        ...p,
        blocks: [...p.blocks, { ...structuredClone(b), id: nid, x: b.x + 24, y: b.y + 24, z: b.z + 1 }],
        ink: [...p.ink, ...p.ink.filter(s => s.blockId === id).map(s => ({ ...s, id: uid(), blockId: nid }))],
      }))
      set({ selectedId: nid })
    },
    bringToFront: id => commit(p => ({ ...p, blocks: p.blocks.map(b => b.id === id ? { ...b, z: Math.max(...p.blocks.map(x => x.z)) + 1 } : b) }), false),
    addStroke: s => commit(p => ({ ...p, ink: [...p.ink, s] })),
    removeStrokes: ids => commit(p => ({ ...p, ink: p.ink.filter(s => !ids.includes(s.id)) })),
    setBackground: b => commit(p => ({ ...p, background: b })),
    growPage: () => commit(p => ({ ...p, height: p.height + 800 })),

    undo() {
      const { past, page } = get(); if (!page || !past.length) return
      const prev = past[past.length - 1]
      set({ page: { ...page, ...prev, updatedAt: now(), text: textOf(prev.blocks) }, past: past.slice(0, -1), future: [snap(page), ...get().future] })
      scheduleSave()
    },
    redo() {
      const { future, page } = get(); if (!page || !future.length) return
      const nx = future[0]
      set({ page: { ...page, ...nx, updatedAt: now(), text: textOf(nx.blocks) }, future: future.slice(1), past: [...get().past, snap(page)] })
      scheduleSave()
    },

    select: id => set({ selectedId: id }),
    setTool: t => set({ tool: t, selectedId: t === 'select' ? get().selectedId : null }),
    setPen: p => set({ pen: { ...get().pen, ...p } }),
    setTheme(t) { localStorage.setItem('theme', t); document.documentElement.dataset.theme = t; set({ theme: t }) },
    setAuthor(a) { localStorage.setItem('author', a); set({ author: a }) },
    setClassMode(on) { set({ classMode: on, revealed: {}, tool: on ? get().tool : 'select' }) },
    reveal: (id, n) => set({ revealed: { ...get().revealed, [id]: n } }),
    setZoom: z => set({ zoom: Math.min(2.5, Math.max(0.25, z)) }),
    setView(v) {
      const nv = { ...get().view, ...v }; nv.z = Math.min(4, Math.max(0.1, nv.z))
      if (get().pageId) viewMem[get().pageId!] = nv
      set({ view: nv })
    },
    setPageSize(size) {
      const d = PAGE_SIZES[size]
      commit(p => ({ ...p, size, width: d.w, height: size === 'continua' ? Math.max(d.h, p.height) : d.h }))
    },
  }
})
if (import.meta.env.DEV) (window as any).__app = useApp
