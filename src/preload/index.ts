import { contextBridge, ipcRenderer } from 'electron'
import type { AppData, WindowMode } from '../../shared/types'

contextBridge.exposeInMainWorld('api', {
  minimize: (): void => { ipcRenderer.invoke('minimize-window') },
  close: (): void => { ipcRenderer.invoke('close-window') },
  maximize: (): Promise<boolean> => ipcRenderer.invoke('maximize-window'),
  setWindowMode: (mode: WindowMode): void => { ipcRenderer.invoke('set-window-mode', mode) },
  setOpacity: (opacity: number): void => { ipcRenderer.invoke('set-opacity', opacity) },
  setMovable: (movable: boolean): void => { ipcRenderer.invoke('set-movable', movable) },
  setShowInAltTab: (show: boolean): void => { ipcRenderer.invoke('set-show-in-alt-tab', show) },
  saveNoteAs: (content: string, defaultName: string): Promise<boolean> => ipcRenderer.invoke('save-note-as', content, defaultName),
  openExternal: (url: string): void => { ipcRenderer.invoke('open-external', url) },
  openNewWindow: (): void => { ipcRenderer.invoke('open-new-window') },
  setLaunchAtStartup: (enabled: boolean): void => { ipcRenderer.invoke('set-launch-at-startup', enabled) },
  eyedropperStart: (): void => { ipcRenderer.invoke('eyedropper-start') },
  eyedropperEnd: (): void => { ipcRenderer.invoke('eyedropper-end') },
  importTxtFile: (): Promise<{ text: string; name: string } | null> => ipcRenderer.invoke('import-txt-file'),
  loadData: (): Promise<AppData | null> => ipcRenderer.invoke('load-data'),
  saveData: (data: AppData): Promise<void> => ipcRenderer.invoke('save-data', data),
})
