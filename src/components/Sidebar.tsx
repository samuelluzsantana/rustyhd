import React, { useState } from "react";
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
import {
  AeroCinemaIcon,
  AeroDriveIcon,
  AeroFolderIcon,
  AeroHomeIcon,
  AeroSettingsIcon,
  AeroTagOrb,
  detectFolderVariant,
} from "./AeroIcons";

interface Props {
  target: TabTarget;
  pinned: PinnedItem[];
  navOrder: string[];
  drives: DriveInfo[];
  tagsMap: Record<string, string[]>;
  isPs2?: boolean;
  isAero?: boolean;
  onNavigateHome: () => void;
  onNavigateCinema: () => void;
  onNavigatePath: (path: string) => void;
  onNavigateTag: (tag: string) => void;
  onReorderNav: (nextOrder: string[]) => void;
  onReorderPinned: (nextPinned: PinnedItem[]) => void;
  onOpenSettings: () => void;
}

function renderPinIcon(icon: string, label: string, isAero: boolean) {
  if (isAero) {
    switch (icon) {
      case "drive":
        return <AeroDriveIcon size={18} />;
      case "film":
        return <AeroFolderIcon size={18} variant="media" />;
      case "tv":
        return <AeroFolderIcon size={18} variant="series" />;
      case "image":
        return <AeroFolderIcon size={18} variant="photos" />;
      case "music":
        return <AeroFolderIcon size={18} variant="music" />;
      case "file-text":
      case "download":
        return <AeroFolderIcon size={18} variant="docs" />;
      case "wrench":
        return <AeroFolderIcon size={18} variant="code" />;
      default:
        return <AeroFolderIcon size={18} variant={detectFolderVariant(label)} />;
    }
  }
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
  navOrder,
  drives,
  tagsMap,
  isPs2 = false,
  isAero = false,
  onNavigateHome,
  onNavigateCinema,
  onNavigatePath,
  onNavigateTag,
  onReorderNav,
  onReorderPinned,
  onOpenSettings,
}) => {
  const [dragNav, setDragNav] = useState<string | null>(null);
  const [dropNav, setDropNav] = useState<string | null>(null);
  const [dragPin, setDragPin] = useState<string | null>(null);
  const [dropPin, setDropPin] = useState<string | null>(null);

  const effectiveNavOrder =
    navOrder.length >= 2 && navOrder.includes("home") && navOrder.includes("cinema")
      ? navOrder
      : ["home", "cinema"];

  const reorderArray = <T,>(arr: T[], fromIdx: number, toIdx: number): T[] => {
    const next = [...arr];
    const [moved] = next.splice(fromIdx, 1);
    next.splice(toIdx, 0, moved);
    return next;
  };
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
      {isPs2 && (
        <div className="ps2-sidebar-ridges">
          <span className="ps2-sidebar-ridges__top">PLAYSTATION 2</span>
          <span className="ps2-sidebar-ridges__sub">MEMORY CARD · OSDSYS</span>
        </div>
      )}

      <div className="sidebar-section">
        {effectiveNavOrder.map((navId) => {
          const isHome = navId === "home";
          const active = isHome ? target.kind === "home" : target.kind === "cinema";
          const isOver = dropNav === navId && dragNav !== navId;
          return (
            <button
              key={navId}
              draggable
              className={`sidebar-item ${active ? "active" : ""} ${isOver ? "drag-over-row" : ""}`}
              onClick={isHome ? onNavigateHome : onNavigateCinema}
              onDragStart={(e) => {
                setDragNav(navId);
                e.dataTransfer.effectAllowed = "move";
              }}
              onDragOver={(e) => {
                if (!dragNav || dragNav === navId) return;
                e.preventDefault();
                setDropNav(navId);
              }}
              onDragLeave={() => {
                if (dropNav === navId) setDropNav(null);
              }}
              onDrop={(e) => {
                e.preventDefault();
                if (dragNav && dragNav !== navId) {
                  const fromIdx = effectiveNavOrder.indexOf(dragNav);
                  const toIdx = effectiveNavOrder.indexOf(navId);
                  if (fromIdx >= 0 && toIdx >= 0) {
                    onReorderNav(reorderArray(effectiveNavOrder, fromIdx, toIdx));
                  }
                }
                setDragNav(null);
                setDropNav(null);
              }}
              onDragEnd={() => {
                setDragNav(null);
                setDropNav(null);
              }}
              title="Arraste para reordenar as guias"
            >
              {isHome ? (
                isAero ? (
                  <AeroHomeIcon size={18} />
                ) : (
                  <Home size={15} color="var(--accent)" />
                )
              ) : isAero ? (
                <AeroCinemaIcon size={18} />
              ) : (
                <Clapperboard size={15} color={isPs2 ? "#4fc3f0" : "#f5c518"} />
              )}
              <span className="sidebar-item-text">
                {isHome
                  ? isPs2
                    ? "Navegador"
                    : "Início"
                  : isPs2
                    ? "DVD Player · Cinema"
                    : "Cinema"}
              </span>
            </button>
          );
        })}
      </div>

      <div className="sidebar-section">
        <div className="sidebar-label">Fixados</div>
        {pinned.map((pin) => {
          const active = currentPathKey === normalizePathKey(pin.path);
          const isOver = dropPin === pin.path && dragPin !== pin.path;
          return (
            <button
              key={pin.path}
              draggable
              className={`sidebar-item ${active ? "active" : ""} ${isOver ? "drag-over-row" : ""}`}
              onClick={() => onNavigatePath(pin.path)}
              onDragStart={(e) => {
                setDragPin(pin.path);
                e.dataTransfer.effectAllowed = "move";
              }}
              onDragOver={(e) => {
                if (!dragPin || dragPin === pin.path) return;
                e.preventDefault();
                setDropPin(pin.path);
              }}
              onDragLeave={() => {
                if (dropPin === pin.path) setDropPin(null);
              }}
              onDrop={(e) => {
                e.preventDefault();
                if (dragPin && dragPin !== pin.path) {
                  const fromIdx = pinned.findIndex((p) => p.path === dragPin);
                  const toIdx = pinned.findIndex((p) => p.path === pin.path);
                  if (fromIdx >= 0 && toIdx >= 0) {
                    onReorderPinned(reorderArray(pinned, fromIdx, toIdx));
                  }
                }
                setDragPin(null);
                setDropPin(null);
              }}
              onDragEnd={() => {
                setDragPin(null);
                setDropPin(null);
              }}
              title={`${pin.path} (arraste para reordenar)`}
            >
              {renderPinIcon(pin.icon, pin.label, isAero)}
              <span className="sidebar-item-text">{pin.label}</span>
            </button>
          );
        })}
      </div>

      <div className="sidebar-section">
        <div className="sidebar-label">Unidades</div>
        {drives.map((drive, idx) => {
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
              {isPs2 && (
                <div className="ps2-slot-micro">
                  <span>SLOT {idx + 1}</span>
                  <span className="ps2-slot-magic">MAGICGATE</span>
                </div>
              )}
              <div className="drive-row">
                {isAero ? (
                  <AeroDriveIcon size={19} />
                ) : (
                  <HardDrive
                    size={14}
                    color={drive.is_current_hd ? "var(--accent)" : "var(--text-muted)"}
                  />
                )}
                <span className="drive-name">
                  {drive.name} ({letter})
                </span>
                {drive.is_current_hd && <span className="drive-badge">HD</span>}
              </div>
              <div
                className="capacity-bar"
                role={isAero ? "progressbar" : undefined}
                aria-valuenow={isAero ? pct : undefined}
                aria-valuemin={isAero ? 0 : undefined}
                aria-valuemax={isAero ? 100 : undefined}
              >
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
              {isAero ? (
                <AeroTagOrb color={tag.color} size={11} />
              ) : (
                <span className="tag-dot" style={{ background: tag.color }} />
              )}
              <span className="sidebar-item-text">{tag.label}</span>
              {count > 0 && <span className="sidebar-count">{count}</span>}
            </button>
          );
        })}
      </div>

      <div className="sidebar-footer">
        <button className="sidebar-item" onClick={onOpenSettings}>
          {isAero ? <AeroSettingsIcon size={18} /> : <Settings size={15} />}
          <span className="sidebar-item-text">
            {isPs2 ? "Configuração do Sistema" : "Configurações"}
          </span>
        </button>
      </div>
    </aside>
  );
};
