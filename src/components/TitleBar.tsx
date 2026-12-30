import React, { useState } from "react";
import { getCurrentWindow } from "@tauri-apps/api/window";
import {
  Clapperboard,
  Folder,
  Home,
  Minus,
  Palette,
  PanelLeft,
  Plus,
  Square,
  Copy,
  Tag,
  X,
  Zap,
} from "lucide-react";
import type { BrowserTab } from "../types";

interface Props {
  tabs: BrowserTab[];
  activeTabId: string;
  sidebarOpen: boolean;
  isMaximized: boolean;
  onToggleSidebar: () => void;
  onSelectTab: (id: string) => void;
  onCloseTab: (id: string) => void;
  onNewTab: () => void;
  onReorderTabs: (fromId: string, toId: string) => void;
  onOpenThemes: () => void;
}

export const TitleBar: React.FC<Props> = ({
  tabs,
  activeTabId,
  sidebarOpen,
  isMaximized,
  onToggleSidebar,
  onSelectTab,
  onCloseTab,
  onNewTab,
  onReorderTabs,
  onOpenThemes,
}) => {
  const win = getCurrentWindow();
  const [dragTabId, setDragTabId] = useState<string | null>(null);
  const [dropTabId, setDropTabId] = useState<string | null>(null);

  const handleMinimize = () => win.minimize().catch(() => {});
  const handleToggleMax = () => win.toggleMaximize().catch(() => {});
  const handleClose = () => win.close().catch(() => {});

  const renderTabIcon = (tab: BrowserTab) => {
    if (tab.target.kind === "home") return <Home size={13} color="var(--accent)" />;
    if (tab.target.kind === "cinema") return <Clapperboard size={13} color="#f5c518" />;
    if (tab.target.kind === "tag") return <Tag size={13} color="var(--accent)" />;
    return <Folder size={13} color="#c084fc" />;
  };

  return (
    <div className="titlebar" data-tauri-drag-region>
      <button
        className={`icon-btn ${sidebarOpen ? "active" : ""}`}
        onClick={onToggleSidebar}
        title="Mostrar/ocultar barra lateral"
      >
        <PanelLeft size={16} />
      </button>

      <div className="brand-mark" data-tauri-drag-region title="RustyHD">
        <Zap size={14} fill="currentColor" />
      </div>

      <div className="tabs-strip" data-tauri-drag-region>
        {tabs.map((tab) => {
          const isActive = tab.id === activeTabId;
          const isDragOver = dropTabId === tab.id && dragTabId !== tab.id;
          return (
            <div
              key={tab.id}
              draggable
              className={`tab-item ${isActive ? "active" : ""} ${dragTabId === tab.id ? "dragging" : ""} ${isDragOver ? "drag-over" : ""}`}
              onClick={() => onSelectTab(tab.id)}
              onDragStart={(e) => {
                setDragTabId(tab.id);
                e.dataTransfer.effectAllowed = "move";
                e.dataTransfer.setData("text/plain", tab.id);
              }}
              onDragOver={(e) => {
                if (!dragTabId || dragTabId === tab.id) return;
                e.preventDefault();
                e.dataTransfer.dropEffect = "move";
                setDropTabId(tab.id);
              }}
              onDragLeave={() => {
                if (dropTabId === tab.id) setDropTabId(null);
              }}
              onDrop={(e) => {
                e.preventDefault();
                const from = dragTabId || e.dataTransfer.getData("text/plain");
                if (from && from !== tab.id) {
                  onReorderTabs(from, tab.id);
                }
                setDragTabId(null);
                setDropTabId(null);
              }}
              onDragEnd={() => {
                setDragTabId(null);
                setDropTabId(null);
              }}
              onAuxClick={(e) => {
                if (e.button === 1 && tabs.length > 1) onCloseTab(tab.id);
              }}
              title={`${tab.title} (arraste para reordenar)`}
            >
              {renderTabIcon(tab)}
              <span className="tab-title">{tab.title}</span>
              {tabs.length > 1 && (
                <button
                  className="tab-close"
                  onClick={(e) => {
                    e.stopPropagation();
                    onCloseTab(tab.id);
                  }}
                  title="Fechar aba"
                >
                  <X size={12} />
                </button>
              )}
            </div>
          );
        })}

        <button className="icon-btn" onClick={onNewTab} title="Nova aba (Ctrl+T)">
          <Plus size={15} />
        </button>
      </div>

      <button
        className="icon-btn"
        onClick={onOpenThemes}
        title="Temas e personalização (WinRust)"
      >
        <Palette size={15} />
      </button>

      <div className="window-controls">
        <button className="win-btn" onClick={handleMinimize} title="Minimizar">
          <Minus size={14} />
        </button>
        <button
          className="win-btn"
          onClick={handleToggleMax}
          title={isMaximized ? "Restaurar" : "Maximizar"}
        >
          {isMaximized ? <Copy size={12} /> : <Square size={12} />}
        </button>
        <button className="win-btn close" onClick={handleClose} title="Fechar">
          <X size={15} />
        </button>
      </div>
    </div>
  );
};
