import { Block, uid } from '../types'

const text = (y: number, html: string, h = 90): Block => ({ id: uid(), type: 'text', x: 40, y, w: 1020, h, z: 1, data: { html } })

export const TEMPLATES: { id: string; name: string; build: () => Block[] }[] = [
  { id: 'blank', name: 'En blanco', build: () => [] },
  {
    id: 'clase', name: 'Concepto · por qué · fórmulas · ejemplo · ejercicios',
    build: () => [
      text(30, '<h2>Concepto</h2><p>Definí la idea en una o dos frases.</p>', 120),
      text(170, '<h2>¿Por qué importa?</h2><p>Dónde aparece, para qué sirve.</p>', 120),
      text(310, '<h2>Fórmulas</h2>', 50),
      { id: uid(), type: 'formula', x: 40, y: 370, w: 520, h: 110, z: 1, data: { lines: ['F=m\\cdot a'], stepwise: false } },
      text(500, '<h2>Ejemplo resuelto</h2><p>Planteo, datos y desarrollo.</p>', 120),
      { id: uid(), type: 'formula', x: 40, y: 640, w: 520, h: 200, z: 1, data: { lines: ['a=\\dfrac{F}{m}', 'a=\\dfrac{10\\,N}{2\\,kg}', 'a=5\\,\\dfrac{m}{s^2}'], stepwise: true } },
      text(870, '<h2>Ejercicios</h2><ol><li>…</li><li>…</li><li>…</li></ol>', 160),
    ],
  },
]
