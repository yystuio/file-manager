import { contextBridge, ipcRenderer } from "electron";

contextBridge.exposeInMainWorld("electronAPI", {
  loadConfig: () => ipcRenderer.invoke("load-config"),
  saveConfig: (config: any) => ipcRenderer.invoke("save-config", config),
  getFileInfo: (path: string) => ipcRenderer.invoke("get-file-info", path),
  openFile: (path: string) => ipcRenderer.invoke("open-file", path),
  showInExplorer: (path: string) => ipcRenderer.invoke("show-in-explorer", path),
  selectFiles: () => ipcRenderer.invoke("select-files"),
  selectFilesAndFolders: () => ipcRenderer.invoke("select-files-and-folders"),
  selectFolders: () => ipcRenderer.invoke("select-folders"),
});
