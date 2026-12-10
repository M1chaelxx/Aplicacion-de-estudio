import { useState, ReactNode, memo } from 'react'
import { useApp, Tool } from '../store/useApp'
import { Background, PAGE_SIZES, PageSize, isInf } from '../types'
import { insertBlock } from '../lib/insert'
import { enterClass } from '../lib/classmode'
import { FIGURES } from '../lib/figures'
import { PEN_KINDS, strokeOutline } from '../lib/ink'
import PenArt from './PenArt'
import { insertPos } from '../lib/insert'

const COLORS = ['auto', '#d92d3a', '#2f6fed', '#1f9d55', '#e08a00', '#8e4ec6']
const BGS: [Background, string][] = [['plain', 'Liso'], ['grid', 'Cuadriculado'], ['grid-s', 'Cuadrícula chica'], ['grid-l', 'Cuadrícula grande'], ['mm', 'Milimetrado'], ['dots', 'Puntos'],
  ['lines', 'Rayado'], ['lines-n', 'Rayado angosto'], ['lines-w', 'Rayado ancho'], ['iso', 'Isométrico'], ['music', 'Pentagrama'], ['cornell', 'Cornell'], ['axes', 'Ejes cartesianos']]
const FIXED_BG: Background[] = ['iso', 'cornell', 'axes']
const TABS: [string, string, string][] = [['draw', '✏️', 'Trazo'], ['ins', '＋', 'Insertar'], ['page', '📄', 'Hoja y fondo'], ['view', '🔍', 'Vista']]

/** Muestra de cómo escribe cada lápiz. */
const PenSample = memo(function PenSample({ id, w }: { id: string; w: number }) {
  const pts: number[] = []
  for (let i = 0; i <= 40; i++) { const t = i / 40; pts.push(8 + t * 84, 18 + Math.sin(t * Math.PI * 2) * 7, 0.15 + 0.8 * Math.sin(t * Math.PI)) }
  const o = strokeOutline({ id: 'x', t: 'pen', k: id, c: '', w, pts })
  return <svg viewBox="0 0 100 36" width="100" height="36"><path d={o.length ? 'M' + o.map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join('L') + 'Z' : ''} fill="currentColor" /></svg>
})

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
  const T = (t: Tool, icon: string, title: string, label: string) => <button className={'btn tool' + (s.tool === t ? ' on' : '')} title={title} onClick={() => s.setTool(t)}><span>{icon}</span><small>{label}</small></button>
  const pen = s.tool === 'hl'
  const inf = !!s.page && isInf(s.page)
  const zoomVal = inf ? s.view.z : s.zoom
  const [tab, setTab] = useState(() => localStorage.getItem('tbTab') || 'draw')
  const [open, setOpen0] = useState(() => localStorage.getItem('tbOpen') !== '0')
  const setOpen = (o: boolean) => { setOpen0(o); localStorage.setItem('tbOpen', o ? '1' : '0') }
  const pickTab = (k: string) => { if (open && tab === k) return setOpen(false); setTab(k); localStorage.setItem('tbTab', k); setOpen(true) }
  const curW = pen ? s.pen.hlWidth : s.pen.width
  const setW = (w: number) => s.setPen(pen ? { hlWidth: w } : { width: w })
  const insertFigure = (id: string) => {
    const f = FIGURES.find(x => x.id === id)!
    s.addBlock({ type: f.kind === 'instrument' ? 'instrument' : 'physics', ...insertPos(), w: f.w, h: f.h, data: f.kind === 'instrument' ? structuredClone(f.data) : { ...structuredClone(f.data), kind: f.kind } })
  }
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
      {note && <>
        <div className="tb-row tb-tools">
          <div className="tb-group">
            {T('select', '🖱', 'Seleccionar / mover (V)', 'Mover')}
            {T('pen', '✏️', 'Lápiz (P)', 'Lápiz')}
            {T('hl', '🖍', 'Resaltador (H)', 'Resaltar')}
            {T('eraser', '🧽', 'Borrador (E)', 'Borrador')}
            {T('laser', '🔴', 'Puntero láser (L)', 'Láser')}
          </div>
          <div className="tb-group">
            <button className="btn icon" title="Deshacer (Ctrl+Z)" disabled={!s.past.length} onClick={s.undo}>↶</button>
            <button className="btn icon" title="Rehacer (Ctrl+Shift+Z)" disabled={!s.future.length} onClick={s.redo}>↷</button>
          </div>
          <div className="tb-group tabs">
            {TABS.map(([k, ic, n]) => <button key={k} className={'tab' + (open && tab === k ? ' on' : '')} onClick={() => pickTab(k)}>{ic} {n}</button>)}
          </div>
          <button className="btn icon" title={open ? 'Ocultar la barra de opciones' : 'Mostrar la barra de opciones'} onClick={() => setOpen(!open)}>{open ? '▴' : '▾'}</button>
        </div>
        {open && <div className="tb-panel">
          {tab === 'draw' && <>
            <div className="tp-sec">
              <div className="tp-t">Lápices</div>
              <div className="pentray">
                {PEN_KINDS.map(k => (
                  <button key={k.id} className={'penart' + (s.tool === 'pen' && s.pen.kind === k.id ? ' on' : '')} title={k.name}
                    onClick={() => { s.setTool('pen'); s.setPen({ kind: k.id, width: k.w }) }}>
                    <PenArt id={k.id} c={s.pen.color === 'auto' ? '#1f2937' : s.pen.color} /><span>{k.name}</span>
                  </button>))}
                <button className={'penart' + (s.tool === 'hl' ? ' on' : '')} title="Resaltador" onClick={() => s.setTool('hl')}>
                  <PenArt id="resaltador" c={s.pen.hlColor} /><span>Resaltador</span>
                </button>
              </div>
            </div>
            <div className="tp-sec">
              <div className="tp-t">{pen ? 'Color del resaltador' : 'Color'}</div>
              <div className="tp-row">
                {(pen ? ['#ffe14d', '#7CFC9a', '#ff9ec7', '#7fd4ff', '#ffb36b'] : COLORS).map(c => (
                  <button key={c} className={'swatch big' + ((pen ? s.pen.hlColor : s.pen.color) === c ? ' on' : '')} title={c === 'auto' ? 'Color del tema' : c}
                    style={{ background: c === 'auto' ? 'linear-gradient(135deg,#111 50%,#fff 50%)' : c }}
                    onClick={() => s.setPen(pen ? { hlColor: c } : { color: c })} />
                ))}
                <label className="swatch big custom" title="Otro color">＋<input type="color" value={/^#[0-9a-f]{6}$/i.test(pen ? s.pen.hlColor : s.pen.color) ? (pen ? s.pen.hlColor : s.pen.color) : '#000000'}
                  onChange={e => s.setPen(pen ? { hlColor: e.target.value } : { color: e.target.value })} /></label>
              </div>
            </div>
            <div className="tp-sec grow">
              <div className="tp-t">Grosor del trazo</div>
              <div className="tp-row">
                {(pen ? [8, 14, 22, 34] : [1, 2, 3, 5, 8, 12]).map(w => (
                  <button key={w} className={'wbtn' + (curW === w ? ' on' : '')} title={w + ' px'} onClick={() => setW(w)}><i style={{ height: Math.min(w, 22) }} /></button>
                ))}
                <input type="range" min={pen ? 4 : 0.5} max={pen ? 60 : 30} step={0.5} value={curW} onChange={e => setW(+e.target.value)} style={{ width: 130 }} />
                <input type="number" className="wnum" min={0.5} max={60} step={0.5} value={curW} onChange={e => { const n = parseFloat(e.target.value); if (n > 0) setW(Math.min(60, n)) }} /> <span className="status">px</span>
                <div className="pen-prev" style={{ width: 120 }}><i style={{ height: Math.max(1, curW), background: pen ? s.pen.hlColor : (s.pen.color === 'auto' ? 'var(--ink)' : s.pen.color), opacity: pen ? .6 : 1 }} /></div>
              </div>
            </div>
          </>}
          {tab === 'ins' && <div className="tp-row wrap" onClick={() => setTimeout(() => setOpen(false), 0)}>
            <button className="big" onClick={() => insertBlock('text')}><b>🅣</b>Texto<small>T</small></button>
            <button className="big" onClick={() => insertBlock('formula')}><b>∑</b>Fórmula<small>F</small></button>
            <button className="big" onClick={() => insertBlock('graph')}><b>📈</b>Gráfico<small>G</small></button>
            <button className="big" onClick={() => insertBlock('draw')}><b>✍</b>Zona de dibujo</button>
            <button className="big" onClick={() => insertBlock('image')}><b>🖼</b>Imagen</button>
            <button className="big" onClick={() => insertFigure('angle')}><b>∠</b>Ángulo</button>
            <button className="big" onClick={() => insertFigure('ins-ruler')}><b>📏</b>Regla</button>
            <button className="big" onClick={() => insertFigure('ins-compass')}><b>🧭</b>Compás</button>
            <button className="big accent" onClick={onFigures} title="Figuras de física, geometría e instrumentos"><b>🔺</b>Todas las figuras…</button>
          </div>}
          {tab === 'page' && <>
            <div className="tp-sec">
              <div className="tp-t">Fondo de la hoja</div>
              <div className="gal">
                {BGS.filter(([k]) => !inf || !FIXED_BG.includes(k)).map(([k, n]) => (
                  <button key={k} className={'opt' + (s.page?.background === k ? ' on' : '')} onClick={() => s.setBackground(k)}>
                    <span className={'pv' + (k === 'plain' ? '' : ' bg-' + k)} />{n}
                  </button>))}
              </div>
            </div>
            <div className="tp-sec">
              <div className="tp-t">Tamaño de la hoja</div>
              <div className="gal">
                {(Object.keys(PAGE_SIZES) as PageSize[]).map(k => {
                  const z = PAGE_SIZES[k], r = z.w / z.h, ph = 40, pw = Math.max(14, Math.min(56, ph * r))
                  const [t1, t2] = z.name.split(' (')
                  return <button key={k} className={'opt' + ((s.page?.size ?? 'continua') === k ? ' on' : '')} onClick={() => s.setPageSize(k)}>
                    <span className="pv"><span className={'pg' + (k === 'infinita' ? ' inf' : '')} style={{ width: pw, height: k === 'infinita' ? 40 : ph }} /></span>{t1}{t2 && <small>{t2.replace(')', '')}</small>}
                  </button>
                })}
              </div>
            </div>
          </>}
          {tab === 'view' && <div className="tp-row wrap">
            <button className="big" onClick={() => zoomBy(1 / 1.15)}><b>−</b>Alejar</button>
            <span className="status" style={{ minWidth: 52, textAlign: 'center', fontSize: 16 }}>{Math.round(zoomVal * 100)}%</span>
            <button className="big" onClick={() => zoomBy(1.15)}><b>＋</b>Acercar</button>
            {inf && <button className="big" onClick={() => s.setView({ x: 120, y: 90, z: 1 })}><b>⌖</b>Volver al inicio</button>}
            <button className="big accent" onClick={() => enterClass()}><b>🎓</b>Modo clase</button>
          </div>}
        </div>}
      </>}
    </div>
  )
}
