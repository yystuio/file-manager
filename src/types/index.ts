export interface FileItem {
  id: string;
  path: string;
  name: string;
  ext: string;
  last_modified: string;
}

export interface SubGroup {
  id: string;
  name: string;
  files: FileItem[];
}

export interface Group {
  id: string;
  name: string;
  color: string;
  files: FileItem[];
  subGroups?: SubGroup[];
}

export interface Config {
  version: string;
  groups: Group[];
  last_active_group: string;
  last_active_subgroup: string | null;
}

declare global {
  interface Window {
    electronAPI: {
      loadConfig: () => Promise<Config>;
      saveConfig: (config: Config) => Promise<boolean>;
      getFileInfo: (path: string) => Promise<FileItem | null>;
      openFile: (path: string) => Promise<void>;
      showInExplorer: (path: string) => Promise<void>;
      selectFiles: () => Promise<string[]>;
      selectFilesAndFolders: () => Promise<string[]>;
      selectFolders: () => Promise<string[]>;
    };
  }
}
