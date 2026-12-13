/** Visible, ready-to-insert structures for the optional math toolbar. */
export const mathTools = [
  { id: 'fraction', icon: 'a⁄b', label: 'Fraction', a: 'a', b: 'b', latex: (a: string, b: string) => `\\frac{${a}}{${b}}` },
  { id: 'root', icon: '√', label: 'Square root', a: 'x', latex: (a: string) => `\\sqrt{${a}}` },
  { id: 'power', icon: 'xⁿ', label: 'Power', a: 'x', b: '2', latex: (a: string, b: string) => `{${a}}^{${b}}` },
  { id: 'subscript', icon: 'xᵢ', label: 'Math subscript', a: 'x', b: 'i', latex: (a: string, b: string) => `{${a}}_{${b}}` },
  { id: 'sum', icon: '∑', label: 'Summation', a: 'a_i', b: 'n', latex: (a: string, b: string) => `\\sum_{i=1}^{${b}} ${a}` },
  { id: 'integral', icon: '∫', label: 'Integral', a: 'f(x)', latex: (a: string) => `\\int ${a}\\,dx` },
  { id: 'limit', icon: 'lim', label: 'Limit', a: 'f(x)', b: '0', latex: (a: string, b: string) => `\\lim_{x\\to ${b}} ${a}` },
  { id: 'matrix', icon: '[⋮]', label: '2 × 2 matrix', a: 'a', b: 'b', latex: (a: string, b: string) => `\\begin{pmatrix}${a} & ${b} \\\\ c & d\\end{pmatrix}` },
  { id: 'pi', icon: 'π', label: 'Pi symbol', latex: () => '\\pi' },
  { id: 'infinity', icon: '∞', label: 'Infinity symbol', latex: () => '\\infty' },
] as const

export type MathToolId = typeof mathTools[number]['id']
