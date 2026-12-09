import { Block, uid } from '../types'

const text = (y: number, html: string, h = 90): Block => ({ id: uid(), type: 'text', x: 40, y, w: 1020, h, z: 1, data: { html } })

export const TEMPLATES: { id: string; name: string; build: () => Block[] }[] = [
  { id: 'blank', name: 'En blanco', build: () => [] },
  {
    id: 'clase', name: 'Concepto · por qué · fórmulas · ejemplo · ejercicios',
    build: () => [
      text(40, '<h2>Concepto</h2><p>Definí la idea en una o dos frases.</p>', 130),
      text(210, '<h2>¿Por qué importa?</h2><p>Dónde aparece, para qué sirve.</p>', 130),
      text(380, '<h2>Fórmulas</h2>', 60),
      { id: uid(), type: 'formula', x: 40, y: 450, w: 560, h: 130, z: 1, data: { lines: ['F=m\\cdot a'], stepwise: false } },
      text(620, '<h2>Ejemplo resuelto</h2><p>Planteo, datos y desarrollo.</p>', 130),
      { id: uid(), type: 'formula', x: 40, y: 770, w: 560, h: 330, z: 1, data: { lines: ['a=\\dfrac{F}{m}', 'a=\\dfrac{10\\,N}{2\\,kg}', 'a=5\\,\\dfrac{m}{s^2}'], stepwise: true } },
      text(1130, '<h2>Ejercicios</h2><ol><li>…</li><li>…</li><li>…</li></ol>', 200),
    ],
  },
]
