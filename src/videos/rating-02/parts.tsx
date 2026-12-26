/** The Rating: the number over every head, the actor that moves our figures, and the sets. */
import React from "react";
import { useCurrentFrame } from "remotion";
import * as THREE from "three";
import type { V3 } from "../../lib/CameraRig";
import { Cute, STYLES, type CutePose, type Mood, type Who } from "../../lib/blocky/cute";
import type { Voice } from "../../lib/blocky/actor";
import { Atmosphere } from "../../lib/blocky/look";
import { Cube, Glow } from "../../lib/blocky/town";
import { rng } from "../../lib/paint";
import { clamp01, ease } from "../../lib/timing";

/* ---------- the rating ---------- */
export type Check = "blue" | "black";
const textures = new Map<string, THREE.Texture>();
const tint = (v: number) => (v < 0 ? "#ffffff" : v < 1 ? "#b9bccb" : v < 2 ? "#8fd0ff" : v < 3 ? "#8ee6a0" : v < 4 ? "#ffd93b" : "#ff9ed0");
const draw = (text: string, color: string, check?: Check) => {
  const key = text + color + check;
  const hit = textures.get(key);
  if (hit) return hit;
  const c = document.createElement("canvas");
  c.width = 640; c.height = 160;
  const g = c.getContext("2d")!;
  g.fillStyle = check === "black" ? "#ffffff" : color;
  g.beginPath(); g.roundRect(6, 6, 628, 148, 74); g.fill();
  g.fillStyle = "#14101f"; g.beginPath(); g.roundRect(16, 16, 608, 128, 64); g.fill();
  g.fillStyle = color; g.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 23 : 50;
    g[i ? "lineTo" : "moveTo"](88 + Math.cos(a) * r, 82 + Math.sin(a) * r);
  }
  g.fill();
  g.font = "900 92px Arial Black, Arial, sans-serif"; g.textBaseline = "middle"; g.textAlign = "center";
  g.fillText(text, check ? 320 : 372, 86);
  if (check) {
    g.fillStyle = check === "blue" ? "#2f9bff" : "#000000";
    g.beginPath(); g.arc(548, 80, 50, 0, Math.PI * 2); g.fill();
    g.lineWidth = 9; g.strokeStyle = check === "blue" ? "#2f9bff" : "#ffffff"; g.stroke();
    g.strokeStyle = "#ffffff"; g.lineWidth = 15; g.lineCap = "round"; g.lineJoin = "round";
    g.beginPath(); g.moveTo(524, 82); g.lineTo(542, 100); g.lineTo(574, 62); g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  textures.set(key, t);
  return t;
};
export const Rating: React.FC<{ value: number; at: V3; size?: number; check?: Check; glitch?: number; deep?: boolean }> = ({ value, at, size = 0.25, check, glitch = 0, deep }) => {
  const frame = useCurrentFrame();
  const r = rng(frame * 13 + 3);
  const jit = glitch ? (r() - 0.5) * 0.25 * glitch : 0;
  const shown = glitch && r() < 0.45 * glitch ? (r() * 10 - 5).toFixed(3) : value.toFixed(3);
  const map = draw(shown, glitch && r() < 0.3 ? "#ff3b5c" : tint(value), check);
  return <sprite position={[at[0] + jit, at[1], at[2]]} scale={[size * 4, size, 1]} renderOrder={5}><spriteMaterial map={map} toneMapped={false} fog={false} depthTest={!!deep} depthWrite={false} /></sprite>;
};

/* ---------- acting ---------- */
type Joints = Required<CutePose>;
const REST: Joints = { armL: 0, armR: 0, raiseL: 0.14, raiseR: 0.14, elbowL: 0.16, elbowR: 0.16, legL: 0, legR: 0, kneeL: 0, kneeR: 0, nod: 0, look: 0, roll: 0, lean: 0 };
export const P = {
  cheer: { raiseL: 2.5, raiseR: 2.5, elbowL: 0.35, elbowR: 0.35, nod: -0.15 },
  point: { armR: 1.55, elbowR: 0.05, lean: 0.14 },
  push: { armL: 1.5, armR: 1.5, elbowL: 0.15, elbowR: 0.15, lean: 0.2 },
  open: { raiseL: 0.9, raiseR: 0.9, armL: 0.5, armR: 0.5, elbowL: 0.7, elbowR: 0.7 },
  chest: { armR: 0.75, raiseR: -0.3, elbowR: 2.0 },
  hug: { armL: 1.35, armR: 1.35, elbowL: 0.9, elbowR: 0.9, raiseL: 0.3, raiseR: 0.3, lean: 0.12 },
  mic: { armR: 0.7, elbowR: 2.1, raiseR: -0.15 },
  sit: { legL: 1.55, legR: 1.55, kneeL: 1.55, kneeR: 1.55 },
  play: { legL: 1.55, legR: 1.55, kneeL: 1.55, kneeR: 1.55, armL: 0.75, armR: 0.75, elbowL: 0.85, elbowR: 0.85, lean: 0.14, nod: 0.12 },
  down: { legL: 1.5, legR: 1.2, kneeL: 0.5, kneeR: 1.6, armL: -0.7, armR: -0.5, raiseL: 0.5, raiseR: 0.6, lean: -0.25 },
  curl: { legL: 1.7, legR: 1.55, kneeL: 2.25, kneeR: 2.1, armL: 0.75, armR: 0.6, elbowL: 0.55, elbowR: 0.75, lean: 0.24, nod: 0.02 },
  grab: { armR: 1.2, elbowR: 0.6, lean: 0.18 },
  stick: { armR: 2.6, elbowR: 0.5, lean: -0.1 },
  run: { lean: 0.28, armL: -0.4, armR: 0.9, elbowL: 1.4, elbowR: 1.4 },
} satisfies Record<string, Partial<Joints>>;

/** From scene frame `at`: a mood and pose, and optionally a new spot (and height) to move to over `move` frames. */
export type Act = { at: number; pose?: keyof typeof P | "rest"; mood?: Mood; x?: number; y?: number; z?: number; turn?: number; move?: number } & Partial<Joints>;
export type ActorProps = { who: Who; f: number; acts: Act[]; talk?: Voice; seed?: number; value?: number; check?: Check; glitch?: number; size?: number; hold?: React.ReactNode; walking?: boolean; deep?: boolean };

export const Actor: React.FC<ActorProps> = ({ who, f, acts, talk, seed = 1, value, check, glitch, size = 0.25, hold, walking, deep }) => {
  const frame = useCurrentFrame();
  let pose: Joints = REST, mood: Mood = "smile", x = 0, y = 0, z = 0, turn = 0;
  const list = acts.map((a) => {
    const { at, pose: name, mood: m, x: ax, y: ay, z: az, turn: at_, move, ...j } = a;
    if (name) pose = name === "rest" ? REST : { ...REST, ...P[name] };
    pose = { ...pose, ...j };
    mood = m ?? mood; x = ax ?? x; y = ay ?? y; z = az ?? z; turn = at_ ?? turn;
    return { at, move: move ?? 24, pose, mood, x, y, z, turn };
  });
  let i = 0;
  while (i + 1 < list.length && f >= list[i + 1].at) i++;
  const cur = list[i], prev = list[Math.max(0, i - 1)], since = f - cur.at;
  const t = i ? ease(since, 0, 9) : 1;
  const joints = { ...REST };
  for (const k of Object.keys(REST) as (keyof Joints)[]) joints[k] = prev.pose[k] + (cur.pose[k] - prev.pose[k]) * t;

  const dist = Math.hypot(cur.x - prev.x, cur.z - prev.z);
  const gone = i ? clamp01(since / cur.move) : 1;
  const moving = dist > 0.05 && gone < 1;
  const px = prev.x + (cur.x - prev.x) * gone, pz = prev.z + (cur.z - prev.z) * gone, py = prev.y + (cur.y - prev.y) * gone;
  let face = prev.turn + (cur.turn - prev.turn) * ease(since, 0, 8);
  if (moving) face = Math.atan2(cur.x - prev.x, cur.z - prev.z);

  const r = rng(seed * 97);
  const offset = r() * 100, breath = Math.sin((frame + offset) / 11);
  const tick = (frame + Math.floor(offset * 3)) % (70 + Math.floor(r() * 50));
  const lid = tick < 2 ? 1 : tick < 4 ? 2 : tick < 6 ? 1 : 0;
  const mouth = talk?.(frame);
  if (moving || walking) {
    const step = Math.sin((walking ? frame / 2.6 : gone * dist * 4.6) + seed);
    joints.legL += step * 0.45; joints.legR -= step * 0.45;
    joints.kneeL += Math.max(0, -step) * 0.9; joints.kneeR += Math.max(0, step) * 0.9;
    joints.armL -= step * 0.5; joints.armR += step * 0.5;
  }
  joints.armR += (mouth?.open ?? 0) * 0.05;
  joints.raiseL += breath * 0.02; joints.raiseR += breath * 0.02;
  joints.nod -= (mouth?.open ?? 0) * 0.03;
  joints.look += Math.sin((frame + offset) / 23) * 0.05;
  joints.roll += Math.sin((frame + offset) / 31) * 0.02;
  // a seated figure keeps its hips where the legs would have been
  const sat = clamp01((joints.kneeL + joints.kneeR) / 3) * clamp01((joints.legL + joints.legR) / 3);
  const scale = STYLES[who] ? ((STYLES[who] as { size?: number }).size ?? 1) : 1;
  const yy = py - sat * 0.52 * scale;
  return (
    <>
      <Cute who={who} position={[px, yy, pz]} turn={face} mood={cur.mood} mouth={mouth} lid={lid} pose={joints} holdR={hold} />
      {value !== undefined && <Rating value={value} at={[px, yy + 2.88 * scale, pz]} size={size} check={check} glitch={glitch} deep={deep} />}
    </>
  );
};

/* ---------- sets ---------- */
const BULBS = ["#ffd45e", "#ff7ac6", "#5ce1ff", "#8ee6a0"];
const Strings: React.FC<{ z: number; y: number; on: boolean }> = ({ z, y, on }) => (
  <>
    {Array.from({ length: 17 }, (_, i) => {
      const x = -6.4 + i * 0.8, sag = -Math.abs(Math.sin((i / 16) * Math.PI * 2)) * 0.35;
      return <mesh key={i} position={[x, y + sag, z]}><sphereGeometry args={[0.07, 10, 8]} /><Glow color={BULBS[i % 4]} power={on ? 2.4 : 0.6} /></mesh>;
    })}
  </>
);

export const STAGE = 0.5;
export const Festival: React.FC<{ dim?: number; lit?: boolean; balcony?: boolean; children?: React.ReactNode }> = ({ dim = 0.1, lit = true, balcony = true, children }) => (
  <>
    <Atmosphere time="evening" dim={dim} fog={false} />
    <Cube size={[60, 0.2, 60]} at={[0, -0.11, 0]} color="#6a5a7e" cast={false} />
    {Array.from({ length: 24 }, (_, i) => <Cube key={i} size={[0.03, 0.012, 40]} at={[-18 + i * 1.5, 0, 0]} color="#584a6c" cast={false} r={0} />)}
    {/* stage */}
    <Cube size={[7, STAGE, 3.4]} at={[0, STAGE / 2, -3]} color="#7a4a5e" />
    <Cube size={[7.1, 0.1, 3.5]} at={[0, STAGE, -3]} color="#c98a5a" />
    {[-3.4, 3.4].map((x) => <Cube key={x} size={[0.22, 4.4, 0.22]} at={[x, 2.2, -4.5]} color="#3a2c52" />)}
    <Cube size={[7, 0.22, 0.22]} at={[0, 4.4, -4.5]} color="#3a2c52" />
    <Cube size={[6.6, 3.6, 0.1]} at={[0, 2.3, -4.75]} color="#43306a" cast={false} />
    {[-2.4, 0, 2.4].map((x, i) => <mesh key={x} position={[x, 3.9, -4.4]}><sphereGeometry args={[0.16, 14, 10]} /><Glow color={BULBS[i]} power={lit ? 2.6 : 0.6} /></mesh>)}
    {/* the town behind */}
    {[[-9, 5, "#ffd575"], [-6, 6.4, "#86dcee"], [6, 5.6, "#ffabc6"], [9, 6.8, "#bdee98"]].map(([x, h, c]) => (
      <group key={x as number} position={[x as number, 0, -8]}>
        <Cube size={[2.6, h as number, 2]} at={[0, (h as number) / 2, 0]} color={c as string} cast={false} />
        {[0, 1, 2, 3, 4, 5].map((k) => <mesh key={k} position={[-0.55 + (k % 2) * 1.1, 1.2 + Math.floor(k / 2) * 1.3, 1.02]}><planeGeometry args={[0.55, 0.7]} /><Glow color="#ffd98a" power={1.3} /></mesh>)}
      </group>
    ))}
    {balcony && (
      <group position={[0, 0, -6.6]}>
        <Cube size={[3.2, 5, 1.4]} at={[0, 2.5, -0.6]} color="#f2ecdf" />
        <Cube size={[2.8, 0.2, 1.4]} at={[0, 4.95, 0.4]} color="#e8d9b0" />
        <Cube size={[2.8, 0.08, 0.1]} at={[0, 5.75, 1.05]} color="#e8c873" />
        {[-1.35, -0.9, -0.45, 0, 0.45, 0.9, 1.35].map((x) => <Cube key={x} size={[0.07, 0.7, 0.07]} at={[x, 5.38, 1.05]} color="#e8c873" />)}
      </group>
    )}
    <Strings z={-1.2} y={4.3} on={lit} />
    <Strings z={-4.3} y={4.9} on={lit} />
    <pointLight position={[0, 3.6, 0]} color="#ffe2c2" intensity={14} distance={11} />
    {children}
  </>
);

export const Piano: React.FC<{ at: V3 }> = ({ at }) => (
  <group position={at}>
    <Cube size={[1.5, 0.75, 0.55]} at={[0, 0.82, 0]} color="#1b1622" />
    <Cube size={[1.56, 0.08, 0.6]} at={[0, 1.22, 0]} color="#2c2438" />
    <Cube size={[1.34, 0.07, 0.24]} at={[0, 0.8, 0.36]} color="#f4f0ea" />
    {Array.from({ length: 11 }, (_, i) => <Cube key={i} size={[0.05, 0.03, 0.13]} at={[-0.57 + i * 0.114, 0.85, 0.31]} color="#14101a" />)}
    {[-0.66, 0.66].map((x) => <Cube key={x} size={[0.1, 0.45, 0.1]} at={[x, 0.22, 0.1]} color="#1b1622" />)}
    <Cube size={[0.6, 0.08, 0.4]} at={[0, 0.52, 0.9]} color="#6d4a30" />
  </group>
);

export const Bill: React.FC<{ at: V3; turn?: number; tilt?: number }> = ({ at, turn = 0, tilt = 0 }) => (
  <group position={at} rotation={[tilt, turn, tilt * 0.6]}>
    <Cube size={[0.34, 0.012, 0.17]} at={[0, 0, 0]} color="#7fd18c" cast={false} r={0.004} />
    <Cube size={[0.1, 0.016, 0.1]} at={[0, 0, 0]} color="#2f7a46" cast={false} r={0.03} />
  </group>
);

/** Where nobody thinks about anybody. */
export const River: React.FC<{ dim?: number; children?: React.ReactNode }> = ({ dim = 0.1, children }) => {
  const frame = useCurrentFrame();
  const r = rng(31);
  return (
    <>
      <Atmosphere time="night" dim={dim} fog={false} />
      <Cube size={[60, 0.3, 7]} at={[0, -0.16, 0.6]} color="#3c4a44" cast={false} />
      <Cube size={[60, 0.12, 40]} at={[0, -0.35, -22]} color="#16244a" cast={false} />
      {Array.from({ length: 60 }, (_, i) => {
        const x = (r() - 0.5) * 24, z = -3.4 - r() * 14, w = 0.3 + r() * 0.9, p = r() * 6;
        return <mesh key={i} position={[x + Math.sin(frame / 25 + p) * 0.2, -0.27, z]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[w, 0.05]} /><Glow color="#8fb6ff" power={0.9} opacity={0.35 + 0.3 * Math.sin(frame / 14 + p)} /></mesh>;
      })}
      <mesh position={[5.5, 9, -30]}><sphereGeometry args={[1.5, 32, 24]} /><Glow color="#dfe8ff" power={1.6} /></mesh>
      {Array.from({ length: 40 }, (_, i) => <Cube key={i} size={[0.04, 0.3 + r() * 0.45, 0.04]} at={[(r() - 0.5) * 11, 0.2, -2.6 - r() * 0.4]} color="#4f6a4a" />)}
      <Cube size={[0.12, 3, 0.12]} at={[-2.3, 1.5, -1.8]} color="#20202c" />
      <mesh position={[-2.3, 3.05, -1.8]}><sphereGeometry args={[0.18, 14, 10]} /><Glow color="#ffd98a" power={2.4} /></mesh>
      <pointLight position={[-2.1, 2.8, -0.8]} color="#ffcf8a" intensity={12} distance={8} />
      <pointLight position={[1.5, 2.6, 3]} color="#9fb4ff" intensity={8} distance={8} />
      {children}
    </>
  );
};

/** A warm soft place for the good memories. */
export const Memory: React.FC<{ children?: React.ReactNode }> = ({ children }) => {
  const frame = useCurrentFrame();
  const r = rng(77);
  return (
    <>
      <Atmosphere time="morning" fog={false} />
      <mesh><sphereGeometry args={[40, 24, 16]} /><meshBasicMaterial color="#f2b98a" side={THREE.BackSide} fog={false} /></mesh>
      <Cube size={[30, 0.2, 30]} at={[0, -0.11, 0]} color="#c98f6a" cast={false} />
      {Array.from({ length: 45 }, (_, i) => {
        const x = (r() - 0.5) * 10, y = 0.4 + r() * 4.5, z = -3 - r() * 5, p = r() * 6;
        return <mesh key={i} position={[x, y + Math.sin(frame / 22 + p) * 0.12, z]}><sphereGeometry args={[0.04 + r() * 0.08, 10, 8]} /><Glow color={i % 2 ? "#fff0c0" : "#ffd0dc"} power={1.8} opacity={0.8} /></mesh>;
      })}
      <pointLight position={[1, 3.5, 2.5]} color="#ffe0b8" intensity={12} distance={9} />
      {children}
    </>
  );
};
