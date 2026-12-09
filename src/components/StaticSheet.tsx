import { Page, pageW } from '../types'
import BlockFrame from './BlockFrame'
import InkLayer from './InkLayer'
import { BlockContent } from './PageView'

/** Hoja de solo lectura sin zoom ni scroll, usada para exportar. */
export default function StaticSheet({ page, scale = 2 }: { page: Page; scale?: number }) {
  const W = pageW(page)
  return (
    <div className={'sheet exporting bg-' + (page.background === 'plain' ? 'none' : page.background)} data-export
      style={{ position: 'relative', width: W, height: page.height, boxShadow: 'none', ['--ax' as any]: Math.round(W / 2 / 28) * 28 + 'px', ['--ay' as any]: Math.round(page.height * 0.45 / 28) * 28 + 'px' }}>
      {page.background === 'axes' && <div className="axes-lines" />}
      {page.blocks.map(b => (
        <BlockFrame key={b.id} block={b} readOnly zoom={1} free={b.type === 'text' || b.type === 'draw'}>
          <BlockContent b={b} readOnly classMode={false} />
        </BlockFrame>
      ))}
      <InkLayer page={page} zoom={1} cam={{ ox: 0, oy: 0, z: 1, w: W, h: page.height }} readOnly scale={scale / Math.min(2, Math.max(1, window.devicePixelRatio || 1))} />
    </div>
  )
}
