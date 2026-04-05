import { useState, useRef, useEffect } from 'react'
import type { Note, WindowMode, Theme } from '../lib/types'
import logoSvg from '../assets/logo.svg'

const ALL_EMOJIS = [
  '🌸','📝','💡','⚡','🎯','🔥','🌿','💎','🎨','🧠','📌','🔮','🌙','☀️','🏔️',
  '🎵','📚','✏️','🗒️','💼','🚀','⭐','❤️','🎉','🍀','🦋','🌊','🌈','🏆','💰',
  '🔑','🎭','📷','🎮','🖥️','📱','⌚','🎸','🌺','🦊','🐉','🌴','🍕','☕','🍎',
  '🏠','✈️','🚂','⚓','🎓','🔬','⚗️','🧩','🎪','🌍','🏋️','🎤','📊','🗓️','💬',
]

interface Props {
  notes: Note[]
  activeNoteId: string | null
  windowMode: WindowMode
  theme: Theme
  locked: boolean
  maximized: boolean
  onSwitchNote: (id: string) => void
  onAddNote: () => void
  onImportNote: () => void
  onRenameNote: (id: string, icon: string, name: string) => void
  onDeleteNote: (id: string) => void
  onSetWindowMode: (mode: WindowMode) => void
  onToggleTheme: () => void
  onOpenSettings: () => void
  onNewWindow: () => void
  onToggleLock: () => void
  onToggleMaximize: () => void
  onSaveAs: () => void
  onMinimize: () => void
  onClose: () => void
}

export default function TitleBar({
  notes, activeNoteId, windowMode, theme, locked, maximized,
  onSwitchNote, onAddNote, onImportNote, onRenameNote, onDeleteNote,
  onSetWindowMode, onToggleTheme, onOpenSettings, onNewWindow,
  onToggleLock, onToggleMaximize, onSaveAs,
  onMinimize, onClose
}: Props): JSX.Element {
  const [dropdownOpen, setDropdownOpen] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [renaming, setRenaming] = useState<Note | null>(null)
  const [editName, setEditName] = useState('')
  const [editIcon, setEditIcon] = useState('')
  const [emojiPickerOpen, setEmojiPickerOpen] = useState(false)
  const dropdownRef = useRef<HTMLDivElement>(null)
  const emojiPickerRef = useRef<HTMLDivElement>(null)

  const activeNote = notes.find((n) => n.id === activeNoteId)

  useEffect(() => {
    const handler = (e: MouseEvent): void => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false)
      }
      if (emojiPickerRef.current && !emojiPickerRef.current.contains(e.target as Node)) {
        setEmojiPickerOpen(false)
      }
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  const toggleMode = (): void => {
    onSetWindowMode(windowMode === 'top' ? 'behind' : 'top')
  }

  const startRename = (note: Note): void => {
    setRenaming(note)
    setEditName(note.name)
    setEditIcon(note.icon)
    setDropdownOpen(false)
  }

  const saveRename = (): void => {
    if (renaming) {
      onRenameNote(renaming.id, editIcon, editName.trim() || 'Untitled')
      setRenaming(null)
    }
  }

  const dim = theme === 'dark' ? 'text-white/40' : 'text-black/35'
  const btnBase = `flex items-center justify-center w-[28px] h-[28px] rounded-lg transition-all duration-100 cursor-pointer`
  const btnHover = theme === 'dark'
    ? 'hover:bg-white/8 text-white/45 hover:text-white/80'
    : 'hover:bg-black/8 text-black/40 hover:text-black/75'

  return (
    <>
      <div
        className={`flex items-center justify-between h-[42px] px-2.5 flex-shrink-0 border-b
          ${theme === 'dark' ? 'border-white/[0.07]' : 'border-black/[0.07]'}`}
        style={{ WebkitAppRegion: 'drag', background: 'var(--rb-bg)' } as React.CSSProperties}
      >
        {/* Left: logo + note selector */}
        <div className="flex items-center gap-1.5" style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}>
          <img
            src={logoSvg}
            alt="RB Notes"
            className="w-[20px] h-[20px] flex-shrink-0 select-none pointer-events-none opacity-85"
            draggable={false}
          />

          <div className="relative" ref={dropdownRef}>
            <button
              onClick={() => setDropdownOpen((v) => !v)}
              className={`flex items-center gap-1.5 px-2 py-1 rounded-lg text-[13px] font-medium transition-all
                ${theme === 'dark'
                  ? 'bg-white/[0.06] hover:bg-white/10 text-white/80'
                  : 'bg-black/[0.05] hover:bg-black/10 text-black/75'}
                border ${theme === 'dark' ? 'border-white/[0.06]' : 'border-black/[0.06]'}
              `}
            >
              <span className="text-[15px] leading-none">{activeNote?.icon ?? '📝'}</span>
              <span className="max-w-[100px] truncate">{activeNote?.name ?? 'Notes'}</span>
              <ChevronIcon className={`w-3 h-3 ${dim} transition-transform ${dropdownOpen ? 'rotate-180' : ''}`} />
            </button>

            {dropdownOpen && (
              <div
                className={`absolute top-[calc(100%+6px)] left-0 min-w-[200px] rounded-xl border z-50 overflow-hidden
                  ${theme === 'dark'
                    ? 'bg-base-2 border-white/[0.09] shadow-[0_8px_24px_rgba(0,0,0,0.5)]'
                    : 'bg-white border-black/[0.09] shadow-[0_8px_24px_rgba(0,0,0,0.18)]'}
                `}
                style={{ animation: 'dropIn 0.12s ease' }}
              >
                <div className="max-h-[220px] overflow-y-auto">
                  {notes.map((note) => (
                    <div
                      key={note.id}
                      onClick={() => { onSwitchNote(note.id); setDropdownOpen(false) }}
                      className={`flex items-center gap-2 px-3 py-2 text-[13px] cursor-pointer transition-colors
                        ${note.id === activeNoteId
                          ? theme === 'dark'
                            ? 'bg-primary/10 text-accent-green'
                            : 'bg-primary/8 text-primary'
                          : theme === 'dark'
                            ? 'text-white/75 hover:bg-white/5'
                            : 'text-black/70 hover:bg-black/5'}
                      `}
                    >
                      <span className="text-[14px]">{note.icon}</span>
                      <span className="flex-1 truncate">{note.name}</span>
                      <button
                        onClick={(e) => { e.stopPropagation(); startRename(note) }}
                        className={`p-1 rounded transition-all opacity-0
                          ${theme === 'dark' ? 'hover:bg-white/10 text-white/40 hover:text-white/70' : 'hover:bg-black/8 text-black/30'}
                          [.flex:hover_&]:opacity-100`}
                        onMouseEnter={(e) => (e.currentTarget.style.opacity = '1')}
                        onMouseLeave={(e) => (e.currentTarget.style.opacity = '')}
                      >
                        <PencilIcon className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
                <div className={`border-t p-1.5 ${theme === 'dark' ? 'border-white/[0.07]' : 'border-black/[0.07]'}`}>
                  <button
                    onClick={() => { onAddNote(); setDropdownOpen(false) }}
                    className={`flex items-center gap-2 w-full px-2.5 py-1.5 rounded-lg text-[13px] transition-colors
                      ${theme === 'dark'
                        ? 'text-accent-green hover:bg-primary/10'
                        : 'text-primary hover:bg-primary/8'}
                    `}
                  >
                    <PlusIcon className="w-3.5 h-3.5" />
                    New Note
                  </button>
                  <button
                    onClick={() => { onImportNote(); setDropdownOpen(false) }}
                    className={`flex items-center gap-2 w-full px-2.5 py-1.5 rounded-lg text-[13px] transition-colors
                      ${theme === 'dark'
                        ? 'text-white/45 hover:bg-white/6 hover:text-white/70'
                        : 'text-black/40 hover:bg-black/5 hover:text-black/65'}
                    `}
                  >
                    <ImportIcon className="w-3.5 h-3.5" />
                    Import from .txt
                  </button>
                  <button
                    onClick={() => { onSaveAs(); setDropdownOpen(false) }}
                    className={`flex items-center gap-2 w-full px-2.5 py-1.5 rounded-lg text-[13px] transition-colors
                      ${theme === 'dark'
                        ? 'text-white/45 hover:bg-white/6 hover:text-white/70'
                        : 'text-black/40 hover:bg-black/5 hover:text-black/65'}
                    `}
                  >
                    <SaveAsIcon className="w-3.5 h-3.5" />
                    Save as…
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right: action buttons */}
        <div
          className="flex items-center gap-0.5"
          style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}
        >
          {/* Theme toggle */}
          <button
            onClick={onToggleTheme}
            title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className={`${btnBase} ${btnHover}`}
          >
            {theme === 'dark' ? <SunIcon className="w-[15px] h-[15px]" /> : <MoonIcon className="w-[15px] h-[15px]" />}
          </button>

          {/* Settings */}
          <button
            onClick={onOpenSettings}
            title="Settings"
            className={`${btnBase} ${btnHover}`}
          >
            <GearIcon className="w-[14px] h-[14px]" />
          </button>

          {/* New window */}
          <button
            onClick={onNewWindow}
            title="Open new window"
            className={`${btnBase} ${btnHover}`}
          >
            <NewWindowIcon className="w-[14px] h-[14px]" />
          </button>

          {/* Delete note */}
          <button
            onClick={() => setConfirmDelete(true)}
            title="Delete note"
            className={`${btnBase} hover:bg-red-500/15 ${dim} hover:!text-red-400 transition-all`}
          >
            <TrashIcon className="w-[14px] h-[14px]" />
          </button>

          {/* Pin / Behind toggle */}
          <button
            onClick={toggleMode}
            title={windowMode === 'top' ? 'Pinned on top — click to send behind' : 'Behind windows — click to pin on top'}
            className={`${btnBase} transition-all
              ${windowMode === 'top'
                ? 'text-[var(--rb-accent)] bg-[color-mix(in_srgb,var(--rb-accent)_15%,transparent)]'
                : btnHover}
            `}
          >
            {windowMode === 'top'
              ? <PinFilledIcon className="w-[14px] h-[14px]" />
              : <PinIcon className="w-[14px] h-[14px]" />
            }
          </button>

          {/* Lock position */}
          <button
            onClick={onToggleLock}
            title={locked ? 'Position locked — click to unlock' : 'Lock position (prevent moving)'}
            className={`${btnBase} transition-all
              ${locked
                ? 'text-[var(--rb-accent)] bg-[color-mix(in_srgb,var(--rb-accent)_15%,transparent)]'
                : btnHover}
            `}
          >
            {locked
              ? <LockClosedIcon className="w-[14px] h-[14px]" />
              : <LockOpenIcon className="w-[14px] h-[14px]" />
            }
          </button>

          {/* Maximize / Restore */}
          <button
            onClick={onToggleMaximize}
            title={maximized ? 'Restore window' : 'Maximize window'}
            className={`${btnBase} ${btnHover}`}
          >
            {maximized
              ? <RestoreIcon className="w-[13px] h-[13px]" />
              : <MaximizeIcon className="w-[13px] h-[13px]" />
            }
          </button>

          {/* Minimize */}
          <button
            onClick={onMinimize}
            title="Minimize"
            className={`${btnBase} ${btnHover}`}
          >
            <MinusIcon className="w-[14px] h-[14px]" />
          </button>

          {/* Close */}
          <button
            onClick={onClose}
            title="Close"
            className={`${btnBase} hover:bg-red-500/15 ${dim} hover:!text-red-400 transition-all`}
          >
            <XIcon className="w-[14px] h-[14px]" />
          </button>
        </div>
      </div>

      {/* Delete confirm overlay */}
      {confirmDelete && (
        <Overlay theme={theme}>
          <p className={`text-sm mb-4 ${theme === 'dark' ? 'text-white/80' : 'text-black/75'}`}>
            Delete &ldquo;{activeNote?.name}&rdquo;?
          </p>
          <div className="flex gap-2 justify-center">
            <button
              onClick={() => {
                if (activeNoteId) onDeleteNote(activeNoteId)
                setConfirmDelete(false)
              }}
              className="px-4 py-1.5 bg-red-500 hover:bg-red-600 text-white text-sm rounded-lg transition-colors"
            >
              Delete
            </button>
            <button
              onClick={() => setConfirmDelete(false)}
              className={`px-4 py-1.5 text-sm rounded-lg transition-colors
                ${theme === 'dark' ? 'bg-white/8 hover:bg-white/12 text-white/70' : 'bg-black/8 hover:bg-black/12 text-black/65'}
              `}
            >
              Cancel
            </button>
          </div>
        </Overlay>
      )}

      {/* Rename overlay */}
      {renaming && (
        <Overlay theme={theme}>
          {/* Emoji + name row */}
          <div className="flex items-center gap-2 mb-3 w-full">
            {/* Emoji picker button */}
            <div className="relative flex-shrink-0" ref={emojiPickerRef}>
              <button
                onClick={() => setEmojiPickerOpen(v => !v)}
                title="Pick icon"
                className={`w-[36px] h-[36px] rounded-lg flex items-center justify-center text-[20px] transition-colors
                  ${theme === 'dark' ? 'bg-white/8 hover:bg-white/14' : 'bg-black/6 hover:bg-black/10'}
                `}
              >
                {editIcon || <span className="text-[13px] opacity-40">😊</span>}
              </button>
              {emojiPickerOpen && (
                <div
                  className={`absolute top-[calc(100%+4px)] left-0 z-[60] rounded-xl border p-1.5 shadow-xl
                    ${theme === 'dark' ? 'bg-[#1a1e28] border-white/10' : 'bg-white border-black/10'}
                  `}
                  style={{ width: 210, maxHeight: 200, overflowY: 'auto' }}
                >
                  <div className="grid grid-cols-7 gap-0.5">
                    {/* None option */}
                    <button
                      onClick={() => { setEditIcon(''); setEmojiPickerOpen(false) }}
                      className={`col-span-1 text-[10px] h-[28px] rounded flex items-center justify-center transition-colors
                        ${!editIcon ? 'bg-primary/20 text-primary' : theme === 'dark' ? 'text-white/40 hover:bg-white/8' : 'text-black/35 hover:bg-black/8'}
                      `}
                    >
                      none
                    </button>
                    {ALL_EMOJIS.map(e => (
                      <button
                        key={e}
                        onClick={() => { setEditIcon(e); setEmojiPickerOpen(false) }}
                        className={`text-[16px] h-[28px] rounded flex items-center justify-center transition-colors
                          ${editIcon === e ? 'bg-primary/20' : theme === 'dark' ? 'hover:bg-white/8' : 'hover:bg-black/8'}
                        `}
                      >
                        {e}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Name input — explicit colors to avoid dark-mode white-on-white */}
            <input
              autoFocus
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') saveRename(); if (e.key === 'Escape') setRenaming(null) }}
              placeholder="Note name"
              className={`flex-1 px-2.5 py-1.5 rounded-lg text-[13px] outline-none border transition-colors
                ${theme === 'dark'
                  ? 'bg-[#0d1016] border-white/10 focus:border-primary text-[#d4d8e4] placeholder:text-white/25'
                  : 'bg-white border-black/10 focus:border-primary text-[#1a1e28] placeholder:text-black/25'}
              `}
            />
          </div>

          <div className="flex gap-2 justify-center">
            <button
              onClick={saveRename}
              className="px-4 py-1.5 bg-primary hover:bg-primary-hover text-white text-sm rounded-lg transition-colors"
            >
              Save
            </button>
            <button
              onClick={() => setRenaming(null)}
              className={`px-4 py-1.5 text-sm rounded-lg transition-colors
                ${theme === 'dark' ? 'bg-white/8 hover:bg-white/12 text-white/70' : 'bg-black/8 hover:bg-black/12 text-black/65'}
              `}
            >
              Cancel
            </button>
          </div>
        </Overlay>
      )}
    </>
  )
}

function Overlay({ theme, children }: { theme: Theme; children: React.ReactNode }): JSX.Element {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center rounded-xl"
      style={{
        background: theme === 'dark' ? 'rgba(18,21,28,0.7)' : 'rgba(245,246,250,0.75)',
        backdropFilter: 'blur(6px)',
        animation: 'fadeIn 0.12s ease'
      }}
    >
      <div
        className={`rounded-xl border p-5 text-center
          ${theme === 'dark'
            ? 'bg-base-2 border-white/10 shadow-[0_8px_24px_rgba(0,0,0,0.5)]'
            : 'bg-white border-black/10 shadow-[0_8px_24px_rgba(0,0,0,0.18)]'}
        `}
        style={{ minWidth: 280, overflow: 'visible' }}
      >
        {children}
      </div>
    </div>
  )
}

// ── Icons ─────────────────────────────────────────────────────────────────
const ChevronIcon = ({ className }: { className: string }): JSX.Element => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}>
    <polyline points="6 9 12 15 18 9" />
  </svg>
)
const PlusIcon = ({ className }: { className: string }): JSX.Element => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
    <line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" />
  </svg>
)
const PencilIcon = ({ className }: { className: string }): JSX.Element => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
    <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
    <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4z" />
  </svg>
)
const SunIcon = ({ className }: { className: string }): JSX.Element => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
    <circle cx="12" cy="12" r="5" />
    <line x1="12" y1="1" x2="12" y2="3" /><line x1="12" y1="21" x2="12" y2="23" />
    <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" /><line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
    <line x1="1" y1="12" x2="3" y2="12" /><line x1="21" y1="12" x2="23" y2="12" />
    <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" /><line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
  </svg>
)
const MoonIcon = ({ className }: { className: string }): JSX.Element => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
    <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
  </svg>
)
const GearIcon = ({ className }: { className: string }): JSX.Element => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
    <circle cx="12" cy="12" r="3"/>
    <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>
  </svg>
)
const NewWindowIcon = ({ className }: { className: string }): JSX.Element => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
    <rect x="3" y="3" width="11" height="11" rx="1.5" />
    <rect x="10" y="10" width="11" height="11" rx="1.5" />
  </svg>
)
const TrashIcon = ({ className }: { className: string }): JSX.Element => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
    <polyline points="3 6 5 6 21 6" /><path d="M19 6l-1 14H6L5 6" />
    <path d="M10 11v6" /><path d="M14 11v6" /><path d="M9 6V4h6v2" />
  </svg>
)
const PinIcon = ({ className }: { className: string }): JSX.Element => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
    <path d="M12 2l3 7h5l-4 4 1.5 7L12 17l-5.5 3L8 13 4 9h5z" />
    <line x1="12" y1="17" x2="12" y2="22" />
  </svg>
)
const PinFilledIcon = ({ className }: { className: string }): JSX.Element => (
  <svg className={className} viewBox="0 0 24 24" fill="currentColor" stroke="none">
    <path d="M12 2l3 7h5l-4 4 1.5 7L12 17l-5.5 3L8 13 4 9h5z" />
    <line x1="12" y1="17" x2="12" y2="22" stroke="currentColor" strokeWidth={2} fill="none" />
  </svg>
)
const ImportIcon = ({ className }: { className: string }): JSX.Element => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
    <polyline points="7 10 12 15 17 10" />
    <line x1="12" y1="15" x2="12" y2="3" />
  </svg>
)
const SaveAsIcon = ({ className }: { className: string }): JSX.Element => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
    <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z" />
    <polyline points="17 21 17 13 7 13 7 21" />
    <polyline points="7 3 7 8 15 8" />
  </svg>
)
const MinusIcon = ({ className }: { className: string }): JSX.Element => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
    <line x1="5" y1="12" x2="19" y2="12" />
  </svg>
)
const XIcon = ({ className }: { className: string }): JSX.Element => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
    <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
  </svg>
)
const LockClosedIcon = ({ className }: { className: string }): JSX.Element => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
    <rect x="5" y="11" width="14" height="10" rx="2" />
    <path d="M8 11V7a4 4 0 0 1 8 0v4" />
  </svg>
)
const LockOpenIcon = ({ className }: { className: string }): JSX.Element => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
    <rect x="5" y="11" width="14" height="10" rx="2" />
    <path d="M8 11V7a4 4 0 0 1 8 0" />
  </svg>
)
const MaximizeIcon = ({ className }: { className: string }): JSX.Element => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
    <rect x="3" y="3" width="18" height="18" rx="1.5" />
  </svg>
)
const RestoreIcon = ({ className }: { className: string }): JSX.Element => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
    <rect x="7" y="7" width="13" height="13" rx="1.5" />
    <path d="M17 7V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h2" />
  </svg>
)
