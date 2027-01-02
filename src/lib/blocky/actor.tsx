/** A figure that acts: eases between poses, walks when moved, talks with the voice, blinks and never stands dead still. */
import React from "react";
import { useCurrentFrame } from "remotion";
import { rng } from "../paint";
import type { Timeline } from "../types";
import { Blocky, type BlockyProps, type Face, type Live } from "./rig";
import { Tag } from "./tag";
import { clamp01, ease } from "../timing";

type Mouth = NonNullable<Live["mouth"]>;
export type Voice = (frame: number) => Mouth | undefined;

/**
 * Mouth shapes for the words between two narration frames: one opening per syllable, shaped by its vowel.
 * Give it to the figure whose words are being spoken.
 */
export const voice = (tl: Timeline, from: number, to: number): Voice => (frame) => {
  if (frame < from || frame >= to) return undefined;
  const word = tl.words.find((w) => frame >= w.from && frame < Math.max(w.to, w.from + 3));
  if (!word) return undefined; // between words the face keeps its own expression
  const text = word.w.toLowerCase().replace(/[^a-z]/g, "");
  const vowels = text.replace(/(?<=.{2})e$/, "").match(/[aeiouy]+/g) ?? ["a"];
  const p = clamp01((frame - word.from) / Math.max(3, word.to - word.from)) * 0.999;
  const i = Math.floor(p * vowels.length), inside = p * vowels.length - i;
  if (/^[mbp]/.test(text) && p < 0.14) return { shape: "m", open: 0 };
  const v = vowels[i][0], shape = v === "o" || v === "u" ? "o" : v === "a" ? "a" : "e";
  const open = Math.ceil(Math.sin(Math.PI * (0.12 + inside * 0.76)) * 3 - 0.35) as 0 | 1 | 2 | 3;
  return { shape, open };
};

type Joints = { armL: number; armR: number; raiseL: number; raiseR: number; elbowL: number; elbowR: number; lean: number; nod: number; look: number; twist: number; roll: number };
const REST: Joints = { armL: 0, armR: 0, raiseL: 0.1, raiseR: 0.1, elbowL: 0.14, elbowR: 0.14, lean: 0, nod: 0, look: 0, twist: 0, roll: 0 };

export const POSES = {
  idle: {},
  cheer: { raiseL: 2.5, raiseR: 2.5, elbowL: 0.35, elbowR: 0.35, nod: -0.15 },
  shout: { raiseL: 0.5, raiseR: 0.5, armL: 1.5, armR: 1.5, elbowL: 1.9, elbowR: 1.9, lean: -0.12, nod: -0.25 },
  point: { armR: 1.55, elbowR: 0.05, lean: 0.16, twist: -0.18, armL: -0.3 },
  cross: { armL: 0.75, armR: 0.75, raiseL: -0.45, raiseR: -0.45, elbowL: 1.6, elbowR: 1.6, nod: -0.1 },
  think: { armR: 1.0, raiseR: -0.5, elbowR: 1.95, roll: 0.14, nod: 0.05 },
  shrug: { raiseL: 0.75, raiseR: 0.75, armL: 0.5, armR: 0.5, elbowL: 1.5, elbowR: 1.5, roll: 0.16 },
  hips: { raiseL: 0.55, raiseR: 0.55, elbowL: 1.3, elbowR: 1.3, armL: -0.2, armR: -0.2 },
  wave: { raiseR: 2.2, elbowR: 0.9 },
  recoil: { lean: -0.28, armL: 1.0, armR: 1.0, raiseL: 0.9, raiseR: 0.9, elbowL: 1.2, elbowR: 1.2, nod: -0.1 },
  arms: { raiseL: 1.35, raiseR: 1.35, elbowL: 0.3, elbowR: 0.3, nod: -0.2 },
} satisfies Record<string, Partial<Joints>>;

/** From frame `at` (scene frames): pose and face, and optionally a new spot to move to over `move` frames. */
export type Act = { at: number; pose?: keyof typeof POSES; face?: Face; x?: number; z?: number; turn?: number; move?: number; jump?: number } & Partial<Joints>;

const overshoot = (t: number) => { const k = 1.9; return 1 + (k + 1) * Math.pow(t - 1, 3) + k * Math.pow(t - 1, 2); };
const merged = (acts: Act[]) => {
  let pose: Joints = REST, face: Face = "happy", x = 0, z = 0, turn = 0;
  return acts.map((a) => {
    const { pose: name, face: f, x: ax, z: az, turn: at_, at, move, jump, ...joints } = a;
    if (name) pose = { ...REST, ...POSES[name] };
    pose = { ...pose, ...joints };
    face = f ?? face; x = ax ?? x; z = az ?? z; turn = at_ ?? turn;
    return { at, move: move ?? 24, jump: jump ?? 0, pose, face, x, z, turn };
  });
};

export const Actor: React.FC<{ cast: BlockyProps; f: number; acts: Act[]; talk?: Voice; seed?: number; y?: number; tag?: number; tagSize?: number }> =
  ({ cast, f, acts, talk, seed = 1, y = 0, tag, tagSize }) => {
    const frame = useCurrentFrame();
    const list = merged(acts);
    let i = 0;
    while (i + 1 < list.length && f >= list[i + 1].at) i++;
    const cur = list[i], prev = list[Math.max(0, i - 1)], since = f - cur.at;
    const t = i ? overshoot(clamp01(since / 9)) : 1;
    const pose = { ...REST };
    for (const k of Object.keys(REST) as (keyof Joints)[]) pose[k] = prev.pose[k] + (cur.pose[k] - prev.pose[k]) * t;

    const dist = Math.hypot(cur.x - prev.x, cur.z - prev.z);
    const gone = i ? clamp01(since / cur.move) : 1;
    const moving = dist > 0.05 && gone < 1;
    const x = prev.x + (cur.x - prev.x) * gone, z = prev.z + (cur.z - prev.z) * gone;
    const heading = Math.atan2(cur.x - prev.x, cur.z - prev.z);
    let turn = prev.turn + (cur.turn - prev.turn) * ease(since, 0, 8);
    if (moving) turn = heading + (turn - heading) * ease(since, cur.move - 8, cur.move);

    const r = rng(seed * 97);
    const offset = r() * 100, breath = Math.sin((frame + offset) / 11);
    const beat = 70 + Math.floor(r() * 50), tick = (frame + offset * 3) % beat;
    const lid = tick < 2 ? 1 : tick < 4 ? 2 : tick < 6 ? 1 : 0;
    const dart = Math.floor((frame + offset) / 37);
    const gaze: [number, number] = [[0, 0, 0, 1, -1][(dart * 7 + seed) % 5], 0];
    const mouth = talk?.(frame);
    const loud = mouth ? mouth.open / 3 : 0;
    // a small hop when the feeling changes, plus any asked-for jump
    const hop = i && cur.face !== prev.face && since < 10 ? Math.sin((since / 10) * Math.PI) * 0.09 : 0;
    const jump = cur.jump && since < 18 ? Math.sin((since / 18) * Math.PI) * cur.jump : 0;

    return (
      <>
      {tag !== undefined && <Tag value={tag} at={[x, y + (cast.adult ? 2.98 : 2.8) * (cast.scale ?? 1), z]} size={tagSize} />}
      <Blocky {...cast} position={[x, y + hop + jump, z]} turn={turn} face={cur.face}
        walk={moving ? gone * dist * 5.2 : undefined} live={{ mouth, lid, gaze }}
        armL={pose.armL + breath * 0.03 - loud * 0.12} armR={pose.armR - breath * 0.03 + loud * 0.2}
        raiseL={pose.raiseL + breath * 0.025} raiseR={pose.raiseR + breath * 0.025}
        elbowL={pose.elbowL} elbowR={pose.elbowR + loud * 0.25} lean={pose.lean + breath * 0.012} twist={pose.twist + Math.sin((frame + offset) / 29) * 0.035}
        nod={pose.nod - loud * 0.11} look={pose.look + Math.sin((frame + offset) / 23) * 0.06} roll={pose.roll + Math.sin((frame + offset) / 31) * 0.025} />
      </>
    );
  };
