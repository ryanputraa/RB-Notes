export interface Note {
  id: string
  icon: string
  name: string
  content: string
  createdAt: string
  updatedAt: string
}

export type WindowMode = 'behind' | 'top'
export type Theme = 'dark' | 'light'

export interface ThemeColors {
  bg: string
  text: string
}

export interface AppSettings {
  dark: ThemeColors
  light: ThemeColors
  accent: string
  fontSize: number      // 12–18
  fontFamily: string    // 'system' | 'mono' | 'serif'
  opacity: number       // 0.3–1.0
  launchAtStartup: boolean
  showInAltTab: boolean
  wipeNotesOnUninstall: boolean
}

export interface AppData {
  notes: Note[]
  activeNoteId: string | null
  windowMode: WindowMode
  theme: Theme
  settings: AppSettings
}

export interface WinState {
  x: number
  y: number
  width: number
  height: number
}

export interface ElectronAPI {
  minimize: () => void
  close: () => void
  maximize: () => Promise<boolean>   // toggles maximize; returns new isMaximized state
  setWindowMode: (mode: WindowMode) => void
  setOpacity: (opacity: number) => void
  setMovable: (movable: boolean) => void
  setShowInAltTab: (show: boolean) => void
  pickColor: (currentColor: string) => Promise<string | null>
  saveNoteAs: (content: string, defaultName: string) => Promise<boolean>
  openExternal: (url: string) => void
  openNewWindow: () => void
  setLaunchAtStartup: (enabled: boolean) => void
  importTxtFile: () => Promise<{ text: string; name: string } | null>
  loadData: () => Promise<AppData | null>
  saveData: (data: AppData) => Promise<void>
  loadWinState: () => Promise<WinState | null>
}

declare global {
  interface Window {
    api: ElectronAPI
  }
}
