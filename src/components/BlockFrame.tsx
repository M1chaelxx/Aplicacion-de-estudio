import { capture } from '../lib/gesture'
import { useRef, useState, ReactNode } from 'react'
import { Block } from '../types'
import { useApp } from '../store/useApp'

interface Props { block: Block; readOnly: boolean; zoom: number; infinite?: boolean; free?: boolean; dragBody?: boolean; children: ReactNode; extraButtons?: ReactNode }
const snap = (n: number) => Math.round(n / 10) * 10

export default function BlockFrame({ block, readOnly, zoom, infinite, free, dragBody, children, extraButtons }: Props) {
  const sel = useApp(s => s.selectedId === block.id)
  const tool = useApp(s => s.tool)
  const { select, updateBlock, deleteBlock, duplicateBlock, bringToFront } = useApp.getState()
  const [live, setLive] = useState<{ x: number; y: number; w: number; h: number; rot?: number } | null>(null)
  const drag = useRef<{ mode: string; sx: number; sy: number; b: Block; a0?: number; cx?: number; cy?: number } | null>(null)
  const outer = useRef<HTMLDivElement>(null)
  const rot = block.rot || 0
  const rotatable = ['physics', 'image', 'instrument'].includes(block.type) && block.data?.kind !== 'compass'
  const cur = live || block

  const start = (mode: string) => (e: React.PointerEvent) => {
    if (readOnly || e.button > 0 && e.pointerType === 'mouse') return
    e.stopPropagation(); e.preventDefault()
    ;capture((e.currentTarget as HTMLElement), e.pointerId)
    let extra = {}
    if (mode === 'rot') {
      const r = outer.current!.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2
      extra = { cx, cy, a0: Math.atan2(e.clientY - cy, e.clientX - cx) * 180 / Math.PI }
    }
    drag.current = { mode, sx: e.clientX, sy: e.clientY, b: block, ...extra }
    select(block.id); bringToFront(block.id)
  }
  const move = (e: React.PointerEvent) => {
    const d = drag.current; if (!d) return
    if (d.mode === 'rot') {
      const a = Math.atan2(e.clientY - d.cy!, e.clientX - d.cx!) * 180 / Math.PI
      let r = ((d.b.rot || 0) + a - d.a0! + 360) % 360
      const near = Math.round(r / 15) * 15
      r = Math.abs(r - near) < 3 ? near % 360 : Math.round(r)
      setLive({ x: d.b.x, y: d.b.y, w: d.b.w, h: d.b.h, rot: r }); return
    }
    let dx = (e.clientX - d.sx) / zoom, dy = (e.clientY - d.sy) / zoom
    if (d.mode !== 'move' && d.b.rot) { const t = -d.b.rot * Math.PI / 180, c = Math.cos(t), sn = Math.sin(t); [dx, dy] = [dx * c - dy * sn, dx * sn + dy * c] }
    let { x, y, w, h } = d.b
    if (d.mode === 'move') { x += dx; y += dy }
    if (d.mode === 'e' || d.mode === 'se') w = Math.max(60, w + dx)
    if (d.mode === 's' || d.mode === 'se') h = Math.max(40, h + dy)
    setLive({ x: snap(x), y: snap(infinite ? y : Math.max(0, y)), w: snap(w), h: snap(h) })
  }
  const end = () => {
    const d = drag.current; drag.current = null
    if (d && live && (live.x !== d.b.x || live.y !== d.b.y || live.w !== d.b.w || live.h !== d.b.h || (live.rot !== undefined && live.rot !== (d.b.rot || 0)))) updateBlock(block.id, live)
    setLive(null)
  }
  const handlers = { onPointerMove: move, onPointerUp: end, onPointerCancel: end }

  return (
    <div ref={outer} className={'block' + (sel && !readOnly ? ' sel' : '') + (cur.y < 50 ? ' below' : '')} data-block={block.id}
      style={{ left: cur.x, top: cur.y, width: cur.w, height: cur.h, zIndex: block.z, ...((live?.rot ?? rot) ? { transform: `rotate(${live?.rot ?? rot}deg)` } : {}) }}
      onPointerDownCapture={() => { if (!readOnly && tool === 'select' && !sel) select(block.id) }}>
      {!readOnly && (
        <div className="bhandle">
          <span className="grip" title="Arrastrar" onPointerDown={start('move')} {...handlers}>⠿</span>
          {extraButtons}
          <button title="Duplicar" onClick={() => duplicateBlock(block.id)}>⧉</button>
          <button title="Traer al frente" onClick={() => bringToFront(block.id)}>⬆</button>
          <button title="Eliminar (Supr)" onClick={() => deleteBlock(block.id)}>🗑</button>
        </div>
      )}
      <div className={'bbody' + (free ? ' free' : '') + (dragBody && !readOnly ? ' draggable-body' : '')}
        {...(dragBody && !readOnly && tool === 'select' ? { onPointerDown: start('move'), ...handlers } : {})}>
        {children}
      </div>
      {!readOnly && <>
        <div className="rz se" onPointerDown={start('se')} {...handlers} />
        <div className="rz e" onPointerDown={start('e')} {...handlers} />
        <div className="rz s" onPointerDown={start('s')} {...handlers} />
        {rotatable && <div className="rz rot" title="Girar" onPointerDown={start('rot')} {...handlers}>↻</div>}
      </>}
    </div>
  )
}
