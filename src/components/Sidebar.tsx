import React from "react";
import {
  Clapperboard,
  Download,
  FileText,
  Film,
  Folder,
  HardDrive,
  Home,
  Image,
  Music,
  Settings,
  Tv,
  Wrench,
} from "lucide-react";
import type { DriveInfo, PinnedItem, TabTarget } from "../types";
import { TAG_DEFS } from "../types";
import { formatBytes, normalizePathKey } from "../utils";

interface Props {
  target: TabTarget;
  pinned: PinnedItem[];
  drives: DriveInfo[];
  tagsMap: Record<string, string[]>;
  onNavigateHome: () => void;
  onNavigateCinema: () => void;
  onNavigatePath: (path: string) => void;
  onNavigateTag: (tag: string) => void;
  onOpenSettings: () => void;
}

function renderPinIcon(icon: string) {
  switch (icon) {
    case "drive":
      return <HardDrive size={14} color="#c084fc" />;
    case "film":
      return <Film size={14} color="#c084fc" />;
    case "tv":
      return <Tv size={14} color="#60a5fa" />;
    case "image":
      return <Image size={14} color="#34d399" />;
    case "music":
      return <Music size={14} color="#fb923c" />;
    case "file-text":
      return <FileText size={14} color="#cbd5e1" />;
    case "download":
      return <Download size={14} color="#38bdf8" />;
    case "wrench":
      return <Wrench size={14} color="#fbbf24" />;
    default:
      return <Folder size={14} color="#f5b942" />;
  }
}

export const Sidebar: React.FC<Props> = ({
  target,
  pinned,
  drives,
  tagsMap,
  onNavigateHome,
  onNavigateCinema,
  onNavigatePath,
  onNavigateTag,
  onOpenSettings,
}) => {
  const currentPathKey =
    target.kind === "folder" ? normalizePathKey(target.path) : null;

  const tagCounts: Record<string, number> = {};
  Object.values(tagsMap).forEach((arr) => {
    arr.forEach((t) => {
      tagCounts[t] = (tagCounts[t] ?? 0) + 1;
    });
  });

  return (
    <aside className="sidebar">
      <div className="sidebar-section">
        <button
          className={`sidebar-item ${target.kind === "home" ? "active" : ""}`}
          onClick={onNavigateHome}
        >
          <Home size={15} color="var(--accent)" />
          <span className="sidebar-item-text">Início</span>
        </button>
        <button
          className={`sidebar-item ${target.kind === "cinema" ? "active" : ""}`}
          onClick={onNavigateCinema}
        >
          <Clapperboard size={15} color="#f5c518" />
          <span className="sidebar-item-text">Cinema (Stremio)</span>
        </button>
      </div>

      <div className="sidebar-section">
        <div className="sidebar-label">Fixados</div>
        {pinned.map((pin) => {
          const active = currentPathKey === normalizePathKey(pin.path);
          return (
            <button
              key={pin.path}
              className={`sidebar-item ${active ? "active" : ""}`}
              onClick={() => onNavigatePath(pin.path)}
              title={pin.path}
            >
              {renderPinIcon(pin.icon)}
              <span className="sidebar-item-text">{pin.label}</span>
            </button>
          );
        })}
      </div>

      <div className="sidebar-section">
        <div className="sidebar-label">Unidades</div>
        {drives.map((drive) => {
          const pct =
            drive.total_bytes > 0
              ? Math.min(100, Math.round((drive.used_bytes / drive.total_bytes) * 100))
              : 0;
          const active = currentPathKey === normalizePathKey(drive.mount_point);
          const letter = drive.mount_point.slice(0, 2);
          return (
            <button
              key={drive.mount_point}
              className={`drive-item ${active ? "active" : ""}`}
              onClick={() => onNavigatePath(drive.mount_point)}
              title={`${drive.name} (${drive.file_system}) — ${formatBytes(drive.available_bytes)} livres`}
            >
              <div className="drive-row">
                <HardDrive
                  size={14}
                  color={drive.is_current_hd ? "var(--accent)" : "var(--text-muted)"}
                />
                <span className="drive-name">
                  {drive.name} ({letter})
                </span>
                {drive.is_current_hd && <span className="drive-badge">HD</span>}
              </div>
              <div className="capacity-bar">
                <div className="capacity-fill" style={{ width: `${pct}%` }} />
              </div>
              <div className="drive-meta">
                <span>{formatBytes(drive.used_bytes)} usados</span>
                <span>{formatBytes(drive.total_bytes)}</span>
              </div>
            </button>
          );
        })}
      </div>

      <div className="sidebar-section">
        <div className="sidebar-label">Tags</div>
        {TAG_DEFS.map((tag) => {
          const active = target.kind === "tag" && target.tag === tag.id;
          const count = tagCounts[tag.id] ?? 0;
          return (
            <button
              key={tag.id}
              className={`sidebar-item ${active ? "active" : ""}`}
              onClick={() => onNavigateTag(tag.id)}
            >
              <span className="tag-dot" style={{ background: tag.color }} />
              <span className="sidebar-item-text">{tag.label}</span>
              {count > 0 && <span className="sidebar-count">{count}</span>}
            </button>
          );
        })}
      </div>

      <div className="sidebar-footer">
        <button className="sidebar-item" onClick={onOpenSettings}>
          <Settings size={15} />
          <span className="sidebar-item-text">Configurações</span>
        </button>
      </div>
    </aside>
  );
};
