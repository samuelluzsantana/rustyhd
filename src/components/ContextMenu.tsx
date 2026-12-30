import React, { useEffect } from "react";
import {
  Clipboard,
  Copy,
  ExternalLink,
  Eye,
  FolderPlus,
  HardDrive,
  Pencil,
  Pin,
  PinOff,
  Scissors,
  Trash2,
} from "lucide-react";
import type { FileEntry } from "../types";
import { TAG_DEFS } from "../types";

interface Props {
  x: number;
  y: number;
  entry: FileEntry;
  isPinned: boolean;
  tags: string[];
  onClose: () => void;
  onOpen: (entry: FileEntry) => void;
  onQuickLook: (entry: FileEntry) => void;
  onOpenInNewTab: (path: string) => void;
  onTogglePin: (entry: FileEntry) => void;
  onRename: (entry: FileEntry) => void;
  onCopy: (entry: FileEntry) => void;
  onCut: (entry: FileEntry) => void;
  onCopyPath: (path: string) => void;
  onRevealExplorer: (path: string) => void;
  onCalculateFolderSize: (path: string) => void;
  onToggleTag: (path: string, tagId: string) => void;
  onDelete: (entry: FileEntry) => void;
}

export const ContextMenu: React.FC<Props> = ({
  x,
  y,
  entry,
  isPinned,
  tags,
  onClose,
  onOpen,
  onQuickLook,
  onOpenInNewTab,
  onTogglePin,
  onRename,
  onCopy,
  onCut,
  onCopyPath,
  onRevealExplorer,
  onCalculateFolderSize,
  onToggleTag,
  onDelete,
}) => {
  useEffect(() => {
    const close = () => onClose();
    window.addEventListener("click", close);
    window.addEventListener("contextmenu", close);
    return () => {
      window.removeEventListener("click", close);
      window.removeEventListener("contextmenu", close);
    };
  }, [onClose]);

  const left = Math.min(x, window.innerWidth - 230);
  const top = Math.min(y, window.innerHeight - 360);

  return (
    <div
      className="context-menu"
      style={{ left: Math.max(8, left), top: Math.max(8, top) }}
      onClick={(e) => e.stopPropagation()}
      onContextMenu={(e) => e.preventDefault()}
    >
      <button className="ctx-item" onClick={() => { onOpen(entry); onClose(); }}>
        <ExternalLink size={14} /> Abrir
      </button>
      <button className="ctx-item" onClick={() => { onQuickLook(entry); onClose(); }}>
        <Eye size={14} /> Quick Look (Espaço)
      </button>
      {entry.is_dir && (
        <>
          <button className="ctx-item" onClick={() => { onOpenInNewTab(entry.path); onClose(); }}>
            <FolderPlus size={14} /> Abrir em nova aba
          </button>
          <button className="ctx-item" onClick={() => { onTogglePin(entry); onClose(); }}>
            {isPinned ? <PinOff size={14} /> : <Pin size={14} />}
            {isPinned ? "Desafixar da barra" : "Fixar na barra lateral"}
          </button>
          <button className="ctx-item" onClick={() => { onCalculateFolderSize(entry.path); onClose(); }}>
            <HardDrive size={14} /> Calcular tamanho
          </button>
        </>
      )}

      <div className="ctx-sep" />

      <button className="ctx-item" onClick={() => { onRename(entry); onClose(); }}>
        <Pencil size={14} /> Renomear (F2)
      </button>
      <button className="ctx-item" onClick={() => { onCopy(entry); onClose(); }}>
        <Copy size={14} /> Copiar (Ctrl+C)
      </button>
      <button className="ctx-item" onClick={() => { onCut(entry); onClose(); }}>
        <Scissors size={14} /> Recortar (Ctrl+X)
      </button>
      <button className="ctx-item" onClick={() => { onCopyPath(entry.path); onClose(); }}>
        <Clipboard size={14} /> Copiar caminho
      </button>
      <button className="ctx-item" onClick={() => { onRevealExplorer(entry.path); onClose(); }}>
        <ExternalLink size={14} /> Mostrar no Explorer
      </button>

      <div className="ctx-sep" />

      <div style={{ padding: "5px 10px" }}>
        <div style={{ fontSize: 10.5, color: "var(--text-dim)", marginBottom: 6 }}>
          Tags
        </div>
        <div className="tag-picker" style={{ gap: 6 }}>
          {TAG_DEFS.map((td) => {
            const active = tags.includes(td.id);
            return (
              <button
                key={td.id}
                className={`tag-swatch ${active ? "active" : ""}`}
                style={{ width: 17, height: 17, background: td.color }}
                title={td.label}
                onClick={() => onToggleTag(entry.path, td.id)}
              />
            );
          })}
        </div>
      </div>

      <div className="ctx-sep" />

      <button className="ctx-item danger" onClick={() => { onDelete(entry); onClose(); }}>
        <Trash2 size={14} /> Mover para Lixeira
      </button>
    </div>
  );
};
