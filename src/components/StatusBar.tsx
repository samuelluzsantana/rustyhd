import React from "react";
import { api } from "../api";
import { formatBytes } from "../utils";

const GITHUB_REPO_URL = "https://github.com/samuelluzsantana/rustyhd";

interface Props {
  itemCount: number;
  selectedCount: number;
  selectedBytes: number;
  elapsedMs: number | null;
  statusNote?: string | null;
}

export const StatusBar: React.FC<Props> = ({
  itemCount,
  selectedCount,
  selectedBytes,
  elapsedMs,
  statusNote,
}) => {
  const versionLabel = __GIT_HASH__
    ? `RustyHD v${__APP_VERSION__} · ${__GIT_HASH__}`
    : `RustyHD v${__APP_VERSION__}`;

  return (
    <div className="statusbar">
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <span>
          {itemCount} {itemCount === 1 ? "item" : "itens"}
        </span>
        {selectedCount > 0 && (
          <span>
            • {selectedCount} selecionado{selectedCount > 1 ? "s" : ""}
            {selectedBytes > 0 ? ` · ${formatBytes(selectedBytes)}` : ""}
          </span>
        )}
        {statusNote && <span style={{ color: "var(--accent)" }}>• {statusNote}</span>}
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        {elapsedMs !== null && <span>aberto em {elapsedMs} ms</span>}
        {elapsedMs !== null && <span style={{ opacity: 0.45 }}>•</span>}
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
