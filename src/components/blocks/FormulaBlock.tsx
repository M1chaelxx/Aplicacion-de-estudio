import { useEffect, useRef, useState } from 'react'
import katex from 'katex'
import 'mathlive'
import { MathfieldElement } from 'mathlive'
import { Block } from '../../types'
import { useApp } from '../../store/useApp'

MathfieldElement.fontsDirectory = '/mathlive-fonts'
MathfieldElement.soundsDirectory = null

let activeField: MathfieldElement | null = null

const PALETTE: { g: string; items: [string, string, string][] }[] = [
  { g: 'Cálculo', items: [
    ['d/dx', '\\frac{d}{dx}\\left(#?\\right)', 'Derivada'], ['∂/∂x', '\\frac{\\partial #?}{\\partial #?}', 'Derivada parcial'], ["f′", "#?'", 'Prima'],
    ['∫', '\\int #?\\,dx', 'Integral indefinida'], ['∫ₐᵇ', '\\int_{#?}^{#?} #?\\,dx', 'Integral definida'], ['∬', '\\iint #?\\,dA', 'Integral doble'],
    ['∮', '\\oint #?\\,dl', 'Integral de línea'], ['lím', '\\lim_{#? \\to #?} #?', 'Límite'], ['Σ', '\\sum_{#?}^{#?} #?', 'Sumatoria'], ['Π', '\\prod_{#?}^{#?} #?', 'Productoria'],
    ['[ ]ₐᵇ', '\\left[#?\\right]_{#?}^{#?}', 'Evaluar entre límites'], ['Δ', '\\Delta ', 'Delta'], ['∇', '\\nabla ', 'Nabla'] ] },
  { g: 'Estructuras', items: [
    ['a/b', '\\frac{#?}{#?}', 'Fracción'], ['√', '\\sqrt{#?}', 'Raíz cuadrada'], ['ⁿ√', '\\sqrt[#?]{#?}', 'Raíz n-ésima'], ['xⁿ', '#?^{#?}', 'Potencia'], ['xₙ', '#?_{#?}', 'Subíndice'],
    ['v⃗', '\\vec{#?}', 'Vector'], ['|x|', '\\left|#?\\right|', 'Valor absoluto'], ['( )', '\\left(#?\\right)', 'Paréntesis'],
    ['2×2', '\\begin{pmatrix}#?&#?\\\\#?&#?\\end{pmatrix}', 'Matriz 2×2'], ['{', '\\begin{cases}#? & #?\\\\#? & #?\\end{cases}', 'Casos / sistema'], ['x̄', '\\overline{#?}', 'Barra'] ] },
  { g: 'Funciones', items: [
    ['sen', '\\sin\\left(#?\\right)', 'Seno'], ['cos', '\\cos\\left(#?\\right)', 'Coseno'], ['tan', '\\tan\\left(#?\\right)', 'Tangente'], ['ln', '\\ln\\left(#?\\right)', 'Logaritmo natural'],
    ['log', '\\log_{#?}\\left(#?\\right)', 'Logaritmo'], ['eˣ', 'e^{#?}', 'Exponencial'] ] },
  { g: 'Símbolos', items: [
    ['π', '\\pi ', ''], ['θ', '\\theta ', ''], ['α', '\\alpha ', ''], ['β', '\\beta ', ''], ['ω', '\\omega ', ''], ['μ', '\\mu ', ''], ['λ', '\\lambda ', ''], ['φ', '\\varphi ', ''], ['ρ', '\\rho ', ''],
    ['∞', '\\infty ', ''], ['±', '\\pm ', ''], ['·', '\\cdot ', ''], ['×', '\\times ', ''], ['≈', '\\approx ', ''], ['≠', '\\neq ', ''], ['≤', '\\leq ', ''], ['≥', '\\geq ', ''], ['→', '\\to ', ''], ['⇒', '\\Rightarrow ', ''], ['°', '^{\\circ}', 'Grados'] ] },
]

function Palette() {
  return (
    <div className="fpal" onMouseDown={e => e.preventDefault()}>
      {PALETTE.map(g => <div key={g.g} className="fpal-g"><span>{g.g}</span>
        {g.items.map(([label, tex, title]) => (
          <button key={label} title={title || label} onClick={() => { const f = activeField; if (f) { f.insert(tex, { focus: true, feedback: false, selectionMode: 'placeholder' } as any); f.focus() } }}>{label}</button>
        ))}</div>)}
      <button className="fpal-kb" title="Teclado matemático en pantalla" onClick={() => { const k = (window as any).mathVirtualKeyboard; k?.visible ? k.hide() : k?.show() }}>⌨ Teclado</button>
    </div>
  )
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
  return <math-field ref={ref} onKeyDown={(e: any) => e.stopPropagation()} />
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
    if (editing && block.h < 330) { prevH.current = block.h; st.updateBlock(block.id, { h: 330 }, false) }
    // eslint-disable-next-line
  }, [editing])
  const finish = () => { setEditing(false); if (prevH.current) { st.updateBlock(block.id, { h: prevH.current }, false); prevH.current = null }; save(draft.current.filter((l, i, a) => l.trim() || a.length === 1)) }

  if (editing && !readOnly) {
    return (
      <div className="formula-block" onPointerDown={e => e.stopPropagation()}>
        {draft.current.map((l, i) => (
          <div className="fline" key={i}>
            <MathInput value={l} autoFocus={i === draft.current.length - 1} onChange={v => { draft.current = draft.current.map((x, j) => j === i ? v : x) }} />
            {draft.current.length > 1 && <button className="x" title="Quitar paso" onClick={() => { draft.current = draft.current.filter((_, j) => j !== i); save(draft.current); setEditing(false); setTimeout(() => setEditing(true), 0) }}>✕</button>}
          </div>
        ))}
        <Palette />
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
