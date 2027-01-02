/** Oddbrook University figures: tailored blocky bodies with layered clothes, real hairstyles, accessories and drawn faces. */
import React, { useMemo } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import type { V3 } from "../../CameraRig";
import { rng } from "../../paint";

export type Mood = "smile" | "cool" | "smirk" | "shock" | "smitten" | "laugh";
export type Look = {
  skin: string; lips?: string; lashes?: boolean; brow?: string; eyes?: string; build?: "him" | "her";
  hair: { style: "curls" | "locs" | "pony" | "braids" | "puffs" | "bob"; color: string; tie?: string };
  top: { type: "overshirt" | "varsity" | "blazer" | "knit" | "corset" | "leather"; color: string; inner: string; trim: string };
  bottom: { type: "cargo" | "jeans" | "wide" | "skirt" | "trousers"; color: string; trim?: string };
  shoes: { type: "sneaker" | "heel" | "boot"; color: string; accent: string };
  chain?: string; watch?: string; hoops?: string; studs?: string; shades?: "head" | "on"; specs?: string;
  bag?: string; backpack?: string; headphones?: string; belt?: string;
};
export type Pose = {
  armL?: number; armR?: number; raiseL?: number; raiseR?: number; elbowL?: number; elbowR?: number;
  legL?: number; legR?: number; kneeL?: number; kneeR?: number; nod?: number; look?: number; roll?: number; lean?: number;
};

const geo = new Map<string, THREE.BufferGeometry>();
const box = (w: number, h: number, d: number, r = 0.05) => {
  const key = `${w},${h},${d},${r}`;
  let g = geo.get(key);
  if (!g) geo.set(key, (g = new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.02, h / 2.02, d / 2.02))));
  return g;
};
/** A rounded block whose width and depth change from bottom to top: shoulders, waists, flared trousers. */
const taper = (bottom: number, top: number, h: number, d: number, r = 0.08, dTop = d) => {
  const key = `t${bottom},${top},${h},${d},${r},${dTop}`;
  let g = geo.get(key);
  if (g) return g;
  g = new RoundedBoxGeometry(1, h, 1, 6, Math.min(r, h / 2.02, 0.45));
  const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const t = p.getY(i) / h + 0.5;
    p.setX(i, p.getX(i) * (bottom + (top - bottom) * t));
    p.setZ(i, p.getZ(i) * (d + (dTop - d) * t));
  }
  g.computeVertexNormals();
  geo.set(key, g);
  return g;
};

export const M: React.FC<{ c: string; rough?: number; metal?: number; glow?: number }> = ({ c, rough = 0.7, metal = 0, glow }) =>
  <meshStandardMaterial color={c} roughness={rough} metalness={metal} emissive={glow ? c : "#000000"} emissiveIntensity={glow ?? 0} />;
const B = (w: number, h: number, d: number, at: V3, c: string, r = 0.05, rot?: V3, rough?: number, metal?: number) => (
  <mesh geometry={box(w, h, d, r)} position={at} rotation={rot} castShadow receiveShadow><M c={c} rough={rough} metal={metal} /></mesh>
);
const T = (bottom: number, top: number, h: number, d: number, at: V3, c: string, r = 0.08, rough?: number, dTop?: number) => (
  <mesh geometry={taper(bottom, top, h, d, r, dTop)} position={at} castShadow receiveShadow><M c={c} rough={rough} /></mesh>
);
const ball = (radius: number, at: V3, c: string, scale?: V3, rough?: number, metal?: number) => (
  <mesh position={at} scale={scale} castShadow><sphereGeometry args={[radius, 20, 16]} /><M c={c} rough={rough} metal={metal} /></mesh>
);
const ring = (radius: number, tube: number, at: V3, c: string, rot?: V3, arc = Math.PI * 2) => (
  <mesh position={at} rotation={rot} castShadow><torusGeometry args={[radius, tube, 10, 40, arc]} /><M c={c} rough={0.25} metal={0.9} /></mesh>
);
const Strand: React.FC<{ points: V3[]; r: number; c: string; rough?: number }> = ({ points, r, c, rough = 0.6 }) => {
  const g = useMemo(() => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p))), 16, r, 8), [points, r]);
  return (
    <group>
      <mesh geometry={g} castShadow><M c={c} rough={rough} /></mesh>
      {ball(r, points[points.length - 1], c, undefined, rough)}
    </group>
  );
};

const faces = new Map<string, THREE.Texture>();
export const faceMap = (look: Look, mood: Mood) => {
  const key = [mood, look.skin, look.lips, look.lashes, look.brow, look.eyes].join("|");
  const hit = faces.get(key);
  if (hit) return hit;
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const g = c.getContext("2d")!;
  g.lineCap = "round"; g.lineJoin = "round";
  const ink = "#1c1420";
  const curve = (w: number, color: string, x1: number, y1: number, cx: number, cy: number, x2: number, y2: number) => {
    g.strokeStyle = color; g.lineWidth = w; g.beginPath(); g.moveTo(x1, y1); g.quadraticCurveTo(cx, cy, x2, y2); g.stroke();
  };
  const oval = (x: number, y: number, rx: number, ry: number, color: string) => {
    g.fillStyle = color; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); g.fill();
  };
  const wide = mood === "shock" || mood === "smitten";
  for (const [x, side] of [[158, -1], [354, 1]] as const) {
    if (mood === "laugh") curve(20, ink, x - 46, 232, x, 180, x + 46, 232);
    else {
      const top = wide ? 158 : mood === "cool" || mood === "smirk" ? 204 : 182, bottom = wide ? 282 : 262;
      g.save();
      g.beginPath(); g.moveTo(x - 54, 224); g.quadraticCurveTo(x, top - 36, x + 54, 224 - (look.lashes ? 8 : 0) * side);
      g.quadraticCurveTo(x, bottom + 14, x - 54, 224); g.closePath();
      g.fillStyle = "#ffffff"; g.fill(); g.clip();
      oval(x, 224, mood === "shock" ? 24 : 34, mood === "shock" ? 24 : 38, look.eyes ?? "#5a371f");
      oval(x, 226, mood === "shock" ? 11 : 18, mood === "shock" ? 11 : 21, "#140e12");
      oval(x - 12, 208, 11, 12, "#ffffff"); oval(x + 12, 240, 5, 5, "#ffffff");
      g.restore();
      curve(look.lashes ? 17 : 13, ink, x - 56, 224, x, top - 36, x + 56, 222);
      if (look.lashes) for (let i = 0; i < 3; i++) curve(8, ink, x + side * (34 + i * 8), 200 + i * 9 - (wide ? 16 : 0), x + side * (54 + i * 8), 188 + i * 10 - (wide ? 16 : 0), x + side * (68 + i * 6), 184 + i * 14 - (wide ? 16 : 0));
    }
    const lift = wide ? 38 : mood === "smirk" && side > 0 ? 22 : 0;
    const inner = mood === "cool" ? 8 : 0;
    curve(look.lashes ? 13 : 23, look.brow ?? "#241612", x - side * 52, 142 - lift + inner, x, 118 - lift, x + side * 60, 140 - lift - inner);
  }
  curve(9, "rgba(60,25,15,.35)", 252, 258, 236, 306, 270, 304);
  const lips = look.lips;
  if (mood === "shock") { oval(256, 392, 36, 46, lips ?? "#7c3438"); oval(256, 394, 26, 36, "#3a1018"); }
  else if (mood === "laugh" || mood === "smitten") {
    g.beginPath(); g.moveTo(188, 352); g.quadraticCurveTo(256, 370, 324, 352); g.quadraticCurveTo(310, 440, 256, 442); g.quadraticCurveTo(202, 440, 188, 352); g.closePath();
    g.fillStyle = "#3a1018"; g.fill(); g.save(); g.clip(); g.fillStyle = "#ffffff"; g.fillRect(180, 340, 160, 40); oval(256, 440, 46, 26, "#e8697a"); g.restore();
    g.lineWidth = lips ? 13 : 7; g.strokeStyle = lips ?? "#6e2f33"; g.stroke();
  } else if (lips) {
    const up = mood === "smirk" ? 14 : mood === "smile" ? 8 : 0;
    g.fillStyle = lips; g.beginPath(); g.moveTo(204, 374 - (mood === "smile" ? up : 0));
    g.quadraticCurveTo(232, 348, 256, 362); g.quadraticCurveTo(280, 348, 308, 374 - up);
    g.quadraticCurveTo(256, 428, 204, 374 - (mood === "smile" ? up : 0)); g.fill();
    curve(6, "rgba(60,10,20,.7)", 206, 374 - (mood === "smile" ? up : 0), 256, 386, 306, 374 - up);
    oval(268, 398, 14, 6, "rgba(255,255,255,.45)");
  } else if (mood === "smirk") curve(15, "#5a2428", 204, 382, 270, 396, 318, 354);
  else if (mood === "cool") curve(15, "#5a2428", 208, 376, 256, 392, 304, 372);
  else curve(16, "#5a2428", 196, 362, 256, 424, 316, 362);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  faces.set(key, t);
  return t;
};

const Hair: React.FC<{ hair: Look["hair"] }> = ({ hair }) => {
  const { style, color, tie = "#d9b45a" } = hair;
  const r = rng(11);
  const cap = (back = 0.3, side = 0.2) => (
    <>
      {B(0.62, 0.16, 0.56, [0, 0.305, -0.03], color, 0.08)}
      {B(0.6, back + 0.08, 0.16, [0, 0.3 - back / 2, -0.215], color, 0.078)}
      {[-1, 1].map((s) => <React.Fragment key={s}>{B(0.1, side + 0.06, 0.38, [0.262 * s, 0.3 - side / 2, -0.09], color, 0.048)}</React.Fragment>)}
    </>
  );
  if (style === "curls") return (
    <>
      {cap(0.4, 0.2)}
      {Array.from({ length: 62 }, (_, i) => {
        const x = ((i % 8) - 3.5) * 0.072 + (r() - 0.5) * 0.04, z = (Math.floor(i / 8) - 3.5) * 0.065 + (r() - 0.5) * 0.04;
        const dome = 0.13 * Math.max(0, 1 - (x * x) / 0.1 - (z * z) / 0.14);
        return <React.Fragment key={i}>{ball(0.048 + r() * 0.012, [x, 0.36 + dome + r() * 0.025, z + 0.02], color, undefined, 0.85)}</React.Fragment>;
      })}
      {B(0.012, 0.012, 0.3, [-0.305, 0.215, 0.02], "#c99a72", 0.004, [0.18, 0, 0])}
    </>
  );
  if (style === "locs") return (
    <>
      {cap(0.34, 0.2)}
      {Array.from({ length: 34 }, (_, i) => {
        const a = (i / 34) * Math.PI * 2, x = Math.sin(a), z = Math.cos(a);
        const front = z > 0.55, len = front ? 0.12 + r() * 0.08 : 0.36 + r() * 0.14;
        const top: V3 = [x * 0.16, 0.38, z * 0.14];
        const edge: V3 = [x * 0.34, 0.33 + r() * 0.04, z * 0.31 + (front ? 0.02 : 0)];
        const end: V3 = [x * 0.37, 0.33 - len, z * (front ? 0.36 : 0.34)];
        return <React.Fragment key={i}><Strand points={[top, edge, end]} r={0.036} c={color} rough={0.85} />{i % 7 === 3 && ring(0.038, 0.014, [end[0], end[1] + 0.05, end[2]], tie, [Math.PI / 2, 0, 0])}</React.Fragment>;
      })}
    </>
  );
  if (style === "pony") return (
    <>
      {cap(0.46, 0.3)}
      {ball(0.11, [0, 0.42, -0.2], color, undefined, 0.3)}
      {ring(0.085, 0.028, [0, 0.45, -0.24], tie, [1.0, 0, 0])}
      {[-0.06, -0.02, 0.02, 0.06].map((x, i) => <Strand key={x} points={[[x * 0.4, 0.45, -0.23], [x, 0.6 - (i % 2) * 0.02, -0.4], [x * 2, 0.2, -0.56], [x * 2.6, -0.35, -0.46], [x * 2.2, -0.72 - (i % 2) * 0.07, -0.36]]} r={0.062} c={color} rough={0.28} />)}
      <Strand points={[[0.05, 0.37, 0.29], [0.25, 0.3, 0.3], [0.315, 0.04, 0.24], [0.33, -0.3, 0.2]]} r={0.026} c={color} rough={0.28} />
    </>
  );
  if (style === "braids") return (
    <>
      {cap(0.4, 0.26)}
      {Array.from({ length: 30 }, (_, i) => {
        const a = Math.PI * 0.36 + (i / 29) * Math.PI * 1.28, x = Math.sin(a), z = Math.cos(a), len = 0.85 + r() * 0.12;
        return <React.Fragment key={i}><Strand points={[[x * 0.14, 0.38, z * 0.13], [x * 0.34, 0.3, z * 0.31], [x * 0.37, -0.1, z * 0.34], [x * 0.39, 0.3 - len, z * 0.33]]} r={0.028} c={color} />{i % 4 === 1 && ring(0.03, 0.012, [x * 0.38, 0.4 - len, z * 0.33], tie, [Math.PI / 2, 0, 0])}</React.Fragment>;
      })}
    </>
  );
  if (style === "puffs") return (
    <>
      {cap(0.34, 0.2)}
      {[-1, 1].map((s) => (
        <group key={s} position={[0.27 * s, 0.47, -0.06]}>
          {ball(0.17, [0, 0, 0], color, undefined, 0.95)}
          {Array.from({ length: 34 }, (_, i) => {
            const y = 1 - (i / 33) * 2, q = Math.sqrt(1 - y * y), a = i * 2.4;
            return <React.Fragment key={i}>{ball(0.052, [Math.cos(a) * q * 0.17, y * 0.17, Math.sin(a) * q * 0.17], color, undefined, 0.95)}</React.Fragment>;
          })}
          {ring(0.09, 0.022, [-0.1 * s, -0.12, 0], tie, [Math.PI / 2, 0.7 * s, 0])}
        </group>
      ))}
      {[-1, 1].map((s) => <Strand key={s} points={[[0.2 * s, 0.34, 0.3], [0.33 * s, 0.14, 0.28], [0.31 * s, -0.1, 0.26], [0.35 * s, -0.22, 0.24]]} r={0.018} c={color} />)}
    </>
  );
  return (
    <>
      {B(0.68, 0.22, 0.64, [0, 0.27, -0.01], color, 0.11, undefined, 0.35)}
      {B(0.66, 0.66, 0.16, [0, -0.01, -0.26], color, 0.07, undefined, 0.35)}
      {[-1, 1].map((s) => <React.Fragment key={s}>{B(0.11, 0.64, 0.46, [0.31 * s, 0, -0.04], color, 0.055, [0, 0, 0.05 * s], 0.35)}</React.Fragment>)}
      {B(0.46, 0.11, 0.09, [-0.07, 0.29, 0.28], color, 0.045, [0, 0, 0.2], 0.35)}
      {B(0.13, 0.035, 0.05, [-0.25, 0.23, 0.32], tie, 0.012, [0, 0, 0.5], 0.2, 0.9)}
    </>
  );
};

export const Figure: React.FC<{ look: Look; pose?: Pose; mood?: Mood; position?: V3; turn?: number; scale?: number; holdR?: React.ReactNode; holdL?: React.ReactNode }> =
  ({ look, pose = {}, mood = "smile", position = [0, 0, 0], turn = 0, scale = 1, holdR, holdL }) => {
    const { armL = 0, armR = 0, raiseL = 0.1, raiseR = 0.1, elbowL = 0.18, elbowR = 0.18, legL = 0, legR = 0, kneeL = 0, kneeR = 0, nod = 0, look: turnHead = 0, roll = 0, lean = 0 } = pose;
    const her = look.build === "her";
    const { top, bottom, shoes, skin } = look;
    const shoulder = her ? 0.6 : 0.8, waist = her ? 0.42 : 0.56, hips = her ? 0.62 : 0.58;
    const sleeveless = top.type === "corset";
    const short = bottom.type === "skirt";
    const legC = short ? skin : bottom.color;

    const shoe = () => shoes.type === "heel" ? (
      <group position={[0, -0.56, 0.03]}>
        {B(0.2, 0.09, 0.34, [0, -0.02, 0.08], shoes.color, 0.04, [0.12, 0, 0], 0.2)}
        {B(0.055, 0.17, 0.055, [0, -0.085, -0.08], shoes.color, 0.015, undefined, 0.2)}
        {B(0.22, 0.03, 0.07, [0, 0.07, 0.02], shoes.accent, 0.012, undefined, 0.2, 0.8)}
      </group>
    ) : (
      <group position={[0, -0.57, 0.07]}>
        {B(0.3, 0.075, 0.5, [0, -0.085, 0.01], "#f4f2f6", 0.03)}
        {B(0.305, 0.022, 0.505, [0, -0.052, 0.01], shoes.accent, 0.008)}
        {B(0.285, 0.14, 0.4, [0, 0.015, -0.035], shoes.color, 0.065)}
        {B(0.27, 0.085, 0.17, [0, -0.012, 0.17], shoes.color, 0.04)}
        {B(0.2, shoes.type === "boot" ? 0.18 : 0.08, 0.16, [0, 0.11, -0.12], shoes.color, 0.035)}
        {[0, 1, 2].map((i) => <React.Fragment key={i}>{B(0.15, 0.018, 0.025, [0, 0.09 - i * 0.012, 0.01 + i * 0.05], "#f4f2f6", 0.008)}</React.Fragment>)}
        {[-1, 1].map((s) => <React.Fragment key={s}>{B(0.012, 0.035, 0.24, [0.145 * s, 0.01, -0.03], shoes.accent, 0.005, [-0.25, 0, 0])}</React.Fragment>)}
      </group>
    );
    const leg = (s: -1 | 1, fwd: number, bend: number) => (
      <group position={[s * (her ? 0.16 : 0.17), 1.2, 0]} rotation={[-fwd, 0, 0]}>
        {T(her ? 0.22 : 0.27, her ? 0.3 : 0.31, 0.62, her ? 0.26 : 0.31, [0, -0.29, 0], legC, 0.07)}
        <group position={[0, -0.58, 0]} rotation={[bend, 0, 0]}>
          {T(bottom.type === "wide" ? 0.36 : her ? 0.17 : 0.24, bottom.type === "wide" ? 0.23 : her ? 0.22 : 0.27, 0.56, bottom.type === "wide" ? 0.34 : her ? 0.21 : 0.28, [0, -0.25, 0], legC, 0.06)}
          {bottom.type === "cargo" && (<>{B(0.07, 0.24, 0.22, [0.14 * s, 0.04, 0], bottom.color, 0.025)}{B(0.075, 0.045, 0.23, [0.145 * s, 0.15, 0], bottom.trim ?? "#222", 0.012)}{B(0.27, 0.09, 0.31, [0, -0.47, 0], bottom.color, 0.04)}</>)}
          {bottom.type === "jeans" && (<>{B(0.255, 0.07, 0.295, [0, -0.48, 0], bottom.trim ?? "#9fb6d8", 0.025)}{B(0.012, 0.5, 0.012, [0.125 * s, -0.23, 0], bottom.trim ?? "#9fb6d8", 0.004)}</>)}
          {bottom.type === "trousers" && B(0.012, 0.5, 0.012, [0, -0.24, 0.142], bottom.trim ?? "#111", 0.004)}
          {shoe()}
        </group>
      </group>
    );
    const arm = (s: -1 | 1, fwd: number, out: number, bend: number, item?: React.ReactNode) => {
      const sleeve = sleeveless ? skin : top.type === "varsity" ? top.trim : top.color;
      const w = her ? 0.17 : 0.23;
      return (
        <group position={[s * (shoulder / 2 + w / 2 - 0.02), 1.95, 0]} rotation={[-fwd, 0, s * out]}>
          {ball(w * 0.47, [0, -0.02, 0], sleeve)}
          {T(w * 0.86, w, 0.42, w * 1.06, [0, -0.2, 0], sleeve, 0.07)}
          <group position={[0, -0.4, 0]} rotation={[-bend, 0, 0]}>
            {T(w * 0.72, w * 0.9, 0.36, w * 0.9, [0, -0.16, 0], sleeve, 0.055)}
            {!sleeveless && B(w * 0.82, 0.07, w * 0.98, [0, -0.32, 0], top.trim, 0.022)}
            {look.watch && s < 0 && (<>{B(w * 0.76, 0.05, w * 0.92, [0, -0.375, 0], look.watch, 0.014, undefined, 0.2, 0.95)}{B(0.03, 0.09, 0.09, [-w * 0.4, -0.375, 0], "#101018", 0.012)}</>)}
            {B(w * 0.64, 0.16, w * 0.84, [0, -0.44, 0.005], skin, 0.06)}
            {B(0.055, 0.1, 0.07, [-s * w * 0.34, -0.42, 0.065], skin, 0.025)}
            {her && B(w * 0.6, 0.025, 0.03, [0, -0.515, 0.06], look.lips ?? "#c2334d", 0.008)}
            {item && <group position={[0, -0.47, 0.07]}>{item}</group>}
          </group>
        </group>
      );
    };

    return (
      <group position={position} rotation={[0, turn, 0]} scale={scale}>
        {leg(-1, legL, kneeL)}
        {leg(1, legR, kneeR)}
        {T(hips - 0.04, waist + 0.01, 0.2, her ? 0.265 : 0.31, [0, 1.2, 0], short ? bottom.color : bottom.color, 0.07)}
        {short && (
          <>
            {T(0.72, 0.5, 0.36, 0.44, [0, 1.04, 0], bottom.color, 0.04, 0.55, 0.3)}
            {Array.from({ length: 9 }, (_, i) => <React.Fragment key={i}>{B(0.012, 0.34, 0.012, [(i - 4) * 0.068, 1.04, 0.19 - 0.001 * i], bottom.trim ?? "#222", 0.004, [-0.16, 0, (i - 4) * 0.028])}</React.Fragment>)}
          </>
        )}
        <group position={[0, 1.25, 0]} rotation={[lean, 0, 0]}>
          <group position={[0, -1.25, 0]}>
            {(look.belt || bottom.type === "trousers" || bottom.type === "cargo") && (<>{B(waist + 0.06, 0.07, her ? 0.32 : 0.37, [0, 1.285, 0], look.belt ?? "#1a1620", 0.02)}{B(0.1, 0.075, 0.02, [0, 1.285, her ? 0.165 : 0.19], "#e8c873", 0.008, undefined, 0.2, 0.95)}</>)}
            {/* body */}
            {top.type === "corset" ? (
              <>
                {T(waist - 0.01, waist + 0.03, 0.24, 0.27, [0, 1.42, 0], skin, 0.07)}
                {T(waist, shoulder - 0.06, 0.42, 0.28, [0, 1.72, 0], top.color, 0.08, 0.35, 0.34)}
                {[-1, 1].map((s) => <React.Fragment key={s}>{B(0.04, 0.16, 0.34, [0.16 * s, 1.98, 0], top.trim, 0.012)}{B(0.14, 0.1, 0.3, [0.2 * s, 1.95, -0.005], skin, 0.04)}</React.Fragment>)}
              </>
            ) : (
              <>
                {T(waist, shoulder, 0.76, her ? 0.3 : 0.38, [0, 1.63, 0], top.inner, 0.1, undefined, her ? 0.34 : 0.4)}
                {top.type === "knit" ? (
                  <>
                    {T(waist + 0.05, shoulder + 0.04, 0.6, her ? 0.34 : 0.42, [0, 1.71, 0], top.color, 0.12, 0.95)}
                    {B(waist + 0.07, 0.075, her ? 0.36 : 0.44, [0, 1.43, 0], top.trim, 0.03)}
                    {B(0.24, 0.07, 0.24, [0, 2.02, 0], top.trim, 0.03)}
                  </>
                ) : (
                  <>
                    {[-1, 1].map((s) => (
                      <group key={s}>
                        {/* open front panel, worn over the inner layer */}
                        <mesh geometry={taper(waist / 2 - 0.02, shoulder / 2 - 0.07, 0.76, her ? 0.36 : 0.44, 0.05)} position={[s * (waist / 4 + 0.075), 1.625, 0]} rotation={[0, 0, -s * ((shoulder - waist) / 2.6)]} castShadow>
                          <M c={top.color} rough={top.type === "leather" ? 0.28 : 0.75} />
                        </mesh>
                        {(top.type === "blazer" || top.type === "leather" || top.type === "overshirt") && B(0.1, 0.34, 0.03, [s * 0.11, 1.8, (her ? 0.19 : 0.23)], top.type === "overshirt" ? top.color : top.trim, 0.012, [0, 0, -s * 0.34])}
                        {B(0.16, 0.035, 0.02, [s * (waist / 2 - 0.08), 1.47, her ? 0.183 : 0.222], top.trim, 0.008)}
                      </group>
                    ))}
                    {B(shoulder - 0.04, 0.7, 0.06, [0, 1.64, her ? -0.16 : -0.2], top.color, 0.03)}
                    {top.type === "varsity" && (
                      <>
                        {B(waist + 0.08, 0.09, 0.46, [0, 1.29, 0], top.trim, 0.035)}
                        {B(0.36, 0.09, 0.34, [0, 2.02, -0.02], top.trim, 0.04)}
                        {B(0.15, 0.17, 0.02, [-0.21, 1.78, 0.228], top.trim, 0.02)}
                        {B(0.07, 0.09, 0.015, [-0.21, 1.78, 0.238], top.color, 0.012)}
                      </>
                    )}
                    {top.type === "blazer" && [0, 1].map((i) => <React.Fragment key={i}>{ball(0.022, [0.06, 1.52 - i * 0.11, her ? 0.19 : 0.235], "#e8c873", undefined, 0.2, 0.95)}</React.Fragment>)}
                    {top.type === "leather" && B(0.012, 0.6, 0.012, [-0.12, 1.62, her ? 0.188 : 0.228], "#d8dbe6", 0.004, [0, 0, -0.12], 0.2, 0.95)}
                  </>
                )}
              </>
            )}
            {look.chain && (<>
              {ring(0.17, 0.014, [0, 1.985, her ? 0.17 : 0.205], look.chain, [-0.28, 0, Math.PI], Math.PI)}
              {ball(0.036, [0, 1.8, her ? 0.215 : 0.255], look.chain, [1, 1.25, 0.5], 0.15, 1)}
            </>)}
            {look.backpack && (<>
              {B(0.56, 0.62, 0.22, [0, 1.68, -0.32], look.backpack, 0.1)}
              {B(0.36, 0.22, 0.06, [0, 1.54, -0.45], look.backpack, 0.03)}
              {B(0.3, 0.018, 0.012, [0, 1.63, -0.487], "#e8c873", 0.004)}
              {B(0.13, 0.1, 0.02, [-0.1, 1.86, -0.44], "#e8564a", 0.01, [0, 0, 0.2])}
              {[-1, 1].map((s) => <React.Fragment key={s}>{B(0.085, 0.6, 0.04, [0.25 * s, 1.74, 0.215], look.backpack!, 0.015, [-0.05, 0, 0.05 * s])}</React.Fragment>)}
            </>)}
            {look.headphones && (<>
              {ring(0.22, 0.035, [0, 2.06, -0.02], look.headphones, [Math.PI / 2 + 0.35, 0, 0])}
              {[-1, 1].map((s) => <React.Fragment key={s}>{B(0.11, 0.19, 0.17, [0.2 * s, 2.01, 0.13], look.headphones!, 0.055, [0.35, 0.3 * s, 0], 0.25, 0.5)}</React.Fragment>)}
            </>)}
            {arm(-1, armL, raiseL, elbowL, holdL ?? (look.bag ? (
              <group position={[-0.02, -0.16, -0.02]}>
                {ring(0.11, 0.016, [0, 0.07, 0], "#e8c873", [0, Math.PI / 2, 0], Math.PI)}
                {B(0.14, 0.24, 0.36, [0, -0.08, 0], look.bag, 0.04, undefined, 0.25)}
                {B(0.02, 0.05, 0.08, [-0.075, -0.03, 0], "#e8c873", 0.008, undefined, 0.2, 0.95)}
              </group>
            ) : undefined))}
            {arm(1, armR, raiseR, elbowR, holdR)}
            {/* head */}
            {B(her ? 0.15 : 0.2, 0.16, her ? 0.15 : 0.2, [0, 2.05, 0], skin, 0.05)}
            <group position={[0, 2.4, 0]} rotation={[nod, turnHead, roll]}>
              <mesh geometry={taper(her ? 0.45 : 0.55, 0.57, 0.6, her ? 0.46 : 0.5, 0.2, 0.52)} castShadow receiveShadow><M c={skin} rough={0.6} /></mesh>
              {[-1, 1].map((s) => (
                <group key={s}>
                  {B(0.07, 0.15, 0.11, [0.29 * s, -0.02, -0.02], skin, 0.033)}
                  {look.studs && ball(0.026, [0.325 * s, -0.08, 0.01], look.studs, undefined, 0.1, 1)}
                  {look.hoops && ring(0.085, 0.014, [0.335 * s, -0.16, 0.0], look.hoops, [0, Math.PI / 2, 0])}
                </group>
              ))}
              <mesh position={[0, -0.02, 0.268]}>
                <planeGeometry args={[0.52, 0.52]} />
                <meshBasicMaterial map={faceMap(look, mood)} transparent depthWrite={false} toneMapped={false} />
              </mesh>
              <Hair hair={look.hair} />
              {look.specs && (<group position={[0, 0.005, 0.3]}>
                {[-1, 1].map((s) => <React.Fragment key={s}>{ring(0.093, 0.011, [0.108 * s, 0, 0], look.specs!)}{B(0.012, 0.012, 0.3, [0.275 * s, 0.015, -0.15], look.specs!, 0.004)}</React.Fragment>)}
                {B(0.05, 0.012, 0.012, [0, 0.03, 0], look.specs, 0.004)}
              </group>)}
              {look.shades && (<group position={look.shades === "head" ? [0, 0.3, 0.3] : [0, 0.01, 0.305]} rotation={[look.shades === "head" ? -0.55 : 0, 0, 0]}>
                {[-1, 1].map((s) => <React.Fragment key={s}>{B(0.2, 0.1, 0.022, [0.12 * s, 0, 0], "#1b1424", 0.035, [0, 0, 0.1 * s], 0.08, 0.6)}{B(0.21, 0.015, 0.028, [0.12 * s, 0.05, 0], "#e8c873", 0.006, [0, 0, 0.1 * s], 0.2, 0.95)}</React.Fragment>)}
                {B(0.06, 0.014, 0.02, [0, 0.03, 0], "#e8c873", 0.005, undefined, 0.2, 0.95)}
              </group>)}
            </group>
          </group>
        </group>
      </group>
    );
  };
