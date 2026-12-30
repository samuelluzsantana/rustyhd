import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Clapperboard,
  Film,
  Info,
  Play,
  RefreshCw,
  Star,
  Tv,
} from "lucide-react";
import { api, toAssetUrl } from "../api";
import type {
  CinemaLibrary,
  CinemaMovie,
  CinemaSeries,
  FileEntry,
  MediaMetadata,
} from "../types";
import { ThumbMedia } from "./ThumbMedia";
import { MediaDetailView } from "./MediaDetailView";

type SelectedItem =
  | { kind: "movie"; itemKey: string }
  | { kind: "series"; itemKey: string };

interface Props {
  hdRoot: string;
  searchQuery: string;
  onPlayFile: (params: {
    entry: FileEntry;
    itemKey: string;
    title: string;
    mediaType: "movie" | "series";
    season?: number;
    episode?: number;
  }) => void;
  onRevealExplorer: (path: string) => void;
  onToast: (msg: string, error?: boolean) => void;
}

export const CinemaView: React.FC<Props> = ({
  hdRoot,
  searchQuery,
  onPlayFile,
  onRevealExplorer,
  onToast,
}) => {
  const [library, setLibrary] = useState<CinemaLibrary | null>(null);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [syncProgress, setSyncProgress] = useState<{ done: number; total: number } | null>(null);
  const [selectedGenre, setSelectedGenre] = useState<string>("all");
  const [heroIndex, setHeroIndex] = useState(0);
  const [selected, setSelected] = useState<SelectedItem | null>(null);
  const autoSyncedRef = useRef(false);

  const loadLibrary = async () => {
    try {
      const lib = await api.getCinemaLibrary(hdRoot);
      setLibrary(lib);
      return lib;
    } catch (e) {
      onToast(`Erro ao carregar biblioteca Cinema: ${String(e)}`, true);
      return null;
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setLoading(true);
    autoSyncedRef.current = false;
    loadLibrary().then((lib) => {
      if (lib && !autoSyncedRef.current) {
        autoSyncedRef.current = true;
        const missing = [
          ...lib.movies.filter((m) => !m.metadata),
          ...lib.series.filter((s) => !s.metadata),
        ];
        if (missing.length > 0) {
          syncMissingMetadata(lib, false);
        }
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hdRoot]);

  const applyMetadataUpdate = (meta: MediaMetadata) => {
    setLibrary((prev) => {
      if (!prev) return prev;
      if (meta.media_type === "movie") {
        return {
          ...prev,
          movies: prev.movies.map((m) =>
            m.item_key === meta.item_key ? { ...m, metadata: meta } : m
          ),
        };
      }
      return {
        ...prev,
        series: prev.series.map((s) =>
          s.item_key === meta.item_key ? { ...s, metadata: meta } : s
        ),
      };
    });
  };

  const syncMissingMetadata = async (lib: CinemaLibrary, forceAll: boolean) => {
    const queue: Array<{
      itemKey: string;
      localTitle: string;
      year?: string | null;
      mediaType: "movie" | "series";
    }> = [];

    lib.movies.forEach((m) => {
      if (forceAll || !m.metadata) {
        queue.push({
          itemKey: m.item_key,
          localTitle: m.local_title,
          year: m.year,
          mediaType: "movie",
        });
      }
    });
    lib.series.forEach((s) => {
      if (forceAll || !s.metadata) {
        queue.push({
          itemKey: s.item_key,
          localTitle: s.name,
          year: null,
          mediaType: "series",
        });
      }
    });

    if (queue.length === 0) {
      if (forceAll) onToast("Todos os itens já estão sincronizados!");
      return;
    }

    setSyncing(true);
    setSyncProgress({ done: 0, total: queue.length });

    let done = 0;
    let okCount = 0;
    for (const item of queue) {
      try {
        const meta = await api.fetchMediaMetadata({
          itemKey: item.itemKey,
          localTitle: item.localTitle,
          year: item.year,
          mediaType: item.mediaType,
          forceRefresh: forceAll,
        });
        applyMetadataUpdate(meta);
        okCount++;
      } catch {
        // segue para o próximo item se algum falhar
      } finally {
        done++;
        setSyncProgress({ done, total: queue.length });
      }
    }

    setSyncing(false);
    setSyncProgress(null);
    if (okCount > 0) {
      onToast(`IMDb sincronizado: ${okCount}/${queue.length} capa(s) e logo(s) PNG!`);
    }
  };

  // All genres available across library
  const allGenres = useMemo(() => {
    if (!library) return [];
    const set = new Set<string>();
    library.movies.forEach((m) => m.metadata?.genres.forEach((g) => set.add(g)));
    library.series.forEach((s) => s.metadata?.genres.forEach((g) => set.add(g)));
    return Array.from(set).sort();
  }, [library]);

  const q = searchQuery.trim().toLowerCase();

  const filteredMovies = useMemo(() => {
    if (!library) return [];
    return library.movies.filter((m) => {
      const titleMatch =
        !q ||
        m.local_title.toLowerCase().includes(q) ||
        (m.metadata?.title ?? "").toLowerCase().includes(q);
      const genreMatch =
        selectedGenre === "all" ||
        (m.metadata?.genres ?? []).includes(selectedGenre);
      return titleMatch && genreMatch;
    });
  }, [library, q, selectedGenre]);

  const filteredSeries = useMemo(() => {
    if (!library) return [];
    return library.series.filter((s) => {
      const titleMatch =
        !q ||
        s.name.toLowerCase().includes(q) ||
        (s.metadata?.title ?? "").toLowerCase().includes(q);
      const genreMatch =
        selectedGenre === "all" ||
        (s.metadata?.genres ?? []).includes(selectedGenre);
      return titleMatch && genreMatch;
    });
  }, [library, q, selectedGenre]);

  // Hero items pool (prefer items with background/logo!)
  const heroItems = useMemo(() => {
    if (!library) return [];
    const list: Array<
      | { kind: "movie"; movie: CinemaMovie; meta: MediaMetadata | null }
      | { kind: "series"; series: CinemaSeries; meta: MediaMetadata | null }
    > = [];
    library.series.forEach((s) =>
      list.push({ kind: "series", series: s, meta: s.metadata })
    );
    library.movies.forEach((m) =>
      list.push({ kind: "movie", movie: m, meta: m.metadata })
    );
    list.sort((a, b) => {
      const sa = (a.meta?.background_path ? 2 : 0) + (a.meta?.logo_path ? 2 : 0) + (a.meta?.imdb_rating ? 1 : 0);
      const sb = (b.meta?.background_path ? 2 : 0) + (b.meta?.logo_path ? 2 : 0) + (b.meta?.imdb_rating ? 1 : 0);
      return sb - sa;
    });
    return list.slice(0, 8);
  }, [library]);

  // Auto-cycle hero gently
  useEffect(() => {
    if (heroItems.length <= 1 || selected) return;
    const t = window.setInterval(() => {
      setHeroIndex((i) => (i + 1) % heroItems.length);
    }, 9000);
    return () => window.clearInterval(t);
  }, [heroItems.length, selected]);

  // Detail view open
  if (selected && library) {
    const movie =
      selected.kind === "movie"
        ? library.movies.find((m) => m.item_key === selected.itemKey) ?? null
        : null;
    const series =
      selected.kind === "series"
        ? library.series.find((s) => s.item_key === selected.itemKey) ?? null
        : null;

    if (movie || series) {
      return (
        <MediaDetailView
          movie={movie}
          series={series}
          onBack={() => setSelected(null)}
          onPlayFile={(params) => {
            onPlayFile(params);
            setLibrary((prev) => {
              if (!prev) return prev;
              if (params.mediaType === "movie") {
                return {
                  ...prev,
                  movies: prev.movies.map((m) =>
                    m.entry.path === params.entry.path ? { ...m, watched: true } : m
                  ),
                };
              }
              return {
                ...prev,
                series: prev.series.map((s) =>
                  s.item_key === params.itemKey
                    ? {
                        ...s,
                        episodes: s.episodes.map((ep) =>
                          ep.entry.path === params.entry.path
                            ? { ...ep, watched: true }
                            : ep
                        ),
                      }
                    : s
                ),
              };
            });
          }}
          onToggleWatched={async (params) => {
            try {
              const history = await api.recordWatchEvent(params);
              setLibrary((prev) => {
                if (!prev) return prev;
                if (params.mediaType === "movie") {
                  return {
                    ...prev,
                    continue_watching: history,
                    movies: prev.movies.map((m) =>
                      m.entry.path === params.path
                        ? { ...m, watched: params.watched }
                        : m
                    ),
                  };
                }
                return {
                  ...prev,
                  continue_watching: history,
                  series: prev.series.map((s) =>
                    s.item_key === params.itemKey
                      ? {
                          ...s,
                          episodes: s.episodes.map((ep) =>
                            ep.entry.path === params.path
                              ? { ...ep, watched: params.watched }
                              : ep
                          ),
                        }
                      : s
                  ),
                };
              });
            } catch (e) {
              onToast(String(e), true);
            }
          }}
          onMetadataUpdated={applyMetadataUpdate}
          onRevealExplorer={onRevealExplorer}
          onToast={onToast}
        />
      );
    }
  }

  if (loading && !library) {
    return (
      <div className="empty-state">
        <Clapperboard size={40} color="var(--accent)" />
        <div>Preparando catálogo Cinema (IMDb + Cinemeta)...</div>
      </div>
    );
  }

  if (!library || (library.movies.length === 0 && library.series.length === 0)) {
    return (
      <div className="empty-state">
        <Film size={40} color="var(--accent)" />
        <div>Nenhum filme ou série encontrado em {hdRoot}Filmes ou {hdRoot}Series.</div>
      </div>
    );
  }

  const currentHero = heroItems[heroIndex % Math.max(1, heroItems.length)];
  const heroBg = currentHero?.meta?.background_path
    ? toAssetUrl(currentHero.meta.background_path)
    : null;
  const heroLogo = currentHero?.meta?.logo_path
    ? toAssetUrl(currentHero.meta.logo_path)
    : null;
  const heroTitle =
    currentHero?.kind === "movie"
      ? currentHero.movie.local_title
      : currentHero?.series.name ?? "";
  const heroOriginal = currentHero?.meta?.title;

  // Continue watching entries mapped back to local movie/series
  const continueCards = library.continue_watching
    .slice(0, 10)
    .map((hw) => {
      if (hw.media_type === "movie") {
        const m = library.movies.find((x) => x.item_key === hw.item_key);
        if (!m) return null;
        return {
          key: hw.path,
          kind: "movie" as const,
          itemKey: m.item_key,
          title: m.local_title,
          poster: m.metadata?.poster_path ? toAssetUrl(m.metadata.poster_path) : null,
          fallback: m.entry,
          badge: null as string | null,
          progress: hw.watched ? 100 : 35,
          onPlay: () =>
            onPlayFile({
              entry: m.entry,
              itemKey: m.item_key,
              title: m.local_title,
              mediaType: "movie",
            }),
        };
      } else {
        const s = library.series.find((x) => x.item_key === hw.item_key);
        if (!s) return null;
        const remaining = s.episodes.filter((e) => !e.watched).length;
        const nextEp = s.episodes.find((e) => !e.watched) ?? s.episodes[0];
        const watchedCount = s.episodes.length - remaining;
        return {
          key: hw.path,
          kind: "series" as const,
          itemKey: s.item_key,
          title: s.name,
          poster: s.metadata?.poster_path ? toAssetUrl(s.metadata.poster_path) : null,
          fallback: nextEp?.entry ?? null,
          badge: remaining > 0 ? `+${remaining}` : null,
          progress: s.episodes.length > 0 ? Math.round((watchedCount / s.episodes.length) * 100) : 0,
          onPlay: () => {
            if (nextEp) {
              onPlayFile({
                entry: nextEp.entry,
                itemKey: s.item_key,
                title: `${s.name} · S${String(nextEp.season).padStart(2, "0")}E${String(nextEp.episode).padStart(2, "0")}`,
                mediaType: "series",
                season: nextEp.season,
                episode: nextEp.episode,
              });
            }
          },
        };
      }
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);

  return (
    <div className="cinema-root">
      {/* ===== HERO BANNER ESTILO STREMIO ===== */}
      {currentHero && (
        <section className="cinema-hero">
          {heroBg && <img className="cinema-hero-bg" src={heroBg} alt="" />}
          <div className="cinema-hero-vignette" />

          <div className="cinema-hero-content">
            <div className="cinema-hero-meta-top">
              <span className="cinema-type-pill">
                {currentHero.kind === "series" ? "SÉRIE" : "FILME"}
              </span>
              {currentHero.meta?.imdb_rating && (
                <span className="imdb-pill">
                  <Star size={12} fill="currentColor" />
                  IMDb {currentHero.meta.imdb_rating}
                </span>
              )}
              {(currentHero.meta?.release_info || currentHero.meta?.year) && (
                <span className="cinema-hero-year">
                  {currentHero.meta.release_info ?? currentHero.meta.year}
                </span>
              )}
              {currentHero.meta?.runtime && (
                <span className="cinema-hero-year">{currentHero.meta.runtime}</span>
              )}
            </div>

            {heroLogo ? (
              <img className="cinema-hero-logo" src={heroLogo} alt={heroTitle} />
            ) : (
              <h1 className="cinema-hero-title">{heroTitle}</h1>
            )}

            {heroLogo && (
              <div className="cinema-hero-subtitle">
                {heroTitle}
                {heroOriginal && heroOriginal.toLowerCase() !== heroTitle.toLowerCase() && (
                  <span> · {heroOriginal}</span>
                )}
              </div>
            )}

            {currentHero.meta?.genres && currentHero.meta.genres.length > 0 && (
              <div className="cinema-genre-row">
                {currentHero.meta.genres.slice(0, 4).map((g) => (
                  <span key={g} className="meta-badge">
                    {g}
                  </span>
                ))}
              </div>
            )}

            {currentHero.meta?.description && (
              <p className="cinema-hero-desc">{currentHero.meta.description}</p>
            )}

            <div className="cinema-hero-actions">
              <button
                className="cinema-play-btn"
                onClick={() => {
                  if (currentHero.kind === "movie") {
                    onPlayFile({
                      entry: currentHero.movie.entry,
                      itemKey: currentHero.movie.item_key,
                      title: currentHero.movie.local_title,
                      mediaType: "movie",
                    });
                  } else {
                    const nextEp =
                      currentHero.series.episodes.find((e) => !e.watched) ??
                      currentHero.series.episodes[0];
                    if (nextEp) {
                      onPlayFile({
                        entry: nextEp.entry,
                        itemKey: currentHero.series.item_key,
                        title: `${currentHero.series.name} · S${String(nextEp.season).padStart(2, "0")}E${String(nextEp.episode).padStart(2, "0")}`,
                        mediaType: "series",
                        season: nextEp.season,
                        episode: nextEp.episode,
                      });
                    }
                  }
                }}
              >
                <Play size={16} fill="currentColor" />
                <span>Assistir</span>
              </button>

              <button
                className="pill-btn primary"
                style={{ height: 38, padding: "0 16px" }}
                onClick={() =>
                  setSelected({
                    kind: currentHero.kind,
                    itemKey:
                      currentHero.kind === "movie"
                        ? currentHero.movie.item_key
                        : currentHero.series.item_key,
                  })
                }
              >
                <Info size={15} />
                <span>Detalhes</span>
              </button>

              <button
                className="pill-btn"
                style={{ height: 38, padding: "0 14px" }}
                disabled={syncing}
                onClick={() => syncMissingMetadata(library, true)}
                title="Consultar novamente capas, logos PNG e notas no IMDb/Cinemeta"
              >
                <RefreshCw size={14} className={syncing ? "spin-icon" : ""} />
                <span>
                  {syncing && syncProgress
                    ? `IMDb ${syncProgress.done}/${syncProgress.total}`
                    : "Sincronizar IMDb"}
                </span>
              </button>
            </div>
          </div>

          {heroItems.length > 1 && (
            <div className="cinema-hero-controls">
              <button
                className="cinema-nav-dot-btn"
                onClick={() =>
                  setHeroIndex((i) => (i - 1 + heroItems.length) % heroItems.length)
                }
                title="Anterior"
              >
                <ChevronLeft size={16} />
              </button>
              <div className="cinema-dots">
                {heroItems.map((it, idx) => (
                  <button
                    key={it.kind === "movie" ? it.movie.item_key : it.series.item_key}
                    className={`cinema-dot ${idx === heroIndex % heroItems.length ? "active" : ""}`}
                    onClick={() => setHeroIndex(idx)}
                  />
                ))}
              </div>
              <button
                className="cinema-nav-dot-btn"
                onClick={() => setHeroIndex((i) => (i + 1) % heroItems.length)}
                title="Próximo"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          )}
        </section>
      )}

      {/* Filtros de Gênero */}
      {allGenres.length > 0 && (
        <div className="cinema-genres-bar">
          <button
            className={`filter-pill ${selectedGenre === "all" ? "active" : ""}`}
            onClick={() => setSelectedGenre("all")}
          >
            Todos os gêneros
          </button>
          {allGenres.map((g) => (
            <button
              key={g}
              className={`filter-pill ${selectedGenre === g ? "active" : ""}`}
              onClick={() => setSelectedGenre(g)}
            >
              {g}
            </button>
          ))}
        </div>
      )}

      {/* ===== CONTINUAR ASSISTINDO (ESTILO STREMIO) ===== */}
      {continueCards.length > 0 && !q && selectedGenre === "all" && (
        <section className="cinema-section">
          <div className="cinema-section-title">Continuar Assistindo</div>
          <div className="cinema-poster-grid">
            {continueCards.map((c) => (
              <div
                key={c.key}
                className="stremio-card"
                onClick={() => setSelected({ kind: c.kind, itemKey: c.itemKey })}
              >
                <div className="stremio-poster">
                  {c.poster ? (
                    <img src={c.poster} alt={c.title} loading="lazy" />
                  ) : c.fallback ? (
                    <ThumbMedia entry={c.fallback} iconSize={38} />
                  ) : (
                    <Film size={38} />
                  )}
                  {c.badge && <span className="stremio-ep-badge">{c.badge}</span>}
                  <button
                    className="stremio-play-center always"
                    onClick={(e) => {
                      e.stopPropagation();
                      c.onPlay();
                    }}
                    title="Reproduzir"
                  >
                    <Play size={20} fill="currentColor" style={{ marginLeft: 2 }} />
                  </button>
                  <div className="stremio-progress-track">
                    <div
                      className="stremio-progress-fill"
                      style={{ width: `${c.progress}%` }}
                    />
                  </div>
                </div>
                <div className="stremio-card-title">{c.title}</div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* ===== SÉRIES NO HD ===== */}
      {filteredSeries.length > 0 && (
        <section className="cinema-section">
          <div className="cinema-section-title">
            <Tv size={17} color="var(--accent)" />
            <span>Séries no HD</span>
            <span className="sidebar-count">{filteredSeries.length}</span>
          </div>
          <div className="cinema-poster-grid">
            {filteredSeries.map((s) => {
              const poster = s.metadata?.poster_path
                ? toAssetUrl(s.metadata.poster_path)
                : null;
              const logo = s.metadata?.logo_path
                ? toAssetUrl(s.metadata.logo_path)
                : null;
              const remaining = s.episodes.filter((e) => !e.watched).length;

              return (
                <div
                  key={s.item_key}
                  className="stremio-card"
                  onClick={() => setSelected({ kind: "series", itemKey: s.item_key })}
                  title={s.metadata?.title ?? s.name}
                >
                  <div className="stremio-poster">
                    {poster ? (
                      <img src={poster} alt={s.name} loading="lazy" />
                    ) : s.episodes[0] ? (
                      <ThumbMedia entry={s.episodes[0].entry} iconSize={40} />
                    ) : (
                      <Tv size={40} />
                    )}

                    {s.metadata?.imdb_rating && (
                      <span className="stremio-rating-badge">
                        <Star size={10} fill="currentColor" />
                        {s.metadata.imdb_rating}
                      </span>
                    )}

                    <span className="stremio-ep-badge">
                      {remaining > 0 ? `+${remaining} eps` : `${s.episodes.length} eps`}
                    </span>

                    {logo && (
                      <div className="stremio-poster-logo-wrap">
                        <img className="stremio-poster-logo" src={logo} alt="" />
                      </div>
                    )}

                    <div className="stremio-play-center">
                      <Play size={20} fill="currentColor" style={{ marginLeft: 2 }} />
                    </div>
                  </div>
                  <div className="stremio-card-title">{s.name}</div>
                  <div className="stremio-card-sub">
                    {s.seasons.length} {s.seasons.length === 1 ? "temp." : "temps."} ·{" "}
                    {s.episodes.length} eps
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* ===== FILMES NO HD ===== */}
      {filteredMovies.length > 0 && (
        <section className="cinema-section">
          <div className="cinema-section-title">
            <Film size={17} color="var(--accent)" />
            <span>Filmes no HD</span>
            <span className="sidebar-count">{filteredMovies.length}</span>
          </div>
          <div className="cinema-poster-grid">
            {filteredMovies.map((m) => {
              const poster = m.metadata?.poster_path
                ? toAssetUrl(m.metadata.poster_path)
                : null;
              const logo = m.metadata?.logo_path
                ? toAssetUrl(m.metadata.logo_path)
                : null;

              return (
                <div
                  key={m.item_key}
                  className="stremio-card"
                  onClick={() => setSelected({ kind: "movie", itemKey: m.item_key })}
                  title={m.local_title}
                >
                  <div className="stremio-poster">
                    {poster ? (
                      <img src={poster} alt={m.local_title} loading="lazy" />
                    ) : (
                      <ThumbMedia entry={m.entry} iconSize={40} />
                    )}

                    {m.metadata?.imdb_rating && (
                      <span className="stremio-rating-badge">
                        <Star size={10} fill="currentColor" />
                        {m.metadata.imdb_rating}
                      </span>
                    )}

                    {m.watched && (
                      <span className="stremio-watched-badge" title="Assistido">
                        <Check size={11} strokeWidth={3} />
                      </span>
                    )}

                    {logo && (
                      <div className="stremio-poster-logo-wrap">
                        <img className="stremio-poster-logo" src={logo} alt="" />
                      </div>
                    )}

                    <button
                      className="stremio-play-center"
                      onClick={(e) => {
                        e.stopPropagation();
                        onPlayFile({
                          entry: m.entry,
                          itemKey: m.item_key,
                          title: m.local_title,
                          mediaType: "movie",
                        });
                      }}
                      title="Assistir filme"
                    >
                      <Play size={20} fill="currentColor" style={{ marginLeft: 2 }} />
                    </button>
                  </div>
                  <div className="stremio-card-title">{m.local_title}</div>
                  <div className="stremio-card-sub">
                    {m.year ?? m.metadata?.year ?? "—"}
                    {m.metadata?.runtime ? ` · ${m.metadata.runtime}` : ""}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
};
