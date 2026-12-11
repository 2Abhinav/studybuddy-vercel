import React, { useEffect, useRef } from "react";

export type JarvisVisualState = "idle" | "listening" | "thinking" | "speaking" | "empathy";

export interface JarvisSubsystemNode {
  id: string;
  label: string;
  subtitle: string;
  color: string;
  rgb: [number, number, number];
  /** Desktop percentage position kept strictly in upper/outer ring so center core & bottom HUD never collide */
  desktopPos: { top: string; left: string };
  prompt: string;
  clusterIndex: number;
}

export const JARVIS_SUBSYSTEMS: JarvisSubsystemNode[] = [
  {
    id: "wellness",
    label: "MIND WELLNESS",
    subtitle: "calm · motivation · care",
    color: "#FB7185",
    rgb: [251, 113, 133],
    desktopPos: { top: "16%", left: "34%" },
    prompt: "I'm feeling stressed and low on energy right now. Talk me through calming down and taking one gentle tiny step forward.",
    clusterIndex: 4,
  },
  {
    id: "memory",
    label: "MEMORY CORTEX",
    subtitle: "notes · summaries · recall",
    color: "#22D3EE",
    rgb: [34, 211, 238],
    desktopPos: { top: "21%", left: "66%" },
    prompt: "Summarize my active notes cleanly and pull out the 5 most important key terms.",
    clusterIndex: 0,
  },
  {
    id: "recall",
    label: "RECALL LAB",
    subtitle: "flashcards · mock quiz",
    color: "#A78BFA",
    rgb: [167, 139, 250],
    desktopPos: { top: "36%", left: "17%" },
    prompt: "Create a quick 5-question practice quiz or flashcards from my weakest study topics right now.",
    clusterIndex: 3,
  },
  {
    id: "academic",
    label: "ACADEMIC CORE",
    subtitle: "vtu sgpa · cgpa · insights",
    color: "#60A5FA",
    rgb: [96, 165, 250],
    desktopPos: { top: "35%", left: "81%" },
    prompt: "Review my current VTU SGPA/CGPA progress and tell me what subject needs priority attention.",
    clusterIndex: 5,
  },
  {
    id: "planner",
    label: "PLANNER OPS",
    subtitle: "tasks · deadlines · plans",
    color: "#F59E0B",
    rgb: [245, 158, 11],
    desktopPos: { top: "53%", left: "19%" },
    prompt: "Check my pending planner tasks and exams, and build a realistic step-by-step plan for tonight.",
    clusterIndex: 1,
  },
  {
    id: "focus",
    label: "FOCUS ENGINE",
    subtitle: "timer · ambience · zen",
    color: "#34D399",
    rgb: [52, 211, 153],
    desktopPos: { top: "53%", left: "78%" },
    prompt: "Start a 25 minute focused study timer and turn on calming rain ambience so I can lock in.",
    clusterIndex: 2,
  },
];

interface Particle3D {
  bx: number;
  by: number;
  bz: number;
  cluster: number;
  size: number;
  phase: number;
  speed: number;
}

interface EdgePair {
  a: number;
  b: number;
  cluster: number;
}

interface Filament {
  angle: number;
  tilt: number;
  len: number;
  cluster: number;
  speed: number;
  phase: number;
}

interface JarvisConstellationProps {
  visualState: JarvisVisualState;
  audioLevel: number; // 0..1 real-time mic or neural speech amplitude
  activeCluster: number | null;
  minimalHud: boolean;
  telemetry?: Partial<Record<string, string>>;
  onSelectSubsystem: (node: JarvisSubsystemNode) => void;
}

export const JarvisConstellation: React.FC<JarvisConstellationProps> = ({
  visualState,
  audioLevel,
  activeCluster,
  minimalHud,
  telemetry,
  onSelectSubsystem,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef({ visualState, audioLevel, activeCluster, minimalHud });
  const pointerRef = useRef({ x: 0, y: 0, tx: 0, ty: 0 });

  useEffect(() => {
    stateRef.current = { visualState, audioLevel, activeCluster, minimalHud };
  }, [visualState, audioLevel, activeCluster, minimalHud]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const paletteRgb: Array<[number, number, number]> = [
      [34, 211, 238],  // Cyan - Memory
      [245, 158, 11],  // Amber - Planner
      [52, 211, 153],  // Emerald - Focus
      [167, 139, 250], // Violet - Recall
      [251, 113, 133], // Rose - Wellness
      [96, 165, 250],  // Blue - Academic
    ];

    // Cluster orbital centers matching our 6 floating subsystem nodes cleanly
    const clusterCenters: Array<[number, number, number]> = [
      [0.32, -0.52, 0.25],  // Memory top-right
      [-0.64, 0.22, 0.3],   // Planner lower-left
      [0.62, 0.22, -0.18],  // Focus lower-right
      [-0.74, -0.22, 0.22], // Recall mid-left
      [-0.24, -0.62, -0.22],// Wellness top-left
      [0.74, -0.2, 0.16],   // Academic mid-right
    ];

    const particles: Particle3D[] = [];
    const totalPerCluster = 32;
    for (let c = 0; c < clusterCenters.length; c++) {
      const [cx, cy, cz] = clusterCenters[c];
      for (let i = 0; i < totalPerCluster; i++) {
        const theta = i * 2.399963 + c * 0.65;
        const r = 0.1 + Math.sqrt((i + 1) / totalPerCluster) * 0.44;
        const jitterZ = Math.sin(i * 2.1 + c) * 0.36;
        particles.push({
          bx: cx * 0.82 + Math.cos(theta) * r * 0.68,
          by: cy * 0.82 + Math.sin(theta) * r * 0.6,
          bz: cz * 0.82 + jitterZ * 0.55,
          cluster: c,
          size: i % 5 === 0 ? 2.5 : 1.3 + (i % 3) * 0.38,
          phase: i * 0.43 + c * 1.1,
          speed: 0.65 + (i % 4) * 0.24,
        });
      }
    }

    // Outer ambient cosmic dust particles
    for (let i = 0; i < 48; i++) {
      const ang = (i / 48) * Math.PI * 2;
      const tilt = Math.sin(i * 1.9) * 0.35;
      const rad = 0.88 + (i % 4) * 0.1;
      particles.push({
        bx: Math.cos(ang) * rad,
        by: Math.sin(ang) * rad * 0.48 + tilt * 0.25,
        bz: Math.sin(ang + 1.2) * rad * 0.58,
        cluster: i % 6,
        size: 1.4,
        phase: i * 0.31,
        speed: 0.36,
      });
    }

    // High-energy shooting starburst filaments radiating from core (faithfully evoking Axon reference image)
    const filaments: Filament[] = Array.from({ length: 34 }, (_, i) => ({
      angle: (i / 34) * Math.PI * 2 + (i % 3) * 0.14,
      tilt: Math.sin(i * 2.7) * 0.45,
      len: 0.52 + (i % 5) * 0.16,
      cluster: i % 6,
      speed: 0.45 + (i % 4) * 0.18,
      phase: i * 0.85,
    }));

    // Synaptic mesh edges within clusters and core bridges
    const edges: EdgePair[] = [];
    for (let i = 0; i < particles.length; i++) {
      for (let j = i + 1; j < particles.length; j++) {
        const dx = particles[i].bx - particles[j].bx;
        const dy = particles[i].by - particles[j].by;
        const dz = particles[i].bz - particles[j].bz;
        const d2 = dx * dx + dy * dy + dz * dz;
        const sameCluster = particles[i].cluster === particles[j].cluster;
        if ((sameCluster && d2 < 0.082) || (!sameCluster && d2 < 0.045 && (i + j) % 3 === 0)) {
          edges.push({ a: i, b: j, cluster: particles[i].cluster });
        }
      }
    }

    // Distant starfield
    const stars = Array.from({ length: 90 }, (_, i) => ({
      x: (Math.sin(i * 91.7) + 1) * 0.5,
      y: (Math.cos(i * 47.3) + 1) * 0.5,
      a: 0.1 + (i % 6) * 0.055,
      r: i % 4 === 0 ? 1.35 : 0.75,
    }));

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let width = 0;
    let height = 0;
    let smoothLevel = 0;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      width = Math.max(300, rect.width);
      height = Math.max(320, rect.height);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    let rafId = 0;
    let angle = 0;
    let lastTime = performance.now();

    const onPointerMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      pointerRef.current.tx = ((e.clientX - rect.left) / rect.width - 0.5) * 0.34;
      pointerRef.current.ty = ((e.clientY - rect.top) / rect.height - 0.5) * 0.24;
    };
    window.addEventListener("pointermove", onPointerMove, { passive: true });

    const renderFrame = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      const t = now * 0.001;

      const { visualState: vs, audioLevel: rawLvl, activeCluster: ac, minimalHud: minHud } = stateRef.current;

      // Smooth reactive envelope so the orb breathes organically
      smoothLevel += (rawLvl - smoothLevel) * 0.22;
      pointerRef.current.x += (pointerRef.current.tx - pointerRef.current.x) * 0.06;
      pointerRef.current.y += (pointerRef.current.ty - pointerRef.current.y) * 0.06;

      const rotSpeed =
        vs === "thinking" ? 0.55 : vs === "speaking" ? 0.28 : vs === "listening" ? 0.22 : 0.095;
      angle += dt * rotSpeed;

      const energy =
        vs === "listening"
          ? 0.28 + Math.min(0.98, smoothLevel * 1.6)
          : vs === "speaking"
            ? 0.3 + Math.max(smoothLevel * 1.4, (Math.sin(t * 8.5) * 0.5 + 0.5) * 0.35)
            : vs === "thinking"
              ? 0.45 + Math.sin(t * 5.2) * 0.22
              : vs === "empathy"
                ? 0.22 + Math.sin(t * 2) * 0.07
                : 0.14 + Math.sin(t * 1.5) * 0.035;

      // Deep space background gradient
      const gradBg = ctx.createRadialGradient(
        width * 0.5,
        height * 0.42,
        10,
        width * 0.5,
        height * 0.45,
        Math.max(width, height) * 0.74
      );
      if (vs === "empathy") {
        gradBg.addColorStop(0, "rgba(44, 18, 32, 0.96)");
        gradBg.addColorStop(0.45, "rgba(10, 14, 24, 0.98)");
        gradBg.addColorStop(1, "#04060B");
      } else {
        gradBg.addColorStop(0, "rgba(18, 28, 46, 0.94)");
        gradBg.addColorStop(0.48, "rgba(8, 12, 20, 0.98)");
        gradBg.addColorStop(1, "#04060B");
      }
      ctx.fillStyle = gradBg;
      ctx.fillRect(0, 0, width, height);

      // Subtle starlight
      for (const s of stars) {
        ctx.fillStyle = `rgba(215, 232, 255, ${s.a + Math.sin(t * 1.1 + s.x * 10) * 0.04})`;
        ctx.beginPath();
        ctx.arc(s.x * width, s.y * height, s.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Position center cleanly slightly above midpoint so bottom HUD & cards stay balanced
      const cxScreen = width * 0.5;
      const cyScreen = height * (width < 640 ? 0.39 : 0.43);
      const scale = Math.min(width, height) * (width < 640 ? 0.38 : 0.42) * (1 + energy * 0.09);

      // Sweeping dotted orbital Saturn-like ring (#4ADE80 emerald / rose on empathy)
      const ringRadiusX = scale * 1.24;
      const ringRadiusY = scale * 0.39;
      ctx.save();
      ctx.translate(cxScreen, cyScreen + scale * 0.06);
      ctx.rotate(-0.18 + Math.sin(t * 0.22) * 0.04);
      for (let i = 0; i < 72; i++) {
        const a = (i / 72) * Math.PI * 2 + angle * 0.32;
        const rx = Math.cos(a) * ringRadiusX;
        const ry = Math.sin(a) * ringRadiusY;
        const frontFade = Math.sin(a) > 0 ? 0.72 : 0.22;
        ctx.fillStyle =
          vs === "empathy"
            ? `rgba(251, 113, 133, ${frontFade * 0.72})`
            : `rgba(74, 222, 128, ${frontFade * 0.75})`;
        ctx.beginPath();
        ctx.arc(rx, ry, i % 4 === 0 ? 2.2 : 1.15, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Long radial telemetry rays extending toward outer edges
      ctx.save();
      ctx.lineWidth = 0.7;
      for (let r = 0; r < 12; r++) {
        const rayAngle = (r / 12) * Math.PI * 2 + angle * 0.12;
        ctx.strokeStyle = `rgba(180, 210, 255, ${0.055 + (r % 2) * 0.035})`;
        ctx.beginPath();
        ctx.moveTo(cxScreen, cyScreen);
        ctx.lineTo(
          cxScreen + Math.cos(rayAngle) * Math.max(width, height) * 0.8,
          cyScreen + Math.sin(rayAngle) * Math.max(width, height) * 0.8
        );
        ctx.stroke();
      }
      ctx.restore();

      // Shooting starburst energy filaments radiating from solar core
      ctx.save();
      for (const f of filaments) {
        const fa = f.angle + angle * 0.35 + Math.sin(t * 0.5 + f.phase) * 0.05;
        const fLen = scale * f.len * (1 + energy * 0.28 + Math.sin(t * f.speed + f.phase) * 0.1);
        const rgb = paletteRgb[f.cluster];
        const endX = cxScreen + Math.cos(fa) * fLen;
        const endY = cyScreen + Math.sin(fa) * fLen * 0.78 + Math.sin(f.phase) * scale * f.tilt * 0.12;
        const lg = ctx.createLinearGradient(cxScreen, cyScreen, endX, endY);
        lg.addColorStop(0, `rgba(255, 245, 225, ${0.32 + energy * 0.2})`);
        lg.addColorStop(0.55, `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${0.26 + energy * 0.18})`);
        lg.addColorStop(1, `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, 0)`);
        ctx.strokeStyle = lg;
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.moveTo(cxScreen, cyScreen);
        ctx.lineTo(endX, endY);
        ctx.stroke();
      }
      ctx.restore();

      // Project 3D particle nodes
      const yaw = angle + pointerRef.current.x;
      const pitch = 0.22 + pointerRef.current.y + Math.sin(t * 0.4) * 0.05;
      const cosY = Math.cos(yaw);
      const sinY = Math.sin(yaw);
      const cosP = Math.cos(pitch);
      const sinP = Math.sin(pitch);

      const projected: Array<{ x: number; y: number; z: number; scaleFactor: number; cluster: number; size: number }> =
        new Array(particles.length);

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        const pulse = 1 + Math.sin(t * p.speed + p.phase) * (0.04 + energy * 0.13);
        const px = p.bx * pulse;
        const py = p.by * pulse;
        const pz = p.bz * pulse;

        const x1 = px * cosY - pz * sinY;
        const z1 = px * sinY + pz * cosY;
        const y2 = py * cosP - z1 * sinP;
        const z2 = py * sinP + z1 * cosP;

        const perspective = 2.6 / (2.6 - z2 * 0.9);
        projected[i] = {
          x: cxScreen + x1 * scale * perspective,
          y: cyScreen + y2 * scale * perspective,
          z: z2,
          scaleFactor: perspective,
          cluster: p.cluster,
          size: p.size * perspective,
        };
      }

      // Synaptic wireframe links
      ctx.lineWidth = 0.78;
      for (const e of edges) {
        const pa = projected[e.a];
        const pb = projected[e.b];
        const rgb = paletteRgb[e.cluster] || paletteRgb[0];
        const highlight = ac === e.cluster ? 1.55 : ac === null ? 1 : 0.55;
        const depthAlpha = Math.max(0.11, Math.min(0.75, ((pa.z + pb.z) * 0.25 + 0.45) * highlight));
        ctx.strokeStyle = `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${depthAlpha})`;
        ctx.beginPath();
        ctx.moveTo(pa.x, pa.y);
        ctx.lineTo(pb.x, pb.y);
        ctx.stroke();
      }

      // Glowing particles
      for (let i = 0; i < projected.length; i++) {
        const pt = projected[i];
        const rgb = paletteRgb[pt.cluster] || paletteRgb[0];
        const highlight = ac === pt.cluster ? 1.45 : ac === null ? 1 : 0.6;
        const alpha = Math.max(0.32, Math.min(0.98, (pt.z * 0.35 + 0.75) * highlight));
        ctx.fillStyle = `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${alpha})`;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, Math.max(0.95, pt.size * (1 + energy * 0.24)), 0, Math.PI * 2);
        ctx.fill();
      }

      // Desktop subtle leader lines tying each HUD badge toward center constellation
      if (!minHud && width >= 768) {
        ctx.save();
        ctx.setLineDash([3, 4]);
        ctx.lineWidth = 0.8;
        for (const node of JARVIS_SUBSYSTEMS) {
          const nx = (parseFloat(node.desktopPos.left) / 100) * width;
          const ny = (parseFloat(node.desktopPos.top) / 100) * height;
          const rgb = node.rgb;
          ctx.strokeStyle = `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${ac === node.clusterIndex ? 0.55 : 0.22})`;
          ctx.beginPath();
          ctx.moveTo(cxScreen + (nx - cxScreen) * 0.28, cyScreen + (ny - cyScreen) * 0.28);
          ctx.lineTo(nx, ny);
          ctx.stroke();
        }
        ctx.restore();
      }

      // Central Luminous Supernova Core
      const coreR = Math.min(width, height) * (0.165 + energy * 0.09);
      const coreGlow = ctx.createRadialGradient(cxScreen, cyScreen, 2, cxScreen, cyScreen, coreR * 2.2);
      if (vs === "listening") {
        coreGlow.addColorStop(0, "rgba(255, 255, 255, 1)");
        coreGlow.addColorStop(0.18, "rgba(165, 243, 252, 0.92)");
        coreGlow.addColorStop(0.45, "rgba(34, 211, 238, 0.35)");
        coreGlow.addColorStop(1, "rgba(34, 211, 238, 0)");
      } else if (vs === "empathy") {
        coreGlow.addColorStop(0, "rgba(255, 245, 247, 0.98)");
        coreGlow.addColorStop(0.22, "rgba(253, 164, 175, 0.88)");
        coreGlow.addColorStop(0.5, "rgba(251, 113, 133, 0.32)");
        coreGlow.addColorStop(1, "rgba(251, 113, 133, 0)");
      } else if (vs === "thinking") {
        coreGlow.addColorStop(0, "rgba(255, 252, 235, 1)");
        coreGlow.addColorStop(0.2, "rgba(253, 224, 71, 0.9)");
        coreGlow.addColorStop(0.48, "rgba(245, 158, 11, 0.36)");
        coreGlow.addColorStop(1, "rgba(245, 158, 11, 0)");
      } else {
        coreGlow.addColorStop(0, "rgba(255, 252, 244, 1)");
        coreGlow.addColorStop(0.2, "rgba(254, 215, 170, 0.9)");
        coreGlow.addColorStop(0.46, "rgba(251, 146, 60, 0.32)");
        coreGlow.addColorStop(0.76, "rgba(167, 139, 250, 0.14)");
        coreGlow.addColorStop(1, "rgba(56, 189, 248, 0)");
      }
      ctx.fillStyle = coreGlow;
      ctx.beginPath();
      ctx.arc(cxScreen, cyScreen, coreR * 2.2, 0, Math.PI * 2);
      ctx.fill();

      // Dynamic Live Audio Waveform Corona around the Core when listening or speaking
      if (vs === "listening" || vs === "speaking" || vs === "thinking") {
        const bars = 48;
        const baseRingR = coreR * 0.62;
        ctx.save();
        ctx.lineCap = "round";
        ctx.lineWidth = 1.6;
        for (let b = 0; b < bars; b++) {
          const theta = (b / bars) * Math.PI * 2 + t * (vs === "thinking" ? 2.2 : 0.75);
          const wave =
            vs === "thinking"
              ? Math.sin(t * 7 + b * 0.7) * 0.5 + 0.5
              : Math.min(1, energy * (0.55 + Math.sin(t * 14 + b * 0.9) * 0.45));
          const amp = 4 + wave * 24;
          ctx.strokeStyle =
            vs === "listening"
              ? `rgba(34, 211, 238, ${0.42 + wave * 0.48})`
              : vs === "thinking"
                ? `rgba(251, 191, 36, ${0.4 + wave * 0.45})`
                : `rgba(253, 224, 71, ${0.42 + wave * 0.48})`;
          ctx.beginPath();
          ctx.moveTo(cxScreen + Math.cos(theta) * baseRingR, cyScreen + Math.sin(theta) * baseRingR);
          ctx.lineTo(
            cxScreen + Math.cos(theta) * (baseRingR + amp),
            cyScreen + Math.sin(theta) * (baseRingR + amp)
          );
          ctx.stroke();
        }
        ctx.restore();
      }

      rafId = requestAnimationFrame(renderFrame);
    };

    rafId = requestAnimationFrame(renderFrame);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      window.removeEventListener("pointermove", onPointerMove);
    };
  }, []);

  return (
    <div className="absolute inset-0 overflow-hidden select-none">
      <canvas ref={canvasRef} className="w-full h-full block" />

      {/* Desktop / Tablet Non-Overlapping Spatial Subsystem HUD Badges */}
      {!minimalHud && (
        <div className="hidden md:block pointer-events-none absolute inset-0">
          {JARVIS_SUBSYSTEMS.map((node) => {
            const isHighlighted = activeCluster === node.clusterIndex;
            return (
              <button
                key={node.id}
                type="button"
                onClick={() => onSelectSubsystem(node)}
                style={{
                  top: node.desktopPos.top,
                  left: node.desktopPos.left,
                  borderColor: isHighlighted ? node.color : `rgba(${node.rgb.join(",")}, 0.52)`,
                  boxShadow: isHighlighted
                    ? `0 0 26px rgba(${node.rgb.join(",")}, 0.45), inset 0 0 12px rgba(${node.rgb.join(",")}, 0.18)`
                    : `0 4px 20px rgba(0,0,0,0.55), 0 0 14px rgba(${node.rgb.join(",")}, 0.16)`,
                }}
                className="pointer-events-auto group absolute -translate-x-1/2 -translate-y-1/2 rounded-[6px] border bg-[#070B12]/84 backdrop-blur-md px-3 py-1.5 text-left transition-all duration-200 hover:scale-105 cursor-pointer"
              >
                <div
                  style={{ color: node.color }}
                  className="font-mono-tabular text-[10.5px] font-bold tracking-[0.11em] uppercase flex items-center gap-1.5 whitespace-nowrap"
                >
                  <span
                    style={{ backgroundColor: node.color, boxShadow: `0 0 8px ${node.color}` }}
                    className="w-1.5 h-1.5 rounded-full shrink-0"
                  />
                  {node.label}
                </div>
                <div className="font-mono-tabular text-[10px] text-slate-300/85 tracking-wide whitespace-nowrap mt-0.5">
                  {telemetry?.[node.id] || node.subtitle}
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
