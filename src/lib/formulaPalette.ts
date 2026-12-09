// [texto del botón (LaTeX para previsualizar), LaTeX a insertar, ayuda]. #? = hueco a completar.
export type PItem = [string, string, string]
export const PALETTE: { tab: string; groups: { name: string; items: PItem[] }[] }[] = [
  { tab: 'Cálculo', groups: [
    { name: 'Derivadas', items: [
      ['\\frac{d}{dx}', '\\frac{d}{dx}\\left(#?\\right)', 'Derivada'], ['\\frac{dy}{dx}', '\\frac{dy}{dx}', 'dy/dx'], ['\\frac{d^2y}{dx^2}', '\\frac{d^2y}{dx^2}', 'Derivada segunda'],
      ['\\frac{\\partial f}{\\partial x}', '\\frac{\\partial #?}{\\partial #?}', 'Derivada parcial'], ["f'(x)", "f'(x)", 'f prima'], ['\\dot{x}', '\\dot{#?}', 'Derivada temporal'], ['\\nabla f', '\\nabla #?', 'Gradiente'] ] },
    { name: 'Integrales', items: [
      ['\\int', '\\int #?\\,dx', 'Integral indefinida'], ['\\int_a^b', '\\int_{#?}^{#?} #?\\,dx', 'Integral definida'], ['\\iint', '\\iint #?\\,dA', 'Integral doble'], ['\\iiint', '\\iiint #?\\,dV', 'Integral triple'],
      ['\\oint', '\\oint #?\\,dl', 'Integral de línea'], ['\\left[\\,\\right]_a^b', '\\left[#?\\right]_{#?}^{#?}', 'Evaluar entre límites'] ] },
    { name: 'Límites y series', items: [
      ['\\lim_{x\\to a}', '\\lim_{#? \\to #?} #?', 'Límite'], ['\\lim_{x\\to\\infty}', '\\lim_{#? \\to \\infty} #?', 'Límite al infinito'], ['\\sum_{n=1}^{\\infty}', '\\sum_{#?}^{#?} #?', 'Sumatoria'], ['\\prod', '\\prod_{#?}^{#?} #?', 'Productoria'] ] },
  ] },
  { tab: 'Estructuras', groups: [
    { name: 'Álgebra', items: [
      ['\\frac{a}{b}', '\\frac{#?}{#?}', 'Fracción'], ['\\sqrt{x}', '\\sqrt{#?}', 'Raíz cuadrada'], ['\\sqrt[n]{x}', '\\sqrt[#?]{#?}', 'Raíz n-ésima'], ['x^n', '#?^{#?}', 'Potencia'], ['x_n', '#?_{#?}', 'Subíndice'], ['x_n^m', '#?_{#?}^{#?}', 'Sub y superíndice'],
      ['|x|', '\\left|#?\\right|', 'Valor absoluto'], ['(\\,)', '\\left(#?\\right)', 'Paréntesis'], ['[\\,]', '\\left[#?\\right]', 'Corchetes'], ['\\{\\,\\}', '\\left\\{#?\\right\\}', 'Llaves'], ['\\binom{n}{k}', '\\binom{#?}{#?}', 'Combinatoria'], ['n!', '#?!', 'Factorial'] ] },
    { name: 'Matrices y sistemas', items: [
      ['\\begin{pmatrix}a&b\\\\c&d\\end{pmatrix}', '\\begin{pmatrix}#?&#?\\\\#?&#?\\end{pmatrix}', 'Matriz 2×2'], ['\\begin{pmatrix}a&b&c\\\\d&e&f\\\\g&h&i\\end{pmatrix}', '\\begin{pmatrix}#?&#?&#?\\\\#?&#?&#?\\\\#?&#?&#?\\end{pmatrix}', 'Matriz 3×3'],
      ['\\begin{vmatrix}a&b\\\\c&d\\end{vmatrix}', '\\begin{vmatrix}#?&#?\\\\#?&#?\\end{vmatrix}', 'Determinante'], ['\\begin{cases}a\\\\b\\end{cases}', '\\begin{cases}#? & #?\\\\#? & #?\\end{cases}', 'Casos'], ['\\begin{pmatrix}x\\\\y\\end{pmatrix}', '\\begin{pmatrix}#?\\\\#?\\end{pmatrix}', 'Vector columna'] ] },
    { name: 'Marcas', items: [
      ['\\vec{v}', '\\vec{#?}', 'Vector'], ['\\hat{i}', '\\hat{#?}', 'Versor'], ['\\overline{x}', '\\overline{#?}', 'Barra / promedio'], ['\\overrightarrow{AB}', '\\overrightarrow{#?}', 'Vector AB'], ['\\underbrace{x}_{n}', '\\underbrace{#?}_{#?}', 'Llave inferior'], ['\\text{abc}', '\\text{#?}', 'Texto'] ] },
  ] },
  { tab: 'Funciones', groups: [
    { name: 'Trigonometría', items: [
      ['\\sin', '\\sin\\left(#?\\right)', 'Seno'], ['\\cos', '\\cos\\left(#?\\right)', 'Coseno'], ['\\tan', '\\tan\\left(#?\\right)', 'Tangente'], ['\\arcsin', '\\arcsin\\left(#?\\right)', 'Arco seno'], ['\\arccos', '\\arccos\\left(#?\\right)', 'Arco coseno'], ['\\arctan', '\\arctan\\left(#?\\right)', 'Arco tangente'],
      ['\\sin^2\\theta+\\cos^2\\theta=1', '\\sin^2\\theta+\\cos^2\\theta=1', 'Identidad pitagórica'] ] },
    { name: 'Exponenciales y logaritmos', items: [['e^x', 'e^{#?}', 'Exponencial'], ['\\ln', '\\ln\\left(#?\\right)', 'Logaritmo natural'], ['\\log_a', '\\log_{#?}\\left(#?\\right)', 'Logaritmo'], ['\\log', '\\log\\left(#?\\right)', 'Log decimal'], ['\\sinh', '\\sinh\\left(#?\\right)', 'Seno hiperbólico'], ['\\cosh', '\\cosh\\left(#?\\right)', 'Coseno hiperbólico'] ] },
    { name: 'Otras', items: [['\\max', '\\max\\left(#?\\right)', 'Máximo'], ['\\min', '\\min\\left(#?\\right)', 'Mínimo'], ['\\lfloor x\\rfloor', '\\lfloor #?\\rfloor', 'Parte entera'], ['\\operatorname{sgn}', '\\operatorname{sgn}\\left(#?\\right)', 'Signo'] ] },
  ] },
  { tab: 'Símbolos', groups: [
    { name: 'Letras griegas', items: ['\\alpha','\\beta','\\gamma','\\delta','\\varepsilon','\\zeta','\\eta','\\theta','\\lambda','\\mu','\\nu','\\xi','\\pi','\\rho','\\sigma','\\tau','\\varphi','\\chi','\\psi','\\omega','\\Gamma','\\Delta','\\Theta','\\Lambda','\\Sigma','\\Phi','\\Psi','\\Omega'].map(g => [g, g + ' ', ''] as PItem) },
    { name: 'Operadores y relaciones', items: [['\\pm','\\pm ',''],['\\mp','\\mp ',''],['\\times','\\times ',''],['\\cdot','\\cdot ',''],['\\div','\\div ',''],['\\approx','\\approx ',''],['\\neq','\\neq ',''],['\\leq','\\leq ',''],['\\geq','\\geq ',''],['\\ll','\\ll ',''],['\\gg','\\gg ',''],['\\propto','\\propto ',''],['\\equiv','\\equiv ',''],['\\sim','\\sim ',''],['\\perp','\\perp ',''],['\\parallel','\\parallel ',''],['\\angle','\\angle ',''],['\\triangle','\\triangle ',''],['^{\\circ}','^{\\circ}','Grados']] },
    { name: 'Lógica y conjuntos', items: [['\\in','\\in ',''],['\\notin','\\notin ',''],['\\subset','\\subset ',''],['\\cup','\\cup ',''],['\\cap','\\cap ',''],['\\emptyset','\\emptyset ',''],['\\forall','\\forall ',''],['\\exists','\\exists ',''],['\\Rightarrow','\\Rightarrow ',''],['\\Leftrightarrow','\\Leftrightarrow ',''],['\\to','\\to ',''],['\\leftarrow','\\leftarrow ',''],['\\infty','\\infty ',''],['\\partial','\\partial ',''],['\\nabla','\\nabla ',''],['\\mathbb{R}','\\mathbb{R}',''],['\\mathbb{N}','\\mathbb{N}',''],['\\mathbb{Z}','\\mathbb{Z}','']] },
    { name: 'Unidades', items: [['\\,\\mathrm{m}','\\,\\mathrm{m}',''],['\\,\\mathrm{s}','\\,\\mathrm{s}',''],['\\,\\mathrm{kg}','\\,\\mathrm{kg}',''],['\\,\\mathrm{N}','\\,\\mathrm{N}',''],['\\,\\mathrm{J}','\\,\\mathrm{J}',''],['\\,\\mathrm{W}','\\,\\mathrm{W}',''],['\\,\\frac{\\mathrm{m}}{\\mathrm{s}}','\\,\\frac{\\mathrm{m}}{\\mathrm{s}}','m/s'],['\\,\\frac{\\mathrm{m}}{\\mathrm{s}^2}','\\,\\frac{\\mathrm{m}}{\\mathrm{s}^2}','m/s²'],['\\,\\mathrm{Pa}','\\,\\mathrm{Pa}',''],['\\,\\Omega','\\,\\Omega',''],['\\,\\mathrm{V}','\\,\\mathrm{V}',''],['\\,\\mathrm{A}','\\,\\mathrm{A}','']] },
  ] },
  { tab: 'Fórmulas hechas', groups: [
    { name: 'Cinemática', items: [['v=\\frac{\\Delta x}{\\Delta t}','v=\\frac{\\Delta x}{\\Delta t}','Velocidad media'],['x=x_0+v\\,t','x=x_0+v\\,t','MRU'],['x=x_0+v_0t+\\frac{1}{2}at^2','x=x_0+v_0t+\\frac{1}{2}at^2','MRUV posición'],['v=v_0+a\\,t','v=v_0+a\\,t','MRUV velocidad'],['v^2=v_0^2+2a\\Delta x','v^2=v_0^2+2a\\Delta x','Torricelli'],['a_c=\\frac{v^2}{R}','a_c=\\frac{v^2}{R}','Aceleración centrípeta']] },
    { name: 'Dinámica y energía', items: [['\\vec F=m\\vec a','\\vec F=m\\vec a','2.ª ley de Newton'],['P=m\\,g','P=m\\,g','Peso'],['F_r=\\mu N','F_r=\\mu N','Rozamiento'],['W=F\\,d\\cos\\theta','W=F\\,d\\cos\\theta','Trabajo'],['E_c=\\frac{1}{2}mv^2','E_c=\\frac{1}{2}mv^2','Energía cinética'],['E_p=mgh','E_p=mgh','Energía potencial'],['p=m\\,v','p=m\\,v','Cantidad de movimiento'],['F=G\\frac{m_1m_2}{r^2}','F=G\\frac{m_1m_2}{r^2}','Gravitación']] },
    { name: 'Electricidad', items: [['V=I\\,R','V=I\\,R','Ley de Ohm'],['P=V\\,I','P=V\\,I','Potencia eléctrica'],['F=k\\frac{q_1q_2}{r^2}','F=k\\frac{q_1q_2}{r^2}','Ley de Coulomb']] },
    { name: 'Matemática', items: [['x=\\frac{-b\\pm\\sqrt{b^2-4ac}}{2a}','x=\\frac{-b\\pm\\sqrt{b^2-4ac}}{2a}','Fórmula cuadrática'],['a^2+b^2=c^2','a^2+b^2=c^2','Pitágoras'],['\\frac{d}{dx}x^n=nx^{n-1}','\\frac{d}{dx}x^n=nx^{n-1}','Derivada de potencia'],['\\int x^n\\,dx=\\frac{x^{n+1}}{n+1}+C','\\int x^n\\,dx=\\frac{x^{n+1}}{n+1}+C','Integral de potencia'],['A=\\pi r^2','A=\\pi r^2','Área del círculo'],['\\sin\\alpha=\\frac{\\text{opuesto}}{\\text{hipotenusa}}','\\sin\\alpha=\\frac{\\text{opuesto}}{\\text{hipotenusa}}','Seno']] },
  ] },
]
