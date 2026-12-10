import { useApp } from '../store/useApp'
import { insertPos } from '../lib/insert'
import { FIGURES, CATS } from '../lib/figures'
import { drawInstrument } from './blocks/InstrumentBlock'
import { drawShape } from './blocks/ShapeFigure'
import { Arrow } from './blocks/PhysicsBlock'

const thumbs: Record<string, React.ReactElement> = {
  vector: <svg viewBox="0 0 160 70"><Arrow x1={30} y1={55} x2={110} y2={15} color="#2f6fed" w={3} /><Arrow x1={30} y1={55} x2={60} y2={10} color="#d92d3a" w={3} /><Arrow x1={30} y1={55} x2={125} y2={4} color="#8e4ec6" w={3} dash="4 3" /></svg>,
  incline: <svg viewBox="0 0 160 70"><polygon points="15,62 145,62 145,14" fill="none" stroke="currentColor" strokeWidth="2.5" /><rect x="68" y="22" width="26" height="16" transform="rotate(-23 80 36)" fill="none" stroke="currentColor" strokeWidth="2" /><Arrow x1={80} y1={30} x2={80} y2={62} color="#d92d3a" w={2.5} /></svg>,
  fbd: <svg viewBox="0 0 160 70"><rect x="62" y="24" width="36" height="22" fill="none" stroke="currentColor" strokeWidth="2" /><Arrow x1={80} y1={35} x2={80} y2={4} color="#1f9d55" w={2.5} /><Arrow x1={80} y1={35} x2={80} y2={68} color="#d92d3a" w={2.5} /><Arrow x1={80} y1={35} x2={140} y2={35} color="#2f6fed" w={2.5} /><Arrow x1={80} y1={35} x2={25} y2={35} color="#e08a00" w={2.5} /></svg>,
  kin: <svg viewBox="0 0 160 70"><path d="M10,22 Q60,24 90,12 T150,2" fill="none" stroke="#2f6fed" strokeWidth="2.5" /><path d="M10,50 L150,36" fill="none" stroke="#d92d3a" strokeWidth="2.5" /><path d="M10,64 L150,64" fill="none" stroke="#1f9d55" strokeWidth="2.5" /><line x1="8" y1="1" x2="8" y2="69" stroke="currentColor" /></svg>,
  angle: <svg viewBox="0 0 160 70"><path d="M25,60 L25,60 L135,60 M25,60 L100,12" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" /><path d="M55,60 A30,30 0 0 0 48,43 L25,60 Z" fill="rgba(224,138,0,.25)" stroke="#e08a00" strokeWidth="2" /><text x="62" y="50" fontSize="12" fill="#e08a00" fontWeight="700">37°</text></svg>,
  polygon: <svg viewBox="0 0 160 70"><polygon points="30,60 130,60 30,8" fill="none" stroke="currentColor" strokeWidth="2.5" /><path d="M30,48 L42,48 L42,60" fill="none" stroke="#d92d3a" strokeWidth="2" /><text x="95" y="53" fontSize="12" fill="#d92d3a">37°</text></svg>,
}

export default function FiguresPalette({ onClose }: { onClose(): void }) {
  const cats = CATS
  const insert = (id: string) => {
    const f = FIGURES.find(x => x.id === id)!
    const st = useApp.getState()
    st.addBlock({ type: f.kind === 'instrument' ? 'instrument' : 'physics', ...insertPos(), w: f.w, h: f.h, data: f.kind === 'instrument' ? structuredClone(f.data) : { ...structuredClone(f.data), kind: f.kind } })
    onClose()
  }
  return (
    <div className="modal-bg" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <h2>🔺 Caja de figuras</h2>
        <div className="status">Tocá una figura para insertarla en la hoja. Después podés moverla, cambiar su tamaño y editar sus valores con el botón ⚙.</div>
        {cats.map(c => <div key={c}>
          <div className="fighead">{c}</div>
          <div className="figs">
            {FIGURES.filter(f => f.cat === c).map(f => (
              <button key={f.id} className="fig" onClick={() => insert(f.id)}>
                {thumbs[f.id] || (f.kind === 'instrument'
                  ? <svg viewBox={`0 0 ${f.w} ${f.h}`} style={{ color: 'var(--text)' }}>{f.data.kind === 'compass' ? <g><line x1="120" y1="290" x2="190" y2="70" stroke="currentColor" strokeWidth="16" /><line x1="260" y1="290" x2="190" y2="70" stroke="currentColor" strokeWidth="16" /><circle cx="190" cy="70" r="16" fill="var(--panel2)" stroke="currentColor" strokeWidth="6" /></g> : drawInstrument(f.data.kind, f.w, f.h, f.data)}</svg>
                  : <svg viewBox={`0 0 ${f.w} ${f.h}`} preserveAspectRatio="xMidYMid meet" style={{ color: 'var(--text)' }}>{drawShape(f.data.shape, f.w, f.h, f.data)}</svg>)}
                {f.name}
              </button>
            ))}
          </div>
        </div>)}
        <div className="row" style={{ justifyContent: 'flex-end' }}><button className="btn" onClick={onClose}>Cerrar</button></div>
      </div>
    </div>
  )
}
