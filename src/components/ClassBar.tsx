import { useApp, Tool } from '../store/useApp'
import { nextStep, prevStep, exitClass } from '../lib/classmode'

export default function ClassBar() {
  const s = useApp()
  const n = s.notes.find(x => x.id === s.noteId)
  const idx = n ? n.pageIds.indexOf(s.pageId!) : 0
  const T = (t: Tool, icon: string, title: string) => <button className={'btn icon' + (s.tool === t ? ' on' : '')} title={title} onClick={() => s.setTool(t)}>{icon}</button>
  const pen = s.tool === 'hl'
  return (
    <div className="classbar">
      {T('select', '🖱', 'Mover / seleccionar')}{T('pen', '✏️', 'Lápiz')}{T('hl', '🖍', 'Resaltador')}{T('eraser', '🧽', 'Borrador')}{T('laser', '🔴', 'Puntero láser')}
      {(s.tool === 'pen' || s.tool === 'hl') && (pen ? ['#ffe14d', '#7CFC9a', '#ff9ec7'] : ['auto', '#d92d3a', '#2f6fed', '#1f9d55']).map(c => (
        <button key={c} className={'swatch' + ((pen ? s.pen.hlColor : s.pen.color) === c ? ' on' : '')} style={{ background: c === 'auto' ? 'linear-gradient(135deg,#111 50%,#fff 50%)' : c }} onClick={() => s.setPen(pen ? { hlColor: c } : { color: c })} />
      ))}
      <button className="btn icon" title="Deshacer" disabled={!s.past.length} onClick={s.undo}>↶</button>
      <button className="btn icon" title="Rehacer" disabled={!s.future.length} onClick={s.redo}>↷</button>
      <button className="btn" title="Paso anterior (←)" onClick={prevStep}>◀ Paso</button>
      <button className="btn primary" title="Siguiente paso (Espacio o →)" onClick={nextStep}>Paso ▶</button>
      {n && n.pageIds.length > 1 && <>
        <button className="btn icon" disabled={idx <= 0} onClick={() => s.openPage(n.pageIds[idx - 1])}>‹</button>
        <span className="status" style={{ alignSelf: 'center' }}>{idx + 1}/{n.pageIds.length}</span>
        <button className="btn icon" disabled={idx >= n.pageIds.length - 1} onClick={() => s.openPage(n.pageIds[idx + 1])}>›</button>
      </>}
      <button className="btn danger" onClick={exitClass}>✕ Salir</button>
    </div>
  )
}
