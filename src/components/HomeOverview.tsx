import React, { useEffect, useState } from "react";
import { Clapperboard, Dices, Film, Folder, HardDrive, Image, Play, Tv } from "lucide-react";
import { api, toAssetUrl } from "../api";
import type { CinemaLibrary, FileEntry, HdOverview } from "../types";
import { TAG_DEFS } from "../types";
import { formatBytes, getDisplayTitle } from "../utils";
import { ThumbMedia } from "./ThumbMedia";
import {
  AeroCinemaIcon,
  AeroDriveIcon,
  AeroFolderIcon,
  AeroImageIcon,
  AeroMovieIcon,
  AeroSeriesIcon,
  detectFolderVariant,
} from "./AeroIcons";

interface Props {
  overview: HdOverview | null;
  loading: boolean;
  isAero?: boolean;
  selectedPaths: Set<string>;
  tagsMap: Record<string, string[]>;
  onSelect: (entry: FileEntry, multi: boolean) => void;
  onOpenEntry: (entry: FileEntry) => void;
  onNavigatePath: (path: string) => void;
  onNavigateCinema: () => void;
  onEnterBigPicture: () => void;
  onSurpriseMe: () => void;
  onContextMenu: (e: React.MouseEvent, entry: FileEntry) => void;
  onQuickLook: (entry: FileEntry) => void;
}

export const HomeOverview: React.FC<Props> = ({
  overview,
  loading,
  isAero = false,
  selectedPaths,
  tagsMap,
  onSelect,
  onOpenEntry,
  onNavigatePath,
  onNavigateCinema,
  onEnterBigPicture,
  onSurpriseMe,
  onContextMenu,
  onQuickLook,
}) => {
  const [cinemaPreview, setCinemaPreview] = useState<CinemaLibrary | null>(null);

  useEffect(() => {
    let active = true;
    if (!overview?.hd_root) return;
    api
      .getCinemaLibrary(overview.hd_root)
      .then((lib) => {
        if (active) setCinemaPreview(lib);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [overview?.hd_root]);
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
          <ThumbMedia entry={entry} iconSize={38} isAero={isAero} />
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
              {isAero ? <AeroDriveIcon size={36} /> : <HardDrive size={24} />}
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

          <button
            className="pill-btn primary"
            style={{ height: 34 }}
            onClick={() => onNavigatePath(overview.hd_root)}
          >
            <Folder size={14} />
            <span>Explorar raiz ({overview.hd_root})</span>
          </button>
        </div>

        {drive && (
          <div
            className="capacity-bar"
            role={isAero ? "progressbar" : undefined}
            aria-valuenow={isAero ? pct : undefined}
            aria-valuemin={isAero ? 0 : undefined}
            aria-valuemax={isAero ? 100 : undefined}
            style={{ height: isAero ? 10 : 6, marginTop: 14 }}
          >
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
            {isAero ? <AeroMovieIcon size={16} /> : <Film size={14} color="#c084fc" />}
            <strong>{overview.counts.movies}</strong> Filmes
          </button>
          <button
            className="stat-chip"
            onClick={() =>
              onNavigatePath(seriesFolder?.path ?? overview.hd_root)
            }
          >
            {isAero ? <AeroSeriesIcon size={16} /> : <Tv size={14} color="#60a5fa" />}
            <strong>{overview.counts.series}</strong> Episódios
          </button>
          <button
            className="stat-chip"
            onClick={() => onNavigatePath(overview.hd_root)}
          >
            {isAero ? <AeroImageIcon size={16} /> : <Image size={14} color="#34d399" />}
            <strong>{overview.counts.images}</strong> Imagens
          </button>
          <button
            className="stat-chip"
            onClick={() => onNavigatePath(overview.hd_root)}
          >
            {isAero ? <AeroFolderIcon size={16} /> : <Folder size={14} color="#f5b942" />}
            <strong>{overview.counts.folders}</strong> Pastas
          </button>
          <div className="stat-chip" style={{ cursor: "default" }}>
            <strong>{overview.counts.total}</strong> itens indexados em {overview.elapsed_ms} ms
          </div>
        </div>
      </section>

      {/* Card dedicado exclusivo do Modo Cinema */}
      <section className="home-cinema-card">
        <div className="home-cinema-info">
          <div className="home-cinema-eyebrow">
            {isAero ? <AeroCinemaIcon size={15} /> : <Clapperboard size={14} color="#f5c518" />}
            <span>{isAero ? "AERO MEDIA CENTER · IMDb EM PT-BR" : "CATÁLOGO CINEMA · IMDb EM PT-BR"}</span>
          </div>
          <h2 className="home-cinema-title">Modo Cinema</h2>
          <p className="home-cinema-desc">
            {cinemaPreview
              ? `${cinemaPreview.movies.length} filmes · ${cinemaPreview.series.length} série(s)${cinemaPreview.collections.length > 0 ? ` · ${cinemaPreview.collections.length} coleção(ões)` : ""} com capas, logos PNG, sinopses traduzidas e modo TV em tela cheia.`
              : `${overview.counts.movies} filmes · ${overview.counts.series} episódios prontos para visualizar com capas, logos PNG e sinopses em português.`}
          </p>
          <div className="home-cinema-actions">
            <button
              className="cinema-play-btn"
              style={{ height: 36, padding: "0 18px", fontSize: 12.5 }}
              onClick={onNavigateCinema}
            >
              <Play size={14} fill="currentColor" />
              <span>Abrir Cinema</span>
            </button>
            <button
              className="pill-btn primary"
              style={{ height: 36, padding: "0 14px" }}
              onClick={onEnterBigPicture}
            >
              <Tv size={14} />
              <span>Modo TV (Big Picture)</span>
            </button>
            <button
              className="pill-btn"
              style={{ height: 36, padding: "0 14px" }}
              onClick={onSurpriseMe}
            >
              <Dices size={14} />
              <span>Surpreenda-me</span>
            </button>
          </div>
        </div>

        <div className="home-cinema-posters" onClick={onNavigateCinema} title="Abrir Modo Cinema">
          {(cinemaPreview
            ? [
                ...cinemaPreview.series
                  .map((s) => s.metadata?.poster_path)
                  .filter((p): p is string => Boolean(p)),
                ...cinemaPreview.movies
                  .map((m) => m.metadata?.poster_path)
                  .filter((p): p is string => Boolean(p)),
              ].slice(0, 4)
            : []
          ).map((posterPath, idx) => (
            <img
              key={posterPath}
              src={toAssetUrl(posterPath)}
              alt=""
              className={`home-cinema-poster-mini p${idx}`}
              loading="lazy"
            />
          ))}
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
                  {isAero ? (
                    <AeroFolderIcon size={30} variant={detectFolderVariant(folder.name)} />
                  ) : (
                    <Folder
                      size={26}
                      color="#f5b942"
                      fill="rgba(245,185,66,0.22)"
                    />
                  )}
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
