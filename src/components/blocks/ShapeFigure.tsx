import { Block } from '../../types'
import { useApp } from '../../store/useApp'
import { Arrow } from './PhysicsBlock'
import { SHAPES } from '../../lib/figures'

const D2R = Math.PI / 180
const COLORS = ['auto', '#d92d3a', '#2f6fed', '#1f9d55', '#e08a00', '#8e4ec6']

export function drawShape(shape: string, W: number, H: number, d: any) {
  const c = d.color === 'auto' ? 'currentColor' : d.color, sw = d.sw || 3, pad = 14
  const fill = d.fill ? (d.color === 'auto' ? 'var(--accent-soft)' : d.color) : 'none', fo = d.fill ? 0.35 : 1
  const mx = W / 2, my = H / 2
  const common = { stroke: c, strokeWidth: sw, fill, fillOpacity: fo, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const }
  const label = d.label ? (x: number, y: number, a = 'middle') => <text x={x} y={y} textAnchor={a as any} fontSize="20" fontStyle="italic" fontFamily="Georgia, serif" fill={c}>{d.label}</text> : () => null
  switch (shape) {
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
        <h4>{SHAPES.find(s => s.id === d.shape)?.name}</h4>
        <label>Color {COLORS.map(c => <button key={c} className={'swatch' + (d.color === c ? ' on' : '')} style={{ background: c === 'auto' ? 'linear-gradient(135deg,#111 50%,#fff 50%)' : c, width: 22, height: 22 }} onClick={() => patch({ color: c })} />)}</label>
        <label>Texto <input type="text" value={d.label} onChange={e => patch({ label: e.target.value })} onKeyDown={e => e.stopPropagation()} /></label>
        <label>Grosor <input type="range" min="1" max="10" value={d.sw} onChange={e => patch({ sw: +e.target.value })} /></label>
        {['angle', 'pendulum'].includes(d.shape) && <label>Ángulo <input type="range" min="5" max="85" value={d.ang ?? 40} onChange={e => patch({ ang: +e.target.value })} /> {d.ang ?? 40}°</label>}
        {['rect', 'circle', 'triangle', 'ramp', 'ball'].includes(d.shape) && <label><input type="checkbox" checked={!!d.fill} onChange={e => patch({ fill: e.target.checked })} /> Relleno</label>}
      </div>
    )}
  </>
}
