import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  Check,
  Clapperboard,
  Dices,
  Film,
  Layers,
  Maximize2,
  Minimize2,
  Play,
  Star,
  Tv,
  X,
} from "lucide-react";
import {
  api,
  getCachedCinemaLibrary,
  setCachedCinemaLibrary,
  toAssetUrl,
} from "../api";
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
import { Ps2Logo } from "./ps2/Ps2Visuals";
import { HeroCarousel, type HeroSlideItem } from "./HeroCarousel";

type SelectedItem =
  | { kind: "movie"; itemKey: string; fromSurprise?: boolean }
  | { kind: "series"; itemKey: string; fromSurprise?: boolean }
  | { kind: "collection"; collectionId: string };

type TypeFilter = "all" | "movies" | "series" | "collections" | "unwatched" | "watched";
type SortOption = "name" | "year-desc" | "year-asc" | "rating-desc" | "runtime-desc";

const PTBR_TAG = "pt-BR-v2";

function parseYearNum(y?: string | null): number {
  if (!y) return 0;
  const m = y.match(/\b(19|20)\d{2}\b/);
  return m ? parseInt(m[0], 10) : 0;
}

function parseRatingNum(r?: string | null): number {
  if (!r) return 0;
  const n = parseFloat(r.replace(",", "."));
  return Number.isFinite(n) ? n : 0;
}

function parseRuntimeNum(rt?: string | null): number {
  if (!rt) return 0;
  const m = rt.match(/\d+/);
  return m ? parseInt(m[0], 10) : 0;
}

function matchesRichQuery(
  rawQuery: string,
  fields: Array<string | null | undefined>
): boolean {
  const q = rawQuery.trim().toLowerCase();
  if (!q) return true;
  const hay = fields
    .filter((f): f is string => Boolean(f))
    .join(" ")
    .toLowerCase();
  return q.split(/\s+/).every((token) => hay.includes(token));
}

interface Props {
  hdRoot: string;
  searchQuery: string;
  bigPicture: boolean;
  isPs2?: boolean;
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

export const CinemaView: React.FC<Props> = ({
  hdRoot,
  searchQuery,
  bigPicture,
  isPs2 = false,
  surpriseTrigger = 0,
  onToggleBigPicture,
  onPlayFile,
  onRevealExplorer,
  onToast,
}) => {
  const [library, setLibrary] = useState<CinemaLibrary | null>(() =>
    getCachedCinemaLibrary()
  );
  const [loading, setLoading] = useState(() => !getCachedCinemaLibrary());
  const [syncing, setSyncing] = useState(false);
  const [syncProgress, setSyncProgress] = useState<{ done: number; total: number } | null>(null);

  const [typeFilter, setTypeFilter] = useState<TypeFilter>("all");
  const [selectedGenre, setSelectedGenre] = useState<string>("all");
  const [selectedYear, setSelectedYear] = useState<string>("all");
  const [minRating, setMinRating] = useState<number>(0);
  const [sortBy, setSortBy] = useState<SortOption>("name");

  const [selected, setSelected] = useState<SelectedItem | null>(null);
  const [clockText, setClockText] = useState("");
  const lastSurpriseRef = useRef<string | null>(null);
  const lastTriggerRef = useRef(0);
  const autoSyncedRef = useRef(false);

  // Relógio ao vivo no Modo TV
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

  const loadLibrary = async (forceRefresh = false) => {
    try {
      const lib = await api.getCinemaLibrary(hdRoot, forceRefresh);
      setLibrary(lib);
      setCachedCinemaLibrary(lib);
      return lib;
    } catch (e) {
      onToast(`Erro ao carregar biblioteca Cinema: ${String(e)}`, true);
      return null;
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!getCachedCinemaLibrary()) setLoading(true);
    autoSyncedRef.current = false;
    loadLibrary(false).then((lib) => {
      if (lib && !autoSyncedRef.current) {
        autoSyncedRef.current = true;
        const needsWork = [
          ...lib.movies.filter((m) => !m.metadata || m.metadata.lang !== PTBR_TAG),
          ...lib.series.filter((s) => !s.metadata || s.metadata.lang !== PTBR_TAG),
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
      let next: CinemaLibrary;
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
        next = { ...prev, movies: nextMovies, collections: nextCollections };
      } else {
        next = {
          ...prev,
          series: prev.series.map((s) =>
            s.item_key === meta.item_key ? { ...s, metadata: meta } : s
          ),
        };
      }
      setCachedCinemaLibrary(next);
      return next;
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
      if (forceAll || !m.metadata || m.metadata.lang !== PTBR_TAG) {
        queue.push({
          itemKey: m.item_key,
          localTitle: m.local_title,
          year: m.year,
          mediaType: "movie",
        });
      }
    });
    lib.series.forEach((s) => {
      if (forceAll || !s.metadata || s.metadata.lang !== PTBR_TAG) {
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
      if (forceAll) onToast("Todos os itens já estão traduzidos em PT-BR!");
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
        // segue para o próximo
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

  // Botão "Surpreenda-me"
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

  useEffect(() => {
    if (library && surpriseTrigger > 0 && surpriseTrigger !== lastTriggerRef.current) {
      lastTriggerRef.current = surpriseTrigger;
      triggerSurpriseMe();
    }
  }, [library, surpriseTrigger, triggerSurpriseMe]);

  // Gêneros e Anos disponíveis
  const allGenres = useMemo(() => {
    if (!library) return [];
    const set = new Set<string>();
    library.movies.forEach((m) => m.metadata?.genres.forEach((g) => set.add(g)));
    library.series.forEach((s) => s.metadata?.genres.forEach((g) => set.add(g)));
    return Array.from(set).sort((a, b) => a.localeCompare(b, "pt-BR"));
  }, [library]);

  const allYears = useMemo(() => {
    if (!library) return [];
    const set = new Set<number>();
    library.movies.forEach((m) => {
      const y = parseYearNum(m.year ?? m.metadata?.year);
      if (y > 0) set.add(y);
    });
    library.series.forEach((s) => {
      const y = parseYearNum(s.metadata?.release_info ?? s.metadata?.year);
      if (y > 0) set.add(y);
    });
    return Array.from(set).sort((a, b) => b - a);
  }, [library]);

  const q = searchQuery.trim();
  const hasActiveFilters =
    Boolean(q) ||
    typeFilter !== "all" ||
    selectedGenre !== "all" ||
    selectedYear !== "all" ||
    minRating > 0 ||
    sortBy !== "name";

  const clearFilters = () => {
    setTypeFilter("all");
    setSelectedGenre("all");
    setSelectedYear("all");
    setMinRating(0);
    setSortBy("name");
  };

  const groupedMovieKeys = useMemo(() => {
    const s = new Set<string>();
    if (!library) return s;
    library.collections.forEach((c) => c.movies.forEach((m) => s.add(m.item_key)));
    return s;
  }, [library]);

  const matchesMovieFilters = (m: CinemaMovie) => {
    if (typeFilter === "series" || typeFilter === "collections") return false;
    if (typeFilter === "watched" && !m.watched) return false;
    if (typeFilter === "unwatched" && m.watched) return false;
    if (selectedGenre !== "all" && !(m.metadata?.genres ?? []).includes(selectedGenre))
      return false;
    if (selectedYear !== "all") {
      const my = parseYearNum(m.year ?? m.metadata?.year);
      if (String(my) !== selectedYear) return false;
    }
    if (minRating > 0 && parseRatingNum(m.metadata?.imdb_rating) < minRating)
      return false;
    return matchesRichQuery(q, [
      m.local_title,
      m.metadata?.title,
      m.year,
      m.metadata?.year,
      m.metadata?.imdb_id,
      m.metadata?.description,
      m.collection_name,
      ...(m.metadata?.genres ?? []),
      ...(m.metadata?.cast ?? []),
      ...(m.metadata?.director ?? []),
    ]);
  };

  const matchesSeriesFilters = (s: CinemaSeries) => {
    if (typeFilter === "movies" || typeFilter === "collections") return false;
    const allWatched = s.episodes.length > 0 && s.episodes.every((e) => e.watched);
    if (typeFilter === "watched" && !allWatched) return false;
    if (typeFilter === "unwatched" && allWatched) return false;
    if (selectedGenre !== "all" && !(s.metadata?.genres ?? []).includes(selectedGenre))
      return false;
    if (selectedYear !== "all") {
      const rel = s.metadata?.release_info ?? s.metadata?.year ?? "";
      if (!rel.includes(selectedYear)) return false;
    }
    if (minRating > 0 && parseRatingNum(s.metadata?.imdb_rating) < minRating)
      return false;
    return matchesRichQuery(q, [
      s.name,
      s.metadata?.title,
      s.metadata?.release_info,
      s.metadata?.year,
      s.metadata?.imdb_id,
      s.metadata?.description,
      ...(s.metadata?.genres ?? []),
      ...(s.metadata?.cast ?? []),
      ...(s.metadata?.director ?? []),
      ...(s.metadata?.episodes.slice(0, 40).map((e) => e.name) ?? []),
    ]);
  };

  const filteredCollections = useMemo(() => {
    if (!library) return [];
    if (typeFilter === "movies" || typeFilter === "series") return [];
    return library.collections.filter((c) => {
      if (typeFilter === "watched" && c.watched_count < c.movies.length) return false;
      if (typeFilter === "unwatched" && c.watched_count === c.movies.length) return false;
      if (selectedGenre !== "all") {
        if (!c.movies.some((m) => (m.metadata?.genres ?? []).includes(selectedGenre)))
          return false;
      }
      if (selectedYear !== "all") {
        if (!c.movies.some((m) => String(parseYearNum(m.year ?? m.metadata?.year)) === selectedYear))
          return false;
      }
      if (minRating > 0) {
        if (!c.movies.some((m) => parseRatingNum(m.metadata?.imdb_rating) >= minRating))
          return false;
      }
      return (
        matchesRichQuery(q, [c.name]) ||
        c.movies.some((m) =>
          matchesRichQuery(q, [
            m.local_title,
            m.metadata?.title,
            m.year,
            ...(m.metadata?.cast ?? []),
            ...(m.metadata?.director ?? []),
          ])
        )
      );
    });
  }, [library, typeFilter, selectedGenre, selectedYear, minRating, q]);

  const filteredMovies = useMemo(() => {
    if (!library) return [];
    const list = library.movies.filter((m) => {
      if (!hasActiveFilters && groupedMovieKeys.has(m.item_key)) {
        return false;
      }
      return matchesMovieFilters(m);
    });
    return [...list].sort((a, b) => {
      if (sortBy === "year-desc")
        return parseYearNum(b.year ?? b.metadata?.year) - parseYearNum(a.year ?? a.metadata?.year);
      if (sortBy === "year-asc")
        return parseYearNum(a.year ?? a.metadata?.year) - parseYearNum(b.year ?? b.metadata?.year);
      if (sortBy === "rating-desc")
        return parseRatingNum(b.metadata?.imdb_rating) - parseRatingNum(a.metadata?.imdb_rating);
      if (sortBy === "runtime-desc")
        return parseRuntimeNum(b.metadata?.runtime) - parseRuntimeNum(a.metadata?.runtime);
      return a.local_title.localeCompare(b.local_title, "pt-BR");
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [library, typeFilter, selectedGenre, selectedYear, minRating, sortBy, q, hasActiveFilters, groupedMovieKeys]);

  const filteredSeries = useMemo(() => {
    if (!library) return [];
    const list = library.series.filter(matchesSeriesFilters);
    return [...list].sort((a, b) => {
      if (sortBy === "year-desc")
        return parseYearNum(b.metadata?.release_info ?? b.metadata?.year) - parseYearNum(a.metadata?.release_info ?? a.metadata?.year);
      if (sortBy === "year-asc")
        return parseYearNum(a.metadata?.release_info ?? a.metadata?.year) - parseYearNum(b.metadata?.release_info ?? b.metadata?.year);
      if (sortBy === "rating-desc")
        return parseRatingNum(b.metadata?.imdb_rating) - parseRatingNum(a.metadata?.imdb_rating);
      return a.name.localeCompare(b.name, "pt-BR");
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [library, typeFilter, selectedGenre, selectedYear, minRating, sortBy, q]);

  const heroItems: HeroSlideItem[] = useMemo(() => {
    if (!library) return [];
    const list: HeroSlideItem[] = [];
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

  // Navegação por controle (Gamepad API) no Modo TV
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

  // ========== TELA DE COLEÇÃO ==========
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
            <button className="pill-btn primary" onClick={() => setSelected(null)}>
              <ArrowLeft size={14} />
              <span>Voltar ao Cinema</span>
            </button>
            <button className="pill-btn" onClick={() => onToggleBigPicture()}>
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
              const poster = m.metadata?.poster_path ? toAssetUrl(m.metadata.poster_path) : null;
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
                    {poster ? <img src={poster} alt={m.local_title} loading="lazy" /> : <ThumbMedia entry={m.entry} iconSize={40} />}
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

  // ========== TELA DE DETALHES ==========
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
              const next: CinemaLibrary =
                params.mediaType === "movie"
                  ? {
                      ...prev,
                      movies: prev.movies.map((m) =>
                        m.entry.path === params.entry.path ? { ...m, watched: true } : m
                      ),
                    }
                  : {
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
              setCachedCinemaLibrary(next);
              return next;
            });
          }}
          onToggleWatched={async (params) => {
            try {
              const history = await api.recordWatchEvent(params);
              setLibrary((prev) => {
                if (!prev) return prev;
                const next: CinemaLibrary =
                  params.mediaType === "movie"
                    ? {
                        ...prev,
                        continue_watching: history,
                        movies: prev.movies.map((m) =>
                          m.entry.path === params.path
                            ? { ...m, watched: params.watched }
                            : m
                        ),
                      }
                    : {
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
                setCachedCinemaLibrary(next);
                return next;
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

  const nothingFound =
    filteredCollections.length === 0 &&
    filteredSeries.length === 0 &&
    filteredMovies.length === 0;

  return (
    <div className={`cinema-root ${bigPicture ? "cinema-big-picture" : ""}`}>
      {bigPicture && (
        <header className="tv-topbar">
          <div className="tv-brand">
            {isPs2 ? (
              <>
                <Ps2Logo variant="compact" />
                <span>DVD Player</span>
              </>
            ) : (
              <>
                <Clapperboard size={22} color="#f5c518" />
                <span>RustyHD Cinema</span>
              </>
            )}
          </div>

          <nav className="tv-tabs">
            {(
              [
                { id: "all", label: "Início" },
                { id: "collections", label: "Coleções" },
                { id: "movies", label: "Filmes" },
                { id: "series", label: "Séries" },
              ] as Array<{ id: TypeFilter; label: string }>
            ).map((tab) => (
              <button
                key={tab.id}
                className={`tv-tab ${typeFilter === tab.id ? "active" : ""}`}
                onClick={() => setTypeFilter(tab.id)}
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

      {/* Embla Carousel com Autoplay oficial */}
      <HeroCarousel
        items={heroItems}
        bigPicture={bigPicture}
        syncing={syncing}
        syncProgress={syncProgress}
        onWatch={(item) => {
          if (item.kind === "movie") {
            onPlayFile({
              entry: item.movie.entry,
              itemKey: item.movie.item_key,
              title: item.movie.local_title,
              mediaType: "movie",
            });
          } else {
            const nextEp =
              item.series.episodes.find((e) => !e.watched) ??
              item.series.episodes[0];
            if (nextEp) {
              onPlayFile({
                entry: nextEp.entry,
                itemKey: item.series.item_key,
                title: `${item.series.name} · S${String(nextEp.season).padStart(2, "0")}E${String(nextEp.episode).padStart(2, "0")}`,
                mediaType: "series",
                season: nextEp.season,
                episode: nextEp.episode,
              });
            }
          }
        }}
        onDetails={(item) =>
          setSelected({
            kind: item.kind,
            itemKey:
              item.kind === "movie"
                ? item.movie.item_key
                : item.series.item_key,
          })
        }
        onSurpriseMe={triggerSurpriseMe}
        onEnterBigPicture={() => onToggleBigPicture(true)}
        onSyncAll={() => syncMetadata(library, true)}
      />

      {/* Barra completa de Filtros & Ordenação do Cinema */}
      {!bigPicture && (
        <div className="cinema-filter-bar">
          <div className="cinema-filter-row">
            <div className="cinema-type-pills">
              {(
                [
                  { id: "all", label: "Tudo" },
                  { id: "movies", label: "Filmes" },
                  { id: "series", label: "Séries" },
                  { id: "collections", label: "Coleções" },
                  { id: "unwatched", label: "Não assistidos" },
                  { id: "watched", label: "Assistidos" },
                ] as Array<{ id: TypeFilter; label: string }>
              ).map((t) => (
                <button
                  key={t.id}
                  className={`filter-pill ${typeFilter === t.id ? "active" : ""}`}
                  onClick={() => setTypeFilter(t.id)}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div className="cinema-selects">
              <select
                className="sort-select"
                value={selectedYear}
                onChange={(e) => setSelectedYear(e.target.value)}
                title="Filtrar por ano"
              >
                <option value="all">Todos os anos</option>
                {allYears.map((y) => (
                  <option key={y} value={String(y)}>
                    {y}
                  </option>
                ))}
              </select>

              <select
                className="sort-select"
                value={String(minRating)}
                onChange={(e) => setMinRating(parseFloat(e.target.value))}
                title="Filtrar por nota IMDb mínima"
              >
                <option value="0">Qualquer nota</option>
                <option value="7">★ 7.0+</option>
                <option value="8">★ 8.0+</option>
                <option value="9">★ 9.0+</option>
              </select>

              <select
                className="sort-select"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                title="Ordenar catálogo"
              >
                <option value="name">Nome (A–Z)</option>
                <option value="year-desc">Ano (Mais recentes)</option>
                <option value="year-asc">Ano (Mais antigos)</option>
                <option value="rating-desc">Nota IMDb (Maior)</option>
                <option value="runtime-desc">Duração (Maior)</option>
              </select>

              {hasActiveFilters && (
                <button className="pill-btn" style={{ height: 28 }} onClick={clearFilters}>
                  <X size={12} />
                  <span>Limpar</span>
                </button>
              )}
            </div>
          </div>

          {allGenres.length > 0 && (
            <div className="cinema-genres-inline">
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
        </div>
      )}

      {nothingFound && (
        <div className="empty-state" style={{ minHeight: 200 }}>
          <Film size={34} />
          <div>
            Nenhum filme ou série encontrado para os filtros aplicados
            {q ? ` ("${q}")` : ""}.
          </div>
          {hasActiveFilters && (
            <button className="pill-btn active" onClick={clearFilters}>
              Limpar filtros
            </button>
          )}
        </div>
      )}

      {/* CONTINUAR ASSISTINDO */}
      {continueCards.length > 0 && !hasActiveFilters && (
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
                  {c.poster ? <img src={c.poster} alt={c.title} loading="lazy" /> : c.fallback ? <ThumbMedia entry={c.fallback} iconSize={38} /> : <Film size={38} />}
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
                    <div className="stremio-progress-fill" style={{ width: `${c.progress}%` }} />
                  </div>
                </div>
                <div className="stremio-card-title">{c.title}</div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* COLEÇÕES & SAGAS */}
      {filteredCollections.length > 0 && (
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
                  onClick={() => setSelected({ kind: "collection", collectionId: col.id })}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") setSelected({ kind: "collection", collectionId: col.id });
                  }}
                >
                  <div className="collection-stack-wrap">
                    <div className="collection-back layer2" />
                    <div className="collection-back layer1" />
                    <div className="stremio-poster collection-front">
                      {poster ? <img src={poster} alt={col.name} loading="lazy" /> : col.movies[0] ? <ThumbMedia entry={col.movies[0].entry} iconSize={40} /> : <Layers size={40} />}
                      <span className="stremio-ep-badge">{col.movies.length} filmes</span>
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

      {/* SÉRIES NO HD */}
      {filteredSeries.length > 0 && (
        <section className="cinema-section">
          <div className="cinema-section-title">
            <Tv size={17} color="var(--accent)" />
            <span>Séries no HD</span>
            <span className="sidebar-count">{filteredSeries.length}</span>
          </div>
          <div className={bigPicture ? "cinema-tv-rail" : "cinema-poster-grid"}>
            {filteredSeries.map((s) => {
              const poster = s.metadata?.poster_path ? toAssetUrl(s.metadata.poster_path) : null;
              const logo = s.metadata?.logo_path ? toAssetUrl(s.metadata.logo_path) : null;
              const remaining = s.episodes.filter((e) => !e.watched).length;
              return (
                <div
                  key={s.item_key}
                  className="stremio-card"
                  tabIndex={0}
                  onClick={() => setSelected({ kind: "series", itemKey: s.item_key })}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") setSelected({ kind: "series", itemKey: s.item_key });
                  }}
                  title={s.metadata?.title ?? s.name}
                >
                  <div className="stremio-poster">
                    {poster ? <img src={poster} alt={s.name} loading="lazy" /> : s.episodes[0] ? <ThumbMedia entry={s.episodes[0].entry} iconSize={40} /> : <Tv size={40} />}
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
                    {s.seasons.length} {s.seasons.length === 1 ? "temp." : "temps."} · {s.episodes.length} eps
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* FILMES NO HD */}
      {filteredMovies.length > 0 && (
        <section className="cinema-section">
          <div className="cinema-section-title">
            <Film size={17} color="var(--accent)" />
            <span>Filmes no HD</span>
            <span className="sidebar-count">{filteredMovies.length}</span>
          </div>
          <div className={bigPicture ? "cinema-tv-rail" : "cinema-poster-grid"}>
            {filteredMovies.map((m) => {
              const poster = m.metadata?.poster_path ? toAssetUrl(m.metadata.poster_path) : null;
              const logo = m.metadata?.logo_path ? toAssetUrl(m.metadata.logo_path) : null;
              return (
                <div
                  key={m.item_key}
                  className="stremio-card"
                  tabIndex={0}
                  onClick={() => setSelected({ kind: "movie", itemKey: m.item_key })}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") setSelected({ kind: "movie", itemKey: m.item_key });
                  }}
                  title={m.local_title}
                >
                  <div className="stremio-poster">
                    {poster ? <img src={poster} alt={m.local_title} loading="lazy" /> : <ThumbMedia entry={m.entry} iconSize={40} />}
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
