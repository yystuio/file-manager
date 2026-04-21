import { create } from "zustand";
import type { Config, Group, SubGroup } from "../types";

interface Store {
  config: Config | null;
  activeGroupId: string;
  activeSubGroupId: string | null;
  searchQuery: string;
  loading: boolean;
  loadConfig: () => Promise<void>;
  saveConfig: () => Promise<void>;
  setActiveGroup: (id: string) => void;
  setActiveSubGroup: (id: string | null) => void;
  setSearchQuery: (query: string) => void;
  addGroup: (name: string) => void;
  addSubGroup: (parentId: string, name: string) => void;
  deleteGroup: (id: string) => void;
  deleteSubGroup: (parentId: string, subId: string) => void;
  moveGroup: (fromIndex: number, toIndex: number) => void;
  renameGroup: (id: string, name: string) => void;
  renameSubGroup: (parentId: string, subId: string, name: string) => void;
  addFileToGroup: (groupId: string, path: string) => Promise<void>;
  addFilesToGroup: (groupId: string, paths: string[]) => Promise<void>;
  removeFileFromGroup: (groupId: string, fileId: string) => void;
  openFile: (path: string) => Promise<void>;
  showInExplorer: (path: string) => Promise<void>;
  selectFiles: () => Promise<string[]>;
  selectFilesAndFolders: () => Promise<string[]>;
  selectFolders: () => Promise<string[]>;
}

function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

export const useStore = create<Store>((set, get) => ({
  config: null,
  activeGroupId: "all",
  activeSubGroupId: null,
  searchQuery: "",
  loading: true,

  loadConfig: async () => {
    try {
      const config = await window.electronAPI.loadConfig();
      set({
        config,
        activeGroupId: config.last_active_group || "all",
        activeSubGroupId: config.last_active_subgroup || null,
        loading: false,
      });
    } catch (e) {
      console.error("Failed to load config:", e);
      set({
        config: {
          version: "1.0",
          groups: [{ id: "default", name: "默认分类", color: "#4A90E2", files: [], subGroups: [] }],
          last_active_group: "all",
          last_active_subgroup: null,
        },
        loading: false,
      });
    }
  },

  saveConfig: async () => {
    const { config, activeGroupId, activeSubGroupId } = get();
    if (!config) return;
    try {
      const configToSave = {
        ...config,
        last_active_group: activeGroupId,
        last_active_subgroup: activeSubGroupId,
      };
      await window.electronAPI.saveConfig(configToSave);
    } catch (e) {
      console.error("Failed to save config:", e);
    }
  },

  setActiveGroup: (id: string) => {
    set({ activeGroupId: id, activeSubGroupId: null });
    get().saveConfig();
  },

  setActiveSubGroup: (id: string | null) => {
    set({ activeSubGroupId: id });
    get().saveConfig();
  },

  setSearchQuery: (query: string) => {
    set({ searchQuery: query });
  },

  addGroup: (name: string) => {
    const { config } = get();
    if (!config) return;
    const colors = ["#4A90E2", "#50C878", "#ED6A5E", "#F4A460", "#9B59B6", "#1ABC9C"];
    const newGroup: Group = {
      id: generateId(),
      name,
      color: colors[config.groups.length % colors.length],
      files: [],
      subGroups: [],
    };
    set({
      config: {
        ...config,
        groups: [...config.groups, newGroup],
      },
    });
    get().saveConfig();
  },

  addSubGroup: (parentId: string, name: string) => {
    const { config } = get();
    if (!config) return;
    const newSubGroup: SubGroup = {
      id: generateId(),
      name,
      files: [],
    };
    const newGroups = config.groups.map((g) => {
      if (g.id === parentId) {
        return {
          ...g,
          subGroups: [...(g.subGroups || []), newSubGroup],
        };
      }
      return g;
    });
    set({ config: { ...config, groups: newGroups } });
    get().saveConfig();
  },

  deleteGroup: (id: string) => {
    const { config, activeGroupId } = get();
    if (!config || id === "default") return;
    const newGroups = config.groups.filter((g) => g.id !== id);
    const newActiveId = activeGroupId === id ? "all" : activeGroupId;
    set({
      config: { ...config, groups: newGroups },
      activeGroupId: newActiveId,
      activeSubGroupId: null,
    });
    get().saveConfig();
  },

  deleteSubGroup: (parentId: string, subId: string) => {
    const { config, activeSubGroupId } = get();
    if (!config) return;
    const newGroups = config.groups.map((g) => {
      if (g.id === parentId) {
        return {
          ...g,
          subGroups: (g.subGroups || []).filter((sg) => sg.id !== subId),
        };
      }
      return g;
    });
    const newActiveSubId = activeSubGroupId === subId ? null : activeSubGroupId;
    set({
      config: { ...config, groups: newGroups },
      activeSubGroupId: newActiveSubId,
    });
    get().saveConfig();
  },

  renameSubGroup: (parentId: string, subId: string, name: string) => {
    const { config } = get();
    if (!config) return;
    const newGroups = config.groups.map((g) => {
      if (g.id === parentId) {
        const newSubGroups = (g.subGroups || []).map((sg) => {
          if (sg.id === subId) {
            return { ...sg, name };
          }
          return sg;
        });
        return { ...g, subGroups: newSubGroups };
      }
      return g;
    });
    set({ config: { ...config, groups: newGroups } });
    get().saveConfig();
  },

  moveGroup: (fromIndex: number, toIndex: number) => {
    const { config } = get();
    if (!config) return;
    const groups = [...config.groups];
    const [removed] = groups.splice(fromIndex, 1);
    groups.splice(toIndex, 0, removed);
    set({ config: { ...config, groups } });
    get().saveConfig();
  },

  renameGroup: (id: string, name: string) => {
    const { config } = get();
    if (!config) return;
    const newGroups = config.groups.map((g) => {
      if (g.id === id) {
        return { ...g, name };
      }
      return g;
    });
    set({ config: { ...config, groups: newGroups } });
    get().saveConfig();
  },

  addFileToGroup: async (groupId: string, filePath: string) => {
    try {
      const fileInfo = await window.electronAPI.getFileInfo(filePath);
      if (!fileInfo) return;
      const { config } = get();
      if (!config) return;

      const [mainGroupId, subGroupId] = groupId.includes(":")
        ? groupId.split(":")
        : [groupId, null];

      const newGroups = config.groups.map((g) => {
        if (g.id === mainGroupId) {
          if (subGroupId) {
            const newSubGroups = (g.subGroups || []).map((sg) => {
              if (sg.id === subGroupId) {
                const exists = sg.files.some((f) => f.path === filePath);
                if (exists) return sg;
                return { ...sg, files: [...sg.files, fileInfo] };
              }
              return sg;
            });
            return { ...g, subGroups: newSubGroups };
          } else {
            const exists = g.files.some((f) => f.path === filePath);
            if (exists) return g;
            return { ...g, files: [...g.files, fileInfo] };
          }
        }
        return g;
      });
      set({ config: { ...config, groups: newGroups } });
      get().saveConfig();
    } catch (e) {
      console.error("Failed to add file:", e);
    }
  },

  addFilesToGroup: async (groupId: string, paths: string[]) => {
    for (const path of paths) {
      await get().addFileToGroup(groupId, path);
    }
  },

  removeFileFromGroup: (groupId: string, fileId: string) => {
    const { config } = get();
    if (!config) return;

    const [mainGroupId, subGroupId] = groupId.includes(":")
      ? groupId.split(":")
      : [groupId, null];

    const newGroups = config.groups.map((g) => {
      if (g.id === mainGroupId) {
        if (subGroupId) {
          const newSubGroups = (g.subGroups || []).map((sg) => {
            if (sg.id === subGroupId) {
              return { ...sg, files: sg.files.filter((f) => f.id !== fileId) };
            }
            return sg;
          });
          return { ...g, subGroups: newSubGroups };
        } else {
          return { ...g, files: g.files.filter((f) => f.id !== fileId) };
        }
      }
      return g;
    });
    set({ config: { ...config, groups: newGroups } });
    get().saveConfig();
  },

  openFile: async (path: string) => {
    try {
      await window.electronAPI.openFile(path);
    } catch (e) {
      console.error("Failed to open file:", e);
    }
  },

  showInExplorer: async (path: string) => {
    try {
      await window.electronAPI.showInExplorer(path);
    } catch (e) {
      console.error("Failed to show in explorer:", e);
    }
  },

  selectFiles: async () => {
    try {
      return await window.electronAPI.selectFiles();
    } catch (e) {
      console.error("Failed to select files:", e);
      return [];
    }
  },

  selectFilesAndFolders: async () => {
    try {
      return await window.electronAPI.selectFilesAndFolders();
    } catch (e) {
      console.error("Failed to select files and folders:", e);
      return [];
    }
  },

  selectFolders: async () => {
    try {
      return await window.electronAPI.selectFolders();
    } catch (e) {
      console.error("Failed to select folders:", e);
      return [];
    }
  },
}));
