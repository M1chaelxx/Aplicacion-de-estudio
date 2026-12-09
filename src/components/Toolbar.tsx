import { useState, ReactNode } from 'react'
import { useApp, Tool } from '../store/useApp'
import { Background, PAGE_SIZES, PageSize, isInf } from '../types'
import { insertBlock } from '../lib/insert'
import { enterClass } from '../lib/classmode'

const COLORS = ['auto', '#d92d3a', '#2f6fed', '#1f9d55', '#e08a00', '#8e4ec6']
const BGS: [Background, string][] = [['plain', 'Liso'], ['grid', 'Cuadriculado'], ['lines', 'Rayado'], ['axes', 'Ejes cartesianos']]

export function Menu({ label, children, right, title }: { label: ReactNode; children: (close: () => void) => ReactNode; right?: boolean; title?: string }) {
  const [pos, setPos] = useState<{ top: number; left?: number; right?: number } | null>(null)
  const toggle = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (pos) return setPos(null)
    const r = e.currentTarget.getBoundingClientRect()
    setPos(right ? { top: r.bottom + 4, right: window.innerWidth - r.right } : { top: r.bottom + 4, left: Math.min(r.left, window.innerWidth - 260) })
  }
  return (
    <div className="menu" onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setPos(null) }}>
      <button className="btn" title={title} onClick={toggle}>{label}</button>
      {pos && <div className="menu-pop" style={{ position: 'fixed', ...pos }} onClick={() => setPos(null)}>{children(() => setPos(null))}</div>}
    </div>
  )
}

export default function Toolbar({ onFigures, onExport, onSettings, onShare, onToggleSide, sync }: {
  onFigures(): void; onExport(kind: 'pdf-page' | 'pdf-note' | 'png'): void; onSettings(): void; onShare(): void; onToggleSide(): void; sync: ReactNode
}) {
  const s = useApp()
  const note = s.notes.find(n => n.id === s.noteId)
  const T = (t: Tool, icon: string, title: string) => <button className={'btn icon' + (s.tool === t ? ' on' : '')} title={title} onClick={() => s.setTool(t)}>{icon}</button>
  const pen = s.tool === 'hl'
  const inf = !!s.page && isInf(s.page)
  const zoomVal = inf ? s.view.z : s.zoom
  const zoomBy = (r: number) => {
    if (!inf) return s.setZoom(s.zoom * r)
    const el = document.querySelector('.workspace')!, cx = el.clientWidth / 2, cy = el.clientHeight / 2, v = s.view, nz = Math.min(4, Math.max(0.1, v.z * r))
    s.setView({ z: nz, x: cx - (cx - v.x) / v.z * nz, y: cy - (cy - v.y) / v.z * nz })
  }
  return (
    <div className="topbar">
      <div className="tb-row">
        <button className="btn icon" title="Mostrar/ocultar materias" onClick={onToggleSide}>☰</button>
        <span className="title">{note ? note.title : 'Sin apunte abierto'}</span>
        <span className="status">{s.saveState === 'saving' ? 'Guardando…' : '✓ Guardado'}</span>
        {sync}
        <span className="spacer" />
        {note && <>
          <Menu label="⬇ Exportar" right>{() => <>
            <button onClick={() => onExport('pdf-page')}>PDF de esta página</button>
            <button onClick={() => onExport('pdf-note')}>PDF del apunte completo</button>
            <button onClick={() => onExport('png')}>PNG de esta página</button>
          </>}</Menu>
          <button className="btn" title="Enlace de solo lectura" onClick={onShare}>🔗 Compartir</button>
          <button className="btn primary" title="Pantalla completa, láser, paso a paso (C)" onClick={() => enterClass()}>🎓 Modo clase</button>
        </>}
        <button className="btn icon" title={s.theme === 'dark' ? 'Modo claro' : 'Modo oscuro'} onClick={() => s.setTheme(s.theme === 'dark' ? 'light' : 'dark')}>{s.theme === 'dark' ? '☀️' : '🌙'}</button>
        <button className="btn icon" title="Ajustes, autoría, sincronización y copia de seguridad" onClick={onSettings}>⚙️</button>
      </div>
      {note && (
        <div className="tb-row tb-tools">
          <div className="tb-group">
            {T('select', '🖱', 'Seleccionar / mover (V)')}
            {T('pen', '✏️', 'Lápiz (P)')}
            {T('hl', '🖍', 'Resaltador (H)')}
            {T('eraser', '🧽', 'Borrador (E)')}
            {T('laser', '🔴', 'Puntero láser (L)')}
          </div>
          {(s.tool === 'pen' || s.tool === 'hl') && <div className="tb-group">
            {(pen ? ['#ffe14d', '#7CFC9a', '#ff9ec7', '#7fd4ff'] : COLORS).map(c => (
              <button key={c} className={'swatch' + ((pen ? s.pen.hlColor : s.pen.color) === c ? ' on' : '')} title={c === 'auto' ? 'Color del tema' : c}
                style={{ background: c === 'auto' ? 'linear-gradient(135deg,#111 50%,#fff 50%)' : c }}
                onClick={() => s.setPen(pen ? { hlColor: c } : { color: c })} />
            ))}
            <input type="range" min={pen ? 8 : 1} max={pen ? 40 : 14} value={pen ? s.pen.hlWidth : s.pen.width} title="Grosor"
              onChange={e => s.setPen(pen ? { hlWidth: +e.target.value } : { width: +e.target.value })} style={{ width: 90 }} />
          </div>}
          <div className="tb-group">
            <button className="btn icon" title="Deshacer (Ctrl+Z)" disabled={!s.past.length} onClick={s.undo}>↶</button>
            <button className="btn icon" title="Rehacer (Ctrl+Shift+Z)" disabled={!s.future.length} onClick={s.redo}>↷</button>
          </div>
          <div className="tb-group">
            <Menu label="＋ Insertar">{() => <>
              <button onClick={() => insertBlock('text')}>🅣 Texto (T)</button>
              <button onClick={() => insertBlock('formula')}>∑ Fórmula (F)</button>
              <button onClick={() => insertBlock('graph')}>📈 Gráfico de funciones (G)</button>
              <button onClick={() => insertBlock('draw')}>✍ Zona de dibujo a mano</button>
              <button onClick={() => insertBlock('image')}>🖼 Imagen</button>
            </>}</Menu>
            <button className="btn" onClick={onFigures} title="Figuras de física, geometría e instrumentos (regla, compás…)">🔺 Figuras</button>
          </div>
          <div className="tb-group">
            <Menu label="▦ Fondo">{() => BGS.map(([k, n]) => <button key={k} onClick={() => s.setBackground(k)}>{s.page?.background === k ? '✓ ' : ''}{n}</button>)}</Menu>
            <Menu label="📄 Hoja">{() => <>
              {(Object.keys(PAGE_SIZES) as PageSize[]).map(k => <button key={k} onClick={() => s.setPageSize(k)}>{(s.page?.size ?? 'continua') === k ? '✓ ' : ''}{PAGE_SIZES[k].name}</button>)}
            </>}</Menu>
          </div>
          <div className="tb-group">
            <button className="btn icon" title="Alejar" onClick={() => zoomBy(1 / 1.15)}>−</button>
            <span className="status" style={{ minWidth: 40, textAlign: 'center' }}>{Math.round(zoomVal * 100)}%</span>
            <button className="btn icon" title="Acercar" onClick={() => zoomBy(1.15)}>＋</button>
            {inf && <button className="btn icon" title="Volver al inicio de la pizarra" onClick={() => s.setView({ x: 120, y: 90, z: 1 })}>⌖</button>}
          </div>
        </div>
      )}
    </div>
  )
}
