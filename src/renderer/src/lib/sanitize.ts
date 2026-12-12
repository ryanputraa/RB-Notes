import { safeExternalUrl } from '../../../../shared/safeUrl'

// Cleans HTML before it enters the editor, both when pasted and when a saved
// note is loaded. Only plain formatting survives: no scripts, event handlers,
// styles, frames, forms or embedded objects, and links keep only web or mail
// addresses. DOMParser builds an inert document, so nothing in the input runs
// while it is being cleaned.

const KEEP = new Set([
  'A', 'B', 'STRONG', 'I', 'EM', 'U', 'S', 'STRIKE', 'DEL', 'INS', 'SUB', 'SUP', 'MARK',
  'SPAN', 'DIV', 'P', 'BR', 'HR', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6',
  'UL', 'OL', 'LI', 'BLOCKQUOTE', 'PRE', 'CODE',
  'TABLE', 'THEAD', 'TBODY', 'TFOOT', 'TR', 'TD', 'TH'
])

// Removed together with everything inside them.
const DROP = new Set([
  'SCRIPT', 'STYLE', 'IFRAME', 'FRAME', 'FRAMESET', 'OBJECT', 'EMBED', 'APPLET', 'LINK', 'META',
  'BASE', 'TEMPLATE', 'NOSCRIPT', 'SVG', 'MATH', 'FORM', 'INPUT', 'BUTTON', 'TEXTAREA', 'SELECT',
  'OPTION', 'AUDIO', 'VIDEO', 'SOURCE', 'TRACK', 'CANVAS', 'TITLE', 'HEAD', 'IMG', 'PICTURE', 'PORTAL'
])

// Classes the editor itself uses (checkboxes and their strike-through).
const KEEP_CLASSES = new Set(['cb', 'cb-strike'])

function cleanNode(node: Node, doc: Document): Node[] {
  if (node.nodeType === Node.TEXT_NODE) return [doc.createTextNode(node.textContent ?? '')]
  if (node.nodeType !== Node.ELEMENT_NODE) return []

  const el = node as Element
  const tag = el.tagName.toUpperCase()
  if (DROP.has(tag)) return []

  const children: Node[] = []
  el.childNodes.forEach((c) => children.push(...cleanNode(c, doc)))

  // Unknown but harmless wrappers (font, section, article...) keep their text.
  if (!KEEP.has(tag)) return children

  const out = doc.createElement(tag.toLowerCase())
  if (tag === 'A') {
    const href = safeExternalUrl(el.getAttribute('href'))
    if (!href) return children
    out.setAttribute('href', href)
  }
  const classes = (el.getAttribute('class') ?? '').split(/\s+/).filter((c) => KEEP_CLASSES.has(c))
  if (classes.length) out.setAttribute('class', classes.join(' '))
  children.forEach((c) => out.appendChild(c))
  return [out]
}

export function sanitizeHtml(html: string): string {
  if (!html) return ''
  const parsed = new DOMParser().parseFromString(html, 'text/html')
  const target = document.implementation.createHTMLDocument('')
  const box = target.createElement('div')
  parsed.body.childNodes.forEach((c) => cleanNode(c, target).forEach((n) => box.appendChild(n)))
  return box.innerHTML
}
