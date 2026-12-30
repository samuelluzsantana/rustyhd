import React, { useCallback, useEffect, useRef, useState } from "react";
import useEmblaCarousel from "embla-carousel-react";
import Autoplay from "embla-carousel-autoplay";
import {
  ChevronLeft,
  ChevronRight,
  Dices,
  Info,
  Maximize2,
  Pause,
  Play,
  RefreshCw,
  Star,
} from "lucide-react";
import { toAssetUrl } from "../api";
import type { CinemaMovie, CinemaSeries, MediaMetadata } from "../types";

export type HeroSlideItem =
  | { kind: "movie"; movie: CinemaMovie; meta: MediaMetadata | null }
  | { kind: "series"; series: CinemaSeries; meta: MediaMetadata | null };

interface Props {
  items: HeroSlideItem[];
  bigPicture: boolean;
  syncing: boolean;
  syncProgress: { done: number; total: number } | null;
  onWatch: (item: HeroSlideItem) => void;
  onDetails: (item: HeroSlideItem) => void;
  onSurpriseMe: () => void;
  onEnterBigPicture: () => void;
  onSyncAll: () => void;
}

const AUTOPLAY_DELAY_MS = 5500;

export const HeroCarousel: React.FC<Props> = ({
  items,
  bigPicture,
  syncing,
  syncProgress,
  onWatch,
  onDetails,
  onSurpriseMe,
  onEnterBigPicture,
  onSyncAll,
}) => {
  const autoplayRef = useRef(
    Autoplay({
      delay: AUTOPLAY_DELAY_MS,
      stopOnInteraction: false,
      stopOnMouseEnter: true,
    })
  );

  const [emblaRef, emblaApi] = useEmblaCarousel(
    { loop: items.length > 1, align: "start", duration: 28 },
    items.length > 1 ? [autoplayRef.current] : []
  );

  const [selectedIndex, setSelectedIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(items.length > 1);
  const [timerKey, setTimerKey] = useState(0);

  const onSelect = useCallback(() => {
    if (!emblaApi) return;
    setSelectedIndex(emblaApi.selectedScrollSnap());
  }, [emblaApi]);

  useEffect(() => {
    if (!emblaApi) return;
    onSelect();
    emblaApi.on("select", onSelect);
    emblaApi.on("reInit", onSelect);

    const onTimerSet = () => {
      setIsPlaying(true);
      setTimerKey((k) => k + 1);
    };
    const onTimerStopped = () => {
      setIsPlaying(false);
    };

    emblaApi.on("autoplay:timerset" as never, onTimerSet);
    emblaApi.on("autoplay:timerstopped" as never, onTimerStopped);

    return () => {
      emblaApi.off("select", onSelect);
      emblaApi.off("reInit", onSelect);
      emblaApi.off("autoplay:timerset" as never, onTimerSet);
      emblaApi.off("autoplay:timerstopped" as never, onTimerStopped);
    };
  }, [emblaApi, onSelect]);

  const scrollPrev = useCallback(() => {
    if (!emblaApi) return;
    emblaApi.scrollPrev();
  }, [emblaApi]);

  const scrollNext = useCallback(() => {
    if (!emblaApi) return;
    emblaApi.scrollNext();
  }, [emblaApi]);

  const scrollTo = useCallback(
    (idx: number) => {
      if (!emblaApi) return;
      emblaApi.scrollTo(idx);
    },
    [emblaApi]
  );

  const toggleAutoplay = useCallback(() => {
    const autoplay = emblaApi?.plugins()?.autoplay as
      | { isPlaying: () => boolean; play: () => void; stop: () => void }
      | undefined;
    if (!autoplay) return;
    if (autoplay.isPlaying()) autoplay.stop();
    else autoplay.play();
  }, [emblaApi]);

  if (items.length === 0) return null;

  return (
    <section className={`embla cinema-embla ${bigPicture ? "tv" : ""}`}>
      <div className="embla__viewport" ref={emblaRef}>
        <div className="embla__container">
          {items.map((item) => {
            const key =
              item.kind === "movie" ? item.movie.item_key : item.series.item_key;
            const bg = item.meta?.background_path
              ? toAssetUrl(item.meta.background_path)
              : null;
            const logo = item.meta?.logo_path
              ? toAssetUrl(item.meta.logo_path)
              : null;
            const title =
              item.kind === "movie" ? item.movie.local_title : item.series.name;
            const original = item.meta?.title;

            return (
              <div className="embla__slide" key={key}>
                <div className={`cinema-hero ${bigPicture ? "tv" : ""}`}>
                  {bg && (
                    <img
                      className="cinema-hero-bg"
                      src={bg}
                      alt=""
                      draggable={false}
                    />
                  )}
                  <div className="cinema-hero-vignette" />

                  <div className="cinema-hero-content">
                    <div className="cinema-hero-meta-top">
                      <span className="cinema-type-pill">
                        {item.kind === "series" ? "SÉRIE" : "FILME"}
                      </span>
                      {item.meta?.imdb_rating && (
                        <span className="imdb-pill">
                          <Star size={12} fill="currentColor" />
                          IMDb {item.meta.imdb_rating}
                        </span>
                      )}
                      {(item.meta?.release_info || item.meta?.year) && (
                        <span className="cinema-hero-year">
                          {item.meta.release_info ?? item.meta.year}
                        </span>
                      )}
                      {item.meta?.runtime && (
                        <span className="cinema-hero-year">{item.meta.runtime}</span>
                      )}
                    </div>

                    <div className="cinema-hero-logo-slot">
                      {logo ? (
                        <img
                          className="cinema-hero-logo"
                          src={logo}
                          alt={title}
                          draggable={false}
                        />
                      ) : (
                        <h1 className="cinema-hero-title">{title}</h1>
                      )}
                    </div>

                    <div className="cinema-hero-subtitle">
                      {title}
                      {original &&
                        original.toLowerCase() !== title.toLowerCase() && (
                          <span> · {original}</span>
                        )}
                    </div>

                    <div className="cinema-genre-row">
                      {(item.meta?.genres ?? []).slice(0, 4).map((g) => (
                        <span key={g} className="meta-badge">
                          {g}
                        </span>
                      ))}
                    </div>

                    <p className="cinema-hero-desc">
                      {item.meta?.description ??
                        "Sincronizando sinopse e metadados em português..."}
                    </p>

                    <div className="cinema-hero-actions">
                      <button
                        className="cinema-play-btn"
                        onClick={() => onWatch(item)}
                      >
                        <Play size={16} fill="currentColor" />
                        <span>Assistir</span>
                      </button>

                      <button
                        className="pill-btn primary"
                        style={{ height: 38, padding: "0 16px" }}
                        onClick={() => onDetails(item)}
                      >
                        <Info size={15} />
                        <span>Detalhes</span>
                      </button>

                      <button
                        className="pill-btn"
                        style={{ height: 38, padding: "0 14px" }}
                        onClick={onSurpriseMe}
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
                            onClick={onEnterBigPicture}
                            title="Abrir em tela cheia otimizado para TV (F11)"
                          >
                            <Maximize2 size={14} />
                            <span>Modo TV</span>
                          </button>

                          <button
                            className="pill-btn"
                            style={{ height: 38, padding: "0 14px" }}
                            disabled={syncing}
                            onClick={onSyncAll}
                            title="Atualizar capas, logos PNG e descrições em PT-BR"
                          >
                            <RefreshCw
                              size={14}
                              className={syncing ? "spin-icon" : ""}
                            />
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
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Controles oficiais do Embla Carousel Autoplay */}
      {items.length > 1 && (
        <div className="embla__controls">
          <button
            className="cinema-nav-dot-btn"
            onClick={toggleAutoplay}
            title={isPlaying ? "Pausar reprodução automática" : "Retomar reprodução automática"}
          >
            {isPlaying ? <Pause size={13} /> : <Play size={13} />}
          </button>

          <button
            className="cinema-nav-dot-btn"
            onClick={scrollPrev}
            title="Anterior"
          >
            <ChevronLeft size={16} />
          </button>

          <div className="cinema-dots">
            {items.map((it, idx) => (
              <button
                key={it.kind === "movie" ? it.movie.item_key : it.series.item_key}
                className={`cinema-dot ${idx === selectedIndex ? "active" : ""}`}
                onClick={() => scrollTo(idx)}
                title={`Ir para slide ${idx + 1}`}
              />
            ))}
          </div>

          <button
            className="cinema-nav-dot-btn"
            onClick={scrollNext}
            title="Próximo"
          >
            <ChevronRight size={16} />
          </button>
        </div>
      )}

      {items.length > 1 && isPlaying && (
        <div
          key={`embla-prog-${timerKey}-${selectedIndex}`}
          className="cinema-hero-progress"
          style={{ animationDuration: `${AUTOPLAY_DELAY_MS}ms` }}
        />
      )}
    </section>
  );
};
