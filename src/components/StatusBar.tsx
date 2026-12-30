import React from "react";
import { formatBytes } from "../utils";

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
        <span
          style={{
            fontFamily: "var(--font-mono)",
            fontSize: 10.5,
            opacity: 0.78,
          }}
          title="Versão atual em execução"
        >
          {versionLabel}
        </span>
      </div>
    </div>
  );
};
