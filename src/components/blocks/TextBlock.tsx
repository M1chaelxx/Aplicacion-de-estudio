import { useEffect, useRef } from 'react'
import { Block } from '../../types'
import { useApp } from '../../store/useApp'

const ALLOWED = new Set(['B', 'STRONG', 'I', 'EM', 'U', 'H1', 'H2', 'H3', 'P', 'DIV', 'BR', 'UL', 'OL', 'LI', 'SPAN', 'FONT', 'SUB', 'SUP'])
export function sanitize(html: string): string {
  const doc = new DOMParser().parseFromString(html, 'text/html')
  const walk = (n: Element) => {
    for (const c of [...n.children]) {
      if (!ALLOWED.has(c.tagName)) { c.replaceWith(...c.childNodes); continue }
      for (const a of [...c.attributes]) {
        const keep = (a.name === 'color' && c.tagName === 'FONT') || (a.name === 'style' && /^(color:\s*[#\w(),.\s%-]+;?\s*)$/i.test(a.value))
        if (!keep) c.removeAttribute(a.name)
      }
      walk(c)
    }
  }
  // varias pasadas: replaceWith puede dejar hijos sin revisar
  for (let i = 0; i < 3; i++) walk(doc.body)
  return doc.body.innerHTML
}

export default function TextBlock({ block, readOnly }: { block: Block; readOnly: boolean }) {
  const ref = useRef<HTMLDivElement>(null)
  const html: string = block.data.html || ''
  const tool = useApp(s => s.tool)

  useEffect(() => {
    const el = ref.current!
    if (document.activeElement !== el && el.innerHTML !== html) el.innerHTML = sanitize(html)
  }, [html])

  const commit = () => {
    const el = ref.current!
    const clean = sanitize(el.innerHTML)
    const st = useApp.getState()
    if (clean !== html) st.updateBlockData(block.id, { html: clean })
    if (el.scrollHeight > el.clientHeight + 4) st.updateBlock(block.id, { h: Math.ceil((el.scrollHeight + 12) / 10) * 10 }, false)
  }
  const fmt = (cmd: string, val?: string) => (e: React.MouseEvent) => { e.preventDefault(); document.execCommand(cmd, false, val); ref.current?.focus() }

  return <>
    {!readOnly && (
      <div className="fmtbar" onMouseDown={e => { if ((e.target as HTMLElement).tagName !== 'INPUT') e.preventDefault() }}>
        <button title="Título 1" onMouseDown={fmt('formatBlock', 'h1')}>T1</button>
        <button title="Título 2" onMouseDown={fmt('formatBlock', 'h2')}>T2</button>
        <button title="Título 3" onMouseDown={fmt('formatBlock', 'h3')}>T3</button>
        <button title="Párrafo" onMouseDown={fmt('formatBlock', 'p')}>¶</button>
        <button title="Negrita (Ctrl+B)" onMouseDown={fmt('bold')}><b>N</b></button>
        <button title="Cursiva (Ctrl+I)" onMouseDown={fmt('italic')}><i>C</i></button>
        <button title="Subrayado (Ctrl+U)" onMouseDown={fmt('underline')}><u>S</u></button>
        <button title="Lista" onMouseDown={fmt('insertUnorderedList')}>•≡</button>
        <button title="Lista numerada" onMouseDown={fmt('insertOrderedList')}>1≡</button>
        <button title="Superíndice" onMouseDown={fmt('superscript')}>x²</button>
        <button title="Subíndice" onMouseDown={fmt('subscript')}>x₂</button>
        {['#d92d3a', '#2f6fed', '#1f9d55', '#e08a00'].map(c => <button key={c} title="Color" onMouseDown={fmt('foreColor', c)}><span style={{ color: c }}>●</span></button>)}
      </div>
    )}
    <div ref={ref} className="text-block" data-ph="Escribí acá…" spellCheck={false}
      contentEditable={!readOnly && tool === 'select'} suppressContentEditableWarning
      onBlur={commit} onPointerDown={e => e.stopPropagation()}
      onKeyDown={e => { e.stopPropagation(); if (e.key === 'Escape') (e.target as HTMLElement).blur() }} />
  </>
}
