/** Cameras, cast and sets for The Rating's later parts. The same file sits in each part's folder, so each renders on its own. */
import React from "react";
import { useCurrentFrame } from "remotion";
import { voice } from "../../lib/blocky/actor";
import type { Shot } from "../../lib/blocky/film";
import { Atmosphere } from "../../lib/blocky/look";
import { Cube, Glow } from "../../lib/blocky/town";
import type { Who } from "../../lib/blocky/cute";
import type { V3 } from "../../lib/CameraRig";
import { ease } from "../../lib/timing";
import type { Timeline } from "../../lib/types";
import { Actor, type Act, type ActorProps } from "./parts";

export const RED = "#ff5d5d", GOLD = "#ffc46b", BLUE = "#7cc4ff", PINK = "#ff9ec4";
export const lerp = (f: number, a: number, b: number, from: number, to: number) => from + (to - from) * ease(f, a, b);

export const timing = (tl: Timeline) => {
  const start = (i: number) => tl.lines![i];
  const end = (i: number) => tl.lines![i + 1] ?? tl.frames;
  const len = (i: number) => end(i) - start(i);
  const T = (i: number) => voice(tl, start(i), end(i));
  /** Scene frame at which the script word beginning `word` is spoken in line i. */
  const cue = (i: number, word: string, fallback = 0) => {
    const hit = (tl.captions ?? []).flatMap((c) => c.words)
      .find((w) => w.from >= start(i) - 6 && w.from < end(i) && w.w.toLowerCase().replace(/[^a-z]/g, "").startsWith(word));
    return hit ? Math.max(0, hit.from - start(i)) : fallback;
  };
  /** Scene frame where line i's last word ends: the silent beat begins here. */
  const hush = (i: number) => {
    const said = tl.words.filter((w) => w.from >= start(i) - 4 && w.from < end(i));
    return (said.length ? said[said.length - 1].to : end(i)) - start(i) + 3;
  };
  /** A number that keeps trembling in its last place, like a live count. */
  const live = (i: number, f: number, v: number) => v + [0, 0.001, 0, -0.001][Math.floor((start(i) + f) / 9) % 4];
  return { start, end, len, T, cue, hush, live };
};

/* ---------- cameras ---------- */
export const shot = (pos: V3, look: V3, o: Partial<Shot> = {}): Shot => ({ at: 0, pos, look, dur: 70, blur: 6, enter: "cut", ...o });
export const lens = (pos: V3, look: V3, fov = 30, o: Partial<Shot> = {}): Shot => shot(pos, look, { fov, blur: 9, dur: 90, ...o });
export const from = (at: number, s: Shot): Shot => ({ ...s, at });
export const cut = (at: number, s: Shot): Shot => ({ ...s, at, enter: "crash" });
export const close = (x: number, z: number, o: Partial<Shot> & { dx?: number; dist?: number; y?: number } = {}): Shot => {
  const { dx: side = 0.3, dist: near = 3.3, y = 2.4, ...rest } = o;
  const dx = side * 1.2, dist = near * 1.38;
  return shot([x + dx, y - 0.1, z + dist], [x, y - 0.36, z], { to: [x + dx * 0.6, y - 0.15, z + dist * 0.88], blur: 9, ...rest });
};
export const medium = (x: number, z: number, o: Partial<Shot> & { dx?: number; dist?: number; y?: number } = {}): Shot => {
  const { dx = 0.3, dist = 6, y = 1.85, ...rest } = o;
  return shot([x + dx, y + 0.3, z + dist], [x, y - 0.2, z], { to: [x + dx * 0.5, y + 0.2, z + dist * 0.88], ...rest });
};
export const wide = (o: Partial<Shot> = {}): Shot => shot([0, 3.2, 9.5], [0, 2.1, -2], { to: [0, 3, 8.4], blur: 4, ...o });
export const number = (x: number, y: number, z: number, o: Partial<Shot> = {}, far = 5.6) => lens([x, y - 0.2, z + far], [x, y - 0.3, z], 30, { to: [x, y - 0.2, z + far * 0.88], blur: 4, ...o });
export const eyes = (x: number, y: number, z: number, o: Partial<Shot> = {}) => lens([x + 0.3, y + 0.1, z + 5], [x, y + 0.06, z], 24, { to: [x + 0.15, y + 0.06, z + 4.5], ...o });

/* ---------- cast ---------- */
type A = Omit<ActorProps, "f" | "who" | "acts" | "talk"> & { f: number; acts: Act[]; line?: number };
export const cast = (T: (i: number) => ActorProps["talk"]) => {
  const person = (who: Who, seed: number): React.FC<A> => ({ line, ...p }) => <Actor who={who} seed={seed} talk={line === undefined ? undefined : T(line)} {...p} />;
  return { Milo: person("milo", 2), Kira: person("kira", 5), President: person("president", 9), Spender: person("spender", 13) };
};
export const FANS: Who[] = ["fan1", "fan2", "fan3", "fan4", "fan5", "fan6", "fan7", "fan8"];
const SEATS: [number, number][] = [[-2.3, 0.2], [2.3, 0.1], [-3.3, -0.8], [3.3, -0.9], [-1.9, 1.7], [1.9, 1.8], [-3.6, 1.1], [3.7, 1.2]];
export const Crowd: React.FC<{ f: number; pose?: Act["pose"]; mood?: Act["mood"]; tags?: number; jumpy?: boolean; look?: "stage" | "up" }> = ({ f, pose = "rest", mood = "smile", tags = 0, jumpy, look = "stage" }) => (
  <>
    {SEATS.map(([x, z], i) => (
      <group key={i} position={[0, jumpy ? Math.abs(Math.sin((f + i * 7) / 6)) * 0.18 : 0, 0]}>
        <Actor who={FANS[i]} seed={40 + i} f={f} value={i < tags ? [2.114, 1.872, 2.906, 3.041][i % 4] : undefined} size={0.2}
          acts={[{ at: 0, x, z, turn: Math.atan2(-x, -3.4 - z), pose, mood, nod: look === "up" ? -0.35 : 0 }]} />
      </group>
    ))}
  </>
);

/** A packed crowd in the middle of the frame. `turn` 0 faces the camera in front, PI faces the balcony. */
export const Mob: React.FC<{ f: number; pose?: Act["pose"]; mood?: Act["mood"]; turn?: number; jumpy?: boolean; tags?: number; spots?: [number, number][] }> =
  ({ f, pose = "rest", mood = "smile", turn = 0, jumpy, tags = 4, spots = [[-0.55, 0.9], [0.55, 0.8], [-1.35, 0.2], [1.35, 0.3], [0, -0.2], [-0.95, -0.9], [0.95, -0.9], [0, 1.9]] }) => (
    <>
      {spots.map(([x, z], i) => (
        <group key={i} position={[0, jumpy ? Math.abs(Math.sin((f + i * 7) / 6)) * 0.16 : 0, 0]}>
          <Actor who={FANS[i % 8]} seed={60 + i} f={f} value={i < tags ? [2.114, 1.872, 2.906, 3.041][i % 4] : undefined} size={0.18}
            acts={[{ at: 0, x, z, turn: turn - x * 0.15, pose, mood }]} />
        </group>
      ))}
    </>
  );

/* ---------- Milo's room ---------- */
/** A small student room at night. `open` swings the door on the right from 0 (shut) to 1. */
export const Room: React.FC<{ open?: number; dim?: number; cold?: boolean; children?: React.ReactNode }> = ({ open = 0, dim = 0.2, cold, children }) => {
  const frame = useCurrentFrame();
  const light = cold ? "#9fc4ff" : "#ffcf8a";
  return (
    <>
      <Atmosphere time="night" dim={dim} fog={false} />
      <Cube size={[12, 0.2, 10]} at={[0, -0.11, 0]} color="#5a3f46" cast={false} />
      {/* back wall, with the doorway left open at x 1.5 to 2.9 */}
      <Cube size={[6.6, 4.6, 0.2]} at={[-1.8, 2.3, -2.6]} color="#4a3a6c" cast={false} />
      <Cube size={[2.6, 4.6, 0.2]} at={[4.2, 2.3, -2.6]} color="#4a3a6c" cast={false} />
      <Cube size={[1.4, 1.2, 0.2]} at={[2.2, 4, -2.6]} color="#4a3a6c" cast={false} />
      <Cube size={[0.2, 4.6, 8]} at={[-4.2, 2.3, 0]} color="#3f3160" cast={false} />
      {/* the corridor behind the door */}
      <mesh position={[2.2, 1.7, -3.4]}><planeGeometry args={[2.4, 3.6]} /><Glow color="#ffd9a0" power={0.9 * open + 0.05} /></mesh>
      <group position={[1.52, 0, -2.5]} rotation={[0, -open * 1.7, 0]}>
        <Cube size={[1.36, 3.4, 0.09]} at={[0.68, 1.7, 0]} color="#8a5a4a" />
        <mesh position={[1.16, 1.6, 0.07]}><sphereGeometry args={[0.06, 12, 10]} /><Glow color="#ffd45e" power={1.2} /></mesh>
      </group>
      {/* window and moon */}
      <mesh position={[-1.5, 2.8, -2.47]}><planeGeometry args={[1.7, 1.5]} /><Glow color="#203a78" power={1} /></mesh>
      <mesh position={[-1.05, 3.15, -2.45]}><circleGeometry args={[0.22, 28]} /><Glow color="#e8efff" power={1.7} /></mesh>
      {[-2.37, -1.5, -0.63].map((x) => <Cube key={x} size={[0.07, 1.56, 0.06]} at={[x, 2.8, -2.43]} color="#e8d9c4" />)}
      {[2.05, 2.8, 3.55].map((y) => <Cube key={y} size={[1.8, 0.07, 0.06]} at={[-1.5, y, -2.43]} color="#e8d9c4" />)}
      {/* bed and lamp */}
      <Cube size={[2.2, 0.45, 1.1]} at={[-2.6, 0.28, -1.5]} color="#6d4a5e" />
      <Cube size={[2.2, 0.2, 1.1]} at={[-2.6, 0.6, -1.5]} color="#c9b6e8" />
      <Cube size={[0.6, 0.18, 0.8]} at={[-3.3, 0.78, -1.5]} color="#f4f0ea" />
      <Cube size={[0.08, 1.3, 0.08]} at={[0.5, 0.65, -2.2]} color="#2a2436" />
      <mesh position={[0.5, 1.42, -2.2]}><sphereGeometry args={[0.2, 16, 12]} /><Glow color={light} power={1.9 + Math.sin(frame / 17) * 0.1} /></mesh>
      <pointLight position={[0.5, 1.9, -1.4]} color={light} intensity={11} distance={8} />
      <pointLight position={[-1, 3, 2.4]} color={cold ? "#6f8cff" : "#c9a0ff"} intensity={9} distance={9} />
      {children}
    </>
  );
};
