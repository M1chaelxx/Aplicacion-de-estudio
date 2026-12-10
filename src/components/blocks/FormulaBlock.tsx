import { useEffect, useRef, useState } from 'react'
import katex from 'katex'
import 'mathlive'
import { MathfieldElement } from 'mathlive'
import { Block } from '../../types'
import { useApp } from '../../store/useApp'

MathfieldElement.fontsDirectory = '/mathlive-fonts'
MathfieldElement.soundsDirectory = null

let activeField: MathfieldElement | null = null

export function insertIntoActive(tex: string) {
  const f = activeField
  if (f && f.isConnected) { f.insert(tex, { focus: true, feedback: false, selectionMode: 'placeholder' } as any); f.focus() }
}

function MathInput({ value, onChange, autoFocus }: { value: string; onChange: (v: string) => void; autoFocus?: boolean }) {
  const ref = useRef<any>(null)
  useEffect(() => {
    const el = ref.current as MathfieldElement
    el.value = value
    const h = () => onChange(el.value)
    el.addEventListener('input', h)
    const fi = () => { activeField = el }
    el.addEventListener('focusin', fi)
    if (autoFocus) setTimeout(() => { el.focus(); activeField = el }, 30)
    return () => { el.removeEventListener('input', h); el.removeEventListener('focusin', fi) }
    // eslint-disable-next-line
  }, [])
  return <math-field ref={ref} math-virtual-keyboard-policy="manual" onKeyDown={(e: any) => e.stopPropagation()} />
}

export const tex = (src: string) => {
  const s = src.replace(/\\placeholder\{[^}]*\}/g, '\\square ')
  try { return katex.renderToString(s || '\\;', { displayMode: true, throwOnError: false }) } catch { return src }
}

export default function FormulaBlock({ block, readOnly, classMode }: { block: Block; readOnly: boolean; classMode: boolean }) {
  const lines: string[] = block.data.lines?.length ? block.data.lines : ['']
  const stepwise: boolean = !!block.data.stepwise
  const [editing, setEditing] = useState(!!block.data.fresh)
  const revealed = useApp(s => s.revealed[block.id] ?? 1)
  const tool = useApp(s => s.tool)
  const draft = useRef(lines)
  useEffect(() => { draft.current = lines }, [block.data.lines])
  const st = useApp.getState()

  const save = (ls: string[]) => st.updateBlockData(block.id, { lines: ls, fresh: false })
  const prevH = useRef<number | null>(null)
  useEffect(() => {
    st.setFormulaDock(editing && !readOnly)
    const need = 60 + 78 * Math.max(1, draft.current.length)
    if (editing && block.h < need) { prevH.current = block.h; st.updateBlock(block.id, { h: need }, false) }
    return () => { if (editing) useApp.getState().setFormulaDock(false) }
    // eslint-disable-next-line
  }, [editing])
  const finish = () => { setEditing(false); if (prevH.current) { st.updateBlock(block.id, { h: prevH.current }, false); prevH.current = null }; save(draft.current.filter((l, i, a) => l.trim() || a.length === 1)) }

  // el bloque crece solo para que la fórmula nunca quede cortada o ajustada
  const viewRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = viewRef.current
    if (el && !readOnly && !editing && el.scrollHeight > el.clientHeight + 2) st.updateBlock(block.id, { h: Math.ceil((el.scrollHeight + 12) / 10) * 10 }, false)
    // eslint-disable-next-line
  }, [lines.join('|'), classMode ? revealed : 0, editing, block.w])

  // mientras se edita, el bloque crece con la fórmula (fracciones anidadas, varias líneas) para que nada se corte
  const editRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = editRef.current
    if (!editing || !el) return
    const fit = () => {
      const kids = [...el.children] as HTMLElement[]
      const content = kids.reduce((a, k) => a + k.offsetHeight, 0) + 4 * Math.max(0, kids.length - 1) + 28
      const need = Math.max(140, Math.ceil((content + 12) / 10) * 10), cur = useApp.getState().page?.blocks.find(b => b.id === block.id)?.h ?? 0
      if (Math.abs(need - cur) > 4) useApp.getState().updateBlock(block.id, { h: need }, false)
    }
    const ro = new ResizeObserver(fit)
    el.querySelectorAll('math-field').forEach(m => ro.observe(m))
    ro.observe(el)
    const t = setInterval(fit, 400)
    fit()
    return () => { ro.disconnect(); clearInterval(t) }
    // eslint-disable-next-line
  }, [editing, draft.current.length])

  if (editing && !readOnly) {
    return (
      <div ref={editRef} className="formula-block" onPointerDown={e => e.stopPropagation()}>
        {draft.current.map((l, i) => (
          <div className="fline" key={i}>
            <MathInput value={l} autoFocus={i === draft.current.length - 1} onChange={v => { draft.current = draft.current.map((x, j) => j === i ? v : x) }} />
            {draft.current.length > 1 && <button className="x" title="Quitar paso" onClick={() => { draft.current = draft.current.filter((_, j) => j !== i); save(draft.current); setEditing(false); setTimeout(() => setEditing(true), 0) }}>✕</button>}
          </div>
        ))}
        <div className="fline">
          <button className="btn" onClick={() => { draft.current = [...draft.current, '']; setEditing(false); setTimeout(() => setEditing(true), 0) }}>+ Paso</button>
          <label style={{ fontSize: 13 }}><input type="checkbox" checked={stepwise} onChange={e => st.updateBlockData(block.id, { stepwise: e.target.checked })} /> Mostrar paso a paso en clase</label>
          <button className="btn primary" onClick={finish}>Listo</button>
        </div>
      </div>
    )
  }
  const visible = classMode && stepwise ? lines.slice(0, revealed) : lines
  return (
    <div ref={viewRef} className="formula-block" onDoubleClick={() => !readOnly && tool === 'select' && setEditing(true)} title={readOnly ? '' : 'Doble clic para editar'}
      onPointerDown={() => { if (classMode && stepwise) { /* el avance se hace con Espacio / → o el botón Paso */ } }}>
      {visible.map((l, i) => <div key={i} dangerouslySetInnerHTML={{ __html: tex(l) }} />)}
      {classMode && stepwise && revealed < lines.length && <div style={{ color: 'var(--muted)', fontSize: 13 }}>▶ Espacio o → para el siguiente paso ({revealed}/{lines.length})</div>}
    </div>
  )
}
