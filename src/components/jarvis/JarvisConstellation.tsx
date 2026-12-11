import React, { useEffect, useRef } from "react";

export type JarvisVisualState = "idle" | "listening" | "thinking" | "speaking" | "empathy";

export interface JarvisSubsystemNode {
  id: string;
  label: string;
  subtitle: string;
  color: string;
  rgb: [number, number, number];
  /** Desktop percentage position (top/left inside stage) matching constellation clusters */
  desktopPos: { top: string; left: string };
  prompt: string;
  clusterIndex: number;
}

export const JARVIS_SUBSYSTEMS: JarvisSubsystemNode[] = [
  {
    id: "memory",
    label: "MEMORY CORTEX",
    subtitle: "notes · summaries · recall",
    color: "#22D3EE",
    rgb: [34, 211, 238],
    desktopPos: { top: "24%", left: "53%" },
    prompt: "Summarize my active notes cleanly and pull out the 5 most important key terms.",
    clusterIndex: 0,
  },
  {
    id: "planner",
    label: "PLANNER OPS",
    subtitle: "tasks · deadlines · plans",
    color: "#F59E0B",
    rgb: [245, 158, 11],
    desktopPos: { top: "73%", left: "48%" },
    prompt: "Check my pending planner tasks and exams, and build a realistic step-by-step plan for tonight.",
    clusterIndex: 1,
  },
  {
    id: "focus",
    label: "FOCUS ENGINE",
    subtitle: "timer · ambience · zen",
    color: "#34D399",
    rgb: [52, 211, 153],
    desktopPos: { top: "73%", left: "73%" },
    prompt: "Start a 25 minute focused study timer and turn on calming rain ambience so I can lock in.",
    clusterIndex: 2,
  },
  {
    id: "recall",
    label: "RECALL LAB",
    subtitle: "flashcards · mock quiz",
    color: "#A78BFA",
    rgb: [167, 139, 250],
    desktopPos: { top: "48%", left: "12%" },
    prompt: "Create a quick 5-question practice quiz or flashcards from my weakest study topics right now.",
    clusterIndex: 3,
  },
  {
    id: "wellness",
    label: "MIND WELLNESS",
    subtitle: "calm · motivation · care",
    color: "#FB7185",
    rgb: [251, 113, 133],
    desktopPos: { top: "17%", left: "44%" },
    prompt: "I'm feeling stressed and low on energy right now. Talk me through calming down and taking one tiny step forward.",
    clusterIndex: 4,
  },
  {
    id: "academic",
    label: "ACADEMIC CORE",
    subtitle: "vtu sgpa · cgpa · insights",
    color: "#60A5FA",
    rgb: [96, 165, 250],
    desktopPos: { top: "43%", left: "74%" },
    prompt: "Review my current VTU SGPA/CGPA progress and tell me what subject needs priority attention.",
    clusterIndex: 5,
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

interface JarvisConstellationProps {
  visualState: JarvisVisualState;
  audioLevel: number; // 0..1 live microphone / speech amplitude
  activeCluster: number | null;
  minimalHud: boolean;
  onSelectSubsystem: (node: JarvisSubsystemNode) => void;
}

export const JarvisConstellation: React.FC<JarvisConstellationProps> = ({
  visualState,
  audioLevel,
  activeCluster,
  minimalHud,
  onSelectSubsystem,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef({ visualState, audioLevel, activeCluster });
  const pointerRef = useRef({ x: 0, y: 0, tx: 0, ty: 0 });

  useEffect(() => {
    stateRef.current = { visualState, audioLevel, activeCluster };
  }, [visualState, audioLevel, activeCluster]);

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

    // Cluster orbital centers around luminous solar core
    const clusterCenters: Array<[number, number, number]> = [
      [0.18, -0.58, 0.25],
      [0.05, 0.56, 0.35],
      [0.64, 0.45, -0.2],
      [-0.68, 0.08, 0.25],
      [-0.12, -0.72, -0.25],
      [0.68, -0.15, 0.15],
    ];

    // Build deterministic spatial constellation nodes + synaptic links
    const particles: Particle3D[] = [];
    const totalPerCluster = 28;
    for (let c = 0; c < clusterCenters.length; c++) {
      const [cx, cy, cz] = clusterCenters[c];
      for (let i = 0; i < totalPerCluster; i++) {
        const theta = (i * 2.399963) + c * 0.7;
        const r = 0.14 + Math.sqrt((i + 1) / totalPerCluster) * 0.42;
        const jitterZ = Math.sin(i * 1.9 + c) * 0.36;
        particles.push({
          bx: cx * 0.85 + Math.cos(theta) * r * 0.72,
          by: cy * 0.85 + Math.sin(theta) * r * 0.65,
          bz: cz * 0.85 + jitterZ * 0.55,
          cluster: c,
          size: i % 5 === 0 ? 2.4 : 1.35 + (i % 3) * 0.4,
          phase: i * 0.47 + c * 1.3,
          speed: 0.6 + (i % 4) * 0.22,
        });
      }
    }

    // Add outer ambient golden/white halo dust nodes
    for (let i = 0; i < 42; i++) {
      const ang = (i / 42) * Math.PI * 2;
      const tilt = Math.sin(i * 1.7) * 0.35;
      const rad = 0.86 + (i % 3) * 0.11;
      particles.push({
        bx: Math.cos(ang) * rad,
        by: Math.sin(ang) * rad * 0.52 + tilt * 0.28,
        bz: Math.sin(ang + 1.1) * rad * 0.6,
        cluster: i % 6,
        size: 1.5,
        phase: i * 0.3,
        speed: 0.35,
      });
    }

    // Precompute synaptic edges within each cluster & sparse cross-links through the core
    const edges: EdgePair[] = [];
    for (let i = 0; i < particles.length; i++) {
      for (let j = i + 1; j < particles.length; j++) {
        const dx = particles[i].bx - particles[j].bx;
        const dy = particles[i].by - particles[j].by;
        const dz = particles[i].bz - particles[j].bz;
        const d2 = dx * dx + dy * dy + dz * dz;
        const sameCluster = particles[i].cluster === particles[j].cluster;
        if ((sameCluster && d2 < 0.085) || (!sameCluster && d2 < 0.042 && (i + j) % 3 === 0)) {
          edges.push({ a: i, b: j, cluster: particles[i].cluster });
        }
      }
    }

    // Distant background starfield specks
    const stars = Array.from({ length: 75 }, (_, i) => ({
      x: ((Math.sin(i * 91.7) + 1) * 0.5),
      y: ((Math.cos(i * 47.3) + 1) * 0.5),
      a: 0.12 + (i % 5) * 0.06,
      r: i % 4 === 0 ? 1.3 : 0.8,
    }));

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let width = 0;
    let height = 0;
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
      pointerRef.current.tx = ((e.clientX - rect.left) / rect.width - 0.5) * 0.38;
      pointerRef.current.ty = ((e.clientY - rect.top) / rect.height - 0.5) * 0.28;
    };
    window.addEventListener("pointermove", onPointerMove, { passive: true });

    const renderFrame = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      const t = now * 0.001;

      const { visualState: vs, audioLevel: lvl, activeCluster: ac } = stateRef.current;

      // Smooth pointer parallax easing
      pointerRef.current.x += (pointerRef.current.tx - pointerRef.current.x) * 0.06;
      pointerRef.current.y += (pointerRef.current.ty - pointerRef.current.y) * 0.06;

      // Spin speed & energy surge driven by real voice state
      const rotSpeed =
        vs === "thinking" ? 0.55 : vs === "speaking" ? 0.32 : vs === "listening" ? 0.24 : 0.11;
      angle += dt * rotSpeed;

      const energy =
        vs === "listening"
          ? 0.28 + Math.min(0.95, lvl * 1.45)
          : vs === "speaking"
            ? 0.34 + (Math.sin(t * 9.5) * 0.5 + 0.5) * 0.42
            : vs === "thinking"
              ? 0.42 + Math.sin(t * 5.2) * 0.2
              : vs === "empathy"
                ? 0.22 + Math.sin(t * 2.1) * 0.08
                : 0.14 + Math.sin(t * 1.6) * 0.04;

      // Deep space background with subtle ambient bloom
      const gradBg = ctx.createRadialGradient(
        width * 0.5,
        height * 0.5,
        10,
        width * 0.5,
        height * 0.5,
        Math.max(width, height) * 0.72
      );
      if (vs === "empathy") {
        gradBg.addColorStop(0, "rgba(42, 18, 30, 0.96)");
        gradBg.addColorStop(0.45, "rgba(10, 14, 24, 0.98)");
        gradBg.addColorStop(1, "#04060B");
      } else {
        gradBg.addColorStop(0, "rgba(18, 28, 44, 0.92)");
        gradBg.addColorStop(0.48, "rgba(8, 12, 20, 0.98)");
        gradBg.addColorStop(1, "#04060B");
      }
      ctx.fillStyle = gradBg;
      ctx.fillRect(0, 0, width, height);

      // Subtle background starlight
      for (const s of stars) {
        ctx.fillStyle = `rgba(210, 228, 255, ${s.a + Math.sin(t * 1.2 + s.x * 10) * 0.05})`;
        ctx.beginPath();
        ctx.arc(s.x * width, s.y * height, s.r, 0, Math.PI * 2);
        ctx.fill();
      }

      const cxScreen = width * 0.5;
      const cyScreen = height * (width < 640 ? 0.42 : 0.49);
      const scale = Math.min(width, height) * (width < 640 ? 0.39 : 0.43) * (1 + energy * 0.08);

      // Faint cosmic dotted orbital ring (green/cyan inspired by reference UI)
      const ringRadiusX = scale * 1.18;
      const ringRadiusY = scale * 0.42;
      ctx.save();
      ctx.translate(cxScreen, cyScreen + scale * 0.08);
      ctx.rotate(-0.18 + Math.sin(t * 0.25) * 0.05);
      for (let i = 0; i < 64; i++) {
        const a = (i / 64) * Math.PI * 2 + angle * 0.35;
        const rx = Math.cos(a) * ringRadiusX;
        const ry = Math.sin(a) * ringRadiusY;
        const frontFade = Math.sin(a) > 0 ? 0.65 : 0.2;
        ctx.fillStyle =
          vs === "empathy"
            ? `rgba(251, 113, 133, ${frontFade * 0.72})`
            : `rgba(74, 222, 128, ${frontFade * 0.72})`;
        ctx.beginPath();
        ctx.arc(rx, ry, i % 4 === 0 ? 2.1 : 1.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Long radial telemetry rays extending outward subtly (signature of reference HUD)
      ctx.save();
      ctx.lineWidth = 0.7;
      for (let r = 0; r < 10; r++) {
        const rayAngle = (r / 10) * Math.PI * 2 + angle * 0.14;
        ctx.strokeStyle = `rgba(180, 210, 255, ${0.06 + (r % 2) * 0.04})`;
        ctx.beginPath();
        ctx.moveTo(cxScreen, cyScreen);
        ctx.lineTo(
          cxScreen + Math.cos(rayAngle) * Math.max(width, height) * 0.75,
          cyScreen + Math.sin(rayAngle) * Math.max(width, height) * 0.75
        );
        ctx.stroke();
      }
      ctx.restore();

      // Project all 3D particles with yaw + pitch rotation
      const yaw = angle + pointerRef.current.x;
      const pitch = 0.24 + pointerRef.current.y + Math.sin(t * 0.4) * 0.06;
      const cosY = Math.cos(yaw);
      const sinY = Math.sin(yaw);
      const cosP = Math.cos(pitch);
      const sinP = Math.sin(pitch);

      const projected: Array<{ x: number; y: number; z: number; scaleFactor: number; cluster: number; size: number }> =
        new Array(particles.length);

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        const pulse = 1 + Math.sin(t * p.speed + p.phase) * (0.04 + energy * 0.11);
        const px = p.bx * pulse;
        const py = p.by * pulse;
        const pz = p.bz * pulse;

        // Rotate Y then X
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

      // Draw synaptic constellation edges
      ctx.lineWidth = 0.75;
      for (const e of edges) {
        const pa = projected[e.a];
        const pb = projected[e.b];
        const rgb = paletteRgb[e.cluster] || paletteRgb[0];
        const highlight = ac === e.cluster ? 1.55 : ac === null ? 1 : 0.55;
        const depthAlpha = Math.max(0.1, Math.min(0.7, ((pa.z + pb.z) * 0.25 + 0.42) * highlight));
        ctx.strokeStyle = `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${depthAlpha})`;
        ctx.beginPath();
        ctx.moveTo(pa.x, pa.y);
        ctx.lineTo(pb.x, pb.y);
        ctx.stroke();
      }

      // Draw particles sorted back-to-front lightly
      for (let i = 0; i < projected.length; i++) {
        const pt = projected[i];
        const rgb = paletteRgb[pt.cluster] || paletteRgb[0];
        const highlight = ac === pt.cluster ? 1.4 : ac === null ? 1 : 0.6;
        const alpha = Math.max(0.28, Math.min(0.98, (pt.z * 0.35 + 0.72) * highlight));
        ctx.fillStyle = `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${alpha})`;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, Math.max(0.9, pt.size * (1 + energy * 0.2)), 0, Math.PI * 2);
        ctx.fill();
      }

      // Central Luminous Solar / Neural Core (matches the radiant flare in the reference images!)
      const coreR = Math.min(width, height) * (0.17 + energy * 0.085);
      const coreGlow = ctx.createRadialGradient(cxScreen, cyScreen, 2, cxScreen, cyScreen, coreR * 2.1);
      if (vs === "listening") {
        coreGlow.addColorStop(0, "rgba(255, 255, 255, 0.98)");
        coreGlow.addColorStop(0.18, "rgba(165, 243, 252, 0.88)");
        coreGlow.addColorStop(0.45, "rgba(34, 211, 238, 0.32)");
        coreGlow.addColorStop(1, "rgba(34, 211, 238, 0)");
      } else if (vs === "empathy") {
        coreGlow.addColorStop(0, "rgba(255, 245, 247, 0.96)");
        coreGlow.addColorStop(0.22, "rgba(253, 164, 175, 0.85)");
        coreGlow.addColorStop(0.5, "rgba(251, 113, 133, 0.28)");
        coreGlow.addColorStop(1, "rgba(251, 113, 133, 0)");
      } else if (vs === "thinking") {
        coreGlow.addColorStop(0, "rgba(255, 252, 235, 0.98)");
        coreGlow.addColorStop(0.2, "rgba(253, 224, 71, 0.88)");
        coreGlow.addColorStop(0.48, "rgba(245, 158, 11, 0.34)");
        coreGlow.addColorStop(1, "rgba(245, 158, 11, 0)");
      } else {
        coreGlow.addColorStop(0, "rgba(255, 252, 242, 0.98)");
        coreGlow.addColorStop(0.19, "rgba(254, 215, 170, 0.86)");
        coreGlow.addColorStop(0.45, "rgba(251, 146, 60, 0.28)");
        coreGlow.addColorStop(0.75, "rgba(167, 139, 250, 0.12)");
        coreGlow.addColorStop(1, "rgba(56, 189, 248, 0)");
      }
      ctx.fillStyle = coreGlow;
      ctx.beginPath();
      ctx.arc(cxScreen, cyScreen, coreR * 2.1, 0, Math.PI * 2);
      ctx.fill();

      // Dynamic outer pulse halo ring while listening / speaking
      if (vs === "listening" || vs === "speaking" || vs === "thinking") {
        const ringPulse = coreR * (0.72 + ((t * 1.4) % 1) * 0.95);
        const ringAlpha = Math.max(0, 0.45 * (1 - ((t * 1.4) % 1)));
        ctx.strokeStyle =
          vs === "listening"
            ? `rgba(34, 211, 238, ${ringAlpha})`
            : vs === "thinking"
              ? `rgba(245, 158, 11, ${ringAlpha})`
              : `rgba(253, 224, 71, ${ringAlpha})`;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(cxScreen, cyScreen, ringPulse, 0, Math.PI * 2);
        ctx.stroke();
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

      {/* Desktop / Tablet Floating Spatial Subsystem HUD Badges */}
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
                  borderColor: isHighlighted ? node.color : `rgba(${node.rgb.join(",")}, 0.48)`,
                  boxShadow: isHighlighted
                    ? `0 0 22px rgba(${node.rgb.join(",")}, 0.42), inset 0 0 12px rgba(${node.rgb.join(",")}, 0.16)`
                    : `0 0 12px rgba(${node.rgb.join(",")}, 0.18)`,
                }}
                className="pointer-events-auto group absolute -translate-x-1/2 -translate-y-1/2 rounded-[5px] border bg-[#070B12]/82 backdrop-blur-md px-3 py-1.5 text-left transition-all duration-200 hover:scale-105 cursor-pointer"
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
                  {node.subtitle}
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
