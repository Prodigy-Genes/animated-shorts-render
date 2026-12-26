/** Storybook sets: painted textures, snow, pines, a timber farmhouse, an attic, and the light that sells them. */
import React, { useLayoutEffect, useMemo, useRef } from "react";
import { useThree } from "@react-three/fiber";
import { useCurrentFrame } from "remotion";
import * as THREE from "three";
import { Atmosphere, type Time } from "../blocky/look";
import { canvas, rng } from "../paint";
import { Toon } from "../toon";
import type { V3 } from "../CameraRig";
import { NOINK } from "../vendor/ink";

const tex = (w: number, h: number, seed: number, base: string, draw: (g: CanvasRenderingContext2D, r: () => number) => void, repeat?: [number, number]) => {
  const t = canvas(w, h, (g) => { g.fillStyle = base; g.fillRect(0, 0, w, h); draw(g, rng(seed)); });
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
  return t;
};
const dabs = (g: CanvasRenderingContext2D, r: () => number, n: number, colors: string[], rx: number, ry: number) => {
  for (let i = 0; i < n; i++) {
    g.fillStyle = colors[Math.floor(r() * colors.length)];
    g.beginPath(); g.ellipse(r() * g.canvas.width, r() * g.canvas.height, rx * (0.4 + r()), ry * (0.4 + r()), r() * 3, 0, 7); g.fill();
  }
};
const planks = (base: string, seed: number, repeat: [number, number], vertical = false) => tex(512, 512, seed, base, (g, r) => {
  if (vertical) { g.translate(512, 0); g.rotate(Math.PI / 2); }
  for (let i = 0; i < 8; i++) {
    g.fillStyle = `rgba(${r() > 0.5 ? "255,220,180" : "20,6,4"},${0.05 + r() * 0.13})`; g.fillRect(0, i * 64, 512, 64);
    g.fillStyle = "rgba(15,5,10,.65)"; g.fillRect(0, i * 64, 512, 6); g.fillRect(r() * 512, i * 64, 6, 64);
    g.strokeStyle = "rgba(30,10,5,.28)"; g.lineWidth = 3;
    for (let k = 0; k < 3; k++) { const y = i * 64 + 16 + k * 15; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(150, y + r() * 14 - 7, 350, y + r() * 14 - 7, 512, y); g.stroke(); }
  }
}, repeat);

export const Box: React.FC<{ size: V3; at: V3; color?: string; map?: THREE.Texture; turn?: V3 }> = ({ size, at, color, map, turn }) => (
  <mesh position={at} rotation={turn} castShadow receiveShadow><boxGeometry args={size} /><Toon color={color} map={map} /></mesh>
);

/** A soft additive light in the air: lantern halo, window glow, moon bloom. */
export const Glow: React.FC<{ at: V3; size: number; color?: string; opacity?: number }> = ({ at, size, color = "#ffc46a", opacity = 0.7 }) => {
  const map = useMemo(() => canvas(256, 256, (g) => {
    const r = g.createRadialGradient(128, 128, 2, 128, 128, 126);
    r.addColorStop(0, "rgba(255,255,255,1)"); r.addColorStop(0.3, "rgba(255,255,255,.4)"); r.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = r; g.fillRect(0, 0, 256, 256);
  }), []);
  return (
    <sprite layers={NOINK} position={at} scale={[size, size, 1]}>
      <spriteMaterial map={map} color={color} opacity={opacity} transparent depthWrite={false} blending={THREE.AdditiveBlending} />
    </sprite>
  );
};

/** A slanting beam of light. */
export const Shaft: React.FC<{ at: V3; size: [number, number]; tilt?: number; color?: string; opacity?: number }> = ({ at, size, tilt = 0.4, color = "#b9ccff", opacity = 0.22 }) => {
  const map = useMemo(() => canvas(256, 512, (g) => {
    const down = g.createLinearGradient(0, 0, 0, 512); down.addColorStop(0, "rgba(255,255,255,.95)"); down.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = down; g.filter = "blur(18px)"; g.beginPath(); g.moveTo(90, 0); g.lineTo(166, 0); g.lineTo(230, 512); g.lineTo(26, 512); g.fill();
  }), []);
  return (
    <mesh layers={NOINK} position={at} rotation={[0, 0, tilt]}>
      <planeGeometry args={size} />
      <meshBasicMaterial map={map} color={color} opacity={opacity} transparent depthWrite={false} blending={THREE.AdditiveBlending} side={THREE.DoubleSide} />
    </mesh>
  );
};

/** Drifting motes: snow falling outdoors, dust indoors. */
export const Motes: React.FC<{ count?: number; area: V3; at?: V3; size?: number; fall?: number; color?: string; opacity?: number; seed?: number }> =
  ({ count = 260, area, at = [0, 0, 0], size = 0.035, fall = 0.012, color = "#ffffff", opacity = 0.9, seed = 5 }) => {
    const frame = useCurrentFrame();
    const spots = useMemo(() => { const r = rng(seed); return Array.from({ length: count }, () => [r(), r(), r(), 0.5 + r()]); }, [count, seed]);
    const ref = useRef<THREE.InstancedMesh>(null);
    useLayoutEffect(() => {
      const m = new THREE.Matrix4();
      spots.forEach(([x, y, z, k], i) => {
        const yy = (((y * area[1] - frame * fall * k) % area[1]) + area[1]) % area[1];
        m.makeScale(k, k, k).setPosition(at[0] + (x - 0.5) * area[0] + Math.sin(frame / 40 + i) * 0.18, at[1] + yy, at[2] + (z - 0.5) * area[2]);
        ref.current!.setMatrixAt(i, m);
      });
      ref.current!.instanceMatrix.needsUpdate = true;
    }, [frame, spots, area, at, fall]);
    return (
      <instancedMesh ref={ref} args={[undefined, undefined, count]} layers={NOINK} frustumCulled={false}>
        <sphereGeometry args={[size, 6, 5]} />
        <meshBasicMaterial color={color} transparent opacity={opacity} depthWrite={false} />
      </instancedMesh>
    );
  };

const pineArt = (seed: number, near: string, far: string) => canvas(512, 900, (g) => {
  const r = rng(seed);
  g.fillStyle = "#2a1a20"; g.fillRect(238, 760, 36, 140);
  for (let i = 0; i < 8; i++) {
    const y = 90 + i * 98, w = 60 + i * 26;
    const grad = g.createLinearGradient(256 - w, 0, 256 + w, 0); grad.addColorStop(0, near); grad.addColorStop(1, far);
    g.fillStyle = grad; g.beginPath(); g.moveTo(256, y - 90);
    g.quadraticCurveTo(256 + w * 0.5, y + 20, 256 + w, y + 60 + r() * 20);
    for (let k = 4; k >= -4; k--) g.lineTo(256 + (w * k) / 4.6, y + 40 + (k % 2 ? 34 : 0) + r() * 10);
    g.lineTo(256 - w, y + 60 + r() * 20); g.quadraticCurveTo(256 - w * 0.5, y + 20, 256, y - 90); g.fill();
    g.strokeStyle = "rgba(225,235,255,.75)"; g.lineWidth = 11; g.lineCap = "round";
    g.beginPath(); g.moveTo(256 - w * 0.82, y + 42); g.quadraticCurveTo(256 - w * 0.35, y - 4, 256 - 8, y - 70); g.stroke();
  }
});

/** Painted pines in rows: they slide past each other as the camera moves. */
export const Woods: React.FC<{ z?: number; time?: Time }> = ({ z = -9, time = "night" }) => {
  const look = time === "night" ? ["#31507a", "#131c38"] : time === "evening" ? ["#4a4a72", "#241f42"] : ["#3f6a5a", "#22413c"];
  const art = useMemo(() => [1, 2, 3].map((s) => pineArt(s, look[0], look[1])), [look[0], look[1]]);
  const trees = useMemo(() => {
    const r = rng(41);
    return [0, 1, 2].flatMap((row) => Array.from({ length: 16 + row * 4 }, (_, i) => ({
      x: (i - (16 + row * 4) / 2) * 1.7 + r() * 1.2, z: -row * 4.5 - r() * 2, h: 3.4 + r() * 2.6 + row * 0.8, a: Math.floor(r() * 3),
    })));
  }, []);
  return (
    <>
      {trees.map((t, i) => (
        <mesh key={i} layers={NOINK} position={[t.x, t.h / 2 - 0.15, z + t.z]}>
          <planeGeometry args={[t.h * 0.57, t.h]} />
          <meshBasicMaterial map={art[t.a]} alphaTest={0.4} />
        </mesh>
      ))}
    </>
  );
};

export const Snow: React.FC<{ tint?: string }> = ({ tint }) => {
  const map = useMemo(() => tex(1024, 1024, 8, "#dbe4f6", (g, r) => {
    dabs(g, r, 240, ["rgba(255,255,255,.55)", "rgba(130,150,215,.2)"], 60, 26);
    dabs(g, r, 900, ["rgba(255,255,255,.9)"], 3, 3);
  }, [9, 9]), []);
  return <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[200, 200]} /><Toon map={map} color={tint} /></mesh>;
};

/** Outside, with a sky, a moon or low sun, and snow coming down. */
export const Winter: React.FC<{ time?: Time; woods?: number; children?: React.ReactNode }> = ({ time = "night", woods = -10, children }) => (
  <>
    <Atmosphere time={time} />
    {time !== "night" && <hemisphereLight args={["#7f9cff", "#3a2a55", 0.55]} />}
    <Snow tint={time === "night" ? undefined : "#c4d2ff"} />
    <Woods z={woods} time={time} />
    {time === "night" && <><Glow at={[-9, 15, -40]} size={17} color="#8fa8ff" opacity={0.55} />
      <mesh layers={NOINK} position={[-9, 15, -40]}><circleGeometry args={[2.3, 48]} /><meshBasicMaterial color="#fdf6da" fog={false} /></mesh></>}
    <Motes area={[14, 7, 12]} at={[0, 0, -1]} size={0.022} fall={0.014} />
    {children}
  </>
);

const beamWall = (base: string, seed: number) => tex(1024, 768, seed, base, (g, r) => {
  dabs(g, r, 420, ["rgba(255,245,220,.09)", "rgba(80,40,20,.08)"], 44, 20);
  g.strokeStyle = "#4a2b22"; g.lineWidth = 34; g.lineCap = "butt";
  g.strokeRect(17, 17, 990, 734);
  for (const x of [262, 512, 762]) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 768); g.stroke(); }
  g.beginPath(); g.moveTo(0, 384); g.lineTo(1024, 384); g.stroke();
  g.lineWidth = 22; for (const [x0, x1] of [[34, 262], [990, 762]]) { g.beginPath(); g.moveTo(x0, 740); g.lineTo(x1, 400); g.stroke(); }
});

const Pane: React.FC<{ at: V3; lit?: boolean }> = ({ at, lit }) => (
  <group position={at}>
    <Box size={[0.7, 0.78, 0.08]} at={[0, 0, 0]} color="#d9c7a4" />
    <mesh position={[0, 0, 0.05]}><planeGeometry args={[0.54, 0.62]} /><meshBasicMaterial color={lit ? "#ffcf6e" : "#1d2a52"} toneMapped={false} /></mesh>
    <Box size={[0.05, 0.62, 0.06]} at={[0, 0, 0.07]} color="#4a2b22" />
    <Box size={[0.54, 0.05, 0.06]} at={[0, 0.02, 0.07]} color="#4a2b22" />
    <Box size={[0.82, 0.1, 0.2]} at={[0, -0.44, 0.04]} color="#eef3ff" />
    {[-0.5, 0.5].map((x) => <Box key={x} size={[0.24, 0.74, 0.07]} at={[x, 0, 0]} color="#56303a" />)}
    {lit && <Glow at={[0, 0, 0.35]} size={1.9} opacity={0.55} />}
  </group>
);

/** Timber farmhouse with snow on its roof. door 0..1 opens it; broken hangs the lock off its hasp. */
export const Farmhouse: React.FC<{ at: V3; turn?: number; door?: number; broken?: boolean; lit?: boolean }> = ({ at, turn = 0, door = 0, broken, lit }) => {
  const frame = useCurrentFrame();
  const maps = useMemo(() => ({ wall: beamWall("#cdb48e", 4), roof: planks("#6c3a34", 9, [3, 3]), wood: planks("#6a4028", 2, [1, 1], true) }), []);
  const gable = useMemo(() => {
    const s = new THREE.Shape(); s.moveTo(-2.1, 0); s.lineTo(0, 1.75); s.lineTo(2.1, 0); s.closePath();
    return new THREE.ExtrudeGeometry(s, { depth: 3, bevelEnabled: false });
  }, []);
  const slope = Math.atan2(1.75, 2.1);
  return (
    <group position={at} rotation={[0, turn, 0]}>
      <Box size={[4.2, 2.7, 3]} at={[0, 1.35, 0]} map={maps.wall} />
      <mesh geometry={gable} position={[0, 2.7, -1.5]} castShadow><Toon color="#7a4a3a" /></mesh>
      {[-1, 1].map((s) => (
        <group key={s} position={[s * 1.15, 3.62, 0]} rotation={[0, 0, -s * slope]}>
          <Box size={[3.0, 0.16, 3.5]} at={[0, 0, 0]} map={maps.roof} />
          <Box size={[3.05, 0.16, 3.56]} at={[0, 0.16, 0]} color="#eef3ff" />
        </group>
      ))}
      {Array.from({ length: 15 }, (_, i) => (
        <mesh key={i} position={[-1.95 + i * 0.28, 2.62 - (i % 3) * 0.04, 1.66]} rotation={[Math.PI, 0, 0]}><coneGeometry args={[0.035, 0.18 + (i % 4) * 0.07, 6]} /><Toon color="#dbe8ff" /></mesh>
      ))}
      <Box size={[0.45, 1.3, 0.45]} at={[1.2, 3.9, -0.6]} color="#7d5048" />
      <Box size={[0.55, 0.12, 0.55]} at={[1.2, 4.58, -0.6]} color="#eef3ff" />
      <Pane at={[-1.35, 1.55, 1.52]} lit={lit} />
      <Pane at={[1.35, 1.55, 1.52]} lit={lit} />
      <Box size={[1.14, 1.95, 0.1]} at={[0, 0.97, 1.5]} color="#4a2b22" />
      <mesh position={[0, 0.93, 1.555]}><planeGeometry args={[0.92, 1.84]} /><meshBasicMaterial color="#07040c" /></mesh>
      <group position={[-0.46, 0, 1.6]} rotation={[0, -door * 1.5, 0]}>
        <Box size={[0.92, 1.84, 0.09]} at={[0.46, 0.93, 0]} map={maps.wood} />
        {[0.35, 1.5].map((y) => <Box key={y} size={[0.84, 0.09, 0.04]} at={[0.42, y, 0.065]} color="#2a2026" />)}
        {broken ? (
          <group position={[0.8, 1.0, 0.09]} rotation={[0, 0, 0.5 + Math.sin(frame / 11) * 0.22]}>
            <mesh position={[0, -0.04, 0]}><torusGeometry args={[0.06, 0.016, 8, 16, Math.PI * 1.4]} /><meshBasicMaterial color="#cfd6e8" /></mesh>
            <Box size={[0.17, 0.16, 0.07]} at={[0.02, -0.17, 0]} color="#c9a860" />
          </group>
        ) : <Box size={[0.08, 0.08, 0.08]} at={[0.78, 0.95, 0.09]} color="#c9a24a" />}
      </group>
      <Box size={[1.5, 0.12, 0.6]} at={[0, 0.06, 1.85]} color="#8e8aa0" />
    </group>
  );
};

/** Bootprints pressed into the snow, appearing one after another from `from` towards `to`. */
export const Trail: React.FC<{ from: [number, number]; to: [number, number]; shown: number; total?: number }> = ({ from, to, shown, total = 18 }) => {
  const map = useMemo(() => canvas(128, 256, (g) => {
    const sole = (y: number, rx: number, ry: number) => { g.beginPath(); g.ellipse(64, y, rx, ry, 0, 0, 7); g.fill(); };
    g.fillStyle = "rgba(255,255,255,.95)"; g.filter = "blur(3px)"; sole(94, 50, 80); sole(206, 36, 40);
    g.filter = "none"; g.fillStyle = "rgba(44,56,112,.92)"; sole(92, 38, 66); sole(204, 27, 31);
  }), []);
  const turn = Math.atan2(to[0] - from[0], to[1] - from[1]);
  return (
    <>
      {Array.from({ length: Math.max(0, Math.min(total, shown)) }, (_, i) => {
        const k = i / (total - 1), side = i % 2 ? 0.16 : -0.16;
        return (
          <mesh key={i} layers={NOINK} rotation={[-Math.PI / 2, 0, turn + Math.PI]} renderOrder={1}
            position={[from[0] + (to[0] - from[0]) * k + Math.cos(turn) * side, 0.012 + i * 0.0002, from[1] + (to[1] - from[1]) * k - Math.sin(turn) * side]}>
            <planeGeometry args={[0.2, 0.4]} /><meshBasicMaterial map={map} transparent depthWrite={false} />
          </mesh>
        );
      })}
    </>
  );
};

/** Under the roof: plank floor, leaning rafters, a round window with the moon in it, sacks and a trunk. */
export const Attic: React.FC<{ lamp?: V3; flicker?: boolean; children?: React.ReactNode }> = ({ lamp, children }) => {
  const frame = useCurrentFrame();
  const maps = useMemo(() => ({ floor: planks("#6e4a36", 12, [3, 3]), wall: planks("#4e3440", 17, [3, 2], true), beam: planks("#3c2420", 6, [1, 2]) }), []);
  const fl = 1 + Math.sin(frame / 2.3) * 0.05 + Math.sin(frame / 5.1) * 0.07;
  const { scene } = useThree();
  useLayoutEffect(() => { scene.background = new THREE.Color("#120a18"); return () => { scene.background = null; }; }, [scene]);
  return (
    <>
      <hemisphereLight args={["#8f9ae8", "#2a1626", 0.85]} />
      <directionalLight position={[-6, 7, 3]} intensity={0.75} color="#9db4ff" castShadow shadow-mapSize={[1024, 1024]} />
      {lamp && <pointLight position={lamp} color="#ffab52" intensity={9 * fl} distance={7} decay={1.6} />}
      {lamp && <Glow at={lamp} size={1.9 * fl} opacity={0.36} />}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[16, 16]} /><Toon map={maps.floor} /></mesh>
      <mesh position={[0, 3, -3]} receiveShadow><planeGeometry args={[14, 8]} /><Toon map={maps.wall} /></mesh>
      {[-1, 1].map((s) => [-2.6, -1.2, 0.4].map((z) => <Box key={`${s}${z}`} size={[0.24, 5.4, 0.24]} at={[s * 2.6, 2.3, z]} turn={[0, 0, s * 0.62]} map={maps.beam} />))}
      {[-2.6, -1.2].map((z) => <Box key={z} size={[7, 0.24, 0.24]} at={[0, 3.55, z]} map={maps.beam} />)}
      <group position={[1.3, 2.7, -2.96]}>
        <mesh><circleGeometry args={[0.52, 40]} /><meshBasicMaterial color="#22336b" /></mesh>
        <mesh position={[0.14, 0.12, 0.01]}><circleGeometry args={[0.16, 32]} /><meshBasicMaterial color="#fdf6da" /></mesh>
        <mesh><torusGeometry args={[0.54, 0.08, 10, 40]} /><Toon color="#6a4030" /></mesh>
        <Box size={[0.06, 1.05, 0.06]} at={[0, 0, 0.03]} color="#6a4030" /><Box size={[1.05, 0.06, 0.06]} at={[0, 0, 0.03]} color="#6a4030" />
      </group>
      <Shaft at={[0.55, 1.35, -2.0]} size={[1.7, 3.4]} tilt={-0.46} opacity={0.3} />
      <Box size={[1.0, 0.62, 0.6]} at={[-1.9, 0.31, -2.1]} color="#6e4630" turn={[0, 0.3, 0]} />
      <Box size={[1.04, 0.1, 0.64]} at={[-1.9, 0.67, -2.1]} color="#4a2e22" turn={[0, 0.3, 0]} />
      {[[2.1, -2.0, 0.42], [2.45, -1.4, 0.3]].map(([x, z, r]) => <mesh key={x} position={[x, r * 0.85, z]} scale={[1, 1.15, 0.9]} castShadow><sphereGeometry args={[r, 18, 14]} /><Toon color="#a58a66" /></mesh>)}
      <Motes area={[5, 3.6, 3.5]} at={[0, 0.1, -0.8]} count={110} size={0.012} fall={0.002} color="#ffdca8" opacity={0.65} seed={9} />
      {children}
    </>
  );
};
