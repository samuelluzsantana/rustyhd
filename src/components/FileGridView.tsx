import React from "react";
import { Play } from "lucide-react";
import type { FileEntry } from "../types";
import { TAG_DEFS } from "../types";
import { formatBytes, getDisplayTitle } from "../utils";
import { ThumbMedia } from "./ThumbMedia";
import { Ps2Disc } from "./ps2/Ps2Visuals";

interface Props {
  entries: FileEntry[];
  catalog: boolean;
  isPs2?: boolean;
  isAero?: boolean;
  selectedPaths: Set<string>;
  tagsMap: Record<string, string[]>;
  renamingPath: string | null;
  renameDraft: string;
  onRenameDraftChange: (v: string) => void;
  onCommitRename: () => void;
  onCancelRename: () => void;
  onSelect: (entry: FileEntry, multi: boolean) => void;
  onOpenEntry: (entry: FileEntry) => void;
  onContextMenu: (e: React.MouseEvent, entry: FileEntry) => void;
  onQuickLook: (entry: FileEntry) => void;
}

export const FileGridView: React.FC<Props> = ({
  entries,
  catalog,
  isPs2 = false,
  isAero = false,
  selectedPaths,
  tagsMap,
  renamingPath,
  renameDraft,
  onRenameDraftChange,
  onCommitRename,
  onCancelRename,
  onSelect,
  onOpenEntry,
  onContextMenu,
  onQuickLook,
}) => {
  return (
    <div className={`grid-view ${catalog ? "catalog" : ""}`}>
      {entries.map((entry) => {
        const selected = selectedPaths.has(entry.path);
        const isRenaming = renamingPath === entry.path;
        const entryTags = tagsMap[entry.path] ?? [];
        const isVideo =
          entry.category === "movie" ||
          entry.category === "series" ||
          entry.category === "video";

        return (
          <div
            key={entry.path}
            role="button"
            tabIndex={0}
            className={`media-card ${selected ? "selected" : ""}`}
            onClick={(e) => {
              e.stopPropagation();
              onSelect(entry, e.ctrlKey || e.metaKey);
            }}
            onDoubleClick={() => onOpenEntry(entry)}
            onContextMenu={(e) => onContextMenu(e, entry)}
            title={entry.path}
          >
            <div className="media-thumb">
              <ThumbMedia entry={entry} iconSize={catalog ? 44 : 36} isAero={isAero} />
              {entry.parsed_year && (
                <span className="thumb-badge-tl">{entry.parsed_year}</span>
              )}
              {!entry.is_dir && entry.extension && (
                <span className="thumb-badge-br">
                  {entry.extension.toUpperCase()}
                </span>
              )}
              {entry.is_dir && entry.child_count !== null && (
                <span className="thumb-badge-br">
                  {entry.child_count} {entry.child_count === 1 ? "item" : "itens"}
                </span>
              )}
              {isVideo && (
                <div
                  className="card-play-hint"
                  onClick={(e) => {
                    e.stopPropagation();
                    onQuickLook(entry);
                  }}
                  title="Quick Look (Espaço)"
                >
                  {isPs2 ? (
                    <Ps2Disc size={38} spin />
                  ) : (
                    <div className="play-circle">
                      <Play size={16} fill="currentColor" style={{ marginLeft: 2 }} />
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="card-meta">
              {isRenaming ? (
                <input
                  className="inline-rename-input"
                  autoFocus
                  value={renameDraft}
                  onClick={(e) => e.stopPropagation()}
                  onChange={(e) => onRenameDraftChange(e.target.value)}
                  onBlur={onCommitRename}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") onCommitRename();
                    if (e.key === "Escape") onCancelRename();
                  }}
                />
              ) : (
                <div className="card-title">
                  {catalog ? getDisplayTitle(entry) : entry.name}
                </div>
              )}

              <div className="card-sub">
                <span>
                  {entry.is_dir ? "Pasta" : formatBytes(entry.size)}
                </span>
                <div className="card-tags">
                  {entryTags.slice(0, 3).map((tid) => {
                    const td = TAG_DEFS.find((t) => t.id === tid);
                    return td ? (
                      <span
                        key={tid}
                        className="tag-dot"
                        style={{ width: 7, height: 7, background: td.color }}
                      />
                    ) : null;
                  })}
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};
