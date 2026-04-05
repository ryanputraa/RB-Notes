import { useState, useRef } from 'react'
import type { AppSettings, Theme } from '../lib/types'
import { DEFAULT_SETTINGS } from '../lib/utils'

interface Props {
  settings: AppSettings
  theme: Theme
  onSave: (s: AppSettings) => void
  onClose: () => void
}

const FONT_OPTIONS = [
  { value: 'system', label: 'System',    font: 'Inter, Segoe UI, system-ui, sans-serif' },
  { value: 'mono',   label: 'Mono',      font: 'Consolas, "Courier New", monospace' },
  { value: 'serif',  label: 'Serif',     font: 'Georgia, "Times New Roman", serif' },
]

export default function Settings({ settings, theme, onSave, onClose }: Props): JSX.Element {
  const [draft, setDraft] = useState<AppSettings>(structuredClone(settings))

  const isDark = theme === 'dark'

  const set = (path: string[], value: string | number | boolean): void => {
    setDraft(prev => {
      const next = structuredClone(prev)
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      let cur: any = next
      for (let i = 0; i < path.length - 1; i++) cur = cur[path[i]]
      cur[path[path.length - 1]] = value
      return next
    })
  }

  // Apply changes live so user sees preview instantly
  const handleChange = (path: string[], value: string | number | boolean): void => {
    set(path, value)
    const preview = structuredClone(draft)
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let cur: any = preview
    for (let i = 0; i < path.length - 1; i++) cur = cur[path[i]]
    cur[path[path.length - 1]] = value
    onSave(preview)
  }

  const resetDefaults = (): void => {
    const d = structuredClone(DEFAULT_SETTINGS)
    setDraft(d)
    onSave(d)
  }

  const label = `text-[11px] font-medium uppercase tracking-wide mb-1 ${isDark ? 'text-white/35' : 'text-black/35'}`
  const row = 'flex items-center gap-2.5 mb-3'
  const colorLabel = `text-[13px] flex-1 ${isDark ? 'text-white/65' : 'text-black/60'}`
  const sectionHead = `text-[11px] font-semibold uppercase tracking-wider mb-2 mt-1 ${isDark ? 'text-white/25' : 'text-black/25'}`

  return (
    <div
      className={`absolute inset-0 z-50 flex flex-col overflow-hidden`}
      style={{
        background: isDark ? 'rgba(18,21,28,0.97)' : 'rgba(245,246,250,0.97)',
        animation: 'slideIn 0.14s ease',
        backdropFilter: 'blur(4px)'
      }}
    >
      {/* Header */}
      <div
        className={`flex items-center justify-between px-4 h-[42px] flex-shrink-0 border-b ${isDark ? 'border-white/[0.07]' : 'border-black/[0.07]'}`}
        style={{ WebkitAppRegion: 'drag' } as React.CSSProperties}
      >
        <div className="flex items-center gap-2" style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}>
          <GearIcon className={`w-[14px] h-[14px] ${isDark ? 'text-white/40' : 'text-black/35'}`} />
          <span className={`text-[13px] font-semibold ${isDark ? 'text-white/75' : 'text-black/70'}`}>Settings</span>
        </div>
        <button
          style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}
          onClick={onClose}
          className={`flex items-center justify-center w-[28px] h-[28px] rounded-lg transition-colors
            ${isDark ? 'hover:bg-white/8 text-white/40 hover:text-white/75' : 'hover:bg-black/8 text-black/35 hover:text-black/65'}`}
        >
          <XIcon className="w-[13px] h-[13px]" />
        </button>
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto px-4 py-3">

        {/* Dark theme colors */}
        <p className={sectionHead}>Dark theme</p>
        <div className={row}>
          <ColorSwatch color={draft.dark.bg} />
          <span className={colorLabel}>Background</span>
          <ColorInput value={draft.dark.bg} onChange={v => handleChange(['dark', 'bg'], v)} />
        </div>
        <div className={row}>
          <ColorSwatch color={draft.dark.text} />
          <span className={colorLabel}>Text</span>
          <ColorInput value={draft.dark.text} onChange={v => handleChange(['dark', 'text'], v)} />
        </div>

        {/* Light theme colors */}
        <p className={`${sectionHead} mt-3`}>Light theme</p>
        <div className={row}>
          <ColorSwatch color={draft.light.bg} />
          <span className={colorLabel}>Background</span>
          <ColorInput value={draft.light.bg} onChange={v => handleChange(['light', 'bg'], v)} />
        </div>
        <div className={row}>
          <ColorSwatch color={draft.light.text} />
          <span className={colorLabel}>Text</span>
          <ColorInput value={draft.light.text} onChange={v => handleChange(['light', 'text'], v)} />
        </div>

        {/* Accent */}
        <p className={`${sectionHead} mt-3`}>Accent color</p>
        <div className={row}>
          <ColorSwatch color={draft.accent} />
          <span className={colorLabel}>Accent (checkboxes, links, active states)</span>
          <ColorInput value={draft.accent} onChange={v => handleChange(['accent'], v)} />
        </div>

        {/* Font */}
        <p className={`${sectionHead} mt-3`}>Font</p>
        <div className="flex gap-1.5 mb-3">
          {FONT_OPTIONS.map(opt => (
            <button
              key={opt.value}
              onClick={() => handleChange(['fontFamily'], opt.value)}
              style={{ fontFamily: opt.font }}
              className={`flex-1 py-1.5 rounded-lg text-[12px] transition-all
                ${draft.fontFamily === opt.value
                  ? 'bg-[var(--rb-accent)] text-white'
                  : isDark
                    ? 'bg-white/6 hover:bg-white/10 text-white/50 hover:text-white/75'
                    : 'bg-black/6 hover:bg-black/10 text-black/45 hover:text-black/70'}
              `}
            >
              {opt.label}
            </button>
          ))}
        </div>

        {/* Font size */}
        <p className={`${sectionHead} mt-3`}>Font size <span className={isDark ? 'text-white/40' : 'text-black/35'}>(or Ctrl+Scroll)</span></p>
        <div className="flex gap-1.5 mb-3">
          {[12, 13, 14, 15, 16, 17, 18].map(size => (
            <button
              key={size}
              onClick={() => handleChange(['fontSize'], size)}
              className={`flex-1 py-1 rounded-lg text-[12px] font-medium transition-all
                ${draft.fontSize === size
                  ? 'bg-[var(--rb-accent)] text-white'
                  : isDark
                    ? 'bg-white/6 hover:bg-white/10 text-white/50 hover:text-white/75'
                    : 'bg-black/6 hover:bg-black/10 text-black/45 hover:text-black/70'}
              `}
            >
              {size}
            </button>
          ))}
        </div>

        {/* Opacity */}
        <p className={label}>Window opacity — {Math.round(draft.opacity * 100)}%</p>
        <input
          type="range"
          min="0.3"
          max="1"
          step="0.05"
          value={draft.opacity}
          onChange={e => handleChange(['opacity'], parseFloat(e.target.value))}
          className="w-full mb-4 accent-[var(--rb-accent)]"
        />

        {/* System */}
        <p className={`${sectionHead} mt-1`}>System</p>
        <label className={`flex items-center gap-2.5 cursor-pointer mb-2.5 select-none`}>
          <input
            type="checkbox"
            checked={draft.launchAtStartup}
            onChange={e => handleChange(['launchAtStartup'], e.target.checked)}
            className="todo-check"
            style={{ marginTop: 0 }}
          />
          <span className={`text-[13px] ${isDark ? 'text-white/65' : 'text-black/60'}`}>Launch at startup</span>
        </label>
        <label className={`flex items-center gap-2.5 cursor-pointer mb-2.5 select-none`}>
          <input
            type="checkbox"
            checked={draft.showInAltTab}
            onChange={e => handleChange(['showInAltTab'], e.target.checked)}
            className="todo-check"
            style={{ marginTop: 0 }}
          />
          <span className={`text-[13px] ${isDark ? 'text-white/65' : 'text-black/60'}`}>Show in Alt+Tab</span>
        </label>
        <label className={`flex items-start gap-2.5 cursor-pointer mb-3 select-none`}>
          <input
            type="checkbox"
            checked={draft.wipeNotesOnUninstall}
            onChange={e => handleChange(['wipeNotesOnUninstall'], e.target.checked)}
            className="todo-check"
            style={{ marginTop: 2 }}
          />
          <div>
            <span className={`text-[13px] block ${isDark ? 'text-white/65' : 'text-black/60'}`}>Delete notes on uninstall</span>
            <span className={`text-[11px] ${isDark ? 'text-white/30' : 'text-black/30'}`}>Wipes all notes data when the app is uninstalled</span>
          </div>
        </label>

        {/* Reset */}
        <button
          onClick={resetDefaults}
          className={`w-full py-1.5 rounded-lg text-[12px] transition-colors mt-1
            ${isDark
              ? 'bg-white/5 hover:bg-white/9 text-white/35 hover:text-white/55'
              : 'bg-black/5 hover:bg-black/9 text-black/30 hover:text-black/50'}
          `}
        >
          Reset to defaults
        </button>
      </div>
    </div>
  )
}

function ColorSwatch({ color }: { color: string }): JSX.Element {
  return (
    <div
      className="w-[20px] h-[20px] rounded-md border border-white/10 flex-shrink-0"
      style={{ background: color }}
    />
  )
}

function ColorInput({ value, onChange }: { value: string; onChange: (v: string) => void }): JSX.Element {
  const inputRef = useRef<HTMLInputElement>(null)
  const [picking, setPicking] = useState(false)

  const openEyeDropper = async (): Promise<void> => {
    if (!('EyeDropper' in window)) return
    window.api.eyedropperStart()
    setPicking(true)
    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const result = await (new (window as any).EyeDropper()).open()
      onChange(result.sRGBHex)
    } catch {
      // user pressed Escape — ignore
    }
    setPicking(false)
    window.api.eyedropperEnd()
  }

  return (
    <div className="flex items-center gap-1.5 flex-shrink-0">
      {/* Hidden native color input — the Chromium color picker UI */}
      <input
        ref={inputRef}
        type="color"
        value={value}
        onChange={e => onChange(e.target.value)}
        tabIndex={-1}
        style={{ position: 'absolute', opacity: 0, width: 1, height: 1, pointerEvents: 'none' }}
      />
      {/* Colored swatch — opens Chromium color picker popup */}
      <button
        onClick={() => inputRef.current?.click()}
        className="w-[28px] h-[28px] rounded-md border border-white/15 cursor-pointer"
        style={{ background: value, padding: 0 }}
        title="Open color picker"
      />
      {/* Eyedropper — picks from anywhere on screen via EyeDropper API */}
      {picking && (
        <span className="text-[10px] opacity-50 whitespace-nowrap pointer-events-none">
          click anywhere on screen
        </span>
      )}
      <button
        onClick={openEyeDropper}
        className={`w-[20px] h-[20px] flex items-center justify-center transition-opacity
          ${picking ? 'opacity-75 animate-pulse' : 'opacity-35 hover:opacity-70'}`}
        style={{ cursor: picking ? 'default' : 'crosshair' }}
        title="Pick color from screen"
      >
        <EyeDropperIcon className="w-[13px] h-[13px]" />
      </button>
    </div>
  )
}

const GearIcon = ({ className }: { className: string }): JSX.Element => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
    <circle cx="12" cy="12" r="3"/>
    <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>
  </svg>
)

const XIcon = ({ className }: { className: string }): JSX.Element => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
    <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
  </svg>
)

const EyeDropperIcon = ({ className }: { className: string }): JSX.Element => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
    <path d="m2 22 1-1h3l9-9"/>
    <path d="M3 21v-3l9-9"/>
    <path d="m15 6 3.4-3.4a2.1 2.1 0 1 1 3 3L18 9l.4.4a2.1 2.1 0 1 1-3 3l-3.8-3.8-2.3 2.3-1.4-1.4Z"/>
  </svg>
)
