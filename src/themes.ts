import type { CSSProperties } from "react";
import type { FontFamilyId, ThemeColors } from "./types";

export type StyleKind =
  | "default"
  | "geist"
  | "terminal"
  | "dock"
  | "tiling"
  | "win98"
  | "aero"
  | "ps2";

export interface FontOption {
  id: FontFamilyId;
  name: string;
  tag: string;
  sample: string;
  stack: string;
}

export const FONT_OPTIONS: FontOption[] = [
  {
    id: "geist",
    name: "Geist",
    tag: "Padrão",
    sample: "Aa 0123",
    stack:
      '"Geist Variable", "Geist", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
  },
  {
    id: "geist-mono",
    name: "Geist Mono",
    tag: "Mono",
    sample: "0xFF 42",
    stack: '"Geist Mono Variable", "Geist Mono", "Cascadia Code", Consolas, monospace',
  },
  {
    id: "segoe",
    name: "Segoe UI",
    tag: "Win 11",
    sample: "Aa 0123",
    stack: '"Segoe UI Variable", "Segoe UI", system-ui, sans-serif',
  },
  {
    id: "system",
    name: "Sistema",
    tag: "Nativa",
    sample: "Aa 0123",
    stack: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
  },
  {
    id: "mono",
    name: "Cascadia",
    tag: "Terminal",
    sample: "fn main()",
    stack: '"Cascadia Code", Consolas, "Courier New", monospace',
  },
];

export function getFontOption(fontId?: string): FontOption {
  return (
    FONT_OPTIONS.find((f) => f.id === fontId) ??
    FONT_OPTIONS[0]
  );
}

export interface ThemePreset {
  id: string;
  name: string;
  isLight: boolean;
  styleKind: StyleKind;
  colors: ThemeColors;
  defaultOpacity?: number;
}

/**
 * Paletas exatas baseadas em HuhDept/WinRust (common/src/style/palette.rs)
 * + RustyFiles (visual dark-glass violeta original do RustyHD).
 */
export const WINRUST_THEMES: ThemePreset[] = [
  {
    id: "normal",
    name: "Normal",
    isLight: false,
    styleKind: "default",
    colors: {
      bg: "#161618",
      line: "#2e2e32",
      hover: "#242428",
      active: "#2c2c31",
      accent: "#0a84ff",
      text: "#f5f5f7",
      dim: "#8e8e93",
    },
  },
  {
    id: "terminal",
    name: "Terminal",
    isLight: false,
    styleKind: "terminal",
    colors: {
      bg: "#080b09",
      line: "#1e3023",
      hover: "#101c14",
      active: "#16261b",
      accent: "#4ade80",
      text: "#cce8d4",
      dim: "#62846c",
    },
  },
  {
    id: "dock",
    name: "Floating dock",
    isLight: false,
    styleKind: "dock",
    colors: {
      bg: "#111219",
      line: "#282a38",
      hover: "#1d1f2a",
      active: "#252836",
      accent: "#7c86ff",
      text: "#f0f1f6",
      dim: "#8a8ea0",
    },
  },
  {
    id: "tiling",
    name: "Tiling",
    isLight: false,
    styleKind: "tiling",
    colors: {
      bg: "#101114",
      line: "#26282e",
      hover: "#1b1d22",
      active: "#23252b",
      accent: "#f5b652",
      text: "#e0e2e7",
      dim: "#787d8a",
    },
  },
  {
    id: "white-road",
    name: "White road",
    isLight: true,
    styleKind: "default",
    colors: {
      bg: "#f7f5f0",
      line: "#e2dccf",
      hover: "#eee9de",
      active: "#e8e1d2",
      accent: "#b08634",
      text: "#1c1a16",
      dim: "#7c7568",
    },
  },
  {
    id: "ruby",
    name: "Ruby",
    isLight: false,
    styleKind: "default",
    colors: {
      bg: "#1a070d",
      line: "#481624",
      hover: "#2e0d18",
      active: "#3c111f",
      accent: "#e83454",
      text: "#fceef1",
      dim: "#b27e8b",
    },
  },
  {
    id: "win98",
    name: "Windows 98",
    isLight: true,
    styleKind: "win98",
    defaultOpacity: 0.99,
    colors: {
      bg: "#c0c0c0",
      line: "#808080",
      hover: "#d4d0c8",
      active: "#a0a0a0",
      accent: "#000080",
      text: "#000000",
      dim: "#404040",
    },
  },
  {
    id: "win7",
    name: "Windows 7",
    isLight: false,
    styleKind: "aero",
    colors: {
      bg: "#263e5c",
      line: "#5c7a9e",
      hover: "#3a5a80",
      active: "#4e739e",
      accent: "#70c8ff",
      text: "#ffffff",
      dim: "#b8c9de",
    },
  },
  {
    id: "win11-light",
    name: "Windows 11 Light",
    isLight: true,
    styleKind: "default",
    colors: {
      bg: "#f3f3f3",
      line: "#e5e5e5",
      hover: "#eaeaea",
      active: "#d6d6d6",
      accent: "#0067c0",
      text: "#1a1a1a",
      dim: "#616161",
    },
  },
  {
    id: "win11-dark",
    name: "Windows 11 Dark",
    isLight: false,
    styleKind: "default",
    colors: {
      bg: "#202020",
      line: "#3b3b3b",
      hover: "#2a2a2a",
      active: "#333333",
      accent: "#60cdff",
      text: "#ffffff",
      dim: "#9d9d9d",
    },
  },
  {
    id: "oxid",
    name: "Oxid",
    isLight: false,
    styleKind: "default",
    colors: {
      bg: "#1e1e20",
      line: "#3e3e42",
      hover: "#323236",
      active: "#404044",
      accent: "#0a84ff",
      text: "#f2f2f7",
      dim: "#98989e",
    },
  },
  {
    id: "sakura",
    name: "Sakura",
    isLight: true,
    styleKind: "default",
    colors: {
      bg: "#fdf0f5",
      line: "#f3cddc",
      hover: "#f9e2ec",
      active: "#f4d4e2",
      accent: "#d63379",
      text: "#3a1828",
      dim: "#8e5c70",
    },
  },
  {
    id: "lagoon",
    name: "Lagoon",
    isLight: false,
    styleKind: "default",
    colors: {
      bg: "#061e22",
      line: "#184a50",
      hover: "#0c3036",
      active: "#123e45",
      accent: "#2dd4bf",
      text: "#e2faf7",
      dim: "#80b0b2",
    },
  },
  {
    id: "rustyfiles",
    name: "RustyFiles",
    isLight: false,
    styleKind: "default",
    colors: {
      bg: "#0a0a0e",
      line: "#272732",
      hover: "#16161e",
      active: "#1e1e2a",
      accent: "#b784f6",
      text: "#f3f3f7",
      dim: "#88889a",
    },
  },
  {
    id: "geist-dark",
    name: "Geist Dark",
    isLight: false,
    styleKind: "geist",
    colors: {
      bg: "#0a0a0a",
      line: "#262626",
      hover: "#171717",
      active: "#222222",
      accent: "#0070f3",
      text: "#ededed",
      dim: "#888888",
    },
  },
  {
    id: "geist-light",
    name: "Geist Light",
    isLight: true,
    styleKind: "geist",
    colors: {
      bg: "#ffffff",
      line: "#eaeaea",
      hover: "#f5f5f5",
      active: "#ebebeb",
      accent: "#0070f3",
      text: "#171717",
      dim: "#666666",
    },
  },
  {
    id: "ps2",
    name: "PS2",
    isLight: false,
    styleKind: "ps2",
    defaultOpacity: 0.99,
    colors: {
      bg: "#131216",
      line: "#38363e",
      hover: "#1d1c21",
      active: "#0243cf",
      accent: "#4fc3f0",
      text: "#ececf0",
      dim: "#a9a9b1",
    },
  },
];

export interface ColorFieldMeta {
  key: keyof ThemeColors;
  label: string;
}

export const COLOR_FIELDS: ColorFieldMeta[] = [
  { key: "bg", label: "Fundo" },
  { key: "line", label: "Linhas" },
  { key: "hover", label: "Hover" },
  { key: "active", label: "Ativo" },
  { key: "accent", label: "Destaque" },
  { key: "text", label: "Texto" },
  { key: "dim", label: "Legendas" },
];

export function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace("#", "").trim();
  if (clean.length === 3) {
    const r = parseInt(clean[0] + clean[0], 16);
    const g = parseInt(clean[1] + clean[1], 16);
    const b = parseInt(clean[2] + clean[2], 16);
    if (!Number.isNaN(r) && !Number.isNaN(g) && !Number.isNaN(b)) return [r, g, b];
  }
  if (clean.length >= 6) {
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    if (!Number.isNaN(r) && !Number.isNaN(g) && !Number.isNaN(b)) return [r, g, b];
  }
  return [22, 22, 24];
}

export function rgba(hex: string, alpha: number): string {
  const [r, g, b] = hexToRgb(hex);
  const clamped = Math.max(0, Math.min(1, alpha));
  return `rgba(${r}, ${g}, ${b}, ${clamped})`;
}

export function isColorLight(hex: string): boolean {
  const [r, g, b] = hexToRgb(hex);
  return 0.299 * r + 0.587 * g + 0.114 * b > 140;
}

function darkenOrLighten(hex: string, delta: number): string {
  const [r, g, b] = hexToRgb(hex);
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  const nr = clamp(r + delta);
  const ng = clamp(g + delta);
  const nb = clamp(b + delta);
  return `#${nr.toString(16).padStart(2, "0")}${ng.toString(16).padStart(2, "0")}${nb.toString(16).padStart(2, "0")}`;
}

export function getThemePreset(themeId: string): ThemePreset {
  return (
    WINRUST_THEMES.find((t) => t.id === themeId) ??
    WINRUST_THEMES.find((t) => t.id === "normal")!
  );
}

export interface ResolvedTheme {
  preset: ThemePreset;
  colors: ThemeColors;
  isLight: boolean;
  styleKind: StyleKind;
  backdropRgba: [number, number, number, number];
}

export function resolveTheme(
  themeId: string,
  customColors: ThemeColors | null | undefined,
  glassOpacity: number
): ResolvedTheme {
  const preset = getThemePreset(themeId);
  const colors = customColors ? { ...preset.colors, ...customColors } : preset.colors;
  const isLight = isColorLight(colors.bg);
  const effectiveOpacity =
    preset.styleKind === "win98" ? 0.99 : Math.max(0.55, Math.min(1, glassOpacity));
  const [r, g, b] = hexToRgb(colors.bg);
  const a = Math.round(effectiveOpacity * 255);
  return {
    preset,
    colors,
    isLight,
    styleKind: preset.styleKind,
    backdropRgba: [r, g, b, a],
  };
}

export function computeThemeCssVars(
  themeId: string,
  customColors: ThemeColors | null | undefined,
  glassOpacity: number,
  fontFamily?: FontFamilyId | string
): CSSProperties {
  const { preset, colors, isLight, styleKind } = resolveTheme(
    themeId,
    customColors,
    glassOpacity
  );
  const effectiveOpacity =
    styleKind === "win98" ? 0.99 : Math.max(0.55, Math.min(1, glassOpacity));

  const radii =
    styleKind === "win98"
      ? { sm: "0px", md: "0px", lg: "0px", pill: "0px", shell: "0px" }
      : styleKind === "ps2"
        ? { sm: "2px", md: "3px", lg: "4px", pill: "2px", shell: "4px" }
        : styleKind === "terminal" || styleKind === "tiling"
          ? { sm: "3px", md: "4px", lg: "6px", pill: "4px", shell: "6px" }
          : styleKind === "geist"
            ? { sm: "5px", md: "6px", lg: "8px", pill: "999px", shell: "10px" }
            : styleKind === "dock"
              ? { sm: "8px", md: "12px", lg: "16px", pill: "999px", shell: "14px" }
              : { sm: "6px", md: "9px", lg: "12px", pill: "999px", shell: "10px" };

  const selectedFont = getFontOption(fontFamily);
  const fontMono =
    '"Geist Mono Variable", "Geist Mono", "Cascadia Code", Consolas, monospace';
  const fontUi =
    styleKind === "ps2"
      ? '"Helvetica Neue", Helvetica, Arimo, Arial, "Segoe UI", sans-serif'
      : selectedFont.stack;

  const accentIsLight = isColorLight(colors.accent);
  const accentStrong = darkenOrLighten(colors.accent, accentIsLight ? -24 : -18);
  const textMuted = isLight ? rgba(colors.text, 0.78) : rgba(colors.text, 0.76);
  const surfaceAlpha = styleKind === "win98" ? 0.85 : isLight ? 0.55 : 0.42;
  const panelAlpha = styleKind === "win98" ? 0.96 : isLight ? 0.62 : 0.48;

  const vars: Record<string, string> = {
    "--glass-opacity": String(effectiveOpacity),
    "--pal-bg": colors.bg,
    "--pal-line": colors.line,
    "--pal-hover": colors.hover,
    "--pal-active": colors.active,
    "--pal-accent": colors.accent,
    "--pal-text": colors.text,
    "--pal-dim": colors.dim,

    "--bg-shell": rgba(colors.bg, effectiveOpacity),
    "--bg-panel": rgba(colors.bg, panelAlpha),
    "--bg-surface": rgba(colors.hover, surfaceAlpha),
    "--bg-surface-hover": rgba(colors.hover, Math.min(1, surfaceAlpha + 0.36)),
    "--bg-surface-active": rgba(colors.active, Math.min(1, surfaceAlpha + 0.48)),
    "--bg-modal": rgba(colors.bg, 0.96),
    "--bg-input": isLight ? rgba("#ffffff", 0.72) : rgba(darkenOrLighten(colors.bg, -6), 0.72),
    "--bg-overlay": isLight ? rgba("#101014", 0.38) : rgba("#000000", 0.64),
    "--bg-header-sticky": rgba(colors.bg, 0.92),
    "--bg-badge": isLight ? rgba("#000000", 0.08) : rgba("#000000", 0.68),
    "--bg-badge-text": isLight ? colors.text : "#f5f5f7",
    "--bg-sheen": isLight ? rgba("#ffffff", 0.42) : rgba("#ffffff", 0.045),
    "--bg-sheen-soft": isLight ? rgba("#ffffff", 0.24) : rgba("#ffffff", 0.025),
    "--bg-code": isLight ? rgba("#000000", 0.06) : rgba("#000000", 0.42),

    "--border": rgba(colors.line, isLight ? 0.85 : 0.72),
    "--border-strong": rgba(colors.line, 1),
    "--border-subtle": rgba(colors.line, isLight ? 0.5 : 0.48),

    "--accent": colors.accent,
    "--accent-strong": accentStrong,
    "--accent-soft": rgba(colors.accent, isLight ? 0.16 : 0.2),
    "--accent-border": rgba(colors.accent, isLight ? 0.55 : 0.56),
    "--accent-glow": rgba(colors.accent, isLight ? 0.14 : 0.2),
    "--accent-fg": accentIsLight ? "#0b0b10" : "#ffffff",

    "--text": colors.text,
    "--text-muted": textMuted,
    "--text-dim": colors.dim,

    "--scrollbar-thumb": rgba(colors.dim, 0.4),
    "--scrollbar-thumb-hover": rgba(colors.dim, 0.7),

    "--danger": isLight ? "#dc2626" : "#f87171",
    "--danger-soft": isLight ? rgba("#dc2626", 0.12) : rgba("#f87171", 0.16),

    "--radius-sm": radii.sm,
    "--radius-md": radii.md,
    "--radius-lg": radii.lg,
    "--radius-pill": radii.pill,
    "--radius-shell": radii.shell,
    "--font-ui": fontUi,
    "--font-mono": fontMono,
    "--option-bg": preset.isLight ? colors.bg : darkenOrLighten(colors.bg, 4),

    /* Geist Design System semantic tokens (--ds-*) */
    "--ds-background-100": rgba(colors.bg, isLight ? 0.92 : 0.72),
    "--ds-background-200": rgba(colors.hover, isLight ? 0.65 : 0.42),
    "--ds-gray-100": rgba(colors.hover, isLight ? 0.8 : 0.55),
    "--ds-gray-200": rgba(colors.active, isLight ? 0.9 : 0.65),
    "--ds-gray-400": rgba(colors.line, isLight ? 0.9 : 0.78),
    "--ds-gray-700": rgba(colors.dim, 0.55),
    "--ds-gray-900": textMuted,
    "--ds-gray-1000": colors.text,
    "--ds-shadow-border": isLight
      ? "0 0 0 1px rgba(0, 0, 0, 0.06)"
      : "0 0 0 1px rgba(255, 255, 255, 0.05)",
    "--ds-focus-ring": rgba(colors.accent, 0.6),
  };

  return vars as CSSProperties;
}
