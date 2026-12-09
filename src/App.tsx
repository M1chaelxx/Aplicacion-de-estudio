import { useEffect, useState } from 'react'
import { useApp } from './store/useApp'
import Sidebar from './components/Sidebar'
import Toolbar from './components/Toolbar'
import PageView from './components/PageView'
import { Page } from './types'
import { insertBlock } from './lib/insert'
import FiguresPalette from './components/FiguresPalette'

export default function App() {
  const s = useApp()
  const [side, setSide] = useState(true)
  const [figs, setFigs] = useState(false)
  useEffect(() => { s.init() }, [])
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement
      const typing = t.isContentEditable || /INPUT|TEXTAREA|SELECT|MATH-FIELD/.test(t.tagName)
      const st = useApp.getState()
      const mod = e.ctrlKey || e.metaKey
      if (mod && e.key.toLowerCase() === 'z' && !typing) { e.preventDefault(); e.shiftKey ? st.redo() : st.undo(); return }
      if (mod && e.key.toLowerCase() === 'y' && !typing) { e.preventDefault(); st.redo(); return }
      if (mod && e.key.toLowerCase() === 'k') { e.preventDefault(); setSide(true); setTimeout(() => document.getElementById('search-box')?.focus(), 50); return }
      if (mod && e.key.toLowerCase() === 's') { e.preventDefault(); return }
      if (typing || mod) return
      const k = e.key.toLowerCase()
      const map: Record<string, any> = { v: 'select', p: 'pen', h: 'hl', e: 'eraser', l: 'laser' }
      if (k === 't') { e.preventDefault(); insertBlock('text'); return }
      if (k === 'f') { e.preventDefault(); insertBlock('formula'); return }
      if (k === 'g') { e.preventDefault(); insertBlock('graph'); return }
      if (k === 'c') { st.setClassMode(true); return }
      if (map[k]) st.setTool(map[k])
      else if (e.key === 'Delete' || e.key === 'Backspace') { if (st.selectedId) { e.preventDefault(); st.deleteBlock(st.selectedId) } }
      else if (e.key === 'Escape') { st.select(null); if (st.classMode) st.setClassMode(false) }
    }
    window.addEventListener('keydown', key); return () => window.removeEventListener('keydown', key)
  }, [])

  if (!s.ready) return <div style={{ padding: 30 }}>Cargando…</div>
  return (
    <div className={'app' + (side ? '' : ' no-side') + (s.classMode ? ' class-mode' : '')}>
      <Sidebar />
      <Toolbar onFigures={() => setFigs(true)} onExport={() => {}} onSettings={() => {}} onShare={() => {}} onToggleSide={() => setSide(!side)} sync={null} />
      <main className="main">
        {s.page ? <>
          <PageTabs />
          <PageView key={s.page.id} page={s.page as Page} />
        </> : <div style={{ margin: 'auto', textAlign: 'center', color: 'var(--muted)', padding: 30 }}>
          <h2>Apuntes de Matemática y Física</h2>
          <p>Creá una materia en el panel izquierdo, agregale una unidad y un apunte para empezar.</p>
        </div>}
      </main>
      {figs && <FiguresPalette onClose={() => setFigs(false)} />}
    </div>
  )
}

function PageTabs() {
  const { notes, noteId, pageId, openPage, addPage, removePage } = useApp()
  const n = notes.find(x => x.id === noteId); if (!n) return null
  return (
    <div className="pagebar">
      {n.pageIds.map((id, i) => <button key={id} className={'tab' + (id === pageId ? ' active' : '')} onClick={() => openPage(id)}>Pág. {i + 1}</button>)}
      <button className="tab" onClick={addPage} title="Nueva página">＋</button>
      {n.pageIds.length > 1 && <button className="tab" onClick={() => confirm('¿Eliminar esta página?') && removePage(pageId!)} title="Eliminar página actual">🗑</button>}
    </div>
  )
}
