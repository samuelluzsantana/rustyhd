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
      <div>{elapsedMs !== null ? `aberto em ${elapsedMs} ms` : ""}</div>
    </div>
  );
};
