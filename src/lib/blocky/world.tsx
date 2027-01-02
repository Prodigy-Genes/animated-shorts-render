/** Places and props finished to the same standard as the cute figures: soft edges, painted surfaces, small lived-in detail. */
import React, { useMemo } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import type { V3 } from "../CameraRig";
import { rng } from "../paint";
import { Glow } from "./town";
import { Halo } from "./powers";

/* ---------- shapes ---------- */
const boxes = new Map<string, THREE.BufferGeometry>();
const rbox = (w: number, h: number, d: number, r: number) => {
  const key = `${w}|${h}|${d}|${r}`;
  let g = boxes.get(key);
  if (!g) boxes.set(key, (g = new RoundedBoxGeometry(w, h, d, 3, Math.max(0.001, Math.min(r, w / 2.02, h / 2.02, d / 2.02)))));
  return g;
};

/* ---------- painted surfaces ---------- */
type Paint = "plaster" | "brick" | "road" | "planks" | "tin" | "cloth" | "tower";
const paints = new Map<string, THREE.Texture>();
const painted = (kind: Paint, base: string, rx: number, ry: number) => {
  const key = `${kind}|${base}|${rx}|${ry}`;
  const hit = paints.get(key);
  if (hit) return hit;
  const S = 512, c = document.createElement("canvas");
  c.width = c.height = S;
  const g = c.getContext("2d")!;
  const r = rng(kind.length * 97 + base.charCodeAt(2));
  const shade = (k: number) => "#" + new THREE.Color(base).multiplyScalar(k).getHexString();
  const rect = (x: number, y: number, w: number, h: number, color: string) => { g.fillStyle = color; g.fillRect(x, y, w, h); };
  const blot = (x: number, y: number, rad: number, color: string, a: number) => {
    const s = g.createRadialGradient(x, y, 0, x, y, rad);
    const col = new THREE.Color(color), rgb = `${Math.round(col.r * 255)},${Math.round(col.g * 255)},${Math.round(col.b * 255)}`;
    s.addColorStop(0, `rgba(${rgb},${a})`); s.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = s; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  };
  const crack = (x: number, y: number, len: number, width: number) => {
    g.strokeStyle = shade(0.5); g.lineWidth = width; g.beginPath(); g.moveTo(x, y);
    for (let i = 0; i < 7; i++) { x += (r() - 0.5) * len * 0.4; y += (r() * 0.8) * len / 7; g.lineTo(x, y); }
    g.stroke();
  };
  rect(0, 0, S, S, base);
  if (kind === "brick") {
    rect(0, 0, S, S, shade(0.62));
    for (let row = 0; row < 8; row++)
      for (let i = -1; i < 5; i++) rect(i * 128 + (row % 2) * 64 + 3, row * 64 + 3, 122, 58, shade(0.86 + r() * 0.26));
  }
  if (kind === "planks")
    for (let i = 0; i < 6; i++) {
      rect(i * 86, 0, 83, S, shade(0.84 + r() * 0.28));
      for (let k = 0; k < 9; k++) rect(i * 86 + r() * 76, r() * S, 2, 40 + r() * 130, shade(0.7));
      rect(i * 86 + 83, 0, 3, S, shade(0.45));
    }
  if (kind === "tin")
    for (let i = 0; i < 16; i++) { rect(i * 32, 0, 14, S, shade(1.16)); rect(i * 32 + 22, 0, 10, S, shade(0.72)); }
  if (kind === "tower") {
    for (let row = 0; row < 12; row++)
      for (let i = 0; i < 6; i++) rect(i * 85 + 10, row * 43 + 8, 66, 28, r() < 0.35 ? "#ffe9b0" : shade(0.62 + r() * 0.12));
  }
  // grime, sun patches and speckle
  if (kind !== "tower") {
    const worn = kind === "cloth" ? 0.3 : kind === "road" ? 0.55 : 1;
    for (let i = 0; i < 18; i++) blot(r() * S, r() * S, 50 + r() * 100, shade(r() < 0.6 ? 0.6 : 1.3), 0.24 * worn);
    for (let i = 0; i < 900; i++) rect(r() * S, r() * S, 2 + r() * 2, 2 + r() * 2, shade(1 + (r() - 0.5) * 0.5 * worn));
  }
  if (kind === "plaster") {
    for (let i = 0; i < 4; i++) crack(r() * S, r() * S * 0.6, 220, 2.5);
    for (let i = 0; i < 2; i++) { // plaster fallen off to the brick
      const x = r() * (S - 160), y = 120 + r() * 250;
      g.save(); g.beginPath();
      for (let k = 0; k <= 10; k++) { const a = (k / 10) * 6.28, q = 40 + r() * 36; g.lineTo(x + 80 + Math.cos(a) * q * 1.4, y + Math.sin(a) * q); }
      g.clip(); rect(x - 20, y - 90, 220, 190, "#6e4a40");
      for (let row = 0; row < 9; row++) for (let k = 0; k < 6; k++) rect(x - 20 + k * 46 + (row % 2) * 23, y - 90 + row * 22, 42, 18, r() < 0.5 ? "#8a5a4a" : "#7a4e42");
      g.restore();
    }
    const damp = g.createLinearGradient(0, S * 0.62, 0, S);
    damp.addColorStop(0, "rgba(20,14,24,0)"); damp.addColorStop(1, "rgba(20,14,24,.45)");
    g.fillStyle = damp; g.fillRect(0, 0, S, S);
  }
  if (kind === "road") {
    for (let i = 0; i < 7; i++) crack(r() * S, r() * S, 260, 2.5);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry);
  t.anisotropy = 8;
  paints.set(key, t);
  return t;
};

/** A soft-edged block. With `paint` it gets a drawn surface. */
export const Box: React.FC<{ size: V3; at: V3; color: string; turn?: V3; r?: number; rough?: number; metal?: number; cast?: boolean; paint?: Paint; tile?: [number, number] }> =
  ({ size, at, color, turn, r = 0.04, rough = 0.75, metal = 0, cast = true, paint, tile }) => (
    <mesh geometry={rbox(size[0], size[1], size[2], r)} position={at} rotation={turn} castShadow={cast} receiveShadow>
      {paint
        ? <meshStandardMaterial map={painted(paint, color, tile?.[0] ?? 1, tile?.[1] ?? 1)} bumpMap={painted(paint, color, tile?.[0] ?? 1, tile?.[1] ?? 1)} bumpScale={paint === "tower" ? 0 : 2.5} roughness={rough} metalness={metal} />
        : <meshStandardMaterial color={color} roughness={rough} metalness={metal} />}
    </mesh>
  );
export const Rod: React.FC<{ at: V3; r: number; h: number; color: string; turn?: V3; top?: number; rough?: number; metal?: number }> =
  ({ at, r, h, color, turn, top, rough = 0.6, metal = 0.1 }) => (
    <mesh position={at} rotation={turn} castShadow receiveShadow>
      <cylinderGeometry args={[top ?? r, r, h, 18]} />
      <meshStandardMaterial color={color} roughness={rough} metalness={metal} />
    </mesh>
  );
const Ball: React.FC<{ at: V3; r: number; color: string; squash?: V3; rough?: number }> = ({ at, r, color, squash, rough = 0.55 }) => (
  <mesh position={at} scale={squash} castShadow receiveShadow><sphereGeometry args={[r, 20, 16]} /><meshStandardMaterial color={color} roughness={rough} /></mesh>
);
/** A hanging line between two points. */
export const Wire: React.FC<{ a: V3; b: V3; sag?: number; color?: string }> = ({ a, b, sag = 0.4, color = "#1c1822" }) => {
  const g = useMemo(() => {
    const mid = new THREE.Vector3((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - sag * 2, (a[2] + b[2]) / 2);
    return new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(...a), mid, new THREE.Vector3(...b)), 24, 0.014, 5);
  }, [a, b, sag]);
  return <mesh geometry={g}><meshStandardMaterial color={color} roughness={0.8} /></mesh>;
};

/* ---------- street props ---------- */
export const Bin: React.FC<{ at: V3; turn?: number; fire?: boolean; f?: number }> = ({ at, turn = 0, fire, f = 0 }) => (
  <group position={at} rotation={[0, turn, 0]}>
    <Rod at={[0, 0.42, 0]} r={0.3} top={0.34} h={0.84} color="#5a4038" metal={0.45} />
    {[0.12, 0.46, 0.8].map((y) => <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.33, 0.022, 8, 28]} /><meshStandardMaterial color="#8a6a52" metalness={0.6} roughness={0.5} /></mesh>)}
    {fire && (
      <>
        {[[0, 0, 0.19, "#ff7a1f"], [0.11, 0.05, 0.12, "#ffb23a"], [-0.1, -0.04, 0.13, "#ff5a1f"], [0.02, 0.03, 0.09, "#ffe27a"]].map(([x, z, w, c], i) => (
          <mesh key={i} position={[x as number, 0.96 + Math.sin(f / 2.4 + i * 2) * 0.04, z as number]} scale={[1, 1.5 + Math.sin(f / 1.7 + i) * 0.35, 1]}>
            <coneGeometry args={[w as number, 0.34, 10]} /><Glow color={c as string} power={2.2} />
          </mesh>
        ))}
        <Halo at={[0, 1.1, 0]} color="#ff8a2a" size={1.3 + Math.sin(f / 3) * 0.12} opacity={0.55} />
        <pointLight position={[0, 1.4, 0]} color="#ff9a4a" intensity={7} distance={5} />
      </>
    )}
  </group>
);
export const Crate: React.FC<{ at: V3; s?: number; turn?: number }> = ({ at, s = 0.55, turn = 0 }) => (
  <group position={at} rotation={[0, turn, 0]}>
    <Box size={[s * 0.92, s * 0.92, s * 0.92]} at={[0, s / 2, 0]} color="#7a5836" paint="planks" />
    {([-1, 1] as const).flatMap((x) => ([-1, 1] as const).map((z) => <Box key={`${x}${z}`} size={[s * 0.12, s, s * 0.12]} at={[x * s * 0.45, s / 2, z * s * 0.45]} color="#9a744a" r={0.02} />))}
    {[0.05, 0.95].map((y) => <Box key={y} size={[s, s * 0.1, s]} at={[0, y * s, 0]} color="#9a744a" r={0.02} />)}
    <Box size={[s * 1.15, s * 0.08, 0.03]} at={[0, s / 2, s * 0.48]} color="#8a6640" turn={[0, 0, 0.75]} r={0.012} />
  </group>
);
export const Bags: React.FC<{ at: V3; seed?: number }> = ({ at, seed = 3 }) => {
  const r = rng(seed);
  return (
    <group position={at}>
      {[0, 1, 2].map((i) => {
        const x = (i - 1) * 0.34 + r() * 0.1, z = r() * 0.3, s = 0.22 + r() * 0.1, c = ["#2a2a34", "#343a3c", "#3a2f38"][i];
        return (
          <group key={i} position={[x, 0, z]}>
            <Ball at={[0, s * 0.78, 0]} r={s} color={c} squash={[1.1, 0.85, 1]} rough={0.35} />
            <Rod at={[0, s * 1.65, 0]} r={s * 0.2} top={s * 0.06} h={s * 0.4} color={c} />
          </group>
        );
      })}
    </group>
  );
};
/** Bits on the ground: stones, paper, cans. */
export const Litter: React.FC<{ seed?: number; n?: number; x?: number; from?: number; to?: number }> = ({ seed = 11, n = 80, x = 9, from = 4, to = -14 }) => {
  const r = rng(seed);
  return (
    <>
      {Array.from({ length: n }, (_, i) => {
        const at: V3 = [(r() - 0.5) * x, 0.02, from + r() * (to - from)], a = r() * 6.28, kind = i % 5;
        if (kind === 0) return <Box key={i} size={[0.2, 0.012, 0.26]} at={at} color="#d8d0bc" turn={[0, a, r() * 0.2]} cast={false} r={0.004} />;
        if (kind === 1) return <Rod key={i} at={[at[0], 0.05, at[2]]} r={0.045} h={0.13} color={["#b8bfc9", "#b0453f", "#3f7a8a"][i % 3]} turn={[Math.PI / 2, 0, a]} metal={0.7} rough={0.35} />;
        return <Ball key={i} at={at} r={0.03 + r() * 0.08} color={["#6a6068", "#7c6c5c", "#4a4650"][i % 3]} squash={[1.3, 0.6, 1]} rough={0.9} />;
      })}
    </>
  );
};
export const Puddle: React.FC<{ at: V3; r: number }> = ({ at, r }) => (
  <group position={[at[0], 0.006, at[2]]} rotation={[-Math.PI / 2, 0, 0.6]}>
    {[[0, 0, 1], [0.8, 0.25, 0.62], [-0.7, -0.3, 0.5]].map(([x, y, k], i) => (
      <mesh key={i} position={[x * r, y * r, i * 0.001]} scale={[1.4, 0.8, 1]} receiveShadow>
        <circleGeometry args={[r * k, 30]} /><meshStandardMaterial color="#b9a0d0" roughness={0.12} metalness={0.75} transparent opacity={0.55} depthWrite={false} />
      </mesh>
    ))}
  </group>
);
/** A leaning post with a dim lamp. `side` is where its arm reaches. */
export const Lamp: React.FC<{ at: V3; side?: -1 | 1; lit?: boolean; lean?: number }> = ({ at, side = 1, lit = true, lean = 0.04 }) => (
  <group position={at} rotation={[0, 0, lean * side]}>
    <Rod at={[0, 1.9, 0]} r={0.08} top={0.055} h={3.8} color="#35303c" metal={0.6} />
    <Box size={[0.3, 0.14, 0.3]} at={[0, 0.07, 0]} color="#2c2832" />
    <Box size={[0.8, 0.07, 0.07]} at={[side * 0.36, 3.76, 0]} color="#35303c" metal={0.6} />
    <Box size={[0.3, 0.16, 0.24]} at={[side * 0.74, 3.7, 0]} color="#2c2832" />
    {lit && (
      <>
        <mesh position={[side * 0.74, 3.6, 0]}><sphereGeometry args={[0.09, 14, 10]} /><Glow color="#ffd489" power={2.6} /></mesh>
        <Halo at={[side * 0.74, 3.58, 0]} color="#ffb860" size={1.1} opacity={0.5} />
        <pointLight position={[side * 0.74, 3.4, 0]} color="#ffbe72" intensity={8} distance={6} />
      </>
    )}
  </group>
);
/** Washing on a line. */
export const Laundry: React.FC<{ a: V3; b: V3; f?: number }> = ({ a, b, f = 0 }) => (
  <>
    <Wire a={a} b={b} sag={0.18} />
    {["#9a5a62", "#c9bfa8", "#4f6a80", "#7a7a5a", "#a87a52"].map((c, i) => {
      const t = 0.14 + i * 0.18, x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t - 0.72 * t * (1 - t), z = a[2] + (b[2] - a[2]) * t, h = 0.4 + (i % 3) * 0.14;
      return (
        <group key={i} position={[x, y, z]} rotation={[Math.sin(f / 18 + i) * 0.12, 0, 0]}>
          <Box size={[0.34, h, 0.025]} at={[0, -h / 2, 0]} color={c} paint="cloth" r={0.012} />
          {[-0.12, 0.12].map((p) => <Box key={p} size={[0.03, 0.08, 0.05]} at={[p, 0, 0]} color="#d8b878" r={0.008} />)}
        </group>
      );
    })}
  </>
);

/* ---------- houses ---------- */
const Window: React.FC<{ at: V3; lit?: boolean; broken?: boolean; boarded?: boolean }> = ({ at, lit, broken, boarded }) => (
  <group position={at}>
    <Box size={[0.66, 0.72, 0.08]} at={[0, 0, 0]} color="#c3b49c" r={0.02} />
    <mesh position={[0, 0, 0.046]}>
      <planeGeometry args={[0.52, 0.58]} />
      {lit ? <Glow color="#ffbe68" power={1.25} /> : <meshStandardMaterial color="#1b2036" roughness={0.1} metalness={0.7} />}
    </mesh>
    <Box size={[0.035, 0.58, 0.03]} at={[0, 0, 0.06]} color="#c3b49c" r={0.006} />
    <Box size={[0.52, 0.035, 0.03]} at={[0, 0.04, 0.06]} color="#c3b49c" r={0.006} />
    <Box size={[0.8, 0.07, 0.18]} at={[0, -0.4, 0.05]} color="#a2937e" r={0.02} />
    {broken && <Box size={[0.3, 0.012, 0.01]} at={[0.08, -0.1, 0.082]} color="#e8ecf8" turn={[0, 0, 0.9]} r={0.003} />}
    {boarded && [0.16, -0.14].map((y, i) => <Box key={y} size={[0.82, 0.14, 0.04]} at={[0, y, 0.09]} color="#8a6844" paint="planks" turn={[0, 0, i ? -0.2 : 0.14]} />)}
  </group>
);
const WALLS = ["#8c7568", "#6f7884", "#8a6a62", "#77806e", "#7c6a80"];
/** A small patched house; its front faces +z. */
export const House: React.FC<{ at: V3; turn?: number; w?: number; h?: number; seed?: number; f?: number }> = ({ at, turn = 0, w = 2.6, h = 2.6, seed = 1, f = 0 }) => {
  const r = rng(seed * 31);
  const wall = WALLS[seed % WALLS.length], lit = r() < 0.4, awning = r() < 0.6;
  return (
    <group position={at} rotation={[0, turn, 0]}>
      <Box size={[w, h, 1.8]} at={[0, h / 2, -0.9]} color={wall} paint="plaster" tile={[w / 2.6, h / 2.6]} r={0.06} />
      <Box size={[w + 0.1, 0.3, 1.9]} at={[0, 0.15, -0.9]} color="#4c4348" paint="brick" tile={[w / 1.6, 0.4]} />
      {/* patched tin roof */}
      <group position={[0, h + 0.12, -0.85]} rotation={[0.14, 0, (r() - 0.5) * 0.08]}>
        <Box size={[w + 0.35, 0.1, 2.15]} at={[0, 0, 0]} color="#62565c" paint="tin" tile={[w / 2, 1]} metal={0.35} rough={0.5} />
        <Box size={[w * 0.34, 0.04, 0.8]} at={[w * 0.2 * (r() < 0.5 ? -1 : 1), 0.07, 0.4]} color="#8a5a44" paint="tin" turn={[0, 0.2, 0]} />
        <Box size={[0.34, 0.14, 0.4]} at={[-w * 0.2, 0.1, -0.2]} color="#5a5458" />
      </group>
      {/* door */}
      <group position={[-w * 0.24, 0, 0.02]}>
        <Box size={[0.78, 1.66, 0.08]} at={[0, 0.83, 0]} color="#3c302c" r={0.02} />
        <Box size={[0.64, 1.54, 0.07]} at={[0, 0.79, 0.035]} color={["#5e4434", "#3f5a5c", "#6a3c40"][seed % 3]} paint="planks" />
        <Ball at={[0.2, 0.78, 0.1]} r={0.035} color="#c9a25a" />
        <Box size={[0.9, 0.1, 0.36]} at={[0, 0.05, 0.14]} color="#6c6468" />
      </group>
      <Window at={[w * 0.24, h * 0.46, 0.02]} lit={lit} broken={!lit && r() < 0.6} boarded={r() < 0.3} />
      {h > 2.7 && <Window at={[-w * 0.2, h * 0.8, 0.02]} lit={r() < 0.3} boarded={r() < 0.5} />}
      {awning && (
        <group position={[w * 0.24, h * 0.46 + 0.58, 0.28]} rotation={[0.45, 0, 0]}>
          {[-0.36, -0.12, 0.12, 0.36].map((x, i) => <Box key={x} size={[0.24, 0.035, 0.55]} at={[x, 0, 0]} color={i % 2 ? "#cfc2a8" : "#8a4a50"} paint="cloth" r={0.01} />)}
        </group>
      )}
      {/* drain pipe, meter box, torn notice */}
      <Rod at={[w * 0.47, h / 2, 0.08]} r={0.045} h={h} color="#4a4650" metal={0.6} />
      <Box size={[0.24, 0.3, 0.1]} at={[w * 0.02, 1.3, 0.06]} color="#7a7a82" metal={0.4} />
      <Wire a={[w * 0.02, 1.45, 0.09]} b={[w * 0.47, h * 0.9, 0.09]} sag={0.12} />
      <Box size={[0.3, 0.4, 0.012]} at={[w * 0.4, 1.0, 0.012]} color="#d2c6aa" turn={[0, 0, 0.09 + Math.sin(f / 30 + seed) * 0.02]} cast={false} r={0.004} />
    </group>
  );
};

/* ---------- the district wall and what stands past it ---------- */
export const DistrictWall: React.FC<{ z?: number; gate?: number }> = ({ z = -17, gate = 0 }) => (
  <group position={[0, 0, z]}>
    {([-1, 1] as const).map((s) => <Box key={s} size={[28, 3.4, 0.8]} at={[s * 16.4, 1.7, 0]} color="#8d8792" paint="brick" tile={[14, 2]} />)}
    <Box size={[60, 0.22, 1]} at={[0, 3.5, 0]} color="#6b6676" />
    {Array.from({ length: 16 }, (_, i) => {
      const x = -30 + i * 4;
      if (Math.abs(x) < 4) return null;
      return (
        <group key={i} position={[x, 0, 0.1]}>
          <Box size={[0.55, 3.9, 1]} at={[0, 1.95, 0]} color="#77718a" paint="plaster" tile={[0.3, 1.4]} />
          <Box size={[0.75, 0.18, 1.2]} at={[0, 3.98, 0]} color="#5a5468" />
          <mesh position={[0, 4.18, 0]}><sphereGeometry args={[0.12, 14, 10]} /><Glow color="#ff4a5c" power={2.4} /></mesh>
        </group>
      );
    })}
    {/* coils of wire along the top */}
    {Array.from({ length: 130 }, (_, i) => {
      const x = -30 + i * 0.46;
      return Math.abs(x) < 3.6 ? null : <mesh key={i} position={[x, 3.82, 0]} rotation={[0, Math.PI / 2 - 0.35, 0]}><torusGeometry args={[0.2, 0.012, 5, 18]} /><meshStandardMaterial color="#b9bccb" metalness={0.8} roughness={0.35} /></mesh>;
    })}
    {/* the arch and its doors: shut all year but one day */}
    <mesh position={[0, 1.8, -0.1]}><planeGeometry args={[4.4, 3.6]} /><Glow color="#ffd98a" power={0.04 + gate * 0.45} /></mesh>
    {([-1, 1] as const).map((s) => (
      <group key={s}>
        <Box size={[0.9, 4.6, 1.3]} at={[s * 2.65, 2.3, 0.1]} color="#cbb37a" paint="plaster" tile={[0.4, 1.6]} />
        <Box size={[1.1, 0.3, 1.5]} at={[s * 2.65, 4.7, 0.1]} color="#c8a04a" metal={0.6} rough={0.35} />
        <Ball at={[s * 2.65, 5.1, 0.1]} r={0.28} color="#d8b25a" rough={0.25} />
        <group position={[s * (1.09 + gate * 1.9), 1.75, 0.35]}>
          <Box size={[2.14, 3.5, 0.2]} at={[0, 0, 0]} color="#3d3550" paint="planks" />
          {[-1.3, 0, 1.3].map((y) => <Box key={y} size={[2.1, 0.14, 0.06]} at={[0, y, 0.13]} color="#c8a04a" metal={0.7} rough={0.3} />)}
          {[-0.7, 0, 0.7].flatMap((x) => [-0.65, 0.65].map((y) => <Ball key={`${x}${y}`} at={[x, y, 0.13]} r={0.07} color="#d8b25a" rough={0.3} />))}
          <mesh position={[-s * 0.8, 0, 0.18]}><torusGeometry args={[0.16, 0.035, 8, 22]} /><meshStandardMaterial color="#d8b25a" metalness={0.8} roughness={0.3} /></mesh>
        </group>
      </group>
    ))}
    <Box size={[6.2, 0.6, 1.2]} at={[0, 4.15, 0.1]} color="#cbb37a" paint="plaster" tile={[2, 0.3]} />
    {[-0.9, -0.3, 0.3, 0.9].map((x, i) => <mesh key={x} position={[x, 4.15, 0.73]}><octahedronGeometry args={[i === 1 || i === 2 ? 0.2 : 0.15]} /><Glow color="#ffe27a" power={1.7} /></mesh>)}
  </group>
);

const TOWERS = ["#cfd8f2", "#e8d3e4", "#c6e4e8", "#efe3c2", "#d9d0f0"];
const Tower: React.FC<{ at: V3; w: number; h: number; seed: number }> = ({ at, w, h, seed }) => {
  const r = rng(seed * 17);
  const c = TOWERS[seed % TOWERS.length], kind = seed % 3;
  const tiers = [[w, h * 0.55], [w * 0.74, h * 0.3], [w * 0.5, h * 0.15]];
  let y = 0;
  return (
    <group position={at}>
      {tiers.map(([tw, th], i) => {
        const mid = y + th / 2;
        y += th;
        return (
          <group key={i}>
            {kind === 1
              ? <mesh position={[0, mid, 0]}><cylinderGeometry args={[tw / 2, tw / 2, th, 22]} /><meshStandardMaterial map={painted("tower", c, 3, Math.max(1, Math.round(th / 4)))} roughness={0.35} metalness={0.25} emissive="#2a2440" /></mesh>
              : <Box size={[tw, th, tw]} at={[0, mid, 0]} color={c} paint="tower" tile={[1, Math.max(1, Math.round(th / 4))]} rough={0.35} metal={0.25} r={0.14} cast={false} />}
            <Box size={[tw * 1.12, 0.22, tw * 1.12]} at={[0, y, 0]} color="#f4ecdc" r={0.08} cast={false} />
          </group>
        );
      })}
      {kind === 0 && <mesh position={[0, h + w * 0.5, 0]}><coneGeometry args={[w * 0.2, w, 4]} /><meshStandardMaterial color="#d8b25a" metalness={0.8} roughness={0.25} /></mesh>}
      {kind === 1 && <mesh position={[0, h + 0.1, 0]}><sphereGeometry args={[w * 0.27, 22, 12, 0, 6.29, 0, Math.PI / 2]} /><meshStandardMaterial color="#d8b25a" metalness={0.8} roughness={0.2} /></mesh>}
      {kind === 2 && <><Rod at={[0, h + 1.4, 0]} r={0.07} h={2.8} color="#d8c8a0" /><mesh position={[0, h + 2.9, 0]}><sphereGeometry args={[0.18 + r() * 0.05, 12, 10]} /><Glow color="#8ae6ff" power={2.4} /></mesh></>}
    </group>
  );
};
const cloud = (() => {
  let t: THREE.Texture | undefined;
  return () => {
    if (t) return t;
    const c = document.createElement("canvas");
    c.width = 512; c.height = 256;
    const g = c.getContext("2d")!;
    const r = rng(8);
    for (let i = 0; i < 46; i++) {
      const x = 100 + r() * 312, y = 110 + r() * 60 - Math.max(0, 80 - Math.abs(x - 256)) * 0.6, rad = 34 + r() * 46;
      const s = g.createRadialGradient(x, y, 0, x, y, rad);
      s.addColorStop(0, "rgba(255,246,250,.5)"); s.addColorStop(1, "rgba(255,246,250,0)");
      g.fillStyle = s; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    }
    t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
})();
/** The other districts, a long way off; the richest go up through the clouds. */
export const Skyline: React.FC<{ f?: number }> = ({ f = 0 }) => {
  const r = rng(61);
  return (
    <>
      {Array.from({ length: 30 }, (_, i) => {
        const tall = i % 7 === 3;
        return <Tower key={i} seed={i + 2} at={[-36 + i * 2.5 + r() * 1.4, 0, -50 - r() * 22]} w={1.7 + r() * 1.5 + (tall ? 0.8 : 0)} h={9 + r() * 11 + (tall ? 26 : 0)} />;
      })}
      <Halo at={[2, 14, -74]} color="#ffc98a" size={34} opacity={0.35} />
      {Array.from({ length: 22 }, (_, i) => (
        <sprite key={i} position={[-40 + i * 3.8 + Math.sin(f / 160 + i) * 0.9, 19 + r() * 9, -46 - r() * 14]} scale={[9 + r() * 6, 3.4 + r() * 1.6, 1]}>
          <spriteMaterial map={cloud()} transparent opacity={0.9} depthWrite={false} fog={false} />
        </sprite>
      ))}
    </>
  );
};

/** The Faded district's main road, ready for figures. */
export const FadedStreet: React.FC<{ f?: number; gate?: number; children?: React.ReactNode }> = ({ f = 0, gate = 0, children }) => (
  <>
    <mesh position={[0, -0.01, -25]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={[90, 90]} /><meshStandardMaterial map={painted("road", "#6a5f64", 14, 14)} bumpMap={painted("road", "#6a5f64", 14, 14)} bumpScale={2.5} roughness={0.8} />
    </mesh>
    {([-1, 1] as const).map((s) => <Box key={s} size={[1.5, 0.14, 17]} at={[s * 4.25, 0.07, -5.5]} color="#8a8088" paint="road" tile={[0.5, 5]} />)}
    {[0, 1, 2, 3, 4].flatMap((i) => ([-1, 1] as const).map((s) => {
      const n = i * 2 + (s > 0 ? 1 : 0);
      return <House key={n} f={f} seed={n + 1} at={[s * (5 + (i % 2) * 0.35), 0, 1.4 - i * 3.4]} turn={-s * Math.PI / 2} w={2.8 + (n % 3) * 0.2} h={2.3 + ((n * 3) % 4) * 0.36} />;
    }))}
    <Bin at={[-3.1, 0, -1.4]} fire f={f} />
    <Bin at={[3.3, 0, -6]} fire f={f + 9} />
    <Bin at={[3.9, 0.14, -0.4]} turn={1} />
    <Crate at={[-3.9, 0.14, -3.4]} turn={0.3} />
    <Crate at={[-3.85, 0.69, -3.4]} s={0.4} turn={-0.2} />
    <Crate at={[3.9, 0.14, -3.2]} s={0.5} turn={-0.5} />
    <Bags at={[-4, 0.14, 0.2]} />
    <Bags at={[4.05, 0.14, -8.4]} seed={9} />
    <Lamp at={[-3.7, 0, -5.2]} side={1} />
    <Lamp at={[3.7, 0, -10]} side={-1} lean={0.09} />
    <Lamp at={[-3.7, 0, -12]} side={1} lit={false} lean={-0.07} />
    <Laundry a={[-4.2, 4.5, -2.6]} b={[4.2, 4.8, -3.4]} f={f} />
    <Wire a={[-4.4, 3.9, 0]} b={[4.4, 3.5, -7]} sag={0.3} />
    <Wire a={[4.4, 4, -1]} b={[-4.4, 3.6, -9]} sag={0.35} />
    <Puddle at={[1.7, 0, -1.2]} r={0.5} />
    <Puddle at={[-1.9, 0, -5.5]} r={0.7} />
    <Puddle at={[0.6, 0, -10]} r={0.6} />
    <Litter />
    <DistrictWall gate={gate} />
    <Skyline f={f} />
    {children}
  </>
);

/* ---------- the studio in the 2s district ---------- */
const Bulb: React.FC<{ at: V3 }> = ({ at }) => (
  <mesh position={at}><sphereGeometry args={[0.065, 14, 10]} /><Glow color="#fff0c8" power={2} /></mesh>
);
const Vanity: React.FC<{ at: V3 }> = ({ at }) => (
  <group position={at}>
    <Box size={[2, 0.1, 0.62]} at={[0, 0.92, 0]} color="#f6e8ee" rough={0.3} />
    <Box size={[1.9, 0.24, 0.55]} at={[0, 0.76, 0]} color="#d8a8bc" />
    {[-0.45, 0.45].map((x) => <Ball key={x} at={[x, 0.76, 0.29]} r={0.035} color="#d8b25a" />)}
    {[-0.9, 0.9].map((x) => <Rod key={x} at={[x, 0.36, 0]} r={0.035} top={0.05} h={0.72} color="#d8b25a" metal={0.8} rough={0.25} />)}
    <Box size={[1.6, 1.42, 0.1]} at={[0, 1.74, -0.24]} color="#e8c4d2" r={0.08} />
    <mesh position={[0, 1.74, -0.183]}><planeGeometry args={[1.28, 1.1]} /><meshStandardMaterial color="#8f9cc0" metalness={0.55} roughness={0.55} emissive="#3a3a60" /></mesh>
    {[[-0.3, 0.16], [-0.12, 0.05]].map(([x, w]) => <mesh key={x} position={[x, 1.74, -0.18]} rotation={[0, 0, -0.5]}><planeGeometry args={[w, 1]} /><meshBasicMaterial color="#ffffff" transparent opacity={0.16} depthWrite={false} /></mesh>)}
    {[-0.71, 0.71].flatMap((x) => [1.2, 1.56, 1.92, 2.28].map((y) => <Bulb key={`${x}${y}`} at={[x, y, -0.16]} />))}
    {[-0.36, 0, 0.36].map((x) => <Bulb key={x} at={[x, 2.37, -0.16]} />)}
    {/* bottles, brush pot, palette */}
    {[[-0.75, 0.24, "#e87a9a"], [-0.6, 0.16, "#8ac8d8"], [-0.47, 0.3, "#d8b25a"], [0.74, 0.2, "#b9a3e8"]].map(([x, h, c]) => (
      <group key={x as number}>
        <Rod at={[x as number, 0.97 + (h as number) / 2, 0.05]} r={0.05} h={h as number} color={c as string} rough={0.15} metal={0.3} />
        <Rod at={[x as number, 0.99 + (h as number), 0.05]} r={0.025} h={0.05} color="#f4ecdc" />
      </group>
    ))}
    <Rod at={[0.52, 1.04, 0.04]} r={0.07} h={0.14} color="#f4ecdc" />
    {[-0.04, 0, 0.04].map((x, i) => <Rod key={x} at={[0.52 + x, 1.17, 0.04]} r={0.012} h={0.18} color={["#3a2a30", "#c86a7a", "#3a2a30"][i]} turn={[0, 0, -x * 4]} />)}
    <Box size={[0.34, 0.03, 0.22]} at={[0.2, 0.985, 0.14]} color="#4a3a48" turn={[0, 0.2, 0]} r={0.01} />
    {[-0.09, 0, 0.09].map((x, i) => <Box key={x} size={[0.07, 0.012, 0.07]} at={[0.2 + x, 1.005, 0.14 - x * 0.2]} color={["#e8a08a", "#d86a7a", "#b85a8a"][i]} r={0.004} />)}
    <pointLight position={[0, 1.8, 1.3]} color="#ffe6c4" intensity={5} distance={4} />
  </group>
);
const Stool: React.FC<{ at: V3 }> = ({ at }) => (
  <group position={at}>
    <Rod at={[0, 0.54, 0]} r={0.3} h={0.14} color="#c86a8a" rough={0.9} metal={0} />
    <Rod at={[0, 0.25, 0]} r={0.05} h={0.46} color="#d8b25a" metal={0.8} rough={0.25} />
    <Rod at={[0, 0.03, 0]} r={0.24} top={0.18} h={0.06} color="#d8b25a" metal={0.8} rough={0.25} />
  </group>
);
const Rail: React.FC<{ at: V3; turn?: number }> = ({ at, turn = 0 }) => (
  <group position={at} rotation={[0, turn, 0]}>
    {[-0.9, 0.9].map((x) => (
      <group key={x}>
        <Rod at={[x, 0.95, 0]} r={0.025} h={1.9} color="#d8b25a" metal={0.85} rough={0.2} />
        <Box size={[0.08, 0.05, 0.6]} at={[x, 0.03, 0]} color="#d8b25a" metal={0.85} rough={0.2} />
      </group>
    ))}
    <Rod at={[0, 1.9, 0]} r={0.025} h={1.85} color="#d8b25a" turn={[0, 0, Math.PI / 2]} metal={0.85} rough={0.2} />
    {["#e87a9a", "#f4ecdc", "#6a5acd", "#2f8a8a", "#d8b25a", "#c2485a", "#b9a3e8"].map((c, i) => (
      <group key={i} position={[-0.72 + i * 0.24, 1.84, 0]} rotation={[0, 0.25, 0]}>
        <Box size={[0.06, 0.1, 0.34]} at={[0, -0.08, 0]} color="#3a3446" r={0.012} />
        <Box size={[0.13, 0.62 + (i % 3) * 0.2, 0.46]} at={[0, -0.44 - (i % 3) * 0.1, 0]} color={c} paint="cloth" r={0.06} />
      </group>
    ))}
  </group>
);
const Plant: React.FC<{ at: V3 }> = ({ at }) => {
  const r = rng(23);
  return (
    <group position={at}>
      <Rod at={[0, 0.25, 0]} r={0.2} top={0.28} h={0.5} color="#f4ecdc" rough={0.35} />
      {Array.from({ length: 26 }, (_, i) => {
        const a = r() * 6.28, q = r() * 0.34;
        return <Ball key={i} at={[Math.cos(a) * q, 0.62 + r() * 0.8, Math.sin(a) * q]} r={0.14} color={["#3f7a58", "#57966a", "#2f6448"][i % 3]} squash={[1, 0.45, 0.7]} />;
      })}
    </group>
  );
};
export const Studio: React.FC<{ f?: number; children?: React.ReactNode }> = ({ f = 0, children }) => (
  <>
    <color attach="background" args={["#2a1c30"]} />
    <hemisphereLight args={["#fff0e8", "#7a5a88", 1.15]} />
    <directionalLight position={[3, 6, 5]} intensity={1.5} color="#ffe8d0" castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-7} shadow-camera-right={7} shadow-camera-top={8} shadow-camera-bottom={-3} shadow-normalBias={0.03} />
    <directionalLight position={[-5, 4, -3]} intensity={0.8} color="#ffb6d8" />
    <Box size={[13, 0.2, 10]} at={[0, -0.1, 0]} color="#a8785a" paint="planks" tile={[4, 2]} rough={0.4} cast={false} />
    <mesh position={[0, 0.012, 0.2]} rotation={[-Math.PI / 2, 0, 0]} scale={[1.4, 1, 1]} receiveShadow><circleGeometry args={[1.9, 48]} /><meshStandardMaterial map={painted("cloth", "#d89ab0", 3, 3)} roughness={1} /></mesh>
    {/* back wall around a tall window */}
    <Box size={[5.6, 5.4, 0.2]} at={[-3.4, 2.7, -3]} color="#c9a0b4" cast={false} />
    <Box size={[3.4, 5.4, 0.2]} at={[4.5, 2.7, -3]} color="#c9a0b4" cast={false} />
    <Box size={[3.4, 1.2, 0.2]} at={[1.1, 4.8, -3]} color="#c9a0b4" cast={false} />
    <Box size={[3.4, 0.7, 0.2]} at={[1.1, 0.35, -3]} color="#c9a0b4" cast={false} />
    <Box size={[13, 3, 0.2]} at={[0, 6.9, -3]} color="#c9a0b4" cast={false} />
    <Box size={[13, 0.18, 0.22]} at={[0, 5.42, -2.9]} color="#f6e8ee" cast={false} />
    {[-2.3, 0.2, 2.6].map((x) => <Box key={x} size={[0.06, 3.4, 0.05]} at={[x - 0.2, 2.45, -2.87]} color="#e8c4d2" r={0.01} />)}
    {/* the view: evening sky and the towers, closer now */}
    <mesh position={[1.1, 2.6, -5.6]}><planeGeometry args={[8, 6]} /><Glow color="#f0a0a8" power={0.85} /></mesh>
    {[[-0.6, 3.6, "#8a76b8"], [0.2, 2.6, "#a98ac4"], [1, 4.6, "#7a68a8"], [1.9, 3, "#b898c8"], [2.7, 3.9, "#8a76b8"]].map(([x, h, c], i) => (
      <group key={i}>
        <Box size={[0.6, h as number, 0.4]} at={[x as number, (h as number) / 2, -4.6]} color={c as string} paint="tower" tile={[1, 2]} cast={false} />
        <mesh position={[x as number, (h as number) + 0.18, -4.6]}><coneGeometry args={[0.16, 0.36, 4]} /><meshStandardMaterial color="#d8b25a" metalness={0.8} roughness={0.25} /></mesh>
      </group>
    ))}
    {/* curtains */}
    {([-0.62, 2.82] as const).flatMap((x) => [0, 1, 2].map((i) => <Rod key={`${x}${i}`} at={[x + i * 0.17 - 0.17, 2.5, -2.72]} r={0.1} top={0.085} h={3.9} color={i % 2 ? "#8a3a62" : "#9c4470"} rough={0.95} metal={0} />))}
    <Rod at={[1.1, 4.46, -2.72]} r={0.03} h={4.1} color="#d8b25a" turn={[0, 0, Math.PI / 2]} metal={0.85} rough={0.2} />
    {/* framed posters */}
    {[[-4.5, 2.9, "#e87a9a"], [-3.4, 3.4, "#6a8ad8"], [4.3, 3.1, "#d8b25a"]].map(([x, y, c]) => (
      <group key={x as number} position={[x as number, y as number, -2.86]}>
        <Box size={[0.86, 1.1, 0.05]} at={[0, 0, 0]} color="#d8b25a" metal={0.7} rough={0.3} />
        <Box size={[0.72, 0.96, 0.02]} at={[0, 0, 0.03]} color={c as string} cast={false} r={0.004} />
        <mesh position={[0, 0.06, 0.045]}><circleGeometry args={[0.2, 24]} /><meshStandardMaterial color="#f8ecdc" /></mesh>
        <Box size={[0.46, 0.07, 0.01]} at={[0, -0.3, 0.045]} color="#f8ecdc" cast={false} r={0.003} />
      </group>
    ))}
    <Vanity at={[-1.35, 0, -2.4]} />
    <Stool at={[-1.55, 0, -1.4]} />
    <Rail at={[2.4, 0, -1.7]} turn={-0.45} />
    <Plant at={[-2.75, 0, -2.1]} />
    {/* panelled lower wall, shelf and chandelier */}
    {[-5.2, -4.1, -3, 3.5, 4.6].map((x) => (
      <group key={x} position={[x, 0.62, -2.88]}>
        <Box size={[0.96, 1.1, 0.04]} at={[0, 0, 0]} color="#e2c2d2" r={0.015} />
        <Box size={[0.76, 0.9, 0.04]} at={[0, 0, 0.02]} color="#c495ad" r={0.015} />
      </group>
    ))}
    <Box size={[13, 0.09, 0.12]} at={[0, 1.24, -2.86]} color="#d8b25a" metal={0.7} rough={0.3} r={0.02} />
    <Box size={[1.5, 0.08, 0.34]} at={[-1.35, 2.95, -2.74]} color="#f6e8ee" />
    {[["#e87a9a", -1.9, 0.34], ["#8ac8d8", -1.7, 0.26], ["#d8b25a", -1.05, 0.2], ["#b9a3e8", -0.82, 0.4]].map(([c, x, h]) => <Box key={x} size={[0.16, h as number, 0.16]} at={[x as number, 2.99 + (h as number) / 2, -2.74]} color={c as string} rough={0.3} r={0.05} />)}
    <group position={[0.2, 4.3, -1.6]}>
      <Rod at={[0, 0.6, 0]} r={0.014} h={1.2} color="#d8b25a" metal={0.85} />
      <mesh rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.44, 0.028, 10, 36]} /><meshStandardMaterial color="#d8b25a" metalness={0.85} roughness={0.25} /></mesh>
      {Array.from({ length: 8 }, (_, i) => {
        const a = (i / 8) * 6.283, x = Math.cos(a) * 0.44, z = Math.sin(a) * 0.44;
        return (
          <group key={i}>
            <Bulb at={[x, 0.09, z]} />
            <mesh position={[x, -0.16 - (i % 2) * 0.06, z]}><octahedronGeometry args={[0.055]} /><Glow color="#dff0ff" power={1.3} /></mesh>
          </group>
        );
      })}
      <Halo at={[0, 0, 0]} color="#ffe2b8" size={1.5} opacity={0.3} />
    </group>
    {/* ring light */}
    <group position={[-3.4, 0, -0.3]} rotation={[0, 0.75, 0]}>
      <Rod at={[0, 0.9, 0]} r={0.025} h={1.8} color="#2a2430" metal={0.7} />
      {[0, 2.1, 4.2].map((a) => <Rod key={a} at={[Math.sin(a) * 0.2, 0.12, Math.cos(a) * 0.2]} r={0.018} h={0.46} color="#2a2430" turn={[Math.cos(a) * -1.1, 0, Math.sin(a) * 1.1]} />)}
      <mesh position={[0, 2.1, 0]}><torusGeometry args={[0.33, 0.05, 12, 36]} /><Glow color="#fff2e0" power={1.8} /></mesh>
    </group>
    {/* velvet sofa with cushions */}
    <group position={[4.1, 0, 0.4]} rotation={[0, -1.2, 0]}>
      <Box size={[1.9, 0.34, 0.8]} at={[0, 0.34, 0]} color="#6a4a9a" rough={0.95} r={0.1} />
      <Box size={[1.9, 0.6, 0.24]} at={[0, 0.76, -0.34]} color="#6a4a9a" rough={0.95} r={0.11} />
      {[-0.98, 0.98].map((x) => <Box key={x} size={[0.24, 0.52, 0.82]} at={[x, 0.5, 0]} color="#5c3e88" rough={0.95} r={0.11} />)}
      <Box size={[0.42, 0.38, 0.14]} at={[-0.55, 0.7, -0.14]} color="#e8a0b8" turn={[-0.2, 0, 0.14]} r={0.07} />
      <Box size={[0.42, 0.38, 0.14]} at={[0.6, 0.7, -0.14]} color="#d8b25a" turn={[-0.2, 0, -0.1]} r={0.07} />
      {[-0.8, 0.8].map((x) => <Rod key={x} at={[x, 0.08, 0.2]} r={0.03} top={0.05} h={0.18} color="#d8b25a" metal={0.8} />)}
    </group>
    <Halo at={[1.1, 2.8, -2.6]} color="#ffc2a8" size={4 + Math.sin(f / 40) * 0.1} opacity={0.25} />
    {children}
  </>
);
