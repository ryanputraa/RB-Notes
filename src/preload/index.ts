import { contextBridge, ipcRenderer } from 'electron'
import type { AppData, WindowMode } from '../../shared/types'

contextBridge.exposeInMainWorld('api', {
  minimize: (): void => { ipcRenderer.invoke('minimize-window') },
  close: (): void => { ipcRenderer.invoke('close-window') },
  setWindowMode: (mode: WindowMode): void => { ipcRenderer.invoke('set-window-mode', mode) },
  setOpacity: (opacity: number): void => { ipcRenderer.invoke('set-opacity', opacity) },
  openExternal: (url: string): void => { ipcRenderer.invoke('open-external', url) },
  openNewWindow: (): void => { ipcRenderer.invoke('open-new-window') },
  setLaunchAtStartup: (enabled: boolean): void => { ipcRenderer.invoke('set-launch-at-startup', enabled) },
  importTxtFile: (): Promise<{ text: string; name: string } | null> => ipcRenderer.invoke('import-txt-file'),
  loadData: (): Promise<AppData | null> => ipcRenderer.invoke('load-data'),
  saveData: (data: AppData): Promise<void> => ipcRenderer.invoke('save-data', data),
})
