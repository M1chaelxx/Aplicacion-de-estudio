export const defaultGraph = () => ({
  fns: [{ id: 'f1', expr: 'x^2', color: '#2f6fed', on: true }],
  params: {} as Record<string, { v: number; min: number; max: number }>,
  vr: 'x', bbox: [-6, 5, 6, -4], xl: 'x', yl: 'y', xu: '', yu: '',
  grid: true, inter: true, roots: false, table: false, t0: -3, dt: 1, n: 7, open: true,
})

export const GRAPH_PRESETS: { name: string; data: () => any }[] = [
  { name: 'MRUV: x(t)=x0+v0·t+½·a·t²', data: () => ({ ...defaultGraph(),
    fns: [{ id: 'f1', expr: 'x(t)=x0+v0*t+0.5*a*t^2', color: '#2f6fed', on: true }], vr: 't', bbox: [-1, 30, 10, -10],
    params: { x0: { v: 0, min: -10, max: 20, }, v0: { v: 2, min: -10, max: 10 }, a: { v: 1, min: -5, max: 5 } },
    xl: 't', xu: 's', yl: 'x', yu: 'm', table: true, t0: 0, dt: 1, n: 8 }) },
  { name: 'MRU y MRUV juntos (intersección = encuentro)', data: () => ({ ...defaultGraph(),
    fns: [{ id: 'f1', expr: 'xA=0+4*t', color: '#2f6fed', on: true }, { id: 'f2', expr: 'xB=30-2*t+0.5*a*t^2', color: '#d92d3a', on: true }],
    vr: 't', bbox: [-1, 60, 12, -10], params: { a: { v: 1, min: -4, max: 4 } }, xl: 't', xu: 's', yl: 'x', yu: 'm' }) },
  { name: 'Parábola: y=a·x²+b·x+c', data: () => ({ ...defaultGraph(),
    fns: [{ id: 'f1', expr: 'a*x^2+b*x+c', color: '#2f6fed', on: true }], roots: true,
    params: { a: { v: 1, min: -5, max: 5 }, b: { v: 0, min: -10, max: 10 }, c: { v: -2, min: -10, max: 10 } } }) },
  { name: 'Onda: y=A·sen(ω·x+φ)', data: () => ({ ...defaultGraph(),
    fns: [{ id: 'f1', expr: 'A*sin(w*x+p)', color: '#1f9d55', on: true }], bbox: [-7, 4, 7, -4],
    params: { A: { v: 2, min: 0, max: 4 }, w: { v: 1, min: 0, max: 5 }, p: { v: 0, min: -3.14, max: 3.14 } } }) },
  { name: 'Velocidad v(t)=v0+a·t', data: () => ({ ...defaultGraph(),
    fns: [{ id: 'f1', expr: 'v0+a*t', color: '#e08a00', on: true }], vr: 't', bbox: [-1, 20, 10, -10],
    params: { v0: { v: 2, min: -10, max: 10 }, a: { v: 1, min: -5, max: 5 } }, xl: 't', xu: 's', yl: 'v', yu: 'm/s' }) },
]

export type PhysKind = 'vector' | 'incline' | 'fbd' | 'kin' | 'polygon' | 'angle' | 'shape' | 'instrument'
export interface FigureDef { id: string; name: string; cat: string; kind: PhysKind; w: number; h: number; data: any }

export const CATS = ['Mecánica', 'Geometría plana', 'Cuerpos geométricos', 'Instrumentos', 'Elementos de física']

// [id, nombre, categoría, ancho, alto]
export const SHAPES: [string, string, string, number, number][] = [
  ['triangle', 'Triángulo', 'Geometría plana', 240, 180], ['tri-eq', 'Triángulo equilátero', 'Geometría plana', 240, 220], ['tri-iso', 'Triángulo isósceles', 'Geometría plana', 220, 200],
  ['tri-right', 'Triángulo rectángulo', 'Geometría plana', 240, 180], ['square', 'Cuadrado', 'Geometría plana', 200, 200], ['rect', 'Rectángulo', 'Geometría plana', 260, 160],
  ['rhombus', 'Rombo', 'Geometría plana', 240, 180], ['parallelogram', 'Paralelogramo', 'Geometría plana', 280, 160], ['trapezoid', 'Trapecio', 'Geometría plana', 280, 160],
  ['pentagon', 'Pentágono', 'Geometría plana', 220, 210], ['hexagon', 'Hexágono', 'Geometría plana', 240, 210], ['octagon', 'Octógono', 'Geometría plana', 220, 220],
  ['circle', 'Círculo', 'Geometría plana', 200, 200], ['semicircle', 'Semicírculo', 'Geometría plana', 260, 150], ['sector', 'Sector circular', 'Geometría plana', 220, 200], ['ring', 'Corona circular', 'Geometría plana', 200, 200],
  ['angle', 'Ángulo con arco', 'Geometría plana', 260, 190], ['parallels', 'Paralelas y transversal', 'Geometría plana', 300, 190], ['perp', 'Rectas perpendiculares', 'Geometría plana', 220, 200],
  ['line', 'Segmento', 'Geometría plana', 260, 60], ['axes', 'Ejes x–y', 'Geometría plana', 260, 220], ['grid2d', 'Plano cartesiano', 'Geometría plana', 360, 300], ['numline', 'Recta numérica', 'Geometría plana', 420, 90],
  ['cube', 'Cubo', 'Cuerpos geométricos', 220, 220], ['prism', 'Prisma rectangular', 'Cuerpos geométricos', 280, 200], ['pyramid', 'Pirámide', 'Cuerpos geométricos', 240, 220],
  ['cylinder', 'Cilindro', 'Cuerpos geométricos', 200, 240], ['cone', 'Cono', 'Cuerpos geométricos', 200, 240], ['sphere', 'Esfera', 'Cuerpos geométricos', 210, 210],
  ['arrow', 'Flecha / vector', 'Elementos de física', 240, 60], ['darrow', 'Flecha doble', 'Elementos de física', 240, 60], ['carc', 'Flecha curva (giro)', 'Elementos de física', 180, 180],
  ['mass', 'Bloque (masa)', 'Elementos de física', 160, 130], ['ball', 'Esfera / partícula', 'Elementos de física', 130, 130], ['cart', 'Carrito', 'Elementos de física', 200, 120],
  ['spring', 'Resorte', 'Elementos de física', 260, 90], ['pulley', 'Polea', 'Elementos de física', 160, 200], ['pendulum', 'Péndulo', 'Elementos de física', 200, 240],
  ['wall', 'Pared / suelo', 'Elementos de física', 280, 50], ['rope', 'Cuerda', 'Elementos de física', 260, 60], ['ramp', 'Rampa (triángulo recto)', 'Elementos de física', 240, 160],
]

export const FIGURES: FigureDef[] = [
  { id: 'vector', name: 'Vectores y suma', cat: 'Mecánica', kind: 'vector', w: 700, h: 440,
    data: { vs: [{ id: 'a', name: 'A', mag: 5, ang: 30, color: '#2f6fed' }, { id: 'b', name: 'B', mag: 4, ang: 120, color: '#d92d3a' }], sum: true, comps: true, scale: 40, unit: 'N', open: true } },
  { id: 'incline', name: 'Plano inclinado', cat: 'Mecánica', kind: 'incline', w: 780, h: 460, data: { ang: 30, m: 5, mu: 0.2, g: 9.8, forces: true, comps: true, open: true } },
  { id: 'fbd', name: 'Diagrama de cuerpo libre', cat: 'Mecánica', kind: 'fbd', w: 700, h: 440,
    data: { fs: [{ id: '1', name: 'P', mag: 50, ang: 270, color: '#d92d3a' }, { id: '2', name: 'N', mag: 50, ang: 90, color: '#1f9d55' }, { id: '3', name: 'F', mag: 30, ang: 0, color: '#2f6fed' }, { id: '4', name: 'Fr', mag: 10, ang: 180, color: '#e08a00' }], sum: true, unit: 'N', scale: 2, open: true } },
  { id: 'kin', name: 'Ejes x–t, v–t, a–t', cat: 'Mecánica', kind: 'kin', w: 820, h: 540, data: { x0: 0, v0: 2, a: 1, tmax: 10, t: 4, open: true } },
  { id: 'angle', name: 'Ángulo medible (arrastrable)', cat: 'Geometría plana', kind: 'angle', w: 660, h: 440, data: { v: [190, 330], p1: [560, 330], p2: [367, 153], label: 'α', snap: 1, guides: false, color: 'auto', open: true } },
  { id: 'polygon', name: 'Figura con ángulos (arrastrable)', cat: 'Geometría plana', kind: 'polygon', w: 700, h: 440, data: { n: 3, pts: null, angles: true, lens: true, unit: 'cm', open: true } },
  ...SHAPES.map(([id, name, cat, w, h]) => ({ id: 'sh-' + id, name, cat, kind: 'shape' as PhysKind, w, h,
    data: { shape: id, color: 'auto', label: ['arrow', 'darrow'].includes(id) ? 'F' : id === 'mass' ? 'm' : id === 'angle' ? 'θ' : '', sw: 3, fill: false, ang: 40 } })),
  { id: 'ins-ruler', name: 'Regla 15 cm', cat: 'Instrumentos', kind: 'instrument', w: 640, h: 64, data: { kind: 'ruler' } },
  { id: 'ins-ruler2', name: 'Regla 25 cm', cat: 'Instrumentos', kind: 'instrument', w: 1040, h: 64, data: { kind: 'ruler' } },
  { id: 'ins-sq45', name: 'Escuadra 45°', cat: 'Instrumentos', kind: 'instrument', w: 360, h: 360, data: { kind: 'square' } },
  { id: 'ins-sq60', name: 'Escuadra 30°–60°', cat: 'Instrumentos', kind: 'instrument', w: 520, h: 300, data: { kind: 'square' } },
  { id: 'ins-prot', name: 'Transportador', cat: 'Instrumentos', kind: 'instrument', w: 420, h: 232, data: { kind: 'protractor' } },
  { id: 'ins-compass', name: 'Compás (traza arcos)', cat: 'Instrumentos', kind: 'instrument', w: 580, h: 330, data: { kind: 'compass', r: 3, a0: 0, a1: 360 } },
]
