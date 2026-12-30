import React from "react";
import type { FileEntry, SortDir, SortField } from "../types";
import { TAG_DEFS } from "../types";
import { formatBytes, formatDate, getTypeLabel } from "../utils";
import { FileIcon } from "./FileIcon";

interface Props {
  entries: FileEntry[];
  isAero?: boolean;
  selectedPaths: Set<string>;
  tagsMap: Record<string, string[]>;
  folderSizes: Record<string, number>;
  calculatingPaths: Set<string>;
  sortField: SortField;
  sortDir: SortDir;
  renamingPath: string | null;
  renameDraft: string;
  onRenameDraftChange: (v: string) => void;
  onCommitRename: () => void;
  onCancelRename: () => void;
  onSortClick: (field: SortField) => void;
  onSelect: (entry: FileEntry, multi: boolean) => void;
  onOpenEntry: (entry: FileEntry) => void;
  onContextMenu: (e: React.MouseEvent, entry: FileEntry) => void;
  onCalculateFolderSize: (path: string) => void;
}

export const FileListView: React.FC<Props> = ({
  entries,
  isAero = false,
  selectedPaths,
  tagsMap,
  folderSizes,
  calculatingPaths,
  sortField,
  sortDir,
  renamingPath,
  renameDraft,
  onRenameDraftChange,
  onCommitRename,
  onCancelRename,
  onSortClick,
  onSelect,
  onOpenEntry,
  onContextMenu,
  onCalculateFolderSize,
}) => {
  const arrow = (f: SortField) =>
    sortField === f ? (sortDir === "asc" ? " ▲" : " ▼") : "";

  return (
    <table className="list-table">
      <thead>
        <tr>
          <th onClick={() => onSortClick("name")}>Nome{arrow("name")}</th>
          <th style={{ width: 170 }} onClick={() => onSortClick("date")}>
            Data de modificação{arrow("date")}
          </th>
          <th style={{ width: 130 }} onClick={() => onSortClick("type")}>
            Tipo{arrow("type")}
          </th>
          <th
            style={{ width: 140, textAlign: "right" }}
            onClick={() => onSortClick("size")}
          >
            Tamanho{arrow("size")}
          </th>
        </tr>
      </thead>
      <tbody>
        {entries.map((entry) => {
          const selected = selectedPaths.has(entry.path);
          const isRenaming = renamingPath === entry.path;
          const entryTags = tagsMap[entry.path] ?? [];
          const knownSize = folderSizes[entry.path];
          const calculating = calculatingPaths.has(entry.path);

          return (
            <tr
              key={entry.path}
              className={`list-row ${selected ? "selected" : ""}`}
              onClick={(e) => {
                e.stopPropagation();
                onSelect(entry, e.ctrlKey || e.metaKey);
              }}
              onDoubleClick={() => onOpenEntry(entry)}
              onContextMenu={(e) => onContextMenu(e, entry)}
            >
              <td>
                <div className="list-name-cell">
                  <FileIcon
                    category={entry.category}
                    name={entry.name}
                    isAero={isAero}
                    size={isAero ? 22 : 17}
                  />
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
                    <span className="list-name-text" title={entry.name}>
                      {entry.name}
                    </span>
                  )}
                  <div className="card-tags">
                    {entryTags.map((tid) => {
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
              </td>
              <td>{formatDate(entry.modified_ms)}</td>
              <td>{getTypeLabel(entry)}</td>
              <td>
                {entry.is_dir ? (
                  knownSize !== undefined ? (
                    formatBytes(knownSize)
                  ) : (
                    <button
                      className="calc-size-link"
                      disabled={calculating}
                      onClick={(e) => {
                        e.stopPropagation();
                        onCalculateFolderSize(entry.path);
                      }}
                    >
                      {calculating ? "Calculando..." : "Calcular tamanho"}
                    </button>
                  )
                ) : (
                  formatBytes(entry.size)
                )}
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
};
