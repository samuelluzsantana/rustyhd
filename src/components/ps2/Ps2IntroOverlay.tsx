import React, { useEffect, useRef, useState } from "react";
import { Volume2, VolumeX } from "lucide-react";
import type { HdOverview } from "../../types";
import { Ps2Glyph, Ps2Logo } from "./Ps2Visuals";

interface Props {
  hdLabel: string;
  hdRoot: string;
  overview: HdOverview | null;
  onDone: () => void;
}

interface Vec3 {
  x: number;
  y: number;
  z: number;
}

interface TowerBox {
  x: number;
  y: number;
  z: number;
  w: number;
  h: number;
  d: number;
  lum: number;
  alpha: number;
}

interface GlassCube {
  x: number;
  y: number;
  z: number;
  size: number;
  rx: number;
  ry: number;
  rz: number;
  drx: number;
  dry: number;
  drz: number;
}

interface QuadFace {
  pts: Array<{ x: number; y: number }>;
  depth: number;
  fill: string;
  stroke?: string;
}

interface Comet {
  color: string;
  angle: number;
  radius: number;
  speed: number;
  phase: number;
}

const DURATION_MS = 9000;
const REDUCED_DURATION_MS = 2400;

const CUBE_FACES: Array<[number, number, number, number]> = [
  [4, 5, 6, 7], // front (+z)
  [1, 0, 3, 2], // back (-z)
  [5, 1, 2, 6], // right (+x)
  [0, 4, 7, 3], // left (-x)
  [7, 6, 2, 3], // top (+y)
  [0, 1, 5, 4], // bottom (-y)
];

function hashSeed(input: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function makeRng(seed: number): () => number {
  let s = seed >>> 0 || 1337;
  return () => {
    s = (Math.imul(1664525, s) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function buildTowers(seedStr: string): TowerBox[] {
  const rng = makeRng(hashSeed(seedStr));
  const towers: TowerBox[] = [];
  const numX = 14;
  const numY = 8;
  const halfX = numX / 2;
  const halfY = numY / 2;

  for (let gx = -halfX; gx < halfX; gx++) {
    for (let gy = -halfY; gy < halfY; gy++) {
      if (rng() < 0.07) continue;
      const denomX = numX * numX / 4 - 2;
      const denomY = numY * numY / 4 - 2;
      const radial = 1 - (gx * gx * gy * gy) / denomX / denomY;
      if (rng() * radial < 0.3) continue;

      const d = 5 + rng() * Math.max(2, 15 - (gx * gx) / 3);
      const lum = 40 + Math.floor(rng() * 30);
      towers.push({
        x: gx * 1.25,
        y: gy * 1.25,
        z: 70,
        w: 0.96,
        h: 0.96,
        d,
        lum,
        alpha: 0.62 + rng() * 0.24,
      });
    }
  }
  return towers;
}

function buildGlassCubes(): GlassCube[] {
  return [
    { x: -4.0, y: 1.0, z: 85, size: 1.05, rx: 0.2, ry: 0.4, rz: 0.1, drx: 0.35, dry: 0.12, drz: -0.32 },
    { x: 3.5, y: 2.0, z: 86, size: 1.0, rx: 0.5, ry: 0.1, rz: 0.3, drx: -0.34, dry: 0.18, drz: -0.3 },
    { x: -0.5, y: 0.5, z: 81, size: 1.1, rx: 0.3, ry: 0.4, rz: 0.1, drx: 0.32, dry: 0.15, drz: 0.1 },
    { x: -2.8, y: -2.0, z: 88, size: 0.98, rx: 0.1, ry: 0.6, rz: 0.2, drx: 0.3, dry: -0.34, drz: 0.08 },
    { x: 3.0, y: -1.3, z: 80, size: 1.04, rx: 0.4, ry: 0.2, rz: 0.5, drx: 0.32, dry: -0.28, drz: -0.14 },
  ];
}

const COMETS: Comet[] = [
  { color: "#8197ec", angle: 0.4, radius: 3.8, speed: 1.35, phase: 0.0 },
  { color: "#3fc48e", angle: 2.1, radius: 4.5, speed: 1.15, phase: 0.2 },
  { color: "#e8505e", angle: 3.7, radius: 3.4, speed: 1.5, phase: 0.42 },
  { color: "#ef8ad9", angle: 5.2, radius: 4.8, speed: 1.25, phase: 0.65 },
];

function boxVertices(cx: number, cy: number, cz: number, w: number, h: number, d: number): Vec3[] {
  const hw = w / 2;
  const hh = h / 2;
  const hd = d / 2;
  return [
    { x: cx - hw, y: cy - hh, z: cz - hd }, // 0
    { x: cx + hw, y: cy - hh, z: cz - hd }, // 1
    { x: cx + hw, y: cy + hh, z: cz - hd }, // 2
    { x: cx - hw, y: cy + hh, z: cz - hd }, // 3
    { x: cx - hw, y: cy - hh, z: cz + hd }, // 4
    { x: cx + hw, y: cy - hh, z: cz + hd }, // 5
    { x: cx + hw, y: cy + hh, z: cz + hd }, // 6
    { x: cx - hw, y: cy + hh, z: cz + hd }, // 7
  ];
}

function rotateLocal(v: Vec3, cx: number, cy: number, cz: number, rx: number, ry: number, rz: number): Vec3 {
  let x = v.x - cx;
  let y = v.y - cy;
  let z = v.z - cz;

  const sx = Math.sin(rx), cxr = Math.cos(rx);
  let y1 = y * cxr - z * sx;
  let z1 = y * sx + z * cxr;
  y = y1; z = z1;

  const sy = Math.sin(ry), cyr = Math.cos(ry);
  let x1 = x * cyr + z * sy;
  z1 = -x * sy + z * cyr;
  x = x1; z = z1;

  const sz = Math.sin(rz), czr = Math.cos(rz);
  x1 = x * czr - y * sz;
  y1 = x * sz + y * czr;
  x = x1; y = y1;

  return { x: x + cx, y: y + cy, z: z + cz };
}

function clamp01(n: number): number {
  return Math.max(0, Math.min(1, n));
}

function phaseOpacity(t: number, fadeInStart: number, fadeInEnd: number, fadeOutStart: number, fadeOutEnd: number): number {
  if (t < fadeInStart || t > fadeOutEnd) return 0;
  if (t < fadeInEnd) return clamp01((t - fadeInStart) / (fadeInEnd - fadeInStart));
  if (t > fadeOutStart) return clamp01(1 - (t - fadeOutStart) / (fadeOutEnd - fadeOutStart));
  return 1;
}

export const Ps2IntroOverlay: React.FC<Props> = ({ hdLabel, hdRoot, overview, onDone }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const doneRef = useRef(onDone);
  doneRef.current = onDone;

  const [muted, setMuted] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const reducedMotion = useRef(
    typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
  );

  const audioRef = useRef<{
    ctx: AudioContext;
    master: GainNode;
    filter: BiquadFilterNode;
  } | null>(null);

  // Stop & dispose Web Audio safely
  const stopAudio = () => {
    const a = audioRef.current;
    audioRef.current = null;
    if (!a) return;
    try {
      const now = a.ctx.currentTime;
      a.master.gain.cancelScheduledValues(now);
      a.master.gain.setTargetAtTime(0.0001, now, 0.08);
      window.setTimeout(() => {
        a.ctx.close().catch(() => {});
      }, 280);
    } catch {
      // ignore audio teardown errors
    }
  };

  // Start subtle PS2-inspired ambient pad via Web Audio API
  useEffect(() => {
    if (reducedMotion.current) return;
    let disposed = false;
    try {
      const AudioCtor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtor) return;
      const ctx = new AudioCtor();
      const master = ctx.createGain();
      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = 380;
      filter.Q.value = 1.6;

      master.gain.value = 0.0001;
      filter.connect(master);
      master.connect(ctx.destination);

      // Warm polyphonic swell (D2, A2, D3, E3, F#3)
      const freqs = [73.42, 110.0, 146.83, 164.81, 185.0];
      freqs.forEach((f, idx) => {
        const osc = ctx.createOscillator();
        const oscGain = ctx.createGain();
        osc.type = idx === 0 ? "sine" : "triangle";
        osc.frequency.value = f;
        osc.detune.value = (idx - 2) * 5;
        oscGain.gain.value = idx === 0 ? 0.34 : 0.16;
        osc.connect(oscGain);
        oscGain.connect(filter);
        osc.start();
      });

      const now = ctx.currentTime;
      master.gain.linearRampToValueAtTime(0.14, now + 1.4);
      master.gain.linearRampToValueAtTime(0.18, now + 4.8);
      filter.frequency.exponentialRampToValueAtTime(1650, now + 5.6);
      filter.frequency.exponentialRampToValueAtTime(520, now + 8.6);
      master.gain.linearRampToValueAtTime(0.0001, now + 8.85);

      if (ctx.state === "suspended") {
        ctx.resume().catch(() => {});
      }

      if (disposed) {
        ctx.close().catch(() => {});
        return;
      }
      audioRef.current = { ctx, master, filter };
    } catch {
      // silent fallback if audio context is unavailable or blocked
    }
    return () => {
      disposed = true;
      stopAudio();
    };
  }, []);

  // Mute / unmute toggle
  useEffect(() => {
    const a = audioRef.current;
    if (!a) return;
    try {
      const now = a.ctx.currentTime;
      a.master.gain.cancelScheduledValues(now);
      a.master.gain.setTargetAtTime(muted ? 0.0001 : 0.14, now, 0.08);
    } catch {
      // ignore
    }
  }, [muted]);

  // Keyboard skip
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" || e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        stopAudio();
        doneRef.current();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // 3D Canvas animation loop
  useEffect(() => {
    const isReduced = reducedMotion.current;
    const totalMs = isReduced ? REDUCED_DURATION_MS : DURATION_MS;
    const startTime = performance.now();

    if (isReduced) {
      let raf = 0;
      const tick = (now: number) => {
        const ms = now - startTime;
        setElapsed(ms / 1000);
        if (ms >= totalMs) {
          doneRef.current();
          return;
        }
        raf = window.requestAnimationFrame(tick);
      };
      raf = window.requestAnimationFrame(tick);
      return () => window.cancelAnimationFrame(raf);
    }

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const towers = buildTowers(`${hdLabel}|${overview?.counts.total ?? 42}`);
    const glassCubes = buildGlassCubes();

    let width = 0;
    let height = 0;
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);

    let rafId = 0;
    let lastUiSync = 0;
    const fovRad = (30 * Math.PI) / 180;
    const tanHalf = Math.tan(fovRad / 2);

    const project = (v: Vec3, camZ: number, camRoll: number) => {
      const dz = camZ - v.z;
      if (dz <= 0.8) return null;
      const cr = Math.cos(camRoll);
      const sr = Math.sin(camRoll);
      const rx = v.x * cr - v.y * sr;
      const ry = v.x * sr + v.y * cr;
      const scale = (height * 0.5) / (dz * tanHalf);
      return {
        x: width * 0.5 + rx * scale,
        y: height * 0.5 - ry * scale,
        dz,
      };
    };

    const render = (now: number) => {
      const ms = now - startTime;
      const t = ms / 1000;

      if (ms - lastUiSync > 32) {
        lastUiSync = ms;
        setElapsed(t);
      }

      if (ms >= totalMs) {
        stopAudio();
        doneRef.current();
        return;
      }

      // Camera path inspired by Kevin-Do/Playstation2Intro:
      // Phase 1 (0 - 4.5s): slow glide & gentle Z roll
      // Phase 2 (4.5 - 6.4s): rapid warp dive through towers
      // Phase 3 (6.4 - 9.0s): cosmic void + PS2 logo reveal
      let camZ = 108;
      let camRoll = 0;
      let sceneFade = 1;

      if (t < 4.5) {
        const p = t / 4.5;
        camZ = 108 - p * 14;
        camRoll = p * 0.16;
      } else if (t < 6.4) {
        const p = (t - 4.5) / 1.9;
        const ease = p * p * (2.4 - 1.4 * p);
        camZ = 94 - ease * 82;
        camRoll = 0.16 + ease * 1.29;
        if (t > 5.75) {
          sceneFade = clamp01(1 - (t - 5.75) / 0.65);
        }
      } else {
        camZ = 12;
        camRoll = 1.45;
        sceneFade = 0;
      }

      // Cosmic deep backdrop
      const bg = ctx.createRadialGradient(
        width * 0.5,
        height * 0.54,
        10,
        width * 0.5,
        height * 0.5,
        Math.max(width, height) * 0.72
      );
      if (t < 6.4) {
        bg.addColorStop(0, "#1d2740");
        bg.addColorStop(0.36, "#101627");
        bg.addColorStop(0.75, "#0b0d14");
        bg.addColorStop(1, "#040509");
      } else {
        const glow = clamp01(1 - (t - 6.4) / 2.2) * 0.55;
        bg.addColorStop(0, `rgba(22, 86, 198, ${glow})`);
        bg.addColorStop(0.45, "#040b18");
        bg.addColorStop(1, "#010205");
      }
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, width, height);

      // Draw 3D towers & glass cubes when visible
      if (sceneFade > 0.01) {
        const faces: QuadFace[] = [];
        const lightZ = camZ - 8;

        for (let i = 0; i < towers.length; i++) {
          const b = towers[i];
          const verts = boxVertices(b.x, b.y, b.z, b.w, b.h, b.d);
          const proj = verts.map((v) => project(v, camZ, camRoll));
          if (proj.some((p) => p === null)) continue;

          // Center-to-spotlight factor
          const dist2 = b.x * b.x + b.y * b.y;
          const spot = Math.max(0.28, 1 - dist2 / 95);
          const depthFog = clamp01(1 - (camZ - b.z) / 92);

          for (let f = 0; f < CUBE_FACES.length; f++) {
            const [a0, a1, a2, a3] = CUBE_FACES[f];
            const p0 = proj[a0]!;
            const p1 = proj[a1]!;
            const p2 = proj[a2]!;
            const p3 = proj[a3]!;

            // Simple screen-space winding check (skip back-facing quads)
            const cross =
              (p1.x - p0.x) * (p2.y - p0.y) - (p1.y - p0.y) * (p2.x - p0.x);
            if (cross >= 0) continue;

            const avgZ = (p0.dz + p1.dz + p2.dz + p3.dz) * 0.25;
            const isFront = f === 0;
            const isSide = f === 2 || f === 3;
            const shade = isFront ? 1.18 : isSide ? 0.72 : 0.88;
            const lVal = Math.min(
              92,
              Math.round((b.lum * shade * spot + (lightZ - b.z > 0 ? 10 : 0)) * (0.55 + depthFog * 0.45))
            );
            const alpha = Math.min(1, b.alpha * sceneFade * (isFront ? 0.95 : 0.78));
            const r = Math.max(12, Math.round(lVal * 2.05));
            const g = Math.max(18, Math.round(lVal * 2.25));
            const bl = Math.max(30, Math.round(lVal * 2.65));

            faces.push({
              pts: [
                { x: p0.x, y: p0.y },
                { x: p1.x, y: p1.y },
                { x: p2.x, y: p2.y },
                { x: p3.x, y: p3.y },
              ],
              depth: avgZ,
              fill: `rgba(${r}, ${g}, ${bl}, ${alpha.toFixed(3)})`,
              stroke: isFront
                ? `rgba(210, 232, 255, ${(0.34 * sceneFade).toFixed(3)})`
                : `rgba(110, 155, 220, ${(0.14 * sceneFade).toFixed(3)})`,
            });
          }
        }

        // Tumbling translucent glass cubes
        for (let i = 0; i < glassCubes.length; i++) {
          const c = glassCubes[i];
          const verts = boxVertices(c.x, c.y, c.z, c.size, c.size, c.size).map((v) =>
            rotateLocal(
              v,
              c.x,
              c.y,
              c.z,
              c.rx + t * c.drx,
              c.ry + t * c.dry,
              c.rz + t * c.drz
            )
          );
          const proj = verts.map((v) => project(v, camZ, camRoll));
          if (proj.some((p) => p === null)) continue;

          for (let f = 0; f < CUBE_FACES.length; f++) {
            const [a0, a1, a2, a3] = CUBE_FACES[f];
            const p0 = proj[a0]!;
            const p1 = proj[a1]!;
            const p2 = proj[a2]!;
            const p3 = proj[a3]!;
            const avgZ = (p0.dz + p1.dz + p2.dz + p3.dz) * 0.25;
            faces.push({
              pts: [
                { x: p0.x, y: p0.y },
                { x: p1.x, y: p1.y },
                { x: p2.x, y: p2.y },
                { x: p3.x, y: p3.y },
              ],
              depth: avgZ,
              fill: `rgba(110, 155, 220, ${(0.22 * sceneFade).toFixed(3)})`,
              stroke: `rgba(225, 242, 255, ${(0.62 * sceneFade).toFixed(3)})`,
            });
          }
        }

        // Back-to-front painter's sort
        faces.sort((a, b) => b.depth - a.depth);
        ctx.lineWidth = 0.8;
        for (let i = 0; i < faces.length; i++) {
          const face = faces[i];
          ctx.beginPath();
          ctx.moveTo(face.pts[0].x, face.pts[0].y);
          ctx.lineTo(face.pts[1].x, face.pts[1].y);
          ctx.lineTo(face.pts[2].x, face.pts[2].y);
          ctx.lineTo(face.pts[3].x, face.pts[3].y);
          ctx.closePath();
          ctx.fillStyle = face.fill;
          ctx.fill();
          if (face.stroke) {
            ctx.strokeStyle = face.stroke;
            ctx.stroke();
          }
        }

        // Atmospheric center mist bloom
        const mist = ctx.createRadialGradient(
          width * 0.5,
          height * 0.5,
          0,
          width * 0.5,
          height * 0.5,
          Math.min(width, height) * 0.5
        );
        mist.addColorStop(0, `rgba(130, 195, 255, ${(0.18 * sceneFade).toFixed(3)})`);
        mist.addColorStop(0.5, `rgba(30, 88, 200, ${(0.08 * sceneFade).toFixed(3)})`);
        mist.addColorStop(1, "rgba(0, 0, 0, 0)");
        ctx.fillStyle = mist;
        ctx.fillRect(0, 0, width, height);
      }

      // 4 DualShock-colored comet streaks during dive
      if (t >= 3.8 && t <= 6.5) {
        const diveP = clamp01((t - 3.8) / 2.7);
        const cx = width * 0.5;
        const cy = height * 0.5;
        const maxR = Math.hypot(width, height) * 0.55;
        for (let i = 0; i < COMETS.length; i++) {
          const cm = COMETS[i];
          const local = clamp01((diveP - cm.phase * 0.35) * cm.speed);
          if (local <= 0 || local >= 1) continue;
          const a = cm.angle + local * 1.9 + camRoll * 0.35;
          const rHead = 16 + local * maxR;
          const rTail = Math.max(8, rHead - 110 * (0.4 + local * 0.6));
          const x1 = cx + Math.cos(a) * rTail;
          const y1 = cy + Math.sin(a) * rTail;
          const x2 = cx + Math.cos(a) * rHead;
          const y2 = cy + Math.sin(a) * rHead;
          const grad = ctx.createLinearGradient(x1, y1, x2, y2);
          grad.addColorStop(0, "rgba(0,0,0,0)");
          grad.addColorStop(1, cm.color);
          ctx.strokeStyle = grad;
          ctx.lineWidth = 3;
          ctx.globalAlpha = Math.sin(local * Math.PI) * 0.9;
          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.lineTo(x2, y2);
          ctx.stroke();

          ctx.fillStyle = "#ffffff";
          ctx.beginPath();
          ctx.arc(x2, y2, 2.5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      }

      rafId = window.requestAnimationFrame(render);
    };

    rafId = window.requestAnimationFrame(render);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
    };
  }, [hdLabel, overview?.counts.total]);

  const driveLetter = hdRoot.slice(0, 2) || "H:";
  const isReduced = reducedMotion.current;

  const overlayFade = isReduced
    ? phaseOpacity(elapsed, 0, 0.35, 1.85, 2.4)
    : phaseOpacity(elapsed, 0, 0.3, 8.35, 9.0);

  const phase1Opacity = isReduced
    ? phaseOpacity(elapsed, 0, 0.35, 0.9, 1.3)
    : phaseOpacity(elapsed, 0.65, 1.4, 3.65, 4.35);

  const phase2Opacity = isReduced
    ? 0
    : phaseOpacity(elapsed, 4.4, 4.85, 5.95, 6.35);

  const phase3Opacity = isReduced
    ? phaseOpacity(elapsed, 1.05, 1.45, 2.0, 2.4)
    : phaseOpacity(elapsed, 6.45, 7.0, 8.2, 8.85);

  const diveSub = overview
    ? `${overview.counts.movies} FILMES · ${overview.counts.series} EPISÓDIOS · ${overview.counts.total} ITENS INDEXADOS`
    : "INICIALIZANDO NAVEGADOR OSDSYS 2.00";

  return (
    <div
      className="ps2-intro"
      style={{ opacity: overlayFade }}
      onClick={() => {
        stopAudio();
        doneRef.current();
      }}
      role="dialog"
      aria-label="Introdução PlayStation 2 RustyHD"
    >
      <canvas ref={canvasRef} className="ps2-intro__canvas" />

      {/* Phase 1 — Title & Mounting HD */}
      <div
        className="ps2-intro__stage"
        style={{
          opacity: phase1Opacity,
          transform: `scale(${0.96 + phase1Opacity * 0.04})`,
        }}
      >
        <div className="ps2-intro__title">RustyHD</div>
        <div className="ps2-intro__subtitle">
          SISTEMA DE ARQUIVO &amp; CINEMA PORTÁTIL
        </div>
        <div className="ps2-intro__telemetry">
          MONTANDO {hdLabel.toUpperCase()} ({driveLetter})
        </div>
      </div>

      {/* Phase 2 — Warp dive reading Memory Card */}
      <div
        className="ps2-intro__stage"
        style={{
          opacity: phase2Opacity,
          transform: `scale(${0.92 + phase2Opacity * 0.08})`,
        }}
      >
        <div className="ps2-intro__dive-line">
          LENDO MEMORY CARD · PREPARANDO ACERVO...
        </div>
        <div className="ps2-intro__dive-sub">{diveSub}</div>
      </div>

      {/* Phase 3 — Final PS2 Logo reveal */}
      <div
        className="ps2-intro__stage ps2-intro__logo-lockup"
        style={{
          opacity: phase3Opacity,
          transform: `scale(${0.94 + phase3Opacity * 0.06})`,
        }}
      >
        {phase3Opacity > 0.01 && <Ps2Logo variant="hero" animated={!isReduced} />}
        <div className="ps2-intro__ready">
          Unidade pronta · {hdLabel} ({driveLetter})
        </div>
      </div>

      {/* Bottom HUD */}
      <div className="ps2-intro__hud">
        {!isReduced ? (
          <button
            type="button"
            className="ps2-intro__mute-btn"
            onClick={(e) => {
              e.stopPropagation();
              setMuted((m) => !m);
            }}
            title={muted ? "Ativar áudio" : "Silenciar áudio"}
          >
            {muted ? <VolumeX size={14} /> : <Volume2 size={14} />}
            <span>{muted ? "Mudo" : "Áudio"}</span>
          </button>
        ) : (
          <span />
        )}

        <div className="ps2-intro__skip">
          <Ps2Glyph name="cross" size={12} />
          <span>Clique ou Esc para pular</span>
        </div>
      </div>
    </div>
  );
};
