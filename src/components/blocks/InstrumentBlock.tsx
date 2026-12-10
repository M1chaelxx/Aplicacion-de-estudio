import { Block, uid } from '../../types'
import { useApp } from '../../store/useApp'

export const PXCM = 40 // 1 cm = 40 px de hoja
const D2R = Math.PI / 180
const FILL = 'rgba(255, 224, 130, 0.55)', EDGE = '#8a6d1f'
type Seg = [number, number, number, number]

/** Bordes rectos de cada instrumento, en coordenadas locales del bloque. */
export function localEdges(b: Block): Seg[] {
  const { w, h } = b, k = b.data?.kind
  if (k === 'ruler') return [[0, 0, w, 0], [0, h, w, h]]
  if (k === 'square') return [[0, 0, 0, h], [0, h, w, h], [0, 0, w, h]]
  if (k === 'protractor') return [[0, h - 16, w, h - 16]]
  return []
}
export function worldEdges(b: Block): Seg[] {
  const t = (b.rot || 0) * D2R, c = Math.cos(t), s = Math.sin(t), cx = b.x + b.w / 2, cy = b.y + b.h / 2
  const tf = (lx: number, ly: number): [number, number] => { const dx = lx - b.w / 2, dy = ly - b.h / 2; return [cx + dx * c - dy * s, cy + dx * s + dy * c] }
  return localEdges(b).map(([x1, y1, x2, y2]) => [...tf(x1, y1), ...tf(x2, y2)] as Seg)
}

/** Contorno sólido (mundo) de reglas y escuadras: el lápiz no puede atravesarlo. */
export function worldPoly(b: Block): [number, number][] | null {
  const k = b.data?.kind
  if (k !== 'ruler' && k !== 'square') return null
  const { w, h } = b, t = (b.rot || 0) * D2R, c = Math.cos(t), s = Math.sin(t), cx = b.x + b.w / 2, cy = b.y + b.h / 2
  const tf = (lx: number, ly: number): [number, number] => { const dx = lx - w / 2, dy = ly - h / 2; return [cx + dx * c - dy * s, cy + dx * s + dy * c] }
  const pts: [number, number][] = k === 'ruler' ? [[0, 0], [w, 0], [w, h], [0, h]] : [[0, 0], [0, h], [w, h]]
  return pts.map(([x, y]) => tf(x, y))
}
const inPoly = (x: number, y: number, P: [number, number][]) => {
  let r = false
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > y) !== (P[j][1] > y) && x < (P[j][0] - P[i][0]) * (y - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) r = !r
  return r
}
/** Lleva el punto al borde si cae dentro de un instrumento o si el trazo lo atraviesa desde (px,py). */
export function blockByInstruments(blocks: Block[], px: number | null, py: number | null, x: number, y: number): [number, number] {
  for (const b of blocks) {
    const P = b.type === 'instrument' ? worldPoly(b) : null
    if (!P) continue
    const cen = P.reduce((a, q) => [a[0] + q[0] / P.length, a[1] + q[1] / P.length], [0, 0])
    let best: { d: number; qx: number; qy: number; nx: number; ny: number } | null = null
    const proj = (i: number, ax: number, ay: number, bx: number, by: number) => {
      const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy || 1
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / l2)), qx = ax + t * dx, qy = ay + t * dy, d = Math.hypot(qx - x, qy - y)
      let nx = dy, ny = -dx; const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l
      if (nx * (qx - cen[0]) + ny * (qy - cen[1]) < 0) { nx = -nx; ny = -ny }
      if (!best || d < best.d) best = { d, qx, qy, nx, ny }
    }
    let crossed = false
    if (px != null && py != null) {
      let tMin = 1, hit = -1
      for (let i = 0; i < P.length; i++) {
        const [ax, ay] = P[i], [bx, by] = P[(i + 1) % P.length]
        const rx = x - px, ry = y - py, sx = bx - ax, sy = by - ay, den = rx * sy - ry * sx
        if (Math.abs(den) < 1e-9) continue
        const t = ((ax - px) * sy - (ay - py) * sx) / den, u = ((ax - px) * ry - (ay - py) * rx) / den
        if (t > 1e-6 && t < tMin && u >= 0 && u <= 1) { tMin = t; hit = i }
      }
      if (hit >= 0) { crossed = true; const [ax, ay] = P[hit], [bx, by] = P[(hit + 1) % P.length]; proj(hit, ax, ay, bx, by) }
    }
    if (!crossed && inPoly(x, y, P)) for (let i = 0; i < P.length; i++) { const [ax, ay] = P[i], [bx, by] = P[(i + 1) % P.length]; proj(i, ax, ay, bx, by) }
    if (best) { const q = best as { qx: number; qy: number; nx: number; ny: number }; x = q.qx + q.nx * 0.6; y = q.qy + q.ny * 0.6 }
  }
  return [x, y]
}

export function drawInstrument(kind: string, w: number, h: number, d: any) {
  if (kind === 'ruler') {
    const n = Math.floor((w - 20) / 4)
    let path = ''
    const labels = []
    for (let i = 0; i <= n; i++) {
      const x = 10 + i * 4, len = i % 10 === 0 ? 20 : i % 5 === 0 ? 14 : 8
      path += `M${x},0 L${x},${len} `
      if (i % 10 === 0) labels.push(<text key={i} x={x} y={36} textAnchor="middle" fontSize="13" fill={EDGE}>{i / 10}</text>)
    }
    return <g><rect x="0" y="0" width={w} height={h} fill={FILL} stroke={EDGE} strokeWidth="1.5" rx="3" /><path d={path} stroke={EDGE} strokeWidth="1" fill="none" />{labels}
      <text x={w - 8} y={h - 8} textAnchor="end" fontSize="12" fill={EDGE}>cm</text></g>
  }
  if (kind === 'square') {
    const m = Math.min(34, w / 6, h / 6)
    const ticks = []
    for (let i = 0; i * 4 + 10 < w - 6; i++) { const x = 10 + i * 4; ticks.push(`M${x},${h} L${x},${h - (i % 10 === 0 ? 16 : i % 5 === 0 ? 11 : 6)}`) }
    for (let i = 0; i * 4 + 10 < h - 6; i++) { const y = h - 10 - i * 4; ticks.push(`M0,${y} L${i % 10 === 0 ? 16 : i % 5 === 0 ? 11 : 6},${y}`) }
    const inner = `${m * 0.9},${m * 2.4} ${m * 0.9},${h - m} ${w - m * 2.2},${h - m}`
    return <g><polygon points={`0,0 0,${h} ${w},${h}`} fill={FILL} stroke={EDGE} strokeWidth="1.5" strokeLinejoin="round" />
      <polygon points={inner} fill="var(--sheet)" fillOpacity=".55" stroke={EDGE} strokeWidth="1" />
      <path d={ticks.join(' ')} stroke={EDGE} strokeWidth="1" fill="none" />
      <path d={`M0,${h - 18} L18,${h - 18} L18,${h}`} fill="none" stroke={EDGE} /></g>
  }
  if (kind === 'protractor') {
    const cx = w / 2, cy = h - 16, R = w / 2 - 6
    let path = ''
    const labels = []
    for (let a = 0; a <= 180; a++) {
      const len = a % 10 === 0 ? 20 : a % 5 === 0 ? 14 : 8, c = Math.cos(a * D2R), s = Math.sin(a * D2R)
      path += `M${cx + R * c},${cy - R * s} L${cx + (R - len) * c},${cy - (R - len) * s} `
      if (a % 10 === 0) {
        labels.push(<text key={'o' + a} x={cx + (R - 32) * c} y={cy - (R - 32) * s + 4} textAnchor="middle" fontSize="11" fill={EDGE}>{a}</text>)
        if (a % 30 === 0 || true) labels.push(<text key={'i' + a} x={cx + (R - 54) * c} y={cy - (R - 54) * s + 4} textAnchor="middle" fontSize="10" fill={EDGE} opacity=".7">{180 - a}</text>)
      }
    }
    return <g><path d={`M0,${cy} A ${w / 2} ${w / 2} 0 0 1 ${w},${cy} Z`} fill={FILL} stroke={EDGE} strokeWidth="1.5" />
      <path d={path} stroke={EDGE} strokeWidth="1" fill="none" />{labels}
      <circle cx={cx} cy={cy} r="5" fill="none" stroke={EDGE} strokeWidth="1.5" /><line x1={cx - 12} y1={cy} x2={cx + 12} y2={cy} stroke={EDGE} /><line x1={cx} y1={cy - 12} x2={cx} y2={cy + 4} stroke={EDGE} />
      <rect x="0" y={cy} width={w} height="16" fill={FILL} stroke={EDGE} strokeWidth="1.5" /></g>
  }
  return null
}

/* ---------- Compás ---------- */
const PX = 70, PY = 290, LEG = 250
function Compass({ b }: { b: Block }) {
  const d = b.data
  const patch = (p: any) => useApp.getState().updateBlockData(b.id, p, false)
  const r = Math.min(Math.max(d.r, 0.5), 6) * PXCM
  const qx = PX + r, hy = PY - Math.sqrt(Math.max(1, LEG * LEG - (r / 2) * (r / 2))), hx = PX + r / 2
  const a0 = d.a0 ?? 0, a1 = d.a1 ?? 360
  const arc = (R: number) => { const s = a0 * D2R, e = a1 * D2R; const full = Math.abs(a1 - a0) >= 360
    return full ? `M${PX + R},${PY} A${R} ${R} 0 1 0 ${PX - R},${PY} A${R} ${R} 0 1 0 ${PX + R},${PY}` : `M${PX + R * Math.cos(s)},${PY - R * Math.sin(s)} A${R} ${R} 0 ${Math.abs(a1 - a0) > 180 ? 1 : 0} 0 ${PX + R * Math.cos(e)},${PY - R * Math.sin(e)}` }
  const trace = (full: boolean) => {
    const st = useApp.getState(), from = full ? 0 : a0, to = full ? 360 : a1
    const lo = Math.min(from, to), hi = Math.max(from, to), pts: number[] = []
    for (let a = lo; a <= hi + 0.01; a += 2) pts.push(b.x + PX + r * Math.cos(a * D2R), b.y + PY - r * Math.sin(a * D2R), 0.5)
    st.addStroke({ id: uid(), t: 'pen', c: st.pen.color, w: st.pen.width, pts })
  }
  return (
    <div className="phys" onPointerDown={e => e.stopPropagation()}>
      <svg width="330" height="330" viewBox="0 0 330 330" style={{ flex: 'none', color: 'var(--text)' }}>
        <path d={arc(r)} fill="none" stroke="#d92d3a" strokeWidth="2" strokeDasharray="6 5" />
        <line x1={PX} y1={PY} x2={qx} y2={PY} stroke="var(--muted)" strokeDasharray="3 4" />
        <text x={PX + r / 2} y={PY + 20} textAnchor="middle" fontSize="14" fill="var(--muted)">r = {Number(d.r.toFixed(1))} cm</text>
        <line x1={PX} y1={PY} x2={hx} y2={hy} stroke="currentColor" strokeWidth="9" strokeLinecap="round" />
        <line x1={qx} y1={PY} x2={hx} y2={hy} stroke="currentColor" strokeWidth="9" strokeLinecap="round" />
        <line x1={hx} y1={hy} x2={hx} y2={hy - 36} stroke="currentColor" strokeWidth="7" strokeLinecap="round" /><circle cx={hx} cy={hy - 40} r="9" fill="currentColor" />
        <circle cx={hx} cy={hy} r="9" fill="var(--panel2)" stroke="currentColor" strokeWidth="3" />
        <polygon points={`${PX - 4},${PY} ${PX + 4},${PY} ${PX},${PY + 14}`} fill="#888" stroke="currentColor" /><polygon points={`${qx - 5},${PY} ${qx + 5},${PY} ${qx},${PY + 16}`} fill="#e08a00" stroke="currentColor" />
      </svg>
      <div className="panel-side">
        <h4>Compás</h4>
        <label>Radio {d.r.toFixed(1)} cm <input type="range" min="0.5" max="6" step="0.1" value={d.r} onChange={e => patch({ r: +e.target.value })} /></label>
        <label>Arco desde <input type="number" value={a0} onChange={e => patch({ a0: +e.target.value })} onKeyDown={e => e.stopPropagation()} /> °</label>
        <label>hasta <input type="number" value={a1} onChange={e => patch({ a1: +e.target.value })} onKeyDown={e => e.stopPropagation()} /> °</label>
        <button className="btn primary" onClick={() => trace(false)}>Trazar arco</button>
        <button className="btn" onClick={() => trace(true)}>Trazar círculo completo</button>
        <div className="status">Arrastrá el compás con el asa ⠿ hasta poner la aguja en el centro y tocá «Trazar»: sale con el color y grosor del lápiz.</div>
      </div>
    </div>
  )
}

export default function InstrumentBlock({ block }: { block: Block; readOnly: boolean }) {
  const k = block.data.kind
  if (k === 'compass') return <Compass b={block} />
  return <svg width="100%" height="100%" viewBox={`0 0 ${block.w} ${block.h}`} preserveAspectRatio="none" style={{ overflow: 'visible', color: 'var(--text)' }}>{drawInstrument(k, block.w, block.h, block.data)}</svg>
}
