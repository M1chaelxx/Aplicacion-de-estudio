export type Background = 'plain' | 'grid' | 'lines' | 'axes'
export type BlockType = 'text' | 'formula' | 'graph' | 'physics' | 'image' | 'draw'

export interface Subject { id: string; name: string; color: string; order: number; updatedAt: number; deleted?: boolean }
export interface Unit { id: string; subjectId: string; name: string; order: number; updatedAt: number; deleted?: boolean }
export interface Note { id: string; unitId: string; title: string; author?: string; pageIds: string[]; updatedAt: number; deleted?: boolean }

/** Trazo: pts = [x,y,presión, x,y,presión, ...] en coordenadas de la hoja. */
export interface Stroke {
  id: string
  t: 'pen' | 'hl'
  c: string            // color ('auto' = color de texto del tema)
  w: number            // grosor
  pts: number[]
  blockId?: string     // si pertenece a un bloque de dibujo, pts son relativas al bloque
}

export interface Block {
  id: string
  type: BlockType
  x: number; y: number; w: number; h: number; z: number
  data: any
}

export interface Page {
  id: string
  noteId: string
  background: Background
  height: number
  blocks: Block[]
  ink: Stroke[]
  text: string          // texto plano para el buscador
  updatedAt: number
  deleted?: boolean
}

export interface ImageRec { id: string; src: string; updatedAt: number }

export const PAGE_W = 1100
export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4)
