export const MATH_NAMESPACE = 'http://www.w3.org/1998/Math/MathML'

// Presentation MathML only: no foreign content, hyperlinks, styles or event attributes.
const mathTags = new Set('math semantics annotation mrow mi mn mo mtext mspace mfrac msqrt mroot msub msup msubsup munder mover munderover mtable mtr mtd mstyle mpadded mphantom menclose mmultiscripts mprescripts none'.split(' '))
const mathAttrs = new Set('display displaystyle scriptlevel mathvariant stretchy symmetric fence separator largeop movablelimits accent accentunder form lspace rspace minsize maxsize width height depth voffset linethickness columnalign rowalign columnspacing rowspacing columnspan rowspan columnlines rowlines mathcolor mathbackground notation encoding'.split(' '))

export function cleanMath(node: Element): boolean {
  if (node.namespaceURI !== MATH_NAMESPACE || !mathTags.has(node.localName)) return false
  for (const attr of Array.from(node.attributes)) {
    if (attr.namespaceURI || !mathAttrs.has(attr.name) || (attr.name === 'encoding' && attr.value !== 'application/x-tex')) node.removeAttributeNode(attr)
  }
  for (const child of Array.from(node.childNodes)) {
    if (child.nodeType === 3) continue
    if (!(child instanceof Element) || node.localName === 'annotation' || !cleanMath(child)) child.remove()
  }
  return true
}

export type MathRenderer = (latex: string, options: { displayMode: boolean; output: 'mathml'; throwOnError: true; trust: false; maxExpand: number; maxSize: number }) => string

export function renderFormula(latex: string, displayMode: boolean, renderer?: MathRenderer): string {
  const value = latex.trim()
  if (!value || value.length > 4000) throw new Error('Enter a formula between 1 and 4,000 characters.')
  const render = renderer ?? (globalThis as typeof globalThis & { katex?: { renderToString: MathRenderer } }).katex?.renderToString
  if (!render) throw new Error('Math renderer not loaded. Load KaTeX before using the formula tool.')
  const template = document.createElement('template')
  template.innerHTML = render(value, { displayMode, output: 'mathml', throwOnError: true, trust: false, maxExpand: 500, maxSize: 20 })
  const math = template.content.querySelector('math')
  if (!math || !cleanMath(math)) throw new Error('The renderer did not return valid MathML.')
  math.setAttribute('display', displayMode ? 'block' : 'inline')
  return math.outerHTML
}
