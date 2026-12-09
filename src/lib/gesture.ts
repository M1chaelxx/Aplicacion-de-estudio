import { useApp } from '../store/useApp'

/** Desplaza y hace zoom (pellizco) sobre la hoja finita (scroll) o la pizarra infinita (vista). */
export function applyGesture(opts: { infinite: boolean; rect: DOMRect; scroller: HTMLElement | null; dx: number; dy: number; ratio: number; cx: number; cy: number }) {
  const st = useApp.getState(), { infinite, rect, scroller, dx, dy, ratio, cx, cy } = opts
  if (infinite) {
    const v = st.view, nz = Math.min(4, Math.max(0.1, v.z * ratio)), px = cx - rect.left, py = cy - rect.top
    st.setView({ z: nz, x: px - (px - v.x) / v.z * nz + dx, y: py - (py - v.y) / v.z * nz + dy })
  } else if (scroller) {
    if (ratio !== 1) st.setZoom(st.zoom * ratio)
    scroller.scrollTop -= dy; scroller.scrollLeft -= dx
  }
}

/** Seguimiento de punteros táctiles para pan de un dedo / pellizco de dos. */
export function makeTouchTracker() {
  const t = new Map<number, { x: number; y: number }>()
  return {
    has: (id: number) => t.has(id), size: () => t.size,
    add: (id: number, x: number, y: number) => t.set(id, { x, y }),
    remove: (id: number) => t.delete(id),
    move(id: number, x: number, y: number) {
      const old = t.get(id)!; t.set(id, { x, y })
      const other = [...t.entries()].find(([k]) => k !== id)?.[1]
      let dx = x - old.x, dy = y - old.y, ratio = 1, cx = x, cy = y
      if (other) {
        cx = (x + other.x) / 2; cy = (y + other.y) / 2
        dx = cx - (old.x + other.x) / 2; dy = cy - (old.y + other.y) / 2
        ratio = (Math.hypot(x - other.x, y - other.y) || 1) / (Math.hypot(old.x - other.x, old.y - other.y) || 1)
      }
      return { dx, dy, ratio, cx, cy }
    },
  }
}

/** setPointerCapture que no rompe si el puntero ya terminó. */
export const capture = (el: Element, id: number) => { try { el.setPointerCapture(id) } catch { /* puntero inactivo */ } }
