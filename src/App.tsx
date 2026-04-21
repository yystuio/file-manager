import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useStore } from "./hooks/useStore";
import type { FileItem, Group } from "./types";

function getFileIcon(ext: string): string {
  const icons: Record<string, string> = {
    ".docx": "📝", ".doc": "📝", ".pdf": "📕", ".xlsx": "📊", ".xls": "📊",
    ".pptx": "📽️", ".ppt": "📽️", ".txt": "📄", ".md": "📋", ".json": "📋",
    ".xml": "📋", ".jpg": "🖼️", ".jpeg": "🖼️", ".png": "🖼️", ".gif": "🖼️",
    ".mp4": "🎬", ".avi": "🎬", ".mov": "🎬", ".mp3": "🎵", ".wav": "🎵",
    ".zip": "📦", ".rar": "📦", ".7z": "📦", ".py": "🐍", ".js": "📜",
    ".ts": "📜", ".tsx": "📜", ".jsx": "📜", ".html": "🌐", ".css": "🎨",
    ".java": "☕", ".c": "⚙️", ".cpp": "⚙️", ".h": "⚙️", ".go": "🔵",
    ".rs": "🦀", ".sql": "🗃️", ".db": "🗃️", ".csv": "📈", ".log": "📋",
    ".lnk": "🔗", ".folder": "📁",
  };
  return icons[ext.toLowerCase()] || "📄";
}

function formatTimeAgo(dateStr: string): string {
  try {
    const date = new Date(dateStr.replace(" ", "T"));
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);
    if (diffMins < 1) return "刚刚";
    if (diffMins < 60) return `${diffMins}分钟前`;
    if (diffHours < 24) return `${diffHours}小时前`;
    if (diffDays < 30) return `${diffDays}天前`;
    return dateStr;
  } catch {
    return dateStr;
  }
}

function FileCard({
  file,
  onOpen,
  onDelete,
  onShowInExplorer,
}: {
  file: FileItem;
  onOpen: () => void;
  onDelete: () => void;
  onShowInExplorer: () => void;
}) {
  const [showMenu, setShowMenu] = useState(false);
  const [menuPosition, setMenuPosition] = useState<{ x: number; y: number } | null>(null);

  return (
    <div
      className="file-card"
      onClick={onOpen}
      onContextMenu={(e) => {
        e.preventDefault();
        e.stopPropagation();
        let x = e.clientX;
        let y = e.clientY;
        const menuWidth = 160;
        const menuHeight = 120;
        if (x + menuWidth > window.innerWidth) x = window.innerWidth - menuWidth - 5;
        if (y + menuHeight > window.innerHeight) y = window.innerHeight - menuHeight - 5;
        setMenuPosition({ x, y });
        setShowMenu(true);
      }}
    >
      <div className="file-icon">{getFileIcon(file.ext)}</div>
      <div className="file-name" title={file.path}>
        {file.name}
      </div>
      <div className="file-ext">{file.ext}</div>
      <div className="file-time">{formatTimeAgo(file.last_modified)}</div>
      <button
        className="file-open-btn"
        onClick={(e) => {
          e.stopPropagation();
          onOpen();
        }}
      >
        打开
      </button>

      {showMenu && menuPosition && createPortal(
        <>
          <div
            className="context-menu"
            style={{ left: menuPosition.x, top: menuPosition.y }}
          >
            <div className="context-menu-item" onClick={() => { onOpen(); setShowMenu(false); setMenuPosition(null); }}>
              打开
            </div>
            <div className="context-menu-item" onClick={() => { onShowInExplorer(); setShowMenu(false); setMenuPosition(null); }}>
              在资源管理器中显示
            </div>
            <div className="context-menu-item danger" onClick={() => { onDelete(); setShowMenu(false); setMenuPosition(null); }}>
              删除
            </div>
          </div>
          <div className="context-menu-overlay" onClick={() => { setShowMenu(false); setMenuPosition(null); }} />
        </>,
        document.body
      )}
    </div>
  );
}

function CategoryBar({
  groups,
  activeGroupId,
  activeSubGroupId,
  onGroupClick,
  onSubGroupClick,
  onAddGroup,
  onAddSubGroup,
  onRenameGroup,
  onDeleteGroup,
  onDeleteSubGroup,
  onRenameSubGroup,
  onMoveGroup,
}: {
  groups: Group[];
  activeGroupId: string;
  activeSubGroupId: string | null;
  onGroupClick: (id: string) => void;
  onSubGroupClick: (groupId: string, subId: string | null) => void;
  onAddGroup: () => void;
  onAddSubGroup: (parentId: string) => void;
  onRenameGroup: (id: string, name: string) => void;
  onDeleteGroup: (id: string, name: string) => void;
  onDeleteSubGroup: (parentId: string, subId: string, name: string) => void;
  onRenameSubGroup: (parentId: string, subId: string, name: string) => void;
  onMoveGroup: (fromIndex: number, toIndex: number) => void;
}) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingSubId, setEditingSubId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [showMenuId, setShowMenuId] = useState<string | null>(null);
  const [showSubMenuId, setShowSubMenuId] = useState<string | null>(null);
  const [menuPosition, setMenuPosition] = useState<{ x: number; y: number } | null>(null);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);

  const activeGroup = groups.find((g) => g.id === activeGroupId);
  const subGroups = activeGroup?.subGroups || [];

  const handleDoubleClick = (id: string, name: string) => {
    setEditingId(id);
    setEditName(name);
  };

  const handleConfirmRename = (id: string, isSubGroup: boolean = false, parentId?: string) => {
    if (editName.trim()) {
      if (isSubGroup && parentId) {
        onRenameSubGroup(parentId, id, editName.trim());
      } else {
        onRenameGroup(id, editName.trim());
      }
    }
    setEditingId(null);
    setEditingSubId(null);
  };

  const handleSubGroupDoubleClick = (subId: string, name: string) => {
    setEditingSubId(subId);
    setEditName(name);
  };

  const handleContextMenu = (e: React.MouseEvent, id: string) => {
    e.preventDefault();
    e.stopPropagation();
    let x = e.clientX;
    let y = e.clientY;
    const menuWidth = 140;
    const menuHeight = 100;
    if (x + menuWidth > window.innerWidth) x = window.innerWidth - menuWidth - 5;
    if (y + menuHeight > window.innerHeight) y = window.innerHeight - menuHeight - 5;
    setMenuPosition({ x, y });
    setShowMenuId(showMenuId === id ? null : id);
    setShowSubMenuId(null);
  };

  const handleSubContextMenu = (e: React.MouseEvent, id: string) => {
    e.preventDefault();
    e.stopPropagation();
    let x = e.clientX;
    let y = e.clientY;
    const menuWidth = 140;
    const menuHeight = 80;
    if (x + menuWidth > window.innerWidth) x = window.innerWidth - menuWidth - 5;
    if (y + menuHeight > window.innerHeight) y = window.innerHeight - menuHeight - 5;
    setMenuPosition({ x, y });
    setShowSubMenuId(showSubMenuId === id ? null : id);
    setShowMenuId(null);
  };

  return (
    <div className="category-bar">
      <div className="category-tabs">
        <div
          className={`category-tab ${activeGroupId === "all" ? "active" : ""}`}
          onClick={() => onGroupClick("all")}
        >
          <span className="tab-icon">📁</span>
          <span className="tab-name">全部文件</span>
          <span className="tab-count">
            ({groups.reduce((acc, g) => acc + g.files.length + (g.subGroups?.reduce((s, sg) => s + sg.files.length, 0) || 0), 0)})
          </span>
        </div>

        {groups.map((group, index) => (
          <div
            key={group.id}
            className={`category-tab-wrapper ${dragOverIndex === index ? "drag-over" : ""}`}
            draggable
            onDragStart={(e) => {
              setDragIndex(index);
              e.dataTransfer.effectAllowed = "move";
            }}
            onDragOver={(e) => {
              e.preventDefault();
              setDragOverIndex(index);
            }}
            onDragEnd={() => {
              if (dragIndex !== null && dragOverIndex !== null && dragIndex !== dragOverIndex) {
                onMoveGroup(dragIndex, dragOverIndex);
              }
              setDragIndex(null);
              setDragOverIndex(null);
            }}
          >
            {editingId === group.id ? (
              <input
                type="text"
                className="tab-edit-input"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                onBlur={() => handleConfirmRename(group.id)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") handleConfirmRename(group.id);
                  if (e.key === "Escape") setEditingId(null);
                }}
                autoFocus
              />
            ) : (
              <div
                className={`category-tab ${activeGroupId === group.id && !activeSubGroupId ? "active" : ""}`}
                onClick={() => onGroupClick(group.id)}
                onDoubleClick={() => handleDoubleClick(group.id, group.name)}
                onContextMenu={(e) => handleContextMenu(e, group.id)}
              >
                <span className="tab-dot" style={{ background: group.color }} />
                <span className="tab-name">{group.name}</span>
                <span className="tab-count">({group.files.length + (group.subGroups?.reduce((s, sg) => s + sg.files.length, 0) || 0)})</span>
                <button
                  className="tab-add-sub"
                  onClick={(e) => { e.stopPropagation(); onAddSubGroup(group.id); }}
                  title="添加子分类"
                >
                  +
                </button>
              </div>
            )}

            {showMenuId === group.id && menuPosition && createPortal(
              <>
                <div
                  className="tab-context-menu"
                  style={{ left: menuPosition.x, top: menuPosition.y }}
                >
                  <div className="context-menu-item" onClick={() => { handleDoubleClick(group.id, group.name); setShowMenuId(null); setMenuPosition(null); }}>
                    重命名
                  </div>
                  <div className="context-menu-item" onClick={() => { onAddSubGroup(group.id); setShowMenuId(null); setMenuPosition(null); }}>
                    添加子分类
                  </div>
                  {group.id !== "default" && (
                    <div className="context-menu-item danger" onClick={() => { setShowMenuId(null); setMenuPosition(null); onDeleteGroup(group.id, group.name); }}>
                      删除分类
                    </div>
                  )}
                </div>
                <div className="context-menu-overlay" onClick={() => { setShowMenuId(null); setMenuPosition(null); }} />
              </>,
              document.body
            )}
          </div>
        ))}

        <button className="add-category-btn" onClick={onAddGroup}>
          + 新建分类
        </button>
      </div>

      {subGroups.length > 0 && (
        <div className="subcategory-tabs">
          <div
            className={`subcategory-tab ${activeSubGroupId === null ? "active" : ""}`}
            onClick={() => onSubGroupClick(activeGroupId, null)}
          >
            全部
          </div>
          {subGroups.map((sub) => (
            <div
              key={sub.id}
              className={`subcategory-tab ${activeSubGroupId === sub.id ? "active" : ""}`}
              onContextMenu={(e) => handleSubContextMenu(e, sub.id)}
            >
              {editingSubId === sub.id ? (
                <input
                  type="text"
                  className="tab-edit-input"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  onBlur={() => handleConfirmRename(sub.id, true, activeGroupId)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") handleConfirmRename(sub.id, true, activeGroupId);
                    if (e.key === "Escape") setEditingSubId(null);
                  }}
                  autoFocus
                  onClick={(e) => e.stopPropagation()}
                />
              ) : (
                <>
                  <span
                    className="sub-tab-name"
                    onClick={() => onSubGroupClick(activeGroupId, sub.id)}
                    onDoubleClick={() => handleSubGroupDoubleClick(sub.id, sub.name)}
                  >
                    {sub.name}
                  </span>
                  <span className="sub-tab-count">({sub.files.length})</span>
                  <button
                    className="sub-tab-rename-btn"
                    onClick={(e) => { e.stopPropagation(); handleSubGroupDoubleClick(sub.id, sub.name); }}
                    title="重命名"
                  >
                    ✏️
                  </button>
                  <button
                    className="sub-tab-delete-btn"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteSubGroup(activeGroupId, sub.id, sub.name);
                    }}
                    title="删除"
                  >
                    ×
                  </button>
                </>
              )}

              {showSubMenuId === sub.id && menuPosition && createPortal(
                <>
                  <div
                    className="tab-context-menu"
                    style={{ left: menuPosition.x, top: menuPosition.y }}
                  >
                    <div className="context-menu-item" onClick={() => { handleSubGroupDoubleClick(sub.id, sub.name); setShowSubMenuId(null); setMenuPosition(null); }}>
                      重命名
                    </div>
                    <div className="context-menu-item danger" onClick={() => { setShowSubMenuId(null); setMenuPosition(null); onDeleteSubGroup(activeGroupId, sub.id, sub.name); }}>
                      删除
                    </div>
                  </div>
                  <div className="context-menu-overlay" onClick={() => { setShowSubMenuId(null); setMenuPosition(null); }} />
                </>,
                document.body
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function AddFilePanel({ onFilesAdded }: { onFilesAdded: (paths: string[]) => void }) {
  const { selectFilesAndFolders, selectFolders } = useStore();
  const [importing, setImporting] = useState(false);

  const handleAddFiles = async () => {
    setImporting(true);
    const paths = await selectFilesAndFolders();
    setImporting(false);
    if (paths.length > 0) {
      onFilesAdded(paths);
    }
  };

  const handleAddFolders = async () => {
    setImporting(true);
    const paths = await selectFolders();
    setImporting(false);
    if (paths.length > 0) {
      onFilesAdded(paths);
    }
  };

  return (
    <div className="add-file-panel">
      <div style={{ display: "flex", gap: "12px" }}>
        <button className="add-file-btn primary" onClick={handleAddFiles} disabled={importing}>
          <span className="btn-icon">{importing ? "⏳" : "+"}</span>
          <span className="btn-text">
            {importing ? "处理中..." : "批量导入文件/快捷方式"}
          </span>
        </button>
        <button className="add-file-btn primary" onClick={handleAddFolders} disabled={importing}>
          <span className="btn-icon">{importing ? "⏳" : "+"}</span>
          <span className="btn-text">
            {importing ? "处理中..." : "批量导入文件夹"}
          </span>
        </button>
      </div>
      <div className="add-file-hint">
        支持文件、快捷方式、文件夹批量导入
      </div>
    </div>
  );
}

function ImportToast({ count, onClose }: { count: number; onClose: () => void }) {
  useEffect(() => {
    const timer = setTimeout(onClose, 3000);
    return () => clearTimeout(timer);
  }, [onClose]);

  return (
    <div className="toast">
      <span className="toast-icon">✅</span>
      <span className="toast-text">已成功导入 {count} 个文件</span>
      <button className="toast-close" onClick={onClose}>×</button>
    </div>
  );
}

function ConfirmModal({
  isOpen,
  title,
  message,
  onConfirm,
  onCancel,
}: {
  isOpen: boolean;
  title: string;
  message: string;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  if (!isOpen) return null;

  return (
    <div className="modal-overlay">
      <div className="modal">
        <div className="modal-title">{title}</div>
        <div className="modal-message">{message}</div>
        <div className="modal-actions">
          <button className="modal-btn cancel" onClick={onCancel}>取消</button>
          <button className="modal-btn danger" onClick={onConfirm}>确定</button>
        </div>
      </div>
    </div>
  );
}

function InputModal({
  isOpen,
  title,
  placeholder,
  defaultValue,
  onConfirm,
  onCancel,
}: {
  isOpen: boolean;
  title: string;
  placeholder: string;
  defaultValue: string;
  onConfirm: (value: string) => void;
  onCancel: () => void;
}) {
  const [value, setValue] = useState(defaultValue);

  useEffect(() => { setValue(defaultValue); }, [defaultValue]);

  if (!isOpen) return null;

  return (
    <div className="modal-overlay">
      <div className="modal">
        <div className="modal-title">{title}</div>
        <input
          type="text"
          className="modal-input"
          placeholder={placeholder}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          autoFocus
          onKeyDown={(e) => {
            if (e.key === "Enter") onConfirm(value);
            if (e.key === "Escape") onCancel();
          }}
        />
        <div className="modal-actions">
          <button className="modal-btn cancel" onClick={onCancel}>取消</button>
          <button className="modal-btn confirm" onClick={() => onConfirm(value)}>确定</button>
        </div>
      </div>
    </div>
  );
}

interface SubGroup {
  id: string;
  name: string;
  files: FileItem[];
}

interface GroupWithSubGroups extends Group {
  subGroups: SubGroup[];
}

export default function App() {
  const {
    config,
    activeGroupId,
    activeSubGroupId,
    searchQuery,
    loading,
    loadConfig,
    setActiveGroup,
    setActiveSubGroup,
    setSearchQuery,
    addGroup,
    addSubGroup,
    deleteGroup,
    deleteSubGroup,
    moveGroup,
    renameGroup,
    renameSubGroup,
    addFilesToGroup,
    removeFileFromGroup,
    openFile,
    showInExplorer,
  } = useStore();

  const [importToast, setImportToast] = useState<number | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<{ open: boolean; type: "group" | "subGroup"; parentId?: string; groupId: string; groupName: string }>({
    open: false,
    type: "group",
    groupId: "",
    groupName: "",
  });
  const [inputModal, setInputModal] = useState<{ open: boolean; type: "group" | "subGroup"; parentId?: string; value: string }>({
    open: false,
    type: "group",
    value: "",
  });

  useEffect(() => { loadConfig(); }, [loadConfig]);

  const groups = (config?.groups || []) as GroupWithSubGroups[];

  const allFiles = groups.flatMap((g) => [
    ...g.files,
    ...(g.subGroups?.flatMap((sg) => sg.files) || [])
  ]);

  let displayFiles: FileItem[] = [];

  if (activeGroupId === "all") {
    displayFiles = allFiles;
  } else {
    const activeGroup = groups.find((g) => g.id === activeGroupId);
    if (activeGroup) {
      if (activeSubGroupId) {
        const subGroup = activeGroup.subGroups?.find((sg) => sg.id === activeSubGroupId);
        displayFiles = subGroup?.files || [];
      } else {
        displayFiles = activeGroup.files;
      }
    }
  }

  const filteredFiles = displayFiles.filter((f) =>
    f.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (loading) {
    return (
      <div className="loading">
        <div className="loading-spinner" />
        <div>加载中...</div>
      </div>
    );
  }

  const handleFilesAdded = (paths: string[]) => {
    if (paths.length > 0) {
      const targetGroupId = activeSubGroupId
        ? `${activeGroupId}:${activeSubGroupId}`
        : activeGroupId;
      addFilesToGroup(targetGroupId, paths);
      setImportToast(paths.length);
    }
  };

  const handleAddGroup = () => {
    setInputModal({ open: true, type: "group", value: "" });
  };

  const handleAddSubGroup = (parentId: string) => {
    setInputModal({ open: true, type: "subGroup", parentId, value: "" });
  };

  const handleConfirmInput = (value: string) => {
    if (value.trim()) {
      if (inputModal.type === "group") {
        addGroup(value.trim());
      } else if (inputModal.type === "subGroup" && inputModal.parentId) {
        addSubGroup(inputModal.parentId, value.trim());
      }
    }
    setInputModal({ open: false, type: "group", value: "" });
  };

  return (
    <div className="app">
      <header className="header">
        <div className="header-title">
          <span className="header-icon">📁</span>
          <span>项目文件管理器</span>
        </div>
        <div className="header-actions">
          <input
            type="text"
            className="search-input"
            placeholder="搜索文件..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
      </header>

      <CategoryBar
        groups={groups}
        activeGroupId={activeGroupId}
        activeSubGroupId={activeSubGroupId}
        onGroupClick={(id) => { setActiveGroup(id); setActiveSubGroup(null); }}
        onSubGroupClick={(groupId, subId) => { setActiveGroup(groupId); setActiveSubGroup(subId); }}
        onAddGroup={handleAddGroup}
        onAddSubGroup={handleAddSubGroup}
        onRenameGroup={renameGroup}
        onDeleteGroup={(id, name) => setDeleteConfirm({ open: true, type: "group", groupId: id, groupName: name })}
        onDeleteSubGroup={(parentId, subId, name) => setDeleteConfirm({ open: true, type: "subGroup", parentId, groupId: subId, groupName: name })}
        onRenameSubGroup={renameSubGroup}
        onMoveGroup={moveGroup}
      />

      <main className="main">
        <div className="file-grid">
          {filteredFiles.map((file) => (
            <FileCard
              key={file.id}
              file={file}
              onOpen={() => openFile(file.path)}
              onDelete={() => {
                const targetId = activeSubGroupId
                  ? `${activeGroupId}:${activeSubGroupId}`
                  : activeGroupId;
                removeFileFromGroup(targetId, file.id);
              }}
              onShowInExplorer={() => showInExplorer(file.path)}
            />
          ))}
          <AddFilePanel onFilesAdded={handleFilesAdded} />
        </div>
      </main>

      <footer className="footer">
        <span>总计: {allFiles.length} 个文件</span>
        <span>|</span>
        <span>当前: {displayFiles.length} 个</span>
        <span>|</span>
        <span>筛选: {filteredFiles.length} 个</span>
      </footer>

      <InputModal
        isOpen={inputModal.open}
        title={inputModal.type === "group" ? "新建分类" : "添加子分类"}
        placeholder={inputModal.type === "group" ? "输入分类名称" : "输入子分类名称"}
        defaultValue={inputModal.value}
        onConfirm={handleConfirmInput}
        onCancel={() => setInputModal({ open: false, type: "group", value: "" })}
      />

      <ConfirmModal
        isOpen={deleteConfirm.open}
        title={deleteConfirm.type === "subGroup" ? "删除子分类" : "删除分类"}
        message={deleteConfirm.type === "subGroup"
          ? `确定要删除子分类"${deleteConfirm.groupName}"吗？该子分类下的文件将同时被删除。`
          : `确定要删除分类"${deleteConfirm.groupName}"吗？该分类下的文件不会删除，只会移除该分类。`}
        onConfirm={() => {
          if (deleteConfirm.type === "subGroup" && deleteConfirm.parentId) {
            deleteSubGroup(deleteConfirm.parentId, deleteConfirm.groupId);
          } else {
            deleteGroup(deleteConfirm.groupId);
          }
          setDeleteConfirm({ open: false, type: "group", groupId: "", groupName: "" });
        }}
        onCancel={() => setDeleteConfirm({ open: false, type: "group", groupId: "", groupName: "" })}
      />

      {importToast !== null && (
        <ImportToast count={importToast} onClose={() => setImportToast(null)} />
      )}
    </div>
  );
}
