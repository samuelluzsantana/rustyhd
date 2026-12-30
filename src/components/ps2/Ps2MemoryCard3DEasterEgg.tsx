import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { Pause, Play, RotateCcw, X } from "lucide-react";
import { Ps2Glyph } from "./Ps2Visuals";

export interface Ps2MemoryCard3DProps {
  hdLabel: string;
  capacityGb: string;
  onClose: () => void;
}

type ShellColorId = "lime" | "blue" | "crimson" | "smoke" | "purple";

interface ShellPreset {
  id: ShellColorId;
  name: string;
  swatch: string;
  color: number;
  attenuation: number;
  backdropInner: string;
  backdropOuter: string;
  brandInk: string;
  labelInk: string;
  embossInk: string;
}

const SHELL_PRESETS: ShellPreset[] = [
  {
    id: "lime",
    name: "Emerald Lime",
    swatch: "#9cff1a",
    color: 0xa2ff18,
    attenuation: 0x5ab800,
    backdropInner: "#a4ac86",
    backdropOuter: "#6a7254",
    brandInk: "#10398a",
    labelInk: "rgba(235, 250, 210, 0.88)",
    embossInk: "rgba(50, 88, 0, 0.5)",
  },
  {
    id: "blue",
    name: "Island Blue",
    swatch: "#1d86ff",
    color: 0x1d86ff,
    attenuation: 0x003fb8,
    backdropInner: "#1e3a6b",
    backdropOuter: "#081022",
    brandInk: "#9ad8ff",
    labelInk: "rgba(230, 245, 255, 0.92)",
    embossInk: "rgba(180, 224, 255, 0.42)",
  },
  {
    id: "crimson",
    name: "Crimson Red",
    swatch: "#ff2a4b",
    color: 0xff2a4b,
    attenuation: 0x9c001d,
    backdropInner: "#4e1b26",
    backdropOuter: "#16070b",
    brandInk: "#ffd3da",
    labelInk: "rgba(255, 232, 236, 0.9)",
    embossInk: "rgba(255, 195, 206, 0.4)",
  },
  {
    id: "smoke",
    name: "Crystal Smoke",
    swatch: "#a7b4c8",
    color: 0xb2becf,
    attenuation: 0x3b4352,
    backdropInner: "#3b4250",
    backdropOuter: "#111319",
    brandInk: "#66bfff",
    labelInk: "rgba(240, 244, 250, 0.92)",
    embossInk: "rgba(220, 230, 245, 0.42)",
  },
  {
    id: "purple",
    name: "Cosmic Purple",
    swatch: "#a855f7",
    color: 0xa855f7,
    attenuation: 0x521882,
    backdropInner: "#43376c",
    backdropOuter: "#161128",
    brandInk: "#d8b4fe",
    labelInk: "rgba(246, 238, 255, 0.92)",
    embossInk: "rgba(220, 190, 255, 0.4)",
  },
];

// Card dimensions (world units)
const CARD_W = 2.24;
const CARD_H = 3.16;
const CARD_DEPTH = 0.34;
const BEVEL_T = 0.048;

function createStudioEnvMap(renderer: THREE.WebGLRenderer): THREE.Texture {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x283034);

  const makePanel = (
    w: number,
    h: number,
    color: number,
    intensity: number,
    pos: [number, number, number],
    lookAt: [number, number, number]
  ) => {
    const geo = new THREE.PlaneGeometry(w, h);
    const mat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(color).multiplyScalar(intensity),
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(...pos);
    mesh.lookAt(...lookAt);
    envScene.add(mesh);
    return { geo, mat };
  };

  const parts = [
    makePanel(18, 12, 0xfff8e7, 2.4, [0, 10, 8], [0, 0, 0]), // warm overhead softbox
    makePanel(14, 14, 0xdcf4ff, 1.9, [-12, 3, 6], [0, 0, 0]), // cool left key reflector
    makePanel(14, 10, 0x80d8ff, 1.6, [12, 2, 4], [0, 0, 0]), // cyan right rim
    makePanel(16, 10, 0xe8ffd8, 1.2, [0, -10, 6], [0, 0, 0]), // bottom bounce
    makePanel(14, 10, 0xffffff, 1.5, [0, 4, -12], [0, 0, 0]), // back rim for bevels
  ];

  const rt = pmrem.fromScene(envScene, 0.04);
  parts.forEach((p) => {
    p.geo.dispose();
    p.mat.dispose();
  });
  pmrem.dispose();
  return rt.texture;
}

function createMemoryCardShape(): THREE.Shape {
  const hw = CARD_W / 2;
  const hh = CARD_H / 2;
  const topR = 0.08;
  const botR = 0.28;

  const shape = new THREE.Shape();
  // Start top-left (after corner arc)
  shape.moveTo(-hw + topR, hh);
  shape.lineTo(hw - topR, hh);
  shape.quadraticCurveTo(hw, hh, hw, hh - topR);

  // Right side: straight upper lip, then 5 scalloped grip notches
  const gripTop = -0.02;
  const gripBottom = -1.06;
  const notches = 5;
  const step = (gripTop - gripBottom) / notches;
  shape.lineTo(hw, gripTop);
  for (let i = 0; i < notches; i++) {
    const y0 = gripTop - i * step;
    const yMid = y0 - step * 0.5;
    const y1 = y0 - step;
    shape.quadraticCurveTo(hw - 0.11, yMid, hw, y1);
  }

  // Right bottom rounded corner
  shape.lineTo(hw, -hh + botR);
  shape.quadraticCurveTo(hw, -hh, hw - botR, -hh);

  // Bottom edge
  shape.lineTo(-hw + botR, -hh);
  shape.quadraticCurveTo(-hw, -hh, -hw, -hh + botR);

  // Left side: 5 scalloped grip notches going upward
  shape.lineTo(-hw, gripBottom);
  for (let i = 0; i < notches; i++) {
    const y0 = gripBottom + i * step;
    const yMid = y0 + step * 0.5;
    const y1 = y0 + step;
    shape.quadraticCurveTo(-hw + 0.11, yMid, -hw, y1);
  }

  // Left upper side back to top-left corner
  shape.lineTo(-hw, hh - topR);
  shape.quadraticCurveTo(-hw, hh, -hw + topR, hh);

  return shape;
}

function createPcbTexture(): THREE.CanvasTexture {
  const w = 512;
  const h = 600;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;

  // Dark emerald fiberglass solder mask
  const grad = ctx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, "#102318");
  grad.addColorStop(0.5, "#0b1a12");
  grad.addColorStop(1, "#0d1f15");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Subtle weave pattern
  ctx.strokeStyle = "rgba(80, 145, 95, 0.08)";
  ctx.lineWidth = 1;
  for (let y = 0; y < h; y += 8) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  // Copper/gold PCB bus traces
  ctx.strokeStyle = "rgba(182, 208, 128, 0.28)";
  ctx.lineWidth = 2;
  for (let i = 0; i < 18; i++) {
    const x = 42 + i * 24;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 90 + (i % 5) * 28);
    ctx.lineTo(x + (i % 2 === 0 ? 18 : -18), 150 + (i % 4) * 32);
    ctx.lineTo(x + (i % 2 === 0 ? 18 : -18), h - 30);
    ctx.stroke();
  }

  // Gold edge connector fingers at top
  ctx.fillStyle = "#d9b44a";
  for (let i = 0; i < 9; i++) {
    ctx.fillRect(66 + i * 44, 0, 24, 52);
  }

  // Gold test vias
  ctx.fillStyle = "#c8b25a";
  const vias = [
    [40, 180], [472, 180], [72, 340], [430, 310],
    [110, 490], [390, 480], [250, 520], [180, 140], [320, 160],
  ];
  vias.forEach(([vx, vy]) => {
    ctx.beginPath();
    ctx.arc(vx, vy, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#08120c";
    ctx.beginPath();
    ctx.arc(vx, vy, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#c8b25a";
  });

  // Silkscreen markings
  ctx.fillStyle = "rgba(220, 240, 225, 0.55)";
  ctx.font = "bold 18px monospace";
  ctx.fillText("SCPH-10020", 30, 558);
  ctx.font = "14px monospace";
  ctx.fillText("RUSTYHD · MAGICGATE", 285, 558);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createChipTexture(title: string, line2: string): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 192;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#16181a";
  ctx.fillRect(0, 0, 256, 192);

  // Subtle sheen
  ctx.strokeStyle = "rgba(255,255,255,0.08)";
  ctx.lineWidth = 4;
  ctx.strokeRect(6, 6, 244, 180);

  // Pin 1 dimple
  ctx.fillStyle = "rgba(255,255,255,0.18)";
  ctx.beginPath();
  ctx.arc(28, 30, 7, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "rgba(215, 220, 228, 0.62)";
  ctx.font = "bold 22px monospace";
  ctx.fillText(title, 30, 92);
  ctx.font = "15px monospace";
  ctx.fillStyle = "rgba(180, 190, 200, 0.45)";
  ctx.fillText(line2, 30, 122);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function drawFrontSilkscreen(
  canvas: HTMLCanvasElement,
  preset: ShellPreset,
  classicMode: boolean,
  capacityGb: string,
  hdLabel: string
) {
  const w = canvas.width;
  const h = canvas.height;
  const ctx = canvas.getContext("2d")!;
  ctx.clearRect(0, 0, w, h);

  // Subtle molded panel seam across middle
  ctx.strokeStyle = "rgba(255, 255, 255, 0.24)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(w * 0.08, h * 0.56);
  ctx.lineTo(w * 0.92, h * 0.56);
  ctx.stroke();

  ctx.strokeStyle = "rgba(0, 0, 0, 0.14)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(w * 0.08, h * 0.56 + 3);
  ctx.lineTo(w * 0.92, h * 0.56 + 3);
  ctx.stroke();

  // Top center insertion arrow
  ctx.fillStyle = "rgba(255, 255, 255, 0.34)";
  ctx.beginPath();
  ctx.moveTo(w * 0.5 - 32, h * 0.075);
  ctx.lineTo(w * 0.5 + 32, h * 0.075);
  ctx.lineTo(w * 0.5, h * 0.115);
  ctx.closePath();
  ctx.fill();

  // Stylized PS mark + PlayStation 2 wordmark
  ctx.save();
  ctx.fillStyle = preset.brandInk;
  ctx.strokeStyle = preset.brandInk;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";

  // Simplified iconic PS silhouette
  ctx.font = "900 italic 118px 'Helvetica Neue', Arial, sans-serif";
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText("PS", w * 0.125, h * 0.22);

  // Underline sweep
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(w * 0.12, h * 0.268);
  ctx.quadraticCurveTo(w * 0.21, h * 0.282, w * 0.29, h * 0.264);
  ctx.stroke();

  // "PlayStation 2"
  ctx.font = "italic 700 84px 'Helvetica Neue', Arial, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText("PlayStation", w * 0.34, h * 0.225);
  ctx.font = "italic 800 94px 'Helvetica Neue', Arial, sans-serif";
  ctx.fillText("2", w * 0.815, h * 0.226);
  ctx.restore();

  // Capacity (8MB classic or HD GB)
  ctx.save();
  ctx.fillStyle = preset.labelInk;
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  const numStr = classicMode ? "8" : capacityGb;
  const unitStr = classicMode ? "MB" : "GB";

  ctx.font = classicMode
    ? "700 208px 'Helvetica Neue', Arial, sans-serif"
    : "700 172px 'Helvetica Neue', Arial, sans-serif";
  const numWidth = ctx.measureText(numStr).width;
  ctx.font = "700 82px 'Helvetica Neue', Arial, sans-serif";
  const unitWidth = ctx.measureText(unitStr).width;
  const totalCapW = numWidth + unitWidth + 8;
  const startX = (w - totalCapW) / 2;

  ctx.textAlign = "left";
  ctx.font = classicMode
    ? "700 208px 'Helvetica Neue', Arial, sans-serif"
    : "700 172px 'Helvetica Neue', Arial, sans-serif";
  ctx.fillText(numStr, startX, h * 0.405);
  ctx.font = "700 82px 'Helvetica Neue', Arial, sans-serif";
  ctx.fillText(unitStr, startX + numWidth + 8, h * 0.405);

  ctx.textAlign = "center";
  ctx.font = "600 66px 'Helvetica Neue', Arial, sans-serif";
  ctx.fillText("MEMORY CARD", w * 0.5, h * 0.468);

  ctx.font = "italic 700 44px 'Helvetica Neue', Arial, sans-serif";
  ctx.fillText("MAGICGATE", w * 0.5, h * 0.525);
  ctx.restore();

  // Embossed lower brand stamp
  ctx.save();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const bottomText = classicMode ? "SONY" : "RUSTYHD";
  ctx.font = "800 96px Georgia, 'Times New Roman', serif";
  ctx.fillStyle = "rgba(255, 255, 255, 0.24)";
  ctx.fillText(bottomText, w * 0.5, h * 0.855 - 2);
  ctx.fillStyle = preset.embossInk;
  ctx.fillText(bottomText, w * 0.5, h * 0.855 + 2);

  if (!classicMode && hdLabel) {
    ctx.font = "600 38px 'Helvetica Neue', Arial, sans-serif";
    ctx.fillStyle = preset.labelInk;
    ctx.fillText(hdLabel.slice(0, 22), w * 0.5, h * 0.92);
  }
  ctx.restore();
}

function createBackTexture(hdLabel: string): THREE.CanvasTexture {
  const w = 512;
  const h = 720;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  ctx.clearRect(0, 0, w, h);

  // Subtle recessed back label rectangle
  ctx.fillStyle = "rgba(18, 22, 24, 0.34)";
  ctx.strokeStyle = "rgba(255, 255, 255, 0.2)";
  ctx.lineWidth = 3;
  ctx.fillRect(56, 175, w - 112, 315);
  ctx.strokeRect(56, 175, w - 112, 315);

  ctx.fillStyle = "rgba(235, 245, 255, 0.65)";
  ctx.textAlign = "center";
  ctx.font = "bold 24px 'Helvetica Neue', Arial, sans-serif";
  ctx.fillText("MEMORY CARD", w / 2, 245);
  ctx.font = "18px monospace";
  ctx.fillStyle = "rgba(210, 228, 240, 0.55)";
  ctx.fillText("MODEL NO. SCPH-10020", w / 2, 290);
  ctx.fillText("RUSTYHD PORTABLE EDITION", w / 2, 326);
  ctx.fillText(hdLabel.slice(0, 22).toUpperCase(), w / 2, 366);
  ctx.font = "italic bold 22px 'Helvetica Neue', Arial, sans-serif";
  ctx.fillText("MAGICGATE", w / 2, 422);
  ctx.font = "14px monospace";
  ctx.fillText("MADE IN PORTABLE HD", w / 2, 456);

  // Subtle rear screw indents
  const screws = [
    [92, 92],
    [w - 92, 92],
    [92, h - 102],
    [w - 92, h - 102],
  ];
  screws.forEach(([sx, sy]) => {
    ctx.strokeStyle = "rgba(255,255,255,0.22)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(sx, sy, 14, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(sx - 6, sy);
    ctx.lineTo(sx + 6, sy);
    ctx.moveTo(sx, sy - 6);
    ctx.lineTo(sx, sy + 6);
    ctx.stroke();
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const Ps2MemoryCard3DEasterEgg: React.FC<Ps2MemoryCard3DProps> = ({
  hdLabel,
  capacityGb,
  onClose,
}) => {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const [colorId, setColorId] = useState<ShellColorId>("lime");
  const [classicMode, setClassicMode] = useState(true);
  const [autoSpin, setAutoSpin] = useState(true);

  const activePreset =
    SHELL_PRESETS.find((p) => p.id === colorId) ?? SHELL_PRESETS[0];

  // Refs synced into the animation loop without rebuilding the WebGL scene
  const autoSpinRef = useRef(autoSpin);
  autoSpinRef.current = autoSpin;
  const shellMatRef = useRef<THREE.MeshPhysicalMaterial | null>(null);
  const guideMatRef = useRef<THREE.MeshPhysicalMaterial | null>(null);
  const frontCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const frontTexRef = useRef<THREE.CanvasTexture | null>(null);
  const resetViewRef = useRef<(() => void) | null>(null);

  // Update shell material + front silkscreen when preset or classic/HD toggle changes
  useEffect(() => {
    const shell = shellMatRef.current;
    if (shell) {
      shell.color.setHex(activePreset.color);
      shell.attenuationColor.setHex(activePreset.attenuation);
      shell.needsUpdate = true;
    }
    const guide = guideMatRef.current;
    if (guide) {
      guide.color.setHex(activePreset.color);
      guide.attenuationColor.setHex(activePreset.attenuation);
      guide.needsUpdate = true;
    }
    if (frontCanvasRef.current && frontTexRef.current) {
      drawFrontSilkscreen(
        frontCanvasRef.current,
        activePreset,
        classicMode,
        capacityGb,
        hdLabel
      );
      frontTexRef.current.needsUpdate = true;
    }
  }, [activePreset, classicMode, capacityGb, hdLabel]);

  // Escape to close
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [onClose]);

  // Build Three.js scene once
  useEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(wrap.clientWidth, wrap.clientHeight);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    wrap.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const envTex = createStudioEnvMap(renderer);
    scene.environment = envTex;

    const camera = new THREE.PerspectiveCamera(
      34,
      Math.max(1, wrap.clientWidth) / Math.max(1, wrap.clientHeight),
      0.1,
      60
    );
    camera.position.set(0, 0.15, 5.8);

    // Studio lighting rig
    const keyLight = new THREE.DirectionalLight(0xfffbe8, 2.2);
    keyLight.position.set(4, 6, 6);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x88e0ff, 1.35);
    rimLight.position.set(-5, 3, -5);
    scene.add(rimLight);

    const bottomFill = new THREE.PointLight(0xffffff, 1.6, 18);
    bottomFill.position.set(0, -4.5, 4);
    scene.add(bottomFill);

    const ambient = new THREE.AmbientLight(0xffffff, 0.45);
    scene.add(ambient);

    const disposables: Array<{ dispose: () => void }> = [envTex];
    const cardGroup = new THREE.Group();
    cardGroup.rotation.set(0.22, -0.35, -0.2);
    scene.add(cardGroup);

    // 1. Translucent Outer Shell
    const shellShape = createMemoryCardShape();
    const shellGeo = new THREE.ExtrudeGeometry(shellShape, {
      depth: CARD_DEPTH,
      bevelEnabled: true,
      bevelThickness: BEVEL_T,
      bevelSize: 0.042,
      bevelSegments: 5,
      curveSegments: 18,
    });
    shellGeo.center();
    disposables.push(shellGeo);

    const shellMat = new THREE.MeshPhysicalMaterial({
      color: activePreset.color,
      attenuationColor: new THREE.Color(activePreset.attenuation),
      attenuationDistance: 1.35,
      transmission: 0.84,
      transparent: true,
      opacity: 1,
      ior: 1.5,
      thickness: 0.9,
      roughness: 0.14,
      metalness: 0.0,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
      envMapIntensity: 1.45,
      side: THREE.FrontSide,
    });
    shellMatRef.current = shellMat;
    disposables.push(shellMat);

    const shellMesh = new THREE.Mesh(shellGeo, shellMat);
    shellMesh.renderOrder = 2;
    cardGroup.add(shellMesh);

    // 2. Top 3 guide channel ridges
    const guideMat = new THREE.MeshPhysicalMaterial({
      color: activePreset.color,
      attenuationColor: new THREE.Color(activePreset.attenuation),
      attenuationDistance: 1.0,
      transmission: 0.65,
      transparent: true,
      opacity: 0.92,
      roughness: 0.18,
      clearcoat: 0.9,
    });
    guideMatRef.current = guideMat;
    disposables.push(guideMat);

    const ridgeGeo = new THREE.BoxGeometry(0.085, 0.72, 0.04);
    disposables.push(ridgeGeo);
    [-0.56, 0.0, 0.56].forEach((rx) => {
      const r = new THREE.Mesh(ridgeGeo, guideMat);
      r.position.set(rx, CARD_H / 2 - 0.36, CARD_DEPTH / 2 + 0.015);
      r.renderOrder = 3;
      cardGroup.add(r);
    });

    // 3. Top connector slot & 9 gold contact pins
    const slotGeo = new THREE.BoxGeometry(1.74, 0.11, 0.18);
    const slotMat = new THREE.MeshStandardMaterial({
      color: 0x0b0c0e,
      roughness: 0.75,
      metalness: 0.1,
    });
    const slotMesh = new THREE.Mesh(slotGeo, slotMat);
    slotMesh.position.set(0, CARD_H / 2 - 0.03, 0);
    cardGroup.add(slotMesh);
    disposables.push(slotGeo, slotMat);

    const pinGeo = new THREE.BoxGeometry(0.095, 0.04, 0.1);
    const pinMat = new THREE.MeshStandardMaterial({
      color: 0xe6be58,
      metalness: 0.92,
      roughness: 0.22,
    });
    disposables.push(pinGeo, pinMat);
    for (let i = 0; i < 9; i++) {
      const pin = new THREE.Mesh(pinGeo, pinMat);
      pin.position.set(-0.72 + i * 0.18, CARD_H / 2 - 0.01, 0.01);
      cardGroup.add(pin);
    }

    // 4. Four internal corner mounting posts
    const postGeo = new THREE.CylinderGeometry(0.085, 0.085, CARD_DEPTH * 0.92, 16);
    postGeo.rotateX(Math.PI / 2);
    const postMat = new THREE.MeshStandardMaterial({
      color: 0xc2d4b0,
      transparent: true,
      opacity: 0.38,
      roughness: 0.35,
    });
    disposables.push(postGeo, postMat);
    [
      [-0.86, 1.24],
      [0.86, 1.24],
      [-0.84, -1.2],
      [0.84, -1.2],
    ].forEach(([px, py]) => {
      const post = new THREE.Mesh(postGeo, postMat);
      post.position.set(px, py, 0);
      cardGroup.add(post);
    });

    // 5. Internal Dark PCB Circuit Board
    const pcbTex = createPcbTexture();
    const pcbGeo = new THREE.BoxGeometry(1.66, 1.92, 0.055);
    const pcbMat = new THREE.MeshStandardMaterial({
      map: pcbTex,
      roughness: 0.62,
      metalness: 0.18,
    });
    const pcbMesh = new THREE.Mesh(pcbGeo, pcbMat);
    pcbMesh.position.set(0, 0.42, 0);
    pcbMesh.renderOrder = 1;
    cardGroup.add(pcbMesh);
    disposables.push(pcbTex, pcbGeo, pcbMat);

    // NAND Flash IC & MagicGate Controller IC on front & back of PCB
    const nandTex = createChipTexture("TOSHIBA", "TC58F 8MB");
    const nandGeo = new THREE.BoxGeometry(0.96, 0.74, 0.068);
    const nandMat = new THREE.MeshStandardMaterial({
      map: nandTex,
      roughness: 0.52,
      metalness: 0.12,
    });
    const nandFront = new THREE.Mesh(nandGeo, nandMat);
    nandFront.position.set(-0.08, 0.38, 0.052);
    cardGroup.add(nandFront);

    const ctrlTex = createChipTexture("MAGIC", "CXD9611");
    const ctrlGeo = new THREE.BoxGeometry(0.42, 0.42, 0.058);
    const ctrlMat = new THREE.MeshStandardMaterial({
      map: ctrlTex,
      roughness: 0.5,
      metalness: 0.15,
    });
    const ctrlBack = new THREE.Mesh(ctrlGeo, ctrlMat);
    ctrlBack.position.set(0.18, 0.62, -0.05);
    cardGroup.add(ctrlBack);

    const nandBack = new THREE.Mesh(nandGeo, nandMat);
    nandBack.position.set(-0.18, -0.05, -0.052);
    cardGroup.add(nandBack);

    disposables.push(nandTex, nandGeo, nandMat, ctrlTex, ctrlGeo, ctrlMat);

    // Tiny SMD capacitors
    const smdGeo = new THREE.BoxGeometry(0.12, 0.06, 0.04);
    const smdMat = new THREE.MeshStandardMaterial({
      color: 0xb8b298,
      metalness: 0.65,
      roughness: 0.3,
    });
    disposables.push(smdGeo, smdMat);
    [
      [0.52, 0.2],
      [0.52, 0.42],
      [0.52, 0.64],
      [-0.58, -0.22],
      [-0.36, -0.22],
      [0.12, -0.26],
      [0.42, -0.26],
    ].forEach(([cx, cy]) => {
      const smd = new THREE.Mesh(smdGeo, smdMat);
      smd.position.set(cx, cy, 0.044);
      cardGroup.add(smd);
    });

    // 6. Front Silkscreen Overlay
    const frontCanvas = document.createElement("canvas");
    frontCanvas.width = 1024;
    frontCanvas.height = 1440;
    drawFrontSilkscreen(frontCanvas, activePreset, classicMode, capacityGb, hdLabel);
    const frontTex = new THREE.CanvasTexture(frontCanvas);
    frontTex.colorSpace = THREE.SRGBColorSpace;
    frontTex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    frontCanvasRef.current = frontCanvas;
    frontTexRef.current = frontTex;

    const frontGeo = new THREE.PlaneGeometry(CARD_W * 0.99, CARD_H * 0.99);
    const frontMat = new THREE.MeshBasicMaterial({
      map: frontTex,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    });
    const frontPlane = new THREE.Mesh(frontGeo, frontMat);
    frontPlane.position.set(0, 0, CARD_DEPTH / 2 + BEVEL_T + 0.004);
    frontPlane.renderOrder = 4;
    cardGroup.add(frontPlane);
    disposables.push(frontTex, frontGeo, frontMat);

    // 7. Rear Molded Label Overlay
    const backTex = createBackTexture(hdLabel);
    const backMat = new THREE.MeshBasicMaterial({
      map: backTex,
      transparent: true,
      depthWrite: false,
    });
    const backPlane = new THREE.Mesh(frontGeo, backMat);
    backPlane.rotation.y = Math.PI;
    backPlane.position.set(0, 0, -(CARD_DEPTH / 2 + BEVEL_T + 0.004));
    backPlane.renderOrder = 4;
    cardGroup.add(backPlane);
    disposables.push(backTex, backMat);

    // Pointer orbit + wheel zoom + double-click reset
    let dragging = false;
    let lastX = 0;
    let lastY = 0;
    let velX = 0;
    let velY = 0;
    let targetZoom = 5.8;

    const resetView = () => {
      cardGroup.rotation.set(0.22, -0.35, -0.2);
      velX = 0;
      velY = 0;
      targetZoom = 5.8;
    };
    resetViewRef.current = resetView;

    const dom = renderer.domElement;
    const onPointerDown = (e: PointerEvent) => {
      dragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
      velX = 0;
      velY = 0;
      dom.setPointerCapture?.(e.pointerId);
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!dragging) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      velY = dx * 0.008;
      velX = dy * 0.008;
      cardGroup.rotation.y += velY;
      cardGroup.rotation.x += velX;
    };
    const onPointerUp = (e: PointerEvent) => {
      dragging = false;
      dom.releasePointerCapture?.(e.pointerId);
    };
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      targetZoom = Math.max(3.8, Math.min(8.8, targetZoom + e.deltaY * 0.0035));
    };
    const onDblClick = () => resetView();

    dom.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    dom.addEventListener("wheel", onWheel, { passive: false });
    dom.addEventListener("dblclick", onDblClick);

    const onResize = () => {
      if (!wrap) return;
      const w = Math.max(1, wrap.clientWidth);
      const h = Math.max(1, wrap.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener("resize", onResize);

    // Animation loop
    let rafId = 0;
    let lastTime = performance.now();
    const startTime = lastTime;

    const animate = (now: number) => {
      rafId = window.requestAnimationFrame(animate);
      const delta = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      const elapsed = (now - startTime) / 1000;

      if (!dragging) {
        if (Math.abs(velY) > 0.0001 || Math.abs(velX) > 0.0001) {
          cardGroup.rotation.y += velY;
          cardGroup.rotation.x += velX;
          velX *= 0.94;
          velY *= 0.94;
        } else if (autoSpinRef.current) {
          cardGroup.rotation.y += delta * 0.65;
        }
      }

      cardGroup.position.y = Math.sin(elapsed * 1.4) * 0.075;
      camera.position.z += (targetZoom - camera.position.z) * 0.1;

      renderer.render(scene, camera);
    };
    rafId = window.requestAnimationFrame(animate);

    return () => {
      window.cancelAnimationFrame(rafId);
      dom.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      dom.removeEventListener("wheel", onWheel);
      dom.removeEventListener("dblclick", onDblClick);
      window.removeEventListener("resize", onResize);

      shellMatRef.current = null;
      guideMatRef.current = null;
      frontCanvasRef.current = null;
      frontTexRef.current = null;
      resetViewRef.current = null;

      disposables.forEach((d) => d.dispose());
      renderer.dispose();
      if (dom.parentNode === wrap) {
        wrap.removeChild(dom);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div
      className="ps2-mc3d-overlay"
      style={{
        background: `radial-gradient(circle at 50% 45%, ${activePreset.backdropInner} 0%, ${activePreset.backdropOuter} 100%)`,
      }}
      role="dialog"
      aria-label="Easter Egg Memory Card 3D"
    >
      <div ref={wrapRef} className="ps2-mc3d-canvas-wrap" />

      {/* Top HUD */}
      <div className="ps2-mc3d-topbar">
        <div className="ps2-mc3d-title-group">
          <span className="ps2-mc3d-kicker">EASTER EGG · MEMORY CARD 3D</span>
          <span className="ps2-mc3d-badge">THREE.JS WEBGL</span>
        </div>

        <button
          type="button"
          className="ps2-mc3d-close"
          onClick={onClose}
          title="Fechar (Esc)"
        >
          <X size={16} />
        </button>
      </div>

      {/* Bottom Floating Controls */}
      <div className="ps2-mc3d-controls-wrap">
        <div className="ps2-mc3d-controls">
          <div className="ps2-mc3d-swatches" role="group" aria-label="Cor da carcaça">
            {SHELL_PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                className={`ps2-mc3d-swatch ${p.id === colorId ? "active" : ""}`}
                style={{ background: p.swatch }}
                onClick={() => setColorId(p.id)}
                title={p.name}
                aria-label={p.name}
              />
            ))}
          </div>

          <span className="ps2-mc3d-sep" />

          <button
            type="button"
            className="ps2-mc3d-btn"
            onClick={() => setClassicMode((v) => !v)}
            title="Alternar entre 8 MB Clássico e capacidade do HD"
          >
            {classicMode ? "8 MB Clássico" : `${capacityGb} GB HD`}
          </button>

          <button
            type="button"
            className="ps2-mc3d-btn"
            onClick={() => setAutoSpin((v) => !v)}
            title="Ativar ou pausar rotação automática"
          >
            {autoSpin ? <Pause size={12} /> : <Play size={12} />}
            <span>{autoSpin ? "Girar: ON" : "Girar: OFF"}</span>
          </button>

          <button
            type="button"
            className="ps2-mc3d-btn"
            onClick={() => resetViewRef.current?.()}
            title="Resetar ângulo e zoom (duplo clique)"
          >
            <RotateCcw size={12} />
          </button>
        </div>

        <div className="ps2-mc3d-hint">
          <Ps2Glyph name="circle" size={11} />
          <span>Arraste para girar 360° · Scroll para zoom · Esc para fechar</span>
        </div>
      </div>
    </div>
  );
};

export default Ps2MemoryCard3DEasterEgg;
