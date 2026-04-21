import { app, BrowserWindow, ipcMain, shell } from "electron";
import * as path from "path";
import * as fs from "fs";
import Store from "electron-store";

interface FileItem {
  id: string;
  path: string;
  name: string;
  ext: string;
  last_modified: string;
}

interface Group {
  id: string;
  name: string;
  color: string;
  files: FileItem[];
}

interface Config {
  version: string;
  groups: Group[];
  last_active_group: string;
}

const store = new Store<{ config: Config }>({
  defaults: {
    config: {
      version: "1.0",
      groups: [
        {
          id: "default",
          name: "默认分组",
          color: "#4A90E2",
          files: [],
        },
      ],
      last_active_group: "default",
    },
  },
});

let mainWindow: BrowserWindow | null = null;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 800,
    minHeight: 600,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, "preload.js"),
    },
    title: "项目文件管理器",
  });

  if (process.env.NODE_ENV === "development" || process.argv.includes("--dev")) {
    mainWindow.loadURL("http://localhost:5173");
    mainWindow.webContents.openDevTools();
  } else {
    mainWindow.loadFile(path.join(__dirname, "../dist/index.html"));
  }

  mainWindow.on("closed", () => {
    mainWindow = null;
  });
}

app.whenReady().then(() => {
  createWindow();

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});

// IPC handlers
ipcMain.handle("load-config", () => {
  return store.get("config");
});

ipcMain.handle("save-config", (_event, config: Config) => {
  store.set("config", config);
  return true;
});

ipcMain.handle("get-file-info", (_event, filePath: string) => {
  try {
    const stats = fs.statSync(filePath);
    const parsed = path.parse(filePath);
    return {
      id: `${stats.ino}-${stats.dev}`,
      path: filePath,
      name: parsed.name,
      ext: stats.isDirectory() ? ".folder" : parsed.ext,
      last_modified: stats.mtime.toISOString().replace("T", " ").substring(0, 16),
    };
  } catch (error) {
    console.error("Error getting file info:", error);
    return null;
  }
});

ipcMain.handle("open-file", (_event, filePath: string) => {
  shell.openPath(filePath);
});

ipcMain.handle("show-in-explorer", (_event, filePath: string) => {
  shell.showItemInFolder(filePath);
});

ipcMain.handle("select-files", async () => {
  const { dialog } = require("electron");
  const result = await dialog.showOpenDialog({
    properties: ["openFile", "multiSelections"],
  });
  return result.canceled ? [] : result.filePaths;
});

ipcMain.handle("select-files-and-folders", async () => {
  const { dialog } = require("electron");
  const result = await dialog.showOpenDialog({
    properties: ["openFile", "multiSelections"],
    filters: [
      { name: "所有文件", extensions: ["*"] },
    ],
  });
  return result.canceled ? [] : result.filePaths;
});

ipcMain.handle("select-folders", async () => {
  const { dialog } = require("electron");
  const result = await dialog.showOpenDialog({
    properties: ["openDirectory", "multiSelections"],
  });
  return result.canceled ? [] : result.filePaths;
});
