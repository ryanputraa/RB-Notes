import type { Note, AppSettings } from './types'

export function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7)
}

export function createNote(icon: string, name: string, content = ''): Note {
  const now = new Date().toISOString()
  return { id: generateId(), icon, name, content, createdAt: now, updatedAt: now }
}

export const EMOJIS = ['🌸','📝','💡','⚡','🎯','🔥','🌿','💎','🎨','🧠','📌','🔮','🌙','☀️','🏔️','🎵','📚','✏️','🗒️','💼']

export function countWords(html: string): number {
  const text = html.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim()
  return text ? text.split(' ').length : 0
}

export const DEFAULT_SETTINGS: AppSettings = {
  dark:   { bg: '#12151C', text: '#d4d8e4' },
  light:  { bg: '#f5f6fa', text: '#1a1e28' },
  accent: '#078d70',
  fontSize: 14,
  fontFamily: 'system',
  opacity: 1.0,
  launchAtStartup: false,
  showInAltTab: true,
  wipeNotesOnUninstall: false,
}

export const README_CONTENT = `<h1 style="margin-bottom:2px">RB Notes</h1><p style="opacity:0.35;font-size:12px;margin-bottom:14px">v0.1.0-alpha</p><p style="opacity:0.2;letter-spacing:2px;margin-bottom:14px">──────────────────────</p><h2>Modes</h2><p style="margin:4px 0 2px"><strong>📌 Pin</strong> &nbsp;— floats above all windows</p><p style="margin:0 0 12px"><strong>🖥 Behind</strong> &nbsp;— ambient, hides behind others <em>(default)</em></p><h2>Shortcuts</h2><p style="margin:4px 0 2px"><strong>Ctrl+B</strong> bold &nbsp;·&nbsp; <strong>Ctrl+I</strong> italic &nbsp;·&nbsp; <strong>Ctrl+U</strong> strikethrough</p><p style="margin:4px 0 2px"><strong>Ctrl+Scroll</strong> — increase / decrease font size</p><p style="margin:0 0 12px"><strong>Enter</strong> in a todo → new todo &nbsp;·&nbsp; <strong>Backspace</strong> on empty todo → paragraph</p><h2>Notes</h2><p style="margin:4px 0 2px">Multiple notes with emoji icons — switch from the top-left dropdown</p><p style="margin:4px 0 2px">Open additional windows with the stacked windows button in the titlebar</p><p style="margin:0 0 12px">Saves automatically as you type</p><h2>Settings</h2><p style="margin:4px 0">Customize background, text color, accent, font family, font size, opacity, and launch at startup from the <strong>⚙</strong> menu</p>`
