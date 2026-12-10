import { useEffect, useRef } from 'react'
import { useApp } from '../store/useApp'
import { Stroke, uid, Page } from '../types'
import { makeTouchTracker, applyGesture, capture } from '../lib/gesture'
import { worldEdges, blockByInstruments } from './blocks/InstrumentBlock'
import { strokeOutline, outlineToPath2D, simplify, hitStroke } from '../lib/ink'

const pathCache = new WeakMap<Stroke, Path2D>()
const getPath = (s: Stroke) => { let p = pathCache.get(s); if (!p) { p = outlineToPath2D(strokeOutline(s)); pathCache.set(s, p) } return p }
const inkColor = () => getComputedStyle(document.documentElement).getPropertyValue('--ink').trim() || '#000'

export interface Cam { ox: number; oy: number; z: number; w: number; h: number }
const setCam = (ctx: CanvasRenderingContext2D, cam: Cam, dpr: number) => {
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height)
  ctx.setTransform(dpr * cam.z, 0, 0, dpr * cam.z, dpr * cam.ox, dpr * cam.oy)
}

function paint(ctx: CanvasRenderingContext2D, page: Page, hidden: Set<string>, dpr: number, cam: Cam) {
  setCam(ctx, cam, dpr)
  const auto = inkColor()
  for (const s of page.ink) {
    if (hidden.has(s.id)) continue
    const blk = s.blockId ? page.blocks.find(b => b.id === s.blockId) : null
    if (s.blockId && !blk) continue
    ctx.save()
    if (blk) ctx.translate(blk.x, blk.y)
    ctx.globalAlpha = s.t === 'hl' ? 0.4 : 1
    ctx.fillStyle = s.c === 'auto' ? auto : s.c
    ctx.fill(getPath(s))
    ctx.restore()
  }
}

export default function InkLayer({ page, zoom, cam, readOnly, scale = 1, infinite }: { page: Page; zoom: number; cam: Cam; readOnly?: boolean; scale?: number; infinite?: boolean }) {
  const camRef = useRef(cam); camRef.current = cam
  const base = useRef<HTMLCanvasElement>(null)
  const live = useRef<HTMLCanvasElement>(null)
  const tool = useApp(s => s.tool)
  const theme = useApp(s => s.theme)
  const dpr = Math.min(2, Math.max(1, window.devicePixelRatio || 1)) * scale
  const erased = useRef(new Set<string>())
  const cur = useRef<{ pts: number[]; blockId?: string; ox: number; oy: number; id: number; kind: 'draw' | 'erase' | 'laser'; lock?: [number, number, number, number] } | null>(null)
  const penSeen = useRef(0)
  const trail = useRef<{ x: number; y: number; t: number }[]>([])
  const raf = useRef(0)

  useEffect(() => {
    const c = base.current!; c.width = Math.max(1, Math.round(cam.w * dpr)); c.height = Math.max(1, Math.round(cam.h * dpr))
    paint(c.getContext('2d')!, page, erased.current, dpr, cam)
  }, [page.ink, page.blocks, cam.w, cam.h, cam.ox, cam.oy, cam.z, theme, dpr])
  useEffect(() => { const l = live.current!; l.width = Math.max(1, Math.round(cam.w * dpr)); l.height = Math.max(1, Math.round(cam.h * dpr)) }, [cam.w, cam.h, dpr])

  const pos = (e: PointerEvent | React.PointerEvent) => {
    const r = live.current!.getBoundingClientRect(), c = camRef.current
    return { x: ((e.clientX - r.left) / zoom - c.ox) / c.z, y: ((e.clientY - r.top) / zoom - c.oy) / c.z }
  }
  const drawLive = () => {
    const l = live.current!, ctx = l.getContext('2d')!
    setCam(ctx, camRef.current, dpr)
    const st = useApp.getState(), cc = cur.current
    if (cc?.kind === 'draw') {
      const hl = st.tool === 'hl'
      const s: Stroke = { id: 'live', t: hl ? 'hl' : 'pen', c: hl ? st.pen.hlColor : st.pen.color, w: hl ? st.pen.hlWidth : st.pen.width, pts: cc.pts }
      ctx.globalAlpha = hl ? 0.4 : 1; ctx.fillStyle = s.c === 'auto' ? inkColor() : s.c
      ctx.fill(outlineToPath2D(strokeOutline(s)))
      ctx.globalAlpha = 1
    }
    const t = performance.now()
    trail.current = trail.current.filter(p => t - p.t < 800)
    if (st.tool === 'laser' && trail.current.length) {
      trail.current.forEach((p, i) => {
        const a = 1 - (t - p.t) / 800
        ctx.beginPath(); ctx.arc(p.x, p.y, 4 + 7 * a * (i === trail.current.length - 1 ? 1 : .5), 0, 7)
        ctx.fillStyle = `rgba(255,30,30,${a * .8})`; ctx.fill()
      })
      raf.current = requestAnimationFrame(drawLive)
    } else if (cc?.kind === 'erase' && trail.current.length) {
      const p = trail.current[trail.current.length - 1]
      ctx.beginPath(); ctx.arc(p.x, p.y, 14, 0, 7); ctx.strokeStyle = '#888'; ctx.lineWidth = 1.5; ctx.stroke()
    }
  }

  const eraseAt = (x: number, y: number) => {
    let changed = false
    for (const s of page.ink) {
      if (erased.current.has(s.id)) continue
      const blk = s.blockId ? page.blocks.find(b => b.id === s.blockId) : null
      if (hitStroke(s, x, y, 8, blk?.x || 0, blk?.y || 0)) { erased.current.add(s.id); changed = true }
    }
    if (changed) paint(base.current!.getContext('2d')!, page, erased.current, dpr, camRef.current)
  }

  const touches = useRef(makeTouchTracker())
  const gesture = (e: React.PointerEvent) => {
    const g = touches.current.move(e.pointerId, e.clientX, e.clientY)
    applyGesture({ infinite: !!infinite, rect: live.current!.getBoundingClientRect(), scroller: live.current!.closest('.workspace') as HTMLElement, ...g })
  }

  const down = (e: React.PointerEvent) => {
    if (readOnly) return
    const st = useApp.getState()
    if (e.pointerType === 'touch') {
      // rechazo de palma: si se usó lápiz hace poco, se ignora el toque; si no, un dedo desplaza la hoja
      if (performance.now() - penSeen.current < 1500) return
      touches.current.add(e.pointerId, e.clientX, e.clientY)
      ;capture((e.currentTarget as HTMLElement), e.pointerId); return
    }
    if (e.pointerType === 'mouse' && (e.button === 1 || e.button === 2)) {   // botón medio/derecho: mover la hoja
      touches.current.add(e.pointerId, e.clientX, e.clientY)
      ;capture((e.currentTarget as HTMLElement), e.pointerId); return
    }
    if (e.pointerType === 'mouse' && e.button !== 0) return
    if (e.pointerType === 'pen') penSeen.current = performance.now()
    ;capture((e.currentTarget as HTMLElement), e.pointerId)
    let { x, y } = pos(e)
    const eraserBtn = e.pointerType === 'pen' && (e.buttons & 32) !== 0
    let kind: 'draw' | 'erase' | 'laser' = st.tool === 'eraser' || eraserBtn ? 'erase' : st.tool === 'laser' ? 'laser' : 'draw'
    let blockId: string | undefined, ox = 0, oy = 0
    if (kind === 'draw') {
      const b = [...page.blocks].filter(b => b.type === 'draw').sort((a, b) => b.z - a.z)
        .find(b => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h)
      if (b) { blockId = b.id; ox = b.x; oy = b.y }
    }
    const pr = e.pointerType === 'pen' ? Math.max(0.05, e.pressure || 0.5) : 0.5
    // trazo recto pegado al borde de una regla, escuadra o transportador
    let lock: [number, number, number, number] | undefined, sx = x, sy = y
    if (kind === 'draw') { [x, y] = blockByInstruments(page.blocks, null, null, x, y); sx = x; sy = y }
    if (kind === 'draw') {
      let best = 24
      for (const ins of page.blocks.filter(b => b.type === 'instrument')) for (const sg of worldEdges(ins)) {
        const [ax, ay, bx, by] = sg, dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy || 1
        const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / l2))
        const dist = Math.hypot(ax + t * dx - x, ay + t * dy - y)
        if (dist < best) { best = dist; lock = sg }
      }
      if (lock) { const [ax, ay, bx, by] = lock, dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy))); sx = ax + t * dx; sy = ay + t * dy; blockId = undefined; ox = 0; oy = 0 }
    }
    cur.current = { pts: kind === 'draw' ? [sx - ox, sy - oy, pr] : [], blockId, ox, oy, id: e.pointerId, kind, lock }
    trail.current = [{ x, y, t: performance.now() }]
    erased.current = new Set()
    if (kind === 'erase') eraseAt(x, y)
    drawLive()
  }
  const moveH = (e: React.PointerEvent) => {
    if (readOnly) return
    if (touches.current.has(e.pointerId)) { gesture(e); return }
    const st = useApp.getState()
    const c = cur.current
    if (!c) {
      if (st.tool === 'laser' || st.tool === 'eraser') { const { x, y } = pos(e); trail.current.push({ x, y, t: performance.now() }); trail.current = trail.current.slice(-20); cancelAnimationFrame(raf.current); drawLive() }
      return
    }
    if (c.id !== e.pointerId) return
    const evs = (e.nativeEvent as PointerEvent).getCoalescedEvents?.() || [e.nativeEvent as PointerEvent]
    for (const ev of evs.length ? evs : [e.nativeEvent as PointerEvent]) {
      let { x, y } = pos(ev)
      if (c.kind === 'draw' && !c.lock) { const n = c.pts.length; [x, y] = blockByInstruments(page.blocks, n >= 3 ? c.pts[n - 3] + c.ox : null, n >= 3 ? c.pts[n - 2] + c.oy : null, x, y) }
      if (c.kind === 'draw' && c.lock) {
        const [ax, ay, bx, by] = c.lock, dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)))
        c.pts = [c.pts[0], c.pts[1], c.pts[2], ax + t * dx, ay + t * dy, c.pts[2]]
      } else if (c.kind === 'draw') {
        const pr = ev.pointerType === 'pen' ? Math.max(0.05, ev.pressure || 0.5) : 0.5
        c.pts.push(x - c.ox, y - c.oy, pr)
      } else if (c.kind === 'erase') eraseAt(x, y)
      trail.current.push({ x, y, t: performance.now() }); trail.current = trail.current.slice(-24)
    }
    cancelAnimationFrame(raf.current); drawLive()
  }
  const up = (e: React.PointerEvent) => {
    touches.current.remove(e.pointerId)
    const c = cur.current
    if (!c || c.id !== e.pointerId) return
    cur.current = null
    if (c.kind === 'draw' && c.pts.length >= 3) {
      const st = useApp.getState(), hl = st.tool === 'hl'
      let pts = c.pts
      if (pts.length === 3) pts = [...pts, pts[0] + 0.1, pts[1], pts[2]]
      useApp.getState().addStroke({
        id: uid(), t: hl ? 'hl' : 'pen', c: hl ? st.pen.hlColor : st.pen.color, w: hl ? st.pen.hlWidth : st.pen.width,
        pts: simplify(pts, 0.25), ...(c.blockId ? { blockId: c.blockId } : {}),
      })
    } else if (c.kind === 'erase' && erased.current.size) {
      useApp.getState().removeStrokes([...erased.current])
    }
    erased.current = new Set()
    if (c.kind !== 'laser') { trail.current = []; drawLive() } else drawLive()
  }

  const cls = tool === 'select' || readOnly ? 'off' : tool === 'eraser' ? 'eraser' : tool === 'laser' ? 'laser' : 'pen'
  return <>
    <canvas ref={base} className="ink-base" style={{ width: cam.w, height: cam.h }} />
    <canvas ref={live} className={'ink-live ' + cls} style={{ width: cam.w, height: cam.h }}
      onPointerDown={down} onPointerMove={moveH} onPointerUp={up} onPointerCancel={up} onContextMenu={e => e.preventDefault()} />
  </>
}
