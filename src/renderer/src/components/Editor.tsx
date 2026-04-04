import { useRef, useEffect, useCallback } from 'react'
import type { Note, Theme } from '../lib/types'

interface Props {
  note: Note | null
  theme: Theme
  onContentChange: (html: string) => void
}

export default function Editor({ note, theme, onContentChange }: Props): JSX.Element {
  const editorRef = useRef<HTMLDivElement>(null)

  // Load note content when note id changes
  useEffect(() => {
    if (editorRef.current) {
      editorRef.current.innerHTML = note?.content ?? ''
      attachTodoListeners(editorRef.current, onContentChange)
    }
  }, [note?.id]) // eslint-disable-line react-hooks/exhaustive-deps

  const handleInput = useCallback((): void => {
    if (!editorRef.current) return
    processMarkdown(editorRef.current)
    onContentChange(editorRef.current.innerHTML)
  }, [onContentChange])

  // Strip inline font-size/font-family from pasted content so CSS vars apply
  const handlePaste = useCallback((e: React.ClipboardEvent<HTMLDivElement>): void => {
    e.preventDefault()
    const html = e.clipboardData.getData('text/html')
    const text = e.clipboardData.getData('text/plain')
    if (html) {
      const clean = html
        .replace(/font-size\s*:[^;}"']+[;}"']?/gi, '')
        .replace(/font-family\s*:[^;}"']+[;}"']?/gi, '')
        .replace(/line-height\s*:[^;}"']+[;}"']?/gi, '')
      document.execCommand('insertHTML', false, clean)
    } else {
      document.execCommand('insertText', false, text)
    }
    if (editorRef.current) onContentChange(editorRef.current.innerHTML)
  }, [onContentChange])

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLDivElement>): void => {
      const sel = window.getSelection()
      if (!sel || !editorRef.current) return

      // ── Keyboard shortcuts ──────────────────────────────────────────────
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

      // ── Enter inside todo-text: create new todo ──────────────────────────
      if (e.key === 'Enter' && !e.shiftKey) {
        const node = sel.focusNode
        const el = node?.nodeType === Node.TEXT_NODE ? node.parentElement : (node as HTMLElement)
        if (el?.classList.contains('todo-text')) {
          e.preventDefault()
          const line = el.closest('.todo-line')
          if (line) insertTodoAfter(line as HTMLElement, editorRef.current, onContentChange)
          return
        }
        // Enter inside code block — allow but sync
        const codeEl = (node?.nodeType === Node.TEXT_NODE ? node.parentElement : node as HTMLElement)
        if (codeEl?.closest('pre')) return // let browser handle, input will sync
      }

      // ── Backspace at start of empty todo-text: unwrap ────────────────────
      if (e.key === 'Backspace' && sel.anchorOffset === 0) {
        const node = sel.focusNode
        const el = node?.nodeType === Node.TEXT_NODE ? node.parentElement : (node as HTMLElement)
        if (el?.classList.contains('todo-text') && el.textContent === '') {
          e.preventDefault()
          const line = el.closest('.todo-line')
          if (line) {
            const div = document.createElement('div')
            div.innerHTML = '<br>'
            line.replaceWith(div)
            const range = document.createRange()
            range.setStart(div, 0)
            range.collapse(true)
            sel.removeAllRanges()
            sel.addRange(range)
            onContentChange(editorRef.current.innerHTML)
          }
          return
        }
      }
    },
    [onContentChange]
  )

  // Expose editor command API to toolbar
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

  // **bold**
  const boldM = /\*\*([^*\n]+)\*\*$/.exec(before)
  if (boldM) {
    applyInlineFormat(textNode, boldM, boldM[0].length, 'strong', sel, offset)
    return
  }

  // *italic* (ensure the opening * isn't preceded by another *)
  const italicM = /\*([^*\n]+)\*$/.exec(before)
  if (italicM) {
    const start = before.length - italicM[0].length
    if (start === 0 || before[start - 1] !== '*') {
      applyInlineFormat(textNode, italicM, italicM[0].length, 'em', sel, offset)
      return
    }
  }

  // ``` → code block (check entire block content is ```)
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

  // - (space) → bullet at start of block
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
  const beforeText = text.slice(0, matchStart)
  const afterText = text.slice(offset)

  const el = document.createElement(tag)
  el.textContent = match[1]

  const beforeNode = document.createTextNode(beforeText)
  // Zero-width space so cursor lands after the element without sticking to it
  const afterNode = document.createTextNode(afterText || '\u200B')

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

// ── Helper functions ─────────────────────────────────────────────────────────

function makeTodoEl(text: string, checked = false): HTMLElement {
  const div = document.createElement('div')
  div.className = 'todo-line'

  const check = document.createElement('input')
  check.type = 'checkbox'
  check.className = 'todo-check'
  check.checked = checked

  const span = document.createElement('span')
  span.className = 'todo-text'
  span.contentEditable = 'true'
  span.textContent = text

  div.appendChild(check)
  div.appendChild(span)
  return div
}

function attachTodoListeners(
  container: HTMLElement,
  onContentChange: (html: string) => void
): void {
  container.querySelectorAll<HTMLInputElement>('.todo-check').forEach((cb) => {
    const cb2 = cb as HTMLInputElement & { _bound?: boolean }
    if (cb2._bound) return
    cb2._bound = true
    cb.addEventListener('change', () => onContentChange(container.innerHTML))
  })
  // Clicking anywhere on the todo line (right of text) focuses the text span
  container.querySelectorAll<HTMLElement>('.todo-line').forEach((line) => {
    const line2 = line as HTMLElement & { _clickBound?: boolean }
    if (line2._clickBound) return
    line2._clickBound = true
    line.addEventListener('click', (e) => {
      const target = e.target as HTMLElement
      if (target.classList.contains('todo-line')) {
        const span = line.querySelector<HTMLElement>('.todo-text')
        if (span) {
          span.focus()
          // Move cursor to end
          const range = document.createRange()
          range.selectNodeContents(span)
          range.collapse(false)
          const sel = window.getSelection()
          sel?.removeAllRanges()
          sel?.addRange(range)
        }
      }
    })
  })
}

function insertTodoAfter(
  todoLine: HTMLElement,
  container: HTMLElement,
  onContentChange: (html: string) => void
): void {
  const newLine = makeTodoEl('')
  todoLine.after(newLine)
  const span = newLine.querySelector<HTMLElement>('.todo-text')
  if (span) {
    span.focus()
    const range = document.createRange()
    range.setStart(span, 0)
    range.collapse(true)
    const sel = window.getSelection()
    sel?.removeAllRanges()
    sel?.addRange(range)
  }
  attachTodoListeners(container, onContentChange)
  onContentChange(container.innerHTML)
}

function insertTodo(container: HTMLElement, onContentChange: (html: string) => void): void {
  const sel = window.getSelection()
  const newLine = makeTodoEl('')

  if (sel && sel.rangeCount > 0) {
    const range = sel.getRangeAt(0)
    let node: Node | null = range.commonAncestorContainer
    while (node && node !== container) node = node.parentElement

    if (node) {
      range.deleteContents()
      range.insertNode(newLine)
      const span = newLine.querySelector<HTMLElement>('.todo-text')
      if (span) {
        const newRange = document.createRange()
        newRange.setStart(span, 0)
        newRange.collapse(true)
        sel.removeAllRanges()
        sel.addRange(newRange)
        span.focus()
      }
      attachTodoListeners(container, onContentChange)
      onContentChange(container.innerHTML)
      return
    }
  }

  container.appendChild(newLine)
  newLine.querySelector<HTMLElement>('.todo-text')?.focus()
  attachTodoListeners(container, onContentChange)
  onContentChange(container.innerHTML)
}
