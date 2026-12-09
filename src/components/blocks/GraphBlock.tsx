import { useEffect, useMemo, useRef } from 'react'
import JXG from 'jsxgraph'
import { Block } from '../../types'
import { useApp } from '../../store/useApp'
import { compileExpr, Compiled } from '../../lib/mathEval'
import { GRAPH_PRESETS, defaultGraph } from '../../lib/figures'
import { uid } from '../../types'

const fmt = (n: number) => Number(n.toPrecision(4)).toLocaleString('es-AR', { maximumFractionDigits: 4 })

interface Fn { id: string; expr: string; color: string; on: boolean }

export default function GraphBlock({ block, readOnly }: { block: Block; readOnly: boolean }) {
  const d = { ...defaultGraph(), ...block.data } as ReturnType<typeof defaultGraph>
  const theme = useApp(s => s.theme)
  const div = useRef<HTMLDivElement>(null)
  const board = useRef<any>(null)
  const made = useRef<any[]>([])
  const bboxRef = useRef<any>(d.bbox)
  const dRef = useRef(d); dRef.current = d
  const patch = (p: any, history = false) => useApp.getState().updateBlockData(block.id, p, history)

  const compiled = useMemo(() => d.fns.map(f => ({ f, c: compileExpr(f.expr, d.vr) as Compiled | null })), [JSON.stringify(d.fns.map(f => f.expr)), d.vr])
  const compiledRef = useRef(compiled); compiledRef.current = compiled
  const used = useMemo(() => [...new Set(compiled.flatMap(x => x.c?.params ?? []))], [compiled])

  // parámetros nuevos → crear deslizadores
  useEffect(() => {
    if (readOnly) return
    const miss = used.filter(u => !d.params[u])
    if (miss.length) patch({ params: { ...d.params, ...Object.fromEntries(miss.map(m => [m, { v: 1, min: -10, max: 10 }])) } })
    // eslint-disable-next-line
  }, [used.join(',')])

  const redraw = () => {
    const bd = board.current; if (!bd) return
    const D = dRef.current
    bd.suspendUpdate()
    made.current.forEach(o => { try { bd.removeObject(o) } catch { /* ya eliminado */ } })
    made.current = []
    const add = (o: any) => { made.current.push(o); return o }
    const dark = useApp.getState().theme === 'dark'
    const fg = dark ? '#e8ebf2' : '#222'
    const gridc = dark ? '#3a4458' : '#cfd5e1'
    const tk = { strokeColor: D.grid ? gridc : fg, majorHeight: D.grid ? -1 : 10, minorTicks: 0, tickEndings: [1, 1], label: { strokeColor: fg, fontSize: 12 }, drawZero: false }
    const lab = (n: string, u: string) => (u ? `${n} (${u})` : n)
    add(bd.create('axis', [[0, 0], [1, 0]], { strokeColor: fg, highlight: false, name: lab(D.xl, D.xu), withLabel: true,
      label: { position: 'rt', offset: [-8, 14], anchorX: 'right', strokeColor: fg, fontSize: 15 }, ticks: tk }))
    add(bd.create('axis', [[0, 0], [0, 1]], { strokeColor: fg, highlight: false, name: lab(D.yl, D.yu), withLabel: true,
      label: { position: 'rt', offset: [12, -4], anchorX: 'left', strokeColor: fg, fontSize: 15 }, ticks: tk }))

    const scope = Object.fromEntries(Object.entries(D.params).map(([k, v]) => [k, (v as any).v]))
    const fns: { f: Fn; g: (x: number) => number }[] = []
    for (const { f, c } of compiledRef.current) {
      const cf = D.fns.find(x => x.id === f.id)
      if (!c || !cf || !cf.on) continue
      const g = (x: number) => { try { return c.fn({ ...scope, [D.vr]: x }) } catch { return NaN } }
      fns.push({ f: cf, g })
      add(bd.create('functiongraph', [g], { strokeColor: cf.color, strokeWidth: 3, highlight: false }))
    }
    // intersecciones
    const bb = bd.getBoundingBox() as number[]

    type L = { g: (x: number) => number; name: string }
    const lines: L[] = fns.map(x => ({ g: x.g, name: x.f.id }))
    const axis: L = { g: () => 0, name: 'eje' }
    const pts: [number, number][] = []
    const pairs: [L, L][] = []
    if (D.inter) lines.forEach((a, i) => lines.slice(i + 1).forEach(b => pairs.push([a, b])))
    if (D.roots) lines.forEach(l => pairs.push([l, axis]))
    const seen = new Set<string>()
    for (const [A, B] of pairs) {
      const N = 700, x0 = bb[0], x1 = bb[2]
      let px = x0, pd = A.g(px) - B.g(px)
      for (let i = 1; i <= N; i++) {
        const x = x0 + (x1 - x0) * i / N, dv = A.g(x) - B.g(x)
        if (isFinite(pd) && isFinite(dv) && (pd === 0 || pd * dv < 0)) {
          let a = px, b = x, fa = pd
          for (let k = 0; k < 50; k++) { const m = (a + b) / 2, fm = A.g(m) - B.g(m); if (fa * fm <= 0) b = m; else { a = m; fa = fm } }
          const xr = (a + b) / 2, yr = A.g(xr)
          if (isFinite(yr) && Math.abs(A.g(xr) - B.g(xr)) < 1e-3 * (1 + Math.abs(yr))) {
            const key = xr.toFixed(3) + '|' + yr.toFixed(3)
            if (!seen.has(key)) { seen.add(key); pts.push([xr, yr]) }
          }
        }
        px = x; pd = dv
      }
    }
    pts.slice(0, 40).forEach(([x, y]) => add(bd.create('point', [x, y], { name: `(${fmt(x)}; ${fmt(y)})`, size: 4, fixed: true, color: '#d92d3a', highlight: false, withLabel: true, label: { offset: [8, 8], strokeColor: fg, fontSize: 13 } })))
    bd.unsuspendUpdate()
  }

  // crear el tablero
  useEffect(() => {
    const bd = JXG.JSXGraph.initBoard(div.current!, {
      boundingbox: bboxRef.current as [number, number, number, number], axis: false, grid: false, showCopyright: false, resize: { enabled: false, throttle: 100 }, showNavigation: !readOnly || true, keepAspectRatio: false,
      pan: { enabled: true, needTwoFingers: false }, zoom: { wheel: true, needShift: true, factorX: 1.15, factorY: 1.15 },
    })
    board.current = bd
    let t: any, inResize = false
    bd.on('boundingbox', () => {
      if (inResize) return
      bboxRef.current = bd.getBoundingBox()
      clearTimeout(t); t = setTimeout(() => { redraw(); if (!readOnly) patch({ bbox: bboxRef.current.map((n: number) => +n.toFixed(4)) }) }, 250)
    })
    const ro = new ResizeObserver(() => { const el = div.current!; if (!el.clientWidth) return; inResize = true; bd.resizeContainer(el.clientWidth, el.clientHeight, true, true); bd.setBoundingBox(bboxRef.current, false); bd.update(); inResize = false; redraw() })
    ro.observe(div.current!)
    redraw()
    return () => { clearTimeout(t); ro.disconnect(); JXG.JSXGraph.freeBoard(bd); board.current = null }
    // eslint-disable-next-line
  }, [theme])

  const key = JSON.stringify([d.fns, d.params, d.vr, d.xl, d.yl, d.xu, d.yu, d.grid, d.inter, d.roots])
  useEffect(() => { redraw() }, [key, theme])

  const resetView = () => { board.current?.setBoundingBox([-6, 5, 6, -4], false); bboxRef.current = [-6, 5, 6, -4]; patch({ bbox: [-6, 5, 6, -4] }); redraw() }
  const setBBox = (i: number, v: number) => { const b = [...bboxRef.current]; b[i] = v; board.current?.setBoundingBox(b, false); bboxRef.current = b; patch({ bbox: b }); redraw() }
  const setFn = (id: string, p: Partial<Fn>) => patch({ fns: d.fns.map(f => f.id === id ? { ...f, ...p } : f) })
  const COL = ['#2f6fed', '#d92d3a', '#1f9d55', '#e08a00', '#8e4ec6', '#0ea5a5']

  // tabla de valores
  const table = useMemo(() => {
    if (!d.table) return null
    const scope = Object.fromEntries(Object.entries(d.params).map(([k, v]) => [k, (v as any).v]))
    const act = compiled.filter(x => x.c && d.fns.find(f => f.id === x.f.id)?.on)
    const rows = Array.from({ length: Math.min(60, Math.max(1, d.n)) }, (_, i) => d.t0 + i * d.dt)
    return { act, rows, scope }
  }, [d.table, d.t0, d.dt, d.n, d.params, compiled, d.fns])

  return (
    <div className="gb-wrap" onPointerDown={e => e.stopPropagation()}>
      <div className="gb-main">
        <div ref={div} className={'gb-board' + (theme === 'dark' ? ' dark' : '')} style={{ touchAction: 'none' }} />
        {table && (
          <div className="table-wrap"><table className="vtable"><thead><tr><th>{d.vr}{d.xu ? ` (${d.xu})` : ''}</th>
            {table.act.map(x => <th key={x.f.id} style={{ color: x.f.color }}>{x.f.expr.length > 18 ? 'f' : x.f.expr}</th>)}</tr></thead>
            <tbody>{table.rows.map((t, i) => <tr key={i}><td>{fmt(t)}</td>{table.act.map(x => { let v = NaN; try { v = x.c!.fn({ ...table.scope, [d.vr]: t }) } catch { /* */ } return <td key={x.f.id}>{isFinite(v) ? fmt(v) : '—'}</td> })}</tr>)}</tbody></table></div>
        )}
      </div>
      {d.open && (
        <div className="panel-side">
          <h4>Funciones</h4>
          {d.fns.map(f => (
            <div className="fn-row" key={f.id}>
              <input type="checkbox" checked={f.on} onChange={e => setFn(f.id, { on: e.target.checked })} title="Mostrar" />
              <input type="color" value={f.color} onChange={e => setFn(f.id, { color: e.target.value })} />
              <input type="text" value={f.expr} spellCheck={false} placeholder="ej.: sin(x)+a" style={{ minWidth: 0, flex: 1, borderColor: compiled.find(c => c.f.id === f.id)?.c || !f.expr ? undefined : 'var(--danger)' }}
                onChange={e => setFn(f.id, { expr: e.target.value })} onKeyDown={e => e.stopPropagation()} />
              {d.fns.length > 1 && <button className="btn icon" style={{ minHeight: 28, minWidth: 28, padding: 2 }} onClick={() => patch({ fns: d.fns.filter(x => x.id !== f.id) }, true)}>✕</button>}
            </div>
          ))}
          <div style={{ display: 'flex', gap: 4 }}>
            <button className="btn" onClick={() => patch({ fns: [...d.fns, { id: uid(), expr: '', color: COL[d.fns.length % COL.length], on: true }] }, true)}>＋ Función</button>
            <select value="" onChange={e => { const p = GRAPH_PRESETS[+e.target.value]; if (p) { const nd = p.data(); bboxRef.current = nd.bbox; board.current?.setBoundingBox(nd.bbox, false); patch({ ...nd, open: true }, true) } }} style={{ flex: 1, minWidth: 0 }}>
              <option value="">Ejemplos…</option>{GRAPH_PRESETS.map((p, i) => <option key={i} value={i}>{p.name}</option>)}
            </select>
          </div>
          <label>Variable <input type="text" style={{ width: 50, flex: 'none' }} value={d.vr} onChange={e => patch({ vr: e.target.value.trim() || 'x' })} onKeyDown={e => e.stopPropagation()} /></label>
          {used.length > 0 && <h4>Parámetros (deslizadores)</h4>}
          {used.map(n => { const p = d.params[n]; if (!p) return null; return (
            <div key={n}>
              <div className="slider-row">
                <span className="nm">{n}</span>
                <input type="range" min={p.min} max={p.max} step={(p.max - p.min) / 400} value={p.v} onChange={e => patch({ params: { ...d.params, [n]: { ...p, v: +e.target.value } } })} />
                <input type="number" style={{ width: 56 }} value={+p.v.toFixed(3)} step="any" onChange={e => patch({ params: { ...d.params, [n]: { ...p, v: +e.target.value } } })} onKeyDown={e => e.stopPropagation()} />
              </div>
              <div style={{ display: 'flex', gap: 4, fontSize: 11, color: 'var(--muted)', paddingLeft: 38 }}>mín <input type="number" style={{ width: 52, minHeight: 24, padding: 1 }} value={p.min} onChange={e => patch({ params: { ...d.params, [n]: { ...p, min: +e.target.value } } })} />
                máx <input type="number" style={{ width: 52, minHeight: 24, padding: 1 }} value={p.max} onChange={e => patch({ params: { ...d.params, [n]: { ...p, max: +e.target.value } } })} /></div>
            </div>) })}
          <h4>Ejes</h4>
          <label>Eje X <input type="text" value={d.xl} style={{ width: 60, flex: 'none' }} onChange={e => patch({ xl: e.target.value })} onKeyDown={e => e.stopPropagation()} /> unidad <input type="text" style={{ width: 50, flex: 'none' }} value={d.xu} onChange={e => patch({ xu: e.target.value })} onKeyDown={e => e.stopPropagation()} /></label>
          <label>Eje Y <input type="text" value={d.yl} style={{ width: 60, flex: 'none' }} onChange={e => patch({ yl: e.target.value })} onKeyDown={e => e.stopPropagation()} /> unidad <input type="text" style={{ width: 50, flex: 'none' }} value={d.yu} onChange={e => patch({ yu: e.target.value })} onKeyDown={e => e.stopPropagation()} /></label>
          <label><input type="checkbox" checked={d.grid} onChange={e => patch({ grid: e.target.checked })} /> Cuadrícula</label>
          <label><input type="checkbox" checked={d.inter} onChange={e => patch({ inter: e.target.checked })} /> Intersecciones entre funciones</label>
          <label><input type="checkbox" checked={d.roots} onChange={e => patch({ roots: e.target.checked })} /> Cortes con el eje X (raíces)</label>
          <label><input type="checkbox" checked={d.table} onChange={e => patch({ table: e.target.checked })} /> Tabla de valores</label>
          {d.table && <label>desde <input type="number" value={d.t0} onChange={e => patch({ t0: +e.target.value })} step="any" /> paso <input type="number" value={d.dt} step="any" onChange={e => patch({ dt: +e.target.value || 1 })} /> n <input type="number" style={{ width: 50 }} value={d.n} onChange={e => patch({ n: +e.target.value })} /></label>}
          <h4>Vista</h4>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 4, fontSize: 12 }}>
            <label>x mín <input type="number" value={+bboxRef.current[0].toFixed(2)} onChange={e => setBBox(0, +e.target.value)} /></label>
            <label>x máx <input type="number" value={+bboxRef.current[2].toFixed(2)} onChange={e => setBBox(2, +e.target.value)} /></label>
            <label>y mín <input type="number" value={+bboxRef.current[3].toFixed(2)} onChange={e => setBBox(3, +e.target.value)} /></label>
            <label>y máx <input type="number" value={+bboxRef.current[1].toFixed(2)} onChange={e => setBBox(1, +e.target.value)} /></label>
          </div>
          <button className="btn" onClick={resetView}>Restablecer vista</button>
          <div className="status">Arrastrá para desplazar. Zoom: Mayús + rueda, pellizco o botones +/−.</div>
        </div>
      )}
    </div>
  )
}
