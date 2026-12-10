import { useEffect, useState } from 'react'
import { useApp } from './store/useApp'
import Sidebar from './components/Sidebar'
import Toolbar from './components/Toolbar'
import PageView from './components/PageView'
import FiguresPalette from './components/FiguresPalette'
import ClassBar from './components/ClassBar'
import FormulaDock from './components/FormulaDock'
import ShareViewer from './components/ShareViewer'
import { SettingsDialog, ExportDialog, ShareDialog, SyncChip } from './components/Dialogs'
import { insertBlock } from './lib/insert'
import { initSync, schedulePush } from './lib/sync'
import { enterClass, exitClass, nextStep, prevStep } from './lib/classmode'
import { Page } from './types'

const shareToken = () => location.hash.match(/^#\/s\/([\w-]+)/)?.[1]

export default function App() {
  const [token, setToken] = useState(shareToken())
  useEffect(() => { const h = () => setToken(shareToken()); window.addEventListener('hashchange', h); return () => window.removeEventListener('hashchange', h) }, [])
  useEffect(() => { document.documentElement.dataset.theme = localStorage.getItem('theme') || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light') }, [])
  if (token) return <ShareViewerRoot token={token} />
  return <Editor />
}

function ShareViewerRoot({ token }: { token: string }) {
  useEffect(() => { useApp.getState().setTheme((localStorage.getItem('theme') as any) || 'light') }, [])
  return <ShareViewer token={token} />
}

function Editor() {
  const s = useApp()
  const [side, setSide0] = useState(() => { const v = localStorage.getItem('side'); return v ? v === '1' : window.innerWidth > 1100 })
  const setSide = (v: boolean) => { setSide0(v); localStorage.setItem('side', v ? '1' : '0') }
  const [dlg, setDlg] = useState<null | 'figs' | 'settings' | 'share' | 'pdf-page' | 'pdf-note' | 'png'>(null)

  useEffect(() => { s.init(); initSync() /* eslint-disable-next-line */ }, [])
  useEffect(() => { if (s.syncTick) schedulePush() }, [s.syncTick])
  useEffect(() => {
    const fs = () => { if (!document.fullscreenElement && useApp.getState().classMode) useApp.getState().setClassMode(false) }
    document.addEventListener('fullscreenchange', fs); return () => document.removeEventListener('fullscreenchange', fs)
  }, [])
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
      if (st.classMode) {
        if (e.key === ' ' || e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); nextStep(); return }
        if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); prevStep(); return }
      }
      const map: Record<string, any> = { v: 'select', p: 'pen', h: 'hl', e: 'eraser', l: 'laser' }
      if (!st.page) return
      if (k === 't') { e.preventDefault(); insertBlock('text'); return }
      if (k === 'f') { e.preventDefault(); insertBlock('formula'); return }
      if (k === 'g') { e.preventDefault(); insertBlock('graph'); return }
      if (k === 'c') { st.classMode ? exitClass() : enterClass(); return }
      if (map[k]) st.setTool(map[k])
      else if (e.key === 'Delete' || e.key === 'Backspace') { if (st.selectedId) { e.preventDefault(); st.deleteBlock(st.selectedId) } }
      else if (e.key === 'Escape') { st.select(null); if (st.classMode) exitClass() }
    }
    window.addEventListener('keydown', key); return () => window.removeEventListener('keydown', key)
  }, [])

  if (!s.ready) return <div style={{ padding: 30 }}>Cargando…</div>
  return (
    <div className={'app' + (side ? '' : ' no-side') + (s.classMode ? ' class-mode' : '')}>
      <Sidebar />
      <Toolbar onFigures={() => setDlg('figs')} onExport={k => setDlg(k)} onSettings={() => setDlg('settings')} onShare={() => setDlg('share')}
        onToggleSide={() => setSide(!side)} sync={<SyncChip onClick={() => setDlg('settings')} />} />
      <main className="main main-row">
        {s.page ? <>
          <div className="main-col">
            {!s.classMode && <PageTabs />}
            <PageView key={s.page.id} page={s.page as Page} />
          </div>
          {s.formulaDock && !s.classMode && <FormulaDock />}
        </> : <div style={{ margin: 'auto', textAlign: 'center', color: 'var(--muted)', padding: 30, maxWidth: 480 }}>
          <h2>Apuntes de Matemática y Física</h2>
          <p>Con crear una materia ya podés escribir: se abre un apunte listo. Las unidades o temas son opcionales.</p>
          <button className="btn primary" style={{ fontSize: 18, padding: '12px 22px' }} onClick={() => { const n = (prompt('Nombre de la materia (ej.: Física 4°)') || '').trim(); if (n) s.addSubject(n) }}>＋ Crear mi primera materia</button>
        </div>}
      </main>
      {s.classMode && <ClassBar />}
      {dlg === 'figs' && <FiguresPalette onClose={() => setDlg(null)} />}
      {dlg === 'settings' && <SettingsDialog onClose={() => setDlg(null)} />}
      {dlg === 'share' && s.noteId && <ShareDialog onClose={() => setDlg(null)} />}
      {(dlg === 'pdf-page' || dlg === 'pdf-note' || dlg === 'png') && s.noteId && <ExportDialog kind={dlg} onClose={() => setDlg(null)} />}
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
