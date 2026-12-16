import { ipcMain, shell, app, BrowserWindow, dialog } from 'electron'
import { existsSync, readFileSync, writeFileSync } from 'fs'
import { join, dirname, basename } from 'path'
import { createWindow } from './index'
import { safeExternalUrl } from '../../shared/safeUrl'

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

  ipcMain.handle('open-external', (_, url: unknown) => {
    const safe = safeExternalUrl(url)
    if (safe) return shell.openExternal(safe)
  })

  // Temporarily pin window to top during eyedropper, then restore
  let savedAlwaysOnTop = false
  ipcMain.handle('eyedropper-start', () => {
    const win = getWin()
    if (!win) return
    savedAlwaysOnTop = win.isAlwaysOnTop()
    win.setAlwaysOnTop(true, 'floating')
  })
  ipcMain.handle('eyedropper-end', () => {
    const win = getWin()
    if (!win) return
    win.setAlwaysOnTop(savedAlwaysOnTop, 'floating')
  })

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
