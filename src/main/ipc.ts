import { ipcMain, shell, app, BrowserWindow, dialog } from 'electron'
import { existsSync, readFileSync, writeFileSync } from 'fs'
import { join } from 'path'
import { createWindow } from './index'

function getWin(): BrowserWindow | undefined {
  return BrowserWindow.getAllWindows()[0]
}

export function registerIpcHandlers(): void {
  const dataPath = join(app.getPath('userData'), 'notes-data.json')

  // ── Window controls ──────────────────────────────────────────────────────
  ipcMain.handle('minimize-window', () => getWin()?.minimize())
  ipcMain.handle('close-window', () => getWin()?.close())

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

  ipcMain.handle('open-external', (_, url: string) => shell.openExternal(url))

  ipcMain.handle('open-new-window', () => createWindow())

  ipcMain.handle('set-launch-at-startup', (_, enabled: boolean) => {
    app.setLoginItemSettings({ openAtLogin: enabled })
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
