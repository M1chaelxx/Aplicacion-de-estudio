import { capture } from '../../lib/gesture'
import { useRef, ReactNode } from 'react'
import { Block, uid } from '../../types'
import { useApp } from '../../store/useApp'
import ShapeFigure from './ShapeFigure'

const D2R = Math.PI / 180
const f1 = (n: number) => Number(n.toFixed(2)).toLocaleString('es-AR')
const COL = ['#2f6fed', '#d92d3a', '#1f9d55', '#e08a00', '#8e4ec6', '#0ea5a5']

export function Arrow({ x1, y1, x2, y2, color = 'currentColor', w = 3, dash, label, labelDx = 0, labelDy = 0 }: any) {
  const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy)
  if (L < 1) return null
  const ux = dx / L, uy = dy / L, hs = Math.min(14 + w, L * 0.5)
  const bx = x2 - ux * hs, by = y2 - uy * hs
  return <g stroke={color} fill={color} strokeWidth={w} strokeLinecap="round">
    <line x1={x1} y1={y1} x2={bx + ux * 2} y2={by + uy * 2} strokeDasharray={dash} />
    <polygon points={`${x2},${y2} ${bx - uy * hs * 0.38},${by + ux * hs * 0.38} ${bx + uy * hs * 0.38},${by - ux * hs * 0.38}`} stroke="none" />
    {label && <text x={x2 + ux * 14 + labelDx - 6} y={y2 + uy * 14 + labelDy + 5} fill={color} stroke="none" fontSize="17" fontStyle="italic" fontFamily="Georgia, serif">{label}</text>}
  </g>
}

const num = (v: number, set: (n: number) => void, step = 'any', w = 66) =>
  <input type="number" step={step} style={{ width: w }} value={Number.isFinite(v) ? +v.toFixed(3) : 0} onChange={e => set(+e.target.value)} onKeyDown={e => e.stopPropagation()} />
const txt = (v: string, set: (s: string) => void, w = 52) =>
  <input type="text" style={{ width: w, flex: 'none' }} value={v} onChange={e => set(e.target.value)} onKeyDown={e => e.stopPropagation()} />

function useSvgPoint() {
  const ref = useRef<SVGSVGElement>(null)
  const pt = (e: React.PointerEvent | PointerEvent) => {
    const svg = ref.current!, p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY
    const q = p.matrixTransform(svg.getScreenCTM()!.inverse()); return { x: q.x, y: q.y }
  }
  return { ref, pt }
}

/* ---------- Vectores y DCL (comparten dibujo) ---------- */
interface Vec { id: string; name: string; mag: number; ang: number; color: string }

function ForceField({ b, list, listKey, body, sumLabel }: { b: Block; list: Vec[]; listKey: 'vs' | 'fs'; body: boolean; sumLabel: string }) {
  const d = b.data, { ref, pt } = useSvgPoint()
  const patch = (p: any, h = false) => useApp.getState().updateBlockData(b.id, p, h)
  const ox = 330, oy = 210, sc: number = d.scale || 40
  const setV = (id: string, p: Partial<Vec>) => patch({ [listKey]: list.map(v => v.id === id ? { ...v, ...p } : v) })
  const sx = list.reduce((a, v) => a + v.mag * Math.cos(v.ang * D2R), 0), sy = list.reduce((a, v) => a + v.mag * Math.sin(v.ang * D2R), 0)
  const R = Math.hypot(sx, sy), Rang = ((Math.atan2(sy, sx) / D2R) + 360) % 360
  const drag = useRef<string | null>(null)
  const move = (e: React.PointerEvent) => {
    if (!drag.current) return
    const p = pt(e); const dx = p.x - ox, dy = oy - p.y
    setV(drag.current, { mag: Math.max(0.1, +(Math.hypot(dx, dy) / sc).toFixed(1)), ang: Math.round(((Math.atan2(dy, dx) / D2R) + 360) % 360) })
  }
  const tip = (v: Vec) => ({ x: ox + v.mag * sc * Math.cos(v.ang * D2R), y: oy - v.mag * sc * Math.sin(v.ang * D2R) })
  let tx = ox, ty = oy
  return <>
    <svg ref={ref} viewBox="0 0 660 420" preserveAspectRatio="xMidYMid meet" onPointerMove={move} onPointerUp={() => { drag.current = null }} onPointerDown={e => e.stopPropagation()}>
      <defs><pattern id={'g' + b.id} width={sc} height={sc} patternUnits="userSpaceOnUse" x={ox % sc} y={oy % sc}><path d={`M ${sc} 0 L 0 0 0 ${sc}`} fill="none" stroke="var(--grid)" strokeWidth="1" /></pattern></defs>
      {!body && <rect width="660" height="420" fill={`url(#g${b.id})`} />}
      {!body && <><Arrow x1={20} y1={oy} x2={640} y2={oy} w={1.5} color="var(--muted)" /><Arrow x1={ox} y1={405} x2={ox} y2={15} w={1.5} color="var(--muted)" /></>}
      {body && <rect x={ox - 30} y={oy - 22} width="60" height="44" rx="4" fill="var(--panel2)" stroke="currentColor" strokeWidth="2.5" />}
      {!body && <circle cx={ox} cy={oy} r="4" fill="currentColor" />}
      {list.map(v => {
        const t = tip(v); const out: ReactNode[] = []
        if (!body && d.comps) {
          out.push(<line key={v.id + 'cx'} x1={ox} y1={oy} x2={t.x} y2={oy} stroke={v.color} strokeDasharray="5 5" strokeWidth="1.8" opacity=".7" />)
          out.push(<line key={v.id + 'cy'} x1={t.x} y1={oy} x2={t.x} y2={t.y} stroke={v.color} strokeDasharray="5 5" strokeWidth="1.8" opacity=".7" />)
        }
        return <g key={v.id}>{out}
          <Arrow x1={ox} y1={oy} x2={t.x} y2={t.y} color={v.color} w={4} label={v.name} />
          <circle cx={t.x} cy={t.y} r="12" fill="transparent" style={{ cursor: 'grab', touchAction: 'none' }}
            onPointerDown={e => { e.stopPropagation(); capture((e.target as Element), e.pointerId); drag.current = v.id }} />
        </g>
      })}
      {d.sum && list.length > 1 && R > 0.01 && <>
        {!body && list.map(v => { const t = tip(v), r = <Arrow key={v.id + 'tt'} x1={ox + (tx - ox)} y1={ty} x2={ox + (tx - ox) + (t.x - ox)} y2={ty + (t.y - oy)} color={v.color} w={2} dash="4 4" />; tx += t.x - ox; ty += t.y - oy; return r })}
        <Arrow x1={ox} y1={oy} x2={ox + sx * sc} y2={oy - sy * sc} color="#8e4ec6" w={5} label={sumLabel} />
      </>}
    </svg>
    {d.open && (
      <div className="panel-side">
        <h4>{listKey === 'vs' ? 'Vectores' : 'Fuerzas'} (arrastrá la punta en la figura)</h4>
        {list.map(v => (
          <div key={v.id} style={{ display: 'flex', gap: 3, alignItems: 'center', flexWrap: 'wrap' }}>
            <input type="color" value={v.color} onChange={e => setV(v.id, { color: e.target.value })} style={{ width: 26, height: 26, padding: 0, border: 0, background: 'none' }} />
            {txt(v.name, s => setV(v.id, { name: s }), 40)}
            {num(v.mag, n => setV(v.id, { mag: n }), '0.1', 58)}<span className="status">{d.unit}</span>
            {num(v.ang, n => setV(v.id, { ang: n }), '1', 54)}<span className="status">°</span>
            {list.length > 1 && <button className="btn icon" style={{ minHeight: 26, minWidth: 26, padding: 0 }} onClick={() => patch({ [listKey]: list.filter(x => x.id !== v.id) }, true)}>✕</button>}
          </div>
        ))}
        <button className="btn" onClick={() => patch({ [listKey]: [...list, { id: uid(), name: String.fromCharCode(65 + list.length), mag: 3, ang: 60, color: COL[list.length % COL.length] }] }, true)}>＋ Agregar</button>
        <label>Unidad {txt(d.unit, s => patch({ unit: s }), 50)}</label>
        <label>Escala (px por unidad) {num(sc, n => patch({ scale: n || 1 }), '1', 56)}</label>
        <label><input type="checkbox" checked={!!d.sum} onChange={e => patch({ sum: e.target.checked })} /> {listKey === 'vs' ? 'Suma (resultante)' : 'Fuerza resultante'}</label>
        {!body && <label><input type="checkbox" checked={!!d.comps} onChange={e => patch({ comps: e.target.checked })} /> Componentes x e y</label>}
        <h4>Resultado</h4>
        <div style={{ fontSize: 13, lineHeight: 1.6 }}>
          Σx = {f1(sx)} {d.unit}<br />Σy = {f1(sy)} {d.unit}<br />|{sumLabel}| = {f1(R)} {d.unit}<br />θ = {f1(Rang)}°
          {body && (R < 0.01 ? <><br /><b style={{ color: '#1f9d55' }}>Equilibrio: ΣF = 0</b></> : <><br /><b>a = ΣF / m</b></>)}
        </div>
      </div>
    )}
  </>
}

/* ---------- Plano inclinado ---------- */
function Incline({ b }: { b: Block }) {
  const d = b.data
  const patch = (p: any) => useApp.getState().updateBlockData(b.id, p, false)
  const a = d.ang * D2R, g = d.g, m = d.m, P = m * g, N = P * Math.cos(a)
  const sliding = Math.tan(a) > d.mu
  const Fr = sliding ? d.mu * N : P * Math.sin(a), acc = sliding ? g * (Math.sin(a) - d.mu * Math.cos(a)) : 0
  const Lx = 520, ax = 70, ay = 380, cx = ax + Lx, cy = ay - Lx * Math.tan(a)
  const L = Math.hypot(Lx, ay - cy), t = 0.55
  const px = ax + (cx - ax) * t, py = ay + (cy - ay) * t // punto sobre la superficie
  const nx = -Math.sin(a), ny = -Math.cos(a)               // normal (en pantalla)
  const bw = 90, bh = 56
  const bcx = px + nx * bh / 2, bcy = py + ny * bh / 2
  const s = 100 / Math.max(P, 0.001)
  const F = (name: string, ang: number, mag: number, color: string, dx = 0, dy = 0) =>
    <Arrow x1={bcx} y1={bcy} x2={bcx + Math.cos(ang * D2R) * mag * s} y2={bcy - Math.sin(ang * D2R) * mag * s} color={color} w={4} label={name} labelDx={dx} labelDy={dy} />
  const alpha = d.ang
  return <>
    <svg viewBox="0 0 700 420" preserveAspectRatio="xMidYMid meet" onPointerDown={e => e.stopPropagation()}>
      <polygon points={`${ax},${ay} ${cx},${ay} ${cx},${cy}`} fill="var(--panel2)" stroke="currentColor" strokeWidth="3" />
      <path d={`M ${ax + 70},${ay} A 70 70 0 0 0 ${ax + 70 * Math.cos(a)},${ay - 70 * Math.sin(a)}`} fill="none" stroke="#e08a00" strokeWidth="2.5" />
      <text x={ax + 85} y={ay - 12} fontSize="20" fill="#e08a00" fontStyle="italic">{Math.round(alpha)}°</text>
      <g transform={`rotate(${-alpha} ${px} ${py})`}>
        <rect x={px - bw / 2} y={py - bh} width={bw} height={bh} fill="var(--sheet)" stroke="currentColor" strokeWidth="3" rx="3" />
        <text x={px} y={py - bh / 2 + 7} textAnchor="middle" fontSize="20" fontStyle="italic" fill="currentColor">m</text>
      </g>
      <circle cx={bcx} cy={bcy} r="4" fill="currentColor" />
      {d.forces && <>
        {F('P', 270, P, '#d92d3a', 8, 12)}
        {F('N', 90 + alpha, N, '#1f9d55')}
        {Fr > 0.01 && F('Fr', 180 + alpha, Fr, '#e08a00')}
      </>}
      {d.comps && <>
        {F('P∥', 180 + alpha, P * Math.sin(a), '#d92d3a', 0, 16)}
        {F('P⊥', alpha - 90, P * Math.cos(a), '#d92d3a', 12, 6)}
      </>}
    </svg>
    {d.open && (
      <div className="panel-side">
        <h4>Datos</h4>
        <label>Ángulo α <input type="range" min="0" max="85" value={d.ang} onChange={e => patch({ ang: +e.target.value })} /> {num(d.ang, n => patch({ ang: n }), '1', 52)}°</label>
        <label>Masa m {num(d.m, n => patch({ m: n }), 'any', 60)} kg</label>
        <label>Rozamiento μ {num(d.mu, n => patch({ mu: n }), '0.05', 60)}</label>
        <label>g {num(d.g, n => patch({ g: n }), '0.1', 60)} m/s²</label>
        <label><input type="checkbox" checked={d.forces} onChange={e => patch({ forces: e.target.checked })} /> Fuerzas P, N, Fr</label>
        <label><input type="checkbox" checked={d.comps} onChange={e => patch({ comps: e.target.checked })} /> Componentes del peso</label>
        <h4>Resultados</h4>
        <div style={{ fontSize: 13, lineHeight: 1.7 }}>
          P = m·g = {f1(P)} N<br />P∥ = P·sen α = {f1(P * Math.sin(a))} N<br />P⊥ = P·cos α = {f1(P * Math.cos(a))} N<br />N = {f1(N)} N<br />
          {sliding ? 'Fr = μ·N' : 'Fr (estático)'} = {f1(Fr)} N<br />
          {sliding ? <>a = g(sen α − μ cos α) = <b>{f1(acc)} m/s²</b></> : <b>No desliza (tan α ≤ μ): a = 0</b>}
        </div>
      </div>
    )}
  </>
}

/* ---------- Cinemática x-t, v-t, a-t ---------- */
function Kinematics({ b }: { b: Block }) {
  const d = b.data
  const patch = (p: any) => useApp.getState().updateBlockData(b.id, p, false)
  const T = d.tmax, N = 80
  const xf = (t: number) => d.x0 + d.v0 * t + 0.5 * d.a * t * t, vf = (t: number) => d.v0 + d.a * t
  const plots = [
    { name: 'x', unit: 'm', f: xf, color: '#2f6fed' }, { name: 'v', unit: 'm/s', f: vf, color: '#d92d3a' }, { name: 'a', unit: 'm/s²', f: () => d.a, color: '#1f9d55' },
  ]
  const W = 700, H = 150, left = 70, right = 20, gap = 14, top = 10
  return <>
    <svg viewBox={`0 0 ${W} ${top + 3 * (H + gap) + 10}`} preserveAspectRatio="xMidYMid meet" onPointerDown={e => e.stopPropagation()}>
      {plots.map((p, k) => {
        const y0 = top + k * (H + gap)
        const vals = Array.from({ length: N + 1 }, (_, i) => p.f(T * i / N))
        let lo = Math.min(0, ...vals), hi = Math.max(0, ...vals); if (hi - lo < 1e-6) { hi += 1; lo -= 1 }
        const pad = (hi - lo) * 0.1; lo -= pad; hi += pad
        const X = (t: number) => left + (W - left - right) * t / T, Y = (v: number) => y0 + H - H * (v - lo) / (hi - lo)
        const path = vals.map((v, i) => `${i ? 'L' : 'M'}${X(T * i / N).toFixed(1)},${Y(v).toFixed(1)}`).join(' ')
        const tc = Math.min(d.t, T)
        const ticks = [lo + pad, 0, hi - pad].filter((v, i, a) => a.indexOf(v) === i)
        return <g key={p.name}>
          <rect x={left} y={y0} width={W - left - right} height={H} fill="none" stroke="var(--grid2)" />
          <line x1={left} x2={W - right} y1={Y(0)} y2={Y(0)} stroke="currentColor" strokeWidth="1.5" />
          {p.name === 'v' && <path d={`M${X(0)},${Y(0)} ` + vals.slice(0, Math.round(N * tc / T) + 1).map((v, i) => `L${X(T * i / N)},${Y(v)}`).join(' ') + ` L${X(tc)},${Y(0)} Z`} fill="#d92d3a" opacity=".15" />}
          <path d={path} fill="none" stroke={p.color} strokeWidth="3.5" />
          <line x1={X(tc)} x2={X(tc)} y1={y0} y2={y0 + H} stroke={p.color} strokeDasharray="5 4" opacity=".7" />
          <circle cx={X(tc)} cy={Y(p.f(tc))} r="6" fill={p.color} />
          <text x={left - 8} y={y0 + 16} textAnchor="end" fontSize="15" fill="currentColor" fontStyle="italic">{p.name} ({p.unit})</text>
          {ticks.map((v, i) => <text key={i} x={left - 8} y={Y(v) + 4} textAnchor="end" fontSize="12" fill="var(--muted)">{f1(v)}</text>)}
          {k === 2 && [0, T / 2, T].map((t, i) => <text key={i} x={X(t)} y={y0 + H + 13} textAnchor="middle" fontSize="12" fill="var(--muted)">{f1(t)}</text>)}
          {k === 2 && <text x={W - right} y={y0 + H + 13} textAnchor="end" fontSize="14" fill="currentColor" fontStyle="italic">t (s)</text>}
          <text x={X(tc) + 8} y={Y(p.f(tc)) - 8} fontSize="13" fill={p.color}>{f1(p.f(tc))}</text>
        </g>
      })}
    </svg>
    {d.open && (
      <div className="panel-side">
        <h4>Movimiento rectilíneo</h4>
        <label>x₀ {num(d.x0, n => patch({ x0: n }), 'any', 60)} m</label>
        <label>v₀ {num(d.v0, n => patch({ v0: n }), 'any', 60)} m/s</label>
        <label>a {num(d.a, n => patch({ a: n }), 'any', 60)} m/s²</label>
        <label>t máx {num(d.tmax, n => patch({ tmax: Math.max(1, n) }), '1', 60)} s</label>
        <label>t <input type="range" min="0" max={d.tmax} step={d.tmax / 200} value={d.t} onChange={e => patch({ t: +e.target.value })} /> {f1(d.t)} s</label>
        <h4>En t = {f1(d.t)} s</h4>
        <div style={{ fontSize: 13, lineHeight: 1.7 }}>x = {f1(xf(d.t))} m<br />v = {f1(vf(d.t))} m/s<br />a = {f1(d.a)} m/s²<br />Δx = {f1(xf(d.t) - d.x0)} m (área bajo v–t)</div>
        <div className="status">x(t) = x₀ + v₀·t + ½·a·t²<br />v(t) = v₀ + a·t</div>
      </div>
    )}
  </>
}

/* ---------- Polígonos con ángulos ---------- */
const regular = (n: number): number[][] => Array.from({ length: n }, (_, i) => { const t = -Math.PI / 2 + 2 * Math.PI * i / n; return [330 + 150 * Math.cos(t), 215 + 150 * Math.sin(t)] })
function Polygon({ b }: { b: Block }) {
  const d = b.data, { ref, pt } = useSvgPoint()
  const patch = (p: any, h = false) => useApp.getState().updateBlockData(b.id, p, h)
  const pts: number[][] = d.pts && d.pts.length === d.n ? d.pts : (d.n === 3 ? [[160, 340], [500, 340], [160, 110]] : regular(d.n))
  const drag = useRef<number | null>(null)
  const ppu = 30 // px por unidad
  const area2 = pts.reduce((s, p, i) => { const q = pts[(i + 1) % pts.length]; return s + p[0] * q[1] - q[0] * p[1] }, 0)
  const sign = area2 >= 0 ? 1 : -1
  const names = 'ABCDEFGH'
  const ang = pts.map((p, i) => {
    const a = pts[(i + pts.length - 1) % pts.length], c = pts[(i + 1) % pts.length]
    const v1 = [a[0] - p[0], a[1] - p[1]], v2 = [c[0] - p[0], c[1] - p[1]]
    let t = Math.atan2(v1[0] * v2[1] - v1[1] * v2[0], v1[0] * v2[0] + v1[1] * v2[1]) * sign
    t = ((t / D2R) + 360) % 360
    return { deg: 360 - t > 0 && t < 360 ? 360 - t : t, v1, v2 }
  })
  // interior = 360 - (ángulo medido en sentido contrario) → se normaliza con la suma esperada
  const interior = ang.map(a => (a.deg > 180 && pts.length === 3 ? 360 - a.deg : a.deg))
  const norm = (() => { const s = interior.reduce((x, y) => x + y, 0), exp = (pts.length - 2) * 180; return Math.abs(s - exp) < 1 ? interior : interior.map(v => 360 - v) })()
  const rightAt = (deg: number) => Math.abs(deg - 90) < 0.6
  const move = (e: React.PointerEvent) => {
    if (drag.current == null) return
    const p = pt(e), np = pts.map((q, i) => i === drag.current ? [Math.round(p.x / 5) * 5, Math.round(p.y / 5) * 5] : q)
    patch({ pts: np })
  }
  const sumAng = norm.reduce((a, c) => a + c, 0)
  return <>
    <svg ref={ref} viewBox="0 0 660 440" preserveAspectRatio="xMidYMid meet" onPointerMove={move} onPointerUp={() => { drag.current = null }} onPointerDown={e => e.stopPropagation()}>
      <polygon points={pts.map(p => p.join(',')).join(' ')} fill="var(--accent-soft)" fillOpacity=".5" stroke="currentColor" strokeWidth="3" strokeLinejoin="round" />
      {d.lens && pts.map((p, i) => { const q = pts[(i + 1) % pts.length]; const mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2
        const L = Math.hypot(q[0] - p[0], q[1] - p[1]) / ppu; const nx = -(q[1] - p[1]), ny = q[0] - p[0], nl = Math.hypot(nx, ny) || 1
        const o = sign * 18; return <text key={i} x={mx + nx / nl * -o} y={my + ny / nl * -o + 5} textAnchor="middle" fontSize="15" fill="#1f9d55">{f1(L)} {d.unit}</text> })}
      {pts.map((p, i) => {
        const a = ang[i], l1 = Math.hypot(...(a.v1 as [number, number])) || 1, l2 = Math.hypot(...(a.v2 as [number, number])) || 1
        const bx = a.v1[0] / l1 + a.v2[0] / l2, by = a.v1[1] / l1 + a.v2[1] / l2, bl = Math.hypot(bx, by) || 1
        const inward = norm[i] > 180 ? -1 : 1
        const lx = p[0] + bx / bl * 44 * inward, ly = p[1] + by / bl * 44 * inward
        const r = 22, s1 = [p[0] + a.v1[0] / l1 * r, p[1] + a.v1[1] / l1 * r], s2 = [p[0] + a.v2[0] / l2 * r, p[1] + a.v2[1] / l2 * r]
        return <g key={i}>
          {d.angles && (rightAt(norm[i])
            ? <path d={`M${s1[0]},${s1[1]} L${s1[0] + a.v2[0] / l2 * r},${s1[1] + a.v2[1] / l2 * r} L${s2[0]},${s2[1]}`} fill="none" stroke="#d92d3a" strokeWidth="2" />
            : <path d={`M${s1[0]},${s1[1]} A ${r} ${r} 0 0 ${sign > 0 ? 0 : 1} ${s2[0]},${s2[1]}`} fill="none" stroke="#d92d3a" strokeWidth="2" />)}
          {d.angles && <text x={lx} y={ly + 5} textAnchor="middle" fontSize="15" fill="#d92d3a" fontWeight="600">{Math.round(norm[i] * 10) / 10}°</text>}
          <circle cx={p[0]} cy={p[1]} r="8" fill="var(--sheet)" stroke="var(--accent)" strokeWidth="3" style={{ cursor: 'grab', touchAction: 'none' }}
            onPointerDown={e => { e.stopPropagation(); capture((e.target as Element), e.pointerId); drag.current = i }} />
          <text x={p[0] - (bx / bl) * 24 * inward * -1 + (bx / bl) * -26 * inward} y={p[1] + (by / bl) * -26 * inward + 5} textAnchor="middle" fontSize="18" fontWeight="700" fill="currentColor">{names[i]}</text>
        </g>
      })}
    </svg>
    {d.open && (
      <div className="panel-side">
        <h4>Figura</h4>
        <label>Lados {' '}<select value={d.n} onChange={e => patch({ n: +e.target.value, pts: null }, true)}>{[3, 4, 5, 6, 7, 8].map(n => <option key={n} value={n}>{n}</option>)}</select></label>
        <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
          <button className="btn" onClick={() => patch({ pts: null }, true)}>Regular</button>
          <button className="btn" onClick={() => patch({ n: 3, pts: [[160, 340], [500, 340], [160, 110]] }, true)}>Triáng. rectángulo</button>
          <button className="btn" onClick={() => patch({ n: 4, pts: [[140, 320], [520, 320], [520, 120], [140, 120]] }, true)}>Rectángulo</button>
        </div>
        <label><input type="checkbox" checked={d.angles} onChange={e => patch({ angles: e.target.checked })} /> Mostrar ángulos</label>
        <label><input type="checkbox" checked={d.lens} onChange={e => patch({ lens: e.target.checked })} /> Mostrar longitudes</label>
        <label>Unidad {txt(d.unit, s => patch({ unit: s }), 50)}</label>
        <div className="status">Arrastrá los vértices.</div>
        <h4>Resultado</h4>
        <div style={{ fontSize: 13, lineHeight: 1.6 }}>Σ ángulos = {f1(sumAng)}° (esperado {(d.n - 2) * 180}°)</div>
      </div>
    )}
  </>
}

/* ---------- Ángulo medible ---------- */
function AngleFig({ b }: { b: Block }) {
  const d = b.data, { ref, pt } = useSvgPoint()
  const patch = (p: any, h = false) => useApp.getState().updateBlockData(b.id, p, h)
  const v: number[] = d.v || [190, 330], p1: number[] = d.p1 || [560, 330], p2: number[] = d.p2 || [440, 110]
  const drag = useRef<'v' | 'p1' | 'p2' | null>(null)
  const ang = (p: number[]) => Math.atan2(-(p[1] - v[1]), p[0] - v[0])
  const a1 = ang(p1), a2 = ang(p2)
  const deg = (((a2 - a1) / D2R) % 360 + 360) % 360
  const L2 = Math.hypot(p2[0] - v[0], p2[1] - v[1]), L1 = Math.hypot(p1[0] - v[0], p1[1] - v[1])
  const snapStep: number = d.snap ?? 1
  const move = (e: React.PointerEvent) => {
    if (!drag.current) return
    const q = pt(e), x = Math.max(10, Math.min(650, q.x)), y = Math.max(10, Math.min(430, q.y))
    if (drag.current === 'v') {
      const dx = Math.round(x / 5) * 5 - v[0], dy = Math.round(y / 5) * 5 - v[1]
      patch({ v: [v[0] + dx, v[1] + dy], p1: [p1[0] + dx, p1[1] + dy], p2: [p2[0] + dx, p2[1] + dy] })
    } else if (drag.current === 'p1') patch({ p1: [x, y] })
    else {
      let a = Math.atan2(-(y - v[1]), x - v[0])
      if (snapStep > 0) { const rel = (((a - a1) / D2R) % 360 + 360) % 360, sn = Math.round(rel / snapStep) * snapStep; a = a1 + sn * D2R }
      const L = Math.hypot(x - v[0], y - v[1])
      patch({ p2: [v[0] + L * Math.cos(a), v[1] - L * Math.sin(a)] })
    }
  }
  const setDeg = (n: number) => { const a = a1 + n * D2R; patch({ p2: [v[0] + L2 * Math.cos(a), v[1] - L2 * Math.sin(a)] }, true) }
  const r = Math.max(26, Math.min(70, Math.min(L1, L2) * 0.35 + 10))
  const pa = (a: number, rr: number) => [v[0] + rr * Math.cos(a), v[1] - rr * Math.sin(a)]
  const S = pa(a1, r), E = pa(a1 + deg * D2R, r)
  const right = Math.abs(deg - 90) < 0.5
  const mid = a1 + deg * D2R / 2, lp = pa(mid, r + 26)
  const kind = right ? 'recto' : Math.abs(deg - 180) < 0.5 ? 'llano' : deg < 90 ? 'agudo' : deg < 180 ? 'obtuso' : deg < 360 ? 'cóncavo' : 'completo'
  const col = d.color && d.color !== 'auto' ? d.color : 'currentColor'
  const h = (k: 'v' | 'p1' | 'p2', p: number[], fill: string) => <circle cx={p[0]} cy={p[1]} r="11" fill={fill} stroke="var(--accent)" strokeWidth="3" style={{ cursor: 'grab', touchAction: 'none' }}
    onPointerDown={e => { e.stopPropagation(); capture(e.target as Element, e.pointerId); drag.current = k }} />
  return <>
    <svg ref={ref} viewBox="0 0 660 440" preserveAspectRatio="xMidYMid meet" onPointerMove={move} onPointerUp={() => { drag.current = null }} onPointerDown={e => e.stopPropagation()}>
      <path d={right ? `M${pa(a1, r * .6)[0]},${pa(a1, r * .6)[1]} L${v[0] + r * .6 * (Math.cos(a1) + Math.cos(a1 + Math.PI / 2))},${v[1] - r * .6 * (Math.sin(a1) + Math.sin(a1 + Math.PI / 2))} L${pa(a1 + Math.PI / 2, r * .6)[0]},${pa(a1 + Math.PI / 2, r * .6)[1]}`
        : `M${v[0]},${v[1]} L${S[0]},${S[1]} A${r},${r} 0 ${deg > 180 ? 1 : 0} 0 ${E[0]},${E[1]} Z`}
        fill={right ? 'none' : 'rgba(224,138,0,.18)'} stroke="#e08a00" strokeWidth="2.5" />
      {d.guides && <line x1={v[0] - 40} y1={v[1]} x2={v[0] + 600} y2={v[1]} stroke="var(--grid2)" strokeDasharray="6 5" />}
      <line x1={v[0]} y1={v[1]} x2={p1[0]} y2={p1[1]} stroke={col} strokeWidth="4" strokeLinecap="round" />
      <line x1={v[0]} y1={v[1]} x2={p2[0]} y2={p2[1]} stroke={col} strokeWidth="4" strokeLinecap="round" />
      <text x={lp[0]} y={lp[1] + 6} textAnchor="middle" fontSize="20" fontWeight="700" fill="#e08a00">{d.label ? d.label + ' = ' : ''}{Math.round(deg * 10) / 10}°</text>
      {h('p1', p1, 'var(--sheet)')}{h('p2', p2, 'var(--sheet)')}{h('v', v, 'var(--accent)')}
    </svg>
    {d.open && (
      <div className="panel-side">
        <h4>Ángulo</h4>
        <label>Medida {num(Math.round(deg * 10) / 10, n => setDeg(((n % 360) + 360) % 360), '0.5', 64)} °</label>
        <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
          {[30, 45, 60, 90, 120, 135, 180].map(n => <button key={n} className="btn" onClick={() => setDeg(n)}>{n}°</button>)}
        </div>
        <label>Nombre {txt(d.label ?? '', s => patch({ label: s }), 50)}</label>
        <label>Ajuste al arrastrar <select value={snapStep} onChange={e => patch({ snap: +e.target.value })}>
          <option value={0}>libre</option><option value={1}>1°</option><option value={5}>5°</option><option value={15}>15°</option></select></label>
        <label><input type="checkbox" checked={!!d.guides} onChange={e => patch({ guides: e.target.checked })} /> Línea horizontal guía</label>
        <h4>Resultado</h4>
        <div style={{ fontSize: 13, lineHeight: 1.7 }}>Es un ángulo <b>{kind}</b><br />
          {deg < 90 && <>Complemento: {f1(90 - deg)}°<br /></>}{deg < 180 && <>Suplemento: {f1(180 - deg)}°<br /></>}Radianes: {f1(deg * D2R)} rad</div>
        <div className="status">Arrastrá los círculos: el del vértice mueve todo, los otros giran cada lado.</div>
      </div>
    )}
  </>
}

export default function PhysicsBlock({ block }: { block: Block; readOnly: boolean }) {
  const d = block.data
  return (
    <div className="phys" onPointerDown={e => e.stopPropagation()}>
      {(() => {
        switch (d.kind) {
          case 'vector': return <ForceField b={block} list={d.vs} listKey="vs" body={false} sumLabel="R" />
          case 'fbd': return <ForceField b={block} list={d.fs} listKey="fs" body sumLabel="ΣF" />
          case 'incline': return <Incline b={block} />
          case 'kin': return <Kinematics b={block} />
          case 'polygon': return <Polygon b={block} />
          case 'angle': return <AngleFig b={block} />
          default: return <ShapeFigure b={block} />
        }
      })()}
    </div>
  )
}
