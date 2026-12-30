import React, { useEffect, useState } from "react";
import {
  Check,
  ExternalLink,
  Eye,
  Hash,
  Play,
  Copy,
} from "lucide-react";
import { api } from "../api";
import type { FileEntry, HashResult, ItemDetails } from "../types";
import { TAG_DEFS } from "../types";
import {
  formatBytes,
  formatDate,
  formatDuration,
  getDisplayTitle,
  getTypeLabel,
} from "../utils";
import { ThumbMedia } from "./ThumbMedia";
import { Ps2Cube, Ps2Glyph } from "./ps2/Ps2Visuals";
import { AeroDriveIcon } from "./AeroIcons";

interface Props {
  entry: FileEntry | null;
  isPs2?: boolean;
  isAero?: boolean;
  tags: string[];
  folderSize?: number;
  calculatingSize: boolean;
  onToggleTag: (path: string, tagId: string) => void;
  onOpen: (entry: FileEntry) => void;
  onQuickLook: (entry: FileEntry) => void;
  onRevealExplorer: (path: string) => void;
  onCalculateFolderSize: (path: string) => void;
  onToast: (msg: string) => void;
}

export const InspectorPane: React.FC<Props> = ({
  entry,
  isPs2 = false,
  isAero = false,
  tags,
  folderSize,
  calculatingSize,
  onToggleTag,
  onOpen,
  onQuickLook,
  onRevealExplorer,
  onCalculateFolderSize,
  onToast,
}) => {
  const [details, setDetails] = useState<ItemDetails | null>(null);
  const [hashes, setHashes] = useState<HashResult | null>(null);
  const [hashing, setHashing] = useState(false);

  useEffect(() => {
    setDetails(null);
    setHashes(null);
    if (!entry) return;
    let active = true;
    api
      .getItemDetails(entry.path)
      .then((d) => {
        if (active) setDetails(d);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [entry?.path]);

  if (!entry) {
    return (
      <aside className="inspector">
        <div
          className={`empty-state ${isPs2 ? "ps2-inspector-empty" : ""}`}
          style={{ minHeight: 220 }}
        >
          {isPs2 ? (
            <>
              <Ps2Cube size={54} spin />
              <div className="ps2-inspector-empty__title">Informações</div>
              <div style={{ fontSize: 12, color: "var(--ps2-ink-2)" }}>
                Selecione um arquivo ou pasta no Memory Card para ver os detalhes.
              </div>
            </>
          ) : isAero ? (
            <>
              <AeroDriveIcon size={54} />
              <div style={{ fontSize: 13, fontWeight: 700, color: "var(--ink-strong)" }}>
                Visualização Rápida
              </div>
              <div style={{ fontSize: 12 }}>
                Selecione um arquivo ou pasta para ver detalhes, prévia e marcadores.
              </div>
            </>
          ) : (
            <>
              <Eye size={28} />
              <div style={{ fontSize: 12 }}>
                Selecione um arquivo ou pasta para ver os detalhes, tags e miniaturas.
              </div>
            </>
          )}
        </div>
      </aside>
    );
  }

  const handleHash = async () => {
    setHashing(true);
    try {
      const res = await api.calculateHashes(entry.path);
      setHashes(res);
    } catch (e) {
      onToast(`Erro ao calcular hash: ${String(e)}`);
    } finally {
      setHashing(false);
    }
  };

  const copyText = (text: string, label: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    onToast(`${label} copiado!`);
  };

  const vm = details?.video_meta;
  const imgDim = details?.image_dimensions;
  const isVideo =
    entry.category === "movie" ||
    entry.category === "series" ||
    entry.category === "video";

  return (
    <aside className="inspector">
      <div
        className="inspector-preview"
        onClick={() => onQuickLook(entry)}
        title="Clique para abrir Quick Look (Espaço)"
      >
        <ThumbMedia entry={entry} iconSize={46} eager isAero={isAero} />
      </div>

      <div>
        <h3 className="inspector-name">{getDisplayTitle(entry)}</h3>
        <div className="inspector-badges">
          <span className="meta-badge">{getTypeLabel(entry)}</span>
          {entry.parsed_year && (
            <span className="meta-badge accent">{entry.parsed_year}</span>
          )}
          {vm?.width && vm?.height && (
            <span className="meta-badge accent">
              {vm.width}×{vm.height}
            </span>
          )}
          {imgDim && (
            <span className="meta-badge accent">
              {imgDim[0]}×{imgDim[1]}
            </span>
          )}
        </div>
      </div>

      <div className="meta-table">
        <span className="meta-k">Tamanho</span>
        <span className="meta-v">
          {entry.is_dir ? (
            folderSize !== undefined ? (
              formatBytes(folderSize)
            ) : (
              <button
                className="calc-size-link"
                style={{ padding: 0 }}
                disabled={calculatingSize}
                onClick={() => onCalculateFolderSize(entry.path)}
              >
                {calculatingSize ? "Calculando..." : "Calcular tamanho"}
              </button>
            )
          ) : (
            `${formatBytes(entry.size)} (${entry.size.toLocaleString("pt-BR")} B)`
          )}
        </span>

        {entry.is_dir && details?.folder_direct_items !== null && details?.folder_direct_items !== undefined && (
          <>
            <span className="meta-k">Conteúdo</span>
            <span className="meta-v">{details.folder_direct_items} itens diretos</span>
          </>
        )}

        {vm?.duration_secs && (
          <>
            <span className="meta-k">Duração</span>
            <span className="meta-v">{formatDuration(vm.duration_secs)}</span>
          </>
        )}

        {vm?.video_codec && (
          <>
            <span className="meta-k">Codec vídeo</span>
            <span className="meta-v">{vm.video_codec}</span>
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

        <span className="meta-k">Modificado</span>
        <span className="meta-v">{formatDate(entry.modified_ms)}</span>

        <span className="meta-k">Criado</span>
        <span className="meta-v">{formatDate(entry.created_ms)}</span>

        <span className="meta-k">Localização</span>
        <span className="meta-v">{entry.path}</span>
      </div>

      <div>
        <div className="meta-k" style={{ marginBottom: 7, fontSize: 11.5 }}>
          Tags
        </div>
        <div className="tag-picker">
          {TAG_DEFS.map((td) => {
            const active = tags.includes(td.id);
            return (
              <button
                key={td.id}
                className={`tag-swatch ${active ? "active" : ""}`}
                style={{ background: td.color }}
                onClick={() => onToggleTag(entry.path, td.id)}
                title={`${active ? "Remover" : "Adicionar"} tag ${td.label}`}
              >
                {active && <Check size={11} color="#0b0b10" strokeWidth={3} />}
              </button>
            );
          })}
        </div>
      </div>

      <div className="inspector-actions">
        <button className="action-btn primary" onClick={() => onOpen(entry)}>
          {isPs2 ? <Ps2Glyph name="cross" size={13} /> : <Play size={14} />}
          <span>{isVideo ? "Reproduzir no Player" : entry.is_dir ? "Abrir pasta" : "Abrir arquivo"}</span>
        </button>

        <button className="action-btn" onClick={() => onQuickLook(entry)}>
          {isPs2 ? <Ps2Glyph name="square" size={13} /> : <Eye size={14} />}
          <span>Quick Look (Espaço)</span>
        </button>

        <button className="action-btn" onClick={() => onRevealExplorer(entry.path)}>
          {isPs2 ? <Ps2Glyph name="triangle" size={13} /> : <ExternalLink size={14} />}
          <span>Mostrar no Explorer</span>
        </button>

        {!entry.is_dir && (
          <button
            className="action-btn"
            disabled={hashing}
            onClick={handleHash}
          >
            <Hash size={14} />
            <span>
              {hashing ? "Calculando hashes..." : "Calcular hash (MD5, SHA-256)"}
            </span>
          </button>
        )}

        {hashes && (
          <div className="hash-box">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ color: "var(--text-dim)" }}>MD5 ({hashes.elapsed_ms} ms)</span>
              <button onClick={() => copyText(hashes.md5, "MD5")} title="Copiar MD5">
                <Copy size={11} />
              </button>
            </div>
            <div style={{ wordBreak: "break-all" }}>{hashes.md5}</div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 4 }}>
              <span style={{ color: "var(--text-dim)" }}>SHA-256</span>
              <button onClick={() => copyText(hashes.sha256, "SHA-256")} title="Copiar SHA-256">
                <Copy size={11} />
              </button>
            </div>
            <div style={{ wordBreak: "break-all" }}>{hashes.sha256}</div>
          </div>
        )}
      </div>
    </aside>
  );
};
