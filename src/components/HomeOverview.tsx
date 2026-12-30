import React from "react";
import { Clapperboard, Film, Folder, HardDrive, Image, Play, Tv } from "lucide-react";
import type { FileEntry, HdOverview } from "../types";
import { TAG_DEFS } from "../types";
import { formatBytes, getDisplayTitle } from "../utils";
import { ThumbMedia } from "./ThumbMedia";

interface Props {
  overview: HdOverview | null;
  loading: boolean;
  selectedPaths: Set<string>;
  tagsMap: Record<string, string[]>;
  onSelect: (entry: FileEntry, multi: boolean) => void;
  onOpenEntry: (entry: FileEntry) => void;
  onNavigatePath: (path: string) => void;
  onNavigateCinema: () => void;
  onContextMenu: (e: React.MouseEvent, entry: FileEntry) => void;
  onQuickLook: (entry: FileEntry) => void;
}

export const HomeOverview: React.FC<Props> = ({
  overview,
  loading,
  selectedPaths,
  tagsMap,
  onSelect,
  onOpenEntry,
  onNavigatePath,
  onNavigateCinema,
  onContextMenu,
  onQuickLook,
}) => {
  if (loading && !overview) {
    return (
      <div className="empty-state">
        <HardDrive size={36} color="var(--accent)" />
        <div>Carregando visão geral do HD...</div>
      </div>
    );
  }

  if (!overview) {
    return (
      <div className="empty-state">
        <div>Não foi possível ler o resumo do HD.</div>
      </div>
    );
  }

  const drive = overview.drive;
  const pct =
    drive && drive.total_bytes > 0
      ? Math.min(100, Math.round((drive.used_bytes / drive.total_bytes) * 100))
      : 0;

  const renderMediaCard = (entry: FileEntry) => {
    const selected = selectedPaths.has(entry.path);
    const entryTags = tagsMap[entry.path] ?? [];
    const isVideo =
      entry.category === "movie" ||
      entry.category === "series" ||
      entry.category === "video";

    return (
      <button
        key={entry.path}
        className={`media-card ${selected ? "selected" : ""}`}
        onClick={(e) => onSelect(entry, e.ctrlKey || e.metaKey)}
        onDoubleClick={() => onOpenEntry(entry)}
        onContextMenu={(e) => onContextMenu(e, entry)}
        title={entry.path}
      >
        <div className="media-thumb">
          <ThumbMedia entry={entry} iconSize={38} />
          {entry.parsed_year && (
            <span className="thumb-badge-tl">{entry.parsed_year}</span>
          )}
          <span className="thumb-badge-br">
            {entry.extension ? entry.extension.toUpperCase() : "ARQ"}
          </span>
          {isVideo && (
            <div
              className="card-play-hint"
              onClick={(e) => {
                e.stopPropagation();
                onQuickLook(entry);
              }}
              title="Visualizar detalhes (Espaço)"
            >
              <div className="play-circle">
                <Play size={16} fill="currentColor" style={{ marginLeft: 2 }} />
              </div>
            </div>
          )}
        </div>
        <div className="card-meta">
          <div className="card-title">{getDisplayTitle(entry)}</div>
          <div className="card-sub">
            <span>{formatBytes(entry.size)}</span>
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
      </button>
    );
  };

  const filmesFolder = overview.root_folders.find(
    (f) => f.name.toLowerCase() === "filmes" || f.name.toLowerCase() === "movies"
  );
  const seriesFolder = overview.root_folders.find(
    (f) => f.name.toLowerCase() === "series" || f.name.toLowerCase() === "séries"
  );

  return (
    <div>
      <section className="home-hero">
        <div className="hero-top">
          <div className="hero-title-group">
            <div className="hero-drive-icon">
              <HardDrive size={24} />
            </div>
            <div>
              <h1 className="hero-title">
                {overview.hd_label}{" "}
                <span style={{ color: "var(--text-dim)", fontWeight: 400, fontSize: 16 }}>
                  ({overview.hd_root.slice(0, 2)})
                </span>
              </h1>
              <div className="hero-subtitle">
                {drive
                  ? `${drive.file_system} · ${formatBytes(drive.available_bytes)} livres de ${formatBytes(drive.total_bytes)} (${pct}% em uso)`
                  : overview.hd_root}
              </div>
            </div>
          </div>

          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button
              className="cinema-play-btn"
              style={{ height: 34, padding: "0 14px", fontSize: 12.5 }}
              onClick={onNavigateCinema}
            >
              <Clapperboard size={14} />
              <span>Abrir Modo Cinema</span>
            </button>
            <button
              className="pill-btn primary"
              style={{ height: 34 }}
              onClick={() => onNavigatePath(overview.hd_root)}
            >
              <Folder size={14} />
              <span>Explorar raiz ({overview.hd_root})</span>
            </button>
          </div>
        </div>

        {drive && (
          <div className="capacity-bar" style={{ height: 6, marginTop: 14 }}>
            <div className="capacity-fill" style={{ width: `${pct}%` }} />
          </div>
        )}

        <div className="hero-stats">
          <button
            className="stat-chip"
            onClick={() =>
              onNavigatePath(filmesFolder?.path ?? overview.hd_root)
            }
          >
            <Film size={14} color="#c084fc" />
            <strong>{overview.counts.movies}</strong> Filmes
          </button>
          <button
            className="stat-chip"
            onClick={() =>
              onNavigatePath(seriesFolder?.path ?? overview.hd_root)
            }
          >
            <Tv size={14} color="#60a5fa" />
            <strong>{overview.counts.series}</strong> Episódios
          </button>
          <button
            className="stat-chip"
            onClick={() => onNavigatePath(overview.hd_root)}
          >
            <Image size={14} color="#34d399" />
            <strong>{overview.counts.images}</strong> Imagens
          </button>
          <button
            className="stat-chip"
            onClick={() => onNavigatePath(overview.hd_root)}
          >
            <Folder size={14} color="#f5b942" />
            <strong>{overview.counts.folders}</strong> Pastas
          </button>
          <div className="stat-chip" style={{ cursor: "default" }}>
            <strong>{overview.counts.total}</strong> itens indexados em {overview.elapsed_ms} ms
          </div>
        </div>
      </section>

      {overview.root_folders.length > 0 && (
        <section>
          <div className="section-header">
            <div className="section-title">
              <Folder size={15} color="#f5b942" />
              Pastas na raiz
            </div>
            <button
              className="section-link"
              onClick={() => onNavigatePath(overview.hd_root)}
            >
              Abrir tudo
            </button>
          </div>
          <div className="quick-folders">
            {overview.root_folders.map((folder) => {
              const selected = selectedPaths.has(folder.path);
              return (
                <button
                  key={folder.path}
                  className={`folder-tile ${selected ? "selected" : ""}`}
                  onClick={(e) => onSelect(folder, e.ctrlKey || e.metaKey)}
                  onDoubleClick={() => onNavigatePath(folder.path)}
                  onContextMenu={(e) => onContextMenu(e, folder)}
                >
                  <Folder
                    size={26}
                    color="#f5b942"
                    fill="rgba(245,185,66,0.22)"
                  />
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div className="card-title">{folder.name}</div>
                    <div style={{ fontSize: 11, color: "var(--text-dim)" }}>
                      {folder.child_count !== null
                        ? `${folder.child_count} ${folder.child_count === 1 ? "item" : "itens"}`
                        : "Pasta"}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {overview.movies.length > 0 && (
        <section>
          <div className="section-header">
            <div className="section-title">
              <Film size={15} color="#c084fc" />
              Filmes no HD
              <span className="sidebar-count">{overview.movies.length}</span>
            </div>
            {filmesFolder && (
              <button
                className="section-link"
                onClick={() => onNavigatePath(filmesFolder.path)}
              >
                Ver pasta Filmes
              </button>
            )}
          </div>
          <div className="grid-view catalog">
            {overview.movies.slice(0, 24).map(renderMediaCard)}
          </div>
        </section>
      )}

      {overview.series.length > 0 && (
        <section>
          <div className="section-header">
            <div className="section-title">
              <Tv size={15} color="#60a5fa" />
              Séries & Episódios
              <span className="sidebar-count">{overview.series.length}</span>
            </div>
            {seriesFolder && (
              <button
                className="section-link"
                onClick={() => onNavigatePath(seriesFolder.path)}
              >
                Ver pasta Series
              </button>
            )}
          </div>
          <div className="grid-view catalog">
            {overview.series.slice(0, 12).map(renderMediaCard)}
          </div>
        </section>
      )}

      {overview.images.length > 0 && (
        <section>
          <div className="section-header">
            <div className="section-title">
              <Image size={15} color="#34d399" />
              Imagens
              <span className="sidebar-count">{overview.images.length}</span>
            </div>
          </div>
          <div className="grid-view">
            {overview.images.slice(0, 12).map(renderMediaCard)}
          </div>
        </section>
      )}
    </div>
  );
};
