import { ipcMain, shell, app, BrowserWindow, dialog } from 'electron'
import { existsSync, readFileSync, writeFileSync } from 'fs'
import { join, dirname, basename } from 'path'
import { spawn } from 'child_process'
import { createWindow } from './index'

function getWin(): BrowserWindow | undefined {
  return BrowserWindow.getAllWindows()[0]
}

export function registerIpcHandlers(): void {
  const dataPath = join(app.getPath('userData'), 'notes-data.json')

  // ── Window controls ──────────────────────────────────────────────────────
  ipcMain.handle('minimize-window', () => getWin()?.minimize())
  ipcMain.handle('close-window', () => getWin()?.close())

  ipcMain.handle('maximize-window', () => {
    const win = getWin()
    if (!win) return false
    if (win.isMaximized()) {
      win.unmaximize()
      return false
    } else {
      win.maximize()
      return true
    }
  })

  ipcMain.handle('set-window-mode', (_, mode: 'behind' | 'top') => {
    const win = getWin()
    if (!win) return
    // All modes stay hidden from taskbar
    win.setSkipTaskbar(true)
    if (mode === 'top') {
      win.setAlwaysOnTop(true, 'floating')
    } else {
      win.setAlwaysOnTop(false)
      setTimeout(() => {
        if (win && !win.isDestroyed()) win.blur()
      }, 80)
    }
  })

  ipcMain.handle('set-opacity', (_, opacity: number) => {
    getWin()?.setOpacity(Math.max(0.1, Math.min(1, opacity)))
  })

  ipcMain.handle('set-movable', (_, movable: boolean) => {
    getWin()?.setMovable(movable)
  })

  ipcMain.handle('set-show-in-alt-tab', (_, show: boolean) => {
    // skipTaskbar=true hides from both taskbar AND Alt+Tab on Windows.
    // Flip it based on the setting.
    BrowserWindow.getAllWindows().forEach(w => w.setSkipTaskbar(!show))
  })

  ipcMain.handle('save-note-as', async (_, content: string, defaultName: string) => {
    const { writeFileSync } = require('fs')
    const win = getWin()
    const result = await dialog.showSaveDialog(win!, {
      title: 'Save note as',
      defaultPath: defaultName || 'note',
      filters: [
        { name: 'Text file', extensions: ['txt'] },
        { name: 'Markdown', extensions: ['md'] },
        { name: 'All files', extensions: ['*'] },
      ]
    })
    if (result.canceled || !result.filePath) return false
    try {
      // Strip HTML tags for plain text; preserve newlines from block elements
      const plain = content
        .replace(/<br\s*\/?>/gi, '\n')
        .replace(/<\/(div|p|h[1-6]|li|pre)>/gi, '\n')
        .replace(/<[^>]+>/g, '')
        .replace(/&amp;/g, '&')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&nbsp;/g, ' ')
        .replace(/\n{3,}/g, '\n\n')
        .trim()
      writeFileSync(result.filePath, plain, 'utf-8')
      return true
    } catch { return false }
  })

  // Native Windows color picker — opens the OS ColorDialog (floats freely like Photoshop).
  // Chromium's built-in <input type="color"> is rendered inside the window and can't
  // escape its bounds. PowerShell's System.Windows.Forms.ColorDialog is a real OS dialog.
  ipcMain.handle('pick-color', (_evt, currentColor: string): Promise<string | null> => {
    return new Promise((resolve) => {
      if (process.platform !== 'win32') { resolve(null); return }
      // Parse the current hex color into R,G,B for pre-selecting it in the dialog
      const hex = currentColor.replace('#', '')
      const r = parseInt(hex.slice(0, 2), 16) || 0
      const g = parseInt(hex.slice(2, 4), 16) || 0
      const b = parseInt(hex.slice(4, 6), 16) || 0
      const ps = `
Add-Type -AssemblyName System.Windows.Forms
$d = New-Object System.Windows.Forms.ColorDialog
$d.Color = [System.Drawing.Color]::FromArgb(${r},${g},${b})
$d.FullOpen = $true
if ($d.ShowDialog() -eq 'OK') {
  $c = $d.Color
  '#{0:X2}{1:X2}{2:X2}' -f $c.R,$c.G,$c.B
}
`.trim()
      let out = ''
      const proc = spawn('powershell', ['-NoProfile', '-NonInteractive', '-Command', ps], { windowsHide: true })
      proc.stdout.on('data', (d: Buffer) => { out += d.toString() })
      proc.on('close', () => {
        const hex = out.trim()
        resolve(/^#[0-9a-fA-F]{6}$/.test(hex) ? hex : null)
      })
      proc.on('error', () => resolve(null))
    })
  })

  ipcMain.handle('open-external', (_, url: string) => shell.openExternal(url))

  ipcMain.handle('open-new-window', () => createWindow())

  ipcMain.handle('set-launch-at-startup', (_, enabled: boolean) => {
    if (process.platform === 'win32' && app.isPackaged) {
      // Squirrel-installed apps must start via Update.exe --processStart,
      // not the app exe directly. Using the app exe path breaks after
      // Squirrel updates (the version folder path changes).
      const updateExe = join(dirname(process.execPath), '..', 'Update.exe')
      app.setLoginItemSettings({
        openAtLogin: enabled,
        path: updateExe,
        args: ['--processStart', basename(process.execPath)]
      })
    } else {
      app.setLoginItemSettings({ openAtLogin: enabled })
    }
  })

  ipcMain.handle('import-txt-file', async () => {
    const { readFileSync } = require('fs')
    const result = await dialog.showOpenDialog({
      title: 'Import note from text file',
      filters: [{ name: 'Text files', extensions: ['txt', 'md'] }],
      properties: ['openFile']
    })
    if (result.canceled || result.filePaths.length === 0) return null
    try {
      const text = readFileSync(result.filePaths[0], 'utf-8')
      const name = require('path').basename(result.filePaths[0], require('path').extname(result.filePaths[0]))
      return { text, name }
    } catch { return null }
  })

  // ── Data persistence ─────────────────────────────────────────────────────
  ipcMain.handle('load-data', () => {
    try {
      if (existsSync(dataPath)) return JSON.parse(readFileSync(dataPath, 'utf8'))
    } catch (e) { console.error('load-data:', e) }
    return null
  })

  ipcMain.handle('save-data', (_, data: unknown) => {
    try {
      writeFileSync(dataPath, JSON.stringify(data, null, 2), 'utf8')
    } catch (e) { console.error('save-data:', e) }
  })
}
