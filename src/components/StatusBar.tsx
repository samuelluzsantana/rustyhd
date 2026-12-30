import React from "react";
import { api } from "../api";
import type { DriveInfo } from "../types";
import { formatBytes } from "../utils";
import { Ps2Glyph } from "./ps2/Ps2Visuals";

const GITHUB_REPO_URL = "https://github.com/samuelluzsantana/rustyhd";

interface Props {
  isPs2?: boolean;
  isAero?: boolean;
  currentDrive?: DriveInfo | null;
  canBack?: boolean;
  hasSelection?: boolean;
  onBack?: () => void;
  onOpenSelected?: () => void;
  onQuickLookSelected?: () => void;
  onOpenSettings?: () => void;
  itemCount: number;
  selectedCount: number;
  selectedBytes: number;
  elapsedMs: number | null;
  statusNote?: string | null;
}

export const StatusBar: React.FC<Props> = ({
  isPs2 = false,
  isAero = false,
  currentDrive,
  canBack = false,
  hasSelection = false,
  onBack,
  onOpenSelected,
  onQuickLookSelected,
  onOpenSettings,
  itemCount,
  selectedCount,
  selectedBytes,
  elapsedMs,
  statusNote,
}) => {
  const versionLabel = __GIT_HASH__
    ? `RustyHD v${__APP_VERSION__} · ${__GIT_HASH__}`
    : `RustyHD v${__APP_VERSION__}`;

  if (isPs2) {
    return (
      <div className="statusbar">
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <button
            className="ps2-hint-btn"
            disabled={!hasSelection}
            onClick={onOpenSelected}
          >
            <Ps2Glyph name="cross" size={12} />
            <span>Abrir</span>
          </button>
          <button
            className="ps2-hint-btn"
            disabled={!canBack}
            onClick={onBack}
          >
            <Ps2Glyph name="circle" size={12} />
            <span>Voltar</span>
          </button>
          <button
            className="ps2-hint-btn"
            disabled={!hasSelection}
            onClick={onQuickLookSelected}
          >
            <Ps2Glyph name="square" size={11} />
            <span>Quick Look</span>
          </button>
          <button className="ps2-hint-btn" onClick={onOpenSettings}>
            <Ps2Glyph name="triangle" size={12} />
            <span>Sistema</span>
          </button>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 11 }}>
          <span>
            {itemCount} {itemCount === 1 ? "item" : "itens"}
          </span>
          {selectedCount > 0 && (
            <span style={{ color: "var(--ps2-ink-title)" }}>
              · {selectedCount} sel.
              {selectedBytes > 0 ? ` (${formatBytes(selectedBytes)})` : ""}
            </span>
          )}
          {statusNote && (
            <span style={{ color: "var(--ps2-ink-focus)" }}>· {statusNote}</span>
          )}
          {elapsedMs !== null && (
            <span style={{ color: "var(--ps2-ink-2)" }}>· {elapsedMs} ms</span>
          )}
          <button
            className="status-version-btn"
            onClick={() => api.openItem(GITHUB_REPO_URL).catch(() => {})}
            title="Abrir projeto no GitHub (samuelluzsantana/rustyhd)"
            style={{ color: "var(--ps2-ink-2)", opacity: 0.85 }}
          >
            · OSDSYS 2.00 · {versionLabel}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="statusbar">
      <div className="statusbar-left">
        <span>
          {itemCount} {itemCount === 1 ? "item" : "itens"}
        </span>
        {selectedCount > 0 && (
          <span>
            • {selectedCount} selecionado{selectedCount > 1 ? "s" : ""}
            {selectedBytes > 0 ? ` · ${formatBytes(selectedBytes)}` : ""}
          </span>
        )}
        {statusNote && (
          <span className="statusbar-note" style={{ color: "var(--accent)" }}>
            • {statusNote}
          </span>
        )}
      </div>
      <div className="statusbar-right">
        {isAero && currentDrive && currentDrive.total_bytes > 0 && (
          <div
            className="aero-status-storage"
            title={`${formatBytes(currentDrive.used_bytes)} usados de ${formatBytes(currentDrive.total_bytes)}`}
          >
            <span className="aero-status-storage-label">
              {formatBytes(currentDrive.available_bytes)} livres de{" "}
              {formatBytes(currentDrive.total_bytes)}
            </span>
            <div
              role="progressbar"
              aria-valuenow={Math.min(
                100,
                Math.round((currentDrive.used_bytes / currentDrive.total_bytes) * 100)
              )}
              aria-valuemin={0}
              aria-valuemax={100}
              className="aero-storage-track status"
            >
              <div
                className="aero-storage-fill"
                style={{
                  width: `${Math.min(
                    100,
                    Math.round((currentDrive.used_bytes / currentDrive.total_bytes) * 100)
                  )}%`,
                }}
              />
            </div>
          </div>
        )}
        {elapsedMs !== null && <span className="statusbar-elapsed">aberto em {elapsedMs} ms</span>}
        {elapsedMs !== null && <span className="statusbar-dot" style={{ opacity: 0.45 }}>•</span>}
        <button
          className="status-version-btn"
          onClick={() => api.openItem(GITHUB_REPO_URL).catch(() => {})}
          title="Abrir projeto no GitHub (samuelluzsantana/rustyhd)"
        >
          {versionLabel}
        </button>
      </div>
    </div>
  );
};
