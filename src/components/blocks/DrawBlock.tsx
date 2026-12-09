import { Block } from '../../types'
export default function DrawBlock({ block }: { block: Block }) {
  return <div className="draw-block"><span>✏️ Zona de dibujo — {block.data.label || 'los trazos se mueven con este recuadro'}</span></div>
}
