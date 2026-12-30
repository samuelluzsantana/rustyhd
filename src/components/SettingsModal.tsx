import React, { useState } from "react";
import { Palette, Play, RotateCcw, Settings, Trash2, Type, X } from "lucide-react";
import type { AeroPresetId, FontFamilyId, Preferences, ThemeColors, ViewMode } from "../types";
import {
  AERO_PRESETS,
  COLOR_FIELDS,
  FONT_OPTIONS,
  WINRUST_THEMES,
  getFontOption,
  getThemePreset,
  normalizeAeroPreset,
  resolveTheme,
} from "../themes";
import { GeistBadge, GeistKbd, GeistSwitch } from "./geist/GeistUI";
import { Ps2Glyph, Ps2Logo, Ps2Rods } from "./ps2/Ps2Visuals";
import { AeroOrbLogo, AeroSettingsIcon } from "./AeroIcons";

interface Props {
  preferences: Preferences;
  dataDir: string;
  ffmpegAvailable: boolean;
  ffprobeAvailable: boolean;
  onChange: (prefs: Preferences) => void;
  onClearCache: () => void;
  onReplayPs2Intro?: () => void;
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
  onReplayPs2Intro,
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
  const isPs2 = resolved.styleKind === "ps2";
  const isAero = resolved.styleKind === "frutiger-aero";
  const activeAeroPreset: AeroPresetId = normalizeAeroPreset(preferences.aero_preset);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal-card settings-winrust"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            {isPs2 ? (
              <>
                <Ps2Logo variant="compact" />
                <strong style={{ fontSize: 14 }}>Configuração do Sistema</strong>
              </>
            ) : isAero ? (
              <>
                <AeroOrbLogo size={19} />
                <strong className="aero-title-text" style={{ fontSize: 14 }}>
                  Personalização &amp; Aparência Aero
                </strong>
              </>
            ) : (
              <>
                <Palette size={16} color="var(--accent)" />
                <strong style={{ fontSize: 14 }}>Configurações &amp; Temas</strong>
              </>
            )}
          </div>
          <button className="icon-btn" onClick={onClose} title="Fechar (Esc)">
            <X size={16} />
          </button>
        </div>

        <div className="settings-layout">
          <nav className="settings-nav">
            <div className="settings-nav-header">
              {isPs2 ? (
                <div style={{ minWidth: 0, display: "flex", flexDirection: "column", gap: 3 }}>
                  <Ps2Logo variant="compact" />
                  <div style={{ fontSize: 10, color: "var(--ps2-ink-2)", letterSpacing: "0.08em" }}>
                    OSDSYS 2.00 · {resolved.preset.name}
                  </div>
                </div>
              ) : (
                <>
                  <div
                    className="settings-brand-badge"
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
                    {isAero ? <AeroSettingsIcon size={20} /> : <Settings size={16} />}
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: 12.5, fontWeight: 700, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                      RustyHD
                    </div>
                    <div style={{ fontSize: 10.5, color: "var(--text-dim)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                      {resolved.preset.name}
                    </div>
                  </div>
                </>
              )}
            </div>

            <button
              className={`settings-nav-btn ${activeTab === "personalization" ? "active" : ""}`}
              onClick={() => setActiveTab("personalization")}
            >
              <Palette
                size={15}
                color={activeTab === "personalization" && !isAero ? "var(--accent)" : undefined}
              />
              <span>Personalização</span>
            </button>

            <button
              className={`settings-nav-btn ${activeTab === "general" ? "active" : ""}`}
              onClick={() => setActiveTab("general")}
            >
              <Settings
                size={15}
                color={activeTab === "general" && !isAero ? "var(--accent)" : undefined}
              />
              <span>Geral</span>
            </button>
          </nav>

          <div className="settings-content">
            {isPs2 && (
              <Ps2Rods size={240} hue={215} className="ps2-settings-rods" />
            )}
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
                      const isPresetPs2 = preset.id === "ps2";
                      const isPresetAero = preset.id === "frutiger-aero";
                      return (
                        <button
                          key={preset.id}
                          className={`theme-card-btn ${selected ? "selected" : ""}`}
                          onClick={() => handleSelectPreset(preset.id)}
                          title={`Aplicar tema ${preset.name}`}
                        >
                          {isPresetAero ? (
                            <div
                              className="theme-mini-window aero-preview"
                              style={{
                                borderColor: selected ? c.accent : c.line,
                              }}
                            >
                              <div
                                className="aero-mini-bubble"
                                style={{ width: 20, height: 20, top: 4, right: 6 }}
                              />
                              <div
                                className="aero-mini-bubble"
                                style={{ width: 11, height: 11, bottom: 5, left: 6 }}
                              />
                              <div className="aero-mini-glass">
                                <div className="aero-mini-top" />
                                <div className="aero-mini-bar" />
                              </div>
                            </div>
                          ) : isPresetPs2 ? (
                            <div
                              className="theme-mini-window ps2-preview"
                              style={{
                                borderColor: selected ? c.accent : c.line,
                              }}
                            >
                              <div className="ps2-preview-top">
                                <Ps2Logo variant="mini" />
                              </div>
                              <div className="ps2-preview-bars">
                                <div
                                  className="mini-bar-top"
                                  style={{ background: "#e0e84a", width: "58%" }}
                                />
                                <div
                                  className="mini-bar-mid"
                                  style={{ background: "#4fc3f0", width: "44%", opacity: 1 }}
                                />
                              </div>
                              <div className="mini-dock ps2-preview-dock">
                                <span
                                  className="mini-dot"
                                  style={{ background: "#8197ec" }}
                                />
                                <span
                                  className="mini-dot"
                                  style={{ background: "#e8505e" }}
                                />
                                <span
                                  className="mini-dot"
                                  style={{ background: "#3fc48e" }}
                                />
                                <span
                                  className="mini-dot"
                                  style={{ background: "#ef8ad9" }}
                                />
                              </div>
                            </div>
                          ) : (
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
                          )}
                          <span className="theme-card-label">{preset.name}</span>
                        </button>
                      );
                    })}
                  </div>
                </section>

                {isAero && (
                  <section className="personalization-card aero-config-card">
                    <div className="personalization-card-header">
                      <span
                        className="personalization-card-title"
                        style={{ display: "inline-flex", alignItems: "center", gap: 8 }}
                      >
                        <AeroOrbLogo size={17} />
                        <span>Aparência Frutiger Aero (Windows Aero Glass)</span>
                      </span>
                      <GeistBadge variant="accent">Aero Glass · DWM</GeistBadge>
                    </div>

                    <div className="aero-preset-grid">
                      {AERO_PRESETS.map((preset) => {
                        const presetSelected = activeAeroPreset === preset.id;
                        return (
                          <button
                            key={preset.id}
                            type="button"
                            className={`aero-preset-card ${presetSelected ? "selected" : ""}`}
                            onClick={() =>
                              onChange({
                                ...preferences,
                                aero_preset: preset.id,
                              })
                            }
                          >
                            <div
                              className="aero-preset-preview"
                              style={{
                                background: `linear-gradient(155deg, ${preset.skyTop} 0%, ${preset.skyMid} 52%, ${preset.skyBot} 100%)`,
                              }}
                            >
                              <span className="aero-preset-sheen" />
                              <span
                                className="aero-preset-orb"
                                style={{ width: 22, height: 22, top: 6, right: 8 }}
                              />
                              <span
                                className="aero-preset-orb"
                                style={{ width: 12, height: 12, bottom: 7, left: 8 }}
                              />
                              <div className="aero-preset-miniwin">
                                <div className="aero-preset-miniwin-bar">
                                  <span />
                                  <span />
                                  <span className="close" />
                                </div>
                                <div
                                  className="aero-preset-miniwin-meter"
                                  style={{
                                    background: `linear-gradient(90deg, ${preset.barStart}, ${preset.barMid}, ${preset.barEnd})`,
                                  }}
                                />
                              </div>
                            </div>
                            <div className="aero-preset-name">{preset.name}</div>
                            <div className="aero-preset-desc">{preset.description}</div>
                          </button>
                        );
                      })}
                    </div>

                    <div className="field-row" style={{ padding: "10px 0 2px" }}>
                      <div style={{ minWidth: 0 }}>
                        <div className="field-title">Aurora, reflexos solares e bolhas de vidro</div>
                        <div className="field-desc">
                          Ativa ondas de luz translúcidas, bokeh atmosférico e esferas flutuantes no plano de fundo
                        </div>
                      </div>
                      <GeistSwitch
                        checked={preferences.aero_effects ?? true}
                        ariaLabel="Ativar efeitos atmosféricos Frutiger Aero"
                        onChange={(next) =>
                          onChange({
                            ...preferences,
                            aero_effects: next,
                          })
                        }
                      />
                    </div>
                  </section>
                )}

                {isPs2 && (
                  <section className="personalization-card">
                    <div className="personalization-card-header">
                      <span className="personalization-card-title">
                        Modo PlayStation 2
                      </span>
                      <GeistBadge variant="accent">OSDSYS 2.00</GeistBadge>
                    </div>

                    <div className="field-row" style={{ padding: 0 }}>
                      <div>
                        <div className="field-title">Introdução ao entrar no HD</div>
                        <div className="field-desc">
                          Exibe a animação 3D inspirada no boot do PS2 ao abrir o RustyHD
                        </div>
                      </div>
                      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                        {onReplayPs2Intro && (
                          <button
                            className="pill-btn primary"
                            onClick={onReplayPs2Intro}
                            title="Reproduzir introdução 3D agora"
                          >
                            <Play size={12} fill="currentColor" />
                            <span>Reproduzir intro</span>
                          </button>
                        )}
                        <GeistSwitch
                          checked={preferences.ps2_intro_enabled ?? true}
                          ariaLabel="Introdução PS2 ao entrar no HD"
                          onChange={(next) =>
                            onChange({
                              ...preferences,
                              ps2_intro_enabled: next,
                            })
                          }
                        />
                      </div>
                    </div>
                  </section>
                )}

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
                        Introdução PS2 ao entrar no HD
                      </div>
                      <div className="field-desc">
                        Ativa a tela de inicialização 3D quando o tema PS2 estiver selecionado
                      </div>
                    </div>
                    <GeistSwitch
                      checked={preferences.ps2_intro_enabled ?? true}
                      ariaLabel="Introdução PS2 ao entrar no HD"
                      onChange={(next) =>
                        onChange({
                          ...preferences,
                          ps2_intro_enabled: next,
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
                    <div className="shortcut-row">
                      <span>Barra lateral</span>
                      <GeistKbd keys={["Ctrl", "B"]} />
                    </div>
                    <div className="shortcut-row">
                      <span>Painel de informações</span>
                      <GeistKbd keys={["Ctrl", "I"]} />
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

        {isPs2 && (
          <div className="ps2-modal-hintbar">
            <span className="ps2-hint-btn" style={{ cursor: "default" }}>
              <Ps2Glyph name="cross" size={12} />
              <span>Selecionar</span>
            </span>
            <button className="ps2-hint-btn" onClick={onClose}>
              <Ps2Glyph name="circle" size={12} />
              <span>Fechar</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
