import { app, BrowserWindow, Menu, Tray, nativeImage, screen, type NativeImage } from 'electron'
import { join, dirname, basename } from 'path'
import { spawn } from 'child_process'
import { existsSync, readFileSync, rmSync } from 'fs'
import { registerIpcHandlers } from './ipc'

// Ensure consistent app name in dev and prod (productName handles prod via electron-builder)
app.setName('RB Notes')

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

function getTrayIconPath(): string {
  return app.isPackaged
    ? join(process.resourcesPath, 'icon.ico')
    : join(__dirname, '../../build/icon.ico')
}

function getTrayIcon(): NativeImage {
  const icoPath = getTrayIconPath()
  const ico = nativeImage.createFromPath(icoPath)
  if (!ico.isEmpty()) {
    // Convert ICO → PNG data URL → resize to 32x32.
    // This avoids the Windows tray bug where resizing a raw ICO
    // nativeImage produces a bitmap the system tray can't render.
    try {
      const png = nativeImage.createFromDataURL(ico.toDataURL())
      if (!png.isEmpty()) return png.resize({ width: 32, height: 32 })
    } catch {}
  }
  return ico
}

function setupTray(): void {
  const icon = getTrayIcon()
  tray = new Tray(icon)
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

export function createWindow(): void {
  const { width } = screen.getPrimaryDisplay().workAreaSize

  const win = new BrowserWindow({
    width: 440,
    height: 520,
    minWidth: 280,
    minHeight: 300,
    x: width - 480,
    y: 60,
    frame: false,
    transparent: true,
    hasShadow: false,
    resizable: true,
    skipTaskbar: true,   // all modes hide from taskbar by default
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false
    },
    show: false
  })

  win.once('ready-to-show', () => win.show())

  if (process.env['ELECTRON_RENDERER_URL']) {
    win.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    win.loadFile(join(__dirname, '../renderer/index.html'))
  }

  // Restore position/size for first window
  win.webContents.once('did-finish-load', () => {
    const { existsSync, readFileSync } = require('fs')
    const { join: pjoin } = require('path')
    const winStatePath = pjoin(app.getPath('userData'), 'winstate.json')
    try {
      if (existsSync(winStatePath)) {
        const s = JSON.parse(readFileSync(winStatePath, 'utf8'))
        if (s.x !== undefined) win.setPosition(s.x, s.y)
        if (s.width !== undefined) win.setSize(s.width, s.height)
      }
    } catch {}
  })

  win.on('close', () => {
    const { writeFileSync } = require('fs')
    const { join: pjoin } = require('path')
    try {
      const [x, y] = win.getPosition()
      const [w, h] = win.getSize()
      writeFileSync(
        pjoin(app.getPath('userData'), 'winstate.json'),
        JSON.stringify({ x, y, width: w, height: h }),
        'utf8'
      )
    } catch {}
  })
}

app.whenReady().then(() => {
  Menu.setApplicationMenu(null)
  registerIpcHandlers()
  createWindow()
  setupTray()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

// Keep app alive in tray — don't quit when all windows are closed
app.on('window-all-closed', () => {
  // Intentionally do nothing: app lives in the system tray
  // Use tray context menu "Quit RB Notes" to exit completely
})
