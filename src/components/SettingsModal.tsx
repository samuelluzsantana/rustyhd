import React, { useState } from "react";
import { Palette, RotateCcw, Settings, Trash2, Type, X } from "lucide-react";
import type { FontFamilyId, Preferences, ThemeColors, ViewMode } from "../types";
import {
  COLOR_FIELDS,
  FONT_OPTIONS,
  WINRUST_THEMES,
  getFontOption,
  getThemePreset,
  resolveTheme,
} from "../themes";
import { GeistBadge, GeistKbd, GeistSwitch } from "./geist/GeistUI";

interface Props {
  preferences: Preferences;
  dataDir: string;
  ffmpegAvailable: boolean;
  ffprobeAvailable: boolean;
  onChange: (prefs: Preferences) => void;
  onClearCache: () => void;
  onClose: () => void;
}

type SettingsTab = "personalization" | "general";

export const SettingsModal: React.FC<Props> = ({
  preferences,
  dataDir,
  ffmpegAvailable,
  ffprobeAvailable,
  onChange,
  onClearCache,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<SettingsTab>("personalization");
  const resolved = resolveTheme(
    preferences.theme_id,
    preferences.custom_colors,
    preferences.glass_opacity
  );

  const handleSelectPreset = (themeId: string) => {
    const preset = getThemePreset(themeId);
    onChange({
      ...preferences,
      theme_id: themeId,
      custom_colors: null,
      glass_opacity:
        preset.defaultOpacity !== undefined
          ? preset.defaultOpacity
          : preferences.glass_opacity >= 0.98
            ? 0.82
            : preferences.glass_opacity,
    });
  };

  const handleColorChange = (key: keyof ThemeColors, value: string) => {
    const nextColors: ThemeColors = {
      ...resolved.colors,
      [key]: value,
    };
    onChange({
      ...preferences,
      custom_colors: nextColors,
    });
  };

  const handleResetColors = () => {
    onChange({
      ...preferences,
      custom_colors: null,
    });
  };

  const handleSelectFont = (fontId: FontFamilyId) => {
    onChange({
      ...preferences,
      font_family: fontId,
    });
  };

  const activeFont = getFontOption(preferences.font_family);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal-card settings-winrust"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
            <Palette size={16} color="var(--accent)" />
            <strong style={{ fontSize: 14 }}>Configurações &amp; Temas</strong>
          </div>
          <button className="icon-btn" onClick={onClose} title="Fechar (Esc)">
            <X size={16} />
          </button>
        </div>

        <div className="settings-layout">
          <nav className="settings-nav">
            <div className="settings-nav-header">
              <div
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: "var(--radius-md)",
                  background: "var(--accent-soft)",
                  border: "1px solid var(--accent-border)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  color: "var(--accent)",
                  flexShrink: 0,
                }}
              >
                <Settings size={16} />
              </div>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: 12.5, fontWeight: 600 }}>RustyHD</div>
                <div style={{ fontSize: 10.5, color: "var(--text-dim)" }}>
                  {resolved.preset.name}
                </div>
              </div>
            </div>

            <button
              className={`settings-nav-btn ${activeTab === "personalization" ? "active" : ""}`}
              onClick={() => setActiveTab("personalization")}
            >
              <Palette size={15} color={activeTab === "personalization" ? "var(--accent)" : undefined} />
              <span>Personalização</span>
            </button>

            <button
              className={`settings-nav-btn ${activeTab === "general" ? "active" : ""}`}
              onClick={() => setActiveTab("general")}
            >
              <Settings size={15} color={activeTab === "general" ? "var(--accent)" : undefined} />
              <span>Geral</span>
            </button>
          </nav>

          <div className="settings-content">
            {activeTab === "personalization" ? (
              <>
                <div>
                  <h2 className="settings-page-title">Personalização</h2>
                  <div className="settings-page-sub">
                    Geist Design System • Estilo WinRust • Tipografia • Suas cores
                  </div>
                </div>

                <section className="personalization-card">
                  <div className="personalization-card-header">
                    <span className="personalization-card-title" style={{ display: "inline-flex", alignItems: "center", gap: 7 }}>
                      <Type size={14} color="var(--accent)" />
                      Tipografia (Vercel Geist)
                    </span>
                    <GeistBadge variant="mono">{activeFont.name}</GeistBadge>
                  </div>

                  <div className="font-picker-grid">
                    {FONT_OPTIONS.map((font) => {
                      const selected = activeFont.id === font.id;
                      return (
                        <button
                          key={font.id}
                          className={`font-card ${selected ? "selected" : ""}`}
                          onClick={() => handleSelectFont(font.id)}
                          style={{ fontFamily: font.stack }}
                          title={`Usar fonte ${font.name}`}
                        >
                          <span className="font-card-sample">{font.sample}</span>
                          <div className="font-card-meta">
                            <span className="font-card-name">{font.name}</span>
                            <GeistBadge variant={font.id === "geist" ? "accent" : "subtle"}>
                              {font.tag}
                            </GeistBadge>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </section>

                <section className="personalization-card">
                  <div className="personalization-card-header">
                    <span className="personalization-card-title">
                      Estilo RustyHD (WinRust)
                    </span>
                    <span style={{ fontSize: 11.5, color: "var(--text-dim)" }}>
                      {WINRUST_THEMES.length} temas disponíveis
                    </span>
                  </div>

                  <div className="theme-gallery-grid">
                    {WINRUST_THEMES.map((preset) => {
                      const selected = preferences.theme_id === preset.id;
                      const c = preset.colors;
                      const isWin98 = preset.styleKind === "win98";
                      return (
                        <button
                          key={preset.id}
                          className={`theme-card-btn ${selected ? "selected" : ""}`}
                          onClick={() => handleSelectPreset(preset.id)}
                          title={`Aplicar tema ${preset.name}`}
                        >
                          <div
                            className="theme-mini-window"
                            style={{
                              background: c.bg,
                              borderColor: selected ? c.accent : c.line,
                              borderRadius: isWin98 ? 2 : 9,
                            }}
                          >
                            <div className="mini-bars">
                              <div
                                className="mini-bar-top"
                                style={{ background: c.text }}
                              />
                              <div
                                className="mini-bar-mid"
                                style={{ background: c.dim }}
                              />
                              <div
                                className="mini-bar-panel"
                                style={{ background: c.hover }}
                              />
                            </div>
                            <div
                              className="mini-dock"
                              style={{ background: c.active }}
                            >
                              <span
                                className="mini-dot"
                                style={{ background: c.accent }}
                              />
                              <span
                                className="mini-dot"
                                style={{ background: c.text }}
                              />
                              <span
                                className="mini-dot"
                                style={{ background: c.dim }}
                              />
                            </div>
                          </div>
                          <span className="theme-card-label">{preset.name}</span>
                        </button>
                      );
                    })}
                  </div>
                </section>

                <section className="personalization-card">
                  <div className="personalization-card-header">
                    <span className="personalization-card-title">Suas cores</span>
                    {preferences.custom_colors && (
                      <button className="pill-btn" onClick={handleResetColors}>
                        <RotateCcw size={12} />
                        <span>Restaurar cores do tema</span>
                      </button>
                    )}
                  </div>

                  <div className="colors-circle-row">
                    {COLOR_FIELDS.map((field) => {
                      const hex = resolved.colors[field.key];
                      return (
                        <div key={field.key} className="color-circle-item">
                          <label
                            className="color-circle-wrap"
                            title={`${field.label}: ${hex.toUpperCase()}`}
                          >
                            <span
                              className="color-circle-swatch"
                              style={{ background: hex }}
                            />
                            <input
                              type="color"
                              className="color-circle-input"
                              value={hex}
                              onChange={(e) =>
                                handleColorChange(field.key, e.target.value)
                              }
                            />
                          </label>
                          <span className="color-circle-label">{field.label}</span>
                        </div>
                      );
                    })}
                  </div>
                </section>

                <section className="personalization-card">
                  <div className="field-row" style={{ padding: 0 }}>
                    <div>
                      <div className="field-title">Opacidade do vidro</div>
                      <div className="field-desc">
                        {Math.round(preferences.glass_opacity * 100)}%
                        {resolved.styleKind === "win98"
                          ? " (Windows 98 usa janela sólida)"
                          : ""}
                      </div>
                    </div>
                    <input
                      type="range"
                      min={0.55}
                      max={1}
                      step={0.01}
                      disabled={resolved.styleKind === "win98"}
                      value={preferences.glass_opacity}
                      onChange={(e) =>
                        onChange({
                          ...preferences,
                          glass_opacity: parseFloat(e.target.value),
                        })
                      }
                      style={{ width: 180, accentColor: "var(--accent)" }}
                    />
                  </div>
                </section>
              </>
            ) : (
              <>
                <div>
                  <h2 className="settings-page-title">Geral</h2>
                  <div className="settings-page-sub">
                    Navegação, arquivos ocultos e cache de miniaturas
                  </div>
                </div>

                <section className="personalization-card">
                  <div className="field-row">
                    <div>
                      <div className="field-title">Visualização padrão</div>
                      <div className="field-desc">Modo inicial ao abrir pastas</div>
                    </div>
                    <select
                      className="sort-select"
                      value={preferences.default_view}
                      onChange={(e) =>
                        onChange({
                          ...preferences,
                          default_view: e.target.value as ViewMode,
                        })
                      }
                    >
                      <option value="catalog">Catálogo</option>
                      <option value="grid">Grade</option>
                      <option value="list">Lista</option>
                    </select>
                  </div>

                  <div className="field-row">
                    <div>
                      <div className="field-title">
                        Mostrar arquivos ocultos e sistema
                      </div>
                      <div className="field-desc">
                        Exibe autorun.inf, icone.ico e pastas $
                      </div>
                    </div>
                    <GeistSwitch
                      checked={preferences.show_hidden}
                      ariaLabel="Mostrar arquivos ocultos e sistema"
                      onChange={(next) =>
                        onChange({
                          ...preferences,
                          show_hidden: next,
                        })
                      }
                    />
                  </div>

                  <div className="field-row">
                    <div>
                      <div className="field-title">
                        Miniaturas de vídeo &amp; metadados
                      </div>
                      <div className="field-desc">
                        ffmpeg: {ffmpegAvailable ? "OK" : "não encontrado"} ·
                        ffprobe: {ffprobeAvailable ? "OK" : "não encontrado"}
                      </div>
                    </div>
                    <button className="pill-btn" onClick={onClearCache}>
                      <Trash2 size={13} />
                      <span>Limpar cache</span>
                    </button>
                  </div>
                </section>

                <section className="personalization-card">
                  <div className="personalization-card-header">
                    <span className="personalization-card-title">
                      Atalhos de teclado
                    </span>
                    <GeistBadge variant="subtle">Geist Mono</GeistBadge>
                  </div>
                  <div className="shortcut-grid">
                    <div className="shortcut-row">
                      <span>Quick Look</span>
                      <GeistKbd keys={["Espaço"]} />
                    </div>
                    <div className="shortcut-row">
                      <span>Buscar</span>
                      <GeistKbd keys={["Ctrl", "F"]} />
                    </div>
                    <div className="shortcut-row">
                      <span>Nova aba</span>
                      <GeistKbd keys={["Ctrl", "T"]} />
                    </div>
                    <div className="shortcut-row">
                      <span>Renomear</span>
                      <GeistKbd keys={["F2"]} />
                    </div>
                    <div className="shortcut-row">
                      <span>Modos de visão</span>
                      <GeistKbd keys={["Ctrl", "1/2/3"]} />
                    </div>
                    <div className="shortcut-row">
                      <span>Lixeira</span>
                      <GeistKbd keys={["Del"]} />
                    </div>
                  </div>
                </section>

                <div
                  style={{
                    fontSize: 11,
                    color: "var(--text-dim)",
                    wordBreak: "break-all",
                  }}
                >
                  Dados portáteis salvos em: {dataDir}
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
