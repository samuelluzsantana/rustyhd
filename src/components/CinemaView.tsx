import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  Check,
  ChevronLeft,
  ChevronRight,
  Clapperboard,
  Dices,
  Film,
  Info,
  Layers,
  Maximize2,
  Minimize2,
  Play,
  RefreshCw,
  Star,
  Tv,
} from "lucide-react";
import { api, toAssetUrl } from "../api";
import type {
  CinemaCollection,
  CinemaLibrary,
  CinemaMovie,
  CinemaSeries,
  FileEntry,
  MediaMetadata,
} from "../types";
import { ThumbMedia } from "./ThumbMedia";
import { MediaDetailView } from "./MediaDetailView";

type SelectedItem =
  | { kind: "movie"; itemKey: string; fromSurprise?: boolean }
  | { kind: "series"; itemKey: string; fromSurprise?: boolean }
  | { kind: "collection"; collectionId: string };

type TvFilter = "all" | "collections" | "movies" | "series";

interface Props {
  hdRoot: string;
  searchQuery: string;
  bigPicture: boolean;
  surpriseTrigger?: number;
  onToggleBigPicture: (next?: boolean) => void;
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

const HERO_INTERVAL_MS = 6500;

export const CinemaView: React.FC<Props> = ({
  hdRoot,
  searchQuery,
  bigPicture,
  surpriseTrigger = 0,
  onToggleBigPicture,
  onPlayFile,
  onRevealExplorer,
  onToast,
}) => {
  const [library, setLibrary] = useState<CinemaLibrary | null>(null);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [syncProgress, setSyncProgress] = useState<{ done: number; total: number } | null>(null);
  const [selectedGenre, setSelectedGenre] = useState<string>("all");
  const [tvFilter, setTvFilter] = useState<TvFilter>("all");
  const [heroIndex, setHeroIndex] = useState(0);
  const [heroPaused, setHeroPaused] = useState(false);
  const [selected, setSelected] = useState<SelectedItem | null>(null);
  const [clockText, setClockText] = useState("");
  const lastSurpriseRef = useRef<string | null>(null);
  const lastTriggerRef = useRef(0);
  const autoSyncedRef = useRef(false);

  // Relógio ao vivo para o Modo TV (Big Picture)
  useEffect(() => {
    if (!bigPicture) return;
    const tick = () => {
      const now = new Date();
      setClockText(
        now.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })
      );
    };
    tick();
    const id = window.setInterval(tick, 15_000);
    return () => window.clearInterval(id);
  }, [bigPicture]);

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
        const needsWork = [
          ...lib.movies.filter((m) => !m.metadata || m.metadata.lang !== "pt-BR"),
          ...lib.series.filter((s) => !s.metadata || s.metadata.lang !== "pt-BR"),
        ];
        if (needsWork.length > 0) {
          syncMetadata(lib, false);
        }
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hdRoot]);

  const applyMetadataUpdate = (meta: MediaMetadata) => {
    setLibrary((prev) => {
      if (!prev) return prev;
      if (meta.media_type === "movie") {
        const nextMovies = prev.movies.map((m) =>
          m.item_key === meta.item_key ? { ...m, metadata: meta } : m
        );
        const nextCollections = prev.collections.map((c) => {
          const cm = c.movies.map((m) =>
            m.item_key === meta.item_key ? { ...m, metadata: meta } : m
          );
          return {
            ...c,
            movies: cm,
            poster_path:
              c.poster_path ??
              cm.find((m) => m.metadata?.poster_path)?.metadata?.poster_path ??
              null,
            background_path:
              c.background_path ??
              cm.find((m) => m.metadata?.background_path)?.metadata?.background_path ??
              null,
            logo_path:
              c.logo_path ??
              cm.find((m) => m.metadata?.logo_path)?.metadata?.logo_path ??
              null,
          };
        });
        return { ...prev, movies: nextMovies, collections: nextCollections };
      }
      return {
        ...prev,
        series: prev.series.map((s) =>
          s.item_key === meta.item_key ? { ...s, metadata: meta } : s
        ),
      };
    });
  };

  const syncMetadata = async (lib: CinemaLibrary, forceAll: boolean) => {
    const queue: Array<{
      itemKey: string;
      localTitle: string;
      year?: string | null;
      mediaType: "movie" | "series";
      localSeasons?: number[];
    }> = [];

    lib.movies.forEach((m) => {
      if (forceAll || !m.metadata || m.metadata.lang !== "pt-BR") {
        queue.push({
          itemKey: m.item_key,
          localTitle: m.local_title,
          year: m.year,
          mediaType: "movie",
        });
      }
    });
    lib.series.forEach((s) => {
      if (forceAll || !s.metadata || s.metadata.lang !== "pt-BR") {
        queue.push({
          itemKey: s.item_key,
          localTitle: s.name,
          year: null,
          mediaType: "series",
          localSeasons: s.seasons,
        });
      }
    });

    if (queue.length === 0) {
      if (forceAll) onToast("Todos os itens já estão sincronizados em PT-BR!");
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
          localSeasons: item.localSeasons,
        });
        applyMetadataUpdate(meta);
        okCount++;
      } catch {
        // continua nos próximos itens
      } finally {
        done++;
        setSyncProgress({ done, total: queue.length });
      }
    }

    setSyncing(false);
    setSyncProgress(null);
    if (okCount > 0) {
      onToast(`Catálogo PT-BR atualizado: ${okCount}/${queue.length} item(ns).`);
    }
  };

  // Botão "Surpreenda-me": prioriza itens ainda não assistidos
  const triggerSurpriseMe = useCallback(() => {
    if (!library) return;
    const pool: Array<{ kind: "movie" | "series"; itemKey: string; unwatched: boolean; label: string }> = [];
    library.movies.forEach((m) =>
      pool.push({
        kind: "movie",
        itemKey: m.item_key,
        unwatched: !m.watched,
        label: m.local_title,
      })
    );
    library.series.forEach((s) =>
      pool.push({
        kind: "series",
        itemKey: s.item_key,
        unwatched: s.episodes.some((e) => !e.watched),
        label: s.name,
      })
    );
    if (pool.length === 0) return;

    const unwatched = pool.filter((x) => x.unwatched);
    const base = unwatched.length > 0 ? unwatched : pool;
    const filtered =
      base.length > 1 && lastSurpriseRef.current
        ? base.filter((x) => x.itemKey !== lastSurpriseRef.current)
        : base;
    const pick = filtered[Math.floor(Math.random() * filtered.length)];
    lastSurpriseRef.current = pick.itemKey;
    setSelected({ kind: pick.kind, itemKey: pick.itemKey, fromSurprise: true });
    onToast(`Sorteado: ${pick.label}`);
  }, [library, onToast]);

  // Trigger vindo do card da tela Início
  useEffect(() => {
    if (library && surpriseTrigger > 0 && surpriseTrigger !== lastTriggerRef.current) {
      lastTriggerRef.current = surpriseTrigger;
      triggerSurpriseMe();
    }
  }, [library, surpriseTrigger, triggerSurpriseMe]);

  // Gêneros disponíveis
  const allGenres = useMemo(() => {
    if (!library) return [];
    const set = new Set<string>();
    library.movies.forEach((m) => m.metadata?.genres.forEach((g) => set.add(g)));
    library.series.forEach((s) => s.metadata?.genres.forEach((g) => set.add(g)));
    return Array.from(set).sort((a, b) => a.localeCompare(b, "pt-BR"));
  }, [library]);

  const q = searchQuery.trim().toLowerCase();

  // IDs de filmes que estão dentro de uma coleção agrupada (evita duplicação quando sem busca)
  const groupedMovieKeys = useMemo(() => {
    const s = new Set<string>();
    if (!library) return s;
    library.collections.forEach((c) => c.movies.forEach((m) => s.add(m.item_key)));
    return s;
  }, [library]);

  const filteredCollections = useMemo(() => {
    if (!library) return [];
    return library.collections.filter((c) => {
      if (!q && selectedGenre === "all") return true;
      const nameMatch = !q || c.name.toLowerCase().includes(q) || c.movies.some((m) => m.local_title.toLowerCase().includes(q));
      const genreMatch =
        selectedGenre === "all" ||
        c.movies.some((m) => (m.metadata?.genres ?? []).includes(selectedGenre));
      return nameMatch && genreMatch;
    });
  }, [library, q, selectedGenre]);

  const filteredMovies = useMemo(() => {
    if (!library) return [];
    return library.movies.filter((m) => {
      if (!q && selectedGenre === "all" && groupedMovieKeys.has(m.item_key)) {
        return false;
      }
      const titleMatch =
        !q ||
        m.local_title.toLowerCase().includes(q) ||
        (m.metadata?.title ?? "").toLowerCase().includes(q);
      const genreMatch =
        selectedGenre === "all" ||
        (m.metadata?.genres ?? []).includes(selectedGenre);
      return titleMatch && genreMatch;
    });
  }, [library, q, selectedGenre, groupedMovieKeys]);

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

  // Hero items pool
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
      const sa =
        (a.meta?.background_path ? 2 : 0) +
        (a.meta?.logo_path ? 2 : 0) +
        (a.meta?.imdb_rating ? 1 : 0);
      const sb =
        (b.meta?.background_path ? 2 : 0) +
        (b.meta?.logo_path ? 2 : 0) +
        (b.meta?.imdb_rating ? 1 : 0);
      return sb - sa;
    });
    return list.slice(0, 8);
  }, [library]);

  // Auto-play do carrossel (pausa ao passar mouse ou abrir detalhes)
  useEffect(() => {
    if (heroItems.length <= 1 || selected || heroPaused) return;
    const t = window.setInterval(() => {
      setHeroIndex((i) => (i + 1) % heroItems.length);
    }, HERO_INTERVAL_MS);
    return () => window.clearInterval(t);
  }, [heroItems.length, selected, heroPaused]);

  // Navegação por controle (Gamepad API) no Modo Big Picture
  useEffect(() => {
    if (!bigPicture) return;
    let rafId = 0;
    let lastMove = 0;
    const poll = (now: number) => {
      const pads = navigator.getGamepads?.() ?? [];
      const pad = pads.find(Boolean);
      if (pad && now - lastMove > 220) {
        const ax = pad.axes[0] ?? 0;
        const ay = pad.axes[1] ?? 0;
        const left = pad.buttons[14]?.pressed || ax < -0.55;
        const right = pad.buttons[15]?.pressed || ax > 0.55;
        const up = pad.buttons[12]?.pressed || ay < -0.55;
        const down = pad.buttons[13]?.pressed || ay > 0.55;
        const btnA = pad.buttons[0]?.pressed;
        const btnB = pad.buttons[1]?.pressed;

        if (left || right || up || down) {
          lastMove = now;
          const focusables = Array.from(
            document.querySelectorAll<HTMLElement>(
              ".cinema-big-picture button, .cinema-big-picture .stremio-card, .cinema-big-picture .collection-stack-card, .detail-root button, .detail-root .episode-row"
            )
          ).filter((el) => el.offsetParent !== null);
          const idx = focusables.indexOf(document.activeElement as HTMLElement);
          const step = left || up ? -1 : 1;
          const nextIdx =
            idx < 0
              ? 0
              : Math.max(0, Math.min(focusables.length - 1, idx + step));
          focusables[nextIdx]?.focus();
          focusables[nextIdx]?.scrollIntoView({
            behavior: "smooth",
            block: "nearest",
            inline: "center",
          });
        } else if (btnA) {
          lastMove = now;
          (document.activeElement as HTMLElement | null)?.click();
        } else if (btnB) {
          lastMove = now;
          if (selected) setSelected(null);
          else onToggleBigPicture(false);
        }
      }
      rafId = window.requestAnimationFrame(poll);
    };
    rafId = window.requestAnimationFrame(poll);
    return () => window.cancelAnimationFrame(rafId);
  }, [bigPicture, selected, onToggleBigPicture]);

  // ========== TELA DE DETALHES DE COLEÇÃO (EX.: 007) ==========
  if (selected?.kind === "collection" && library) {
    const col: CinemaCollection | undefined = library.collections.find(
      (c) => c.id === selected.collectionId
    );
    if (col) {
      const colBg = col.background_path ? toAssetUrl(col.background_path) : null;
      const colLogo = col.logo_path ? toAssetUrl(col.logo_path) : null;

      return (
        <div className={`detail-root ${bigPicture ? "tv-mode" : ""}`}>
          {colBg && <img className="detail-bg" src={colBg} alt="" />}
          <div className="detail-bg-overlay" />

          <div className="detail-topbar">
            <button
              className="pill-btn primary"
              onClick={() => setSelected(null)}
            >
              <ArrowLeft size={14} />
              <span>Voltar ao Cinema</span>
            </button>

            <button
              className="pill-btn"
              onClick={() => onToggleBigPicture()}
            >
              {bigPicture ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
              <span>{bigPicture ? "Sair do Modo TV" : "Modo TV"}</span>
            </button>
          </div>

          <div className="collection-detail-header">
            <div className="cinema-hero-meta-top">
              <span className="cinema-type-pill">
                <Layers size={11} style={{ marginRight: 5 }} />
                COLEÇÃO
              </span>
              <span className="meta-badge accent">
                {col.movies.length} {col.movies.length === 1 ? "filme" : "filmes"}
              </span>
              <span className="meta-badge">
                {col.watched_count}/{col.movies.length} assistidos
              </span>
            </div>
            {colLogo && (
              <img className="detail-logo-png" src={colLogo} alt={col.name} style={{ maxHeight: 92, marginTop: 8 }} />
            )}
            <h1 className="detail-title-fallback" style={{ marginTop: 6 }}>
              {col.name}
            </h1>
          </div>

          <div className="cinema-poster-grid" style={{ position: "relative", zIndex: 2, marginTop: 22 }}>
            {col.movies.map((m, idx) => {
              const poster = m.metadata?.poster_path
                ? toAssetUrl(m.metadata.poster_path)
                : null;
              return (
                <div
                  key={m.item_key}
                  className="stremio-card"
                  tabIndex={0}
                  onClick={() => setSelected({ kind: "movie", itemKey: m.item_key })}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") setSelected({ kind: "movie", itemKey: m.item_key });
                  }}
                >
                  <div className="stremio-poster">
                    {poster ? (
                      <img src={poster} alt={m.local_title} loading="lazy" />
                    ) : (
                      <ThumbMedia entry={m.entry} iconSize={40} />
                    )}
                    <span className="stremio-ep-badge">#{idx + 1}</span>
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
        </div>
      );
    }
  }

  // ========== TELA DE DETALHES DE FILME / SÉRIE ==========
  if ((selected?.kind === "movie" || selected?.kind === "series") && library) {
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
          bigPicture={bigPicture}
          fromSurprise={Boolean(selected.fromSurprise)}
          onBack={() => setSelected(null)}
          onSurpriseAgain={triggerSurpriseMe}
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
        <div>Preparando catálogo Cinema em PT-BR...</div>
      </div>
    );
  }

  if (!library || (library.movies.length === 0 && library.series.length === 0)) {
    return (
      <div className="empty-state">
        <Film size={40} color="var(--accent)" />
        <div>
          Nenhum filme ou série encontrado em {hdRoot}Filmes ou {hdRoot}Series.
        </div>
      </div>
    );
  }

  const activeHeroIdx = heroIndex % Math.max(1, heroItems.length);
  const currentHero = heroItems[activeHeroIdx];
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
          progress:
            s.episodes.length > 0
              ? Math.round((watchedCount / s.episodes.length) * 100)
              : 0,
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

  const showCollections =
    filteredCollections.length > 0 &&
    (!bigPicture || tvFilter === "all" || tvFilter === "collections");
  const showSeries =
    filteredSeries.length > 0 &&
    (!bigPicture || tvFilter === "all" || tvFilter === "series");
  const showMovies =
    filteredMovies.length > 0 &&
    (!bigPicture || tvFilter === "all" || tvFilter === "movies");

  return (
    <div className={`cinema-root ${bigPicture ? "cinema-big-picture" : ""}`}>
      {/* Barra superior exclusiva do Modo TV (Big Picture) */}
      {bigPicture && (
        <header className="tv-topbar">
          <div className="tv-brand">
            <Clapperboard size={22} color="#f5c518" />
            <span>RustyHD Cinema</span>
          </div>

          <nav className="tv-tabs">
            {(
              [
                { id: "all", label: "Início" },
                { id: "collections", label: "Coleções" },
                { id: "movies", label: "Filmes" },
                { id: "series", label: "Séries" },
              ] as Array<{ id: TvFilter; label: string }>
            ).map((tab) => (
              <button
                key={tab.id}
                className={`tv-tab ${tvFilter === tab.id ? "active" : ""}`}
                onClick={() => setTvFilter(tab.id)}
              >
                {tab.label}
              </button>
            ))}
          </nav>

          <div className="tv-right">
            <button className="tv-action-btn" onClick={triggerSurpriseMe}>
              <Dices size={16} />
              <span>Surpreenda-me</span>
            </button>
            <span className="tv-clock">{clockText}</span>
            <button
              className="tv-action-btn ghost"
              onClick={() => onToggleBigPicture(false)}
              title="Sair do Modo TV (F11 / Esc)"
            >
              <Minimize2 size={16} />
              <span>Sair</span>
            </button>
          </div>
        </header>
      )}

      {/* ===== HERO BANNER FIXO (AUTO-PLAY + PROGRESSO) ===== */}
      {currentHero && (
        <section
          className={`cinema-hero ${bigPicture ? "tv" : ""}`}
          onMouseEnter={() => setHeroPaused(true)}
          onMouseLeave={() => setHeroPaused(false)}
        >
          {heroBg && <img key={heroBg} className="cinema-hero-bg" src={heroBg} alt="" />}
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

            {/* Slot de altura fixa para evitar saltos entre slides */}
            <div className="cinema-hero-logo-slot">
              {heroLogo ? (
                <img className="cinema-hero-logo" src={heroLogo} alt={heroTitle} />
              ) : (
                <h1 className="cinema-hero-title">{heroTitle}</h1>
              )}
            </div>

            <div className="cinema-hero-subtitle">
              {heroTitle}
              {heroOriginal && heroOriginal.toLowerCase() !== heroTitle.toLowerCase() && (
                <span> · {heroOriginal}</span>
              )}
            </div>

            <div className="cinema-genre-row">
              {(currentHero.meta?.genres ?? []).slice(0, 4).map((g) => (
                <span key={g} className="meta-badge">
                  {g}
                </span>
              ))}
            </div>

            <p className="cinema-hero-desc">
              {currentHero.meta?.description ??
                "Sincronizando sinopse e metadados em português..."}
            </p>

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
                onClick={triggerSurpriseMe}
                title="Escolher um filme ou série aleatoriamente"
              >
                <Dices size={15} />
                <span>Surpreenda-me</span>
              </button>

              {!bigPicture && (
                <>
                  <button
                    className="pill-btn"
                    style={{ height: 38, padding: "0 14px" }}
                    onClick={() => onToggleBigPicture(true)}
                    title="Abrir em tela cheia otimizado para TV (F11)"
                  >
                    <Maximize2 size={14} />
                    <span>Modo TV</span>
                  </button>

                  <button
                    className="pill-btn"
                    style={{ height: 38, padding: "0 14px" }}
                    disabled={syncing}
                    onClick={() => syncMetadata(library, true)}
                    title="Atualizar capas, logos PNG e descrições em PT-BR"
                  >
                    <RefreshCw size={14} className={syncing ? "spin-icon" : ""} />
                    <span>
                      {syncing && syncProgress
                        ? `Traduzindo ${syncProgress.done}/${syncProgress.total}`
                        : "Sincronizar IMDb"}
                    </span>
                  </button>
                </>
              )}
            </div>
          </div>

          {heroItems.length > 1 && (
            <div className="cinema-hero-controls">
              <button
                className="cinema-nav-dot-btn"
                onClick={() =>
                  setHeroIndex((i) => (i - 1 + heroItems.length) % heroItems.length)
                }
                title="Slide anterior"
              >
                <ChevronLeft size={16} />
              </button>
              <div className="cinema-dots">
                {heroItems.map((it, idx) => (
                  <button
                    key={it.kind === "movie" ? it.movie.item_key : it.series.item_key}
                    className={`cinema-dot ${idx === activeHeroIdx ? "active" : ""}`}
                    onClick={() => setHeroIndex(idx)}
                  />
                ))}
              </div>
              <button
                className="cinema-nav-dot-btn"
                onClick={() => setHeroIndex((i) => (i + 1) % heroItems.length)}
                title="Próximo slide"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          )}

          {/* Barra de progresso do auto-play */}
          {heroItems.length > 1 && !heroPaused && !selected && (
            <div
              key={`${activeHeroIdx}-${heroItems.length}`}
              className="cinema-hero-progress"
              style={{ animationDuration: `${HERO_INTERVAL_MS}ms` }}
            />
          )}
        </section>
      )}

      {/* Filtros de Gênero (modo desktop) */}
      {!bigPicture && allGenres.length > 0 && (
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

      {/* ===== CONTINUAR ASSISTINDO ===== */}
      {continueCards.length > 0 && !q && selectedGenre === "all" && (!bigPicture || tvFilter === "all") && (
        <section className="cinema-section">
          <div className="cinema-section-title">Continuar Assistindo</div>
          <div className={bigPicture ? "cinema-tv-rail" : "cinema-poster-grid"}>
            {continueCards.map((c) => (
              <div
                key={c.key}
                className="stremio-card"
                tabIndex={0}
                onClick={() => setSelected({ kind: c.kind, itemKey: c.itemKey })}
                onKeyDown={(e) => {
                  if (e.key === "Enter") setSelected({ kind: c.kind, itemKey: c.itemKey });
                }}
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

      {/* ===== COLEÇÕES & SAGAS (EX.: 007) ===== */}
      {showCollections && (
        <section className="cinema-section">
          <div className="cinema-section-title">
            <Layers size={17} color="var(--accent)" />
            <span>Coleções &amp; Sagas</span>
            <span className="sidebar-count">{filteredCollections.length}</span>
          </div>
          <div className={bigPicture ? "cinema-tv-rail" : "cinema-poster-grid"}>
            {filteredCollections.map((col) => {
              const poster = col.poster_path ? toAssetUrl(col.poster_path) : null;
              return (
                <div
                  key={col.id}
                  className="collection-stack-card"
                  tabIndex={0}
                  onClick={() =>
                    setSelected({ kind: "collection", collectionId: col.id })
                  }
                  onKeyDown={(e) => {
                    if (e.key === "Enter")
                      setSelected({ kind: "collection", collectionId: col.id });
                  }}
                >
                  <div className="collection-stack-wrap">
                    <div className="collection-back layer2" />
                    <div className="collection-back layer1" />
                    <div className="stremio-poster collection-front">
                      {poster ? (
                        <img src={poster} alt={col.name} loading="lazy" />
                      ) : col.movies[0] ? (
                        <ThumbMedia entry={col.movies[0].entry} iconSize={40} />
                      ) : (
                        <Layers size={40} />
                      )}
                      <span className="stremio-ep-badge">
                        {col.movies.length} filmes
                      </span>
                    </div>
                  </div>
                  <div className="stremio-card-title">{col.name}</div>
                  <div className="stremio-card-sub">
                    {col.watched_count}/{col.movies.length} assistidos
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* ===== SÉRIES NO HD ===== */}
      {showSeries && (
        <section className="cinema-section">
          <div className="cinema-section-title">
            <Tv size={17} color="var(--accent)" />
            <span>Séries no HD</span>
            <span className="sidebar-count">{filteredSeries.length}</span>
          </div>
          <div className={bigPicture ? "cinema-tv-rail" : "cinema-poster-grid"}>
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
                  tabIndex={0}
                  onClick={() => setSelected({ kind: "series", itemKey: s.item_key })}
                  onKeyDown={(e) => {
                    if (e.key === "Enter")
                      setSelected({ kind: "series", itemKey: s.item_key });
                  }}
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
      {showMovies && (
        <section className="cinema-section">
          <div className="cinema-section-title">
            <Film size={17} color="var(--accent)" />
            <span>Filmes no HD</span>
            <span className="sidebar-count">{filteredMovies.length}</span>
          </div>
          <div className={bigPicture ? "cinema-tv-rail" : "cinema-poster-grid"}>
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
                  tabIndex={0}
                  onClick={() => setSelected({ kind: "movie", itemKey: m.item_key })}
                  onKeyDown={(e) => {
                    if (e.key === "Enter")
                      setSelected({ kind: "movie", itemKey: m.item_key });
                  }}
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
