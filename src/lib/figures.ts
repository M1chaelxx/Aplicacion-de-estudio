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

export type PhysKind = 'vector' | 'incline' | 'fbd' | 'kin' | 'polygon' | 'shape'
export interface FigureDef { id: string; name: string; cat: string; kind: PhysKind; w: number; h: number; data: any }

export const SHAPES: { id: string; name: string }[] = [
  { id: 'arrow', name: 'Flecha / vector' }, { id: 'darrow', name: 'Flecha doble' }, { id: 'line', name: 'Segmento' },
  { id: 'rect', name: 'Rectángulo' }, { id: 'circle', name: 'Círculo' }, { id: 'triangle', name: 'Triángulo' },
  { id: 'ramp', name: 'Rampa (triángulo recto)' }, { id: 'axes', name: 'Ejes x–y' }, { id: 'angle', name: 'Ángulo con arco' },
  { id: 'mass', name: 'Bloque (masa)' }, { id: 'ball', name: 'Esfera / partícula' }, { id: 'cart', name: 'Carrito' },
  { id: 'spring', name: 'Resorte' }, { id: 'pulley', name: 'Polea' }, { id: 'pendulum', name: 'Péndulo' },
  { id: 'wall', name: 'Pared / suelo' }, { id: 'rope', name: 'Cuerda' }, { id: 'carc', name: 'Flecha curva (giro)' },
]

export const FIGURES: FigureDef[] = [
  { id: 'vector', name: 'Vectores y suma', cat: 'Mecánica', kind: 'vector', w: 640, h: 420,
    data: { vs: [{ id: 'a', name: 'A', mag: 5, ang: 30, color: '#2f6fed' }, { id: 'b', name: 'B', mag: 4, ang: 120, color: '#d92d3a' }], sum: true, comps: true, scale: 40, unit: 'N', open: true } },
  { id: 'incline', name: 'Plano inclinado', cat: 'Mecánica', kind: 'incline', w: 720, h: 440,
    data: { ang: 30, m: 5, mu: 0.2, g: 9.8, forces: true, comps: true, open: true } },
  { id: 'fbd', name: 'Diagrama de cuerpo libre', cat: 'Mecánica', kind: 'fbd', w: 600, h: 420,
    data: { fs: [{ id: '1', name: 'P', mag: 50, ang: 270, color: '#d92d3a' }, { id: '2', name: 'N', mag: 50, ang: 90, color: '#1f9d55' }, { id: '3', name: 'F', mag: 30, ang: 0, color: '#2f6fed' }, { id: '4', name: 'Fr', mag: 10, ang: 180, color: '#e08a00' }], resultant: true, unit: 'N', scale: 2, open: true } },
  { id: 'kin', name: 'Ejes x–t, v–t, a–t', cat: 'Mecánica', kind: 'kin', w: 760, h: 520,
    data: { x0: 0, v0: 2, a: 1, tmax: 10, t: 4, open: true } },
  { id: 'polygon', name: 'Figura con ángulos', cat: 'Geometría', kind: 'polygon', w: 600, h: 420,
    data: { n: 3, pts: null, angles: true, lens: true, unit: 'cm', open: true } },
  ...SHAPES.map(s => ({ id: 'sh-' + s.id, name: s.name, cat: ['axes', 'angle', 'triangle', 'rect', 'circle', 'ramp', 'line'].includes(s.id) ? 'Geometría' : 'Elementos', kind: 'shape' as PhysKind,
    w: ['mass', 'ball', 'pulley', 'cart'].includes(s.id) ? 160 : 240, h: ['arrow', 'darrow', 'line', 'rope'].includes(s.id) ? 60 : 160,
    data: { shape: s.id, color: 'auto', label: ['arrow', 'darrow'].includes(s.id) ? 'F' : s.id === 'mass' ? 'm' : s.id === 'angle' ? 'θ' : '', sw: 3, fill: false, ang: 40 } })),
]
