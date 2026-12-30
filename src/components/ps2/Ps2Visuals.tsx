import React, { useEffect, useId, useMemo, useRef, useState } from "react";

/* =====================================================================
 * PS2 Visual Primitives — faithfully inspired by t1mdurden/ps2ui
 * Pure CSS + inline SVG, zero external assets/dependencies.
 * ===================================================================== */

export type Ps2GlyphName = "cross" | "circle" | "triangle" | "square";

const PS2_LOGO_W = 64;
const PS2_LOGO_H = 40;
const PS2_LOGO_GAP = 14;
const PS2_LOGO_STROKE = 4.2;

const PS2_LOGO_PATHS = [
  `M2.1,40 V2.1 H61.9 V20.5 H2.1`, // P
  `M64,2.1 H2.1 V20.5 H61.9 V37.9 H0`, // S
  `M0,2.1 H61.9 V20.5 H2.1 V37.9 H64`, // 2
];

export const Ps2Logo: React.FC<{
  variant?: "compact" | "hero" | "mini";
  animated?: boolean;
  className?: string;
}> = ({ variant = "compact", animated = false, className = "" }) => {
  const rawId = useId();
  const gradId = `ps2-grad-${rawId.replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const totalWidth = PS2_LOGO_W * 3 + PS2_LOGO_GAP * 2;

  return (
    <div
      className={`ps2-logo ps2-logo--${variant} ${animated ? "ps2-logo--animated" : ""} ${className}`}
    >
      <svg
        className="ps2-logo__svg"
        viewBox={`-3 -3 ${totalWidth + 6} ${PS2_LOGO_H + 6}`}
        role="img"
        aria-label="PS2"
        focusable="false"
      >
        <defs>
          <linearGradient
            id={gradId}
            x1="0"
            y1="0"
            x2="0"
            y2={PS2_LOGO_H}
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#0343c6" />
            <stop offset="55%" stopColor="#0c97dd" />
            <stop offset="100%" stopColor="#16c1e7" />
          </linearGradient>
        </defs>
        <g
          fill="none"
          stroke={`url(#${gradId})`}
          strokeWidth={PS2_LOGO_STROKE}
          strokeLinecap="butt"
          strokeLinejoin="miter"
        >
          {PS2_LOGO_PATHS.map((d, idx) => (
            <path
              key={idx}
              d={d}
              transform={`translate(${idx * (PS2_LOGO_W + PS2_LOGO_GAP)} 0)`}
              pathLength={1}
              style={{ ["--i" as string]: idx } as React.CSSProperties}
            />
          ))}
        </g>
      </svg>
      {variant === "hero" && (
        <div className="ps2-logo__sub">PLAYSTATION 2 · OSDSYS 2.00</div>
      )}
    </div>
  );
};

const GLYPH_SHAPES: Record<Ps2GlyphName, React.ReactNode> = {
  cross: <path d="M3.6 3.6 12.4 12.4M12.4 3.6 3.6 12.4" />,
  circle: <circle cx="8" cy="8" r="5.4" />,
  triangle: <path d="M8 2.9 13.5 12.3H2.5Z" />,
  square: <rect x="3.2" y="3.2" width="9.6" height="9.6" />,
};

export const Ps2Glyph: React.FC<{
  name: Ps2GlyphName;
  size?: number | string;
  className?: string;
}> = ({ name, size = "1em", className = "" }) => {
  const dim = typeof size === "number" ? `${size}px` : size;
  return (
    <svg
      viewBox="0 0 16 16"
      width={dim}
      height={dim}
      className={`ps2-glyph ps2-glyph--${name} ${className}`}
      aria-hidden="true"
      focusable="false"
    >
      {GLYPH_SHAPES[name]}
    </svg>
  );
};

const ORBIT_LOOPS = [
  { rx: 74, ry: 12, rz: 0, t: 1, dots: [0, -38] },
  { rx: 66, ry: -40, rz: 58, t: 1.3, dots: [0] },
  { rx: 16, ry: 76, rz: 8, t: 0.85, dots: [0, -46] },
  { rx: 56, ry: 50, rz: -42, t: 1.6, dots: [0] },
  { rx: 82, ry: -8, rz: 120, t: 1.15, dots: [0, -30] },
  { rx: 38, ry: -64, rz: -100, t: 1.9, dots: [0] },
];

export const Ps2Orbit: React.FC<{
  size?: number;
  className?: string;
}> = ({ size = 110, className = "" }) => (
  <div
    className={`ps2-orbit ${className}`}
    style={{ ["--orbit-size" as string]: `${size}px` } as React.CSSProperties}
    aria-hidden="true"
  >
    <div className="ps2-orbit__sphere">
      {ORBIT_LOOPS.map((l, i) => (
        <div
          key={i}
          className="ps2-orbit__loop"
          style={
            {
              ["--rx" as string]: `${l.rx}deg`,
              ["--ry" as string]: `${l.ry}deg`,
              ["--rz" as string]: `${l.rz}deg`,
              ["--lap" as string]: `calc(var(--ps2-dur-orbit, 6s) * ${l.t})`,
            } as React.CSSProperties
          }
        >
          <div className="ps2-orbit__trail" />
          <div className="ps2-orbit__spin">
            {l.dots.map((a, j) => (
              <span
                key={j}
                className="ps2-orbit__arm"
                style={{ ["--a" as string]: `${a}deg` } as React.CSSProperties}
              >
                <span className="ps2-orbit__dot" />
              </span>
            ))}
          </div>
        </div>
      ))}
    </div>
  </div>
);

const ROD_LENGTHS = [0.42, 0.3, 0.38, 0.27, 0.44, 0.33, 0.4, 0.29, 0.45, 0.31, 0.37, 0.28];

export const Ps2Rods: React.FC<{
  size?: number;
  hue?: number;
  loading?: boolean;
  enter?: boolean;
  className?: string;
}> = ({ size = 220, hue = 200, loading = false, enter = false, className = "" }) => (
  <div
    className={`ps2-rods ${loading ? "ps2-rods--loading" : ""} ${enter ? "ps2-rods--enter" : ""} ${className}`}
    style={
      {
        ["--rods-size" as string]: `${size}px`,
        ["--rods-hue" as string]: hue,
      } as React.CSSProperties
    }
    role={loading ? "progressbar" : undefined}
    aria-label={loading ? "Carregando" : undefined}
    aria-hidden={loading ? undefined : true}
  >
    <div className="ps2-rods__wheel">
      {ROD_LENGTHS.map((len, i) => (
        <span
          key={i}
          className="ps2-rods__rod"
          style={
            {
              ["--i" as string]: i,
              ["--len" as string]: len,
            } as React.CSSProperties
          }
        />
      ))}
      {Array.from({ length: 8 }, (_, i) => (
        <span
          key={`d${i}`}
          className="ps2-rods__light"
          style={{ ["--i" as string]: i } as React.CSSProperties}
        />
      ))}
    </div>
  </div>
);

export const Ps2Cube: React.FC<{
  size?: number;
  spin?: boolean;
  className?: string;
}> = ({ size = 56, spin = false, className = "" }) => (
  <div
    className={`ps2-cube ${spin ? "ps2-cube--spin" : ""} ${className}`}
    style={{ ["--cube-size" as string]: `${size}px` } as React.CSSProperties}
    aria-hidden="true"
  >
    <div className="ps2-cube__box">
      <span className="ps2-cube__face ps2-cube__face--front" />
      <span className="ps2-cube__face ps2-cube__face--back" />
      <span className="ps2-cube__face ps2-cube__face--right" />
      <span className="ps2-cube__face ps2-cube__face--left" />
      <span className="ps2-cube__face ps2-cube__face--top" />
      <span className="ps2-cube__face ps2-cube__face--bottom" />
    </div>
  </div>
);

export const Ps2Disc: React.FC<{
  size?: number;
  spin?: boolean;
  media?: "dvd" | "cd";
  className?: string;
}> = ({ size = 44, spin = false, media = "dvd", className = "" }) => (
  <div
    className={`ps2-disc ps2-disc--${media} ${spin ? "ps2-disc--spin" : ""} ${className}`}
    style={{ ["--disc-size" as string]: `${size}px` } as React.CSSProperties}
    aria-hidden="true"
  >
    <span className="ps2-disc__face" />
    <span className="ps2-disc__flare" />
  </div>
);

export const Ps2MemoryCard: React.FC<{
  size?: number;
  capacity?: string;
  unit?: string;
  brand?: string;
  label?: string;
  selected?: boolean;
  flat?: boolean;
  cobalt?: boolean;
  className?: string;
}> = ({
  size = 132,
  capacity = "8",
  unit = "MB",
  brand = "PS2",
  label,
  selected = false,
  flat = false,
  cobalt = false,
  className = "",
}) => (
  <div
    className={`ps2-mc ${flat ? "ps2-mc--flat" : ""} ${selected ? "ps2-mc--selected" : ""} ${cobalt ? "ps2-mc--cobalt" : ""} ${className}`}
    style={{ ["--mc-size" as string]: `${size}px` } as React.CSSProperties}
    aria-hidden="true"
  >
    <div className="ps2-mc__body">
      <span className="ps2-mc__grip" />
      <span className="ps2-mc__arrow" />
      <span className="ps2-mc__circuit" />
      <span className="ps2-mc__brand">{brand}</span>
      <span className="ps2-mc__cap">
        {capacity}
        <small>{unit}</small>
      </span>
      <span className="ps2-mc__kind">MEMORY CARD</span>
      <span className="ps2-mc__magic">MAGICGATE</span>
      {label && <span className="ps2-mc__label">{label}</span>}
    </div>
  </div>
);

function deterministicRnd(seed: number): number {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

export const Ps2AmbientMotes: React.FC<{
  density?: number;
  className?: string;
}> = ({ density = 18, className = "" }) => {
  const motes = useMemo(
    () =>
      Array.from({ length: density }, (_, i) => ({
        left: `${Math.round(deterministicRnd(i + 7) * 1000) / 10}%`,
        size: `${Math.round(6 + deterministicRnd(i + 1) * 20)}px`,
        delay: `${-Math.round(deterministicRnd(i + 13) * 140) / 10}s`,
        duration: `${Math.round(140 + deterministicRnd(i + 21) * 160) / 10}s`,
        drift: `${Math.round((deterministicRnd(i + 31) - 0.5) * 60)}px`,
        opacity: Math.round((0.12 + deterministicRnd(i + 41) * 0.34) * 100) / 100,
      })),
    [density]
  );

  return (
    <div className={`ps2-ambient ${className}`} aria-hidden="true">
      {motes.map((m, i) => (
        <span
          key={i}
          className="ps2-ambient__mote"
          style={
            {
              left: m.left,
              width: m.size,
              height: m.size,
              opacity: m.opacity,
              ["--mote-delay" as string]: m.delay,
              ["--mote-duration" as string]: m.duration,
              ["--mote-drift" as string]: m.drift,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
};

function formatPs2Clock(d: Date): string {
  const y = d.getFullYear();
  const mo = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  const ss = String(d.getSeconds()).padStart(2, "0");
  return `${y}/${mo}/${day}   ${hh}:${mm}:${ss}`;
}

export const Ps2Clock: React.FC<{ className?: string }> = ({ className = "" }) => {
  const [text, setText] = useState(() => formatPs2Clock(new Date()));

  useEffect(() => {
    const id = window.setInterval(() => {
      setText(formatPs2Clock(new Date()));
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  return (
    <span className={`ps2-clock ${className}`} title="Relógio interno OSDSYS">
      {text}
    </span>
  );
};

const BOOT_TOWERS = Array.from({ length: 11 }, (_, i) =>
  Math.round((0.28 + (Math.sin((i + 1) * 2.15) * 0.5 + 0.5) * 0.68) * 100)
);

export const Ps2BootOverlay: React.FC<{ onDone: () => void }> = ({ onDone }) => {
  const [risen, setRisen] = useState(false);
  const doneRef = useRef(onDone);
  doneRef.current = onDone;

  useEffect(() => {
    const raf = window.requestAnimationFrame(() => setRisen(true));
    const timer = window.setTimeout(() => doneRef.current(), 1950);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" || e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        doneRef.current();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.cancelAnimationFrame(raf);
      window.clearTimeout(timer);
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  return (
    <div
      className={`ps2-boot-overlay ${risen ? "ps2-boot-overlay--risen" : ""}`}
      onClick={() => doneRef.current()}
      role="dialog"
      aria-label="Inicialização PS2"
      title="Clique ou pressione Esc para pular"
    >
      <div className="ps2-boot-overlay__camera">
        <Ps2AmbientMotes density={22} />

        <div className="ps2-boot-overlay__towers">
          {BOOT_TOWERS.map((h, i) => (
            <span
              key={i}
              className="ps2-boot-overlay__tower"
              style={
                {
                  ["--tower-h" as string]: `${h}%`,
                  ["--tower-delay" as string]: `${80 + i * 45}ms`,
                } as React.CSSProperties
              }
            />
          ))}
        </div>

        <div className="ps2-boot-overlay__comets">
          <span className="ps2-boot-overlay__comet ps2-boot-overlay__comet--a" />
          <span className="ps2-boot-overlay__comet ps2-boot-overlay__comet--b" />
          <span className="ps2-boot-overlay__comet ps2-boot-overlay__comet--c" />
          <span className="ps2-boot-overlay__comet ps2-boot-overlay__comet--d" />
        </div>
      </div>

      <div className="ps2-boot-overlay__center">
        <Ps2Logo variant="hero" animated />
        <div className="ps2-boot-overlay__caption">RustyHD · OSDSYS 2.00</div>
      </div>

      <div className="ps2-boot-overlay__skip">
        <Ps2Glyph name="cross" size={12} />
        <span>Clique ou Esc para pular</span>
      </div>
    </div>
  );
};
