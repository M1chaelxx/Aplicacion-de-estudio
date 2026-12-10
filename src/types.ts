export type Background = 'plain' | 'grid' | 'grid-s' | 'grid-l' | 'mm' | 'dots' | 'lines' | 'lines-n' | 'lines-w' | 'iso' | 'music' | 'cornell' | 'axes'
export type BlockType = 'text' | 'formula' | 'graph' | 'physics' | 'image' | 'draw' | 'instrument'

export interface Subject { id: string; name: string; color: string; order: number; updatedAt: number; deleted?: boolean }
export interface Unit { id: string; subjectId: string; name: string; auto?: boolean; order: number; updatedAt: number; deleted?: boolean }
export interface Note { id: string; unitId: string; title: string; author?: string; shareToken?: string; pageIds: string[]; updatedAt: number; deleted?: boolean }

/** Trazo: pts = [x,y,presión, x,y,presión, ...] en coordenadas de la hoja. */
export interface Stroke {
  id: string
  t: 'pen' | 'hl'
  k?: string           // tipo de lápiz (lapiz, boli, pluma, pincel, marcador, grafito)
  c: string            // color ('auto' = color de texto del tema)
  w: number            // grosor
  pts: number[]
  blockId?: string     // si pertenece a un bloque de dibujo, pts son relativas al bloque
}

export interface Block {
  id: string
  type: BlockType
  x: number; y: number; w: number; h: number; z: number
  rot?: number         // giro en grados
  data: any
}

export type PageSize = 'continua' | 'a4' | 'a4l' | 'a3' | 'a3l' | 'a5' | 'b5' | 'carta' | 'cartal' | 'oficio' | 'tarjeta' | 'std43' | 'wide' | 'cuadrada' | 'infinita'
export const PAGE_SIZES: Record<PageSize, { name: string; w: number; h: number }> = {
  continua: { name: 'Hoja continua (crece hacia abajo)', w: 1100, h: 1500 },
  a4: { name: 'A4 vertical', w: 1100, h: 1556 },
  a4l: { name: 'A4 horizontal', w: 1556, h: 1100 },
  a3: { name: 'A3 vertical', w: 1556, h: 2200 },
  a3l: { name: 'A3 horizontal', w: 2200, h: 1556 },
  a5: { name: 'A5 vertical', w: 780, h: 1100 },
  b5: { name: 'B5 vertical (cuaderno)', w: 990, h: 1406 },
  carta: { name: 'Carta (Letter) vertical', w: 1100, h: 1424 },
  cartal: { name: 'Carta horizontal', w: 1424, h: 1100 },
  oficio: { name: 'Oficio vertical', w: 1100, h: 1680 },
  tarjeta: { name: 'Ficha / tarjeta 3:2', w: 1100, h: 733 },
  std43: { name: 'Pantalla 4:3', w: 1400, h: 1050 },
  wide: { name: 'Pantalla / pizarra 16:9', w: 1600, h: 900 },
  cuadrada: { name: 'Cuadrada', w: 1100, h: 1100 },
  infinita: { name: 'Pizarra infinita', w: 1100, h: 1500 },
}
export interface View { x: number; y: number; z: number }

export interface Page {
  id: string
  noteId: string
  background: Background
  size?: PageSize          // por defecto 'continua'
  width?: number           // por defecto 1100
  height: number
  blocks: Block[]
  ink: Stroke[]
  text: string          // texto plano para el buscador
  updatedAt: number
  deleted?: boolean
}

export interface ImageRec { id: string; src: string; updatedAt: number }

export const PAGE_W = 1100
export const pageW = (p: { width?: number }) => p.width ?? PAGE_W
export const isInf = (p: { size?: string }) => p.size === 'infinita'
export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4)
