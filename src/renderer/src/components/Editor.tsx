import { useRef, useEffect, useCallback } from 'react'
import type { Note, Theme } from '../lib/types'

interface Props {
  note: Note | null
  theme: Theme
  onContentChange: (html: string) => void
}

export default function Editor({ note, theme, onContentChange }: Props): JSX.Element {
  const editorRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (editorRef.current) {
      editorRef.current.innerHTML = note?.content ?? ''
    }
  }, [note?.id]) // eslint-disable-line react-hooks/exhaustive-deps

  const handleInput = useCallback((): void => {
    if (!editorRef.current) return
    processMarkdown(editorRef.current)
    onContentChange(editorRef.current.innerHTML)
  }, [onContentChange])

  // Strip ALL inline styles and font tags on paste — prevents color:black
  // from web/Word overriding dark mode text color.
  const handlePaste = useCallback((e: React.ClipboardEvent<HTMLDivElement>): void => {
    e.preventDefault()
    const html = e.clipboardData.getData('text/html')
    const text = e.clipboardData.getData('text/plain')
    if (html) {
      const clean = html
        .replace(/\s*style="[^"]*"/gi, '')
        .replace(/\s*style='[^']*'/gi, '')
        .replace(/<font[^>]*>/gi, '')
        .replace(/<\/font>/gi, '')
      document.execCommand('insertHTML', false, clean)
    } else {
      document.execCommand('insertText', false, text)
    }
    if (editorRef.current) onContentChange(editorRef.current.innerHTML)
  }, [onContentChange])

  // Clicking ☐ → ☑: wrap everything after it in the same block with <s>.
  // Clicking ☑ → ☐: unwrap the <s>.
  const handleClick = useCallback((e: React.MouseEvent<HTMLDivElement>): void => {
    const target = e.target as HTMLElement
    if (!target.classList.contains('cb')) return

    const isChecked = target.textContent === '☑'
    target.textContent = isChecked ? '☐' : '☑'

    if (!isChecked) {
      // Collect all siblings after the ☐ and wrap in <s>
      const siblings: Node[] = []
      let next = target.nextSibling
      while (next) {
        siblings.push(next)
        next = next.nextSibling
      }
      if (siblings.length > 0) {
        const s = document.createElement('s')
        s.className = 'cb-strike'
        target.parentNode!.insertBefore(s, siblings[0])
        siblings.forEach(sib => s.appendChild(sib))
      }
    } else {
      // Unwrap any <s class="cb-strike"> siblings after the ☑
      let next: ChildNode | null = target.nextSibling
      while (next) {
        const after = next.nextSibling
        const el = next as HTMLElement
        if (el.classList?.contains('cb-strike')) {
          while (el.firstChild) el.parentNode!.insertBefore(el.firstChild, el)
          el.parentNode!.removeChild(el)
        }
        next = after
      }
    }

    if (editorRef.current) onContentChange(editorRef.current.innerHTML)
  }, [onContentChange])

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLDivElement>): void => {
      const sel = window.getSelection()
      if (!sel || !editorRef.current) return

      if (e.ctrlKey || e.metaKey) {
        switch (e.key.toLowerCase()) {
          case 'b':
            e.preventDefault()
            document.execCommand('bold')
            onContentChange(editorRef.current.innerHTML)
            return
          case 'i':
            e.preventDefault()
            document.execCommand('italic')
            onContentChange(editorRef.current.innerHTML)
            return
          case 'u':
            e.preventDefault()
            document.execCommand('strikeThrough')
            onContentChange(editorRef.current.innerHTML)
            return
          case 'z':
            setTimeout(() => {
              if (editorRef.current) onContentChange(editorRef.current.innerHTML)
            }, 0)
            return
        }
      }

      // Enter inside code block — let browser handle, input will sync
      if (e.key === 'Enter' && !e.shiftKey) {
        const node = sel.focusNode
        const el = (node?.nodeType === Node.TEXT_NODE ? node.parentElement : node) as HTMLElement
        if (el?.closest?.('pre')) return
      }
    },
    [onContentChange]
  )

  useEffect(() => {
    const w = window as Window & { _editorCmd?: (cmd: string) => void }
    w._editorCmd = (cmd: string) => {
      if (!editorRef.current) return
      editorRef.current.focus()

      switch (cmd) {
        case 'h1':
          document.execCommand('formatBlock', false, 'h1')
          break
        case 'h2':
          document.execCommand('formatBlock', false, 'h2')
          break
        case 'bold':
          document.execCommand('bold')
          break
        case 'italic':
          document.execCommand('italic')
          break
        case 'strikethrough':
          document.execCommand('strikeThrough')
          break
        case 'todo':
          insertTodo(editorRef.current, onContentChange)
          return
      }

      onContentChange(editorRef.current.innerHTML)
    }
    return () => { delete (window as Window & { _editorCmd?: unknown })._editorCmd }
  }, [onContentChange])

  return (
    <div className="flex-1 overflow-y-auto overflow-x-hidden">
      <div
        ref={editorRef}
        contentEditable
        suppressContentEditableWarning
        spellCheck={false}
        data-placeholder="Start typing your notes…"
        className={`note-editor p-4 min-h-full
          ${theme === 'dark' ? 'text-white/82' : 'text-[#1a1e28]'}
        `}
        onInput={handleInput}
        onKeyDown={handleKeyDown}
        onPaste={handlePaste}
        onClick={handleClick}
        onDrop={(e) => e.preventDefault()}
      />
    </div>
  )
}

// ── Markdown shortcuts ───────────────────────────────────────────────────────

function getBlockElement(node: Node, container: HTMLElement): HTMLElement | null {
  let cur: Node | null = node
  while (cur && cur.parentNode !== container) cur = cur.parentNode
  if (!cur || cur === container) return null
  return cur as HTMLElement
}

function processMarkdown(container: HTMLElement): void {
  const sel = window.getSelection()
  if (!sel || sel.rangeCount === 0) return

  const range = sel.getRangeAt(0)
  if (!range.collapsed) return

  const textNode = range.startContainer
  if (textNode.nodeType !== Node.TEXT_NODE) return

  const text = textNode.textContent ?? ''
  const offset = range.startOffset
  const before = text.slice(0, offset)

  const boldM = /\*\*([^*\n]+)\*\*$/.exec(before)
  if (boldM) {
    applyInlineFormat(textNode, boldM, boldM[0].length, 'strong', sel, offset)
    return
  }

  const italicM = /\*([^*\n]+)\*$/.exec(before)
  if (italicM) {
    const start = before.length - italicM[0].length
    if (start === 0 || before[start - 1] !== '*') {
      applyInlineFormat(textNode, italicM, italicM[0].length, 'em', sel, offset)
      return
    }
  }

  const block = getBlockElement(textNode, container)
  if (block && block.textContent?.trim() === '```') {
    const pre = document.createElement('pre')
    const code = document.createElement('code')
    code.className = 'code-block'
    code.contentEditable = 'true'
    pre.appendChild(code)
    block.replaceWith(pre)
    const r = document.createRange()
    r.setStart(code, 0)
    r.collapse(true)
    sel.removeAllRanges()
    sel.addRange(r)
    return
  }

  if (block && block.textContent === '- ') {
    block.innerHTML = ''
    const bulletNode = document.createTextNode('• ')
    block.appendChild(bulletNode)
    const r = document.createRange()
    r.setStart(bulletNode, 2)
    r.collapse(true)
    sel.removeAllRanges()
    sel.addRange(r)
    return
  }
}

function applyInlineFormat(
  textNode: Node,
  match: RegExpExecArray,
  matchLen: number,
  tag: 'strong' | 'em',
  sel: Selection,
  offset: number
): void {
  const parent = textNode.parentNode!
  const text = textNode.textContent ?? ''
  const matchStart = offset - matchLen
  const el = document.createElement(tag)
  el.textContent = match[1]
  const beforeNode = document.createTextNode(text.slice(0, matchStart))
  const afterNode = document.createTextNode(text.slice(offset) || '\u200B')
  parent.insertBefore(beforeNode, textNode)
  parent.insertBefore(el, textNode)
  parent.insertBefore(afterNode, textNode)
  parent.removeChild(textNode)
  const r = document.createRange()
  r.setStart(afterNode, 0)
  r.collapse(true)
  sel.removeAllRanges()
  sel.addRange(r)
}

// ── Checkbox ─────────────────────────────────────────────────────────────────
// ☐ is a plain inline span. No wrapper divs. Place it anywhere.
// Click toggles ☐↔☑ and wraps/unwraps siblings in <s>.

function insertTodo(container: HTMLElement, onContentChange: (html: string) => void): void {
  const sel = window.getSelection()

  const cb = document.createElement('span')
  cb.className = 'cb'
  cb.contentEditable = 'false'
  cb.textContent = '☐'

  const space = document.createTextNode('\u00A0') // non-breaking space after symbol

  if (sel && sel.rangeCount > 0) {
    const range = sel.getRangeAt(0)
    range.collapse(true) // go to start of selection
    range.insertNode(space)
    range.insertNode(cb)
    // Place cursor after the space
    const newRange = document.createRange()
    newRange.setStartAfter(space)
    newRange.collapse(true)
    sel.removeAllRanges()
    sel.addRange(newRange)
  } else {
    container.appendChild(cb)
    container.appendChild(space)
  }

  onContentChange(container.innerHTML)
}
