import { useApp } from '../store/useApp'
import { defaultGraph } from './figures'

export type InsertKind = 'text' | 'formula' | 'graph' | 'draw' | 'image'
export function insertBlock(kind: InsertKind) {
  const s = useApp.getState()
  if (!s.page) return
  const y = Math.max(20, Math.round(((document.querySelector('.workspace')?.scrollTop || 0) / s.zoom + 40) / 10) * 10)
  const spec = {
    text: { w: 520, h: 100, data: { html: '<p></p>' } }, formula: { w: 520, h: 110, data: { lines: [''], fresh: true } },
    graph: { w: 860, h: 480, data: defaultGraph() }, draw: { w: 500, h: 300, data: {} }, image: { w: 400, h: 300, data: {} },
  }[kind]
  s.addBlock({ type: kind, x: 60, y, ...spec })
}
