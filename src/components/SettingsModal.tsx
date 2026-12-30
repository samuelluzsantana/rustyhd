import React from "react";
import { Trash2, X } from "lucide-react";
import type { AccentTheme, Preferences, ViewMode } from "../types";

interface Props {
  preferences: Preferences;
  dataDir: string;
  ffmpegAvailable: boolean;
  ffprobeAvailable: boolean;
  onChange: (prefs: Preferences) => void;
  onClearCache: () => void;
  onClose: () => void;
}

const ACCENTS: Array<{ id: AccentTheme; label: string; color: string }> = [
  { id: "violet", label: "Violeta", color: "#b784f6" },
  { id: "rust", label: "Rust", color: "#ff6a1a" },
  { id: "ice", label: "Gelo", color: "#60a5fa" },
];

export const SettingsModal: React.FC<Props> = ({
  preferences,
  dataDir,
  ffmpegAvailable,
  ffprobeAvailable,
  onChange,
  onClearCache,
  onClose,
}) => {
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card small" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <strong style={{ fontSize: 14 }}>Configurações do RustyHD</strong>
          <button className="icon-btn" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        <div className="modal-body">
          <div className="field-row">
            <div>
              <div className="field-title">Cor de destaque</div>
              <div className="field-desc">Estética inspirada no rustyfiles</div>
            </div>
            <div className="accent-swatches">
              {ACCENTS.map((a) => (
                <button
                  key={a.id}
                  className={`accent-btn ${preferences.accent === a.id ? "active" : ""}`}
                  onClick={() => onChange({ ...preferences, accent: a.id })}
                >
                  <span className="tag-dot" style={{ background: a.color }} />
                  {a.label}
                </button>
              ))}
            </div>
          </div>

          <div className="field-row">
            <div>
              <div className="field-title">Opacidade do vidro escuro</div>
              <div className="field-desc">
                {Math.round(preferences.glass_opacity * 100)}%
              </div>
            </div>
            <input
              type="range"
              min={0.55}
              max={0.96}
              step={0.01}
              value={preferences.glass_opacity}
              onChange={(e) =>
                onChange({ ...preferences, glass_opacity: parseFloat(e.target.value) })
              }
              style={{ width: 140, accentColor: "var(--accent)" }}
            />
          </div>

          <div className="field-row">
            <div>
              <div className="field-title">Visualização padrão</div>
              <div className="field-desc">Modo inicial ao abrir pastas</div>
            </div>
            <select
              className="sort-select"
              value={preferences.default_view}
              onChange={(e) =>
                onChange({ ...preferences, default_view: e.target.value as ViewMode })
              }
            >
              <option value="catalog">Catálogo</option>
              <option value="grid">Grade</option>
              <option value="list">Lista</option>
            </select>
          </div>

          <div className="field-row">
            <div>
              <div className="field-title">Mostrar arquivos ocultos e sistema</div>
              <div className="field-desc">Exibe autorun.inf, icone.ico e pastas $</div>
            </div>
            <input
              type="checkbox"
              checked={preferences.show_hidden}
              onChange={(e) =>
                onChange({ ...preferences, show_hidden: e.target.checked })
              }
              style={{ width: 18, height: 18, accentColor: "var(--accent)" }}
            />
          </div>

          <div className="field-row">
            <div>
              <div className="field-title">Miniaturas de vídeo & metadados</div>
              <div className="field-desc">
                ffmpeg: {ffmpegAvailable ? "OK" : "não encontrado"} · ffprobe:{" "}
                {ffprobeAvailable ? "OK" : "não encontrado"}
              </div>
            </div>
            <button className="pill-btn" onClick={onClearCache}>
              <Trash2 size={13} />
              Limpar cache
            </button>
          </div>

          <div style={{ marginTop: 12, fontSize: 11, color: "var(--text-dim)", wordBreak: "break-all" }}>
            Dados portáteis salvos em: {dataDir}
          </div>
        </div>
      </div>
    </div>
  );
};
