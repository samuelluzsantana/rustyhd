import React, { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, ExternalLink, Play, X } from "lucide-react";
import { api, toAssetUrl } from "../api";
import type { FileEntry, ItemDetails, TextPreviewResult } from "../types";
import {
  formatBytes,
  formatDuration,
  getDisplayTitle,
  isTextPreviewable,
} from "../utils";
import { ThumbMedia } from "./ThumbMedia";

interface Props {
  entry: FileEntry;
  hasPrev: boolean;
  hasNext: boolean;
  onPrev: () => void;
  onNext: () => void;
  onClose: () => void;
  onOpen: (entry: FileEntry) => void;
  onRevealExplorer: (path: string) => void;
}

export const QuickLookModal: React.FC<Props> = ({
  entry,
  hasPrev,
  hasNext,
  onPrev,
  onNext,
  onClose,
  onOpen,
  onRevealExplorer,
}) => {
  const [textData, setTextData] = useState<TextPreviewResult | null>(null);
  const [details, setDetails] = useState<ItemDetails | null>(null);

  useEffect(() => {
    setTextData(null);
    setDetails(null);
    let active = true;

    api
      .getItemDetails(entry.path)
      .then((d) => {
        if (active) setDetails(d);
      })
      .catch(() => {});

    if (isTextPreviewable(entry)) {
      api
        .readTextPreview(entry.path)
        .then((t) => {
          if (active) setTextData(t);
        })
        .catch(() => {});
    }

    return () => {
      active = false;
    };
  }, [entry.path]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" || e.key === " ") {
        e.preventDefault();
        onClose();
      } else if (e.key === "ArrowLeft" && hasPrev) {
        onPrev();
      } else if (e.key === "ArrowRight" && hasNext) {
        onNext();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, onPrev, onNext, hasPrev, hasNext]);

  const isHtmlPlayableVideo = ["mp4", "webm", "m4v", "mov"].includes(
    entry.extension.toLowerCase()
  );
  const isVideo =
    entry.category === "movie" ||
    entry.category === "series" ||
    entry.category === "video";
  const isImage = entry.category === "image";
  const vm = details?.video_meta;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div style={{ minWidth: 0 }}>
            <div style={{ fontWeight: 600, fontSize: 14, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
              {getDisplayTitle(entry)}
            </div>
            <div style={{ fontSize: 11.5, color: "var(--text-dim)" }}>
              {entry.name} · {entry.is_dir ? "Pasta" : formatBytes(entry.size)}
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <button className="icon-btn" disabled={!hasPrev} onClick={onPrev} title="Anterior (←)">
              <ChevronLeft size={16} />
            </button>
            <button className="icon-btn" disabled={!hasNext} onClick={onNext} title="Próximo (→)">
              <ChevronRight size={16} />
            </button>
            <button className="pill-btn primary" onClick={() => onOpen(entry)}>
              <Play size={13} />
              <span>{isVideo ? "Reproduzir no Player" : "Abrir"}</span>
            </button>
            <button className="icon-btn" onClick={() => onRevealExplorer(entry.path)} title="Mostrar no Explorer">
              <ExternalLink size={14} />
            </button>
            <button className="icon-btn" onClick={onClose} title="Fechar (Esc)">
              <X size={16} />
            </button>
          </div>
        </div>

        <div className="modal-body">
          <div className="quicklook-stage">
            {isImage && (
              <img
                className="quicklook-img"
                src={toAssetUrl(entry.path)}
                alt={entry.name}
              />
            )}

            {isVideo && isHtmlPlayableVideo && (
              <video
                className="quicklook-video"
                src={toAssetUrl(entry.path)}
                controls
                autoPlay
              />
            )}

            {isVideo && !isHtmlPlayableVideo && (
              <div style={{ width: "100%", maxWidth: 680 }}>
                <div
                  style={{
                    width: "100%",
                    aspectRatio: "16/9",
                    borderRadius: 12,
                    overflow: "hidden",
                    border: "1px solid var(--border)",
                    marginBottom: 14,
                  }}
                >
                  <ThumbMedia entry={entry} iconSize={64} eager />
                </div>
                <div style={{ textAlign: "center", color: "var(--text-muted)", fontSize: 12.5 }}>
                  Prévia de quadro do arquivo <strong>.{entry.extension.toUpperCase()}</strong>. Clique em{" "}
                  <strong>Reproduzir no Player</strong> para assistir com áudio e legendas.
                </div>
              </div>
            )}

            {isVideo && vm && (
              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  gap: 8,
                  justifyContent: "center",
                }}
              >
                {vm.duration_secs && (
                  <span className="meta-badge accent">
                    Duração: {formatDuration(vm.duration_secs)}
                  </span>
                )}
                {vm.width && vm.height && (
                  <span className="meta-badge accent">
                    {vm.width}×{vm.height}
                  </span>
                )}
                {vm.video_codec && (
                  <span className="meta-badge">Vídeo: {vm.video_codec}</span>
                )}
                {vm.audio_tracks.map((a, i) => (
                  <span key={i} className="meta-badge">
                    Áudio: {a}
                  </span>
                ))}
                {vm.subtitle_tracks.map((s, i) => (
                  <span key={i} className="meta-badge">
                    Legenda: {s}
                  </span>
                ))}
              </div>
            )}

            {!isImage && !isVideo && isTextPreviewable(entry) && (
              <pre className="quicklook-code">
                {textData ? textData.content : "Carregando conteúdo..."}
              </pre>
            )}

            {!isImage && !isVideo && !isTextPreviewable(entry) && (
              <div style={{ textAlign: "center", color: "var(--text-muted)" }}>
                <div style={{ marginBottom: 12 }}>
                  <ThumbMedia entry={entry} iconSize={72} />
                </div>
                <div>Visualização direta indisponível para este formato.</div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
