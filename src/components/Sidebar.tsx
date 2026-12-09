import { useEffect, useMemo, useState } from 'react'
import { useApp } from '../store/useApp'
import { TEMPLATES } from '../lib/templates'
import { dbAll } from '../lib/db'
import { Page } from '../types'

export default function Sidebar() {
  const { subjects, units, notes, noteId, addSubject, addUnit, addNote, rename, remove, openNote } = useApp()
  const [open, setOpen] = useState<Record<string, boolean>>({})
  const [q, setQ] = useState('')
  const [index, setIndex] = useState<Page[]>([])
  const [tpl, setTpl] = useState('clase')
  const tog = (id: string) => setOpen(o => ({ ...o, [id]: !o[id] }))
  const ask = (msg: string, def = '') => (prompt(msg, def) || '').trim()

  useEffect(() => { if (q.trim()) dbAll<Page>('pages').then(setIndex) }, [q])
  const results = useMemo(() => {
    const t = q.trim().toLowerCase(); if (!t) return null
    const out: { note: typeof notes[0]; where: string; snippet?: string; pageId?: string }[] = []
    for (const n of notes) {
      const u = units.find(u => u.id === n.unitId), s = subjects.find(s => s.id === u?.subjectId)
      const where = `${s?.name ?? ''} › ${u?.name ?? ''}`
      if (n.title.toLowerCase().includes(t)) out.push({ note: n, where })
      else for (const pid of n.pageIds) {
        const p = index.find(p => p.id === pid)
        const i = p?.text.toLowerCase().indexOf(t) ?? -1
        if (p && i >= 0) { out.push({ note: n, where, pageId: pid, snippet: '…' + p.text.slice(Math.max(0, i - 25), i + 50) + '…' }); break }
      }
    }
    return out
  }, [q, notes, units, subjects, index])

  return (
    <aside className="sidebar">
      <h1>📚 Mis apuntes
        <button className="btn" onClick={() => { const n = ask('Nombre de la materia (ej.: Física 4°)'); if (n) { addSubject(n) } }}>＋ Materia</button>
      </h1>
      <input className="search" type="search" placeholder="🔍 Buscar apuntes… (Ctrl+K)" id="search-box" value={q} onChange={e => setQ(e.target.value)} />
      <div className="tree">
        {results ? (
          results.length ? results.map((r, i) => (
            <div key={i} className="row" onClick={() => { openNote(r.note.id, r.pageId); setQ('') }} style={{ flexDirection: 'column', alignItems: 'flex-start' }}>
              <div className="name">📝 {r.note.title}</div>
              <div className="status">{r.where}</div>
              {r.snippet && <div className="status">{r.snippet}</div>}
            </div>
          )) : <div className="hint">Sin resultados.</div>
        ) : <>
          {!subjects.length && <div className="hint">Empezá creando una materia (por ejemplo «Física»), después sus unidades o temas y los apuntes.</div>}
          {[...subjects].sort((a, b) => a.order - b.order).map(s => (
            <div key={s.id}>
              <div className="row" onClick={() => tog(s.id)}>
                <span className="dot" style={{ background: s.color }} /><span className="name">{open[s.id] ? '▾' : '▸'} {s.name}</span>
                <span className="acts">
                  <button title="Nueva unidad / tema" onClick={e => { e.stopPropagation(); const n = ask('Nombre de la unidad o tema (ej.: Unidad 1 — Cinemática)'); if (n) { addUnit(s.id, n); setOpen(o => ({ ...o, [s.id]: true })) } }}>＋</button>
                  <button title="Renombrar" onClick={e => { e.stopPropagation(); const n = ask('Nuevo nombre', s.name); if (n) rename('subject', s.id, n) }}>✎</button>
                  <button title="Eliminar" onClick={e => { e.stopPropagation(); if (confirm(`¿Eliminar la materia «${s.name}» con todo su contenido?`)) remove('subject', s.id) }}>🗑</button>
                </span>
              </div>
              {open[s.id] && units.filter(u => u.subjectId === s.id).sort((a, b) => a.order - b.order).map(u => (
                <div key={u.id}>
                  <div className="row lvl1" onClick={() => tog(u.id)}>
                    <span className="name">{open[u.id] ? '▾' : '▸'} {u.name}</span>
                    <span className="acts">
                      <button title="Nuevo apunte" onClick={e => { e.stopPropagation(); const n = ask('Título del apunte'); if (n) { addNote(u.id, n, tpl); setOpen(o => ({ ...o, [u.id]: true })) } }}>＋</button>
                      <button title="Renombrar" onClick={e => { e.stopPropagation(); const n = ask('Nuevo nombre', u.name); if (n) rename('unit', u.id, n) }}>✎</button>
                      <button title="Eliminar" onClick={e => { e.stopPropagation(); if (confirm(`¿Eliminar la unidad «${u.name}»?`)) remove('unit', u.id) }}>🗑</button>
                    </span>
                  </div>
                  {open[u.id] && notes.filter(n => n.unitId === u.id).map(n => (
                    <div key={n.id} className={'row lvl2' + (n.id === noteId ? ' active' : '')} onClick={() => openNote(n.id)}>
                      <span className="name">📝 {n.title}</span>
                      <span className="acts">
                        <button title="Renombrar" onClick={e => { e.stopPropagation(); const t = ask('Nuevo título', n.title); if (t) rename('note', n.id, t) }}>✎</button>
                        <button title="Eliminar" onClick={e => { e.stopPropagation(); if (confirm(`¿Eliminar el apunte «${n.title}»?`)) remove('note', n.id) }}>🗑</button>
                      </span>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          ))}
        </>}
      </div>
      <div style={{ padding: 10, borderTop: '1px solid var(--line)' }}>
        <div className="status" style={{ marginBottom: 4 }}>Plantilla para apuntes nuevos</div>
        <select value={tpl} onChange={e => setTpl(e.target.value)} style={{ width: '100%' }}>
          {TEMPLATES.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
        </select>
      </div>
    </aside>
  )
}
