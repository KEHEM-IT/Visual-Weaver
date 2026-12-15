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
  { id: 'nth-root', icon: 'ⁿ√', label: 'Nth root', a: 'x', b: '3', latex: (a: string, b: string) => `\sqrt[${b}]{${a}}` },
  { id: 'derivative', icon: 'd⁄dx', label: 'Derivative', a: 'f(x)', b: 'x', latex: (a: string, b: string) => `\frac{d}{d${b}}\left(${a}\right)` },
  { id: 'partial', icon: '∂', label: 'Partial derivative', a: 'f', b: 'x', latex: (a: string, b: string) => `\frac{\partial ${a}}{\partial ${b}}` },
  { id: 'absolute', icon: '|x|', label: 'Absolute value', a: 'x', latex: (a: string) => `\left|${a}\right|` },
  { id: 'log', icon: 'log', label: 'Logarithm', a: 'x', b: '10', latex: (a: string, b: string) => `\log_{${b}}\left(${a}\right)` },
  { id: 'vector', icon: 'v⃗', label: 'Vector', a: 'v', latex: (a: string) => `\vec{${a}}` },
  { id: 'product', icon: '∏', label: 'Product', a: 'a_i', b: 'n', latex: (a: string, b: string) => `\prod_{i=1}^{${b}} ${a}` },
  { id: 'inequality', icon: '≤', label: 'Less than or equal to', a: 'a', b: 'b', latex: (a: string, b: string) => `${a} \leq ${b}` },
  { id: 'pi', icon: 'π', label: 'Pi symbol', latex: () => '\\pi' },
  { id: 'infinity', icon: '∞', label: 'Infinity symbol', latex: () => '\\infty' },
] as const

export type MathToolId = typeof mathTools[number]['id']

export type MathValues = { id: MathToolId; a: string; b: string }

export function mathValueLabels(id: MathToolId): [string, string] {
  switch (id) {
    case 'fraction': return ['Numerator', 'Denominator']
    case 'root': case 'nth-root': return ['Radicand', 'Root index']
    case 'power': return ['Base', 'Exponent']
    case 'subscript': return ['Base', 'Subscript']
    case 'sum': case 'product': return ['Term', 'Upper bound']
    case 'integral': return ['Integrand', '']
    case 'limit': return ['Expression', 'Limit target']
    case 'matrix': return ['First cell', 'Second cell']
    case 'derivative': case 'partial': return ['Function', 'Variable']
    case 'log': return ['Argument', 'Base']
    case 'inequality': return ['Left side', 'Right side']
    default: return ['Expression', 'Second value']
  }
}

/** Recover operands from older or custom fractions without guessing from glyphs. */
export function fractionValues(latex: string): MathValues | null {
  const text = latex.trim()
  const start = /^\\(?:dfrac|tfrac|frac)\s*/.exec(text)
  if (!start) return null
  let index = start[0].length
  function group(): string | undefined {
    while (/\s/.test(text[index] ?? '')) index++
    if (text[index++] !== '{') return undefined
    const from = index
    let depth = 1
    for (; index < text.length; index++) {
      if (text[index] === '\\') { index++; continue }
      if (text[index] === '{') depth++
      if (text[index] === '}' && --depth === 0) return text.slice(from, index++)
    }
    return undefined
  }
  const a = group(), b = group()
  return a !== undefined && b !== undefined && !text.slice(index).trim() ? { id: 'fraction', a, b } : null
}
