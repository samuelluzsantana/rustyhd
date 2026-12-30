import React, { useState } from "react";
import { Clapperboard, Film, Folder, Image, Play, Tv } from "lucide-react";
import type { FileEntry, HdOverview } from "../../types";
import { TAG_DEFS } from "../../types";
import { formatBytes, getDisplayTitle } from "../../utils";
import { ThumbMedia } from "../ThumbMedia";
import {
  PS2_MC_TINTS,
  Ps2MemoryCardSvg,
  type Ps2McTint,
} from "./Ps2MemoryCardSvg";
import {
  Ps2AmbientMotes,
  Ps2Disc,
  Ps2Logo,
  Ps2Orbit,
  Ps2Rods,
} from "./Ps2Visuals";

interface Props {
  overview: HdOverview | null;
  loading: boolean;
  selectedPaths: Set<string>;
  tagsMap: Record<string, string[]>;
  onSelect: (entry: FileEntry, multi: boolean) => void;
  onOpenEntry: (entry: FileEntry) => void;
  onNavigatePath: (path: string) => void;
  onNavigateCinema: () => void;
  onEnterBigPicture: () => void;
  onSurpriseMe: () => void;
  onOpenSettings: () => void;
  onOpenMemoryCard3d?: () => void;
  onContextMenu: (e: React.MouseEvent, entry: FileEntry) => void;
  onQuickLook: (entry: FileEntry) => void;
}

export const Ps2HomeView: React.FC<Props> = ({
  overview,
  loading,
  selectedPaths,
  tagsMap,
  onSelect,
  onOpenEntry,
  onNavigatePath,
  onNavigateCinema,
  onEnterBigPicture,
  onSurpriseMe,
  onOpenSettings,
  onOpenMemoryCard3d,
  onContextMenu,
  onQuickLook,
}) => {
  const [activeMenuIdx, setActiveMenuIdx] = useState(0);
  const [mcTint, setMcTint] = useState<Ps2McTint>(() => {
    try {
      const saved = window.localStorage.getItem("rustyhd.ps2.mcTint");
      if (saved === "red" || saved === "blue" || saved === "lime" || saved === "black") {
        return saved;
      }
    } catch {
      // ignore storage errors
    }
    return "red";
  });
  const heroClicksRef = React.useRef({ count: 0, lastMs: 0 });

  const handleSelectTint = (next: Ps2McTint) => {
    setMcTint(next);
    try {
      window.localStorage.setItem("rustyhd.ps2.mcTint", next);
    } catch {
      // ignore storage errors
    }
  };

  const handleHeroLogoClick = () => {
    const now = Date.now();
    const prev = heroClicksRef.current;
    const count = now - prev.lastMs <= 1200 ? prev.count + 1 : 1;
    if (count >= 3) {
      heroClicksRef.current = { count: 0, lastMs: 0 };
      onOpenMemoryCard3d?.();
    } else {
      heroClicksRef.current = { count, lastMs: now };
    }
  };

  if (loading && !overview) {
    return (
      <div className="empty-state ps2-loading-state">
        <Ps2Rods size={74} loading />
        <div className="ps2-loading-text">Lendo Memory Card...</div>
      </div>
    );
  }

  if (!overview) {
    return (
      <div className="empty-state ps2-loading-state">
        <div className="ps2-loading-text">Não foi possível ler o Memory Card.</div>
      </div>
    );
  }

  const drive = overview.drive;
  const pct =
    drive && drive.total_bytes > 0
      ? Math.min(100, Math.round((drive.used_bytes / drive.total_bytes) * 100))
      : 0;

  const filmesFolder = overview.root_folders.find(
    (f) => f.name.toLowerCase() === "filmes" || f.name.toLowerCase() === "movies"
  );
  const seriesFolder = overview.root_folders.find(
    (f) => f.name.toLowerCase() === "series" || f.name.toLowerCase() === "séries"
  );

  const menuItems = [
    {
      label: `Navegador (${overview.hd_root.slice(0, 2)})`,
      hint: "Explorar arquivos e pastas na raiz",
      action: () => onNavigatePath(overview.hd_root),
    },
    {
      label: "Modo Cinema (DVD Player)",
      hint: "Catálogo de filmes e séries com capas IMDb",
      action: onNavigateCinema,
    },
    {
      label: "Modo TV (Big Picture)",
      hint: "Interface em tela cheia para controle",
      action: onEnterBigPicture,
    },
    {
      label: "Surpreenda-me",
      hint: "Sortear um filme ou série ainda não assistido",
      action: onSurpriseMe,
    },
    {
      label: "Configuração do Sistema",
      hint: "Temas, tipografia, vidro e preferências",
      action: onOpenSettings,
    },
  ];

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
              <Ps2Disc size={38} spin />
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

  return (
    <div className="ps2-home">
      {/* ===== OSDSYS MAIN MENU STAGE ===== */}
      <section className="ps2-home-stage">
        <Ps2AmbientMotes density={16} />

        <div className="ps2-stage-top">
          <span className="ps2-stage-title">OSDSYS 2.00 · Navegador</span>
          <span className="ps2-stage-status">
            {drive
              ? `${formatBytes(drive.available_bytes)} livres / ${formatBytes(drive.total_bytes)}`
              : overview.hd_root}
          </span>
        </div>

        <div className="ps2-stage-grid">
          {/* Coluna Esquerda: Menu Principal Autêntico do PS2 */}
          <div className="ps2-menu-col">
            <div
              className="ps2-menu-list-wrap"
              style={{ ["--ps2-row" as string]: activeMenuIdx } as React.CSSProperties}
            >
              <div className="ps2-menu-orbit-track" aria-hidden="true">
                <Ps2Orbit size={114} />
              </div>

              <ul className="ps2-menu-list" role="menu">
                {menuItems.map((item, idx) => {
                  const isOn = activeMenuIdx === idx;
                  return (
                    <li key={item.label} role="none">
                      <button
                        type="button"
                        role="menuitem"
                        className={`ps2-menu-verb ${isOn ? "active" : ""}`}
                        onMouseEnter={() => setActiveMenuIdx(idx)}
                        onFocus={() => setActiveMenuIdx(idx)}
                        onClick={item.action}
                      >
                        {item.label}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>

            <div className="ps2-menu-hint">
              {menuItems[activeMenuIdx]?.hint}
            </div>
          </div>

          {/* Coluna Direita: Logo PS2 + Memory Card Azul 500GB */}
          <div className="ps2-identity-col">
            <div onClick={handleHeroLogoClick} style={{ cursor: "pointer" }}>
              <Ps2Logo variant="hero" animated />
            </div>

            <div
              role="button"
              tabIndex={0}
              className="ps2-mc-trigger"
              data-mc-tint={mcTint}
              onClick={(e) => {
                if (e.shiftKey && onOpenMemoryCard3d) {
                  e.preventDefault();
                  onOpenMemoryCard3d();
                  return;
                }
                onNavigatePath(overview.hd_root);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  onNavigatePath(overview.hd_root);
                }
              }}
              onContextMenu={(e) => {
                if (onOpenMemoryCard3d) {
                  e.preventDefault();
                  onOpenMemoryCard3d();
                }
              }}
              title={`Abrir raiz do Memory Card (${overview.hd_root})`}
            >
              <div className="ps2-mc-artwork">
                <Ps2MemoryCardSvg
                  capacityText={drive ? formatBytes(drive.total_bytes) : "500 GB"}
                  label={overview.hd_label}
                  tint={mcTint}
                  className="ps2-mc-svg"
                />
              </div>
              <div className="ps2-mc-info">
                <div className="ps2-mc-info__eyebrow">
                  <span>SLOT 1 · MEMORY CARD</span>
                  <div className="ps2-mc-tints" role="group" aria-label="Cor do Memory Card">
                    {PS2_MC_TINTS.map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        className={`ps2-mc-tint-dot ${mcTint === t.id ? "active" : ""}`}
                        style={{ background: t.swatch }}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleSelectTint(t.id);
                        }}
                        title={t.label}
                        aria-label={t.label}
                      />
                    ))}
                  </div>
                </div>
                <div className="ps2-mc-info__title">
                  {overview.hd_label}{" "}
                  <span>({overview.hd_root.slice(0, 2)})</span>
                </div>
                {drive && (
                  <div className="ps2-mc-info__cap">
                    <strong>{formatBytes(drive.available_bytes)}</strong> livres de{" "}
                    {formatBytes(drive.total_bytes)}
                  </div>
                )}
                <div className="ps2-slit-progress">
                  <div
                    className="ps2-slit-progress__fill"
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <div className="ps2-mc-info__sub">
                  {drive ? `${drive.file_system} · ${pct}% em uso` : "Pronto"} ·{" "}
                  {overview.counts.total} itens ({overview.elapsed_ms} ms)
                </div>
                <div className="ps2-mc-info__hint">
                  Clique: explorar · Botão direito: 3D
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ===== CONSOLE FRONT 4-BAY SLOT STRIP ===== */}
      <section className="ps2-console-front" aria-label="Slots de conteúdo">
        <button
          type="button"
          className="ps2-front-bay"
          onClick={() => onNavigatePath(filmesFolder?.path ?? overview.hd_root)}
        >
          <span className="ps2-front-bay__slot">SLOT 1 · FILMES</span>
          <span className="ps2-front-bay__value">
            <Film size={15} />
            <strong>{overview.counts.movies}</strong>
          </span>
        </button>

        <button
          type="button"
          className="ps2-front-bay"
          onClick={() => onNavigatePath(seriesFolder?.path ?? overview.hd_root)}
        >
          <span className="ps2-front-bay__slot">SLOT 2 · SÉRIES</span>
          <span className="ps2-front-bay__value">
            <Tv size={15} />
            <strong>{overview.counts.series}</strong>
          </span>
        </button>

        <button
          type="button"
          className="ps2-front-bay"
          onClick={() => onNavigatePath(overview.hd_root)}
        >
          <span className="ps2-front-bay__slot">SLOT 3 · IMAGENS</span>
          <span className="ps2-front-bay__value">
            <Image size={15} />
            <strong>{overview.counts.images}</strong>
          </span>
        </button>

        <button
          type="button"
          className="ps2-front-bay"
          onClick={() => onNavigatePath(overview.hd_root)}
        >
          <span className="ps2-front-bay__slot">SLOT 4 · PASTAS</span>
          <span className="ps2-front-bay__value">
            <Folder size={15} />
            <strong>{overview.counts.folders}</strong>
          </span>
        </button>
      </section>

      {/* ===== PASTAS NA RAIZ ===== */}
      {overview.root_folders.length > 0 && (
        <section className="ps2-section">
          <div className="section-header">
            <div className="section-title">
              <Folder size={15} />
              Diretórios na Raiz
            </div>
            <button
              className="section-link"
              onClick={() => onNavigatePath(overview.hd_root)}
            >
              Explorar tudo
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
                  <Folder size={24} className="ps2-folder-glyph" />
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div className="card-title">{folder.name}</div>
                    <div style={{ fontSize: 11, color: "var(--text-dim)" }}>
                      {folder.child_count !== null
                        ? `${folder.child_count} ${folder.child_count === 1 ? "item" : "itens"}`
                        : "Diretório"}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* ===== FILMES NO HD ===== */}
      {overview.movies.length > 0 && (
        <section className="ps2-section">
          <div className="section-header">
            <div className="section-title">
              <Play size={14} />
              Filmes no HD
              <span className="sidebar-count">{overview.movies.length}</span>
            </div>
            <div style={{ display: "flex", gap: 10 }}>
              <button className="section-link" onClick={onNavigateCinema}>
                <Clapperboard size={12} style={{ marginRight: 4, verticalAlign: "-1px" }} />
                DVD Player
              </button>
              {filmesFolder && (
                <button
                  className="section-link"
                  onClick={() => onNavigatePath(filmesFolder.path)}
                >
                  Ver pasta Filmes
                </button>
              )}
            </div>
          </div>
          <div className="grid-view catalog">
            {overview.movies.slice(0, 24).map(renderMediaCard)}
          </div>
        </section>
      )}

      {/* ===== SÉRIES ===== */}
      {overview.series.length > 0 && (
        <section className="ps2-section">
          <div className="section-header">
            <div className="section-title">
              <Tv size={15} />
              Séries &amp; Episódios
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

      {/* ===== IMAGENS ===== */}
      {overview.images.length > 0 && (
        <section className="ps2-section">
          <div className="section-header">
            <div className="section-title">
              <Image size={15} />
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
