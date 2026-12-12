import { app, BrowserWindow, Menu, Tray, nativeImage, screen, shell, type NativeImage } from 'electron'
import { join, dirname, basename } from 'path'
import { spawn } from 'child_process'
import { existsSync, readFileSync, writeFileSync, rmSync } from 'fs'
import { registerIpcHandlers } from './ipc'
import { safeExternalUrl } from '../../shared/safeUrl'

// Ensure consistent app name in dev and prod (productName handles prod via electron-builder)
app.setName('RB Notes')

// Must be set before app is ready — required for Windows system tray icon
// to be visible and for notifications/taskbar grouping to work correctly.
// Without this, Windows can't associate the tray icon with the app identity
// and the icon shows as blank/invisible in the notification area.
if (process.platform === 'win32') {
  app.setAppUserModelId('com.rb.notes')
}

// Squirrel Windows installer lifecycle
if (process.platform === 'win32') {
  const squirrelEvent = process.argv[1]
  if (squirrelEvent?.startsWith('--squirrel-') && squirrelEvent !== '--squirrel-firstrun') {
    const updateExe = join(dirname(process.execPath), '..', 'Update.exe')
    const exeName = basename(process.execPath)
    const spawnUpdate = (args: string[]): void => {
      try { spawn(updateExe, args, { detached: true }).unref() } catch {}
    }
    if (squirrelEvent === '--squirrel-install' || squirrelEvent === '--squirrel-updated') {
      spawnUpdate(['--createShortcut', exeName])
    } else if (squirrelEvent === '--squirrel-uninstall') {
      spawnUpdate(['--removeShortcut', exeName])
      // Delete notes data if user opted in
      try {
        const dataPath = join(app.getPath('userData'), 'notes-data.json')
        const settingsPath = dataPath // settings embedded in data file
        if (existsSync(settingsPath)) {
          const data = JSON.parse(readFileSync(settingsPath, 'utf-8'))
          if (data?.settings?.wipeNotesOnUninstall) {
            rmSync(app.getPath('userData'), { recursive: true, force: true })
          }
        }
      } catch {}
    }
    setTimeout(() => app.quit(), 1000)
  }
}

let tray: Tray | null = null

function getTrayIcon(): NativeImage {
  // Bundled inside the asar via files[]. app.getAppPath() resolves correctly
  // from both asar (packaged) and the project root (dev).
  // ICO is the Electron-recommended format on Windows — it embeds multiple sizes
  // (16, 32, 48, 256px) so Windows can pick the right frame for each context
  // (taskbar tray, overflow popup, etc).
  const icoPath = join(app.getAppPath(), 'assets', 'logo.ico')
  if (existsSync(icoPath)) {
    const img = nativeImage.createFromPath(icoPath)
    if (!img.isEmpty()) return img
  }
  // Fallback: PNG from the same bundled assets folder
  const pngPath = join(app.getAppPath(), 'assets', 'logo.png')
  return nativeImage.createFromPath(pngPath).resize({ width: 16, height: 16 })
}

function setupTray(): void {
  const icon = getTrayIcon()

  // Pass a stable GUID to Tray. Without this, Electron derives the GUID from
  // the exe path. Squirrel puts each version in a different folder, so the
  // path — and therefore the GUID — changes on every update. Windows treats
  // each new GUID as a brand-new icon and hides it in the overflow popup by
  // default. A fixed GUID lets Windows remember the user's show/hide
  // preference across installs and updates.
  tray = new Tray(icon, 'a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d')
  tray.setToolTip('RB Notes')

  const updateMenu = (): void => {
    const wins = BrowserWindow.getAllWindows()
    const anyVisible = wins.some(w => w.isVisible())
    tray!.setContextMenu(Menu.buildFromTemplate([
      {
        label: anyVisible ? 'Hide Notes' : 'Show Notes',
        click: (): void => {
          const windows = BrowserWindow.getAllWindows()
          if (windows.length === 0) {
            createWindow()
          } else if (anyVisible) {
            windows.forEach(w => w.hide())
          } else {
            windows.forEach(w => { w.show(); w.focus() })
          }
          updateMenu()
        }
      },
      {
        label: 'New Window',
        click: (): void => createWindow()
      },
      { type: 'separator' },
      {
        label: 'Quit RB Notes',
        click: (): void => {
          tray?.destroy()
          app.quit()
        }
      }
    ]))
  }

  updateMenu()

  tray.on('double-click', () => {
    const wins = BrowserWindow.getAllWindows()
    if (wins.length === 0) {
      createWindow()
    } else {
      wins.forEach(w => { w.show(); w.focus() })
    }
    updateMenu()
  })

  tray.on('click', () => {
    const wins = BrowserWindow.getAllWindows()
    if (wins.length === 0) {
      createWindow()
    } else {
      const anyVisible = wins.some(w => w.isVisible())
      if (anyVisible) {
        wins.forEach(w => w.hide())
      } else {
        wins.forEach(w => { w.show(); w.focus() })
      }
    }
    updateMenu()
  })
}

// ── Multi-window session state ────────────────────────────────────────────────
// winstates.json stores an array of { x, y, width, height } — one per open
// window. On startup we restore exactly as many windows as were open, each at
// its last position. When a window is closed mid-session, its entry is removed.
// When the app fully quits (via tray "Quit"), all remaining windows are written.

interface WinStateEntry { x: number; y: number; width: number; height: number }

function winStatesPath(): string {
  return join(app.getPath('userData'), 'winstates.json')
}

function loadWinStates(): WinStateEntry[] {
  try {
    const p = winStatesPath()
    if (existsSync(p)) return JSON.parse(readFileSync(p, 'utf8'))
  } catch {}
  return []
}

function saveAllWinStates(): void {
  try {
    const states = BrowserWindow.getAllWindows().map(w => {
      const [x, y] = w.getPosition()
      const [width, height] = w.getSize()
      return { x, y, width, height }
    })
    writeFileSync(winStatesPath(), JSON.stringify(states), 'utf8')
  } catch {}
}

function removeWinState(win: BrowserWindow): void {
  // Re-save all remaining windows, excluding the one being closed
  try {
    const states = BrowserWindow.getAllWindows()
      .filter(w => w !== win && !w.isDestroyed())
      .map(w => {
        const [x, y] = w.getPosition()
        const [width, height] = w.getSize()
        return { x, y, width, height }
      })
    writeFileSync(winStatesPath(), JSON.stringify(states), 'utf8')
  } catch {}
}

export function createWindow(savedState?: WinStateEntry): void {
  const { width } = screen.getPrimaryDisplay().workAreaSize

  const win = new BrowserWindow({
    width: savedState?.width ?? 440,
    height: savedState?.height ?? 520,
    minWidth: 280,
    minHeight: 300,
    x: savedState?.x ?? (width - 480),
    y: savedState?.y ?? 60,
    frame: false,
    transparent: false,
    backgroundColor: '#12151C',
    hasShadow: true,
    resizable: true,
    skipTaskbar: true,
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false
    },
    show: false
  })

  win.once('ready-to-show', () => win.show())

  // The window only ever shows the app. A link that tries to open a new window
  // or navigate this one goes to the default browser instead, and only if it
  // is a web or mail link (see shared/safeUrl.ts).
  win.webContents.setWindowOpenHandler(({ url }) => {
    const safe = safeExternalUrl(url)
    if (safe) shell.openExternal(safe)
    return { action: 'deny' }
  })
  win.webContents.on('will-navigate', (event, url) => {
    if (url === win.webContents.getURL()) return
    event.preventDefault()
    const safe = safeExternalUrl(url)
    if (safe) shell.openExternal(safe)
  })

  if (process.env['ELECTRON_RENDERER_URL']) {
    win.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    win.loadFile(join(__dirname, '../renderer/index.html'))
  }

  // When this window closes, remove just its entry so other windows are unchanged
  win.on('close', () => removeWinState(win))
}

app.whenReady().then(() => {
  Menu.setApplicationMenu(null)
  registerIpcHandlers()

  // Restore all windows from the previous session, or open one fresh window
  const states = loadWinStates()
  if (states.length > 0) {
    states.forEach(s => createWindow(s))
  } else {
    createWindow()
  }

  // Delay tray creation by 200 ms — Windows notification area occasionally
  // drops icons registered the instant the process starts.
  setTimeout(setupTray, 200)

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

// Keep app alive in tray — don't quit when all windows are closed
app.on('window-all-closed', () => {
  // Intentionally do nothing: app lives in the system tray
})

// On full quit (tray "Quit RB Notes"), save all open windows before exit
app.on('before-quit', () => {
  saveAllWinStates()
})
