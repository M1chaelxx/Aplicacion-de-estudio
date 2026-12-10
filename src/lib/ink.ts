import { getStroke } from 'perfect-freehand'
import type { Stroke } from '../types'

export interface PenKind { id: string; name: string; w: number; thinning: number; smoothing: number; streamline: number; alpha: number; taper?: [number, number]; mul?: number }
/** Baúl de lápices. */
export const PEN_KINDS: PenKind[] = [
  { id: 'lapiz', name: 'Lápiz', w: 3, thinning: 0.55, smoothing: 0.6, streamline: 0.35, alpha: 1 },
  { id: 'boli', name: 'Bolígrafo', w: 2, thinning: 0.12, smoothing: 0.5, streamline: 0.4, alpha: 1 },
  { id: 'pluma', name: 'Pluma', w: 4, thinning: 0.85, smoothing: 0.7, streamline: 0.45, alpha: 1, taper: [10, 26] },
  { id: 'pincel', name: 'Pincel', w: 9, thinning: 0.9, smoothing: 0.75, streamline: 0.5, alpha: 1, taper: [30, 50], mul: 1.4 },
  { id: 'marcador', name: 'Marcador', w: 8, thinning: 0, smoothing: 0.5, streamline: 0.4, alpha: 0.92 },
  { id: 'grafito', name: 'Grafito', w: 3, thinning: 0.45, smoothing: 0.5, streamline: 0.3, alpha: 0.72 },
]
export const penKind = (id?: string) => PEN_KINDS.find(k => k.id === id) || PEN_KINDS[0]
export const strokeAlpha = (s: Stroke) => s.t === 'hl' ? 0.4 : penKind(s.k).alpha

/** Contorno de un trazo (pts = x,y,p planos). */
export function strokeOutline(s: Stroke, offX = 0, offY = 0): number[][] {
  const pts: number[][] = []
  for (let i = 0; i < s.pts.length; i += 3) pts.push([s.pts[i] + offX, s.pts[i + 1] + offY, s.pts[i + 2]])
  if (s.t === 'hl') return getStroke(pts, { size: s.w, thinning: 0, smoothing: 0.6, streamline: 0.35, simulatePressure: false, last: true, start: { cap: false }, end: { cap: false } })
  const k = penKind(s.k)
  return getStroke(pts, {
    size: s.w * (k.mul || 1), thinning: k.thinning, smoothing: k.smoothing, streamline: k.streamline,
    simulatePressure: false, last: true,
    ...(k.taper ? { start: { taper: Math.min(k.taper[0], s.w * 4) }, end: { taper: Math.min(k.taper[1], s.w * 6) } } : {}),
  })
}
export function outlineToPath2D(o: number[][]): Path2D {
  const p = new Path2D()
  if (o.length < 2) return p
  p.moveTo(o[0][0], o[0][1])
  for (let i = 1; i < o.length - 1; i++) {
    const [x0, y0] = o[i], [x1, y1] = o[i + 1]
    p.quadraticCurveTo(x0, y0, (x0 + x1) / 2, (y0 + y1) / 2)
  }
  p.closePath()
  return p
}

/** Ramer–Douglas–Peucker sobre puntos planos x,y,p. */
export function simplify(pts: number[], tol: number): number[] {
  const n = pts.length / 3
  if (n < 3) return pts
  const keep = new Uint8Array(n); keep[0] = keep[n - 1] = 1
  const stack: [number, number][] = [[0, n - 1]]
  while (stack.length) {
    const [a, b] = stack.pop()!
    let maxD = 0, idx = -1
    const ax = pts[a * 3], ay = pts[a * 3 + 1], bx = pts[b * 3], by = pts[b * 3 + 1]
    const dx = bx - ax, dy = by - ay, len = Math.hypot(dx, dy) || 1
    for (let i = a + 1; i < b; i++) {
      const d = Math.abs((pts[i * 3] - ax) * dy - (pts[i * 3 + 1] - ay) * dx) / len
      if (d > maxD) { maxD = d; idx = i }
    }
    if (maxD > tol && idx > 0) { keep[idx] = 1; stack.push([a, idx], [idx, b]) }
  }
  const out: number[] = []
  for (let i = 0; i < n; i++) if (keep[i]) out.push(pts[i * 3], pts[i * 3 + 1], pts[i * 3 + 2])
  return out
}

/** Distancia mínima de un punto a un trazo (para el borrador). */
export function hitStroke(s: Stroke, x: number, y: number, r: number, offX = 0, offY = 0): boolean {
  const rr = r + s.w / 2
  const p = s.pts
  for (let i = 0; i < p.length; i += 3) {
    if (Math.hypot(p[i] + offX - x, p[i + 1] + offY - y) <= rr) return true
    if (i >= 3) {
      const ax = p[i - 3] + offX, ay = p[i - 2] + offY, bx = p[i] + offX, by = p[i + 1] + offY
      const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy
      const t = l2 ? Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / l2)) : 0
      if (Math.hypot(ax + t * dx - x, ay + t * dy - y) <= rr) return true
    }
  }
  return false
}

// ---------- Compresión para Firestore ----------
// Cuantiza (x,y a 0.1 px, presión a 0..100), codifica deltas y comprime con deflate.
const b64 = (u: Uint8Array) => { let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode(...u.subarray(i, i + 0x8000)); return btoa(s) }
const unb64 = (s: string) => Uint8Array.from(atob(s), c => c.charCodeAt(0))

async function pipe(data: Uint8Array, stream: CompressionStream | DecompressionStream): Promise<Uint8Array> {
  const w = stream.writable.getWriter(); w.write(data as any); w.close()
  return new Uint8Array(await new Response(stream.readable).arrayBuffer())
}

export async function packInk(strokes: Stroke[], tol = 0.5): Promise<string> {
  const arr = strokes.map(s => {
    const pts = simplify(s.pts, tol)
    const d: number[] = []
    let px = 0, py = 0, pp = 0
    for (let i = 0; i < pts.length; i += 3) {
      const x = Math.round(pts[i] * 10), y = Math.round(pts[i + 1] * 10), p = Math.round(pts[i + 2] * 100)
      d.push(x - px, y - py, p - pp); px = x; py = y; pp = p
    }
    return [s.id, s.t, s.c, s.w, s.blockId || '', d, s.k || '']
  })
  const json = new TextEncoder().encode(JSON.stringify(arr))
  if (typeof CompressionStream === 'undefined') return 'j:' + b64(json)
  return 'z:' + b64(await pipe(json, new CompressionStream('deflate-raw')))
}

export async function unpackInk(s: string): Promise<Stroke[]> {
  if (!s) return []
  let raw: Uint8Array
  if (s.startsWith('j:')) raw = unb64(s.slice(2))
  else raw = await pipe(unb64(s.slice(2)), new DecompressionStream('deflate-raw'))
  const arr = JSON.parse(new TextDecoder().decode(raw)) as any[]
  return arr.map(([id, t, c, w, blockId, d, k]) => {
    const pts: number[] = []
    let x = 0, y = 0, p = 0
    for (let i = 0; i < d.length; i += 3) { x += d[i]; y += d[i + 1]; p += d[i + 2]; pts.push(x / 10, y / 10, p / 100) }
    return { id, t, c, w, pts, ...(blockId ? { blockId } : {}), ...(k ? { k } : {}) } as Stroke
  })
}
