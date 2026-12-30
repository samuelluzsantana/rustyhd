import React, { useEffect, useState } from "react";
import {
  ArrowLeft,
  Check,
  Dices,
  ExternalLink,
  Film,
  Play,
  RefreshCw,
  Search,
  Star,
  Tv,
  X,
} from "lucide-react";
import { api, toAssetUrl } from "../api";
import type {
  CinemaMovie,
  CinemaSeries,
  FileEntry,
  ImdbCandidate,
  ItemDetails,
  MediaMetadata,
} from "../types";
import { formatBytes, formatDuration } from "../utils";
import { ThumbMedia } from "./ThumbMedia";

interface Props {
  movie: CinemaMovie | null;
  series: CinemaSeries | null;
  bigPicture?: boolean;
  fromSurprise?: boolean;
  onBack: () => void;
  onSurpriseAgain?: () => void;
  onPlayFile: (params: {
    entry: FileEntry;
    itemKey: string;
    title: string;
    mediaType: "movie" | "series";
    season?: number;
    episode?: number;
  }) => void;
  onToggleWatched: (params: {
    path: string;
    itemKey: string;
    title: string;
    mediaType: "movie" | "series";
    season?: number | null;
    episode?: number | null;
    watched: boolean;
  }) => void;
  onMetadataUpdated: (meta: MediaMetadata) => void;
  onRevealExplorer: (path: string) => void;
  onToast: (msg: string, error?: boolean) => void;
}

export const MediaDetailView: React.FC<Props> = ({
  movie,
  series,
  bigPicture = false,
  fromSurprise = false,
  onBack,
  onSurpriseAgain,
  onPlayFile,
  onToggleWatched,
  onMetadataUpdated,
  onRevealExplorer,
  onToast,
}) => {
  const isSeries = Boolean(series);
  const itemKey = movie?.item_key ?? series?.item_key ?? "";
  const localTitle = movie?.local_title ?? series?.name ?? "";
  const localYear = movie?.year ?? null;
  const meta = movie?.metadata ?? series?.metadata ?? null;

  const [activeSeason, setActiveSeason] = useState<number>(
    series?.seasons[0] ?? 1
  );
  const [movieTech, setMovieTech] = useState<ItemDetails | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  // Modal de correção manual de IMDb ID
  const [fixOpen, setFixOpen] = useState(false);
  const [fixQuery, setFixQuery] = useState(localTitle);
  const [fixResults, setFixResults] = useState<ImdbCandidate[]>([]);
  const [fixLoading, setFixLoading] = useState(false);

  useEffect(() => {
    setFixQuery(localTitle);
    if (series && series.seasons.length > 0) {
      setActiveSeason(series.seasons[0]);
    }
  }, [itemKey, localTitle, series]);

  useEffect(() => {
    if (!movie) {
      setMovieTech(null);
      return;
    }
    let active = true;
    api
      .getItemDetails(movie.entry.path)
      .then((d) => {
        if (active) setMovieTech(d);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [movie?.entry.path]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (fixOpen) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      if (e.key === "Escape" || e.key === "Backspace") {
        e.preventDefault();
        onBack();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [fixOpen, onBack]);

  const handleRefresh = async (imdbIdOverride?: string) => {
    setRefreshing(true);
    try {
      const updated = await api.fetchMediaMetadata({
        itemKey,
        localTitle,
        year: localYear,
        mediaType: isSeries ? "series" : "movie",
        imdbIdOverride: imdbIdOverride ?? null,
        forceRefresh: true,
        localSeasons: series?.seasons,
      });
      onMetadataUpdated(updated);
      onToast(`Metadados atualizados: ${updated.title} (${updated.imdb_id})`);
      setFixOpen(false);
    } catch (e) {
      onToast(`Erro ao buscar no IMDb: ${String(e)}`, true);
    } finally {
      setRefreshing(false);
    }
  };

  const handleSearchImdb = async () => {
    const q = fixQuery.trim();
    if (!q) return;
    if (/^tt\d{5,}$/i.test(q)) {
      await handleRefresh(q.toLowerCase());
      return;
    }
    setFixLoading(true);
    try {
      const list = await api.searchImdbCandidates(q, isSeries ? "series" : "movie");
      setFixResults(list);
    } catch (e) {
      onToast(String(e), true);
    } finally {
      setFixLoading(false);
    }
  };

  const bgUrl = meta?.background_path ? toAssetUrl(meta.background_path) : null;
  const posterUrl = meta?.poster_path ? toAssetUrl(meta.poster_path) : null;
  const logoUrl = meta?.logo_path ? toAssetUrl(meta.logo_path) : null;

  const seasonEpisodes =
    series?.episodes.filter((e) => e.season === activeSeason) ?? [];

  const vm = movieTech?.video_meta;

  return (
    <div className={`detail-root ${bigPicture ? "tv-mode" : ""}`}>
      {bgUrl && <img className="detail-bg" src={bgUrl} alt="" />}
      <div className="detail-bg-overlay" />

      <div className="detail-topbar">
        <button className="pill-btn primary" onClick={onBack}>
          <ArrowLeft size={14} />
          <span>Voltar ao Cinema</span>
        </button>

        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {fromSurprise && onSurpriseAgain && (
            <button className="pill-btn active" onClick={onSurpriseAgain}>
              <Dices size={14} />
              <span>Sortear outro</span>
            </button>
          )}
          <button
            className="pill-btn"
            disabled={refreshing}
            onClick={() => handleRefresh()}
          >
            <RefreshCw size={13} className={refreshing ? "spin-icon" : ""} />
            <span>{refreshing ? "Atualizando..." : "Atualizar IMDb"}</span>
          </button>
          <button
            className="pill-btn"
            onClick={() => {
              setFixOpen(true);
              handleSearchImdb();
            }}
          >
            <Search size={13} />
            <span>Corrigir IMDb</span>
          </button>
        </div>
      </div>

      <div className="detail-layout">
        {/* Coluna Esquerda: Capa Vertical 2:3 */}
        <div className="detail-poster-col">
          <div className="detail-poster-frame">
            {posterUrl ? (
              <img src={posterUrl} alt={localTitle} />
            ) : movie ? (
              <ThumbMedia entry={movie.entry} iconSize={60} eager />
            ) : series?.episodes[0] ? (
              <ThumbMedia entry={series.episodes[0].entry} iconSize={60} eager />
            ) : (
              <Film size={60} />
            )}
          </div>

          <div className="inspector-actions">
            {movie && (
              <button
                className="cinema-play-btn"
                style={{ width: "100%", justifyContent: "center" }}
                onClick={() =>
                  onPlayFile({
                    entry: movie.entry,
                    itemKey: movie.item_key,
                    title: movie.local_title,
                    mediaType: "movie",
                  })
                }
              >
                <Play size={16} fill="currentColor" />
                <span>Assistir Filme</span>
              </button>
            )}

            {movie && (
              <button
                className="action-btn"
                onClick={() =>
                  onToggleWatched({
                    path: movie.entry.path,
                    itemKey: movie.item_key,
                    title: movie.local_title,
                    mediaType: "movie",
                    watched: !movie.watched,
                  })
                }
              >
                <Check size={14} />
                <span>
                  {movie.watched ? "Desmarcar assistido" : "Marcar como assistido"}
                </span>
              </button>
            )}

            {meta?.imdb_id && (
              <button
                className="action-btn"
                onClick={() =>
                  api
                    .openItem(`https://www.imdb.com/title/${meta.imdb_id}/`)
                    .catch(() => {})
                }
              >
                <ExternalLink size={14} />
                <span>Abrir no IMDb ({meta.imdb_id})</span>
              </button>
            )}

            <button
              className="action-btn"
              onClick={() =>
                onRevealExplorer(movie?.entry.path ?? series?.folder_path ?? "")
              }
            >
              <ExternalLink size={14} />
              <span>Mostrar no Explorer</span>
            </button>
          </div>
        </div>

        {/* Coluna Direita: Logo PNG, Nome, Metadados, Sinopse e Episódios */}
        <div className="detail-info-col">
          {logoUrl ? (
            <img className="detail-logo-png" src={logoUrl} alt={localTitle} />
          ) : (
            <h1 className="detail-title-fallback">{localTitle}</h1>
          )}

          <div className="detail-local-name">
            {isSeries ? <Tv size={15} color="var(--accent)" /> : <Film size={15} color="var(--accent)" />}
            <strong>{localTitle}</strong>
            {meta?.title && meta.title.toLowerCase() !== localTitle.toLowerCase() && (
              <span style={{ color: "var(--text-dim)" }}>({meta.title})</span>
            )}
          </div>

          <div className="cinema-hero-meta-top" style={{ marginTop: 10 }}>
            {meta?.imdb_rating && (
              <span className="imdb-pill">
                <Star size={12} fill="currentColor" />
                IMDb {meta.imdb_rating}
              </span>
            )}
            {(meta?.release_info || meta?.year || localYear) && (
              <span className="meta-badge">
                {meta?.release_info ?? meta?.year ?? localYear}
              </span>
            )}
            {meta?.runtime && <span className="meta-badge">{meta.runtime}</span>}
            {meta?.genres.map((g) => (
              <span key={g} className="meta-badge accent">
                {g}
              </span>
            ))}
          </div>

          {meta?.description ? (
            <p className="detail-description">{meta.description}</p>
          ) : (
            <p className="detail-description" style={{ color: "var(--text-dim)" }}>
              Sem sinopse em cache ainda. Clique em &ldquo;Atualizar IMDb&rdquo; ou &ldquo;Corrigir IMDb&rdquo;.
            </p>
          )}

          {meta?.director && meta.director.length > 0 && (
            <div className="detail-credits">
              <span className="meta-k">Direção:</span>{" "}
              <span>{meta.director.join(", ")}</span>
            </div>
          )}

          {meta?.cast && meta.cast.length > 0 && (
            <div className="detail-credits">
              <span className="meta-k">Elenco:</span>{" "}
              <span>{meta.cast.slice(0, 8).join(", ")}</span>
            </div>
          )}

          {/* Ficha técnica do arquivo de filme */}
          {movie && (
            <div className="detail-tech-card">
              <div className="personalization-card-title" style={{ marginBottom: 8 }}>
                Arquivo local no HD
              </div>
              <div className="meta-table">
                <span className="meta-k">Arquivo</span>
                <span className="meta-v">{movie.entry.name}</span>
                <span className="meta-k">Tamanho</span>
                <span className="meta-v">{formatBytes(movie.entry.size)}</span>
                {vm?.width && vm?.height && (
                  <>
                    <span className="meta-k">Resolução</span>
                    <span className="meta-v">
                      {vm.width}×{vm.height} ({vm.video_codec ?? "—"})
                    </span>
                  </>
                )}
                {vm?.duration_secs && (
                  <>
                    <span className="meta-k">Duração real</span>
                    <span className="meta-v">{formatDuration(vm.duration_secs)}</span>
                  </>
                )}
                {vm?.audio_tracks && vm.audio_tracks.length > 0 && (
                  <>
                    <span className="meta-k">Áudio</span>
                    <span className="meta-v">{vm.audio_tracks.join(" • ")}</span>
                  </>
                )}
                {vm?.subtitle_tracks && vm.subtitle_tracks.length > 0 && (
                  <>
                    <span className="meta-k">Legendas</span>
                    <span className="meta-v">{vm.subtitle_tracks.join(" • ")}</span>
                  </>
                )}
              </div>
            </div>
          )}

          {/* Episódios da Série estilo Stremio */}
          {series && (
            <div className="detail-episodes-section">
              <div className="detail-seasons-bar">
                {series.seasons.map((sn) => (
                  <button
                    key={sn}
                    className={`filter-pill ${activeSeason === sn ? "active" : ""}`}
                    onClick={() => setActiveSeason(sn)}
                  >
                    Temporada {sn}
                  </button>
                ))}
              </div>

              <div className="episode-list">
                {seasonEpisodes.map((ep) => {
                  const epMeta = meta?.episodes.find(
                    (x) => x.season === ep.season && x.episode === ep.episode
                  );
                  return (
                    <div
                      key={ep.entry.path}
                      className={`episode-row ${ep.watched ? "watched" : ""}`}
                      onClick={() =>
                        onPlayFile({
                          entry: ep.entry,
                          itemKey: series.item_key,
                          title: `${series.name} · S${String(ep.season).padStart(2, "0")}E${String(ep.episode).padStart(2, "0")}${epMeta?.name ? ` - ${epMeta.name}` : ""}`,
                          mediaType: "series",
                          season: ep.season,
                          episode: ep.episode,
                        })
                      }
                    >
                      <div className="episode-thumb">
                        {epMeta?.thumbnail_url ? (
                          <img src={epMeta.thumbnail_url} alt="" loading="lazy" />
                        ) : (
                          <ThumbMedia entry={ep.entry} iconSize={24} />
                        )}
                        <div className="episode-play-ov">
                          <Play size={16} fill="currentColor" style={{ marginLeft: 2 }} />
                        </div>
                      </div>

                      <div className="episode-info">
                        <div className="episode-head">
                          <span className="episode-num">
                            S{String(ep.season).padStart(2, "0")}E
                            {String(ep.episode).padStart(2, "0")}
                          </span>
                          <span className="episode-title">
                            {epMeta?.name ?? ep.entry.name}
                          </span>
                          <span className="episode-size">
                            {formatBytes(ep.entry.size)}
                          </span>
                        </div>
                        {epMeta?.overview && (
                          <div className="episode-overview">{epMeta.overview}</div>
                        )}
                      </div>

                      <button
                        className={`icon-btn ${ep.watched ? "active" : ""}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleWatched({
                            path: ep.entry.path,
                            itemKey: series.item_key,
                            title: `${series.name} · S${String(ep.season).padStart(2, "0")}E${String(ep.episode).padStart(2, "0")}`,
                            mediaType: "series",
                            season: ep.season,
                            episode: ep.episode,
                            watched: !ep.watched,
                          });
                        }}
                        title={ep.watched ? "Desmarcar assistido" : "Marcar como assistido"}
                      >
                        <Check size={15} />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Modal de busca/correção manual de IMDb */}
      {fixOpen && (
        <div className="modal-backdrop" onClick={() => setFixOpen(false)}>
          <div className="modal-card small" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <strong style={{ fontSize: 14 }}>Corrigir correspondência IMDb</strong>
              <button className="icon-btn" onClick={() => setFixOpen(false)}>
                <X size={16} />
              </button>
            </div>
            <div className="modal-body" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div style={{ display: "flex", gap: 8 }}>
                <input
                  className="text-input"
                  value={fixQuery}
                  onChange={(e) => setFixQuery(e.target.value)}
                  placeholder="Título ou IMDb ID (ex: tt0141842)"
                  onKeyDown={(e) => {
                    if (e.key === "Enter") handleSearchImdb();
                  }}
                />
                <button className="pill-btn active" onClick={handleSearchImdb}>
                  {fixLoading ? "..." : "Buscar"}
                </button>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: 6, maxHeight: 340, overflowY: "auto" }}>
                {fixResults.map((cand) => (
                  <button
                    key={cand.imdb_id}
                    className="imdb-candidate-row"
                    disabled={refreshing}
                    onClick={() => handleRefresh(cand.imdb_id)}
                  >
                    {cand.poster_url ? (
                      <img src={cand.poster_url} alt="" />
                    ) : (
                      <div className="imdb-cand-placeholder">
                        <Film size={16} />
                      </div>
                    )}
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div style={{ fontWeight: 600, fontSize: 13 }}>{cand.title}</div>
                      <div style={{ fontSize: 11.5, color: "var(--text-dim)" }}>
                        {cand.imdb_id} · {cand.year ?? "—"} · {cand.qid ?? "título"}
                      </div>
                    </div>
                  </button>
                ))}
                {!fixLoading && fixResults.length === 0 && (
                  <div style={{ fontSize: 12, color: "var(--text-dim)", textAlign: "center", padding: 14 }}>
                    Busque por nome ou cole diretamente um ID `tt...`.
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
