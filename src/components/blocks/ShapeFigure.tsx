import { Block } from '../../types'
import { useApp } from '../../store/useApp'
import { Arrow } from './PhysicsBlock'
import { SHAPES } from '../../lib/figures'

const D2R = Math.PI / 180
const COLORS = ['auto', '#d92d3a', '#2f6fed', '#1f9d55', '#e08a00', '#8e4ec6']

const reg = (n: number, W: number, H: number, pad: number, off = -Math.PI / 2): number[][] => { const rx = W / 2 - pad, ry = H / 2 - pad; return Array.from({ length: n }, (_, i) => [W / 2 + rx * Math.cos(off + 2 * Math.PI * i / n), H / 2 + ry * Math.sin(off + 2 * Math.PI * i / n)]) }

export function drawShape(shape: string, W: number, H: number, d: any) {
  const c = d.color === 'auto' ? 'currentColor' : d.color, sw = d.sw || 3, pad = 14
  const fill = d.fill ? (d.color === 'auto' ? 'var(--accent-soft)' : d.color) : 'none', fo = d.fill ? 0.35 : 1
  const mx = W / 2, my = H / 2
  const common = { stroke: c, strokeWidth: sw, fill, fillOpacity: fo, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const }
  const poly = (pts: number[][]) => <polygon points={pts.map(p => p.join(',')).join(' ')} {...common} />
  const label = d.label ? (x: number, y: number, a = 'middle') => <text x={x} y={y} textAnchor={a as any} fontSize="20" fontStyle="italic" fontFamily="Georgia, serif" fill={c}>{d.label}</text> : () => null
  switch (shape) {
    case 'square': { const side = Math.min(W, H) - 2 * pad, x = (W - side) / 2, y = (H - side) / 2; return <><rect x={x} y={y} width={side} height={side} {...common} />{label(mx, my + 7)}</> }
    case 'rhombus': return <>{poly([[mx, pad], [W - pad, my], [mx, H - pad], [pad, my]])}{label(mx, my + 7)}</>
    case 'parallelogram': { const o = W * 0.2; return <>{poly([[pad + o, pad], [W - pad, pad], [W - pad - o, H - pad], [pad, H - pad]])}{label(mx, my + 7)}</> }
    case 'trapezoid': { const o = W * 0.2; return <>{poly([[pad + o, pad], [W - pad - o, pad], [W - pad, H - pad], [pad, H - pad]])}{label(mx, my + 7)}</> }
    case 'tri-eq': { const side = Math.min(W - 2 * pad, (H - 2 * pad) * 2 / Math.sqrt(3)), hh = side * Math.sqrt(3) / 2, x0 = (W - side) / 2, y0 = (H + hh) / 2
      return <>{poly([[W / 2, y0 - hh], [x0 + side, y0], [x0, y0]])}{label(mx, y0 - 10)}</> }
    case 'tri-iso': return <>{poly([[mx, pad], [W - pad, H - pad], [pad, H - pad]])}<path d={`M${(mx + pad) / 2 - 8},${(pad + H - pad) / 2 - 3} l16,6 M${(mx + W - pad) / 2 - 8},${(pad + H - pad) / 2 + 3} l16,-6`} stroke={c} strokeWidth="2.5" />{label(mx, H - pad - 12)}</>
    case 'tri-right': return <>{poly([[pad, pad], [pad, H - pad], [W - pad, H - pad]])}<path d={`M${pad},${H - pad - 18} h18 v18`} fill="none" stroke="#d92d3a" strokeWidth="2" />{label(pad + (W - 2 * pad) / 3, H - pad - 14)}</>
    case 'pentagon': return <>{poly(reg(5, W, H, pad))}{label(mx, my + 7)}</>
    case 'hexagon': return <>{poly(reg(6, W, H, pad, 0))}{label(mx, my + 7)}</>
    case 'octagon': return <>{poly(reg(8, W, H, pad, Math.PI / 8))}{label(mx, my + 7)}</>
    case 'semicircle': return <><path d={`M${pad},${H - pad} A${(W - 2 * pad) / 2},${H - 2 * pad} 0 0 1 ${W - pad},${H - pad} Z`} {...common} />{label(mx, H - pad - 14)}</>
    case 'sector': { const R = Math.min(W - 2 * pad, H - 2 * pad), cx = pad + 10, cy = H - pad, a = 60 * D2R
      return <><path d={`M${cx},${cy} L${cx + R},${cy} A${R},${R} 0 0 0 ${cx + R * Math.cos(a)},${cy - R * Math.sin(a)} Z`} {...common} /><text x={cx + 38} y={cy - 8} fontSize="16" fill="#e08a00" fontStyle="italic">60°</text>{label(cx + R * 0.55, cy - R * 0.25)}</> }
    case 'ring': { const R = Math.min(W, H) / 2 - pad; return <><circle cx={mx} cy={my} r={R} {...common} /><circle cx={mx} cy={my} r={R * 0.55} {...common} fill="var(--sheet)" fillOpacity={1} />{label(mx, my + 7)}</> }
    case 'parallels': return <>
      <line x1={pad} y1={H * 0.32} x2={W - pad} y2={H * 0.32} {...common} fill="none" /><line x1={pad} y1={H * 0.7} x2={W - pad} y2={H * 0.7} {...common} fill="none" />
      <line x1={W * 0.3} y1={H - pad} x2={W * 0.62} y2={pad} {...common} fill="none" />
      <path d={`M${W * .12},${H * .32 - 8} l8,8 l-8,8 M${W * .12},${H * .7 - 8} l8,8 l-8,8`} stroke={c} strokeWidth="2" fill="none" />
      <text x={W * 0.5} y={H * 0.32 - 8} fontSize="16" fill="#e08a00" fontStyle="italic">α</text><text x={W * 0.38} y={H * 0.7 - 8} fontSize="16" fill="#e08a00" fontStyle="italic">α</text></>
    case 'perp': return <><line x1={pad} y1={H - pad - 20} x2={W - pad} y2={H - pad - 20} {...common} fill="none" /><line x1={mx} y1={pad} x2={mx} y2={H - pad} {...common} fill="none" /><path d={`M${mx},${H - pad - 38} h18 v18`} fill="none" stroke="#d92d3a" strokeWidth="2" />{label(mx + 26, pad + 20, 'start')}</>
    case 'numline': { const n = 7, x0 = pad + 10, x1 = W - pad - 10
      return <><Arrow x1={pad} y1={my} x2={W - pad} y2={my} color={c} w={sw} /><Arrow x1={W - pad} y1={my} x2={pad} y2={my} color={c} w={sw} />
        {Array.from({ length: n }, (_, i) => { const x = x0 + 10 + (x1 - x0 - 20) * i / (n - 1); return <g key={i}><line x1={x} y1={my - 8} x2={x} y2={my + 8} stroke={c} strokeWidth="2" /><text x={x} y={my + 28} textAnchor="middle" fontSize="15" fill={c}>{i - 3}</text></g> })}</> }
    case 'grid2d': { const nx = 10, sx = (W - 2 * pad) / nx, sy = (H - 2 * pad) / nx
      return <>{Array.from({ length: nx + 1 }, (_, i) => <g key={i}><line x1={pad + i * sx} y1={pad} x2={pad + i * sx} y2={H - pad} stroke="var(--grid2)" /><line x1={pad} y1={pad + i * sy} x2={W - pad} y2={pad + i * sy} stroke="var(--grid2)" /></g>)}
        <Arrow x1={pad - 6} y1={H / 2} x2={W - pad + 8} y2={H / 2} color={c} w={2.5} /><Arrow x1={W / 2} y1={H - pad + 6} x2={W / 2} y2={pad - 8} color={c} w={2.5} />
        <text x={W - pad - 4} y={H / 2 - 8} textAnchor="end" fontSize="16" fontStyle="italic" fill={c}>x</text><text x={W / 2 + 8} y={pad + 8} fontSize="16" fontStyle="italic" fill={c}>y</text></> }
    case 'cube': case 'prism': { const o = Math.min(W, H) * 0.28, fw = shape === 'cube' ? Math.min(W, H) - 2 * pad - o : W - 2 * pad - o, fh = shape === 'cube' ? fw : H - 2 * pad - o
      const x0 = pad, y0 = pad + o
      return <><path d={`M${x0 + o},${y0 - o + fh} L${x0 + o},${y0 - o} L${x0 + o + fw},${y0 - o} M${x0},${y0 + fh} L${x0 + o},${y0 - o + fh} L${x0 + fw + o},${y0 - o + fh}`} fill="none" stroke={c} strokeWidth={sw * .7} strokeDasharray="6 5" opacity=".7" />
        <rect x={x0} y={y0} width={fw} height={fh} {...common} /><path d={`M${x0},${y0} L${x0 + o},${y0 - o} L${x0 + o + fw},${y0 - o} L${x0 + fw},${y0} M${x0 + fw},${y0 + fh} L${x0 + fw + o},${y0 - o + fh} L${x0 + fw + o},${y0 - o}`} {...common} />{label(x0 + fw / 2, y0 + fh / 2 + 7)}</> }
    case 'pyramid': { const o = W * 0.22; return <><path d={`M${pad + o},${H - pad - o * .7} L${pad},${H - pad} M${pad + o},${H - pad - o * .7} L${W - pad},${H - pad - o * .7} M${pad + o},${H - pad - o * .7} L${W / 2 + o / 2},${pad}`} fill="none" stroke={c} strokeWidth={sw * .7} strokeDasharray="6 5" opacity=".7" />
      <path d={`M${pad},${H - pad} L${W - pad - o},${H - pad} L${W - pad},${H - pad - o * .7} L${W / 2 + o / 2},${pad} Z M${W / 2 + o / 2},${pad} L${pad},${H - pad} M${W / 2 + o / 2},${pad} L${W - pad - o},${H - pad}`} {...common} />{label(W / 2, H - pad - 14)}</> }
    case 'cylinder': { const rx = (W - 2 * pad) / 2, ry = Math.min(H * 0.12, rx * 0.35)
      return <><path d={`M${pad},${pad + ry} L${pad},${H - pad - ry} A${rx},${ry} 0 0 0 ${W - pad},${H - pad - ry} L${W - pad},${pad + ry}`} {...common} /><ellipse cx={mx} cy={pad + ry} rx={rx} ry={ry} {...common} />
        <path d={`M${pad},${H - pad - ry} A${rx},${ry} 0 0 1 ${W - pad},${H - pad - ry}`} fill="none" stroke={c} strokeWidth={sw * .7} strokeDasharray="6 5" opacity=".7" />{label(mx, my + 7)}</> }
    case 'cone': { const rx = (W - 2 * pad) / 2, ry = Math.min(H * 0.12, rx * 0.35)
      return <><path d={`M${pad},${H - pad - ry} L${mx},${pad} L${W - pad},${H - pad - ry} A${rx},${ry} 0 0 1 ${pad},${H - pad - ry}`} {...common} /><path d={`M${pad},${H - pad - ry} A${rx},${ry} 0 0 0 ${W - pad},${H - pad - ry}`} fill="none" stroke={c} strokeWidth={sw * .7} strokeDasharray="6 5" opacity=".7" />{label(mx, my + 20)}</> }
    case 'sphere': { const R = Math.min(W, H) / 2 - pad; return <><circle cx={mx} cy={my} r={R} {...common} /><path d={`M${mx - R},${my} A${R},${R * .3} 0 0 0 ${mx + R},${my}`} fill="none" stroke={c} strokeWidth={sw * .8} /><path d={`M${mx - R},${my} A${R},${R * .3} 0 0 1 ${mx + R},${my}`} fill="none" stroke={c} strokeWidth={sw * .7} strokeDasharray="6 5" opacity=".7" />{label(mx, my - R * .45)}</> }
    case 'arrow': return <><Arrow x1={pad} y1={my} x2={W - pad} y2={my} color={c} w={sw + 1} />{label(mx, my - 12)}</>
    case 'darrow': return <><Arrow x1={mx} y1={my} x2={W - pad} y2={my} color={c} w={sw + 1} /><Arrow x1={mx} y1={my} x2={pad} y2={my} color={c} w={sw + 1} />{label(mx, my - 12)}</>
    case 'line': return <><line x1={pad} y1={my} x2={W - pad} y2={my} {...common} />{label(mx, my - 10)}</>
    case 'rect': return <><rect x={pad} y={pad} width={W - 2 * pad} height={H - 2 * pad} {...common} />{label(mx, my + 7)}</>
    case 'circle': return <><ellipse cx={mx} cy={my} rx={W / 2 - pad} ry={H / 2 - pad} {...common} />{label(mx, my + 7)}</>
    case 'triangle': return <><polygon points={`${mx},${pad} ${W - pad},${H - pad} ${pad},${H - pad}`} {...common} />{label(mx, H - pad - 12)}</>
    case 'ramp': return <><polygon points={`${pad},${H - pad} ${W - pad},${H - pad} ${W - pad},${pad}`} {...common} />{label(W - pad - 50, H - pad - 12)}</>
    case 'axes': return <>
      <Arrow x1={pad} y1={H - pad - 10} x2={W - pad} y2={H - pad - 10} color={c} w={sw} /><Arrow x1={pad + 20} y1={H - pad} x2={pad + 20} y2={pad} color={c} w={sw} />
      <text x={W - pad - 4} y={H - pad - 18} textAnchor="end" fontSize="18" fontStyle="italic" fill={c}>x</text><text x={pad + 30} y={pad + 12} fontSize="18" fontStyle="italic" fill={c}>y</text></>
    case 'angle': { const a = (d.ang ?? 40) * D2R, L = Math.min(W - 2 * pad, 220), ox = pad, oy = H - pad - 4, r = Math.min(46, L / 3)
      return <><line x1={ox} y1={oy} x2={ox + L} y2={oy} {...common} fill="none" /><line x1={ox} y1={oy} x2={ox + L * Math.cos(a)} y2={oy - L * Math.sin(a)} {...common} fill="none" />
        <path d={`M ${ox + r},${oy} A ${r} ${r} 0 0 0 ${ox + r * Math.cos(a)},${oy - r * Math.sin(a)}`} fill="none" stroke="#e08a00" strokeWidth="2.5" />
        <text x={ox + r + 12} y={oy - 8} fontSize="18" fontStyle="italic" fill="#e08a00">{d.label || ''}{d.label ? ' = ' : ''}{Math.round(d.ang ?? 40)}°</text></> }
    case 'mass': return <><rect x={pad + 10} y={pad + 10} width={W - 2 * pad - 20} height={H - 2 * pad - 20} fill="var(--panel2)" stroke={c} strokeWidth={sw} rx="3" /><text x={mx} y={my + 8} textAnchor="middle" fontSize="24" fontStyle="italic" fontFamily="Georgia,serif" fill={c}>{d.label}</text></>
    case 'ball': { const r = Math.min(W, H) / 2 - pad; return <><circle cx={mx} cy={my} r={r} fill={d.fill ? c : 'var(--panel2)'} fillOpacity={d.fill ? 0.6 : 1} stroke={c} strokeWidth={sw} /><text x={mx} y={my + 7} textAnchor="middle" fontSize="20" fontStyle="italic" fill={c}>{d.label}</text></> }
    case 'cart': { const r = Math.min(H * 0.14, 16); return <><rect x={pad} y={my - H * .28} width={W - 2 * pad} height={H * .4} fill="var(--panel2)" stroke={c} strokeWidth={sw} rx="4" />
      <circle cx={pad + W * .22} cy={my + H * .18} r={r} fill="var(--sheet)" stroke={c} strokeWidth={sw} /><circle cx={W - pad - W * .22} cy={my + H * .18} r={r} fill="var(--sheet)" stroke={c} strokeWidth={sw} />
      <text x={mx} y={my - H * .05} textAnchor="middle" fontSize="20" fontStyle="italic" fill={c}>{d.label}</text></> }
    case 'spring': { const n = 9, x0 = pad + 20, x1 = W - pad - 20, seg = (x1 - x0) / n, amp = Math.min(H / 3, 26)
      let p = `M ${pad},${my} L ${x0},${my}`; for (let i = 0; i < n; i++) p += ` L ${x0 + seg * (i + .25)},${my - amp} L ${x0 + seg * (i + .75)},${my + amp}`; p += ` L ${x1},${my} L ${W - pad},${my}`
      return <><path d={p} fill="none" stroke={c} strokeWidth={sw} strokeLinejoin="round" />{label(mx, my - amp - 8)}</> }
    case 'pulley': { const r = Math.min(W, H) / 2 - 30; return <><line x1={mx} y1={0} x2={mx} y2={my - r} stroke={c} strokeWidth={sw} /><circle cx={mx} cy={my} r={r} fill="var(--panel2)" stroke={c} strokeWidth={sw} /><circle cx={mx} cy={my} r="4" fill={c} />
      <line x1={mx - r} y1={my} x2={mx - r} y2={H} stroke={c} strokeWidth={sw} /><line x1={mx + r} y1={my} x2={mx + r} y2={H} stroke={c} strokeWidth={sw} /></> }
    case 'pendulum': { const a = (d.ang ?? 30) * D2R, L = H - 40, bx = mx + L * Math.sin(a), by = 14 + L * Math.cos(a)
      return <><line x1={mx - 40} y1={14} x2={mx + 40} y2={14} stroke={c} strokeWidth={sw + 1} /><line x1={mx} y1={14} x2={mx} y2={H - 8} stroke={c} strokeDasharray="5 5" strokeWidth="1.5" opacity=".6" />
        <line x1={mx} y1={14} x2={bx} y2={by} stroke={c} strokeWidth={sw} /><circle cx={bx} cy={by} r="14" fill="var(--panel2)" stroke={c} strokeWidth={sw} />
        <path d={`M ${mx},${14 + 50} A 50 50 0 0 ${a >= 0 ? 0 : 1} ${mx + 50 * Math.sin(a)},${14 + 50 * Math.cos(a)}`} fill="none" stroke="#e08a00" strokeWidth="2" /><text x={mx + 12} y={14 + 70} fontSize="16" fill="#e08a00" fontStyle="italic">θ</text></> }
    case 'wall': { const n = Math.floor((W - 2 * pad) / 16); return <><line x1={pad} y1={my} x2={W - pad} y2={my} stroke={c} strokeWidth={sw + 1} />
      {Array.from({ length: n + 1 }, (_, i) => <line key={i} x1={pad + i * 16} y1={my} x2={pad + i * 16 - 12} y2={my + 14} stroke={c} strokeWidth="2" />)}</> }
    case 'rope': return <path d={`M ${pad},${my} C ${W * .3},${my + 30} ${W * .6},${my - 30} ${W - pad},${my}`} fill="none" stroke={c} strokeWidth={sw} />
    case 'carc': { const r = Math.min(W, H) / 2 - pad; const a0 = -150 * D2R, a1 = 100 * D2R
      return <><path d={`M ${mx + r * Math.cos(a0)},${my + r * Math.sin(a0)} A ${r} ${r} 0 1 1 ${mx + (r - 1) * Math.cos(a1)},${my + (r - 1) * Math.sin(a1)}`} fill="none" stroke={c} strokeWidth={sw} />
        <Arrow x1={mx + r * Math.cos(a1 - .25)} y1={my + r * Math.sin(a1 - .25)} x2={mx + r * Math.cos(a1)} y2={my + r * Math.sin(a1)} color={c} w={sw} />{label(mx, my + 7)}</> }
  }
  return null
}

export default function ShapeFigure({ b }: { b: Block }) {
  const d = b.data
  const patch = (p: any) => useApp.getState().updateBlockData(b.id, p, false)
  return <>
    <svg viewBox={`0 0 ${b.w - (d.open ? 250 : 0)} ${b.h}`} preserveAspectRatio="none" style={{ color: 'var(--text)' }}>{drawShape(d.shape, b.w - (d.open ? 250 : 0), b.h, d)}</svg>
    {d.open && (
      <div className="panel-side">
        <h4>{SHAPES.find(s => s[0] === d.shape)?.[1]}</h4>
        <label>Color {COLORS.map(c => <button key={c} className={'swatch' + (d.color === c ? ' on' : '')} style={{ background: c === 'auto' ? 'linear-gradient(135deg,#111 50%,#fff 50%)' : c, width: 22, height: 22 }} onClick={() => patch({ color: c })} />)}</label>
        <label>Texto <input type="text" value={d.label} onChange={e => patch({ label: e.target.value })} onKeyDown={e => e.stopPropagation()} /></label>
        <label>Grosor <input type="range" min="1" max="10" value={d.sw} onChange={e => patch({ sw: +e.target.value })} /></label>
        {['angle', 'pendulum'].includes(d.shape) && <label>Ángulo <input type="range" min="5" max="85" value={d.ang ?? 40} onChange={e => patch({ ang: +e.target.value })} /> {d.ang ?? 40}°</label>}
        {['rect', 'circle', 'triangle', 'ramp', 'ball'].includes(d.shape) && <label><input type="checkbox" checked={!!d.fill} onChange={e => patch({ fill: e.target.checked })} /> Relleno</label>}
      </div>
    )}
  </>
}
