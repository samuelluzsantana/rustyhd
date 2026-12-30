import React, { useId } from "react";

export type Ps2McTint = "red" | "blue" | "lime" | "black";

export interface Ps2McTintMeta {
  id: Ps2McTint;
  label: string;
  swatch: string;
  glow: string;
  shellTop: string;
  shellMid: string;
  shellBot: string;
  rimHighlight: string;
  rimShadow: string;
  pcbFill: string;
  pcbTrace: string;
  chipFill: string;
  pinFill: string;
  brandInk: string;
  labelInk: string;
  embossTop: string;
  embossBot: string;
  translucent: boolean;
}

export const PS2_MC_TINTS: Ps2McTintMeta[] = [
  {
    id: "red",
    label: "Crimson Red",
    swatch: "#ff3e4d",
    glow: "rgba(255, 62, 77, 0.42)",
    shellTop: "#ff5c62",
    shellMid: "#e0222f",
    shellBot: "#a80d1a",
    rimHighlight: "#ffb0b4",
    rimShadow: "#69060e",
    pcbFill: "#2a0e12",
    pcbTrace: "rgba(255, 165, 140, 0.28)",
    chipFill: "#1a090c",
    pinFill: "#e4b252",
    brandInk: "#e6eaef",
    labelInk: "#f4f6f9",
    embossTop: "rgba(255, 200, 204, 0.55)",
    embossBot: "rgba(92, 6, 14, 0.72)",
    translucent: true,
  },
  {
    id: "blue",
    label: "Island Blue",
    swatch: "#268cff",
    glow: "rgba(38, 140, 255, 0.45)",
    shellTop: "#4aa6ff",
    shellMid: "#0d5bd9",
    shellBot: "#052a7a",
    rimHighlight: "#a8dbff",
    rimShadow: "#031642",
    pcbFill: "#071a38",
    pcbTrace: "rgba(130, 210, 255, 0.3)",
    chipFill: "#061124",
    pinFill: "#e6be58",
    brandInk: "#cfe8ff",
    labelInk: "#f2f8ff",
    embossTop: "rgba(170, 224, 255, 0.55)",
    embossBot: "rgba(2, 18, 56, 0.78)",
    translucent: true,
  },
  {
    id: "lime",
    label: "Emerald Lime",
    swatch: "#9eff1c",
    glow: "rgba(158, 255, 28, 0.38)",
    shellTop: "#b8ff38",
    shellMid: "#6cd400",
    shellBot: "#367800",
    rimHighlight: "#e2ff99",
    rimShadow: "#1e4200",
    pcbFill: "#132609",
    pcbTrace: "rgba(218, 240, 130, 0.3)",
    chipFill: "#0d1a07",
    pinFill: "#e8c45e",
    brandInk: "#0e3b8a",
    labelInk: "#eefce0",
    embossTop: "rgba(235, 255, 175, 0.55)",
    embossBot: "rgba(34, 68, 0, 0.68)",
    translucent: true,
  },
  {
    id: "black",
    label: "Matte Black",
    swatch: "#4a4952",
    glow: "rgba(79, 195, 240, 0.28)",
    shellTop: "#36353d",
    shellMid: "#1e1d23",
    shellBot: "#121116",
    rimHighlight: "#605e6b",
    rimShadow: "#050507",
    pcbFill: "#15151a",
    pcbTrace: "rgba(160, 175, 190, 0.14)",
    chipFill: "#0c0c10",
    pinFill: "#c9a44c",
    brandInk: "#3fa4ff",
    labelInk: "#d7d9df",
    embossTop: "rgba(255, 255, 255, 0.16)",
    embossBot: "rgba(0, 0, 0, 0.9)",
    translucent: false,
  },
];

// Authentic 242x321 PS2 Memory Card silhouette:
// rounded top corners, 5 symmetrical scalloped finger-grip notches on both sides, rounded bottom corners
const MC_SILHOUETTE = [
  "M 16 4",
  "H 226",
  "Q 238 4 238 16",
  "V 158",
  // Right 5 scalloped grip notches
  "Q 229 170 238 182",
  "Q 229 194 238 206",
  "Q 229 218 238 230",
  "Q 229 242 238 254",
  "Q 229 266 238 278",
  "V 291",
  "Q 238 317 212 317",
  "H 30",
  "Q 4 317 4 291",
  "V 278",
  // Left 5 scalloped grip notches (bottom to top)
  "Q 13 266 4 254",
  "Q 13 242 4 230",
  "Q 13 218 4 206",
  "Q 13 194 4 182",
  "Q 13 170 4 158",
  "V 16",
  "Q 4 4 16 4",
  "Z",
].join(" ");

export const Ps2MemoryCardSvg: React.FC<{
  capacityText: string;
  label?: string;
  tint?: Ps2McTint;
  className?: string;
}> = ({ capacityText, label, tint = "red", className = "" }) => {
  const rawId = useId();
  const uid = rawId.replace(/[^a-zA-Z0-9_-]/g, "");
  const meta = PS2_MC_TINTS.find((t) => t.id === tint) ?? PS2_MC_TINTS[0];

  const shellGradId = `mc-shell-${uid}`;
  const innerGradId = `mc-inner-${uid}`;
  const ribGradId = `mc-rib-${uid}`;
  const shineGradId = `mc-shine-${uid}`;
  const lowerGradId = `mc-lower-${uid}`;
  const shellClipId = `mc-clip-${uid}`;
  const pcbClipId = `mc-pcb-${uid}`;

  const cleanCap = capacityText.trim() || "500 GB";
  const capMatch = cleanCap.match(/^([\d.,]+)\s*([a-zA-Z]+)$/);
  const capNum = capMatch ? capMatch[1] : cleanCap;
  const capUnit = capMatch ? capMatch[2].toUpperCase() : "";

  return (
    <svg
      className={className}
      viewBox="0 0 242 321"
      width={242}
      height={321}
      role="img"
      aria-label={`PlayStation 2 Memory Card ${cleanCap}`}
      focusable="false"
    >
      <defs>
        <linearGradient id={shellGradId} x1="0" y1="0" x2="0.15" y2="1">
          <stop offset="0%" stopColor={meta.shellTop} />
          <stop offset="52%" stopColor={meta.shellMid} />
          <stop offset="100%" stopColor={meta.shellBot} />
        </linearGradient>

        <linearGradient id={innerGradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#000" stopOpacity="0.1" />
          <stop offset="45%" stopColor="#000" stopOpacity="0.46" />
          <stop offset="100%" stopColor="#000" stopOpacity="0.18" />
        </linearGradient>

        <linearGradient id={ribGradId} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor={meta.rimShadow} stopOpacity="0.45" />
          <stop offset="35%" stopColor={meta.rimHighlight} stopOpacity="0.72" />
          <stop offset="68%" stopColor={meta.rimHighlight} stopOpacity="0.3" />
          <stop offset="100%" stopColor={meta.rimShadow} stopOpacity="0.55" />
        </linearGradient>

        <linearGradient id={shineGradId} x1="0" y1="0" x2="1" y2="0.85">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.32" />
          <stop offset="28%" stopColor="#ffffff" stopOpacity="0.06" />
          <stop offset="52%" stopColor="#ffffff" stopOpacity="0" />
          <stop offset="78%" stopColor="#ffffff" stopOpacity="0.08" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0.18" />
        </linearGradient>

        <linearGradient id={lowerGradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={meta.rimHighlight} stopOpacity="0.22" />
          <stop offset="100%" stopColor={meta.shellBot} stopOpacity="0.35" />
        </linearGradient>

        <clipPath id={shellClipId}>
          <path d={MC_SILHOUETTE} />
        </clipPath>

        <clipPath id={pcbClipId}>
          <rect x="20" y="48" width="202" height="176" rx="5" />
        </clipPath>
      </defs>

      {/* Outer translucent shell body */}
      <path d={MC_SILHOUETTE} fill={`url(#${shellGradId})`} />

      {/* Internal clipped hardware details */}
      <g clipPath={`url(#${shellClipId})`}>
        {/* Recessed lower translucent acrylic cavity */}
        <rect
          x="18"
          y="222"
          width="206"
          height="58"
          rx="4"
          fill={`url(#${lowerGradId})`}
          stroke={meta.rimHighlight}
          strokeOpacity="0.32"
          strokeWidth="1"
        />

        {/* Lower translucent alignment rails */}
        <rect
          x="22"
          y="214"
          width="16"
          height="68"
          rx="3"
          fill={meta.rimShadow}
          fillOpacity="0.28"
          stroke={meta.rimHighlight}
          strokeOpacity="0.28"
          strokeWidth="1"
        />
        <rect
          x="204"
          y="214"
          width="16"
          height="68"
          rx="3"
          fill={meta.rimShadow}
          fillOpacity="0.28"
          stroke={meta.rimHighlight}
          strokeOpacity="0.28"
          strokeWidth="1"
        />

        {/* Top 9 metallic gold edge connector fingers */}
        <g opacity={meta.translucent ? 0.78 : 0.2}>
          {Array.from({ length: 9 }, (_, i) => (
            <rect
              key={i}
              x={52 + i * 16}
              y={10}
              width="7.5"
              height="40"
              rx="1.5"
              fill={meta.pinFill}
            />
          ))}
        </g>

        {/* Internal Dark PCB board (clearly visible in translucent shells) */}
        <g opacity={meta.translucent ? 0.88 : 0.22}>
          <rect
            x="20"
            y="48"
            width="202"
            height="176"
            rx="5"
            fill={meta.pcbFill}
          />
          <g clipPath={`url(#${pcbClipId})`}>
            {/* Vertical copper bus traces */}
            <g stroke={meta.pcbTrace} strokeWidth="1.5" fill="none">
              <path d="M 38 48 V 112 L 50 124 V 224" />
              <path d="M 52 48 V 98 L 62 108 V 224" />
              <path d="M 66 48 V 102 L 74 110 V 224" />
              <path d="M 88 48 V 86 H 112 V 224" />
              <path d="M 104 48 V 78 L 122 96 V 224" />
              <path d="M 136 48 V 92 L 154 110 V 224" />
              <path d="M 164 48 V 106 L 176 118 V 224" />
              <path d="M 186 48 V 126 L 198 138 V 224" />
              <path d="M 20 162 H 68 L 80 174 H 222" />
              <path d="M 20 198 H 148 L 160 186 H 222" />
            </g>

            {/* Raised NAND Flash IC chip */}
            <rect
              x="44"
              y="102"
              width="102"
              height="84"
              rx="3"
              fill={meta.chipFill}
              stroke="rgba(255,255,255,0.08)"
              strokeWidth="1"
            />
            {/* Tiny NAND pins */}
            <g fill="rgba(220, 226, 234, 0.24)">
              {Array.from({ length: 10 }, (_, i) => (
                <React.Fragment key={i}>
                  <rect x="40" y={109 + i * 7.2} width="4" height="3" rx="0.5" />
                  <rect x="146" y={109 + i * 7.2} width="4" height="3" rx="0.5" />
                </React.Fragment>
              ))}
            </g>

            {/* Square MagicGate Controller IC */}
            <rect
              x="160"
              y="114"
              width="44"
              height="44"
              rx="2.5"
              fill={meta.chipFill}
              stroke="rgba(255,255,255,0.08)"
              strokeWidth="1"
            />
            <circle cx="168" cy="122" r="2.2" fill="rgba(255,255,255,0.18)" />

            {/* Gold test vias */}
            <g fill={meta.pinFill} opacity="0.55">
              <circle cx="32" cy="70" r="2.8" />
              <circle cx="210" cy="74" r="2.8" />
              <circle cx="36" cy="204" r="2.8" />
              <circle cx="198" cy="194" r="2.8" />
              <circle cx="152" cy="206" r="2.2" />
            </g>

            {/* Tiny SMD components */}
            <g fill="rgba(205, 198, 175, 0.4)">
              <rect x="164" y="170" width="11" height="4.5" rx="0.8" />
              <rect x="182" y="170" width="11" height="4.5" rx="0.8" />
              <rect x="164" y="180" width="11" height="4.5" rx="0.8" />
              <rect x="52" y="198" width="10" height="4.5" rx="0.8" />
              <rect x="70" y="198" width="10" height="4.5" rx="0.8" />
              <rect x="92" y="198" width="10" height="4.5" rx="0.8" />
            </g>
          </g>
        </g>

        {/* Internal translucent shading for plastic thickness */}
        <rect x="0" y="42" width="242" height="190" fill={`url(#${innerGradId})`} />

        {/* 3 vertical glossy top guide ribs */}
        <rect x="40" y="2" width="8.5" height="62" rx="4" fill={`url(#${ribGradId})`} />
        <rect x="117" y="2" width="8.5" height="62" rx="4" fill={`url(#${ribGradId})`} />
        <rect x="193.5" y="2" width="8.5" height="62" rx="4" fill={`url(#${ribGradId})`} />

        {/* 2 circular translucent corner screw bosses */}
        <g>
          <circle
            cx="23"
            cy="39"
            r="9.5"
            fill={meta.rimShadow}
            fillOpacity="0.32"
            stroke={meta.rimHighlight}
            strokeOpacity="0.52"
            strokeWidth="1.2"
          />
          <circle cx="23" cy="39" r="3.8" fill={meta.rimShadow} fillOpacity="0.62" />
          <circle cx="21.5" cy="37.5" r="1.4" fill="#fff" fillOpacity="0.45" />

          <circle
            cx="219"
            cy="39"
            r="9.5"
            fill={meta.rimShadow}
            fillOpacity="0.32"
            stroke={meta.rimHighlight}
            strokeOpacity="0.52"
            strokeWidth="1.2"
          />
          <circle cx="219" cy="39" r="3.8" fill={meta.rimShadow} fillOpacity="0.62" />
          <circle cx="217.5" cy="37.5" r="1.4" fill="#fff" fillOpacity="0.45" />
        </g>

        {/* Stamped top insertion arrow */}
        <path
          d="M 101 18 H 141 L 121 37 Z"
          fill={meta.rimHighlight}
          fillOpacity="0.28"
          stroke={meta.rimShadow}
          strokeOpacity="0.22"
          strokeWidth="1"
        />

        {/* Horizontal molded mid-panel seam */}
        <line x1="16" y1="158" x2="226" y2="158" stroke="rgba(255,255,255,0.28)" strokeWidth="1" />
        <line x1="16" y1="159" x2="226" y2="159" stroke="rgba(0,0,0,0.28)" strokeWidth="1" />

        {/* Geometric PS mark + PlayStation 2 wordmark */}
        <g transform="translate(0, 2)">
          <text
            x="40"
            y="84"
            fontFamily="'Helvetica Neue', Helvetica, Arial, sans-serif"
            fontWeight="900"
            fontStyle="italic"
            fontSize="24"
            fill={meta.brandInk}
            opacity="0.94"
          >
            PS
          </text>
          <path
            d="M 38 90 Q 52 94 70 88"
            fill="none"
            stroke={meta.brandInk}
            strokeWidth="2.3"
            strokeLinecap="round"
            opacity="0.92"
          />
          <text
            x="80"
            y="84"
            fontFamily="'Helvetica Neue', Helvetica, Arial, sans-serif"
            fontWeight="700"
            fontStyle="italic"
            fontSize="19.5"
            letterSpacing="-0.3"
            fill={meta.brandInk}
            opacity="0.94"
          >
            PlayStation 2
          </text>
        </g>

        {/* Dynamic Capacity Readout */}
        <text
          x="121"
          y="129"
          textAnchor="middle"
          fontFamily="'Helvetica Neue', Helvetica, Arial, sans-serif"
          fill={meta.labelInk}
          opacity="0.96"
        >
          <tspan fontWeight="700" fontSize={capNum.length > 3 ? "30" : "36"} letterSpacing="-0.8">
            {capNum}
          </tspan>
          {capUnit && (
            <tspan fontWeight="700" fontSize="16" dx="3">
              {capUnit}
            </tspan>
          )}
        </text>

        {/* MEMORY CARD + MAGICGATE */}
        <text
          x="121"
          y="149"
          textAnchor="middle"
          fontFamily="'Helvetica Neue', Helvetica, Arial, sans-serif"
          fontWeight="600"
          fontSize="15.5"
          letterSpacing="1.15"
          fill={meta.labelInk}
          opacity="0.9"
        >
          MEMORY CARD
        </text>
        <text
          x="121"
          y="175"
          textAnchor="middle"
          fontFamily="'Helvetica Neue', Helvetica, Arial, sans-serif"
          fontWeight="700"
          fontStyle="italic"
          fontSize="10.5"
          letterSpacing="1.4"
          fill={meta.labelInk}
          opacity="0.72"
        >
          MAGICGATE
        </text>

        {/* Lower drive label */}
        {label && (
          <text
            x="121"
            y="256"
            textAnchor="middle"
            fontFamily="'Helvetica Neue', Helvetica, Arial, sans-serif"
            fontWeight="700"
            fontSize="10"
            letterSpacing="0.8"
            fill={meta.labelInk}
            opacity="0.78"
          >
            {label.slice(0, 18).toUpperCase()}
          </text>
        )}

        {/* Embossed SONY-style bottom stamp */}
        <text
          x="121"
          y="296"
          textAnchor="middle"
          fontFamily="Georgia, 'Times New Roman', serif"
          fontWeight="700"
          fontSize="20"
          letterSpacing="5.5"
          fill={meta.embossTop}
        >
          SONY
        </text>
        <text
          x="121"
          y="297.2"
          textAnchor="middle"
          fontFamily="Georgia, 'Times New Roman', serif"
          fontWeight="700"
          fontSize="20"
          letterSpacing="5.5"
          fill={meta.embossBot}
        >
          SONY
        </text>

        {/* Diagonal polycarbonate glossy highlight */}
        <path d={MC_SILHOUETTE} fill={`url(#${shineGradId})`} />

        {/* Subtle bottom edge light catch */}
        <path
          d="M 32 313 H 210"
          stroke={meta.rimHighlight}
          strokeOpacity="0.6"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </g>

      {/* Outer crisp molded rim stroke */}
      <path
        d={MC_SILHOUETTE}
        fill="none"
        stroke={meta.rimHighlight}
        strokeOpacity="0.58"
        strokeWidth="1.6"
      />
      <path
        d={MC_SILHOUETTE}
        fill="none"
        stroke={meta.rimShadow}
        strokeOpacity="0.65"
        strokeWidth="0.9"
        transform="scale(0.985)"
        style={{ transformOrigin: "121px 160.5px" }}
      />
    </svg>
  );
};
