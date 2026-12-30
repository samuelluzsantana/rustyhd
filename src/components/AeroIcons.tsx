import React, { useId } from "react";

export type AeroFolderVariant =
  | "default"
  | "media"
  | "series"
  | "photos"
  | "music"
  | "code"
  | "games"
  | "docs";

interface IconProps {
  size?: number;
  className?: string;
}

export function detectFolderVariant(name?: string): AeroFolderVariant {
  if (!name) return "default";
  const lower = name.toLowerCase();
  if (lower.includes("film") || lower.includes("movie") || lower.includes("cinema") || lower.includes("vídeo") || lower.includes("video")) {
    return "media";
  }
  if (lower.includes("seri") || lower.includes("série") || lower.includes("tv") || lower.includes("anime")) {
    return "series";
  }
  if (lower.includes("foto") || lower.includes("imag") || lower.includes("picture") || lower.includes("wallpap")) {
    return "photos";
  }
  if (lower.includes("músic") || lower.includes("music") || lower.includes("audio") || lower.includes("áudio") || lower.includes("ost")) {
    return "music";
  }
  if (lower.includes("jogo") || lower.includes("game") || lower.includes("ps2") || lower.includes("iso") || lower.includes("rom")) {
    return "games";
  }
  if (lower.includes("tool") || lower.includes("projet") || lower.includes("dev") || lower.includes("code") || lower.includes("src")) {
    return "code";
  }
  if (lower.includes("doc") || lower.includes("livro") || lower.includes("pdf") || lower.includes("ebook") || lower.includes("download")) {
    return "docs";
  }
  return "default";
}

const FOLDER_PALETTES: Record<AeroFolderVariant, [string, string, string]> = {
  default: ["#ffea85", "#ffb72b", "#c97400"],
  media: ["#8cf2ff", "#19b5f6", "#0064bd"],
  series: ["#a8d8ff", "#388bff", "#1449b8"],
  photos: ["#90f8d8", "#18c996", "#087f5b"],
  music: ["#85f7ec", "#0dc2b5", "#067575"],
  code: ["#b8e4ff", "#409bff", "#1a53bd"],
  games: ["#96ffad", "#22d46a", "#0b803d"],
  docs: ["#ffe099", "#f5a524", "#b46000"],
};

export const AeroOrbLogo: React.FC<IconProps> = ({ size = 22, className }) => {
  const uid = useId().replace(/:/g, "");
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      className={className}
      aria-hidden="true"
      style={{ flexShrink: 0, filter: "drop-shadow(0 2px 4px rgba(0, 62, 118, 0.35))" }}
    >
      <defs>
        <radialGradient id={`${uid}_base`} cx="50%" cy="68%" r="62%">
          <stop offset="0%" stopColor="#72ffbd" />
          <stop offset="46%" stopColor="#12b7ff" />
          <stop offset="86%" stopColor="#0055b8" />
          <stop offset="100%" stopColor="#00367a" />
        </radialGradient>
        <linearGradient id={`${uid}_gloss`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.95" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0.12" />
        </linearGradient>
      </defs>
      <circle cx="32" cy="32" r="28" fill={`url(#${uid}_base)`} stroke="rgba(255,255,255,0.88)" strokeWidth="2.5" />
      <ellipse cx="32" cy="19" rx="19" ry="11" fill={`url(#${uid}_gloss)`} />
      <rect x="19" y="26" width="11" height="9" rx="2.5" fill="#ffffff" opacity="0.92" />
      <rect x="33" y="26" width="11" height="9" rx="2.5" fill="#b8f9ff" opacity="0.9" />
      <rect x="19" y="38" width="11" height="9" rx="2.5" fill="#95ffca" opacity="0.9" />
      <rect x="33" y="38" width="11" height="9" rx="2.5" fill="#ffffff" opacity="0.88" />
    </svg>
  );
};

export const AeroDriveIcon: React.FC<IconProps> = ({ size = 24, className }) => {
  const uid = useId().replace(/:/g, "");
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      className={className}
      aria-hidden="true"
      style={{ flexShrink: 0, filter: "drop-shadow(0 3px 5px rgba(0, 52, 102, 0.28))" }}
    >
      <defs>
        <linearGradient id={`${uid}_top`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#f2fbff" />
          <stop offset="55%" stopColor="#b9e4ff" />
          <stop offset="100%" stopColor="#65b8f0" />
        </linearGradient>
        <linearGradient id={`${uid}_front`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#5cc8ff" />
          <stop offset="48%" stopColor="#148be0" />
          <stop offset="100%" stopColor="#00559e" />
        </linearGradient>
      </defs>
      <path d="M12 18h40l6 17H6l6-17z" fill={`url(#${uid}_top)`} stroke="#0a5a96" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M15 21h34l3 9H12l3-9z" fill="rgba(255,255,255,0.62)" />
      <rect x="6" y="34" width="52" height="16" rx="4.5" fill={`url(#${uid}_front)`} stroke="#074475" strokeWidth="1.8" />
      <rect x="9" y="36" width="46" height="5" rx="2" fill="rgba(255,255,255,0.45)" />
      <rect x="12" y="42.5" width="25" height="4" rx="2" fill="rgba(0, 42, 82, 0.38)" />
      <rect x="12.5" y="43" width="14" height="3" rx="1.5" fill="#4dff9f" />
      <circle cx="48" cy="44.5" r="3.2" fill="#59ff9a" stroke="#0b7a34" strokeWidth="1.1" />
    </svg>
  );
};

export const AeroFolderIcon: React.FC<IconProps & { variant?: AeroFolderVariant }> = ({
  size = 24,
  variant = "default",
  className,
}) => {
  const uid = useId().replace(/:/g, "");
  const [c1, c2, c3] = FOLDER_PALETTES[variant];
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      className={className}
      aria-hidden="true"
      style={{ flexShrink: 0, filter: "drop-shadow(0 3px 5px rgba(0, 50, 96, 0.24))" }}
    >
      <defs>
        <linearGradient id={`${uid}_back`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={c1} />
          <stop offset="100%" stopColor={c2} />
        </linearGradient>
        <linearGradient id={`${uid}_front`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={c1} />
          <stop offset="46%" stopColor={c2} />
          <stop offset="100%" stopColor={c3} />
        </linearGradient>
      </defs>
      <path
        d="M6 16a5 5 0 0 1 5-5h14l5 6h23a5 5 0 0 1 5 5v26a6 6 0 0 1-6 6H12a6 6 0 0 1-6-6V16z"
        fill={`url(#${uid}_back)`}
        stroke={c3}
        strokeWidth="1.6"
      />
      <rect x="11" y="18.5" width="42" height="12" rx="2.5" fill="rgba(255,255,255,0.84)" />
      <rect x="14" y="21.5" width="24" height="2.4" rx="1.2" fill="rgba(0,70,130,0.16)" />
      <path
        d="M5 24.5a4 4 0 0 1 4-4h46a4 4 0 0 1 4 4l-3 24.5a5 5 0 0 1-5 5H13a5 5 0 0 1-5-5L5 24.5z"
        fill={`url(#${uid}_front)`}
        stroke={c3}
        strokeWidth="1.5"
      />
      <path d="M8 23h48l-1 10.5c-14 4.2-32 4.2-46 0L8 23z" fill="rgba(255,255,255,0.44)" />
    </svg>
  );
};

export const AeroMovieIcon: React.FC<IconProps> = ({ size = 24, className }) => {
  const uid = useId().replace(/:/g, "");
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      className={className}
      aria-hidden="true"
      style={{ flexShrink: 0, filter: "drop-shadow(0 3px 5px rgba(0, 48, 102, 0.28))" }}
    >
      <defs>
        <linearGradient id={`${uid}_vid`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#8ceeff" />
          <stop offset="48%" stopColor="#1496e8" />
          <stop offset="100%" stopColor="#004d99" />
        </linearGradient>
      </defs>
      <rect x="7" y="10" width="50" height="44" rx="9" fill={`url(#${uid}_vid)`} stroke="#003c75" strokeWidth="1.8" />
      <rect x="11" y="14" width="4" height="5" rx="1" fill="rgba(255,255,255,0.75)" />
      <rect x="11" y="23" width="4" height="5" rx="1" fill="rgba(255,255,255,0.75)" />
      <rect x="11" y="32" width="4" height="5" rx="1" fill="rgba(255,255,255,0.75)" />
      <rect x="11" y="41" width="4" height="5" rx="1" fill="rgba(255,255,255,0.75)" />
      <rect x="49" y="14" width="4" height="5" rx="1" fill="rgba(255,255,255,0.75)" />
      <rect x="49" y="23" width="4" height="5" rx="1" fill="rgba(255,255,255,0.75)" />
      <rect x="49" y="32" width="4" height="5" rx="1" fill="rgba(255,255,255,0.75)" />
      <rect x="49" y="41" width="4" height="5" rx="1" fill="rgba(255,255,255,0.75)" />
      <path d="M11 12.5h42a5 5 0 0 1 2 4v11.5c-14 4-32 4-46 0V16.5a5 5 0 0 1 2-4z" fill="rgba(255,255,255,0.42)" />
      <polygon points="27,22 44,32 27,42" fill="#ffffff" />
    </svg>
  );
};

export const AeroSeriesIcon: React.FC<IconProps> = ({ size = 24, className }) => {
  const uid = useId().replace(/:/g, "");
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      className={className}
      aria-hidden="true"
      style={{ flexShrink: 0, filter: "drop-shadow(0 3px 5px rgba(0, 48, 102, 0.28))" }}
    >
      <defs>
        <linearGradient id={`${uid}_screen`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#99ebff" />
          <stop offset="50%" stopColor="#1e88e5" />
          <stop offset="100%" stopColor="#0d47a1" />
        </linearGradient>
      </defs>
      <rect x="18" y="49" width="28" height="5.5" rx="2.75" fill="#70b8e8" stroke="#0d4d82" strokeWidth="1.5" />
      <rect x="28" y="43" width="8" height="7" fill="#529fd6" stroke="#0d4d82" strokeWidth="1.2" />
      <rect x="6" y="10" width="52" height="34" rx="7" fill="#e8f6ff" stroke="#0d4d82" strokeWidth="1.8" />
      <rect x="10" y="14" width="44" height="26" rx="4" fill={`url(#${uid}_screen)`} />
      <path d="M10 14h44v10c-12 4-32 4-44 0V14z" fill="rgba(255,255,255,0.42)" />
      <polygon points="28,21 41,27 28,33" fill="#ffffff" />
    </svg>
  );
};

export const AeroVideoIcon: React.FC<IconProps> = ({ size = 24, className }) => {
  const uid = useId().replace(/:/g, "");
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      className={className}
      aria-hidden="true"
      style={{ flexShrink: 0, filter: "drop-shadow(0 3px 5px rgba(0, 62, 102, 0.25))" }}
    >
      <defs>
        <linearGradient id={`${uid}_vorb`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#8ff5ff" />
          <stop offset="52%" stopColor="#0ea5e9" />
          <stop offset="100%" stopColor="#0369a1" />
        </linearGradient>
      </defs>
      <circle cx="32" cy="32" r="24" fill={`url(#${uid}_vorb)`} stroke="#075985" strokeWidth="1.8" />
      <ellipse cx="32" cy="19" rx="16" ry="8" fill="rgba(255,255,255,0.52)" />
      <polygon points="26,21 45,32 26,43" fill="#ffffff" />
    </svg>
  );
};

export const AeroImageIcon: React.FC<IconProps> = ({ size = 24, className }) => {
  const uid = useId().replace(/:/g, "");
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      className={className}
      aria-hidden="true"
      style={{ flexShrink: 0, filter: "drop-shadow(0 3px 5px rgba(0, 60, 96, 0.24))" }}
    >
      <defs>
        <linearGradient id={`${uid}_sky`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#70d6ff" />
          <stop offset="100%" stopColor="#1a8fe3" />
        </linearGradient>
        <linearGradient id={`${uid}_hill`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#7ef29d" />
          <stop offset="100%" stopColor="#16a34a" />
        </linearGradient>
      </defs>
      <rect x="7" y="10" width="50" height="44" rx="7" fill="#ffffff" stroke="#0f6ba8" strokeWidth="1.8" />
      <rect x="11" y="14" width="42" height="32" rx="4" fill={`url(#${uid}_sky)`} />
      <circle cx="22" cy="23" r="4.8" fill="#fff5b8" />
      <path d="M11 41l12-11 9 7.5 8-6.5 13 10v5H11z" fill={`url(#${uid}_hill)`} />
      <rect x="11" y="14" width="42" height="12" rx="3.5" fill="rgba(255,255,255,0.36)" />
    </svg>
  );
};

export const AeroAudioIcon: React.FC<IconProps> = ({ size = 24, className }) => {
  const uid = useId().replace(/:/g, "");
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      className={className}
      aria-hidden="true"
      style={{ flexShrink: 0, filter: "drop-shadow(0 3px 5px rgba(0, 82, 68, 0.25))" }}
    >
      <defs>
        <linearGradient id={`${uid}_aud`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#85ffdf" />
          <stop offset="50%" stopColor="#16c9a8" />
          <stop offset="100%" stopColor="#087f5b" />
        </linearGradient>
      </defs>
      <circle cx="32" cy="32" r="24" fill={`url(#${uid}_aud)`} stroke="#065f46" strokeWidth="1.8" />
      <ellipse cx="32" cy="19" rx="16" ry="8" fill="rgba(255,255,255,0.48)" />
      <path d="M27 42V22l16-3v19" fill="none" stroke="#ffffff" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="23.5" cy="42" r="4.2" fill="#ffffff" />
      <circle cx="39.5" cy="38" r="4.2" fill="#ffffff" />
    </svg>
  );
};

export const AeroArchiveIcon: React.FC<IconProps> = ({ size = 24, className }) => {
  const uid = useId().replace(/:/g, "");
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      className={className}
      aria-hidden="true"
      style={{ flexShrink: 0, filter: "drop-shadow(0 3px 5px rgba(102, 58, 0, 0.24))" }}
    >
      <defs>
        <linearGradient id={`${uid}_zip`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffe87c" />
          <stop offset="52%" stopColor="#f59f00" />
          <stop offset="100%" stopColor="#b85d00" />
        </linearGradient>
      </defs>
      <rect x="10" y="9" width="44" height="46" rx="8" fill={`url(#${uid}_zip)`} stroke="#8f4700" strokeWidth="1.8" />
      <rect x="12" y="11" width="40" height="16" rx="5" fill="rgba(255,255,255,0.45)" />
      <rect x="29" y="9" width="6" height="46" fill="rgba(255,255,255,0.68)" />
      <rect x="26.5" y="25" width="11" height="13" rx="2.5" fill="#ffffff" stroke="#8f4700" strokeWidth="1.4" />
      <rect x="30.5" y="29" width="3" height="5" rx="1" fill="#d97706" />
    </svg>
  );
};

export const AeroCodeIcon: React.FC<IconProps> = ({ size = 24, className }) => {
  const uid = useId().replace(/:/g, "");
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      className={className}
      aria-hidden="true"
      style={{ flexShrink: 0, filter: "drop-shadow(0 3px 5px rgba(0, 58, 118, 0.24))" }}
    >
      <defs>
        <linearGradient id={`${uid}_code`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#93e2ff" />
          <stop offset="52%" stopColor="#2684ff" />
          <stop offset="100%" stopColor="#1247a8" />
        </linearGradient>
      </defs>
      <rect x="9" y="10" width="46" height="44" rx="8" fill={`url(#${uid}_code)`} stroke="#0c347a" strokeWidth="1.8" />
      <rect x="12" y="13" width="40" height="14" rx="5" fill="rgba(255,255,255,0.38)" />
      <path d="M25 25l-8 7 8 7M39 25l8 7-8 7M34 22l-4 20" fill="none" stroke="#ffffff" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
};

export const AeroDocumentIcon: React.FC<IconProps> = ({ size = 24, className }) => {
  const uid = useId().replace(/:/g, "");
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      className={className}
      aria-hidden="true"
      style={{ flexShrink: 0, filter: "drop-shadow(0 3px 5px rgba(0, 52, 98, 0.2))" }}
    >
      <defs>
        <linearGradient id={`${uid}_doc`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="100%" stopColor="#cfeaff" />
        </linearGradient>
      </defs>
      <path d="M14 8h24l12 12v36a4 4 0 0 1-4 4H14a4 4 0 0 1-4-4V12a4 4 0 0 1 4-4z" fill={`url(#${uid}_doc)`} stroke="#287bb8" strokeWidth="1.8" />
      <path d="M38 8v12h12" fill="#9fd6ff" stroke="#287bb8" strokeWidth="1.5" strokeLinejoin="round" />
      <rect x="18" y="27" width="24" height="3.6" rx="1.8" fill="#1e88e5" />
      <rect x="18" y="35" width="28" height="3.6" rx="1.8" fill="#64b5f6" />
      <rect x="18" y="43" width="19" height="3.6" rx="1.8" fill="#64b5f6" />
    </svg>
  );
};

export const AeroFileIcon: React.FC<IconProps> = ({ size = 24, className }) => {
  const uid = useId().replace(/:/g, "");
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      className={className}
      aria-hidden="true"
      style={{ flexShrink: 0, filter: "drop-shadow(0 2px 4px rgba(0, 50, 96, 0.2))" }}
    >
      <defs>
        <linearGradient id={`${uid}_file`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="100%" stopColor="#dceeff" />
        </linearGradient>
      </defs>
      <path d="M14 8h24l12 12v36a4 4 0 0 1-4 4H14a4 4 0 0 1-4-4V12a4 4 0 0 1 4-4z" fill={`url(#${uid}_file)`} stroke="#5086b2" strokeWidth="1.8" />
      <path d="M38 8v12h12" fill="#b9dcf7" stroke="#5086b2" strokeWidth="1.5" strokeLinejoin="round" />
    </svg>
  );
};

export const AeroHomeIcon: React.FC<IconProps> = ({ size = 20, className }) => {
  const uid = useId().replace(/:/g, "");
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      className={className}
      aria-hidden="true"
      style={{ flexShrink: 0, filter: "drop-shadow(0 2px 4px rgba(0, 62, 118, 0.25))" }}
    >
      <defs>
        <radialGradient id={`${uid}_globe`} cx="35%" cy="28%" r="72%">
          <stop offset="0%" stopColor="#d4ffea" />
          <stop offset="35%" stopColor="#45d1ff" />
          <stop offset="78%" stopColor="#0082d9" />
          <stop offset="100%" stopColor="#004f96" />
        </radialGradient>
      </defs>
      <circle cx="32" cy="32" r="24" fill={`url(#${uid}_globe)`} stroke="#004882" strokeWidth="1.8" />
      <path d="M18 25c4-4 10-5 14-2 3 2 2 6-1 8-4 2-3 8-7 9-5 1-9-8-6-15z" fill="#5cf595" opacity="0.88" />
      <path d="M36 29c5-3 12 0 13 6 1 5-4 11-9 11-4 0-5-5-6-9-1-3 0-6 2-8z" fill="#46e388" opacity="0.86" />
      <ellipse cx="32" cy="19" rx="16" ry="8" fill="rgba(255,255,255,0.52)" />
    </svg>
  );
};

export const AeroCinemaIcon: React.FC<IconProps> = ({ size = 20, className }) => {
  const uid = useId().replace(/:/g, "");
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      className={className}
      aria-hidden="true"
      style={{ flexShrink: 0, filter: "drop-shadow(0 2px 4px rgba(0, 52, 98, 0.28))" }}
    >
      <defs>
        <linearGradient id={`${uid}_body`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#7ee8ff" />
          <stop offset="50%" stopColor="#0095e8" />
          <stop offset="100%" stopColor="#004f99" />
        </linearGradient>
      </defs>
      <rect x="8" y="23" width="48" height="31" rx="6" fill={`url(#${uid}_body)`} stroke="#003e78" strokeWidth="1.8" />
      <path d="M8 21l44-11 2 9-44 11z" fill="#e9f8ff" stroke="#003e78" strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M18 18l5 9M30 15l5 9M42 12l5 9" stroke="#0077cc" strokeWidth="4" strokeLinecap="round" />
      <rect x="11" y="26" width="42" height="9" rx="3" fill="rgba(255,255,255,0.42)" />
      <polygon points="27,31 41,39 27,47" fill="#ffffff" />
    </svg>
  );
};

export const AeroSettingsIcon: React.FC<IconProps> = ({ size = 20, className }) => {
  const uid = useId().replace(/:/g, "");
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      className={className}
      aria-hidden="true"
      style={{ flexShrink: 0, filter: "drop-shadow(0 2px 4px rgba(0, 52, 98, 0.26))" }}
    >
      <defs>
        <linearGradient id={`${uid}_gear`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#f0faff" />
          <stop offset="48%" stopColor="#8ed4ff" />
          <stop offset="100%" stopColor="#0c72ba" />
        </linearGradient>
      </defs>
      <path
        d="M27 7h10l2 7 6.5 2.7 6.4-3.6 7 7-3.6 6.4L58 33l7 2v10l-7 2-2.7 6.5 3.6 6.4-7 7-6.4-3.6-6.5 2.7-2 7H27l-2-7-6.5-2.7-6.4 3.6-7-7 3.6-6.4L6 47l-7-2V35l7-2 2.7-6.5-3.6-6.4 7-7 6.4 3.6L25 14l2-7z"
        transform="translate(32 32) scale(0.74) translate(-32 -37)"
        fill={`url(#${uid}_gear)`}
        stroke="#084b82"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <circle cx="32" cy="32" r="10.5" fill="#e6f7ff" stroke="#084b82" strokeWidth="2" />
      <circle cx="32" cy="32" r="5" fill="#2be67b" />
    </svg>
  );
};

export const AeroTagOrb: React.FC<{ color: string; size?: number }> = ({
  color,
  size = 11,
}) => (
  <span
    aria-hidden="true"
    className="aero-tag-orb"
    style={{
      width: size,
      height: size,
      background: `radial-gradient(circle at 34% 28%, rgba(255,255,255,0.92) 0%, ${color} 46%, rgba(0,30,60,0.45) 115%)`,
      boxShadow: `inset 0 1px 1px rgba(255,255,255,0.85), 0 0 6px ${color}88`,
    }}
  />
);
