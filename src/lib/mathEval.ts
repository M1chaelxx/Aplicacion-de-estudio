import { create, all, type MathNode } from 'mathjs'

// math.js sin eval: se desactivan las funciones peligrosas del evaluador.
const math = create(all)
const safeParse = math.parse.bind(math) // se guarda antes de bloquear parse/evaluate para texto del usuario
const limited = {
  import: () => { throw new Error('no permitido') }, createUnit: () => { throw new Error('no permitido') },
  evaluate: () => { throw new Error('no permitido') }, parse: () => { throw new Error('no permitido') },
  simplify: () => { throw new Error('no permitido') }, derivative: () => { throw new Error('no permitido') },
}
math.import(limited, { override: true })

const reserved = new Set(['pi', 'e', 'PI', 'E', 'tau', 'i', 'Infinity', 'NaN', 'true', 'false', 'phi'])

/** Quita "y =", "f(x) =", "x(t) =" del comienzo. */
export function stripLhs(src: string): string {
  const m = src.match(/^\s*[A-Za-z_]\w*\s*(\(\s*\w+\s*\))?\s*=(?!=)(.*)$/)
  return (m ? m[2] : src).replace(/²/g, '^2').replace(/³/g, '^3').replace(/·/g, '*').replace(/,/g, '.').trim()
}

export interface Compiled { fn: (scope: Record<string, number>) => number; params: string[] }

export function compileExpr(src: string, variable: string): Compiled | null {
  try {
    const body = stripLhs(src)
    if (!body) return null
    const node: MathNode = safeParse(body)
    const params = new Set<string>()
    node.traverse((n: any, _path: string, parent: any) => {
      if (n.type === 'SymbolNode' && !(parent?.type === 'FunctionNode' && parent.fn === n)) {
        const name = n.name as string
        if (name !== variable && !reserved.has(name) && typeof (math as any)[name] !== 'function') params.add(name)
      }
    })
    const code = node.compile()
    return {
      params: [...params],
      fn: scope => {
        const v = code.evaluate(scope)
        return typeof v === 'number' ? v : NaN
      },
    }
  } catch { return null }
}

/** Evaluación segura de una expresión numérica simple (para tablas, etc.). */
export const evalNum = (src: string): number => {
  try { const v = safeParse(stripLhs(src)).compile().evaluate({}); return typeof v === 'number' ? v : NaN } catch { return NaN }
}
