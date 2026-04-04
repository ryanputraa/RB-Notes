import { useState, useRef, useEffect } from 'react'
import type { Theme } from '../lib/types'

interface Props {
  theme: Theme
  wordCount: number
  fontSize: number
  onFontSizeChange: (size: number) => void
}

type Cmd = 'h1' | 'h2' | 'bold' | 'italic' | 'strikethrough' | 'todo' | 'link'

export default function Toolbar({ theme, wordCount, fontSize, onFontSizeChange }: Props): JSX.Element {
  const [linkOpen, setLinkOpen] = useState(false)
  const [linkVal, setLinkVal] = useState('')
  const savedRange = useRef<Range | null>(null)
  const linkInputRef = useRef<HTMLInputElement>(null)

  const exec = (cmd: Cmd): void => {
    if (cmd === 'link') {
      const sel = window.getSelection()
      if (sel && sel.rangeCount > 0) savedRange.current = sel.getRangeAt(0).cloneRange()
      setLinkVal('')
      setLinkOpen(true)
      setTimeout(() => linkInputRef.current?.focus(), 50)
      return
    }
    const w = window as Window & { _editorCmd?: (cmd: string) => void }
    w._editorCmd?.(cmd)
  }

  const commitLink = (): void => {
    const url = linkVal.trim()
    if (url && savedRange.current) {
      const safeUrl = /^https?:\/\//.test(url) ? url : `https://${url}`
      const sel = window.getSelection()
      sel?.removeAllRanges()
      sel?.addRange(savedRange.current)
      document.execCommand('createLink', false, safeUrl)
      // Make links open externally
      document.querySelectorAll<HTMLAnchorElement>('.note-editor a').forEach((a) => {
        if (!(a as HTMLAnchorElement & { _ext?: boolean })._ext) {
          ;(a as HTMLAnchorElement & { _ext?: boolean })._ext = true
          a.addEventListener('click', (e) => {
            e.preventDefault()
            window.api.openExternal(a.href)
          })
        }
      })
    }
    setLinkOpen(false)
    setLinkVal('')
  }

  // Close link overlay on outside click
  useEffect(() => {
    if (!linkOpen) return
    const handler = (e: MouseEvent): void => {
      const target = e.target as HTMLElement
      if (!target.closest('.link-overlay-wrap')) setLinkOpen(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [linkOpen])

  const base = `flex items-center justify-center h-[28px] min-w-[28px] px-1.5 rounded-md text-[13px] font-semibold transition-all cursor-pointer border-none`
  const idle = theme === 'dark'
    ? `${base} text-white/38 hover:bg-white/7 hover:text-white/70`
    : `${base} text-black/33 hover:bg-black/7 hover:text-black/65`

  return (
    <div
      className={`flex items-center gap-0.5 px-2.5 py-1.5 flex-shrink-0 border-t relative
        ${theme === 'dark' ? 'border-white/[0.07]' : 'border-black/[0.07]'}
        rounded-b-xl
      `}
      style={{ background: 'var(--rb-bg)' }}
    >
      {/* Formatting buttons */}
      <ToolBtn className={idle} onMouseDown={(e) => { e.preventDefault(); exec('h1') }} title="Heading 1">
        H1
      </ToolBtn>
      <ToolBtn className={idle} onMouseDown={(e) => { e.preventDefault(); exec('h2') }} title="Heading 2">
        H2
      </ToolBtn>

      <div className={`w-px h-4 mx-0.5 ${theme === 'dark' ? 'bg-white/10' : 'bg-black/10'}`} />

      <ToolBtn className={idle} onMouseDown={(e) => { e.preventDefault(); exec('bold') }} title="Bold">
        <strong>B</strong>
      </ToolBtn>
      <ToolBtn className={`${idle} italic`} onMouseDown={(e) => { e.preventDefault(); exec('italic') }} title="Italic">
        I
      </ToolBtn>
      <ToolBtn className={idle} onMouseDown={(e) => { e.preventDefault(); exec('strikethrough') }} title="Strikethrough">
        <s>S</s>
      </ToolBtn>

      <div className={`w-px h-4 mx-0.5 ${theme === 'dark' ? 'bg-white/10' : 'bg-black/10'}`} />

      {/* Todo */}
      <ToolBtn className={idle} onMouseDown={(e) => { e.preventDefault(); exec('todo') }} title="Todo item">
        <TodoIcon className="w-[14px] h-[14px]" />
      </ToolBtn>

      {/* Link */}
      <ToolBtn className={idle} onMouseDown={(e) => { e.preventDefault(); exec('link') }} title="Insert link">
        <LinkIcon className="w-[14px] h-[14px]" />
      </ToolBtn>

      {/* Spacer */}
      <div className="flex-1" />

      {/* Font size control */}
      <div className="flex items-center gap-0.5 mr-1">
        <button
          onMouseDown={(e) => { e.preventDefault(); onFontSizeChange(Math.max(12, fontSize - 1)) }}
          className={`flex items-center justify-center w-[18px] h-[18px] rounded text-[13px] leading-none transition-colors
            ${theme === 'dark' ? 'text-white/30 hover:text-white/60 hover:bg-white/8' : 'text-black/25 hover:text-black/55 hover:bg-black/8'}`}
          title="Decrease font size"
        >−</button>
        <span className={`text-[11px] w-[22px] text-center tabular-nums ${theme === 'dark' ? 'text-white/25' : 'text-black/30'}`}>
          {fontSize}
        </span>
        <button
          onMouseDown={(e) => { e.preventDefault(); onFontSizeChange(Math.min(18, fontSize + 1)) }}
          className={`flex items-center justify-center w-[18px] h-[18px] rounded text-[13px] leading-none transition-colors
            ${theme === 'dark' ? 'text-white/30 hover:text-white/60 hover:bg-white/8' : 'text-black/25 hover:text-black/55 hover:bg-black/8'}`}
          title="Increase font size"
        >+</button>
      </div>

      {/* Word count */}
      <span className={`text-[11px] px-1 ${theme === 'dark' ? 'text-white/20' : 'text-black/25'}`}>
        {wordCount} {wordCount === 1 ? 'word' : 'words'}
      </span>

      {/* Link overlay */}
      {linkOpen && (
        <div
          className="link-overlay-wrap absolute bottom-[calc(100%+6px)] left-2 right-2 z-50"
          style={{ animation: 'dropIn 0.12s ease' }}
        >
          <input
            ref={linkInputRef}
            value={linkVal}
            onChange={(e) => setLinkVal(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') commitLink()
              if (e.key === 'Escape') setLinkOpen(false)
            }}
            placeholder="Paste URL and press Enter…"
            className={`w-full px-3 py-2 rounded-lg text-[13px] outline-none
              ${theme === 'dark'
                ? 'bg-base-2 border border-primary text-white/85 shadow-[0_4px_16px_rgba(0,0,0,0.4)]'
                : 'bg-white border border-primary text-black/80 shadow-[0_4px_16px_rgba(0,0,0,0.12)]'}
            `}
          />
        </div>
      )}
    </div>
  )
}

function ToolBtn({
  children, className, onMouseDown, title
}: {
  children: React.ReactNode
  className: string
  onMouseDown: (e: React.MouseEvent) => void
  title: string
}): JSX.Element {
  return (
    <button className={className} onMouseDown={onMouseDown} title={title}>
      {children}
    </button>
  )
}

const TodoIcon = ({ className }: { className: string }): JSX.Element => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
    <rect x="3" y="5" width="6" height="6" rx="1" />
    <polyline points="5 8 6.5 9.5 9 7" />
    <line x1="13" y1="8" x2="21" y2="8" />
    <rect x="3" y="13" width="6" height="6" rx="1" />
    <line x1="13" y1="16" x2="21" y2="16" />
  </svg>
)

const LinkIcon = ({ className }: { className: string }): JSX.Element => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
    <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
    <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
  </svg>
)
