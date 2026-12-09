import { useEffect, useRef, useState } from 'react'
import katex from 'katex'
import 'mathlive'
import { MathfieldElement } from 'mathlive'
import { Block } from '../../types'
import { useApp } from '../../store/useApp'

MathfieldElement.fontsDirectory = '/mathlive-fonts'
MathfieldElement.soundsDirectory = null

function MathInput({ value, onChange, autoFocus }: { value: string; onChange: (v: string) => void; autoFocus?: boolean }) {
  const ref = useRef<any>(null)
  useEffect(() => {
    const el = ref.current as MathfieldElement
    el.value = value
    const h = () => onChange(el.value)
    el.addEventListener('input', h)
    if (autoFocus) setTimeout(() => el.focus(), 30)
    return () => el.removeEventListener('input', h)
    // eslint-disable-next-line
  }, [])
  return <math-field ref={ref} onKeyDown={(e: any) => e.stopPropagation()} />
}

export const tex = (s: string) => {
  try { return katex.renderToString(s || '\;', { displayMode: true, throwOnError: false }) } catch { return s }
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
  const finish = () => { setEditing(false); save(draft.current.filter((l, i, a) => l.trim() || a.length === 1)) }

  if (editing && !readOnly) {
    return (
      <div className="formula-block" onPointerDown={e => e.stopPropagation()}>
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
    <div className="formula-block" onDoubleClick={() => !readOnly && tool === 'select' && setEditing(true)} title={readOnly ? '' : 'Doble clic para editar'}
      onPointerDown={() => { if (classMode && stepwise) { /* el avance se hace con Espacio / → o el botón Paso */ } }}>
      {visible.map((l, i) => <div key={i} dangerouslySetInnerHTML={{ __html: tex(l) }} />)}
      {classMode && stepwise && revealed < lines.length && <div style={{ color: 'var(--muted)', fontSize: 13 }}>▶ Espacio o → para el siguiente paso ({revealed}/{lines.length})</div>}
    </div>
  )
}
