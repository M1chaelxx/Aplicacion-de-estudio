import { useMemo, useState } from 'react'
import katex from 'katex'
import { PALETTE } from '../lib/formulaPalette'
import { insertIntoActive } from './blocks/FormulaBlock'
import { useApp } from '../store/useApp'

const prev = (t: string) => { try { return katex.renderToString(t.replace(/#\?/g, '\\square '), { throwOnError: false }) } catch { return t } }

export default function FormulaDock() {
  const [tab, setTab] = useState(0)
  const cat = PALETTE[tab]
  const html = useMemo(() => cat.groups.map(g => ({ name: g.name, items: g.items.map(([p, ins, title]) => ({ h: prev(p), ins, title })) })), [cat])
  return (
    <aside className="fdock" onPointerDown={e => e.preventDefault()} onMouseDown={e => e.preventDefault()}>
      <div className="fdock-head"><b>∑ Fórmulas</b><button className="btn" onClick={() => useApp.getState().setFormulaDock(false)} title="Cerrar el panel">✕</button></div>
      <div className="fdock-tabs">{PALETTE.map((c, i) => <button key={c.tab} className={i === tab ? 'on' : ''} onClick={() => setTab(i)}>{c.tab}</button>)}</div>
      <div className="fdock-body">
        <div className="status">Escribí en la fórmula y tocá un botón para insertarlo. Con Tab pasás al siguiente hueco.</div>
        {html.map(g => (
          <div key={g.name}>
            <div className="fighead">{g.name}</div>
            <div className="fgrid">{g.items.map((it, i) => <button key={i} title={it.title} onClick={() => insertIntoActive(it.ins)} dangerouslySetInnerHTML={{ __html: it.h }} />)}</div>
          </div>
        ))}
      </div>
    </aside>
  )
}
