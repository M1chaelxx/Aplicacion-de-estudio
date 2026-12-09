import { useApp } from '../store/useApp'
import { defaultGraph } from './figures'

/** Posición donde insertar: arriba a la izquierda de lo que se ve en pantalla. */
export function insertPos() {
  const s = useApp.getState()
  const snap = (n: number) => Math.round(n / 10) * 10
  const off = ((s.page?.blocks.length ?? 0) % 6) * 30
  if (s.page?.size === 'infinita') return { x: snap((100 - s.view.x) / s.view.z + off), y: snap((80 - s.view.y) / s.view.z + off) }
  const y = (document.querySelector('.workspace')?.scrollTop || 0) / s.zoom
  return { x: 60 + off, y: Math.max(20, snap(y + 40 + off)) }
}
export type InsertKind = 'text' | 'formula' | 'graph' | 'draw' | 'image'
export function insertBlock(kind: InsertKind) {
  const s = useApp.getState()
  if (!s.page) return
  const pos = insertPos()
  const spec = {
    text: { w: 520, h: 100, data: { html: '<p></p>' } }, formula: { w: 520, h: 110, data: { lines: [''], fresh: true } },
    graph: { w: 860, h: 480, data: defaultGraph() }, draw: { w: 500, h: 300, data: {} }, image: { w: 400, h: 300, data: {} },
  }[kind]
  s.addBlock({ type: kind, ...pos, ...spec })
}
