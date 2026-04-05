import { useState, useEffect, useCallback, useRef } from 'react'
import type { Note, AppData, AppSettings, WindowMode, Theme } from './lib/types'
import { createNote, DEFAULT_SETTINGS, README_CONTENT, countWords } from './lib/utils'
import TitleBar from './components/TitleBar'
import Editor from './components/Editor'
import Toolbar from './components/Toolbar'
import Settings from './components/Settings'

interface AppState {
  notes: Note[]
  activeNoteId: string | null
  windowMode: WindowMode
  theme: Theme
}

export default function App(): JSX.Element {
  const [state, setState] = useState<AppState>({
    notes: [],
    activeNoteId: null,
    windowMode: 'behind',
    theme: 'dark'
  })
  const [settings, setSettings] = useState<AppSettings>(structuredClone(DEFAULT_SETTINGS))
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [loaded, setLoaded] = useState(false)
  const [locked, setLocked] = useState(false)
  const [maximized, setMaximized] = useState(false)

  const stateRef = useRef<AppState>(state)
  stateRef.current = state
  const settingsRef = useRef<AppSettings>(settings)
  settingsRef.current = settings

  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  // ── CSS variable injection ────────────────────────────────────────────────
  useEffect(() => {
    const colors = state.theme === 'dark' ? settings.dark : settings.light
    const fontFamilyMap: Record<string, string> = {
      system: 'Inter, Segoe UI, system-ui, sans-serif',
      mono:   'Consolas, "Courier New", monospace',
      serif:  'Georgia, "Times New Roman", serif',
    }
    const fontFamily = fontFamilyMap[settings.fontFamily ?? 'system'] ?? fontFamilyMap['system']
    let styleEl = document.getElementById('rb-theme') as HTMLStyleElement | null
    if (!styleEl) {
      styleEl = document.createElement('style')
      styleEl.id = 'rb-theme'
      document.head.appendChild(styleEl)
    }
    styleEl.textContent = `:root {
      --rb-bg: ${colors.bg};
      --rb-text: ${colors.text};
      --rb-accent: ${settings.accent};
      --rb-font-size: ${settings.fontSize}px;
      --rb-font-family: ${fontFamily};
    }`
  }, [state.theme, settings])

  // ── Opacity ───────────────────────────────────────────────────────────────
  useEffect(() => {
    if (loaded) window.api.setOpacity(settings.opacity)
  }, [settings.opacity, loaded])

  // ── Alt+Tab visibility ────────────────────────────────────────────────────
  useEffect(() => {
    if (loaded) window.api.setShowInAltTab(settings.showInAltTab)
  }, [settings.showInAltTab, loaded])

  // ── Ctrl+Scroll font size ─────────────────────────────────────────────────
  useEffect(() => {
    const handler = (e: WheelEvent): void => {
      if (!e.ctrlKey) return
      e.preventDefault()
      const delta = e.deltaY < 0 ? 1 : -1
      setSettings(prev => {
        const newSize = Math.min(18, Math.max(12, prev.fontSize + delta))
        if (newSize === prev.fontSize) return prev
        const next = { ...prev, fontSize: newSize }
        settingsRef.current = next
        window.api.saveData({
          ...stateRef.current,
          settings: next
        })
        return next
      })
    }
    window.addEventListener('wheel', handler, { passive: false })
    return () => window.removeEventListener('wheel', handler)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // ── Boot ──────────────────────────────────────────────────────────────────
  useEffect(() => {
    window.api.loadData().then((data: AppData | null) => {
      if (data && data.notes?.length > 0) {
        const activeId = data.activeNoteId && data.notes.find(n => n.id === data.activeNoteId)
          ? data.activeNoteId
          : data.notes[0].id
        const s: AppState = {
          notes: data.notes,
          activeNoteId: activeId,
          windowMode: data.windowMode ?? 'behind',
          theme: data.theme ?? 'dark'
        }
        const loadedSettings = data.settings ?? structuredClone(DEFAULT_SETTINGS)
        setState(s)
        stateRef.current = s
        setSettings(loadedSettings)
        settingsRef.current = loadedSettings
        window.api.setWindowMode(s.windowMode)
      } else {
        const note = createNote('🌸', 'Read Me!', README_CONTENT)
        const s: AppState = {
          notes: [note],
          activeNoteId: note.id,
          windowMode: 'behind',
          theme: 'dark'
        }
        setState(s)
        stateRef.current = s
      }
      setLoaded(true)
    })
  }, [])

  // ── Persist ───────────────────────────────────────────────────────────────
  const persist = useCallback((overrides?: Partial<AppState>, overrideSettings?: AppSettings): void => {
    const s = { ...stateRef.current, ...overrides }
    const sett = overrideSettings ?? settingsRef.current
    window.api.saveData({
      notes: s.notes,
      activeNoteId: s.activeNoteId,
      windowMode: s.windowMode,
      theme: s.theme,
      settings: sett
    })
  }, [])

  const scheduleSave = useCallback((updatedNotes: Note[]): void => {
    if (saveTimer.current) clearTimeout(saveTimer.current)
    saveTimer.current = setTimeout(() => {
      const s = stateRef.current
      window.api.saveData({
        notes: updatedNotes,
        activeNoteId: s.activeNoteId,
        windowMode: s.windowMode,
        theme: s.theme,
        settings: settingsRef.current
      })
    }, 700)
  }, [])

  // ── Content changes ───────────────────────────────────────────────────────
  const handleContentChange = useCallback((html: string): void => {
    setState(prev => {
      const updated = prev.notes.map(n =>
        n.id === prev.activeNoteId
          ? { ...n, content: html, updatedAt: new Date().toISOString() }
          : n
      )
      scheduleSave(updated)
      return { ...prev, notes: updated }
    })
  }, [scheduleSave])

  // ── Note management ───────────────────────────────────────────────────────
  const switchNote = useCallback((id: string): void => {
    setState(prev => {
      const s = { ...prev, activeNoteId: id }
      stateRef.current = s
      setTimeout(() => persist({ activeNoteId: id }), 50)
      return s
    })
  }, [persist])

  const addNote = useCallback((): void => {
    const note = createNote('📝', 'New Note', '')
    setState(prev => {
      const notes = [...prev.notes, note]
      const s = { ...prev, notes, activeNoteId: note.id }
      stateRef.current = s
      setTimeout(() => persist({ notes, activeNoteId: note.id }), 50)
      return s
    })
  }, [persist])

  const importNote = useCallback(async (): Promise<void> => {
    const result = await window.api.importTxtFile()
    if (!result) return
    // Convert plain text to basic HTML (preserve line breaks)
    const html = result.text
      .split('\n')
      .map(line => line.trim() ? `<div>${line.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')}</div>` : '<div><br></div>')
      .join('')
    const note = createNote('📄', result.name || 'Imported Note', html)
    setState(prev => {
      const notes = [...prev.notes, note]
      const s = { ...prev, notes, activeNoteId: note.id }
      stateRef.current = s
      setTimeout(() => persist({ notes, activeNoteId: note.id }), 50)
      return s
    })
  }, [persist])

  const renameNote = useCallback((id: string, icon: string, name: string): void => {
    setState(prev => {
      const notes = prev.notes.map(n => n.id === id ? { ...n, icon, name } : n)
      stateRef.current = { ...prev, notes }
      setTimeout(() => persist({ notes }), 50)
      return { ...prev, notes }
    })
  }, [persist])

  const deleteNote = useCallback((id: string): void => {
    setState(prev => {
      if (prev.notes.length === 1) {
        const notes = prev.notes.map(n => n.id === id ? { ...n, content: '' } : n)
        stateRef.current = { ...prev, notes }
        setTimeout(() => persist({ notes }), 50)
        return { ...prev, notes }
      }
      const idx = prev.notes.findIndex(n => n.id === id)
      const notes = prev.notes.filter(n => n.id !== id)
      const activeNoteId = notes[Math.max(0, idx - 1)].id
      const s = { ...prev, notes, activeNoteId }
      stateRef.current = s
      setTimeout(() => persist({ notes, activeNoteId }), 50)
      return s
    })
  }, [persist])

  // ── Window mode ───────────────────────────────────────────────────────────
  const handleSetWindowMode = useCallback((mode: WindowMode): void => {
    window.api.setWindowMode(mode)
    setState(prev => {
      stateRef.current = { ...prev, windowMode: mode }
      setTimeout(() => persist({ windowMode: mode }), 50)
      return { ...prev, windowMode: mode }
    })
  }, [persist])

  // ── Theme ─────────────────────────────────────────────────────────────────
  const toggleTheme = useCallback((): void => {
    setState(prev => {
      const theme: Theme = prev.theme === 'dark' ? 'light' : 'dark'
      stateRef.current = { ...prev, theme }
      setTimeout(() => persist({ theme }), 50)
      return { ...prev, theme }
    })
  }, [persist])

  // ── Save as ───────────────────────────────────────────────────────────────
  const handleSaveAs = useCallback((): void => {
    const note = stateRef.current.notes.find(n => n.id === stateRef.current.activeNoteId)
    if (!note) return
    window.api.saveNoteAs(note.content, note.name)
  }, [])

  // ── Lock / Maximize ───────────────────────────────────────────────────────
  const handleToggleLock = useCallback((): void => {
    const next = !locked
    setLocked(next)
    window.api.setMovable(!next)
  }, [locked])

  const handleToggleMaximize = useCallback(async (): Promise<void> => {
    const isMax = await window.api.maximize()
    setMaximized(isMax)
  }, [])

  // ── Settings ──────────────────────────────────────────────────────────────
  const handleSaveSettings = useCallback((newSettings: AppSettings): void => {
    setSettings(newSettings)
    settingsRef.current = newSettings
    window.api.setOpacity(newSettings.opacity)
    window.api.setLaunchAtStartup(newSettings.launchAtStartup)
    setTimeout(() => persist(undefined, newSettings), 50)
  }, [persist])

  // ── Derived ───────────────────────────────────────────────────────────────
  const activeNote = state.notes.find(n => n.id === state.activeNoteId) ?? null
  const wordCount = countWords(activeNote?.content ?? '')

  if (!loaded) return <></>

  const isDark = state.theme === 'dark'

  return (
    <div style={{ height: '100%' }}>
      <div
        className={`flex flex-col h-full overflow-hidden border relative`}
        style={{
          background: 'var(--rb-bg)',
          color: 'var(--rb-text)',
          borderColor: isDark ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.08)',
          boxShadow: isDark
            ? '0 8px 40px rgba(0,0,0,0.65), 0 2px 8px rgba(0,0,0,0.45)'
            : '0 8px 40px rgba(0,0,0,0.18), 0 2px 8px rgba(0,0,0,0.1)'
        }}
      >
        <TitleBar
          notes={state.notes}
          activeNoteId={state.activeNoteId}
          windowMode={state.windowMode}
          theme={state.theme}
          locked={locked}
          maximized={maximized}
          onSwitchNote={switchNote}
          onAddNote={addNote}
          onImportNote={importNote}
          onRenameNote={renameNote}
          onDeleteNote={deleteNote}
          onSetWindowMode={handleSetWindowMode}
          onToggleTheme={toggleTheme}
          onOpenSettings={() => setSettingsOpen(true)}
          onNewWindow={() => window.api.openNewWindow()}
          onToggleLock={handleToggleLock}
          onToggleMaximize={handleToggleMaximize}
          onSaveAs={handleSaveAs}
          onMinimize={() => { persist(); window.api.minimize() }}
          onClose={() => { persist(); window.api.close() }}
        />

        <Editor
          key={state.activeNoteId ?? 'empty'}
          note={activeNote}
          theme={state.theme}
          onContentChange={handleContentChange}
        />

        <Toolbar
          theme={state.theme}
          wordCount={wordCount}
          fontSize={settings.fontSize}
          onFontSizeChange={(size) => handleSaveSettings({ ...settingsRef.current, fontSize: size })}
        />

        {settingsOpen && (
          <Settings
            settings={settings}
            theme={state.theme}
            onSave={handleSaveSettings}
            onClose={() => setSettingsOpen(false)}
          />
        )}
      </div>
    </div>
  )
}
