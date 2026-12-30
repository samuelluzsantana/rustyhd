import React from "react";
import {
  ArrowDownUp,
  ClipboardPaste,
  Copy,
  ExternalLink,
  FolderPlus,
  LayoutGrid,
  List,
  PanelRight,
  Pencil,
  Scissors,
  Sparkles,
  Trash2,
} from "lucide-react";
import type {
  ClipboardState,
  FilterKey,
  SortDir,
  SortField,
  ViewMode,
} from "../types";

interface Props {
  isFolderMode: boolean;
  selectionCount: number;
  clipboard: ClipboardState | null;
  filter: FilterKey;
  filterCounts: Record<FilterKey, number>;
  sortField: SortField;
  sortDir: SortDir;
  viewMode: ViewMode;
  showInspector: boolean;
  onNewFolder: () => void;
  onCut: () => void;
  onCopy: () => void;
  onPaste: () => void;
  onRename: () => void;
  onDelete: () => void;
  onRevealExplorer: () => void;
  onFilterChange: (f: FilterKey) => void;
  onSortFieldChange: (f: SortField) => void;
  onToggleSortDir: () => void;
  onViewModeChange: (v: ViewMode) => void;
  onToggleInspector: () => void;
}

const FILTER_LABELS: Array<{ key: FilterKey; label: string }> = [
  { key: "all", label: "Todos" },
  { key: "movie", label: "Filmes" },
  { key: "series", label: "Séries" },
  { key: "image", label: "Imagens" },
  { key: "folder", label: "Pastas" },
  { key: "other", label: "Outros" },
];

export const Toolbar: React.FC<Props> = ({
  isFolderMode,
  selectionCount,
  clipboard,
  filter,
  filterCounts,
  sortField,
  sortDir,
  viewMode,
  showInspector,
  onNewFolder,
  onCut,
  onCopy,
  onPaste,
  onRename,
  onDelete,
  onRevealExplorer,
  onFilterChange,
  onSortFieldChange,
  onToggleSortDir,
  onViewModeChange,
  onToggleInspector,
}) => {
  return (
    <div className="toolbar">
      <div className="toolbar-group" style={{ flex: 1 }}>
        {isFolderMode && (
          <>
            <button className="pill-btn primary" onClick={onNewFolder} title="Nova pasta">
              <FolderPlus size={14} />
              <span>Nova</span>
            </button>
            <button
              className="icon-btn"
              disabled={selectionCount === 0}
              onClick={onCut}
              title="Recortar (Ctrl+X)"
            >
              <Scissors size={14} />
            </button>
            <button
              className="icon-btn"
              disabled={selectionCount === 0}
              onClick={onCopy}
              title="Copiar (Ctrl+C)"
            >
              <Copy size={14} />
            </button>
            <button
              className="icon-btn"
              disabled={!clipboard || clipboard.paths.length === 0}
              onClick={onPaste}
              title="Colar (Ctrl+V)"
              style={{ width: clipboard ? "auto" : 28, padding: clipboard ? "0 6px" : 0, gap: 4 }}
            >
              <ClipboardPaste size={14} />
              {clipboard && clipboard.paths.length > 0 && (
                <span className="badge-count">{clipboard.paths.length}</span>
              )}
            </button>
            <button
              className="icon-btn"
              disabled={selectionCount !== 1}
              onClick={onRename}
              title="Renomear (F2)"
            >
              <Pencil size={14} />
            </button>
            <button
              className="icon-btn"
              disabled={selectionCount === 0}
              onClick={onDelete}
              title="Enviar para Lixeira (Delete)"
            >
              <Trash2 size={14} />
            </button>
            <button
              className="icon-btn"
              disabled={selectionCount === 0}
              onClick={onRevealExplorer}
              title="Mostrar no Windows Explorer"
            >
              <ExternalLink size={14} />
            </button>
            <div className="toolbar-sep" />
          </>
        )}

        <div className="filter-pills">
          {FILTER_LABELS.map((f) => {
            const count = filterCounts[f.key] ?? 0;
            if (f.key !== "all" && count === 0 && filter !== f.key) return null;
            return (
              <button
                key={f.key}
                className={`filter-pill ${filter === f.key ? "active" : ""}`}
                onClick={() => onFilterChange(f.key)}
              >
                <span>{f.label}</span>
                <span className="filter-count">{count}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="toolbar-group" style={{ flexShrink: 0 }}>
        <select
          className="sort-select"
          value={sortField}
          onChange={(e) => onSortFieldChange(e.target.value as SortField)}
          title="Ordenar por"
        >
          <option value="name">Nome</option>
          <option value="date">Data</option>
          <option value="size">Tamanho</option>
          <option value="type">Tipo</option>
        </select>

        <button
          className="icon-btn"
          onClick={onToggleSortDir}
          title={sortDir === "asc" ? "Ordem crescente" : "Ordem decrescente"}
        >
          <ArrowDownUp size={14} />
        </button>

        <div className="segmented" title="Modo de visualização">
          <button
            className={`seg-btn ${viewMode === "catalog" ? "active" : ""}`}
            onClick={() => onViewModeChange("catalog")}
            title="Catálogo (Ctrl+1)"
          >
            <Sparkles size={13} />
          </button>
          <button
            className={`seg-btn ${viewMode === "grid" ? "active" : ""}`}
            onClick={() => onViewModeChange("grid")}
            title="Grade (Ctrl+2)"
          >
            <LayoutGrid size={13} />
          </button>
          <button
            className={`seg-btn ${viewMode === "list" ? "active" : ""}`}
            onClick={() => onViewModeChange("list")}
            title="Lista detalhada (Ctrl+3)"
          >
            <List size={14} />
          </button>
        </div>

        <button
          className={`icon-btn ${showInspector ? "active" : ""}`}
          onClick={onToggleInspector}
          title="Mostrar/ocultar painel de detalhes"
        >
          <PanelRight size={15} />
        </button>
      </div>
    </div>
  );
};
