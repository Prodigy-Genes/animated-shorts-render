/** Oddbrook serial "The Rating", part 2: "The Bottom". Played like an anime episode: no narrator, one scene per spoken line,
 * and each silent stretch after a line carries its own action. */
import React from "react";
import { film, type Scene, type Shot } from "../../lib/blocky/film";
import { Halo, Shake, Sparks } from "../../lib/blocky/powers";
import { Cube } from "../../lib/blocky/town";
import type { Who } from "../../lib/blocky/cute";
import type { V3 } from "../../lib/CameraRig";
import { ease } from "../../lib/timing";
import type { Timeline } from "../../lib/types";
import { Actor, Festival, Memory, Rating, River, type Act } from "./parts";
import { BLUE, close, cut, eyes, from, lens, lerp, medium, number, PINK, RED, shot, timing, wide } from "./kit";
import { Bare, Dark, Fade, Sheet, Street, Tipped } from "./sets";
import data from "./timeline.json";
import { slug } from "./slug";

const tl = data as Timeline;
const { start, len, T, cue, hush } = timing(tl);
const FLAT = -Math.PI / 2;

type P = { f: number; line?: number; acts: Act[]; value?: number; check?: "black"; glitch?: number; hold?: React.ReactNode; walking?: boolean };
const person = (who: Who, seed: number): React.FC<P> => ({ line, ...p }) => <Actor who={who} seed={seed} size={0.2} talk={line === undefined ? undefined : T(line)} {...p} />;
const Milo = person("milo", 2), Kira = person("kira", 5), Beggar = person("beggar", 71), Woman = person("woman", 73), Man = person("fan6", 75), Rough = person("goon1", 21), Thief = person("goon2", 23);

const stain = (
  <>
    <Cube size={[0.11, 0.065, 0.03]} at={[0.025, -0.005, 0.038]} color="#4d040c" r={0.012} />
    <Cube size={[0.045, 0.1, 0.03]} at={[-0.045, 0.03, 0.038]} color="#4d040c" r={0.012} />
    <Cube size={[0.15, 0.035, 0.13]} at={[-0.01, -0.062, -0.06]} color="#4d040c" r={0.012} />
    <Cube size={[0.09, 0.08, 0.03]} at={[-0.02, 0.02, -0.158]} color="#4d040c" r={0.012} />
  </>
);
/** Milo with yesterday still on his knuckles. */
const Hurt: React.FC<P> = (p) => (
  <Actor who="milo" seed={2} size={0.2} talk={p.line === undefined ? undefined : T(p.line)} f={p.f} acts={p.acts} value={p.value} check={p.check} glitch={p.glitch} walking={p.walking} hold={stain} />
);

/* ---------- the room ---------- */
const BED: V3 = [-0.9, 0.34, 0.5];
const Lying: React.FC<{ f: number; mood: Act["mood"]; lid?: boolean }> = ({ f, mood }) => (
  <>
    <Tipped at={BED} tilt={FLAT}><Hurt f={f} acts={[{ at: 0, mood, raiseL: 0.3, raiseR: 0.3 }]} /></Tipped>
    <Rating value={0.214} at={[-0.9, 0.9, -2.55]} size={0.22} deep />
  </>
);
const SIT: Act = { at: 0, x: -0.9, y: 0.2, z: -0.2, pose: "sit" };
const HANDS = { armL: 1.15, armR: 1.15, elbowL: 1.25, elbowR: 1.25 };

/* ---------- the mockers ---------- */
type Mock = { f: number; line?: number; who?: "rough" | "woman" | "man"; milo: Act["mood"]; mv: number; laugh?: boolean; frozen?: boolean; miloActs?: Act[]; children?: React.ReactNode };
/** Him in the road, them round him. */
const Ring: React.FC<Mock> = ({ f, line, who, milo, mv, laugh, frozen, miloActs, children }) => {
  const g = frozen ? 0 : f, hop = (k: number) => (laugh ? Math.abs(Math.sin((f + k * 5) / 4)) * 0.12 : 0);
  const stand = (x: number, z: number, pose: Act["pose"] = "rest"): Act[] => [{ at: 0, x, z, turn: Math.atan2(-x, 0.7 - z), pose, mood: laugh ? "happy" : frozen ? "shock" : "angry" }];
  return (
    <Street dim={0.25}>
      <group position={[0, hop(1), 0]}><Rough f={g} line={who === "rough" ? line : undefined} value={1.214} acts={stand(-1.5, 0.1, laugh ? "rest" : "point")} /></group>
      <group position={[0, hop(2), 0]}><Woman f={g} line={who === "woman" ? line : undefined} value={1.031} acts={stand(1.5, 0.2)} /></group>
      <group position={[0, hop(3), 0]}><Man f={g} line={who === "man" ? line : undefined} value={0.912} acts={stand(0.95, -1.4, "point")} /></group>
      <group position={[0, hop(4), 0]}><Beggar f={g} value={0.377} acts={stand(-1.15, -1.7)} /></group>
      <Milo f={f} line={line !== undefined && !who ? line : undefined} value={mv} hold={stain} acts={miloActs ?? [{ at: 0, x: 0, z: 0.7, mood: milo, nod: 0.12 }]} />
      {children}
    </Street>
  );
};
/** One sneering face, seen from where he stands. */
const up = (x: number, z: number, roll = 0): Shot => lens([x * 0.15, 1.5, z + 2.6], [x, 2.32, z], 38, { roll, blur: 5, to: [x * 0.25, 1.6, z + 2.3] });
const behind = (roll = 0): Shot => lens([0.62, 3.0, 0.75], [0.95, 2.45, -1.4], 46, { roll, blur: 5, to: [0.7, 2.9, 0.45] });
const can = (f: number) => (f >= 0 && f < 12 ? (
  <mesh position={[2.6 - f * 0.22, 2.5 - Math.pow(f - 6, 2) * 0.012, 0.7]} rotation={[f, 0, f * 0.7]} castShadow><cylinderGeometry args={[0.1, 0.1, 0.24, 14]} /><meshStandardMaterial color="#c9ced8" metalness={0.8} roughness={0.3} /></mesh>
) : null);
/** Flat on his back in the road. */
const Fallen: React.FC<{ f: number; line?: number; mood: Act["mood"]; tilt?: number; value: number; check?: "black"; glitch?: number; bare?: boolean; children?: React.ReactNode }> =
  ({ f, line, mood, tilt = FLAT, value, check, glitch, bare, children }) => {
    const flat = Math.sin(-tilt);
    return (
      <Street dim={0.35}>
        <Tipped at={[0, 0, 1.2]} tilt={tilt}><Hurt f={f} line={line} acts={[{ at: 0, mood, raiseL: 0.3 + flat * 0.35, raiseR: 0.3 + flat * 0.35 }]} /></Tipped>
        {!bare && <Rating value={value} at={[0, 2.95 - flat * 1.6, 1.2 - flat * 1.4]} size={0.26} check={check} glitch={glitch} deep />}
        {children}
      </Street>
    );
  };
const overhead = (h: number, o: Partial<Shot> = {}): Shot => shot([0.01, h, 1.6], [0, 0.2, 0.1], { blur: 3, ...o });
const skyline = (o: Partial<Shot> = {}): Shot => lens([0, 0.7, -2], [0, 15, -55], 46, { blur: 0, to: [0, 0.7, -3.5], ...o });
/** Over his shoulder to where he may not go. */
const beyond = (o: Partial<Shot> = {}): Shot => shot([1.3, 3.6, 9], [-0.6, 4.2, -30], { fov: 52, blur: 2, to: [1, 3.3, 8], dur: 110, ...o });

const laughAt = (i: number) => hush(i);

const scenes: Scene[] = [
  // 0 "I don't know him" rings in the dark, then he wakes
  (() => {
    const wake = hush(0) + 4, open = wake + 28;
    return {
      flash: [[wake, "#ffffff"]], grade: "saturate(0.8) contrast(1.15) brightness(0.92)",
      shots: [close(0.2, -0.5, { dx: -0.3, dist: 2.6, y: 2.4, enter: "crash" }), shot([0.4, 4.6, 3.2], [-0.9, 0.3, -0.5], { at: wake, to: [0.1, 3.6, 2.4], dur: 40, blur: 4 }), cut(open, shot([-0.9, 2.9, 0.1], [-0.9, 0.45, -1.55], { to: [-0.9, 2.5, -0.2], blur: 5 }))],
      draw: (f) => (f < wake ? (
        <Festival dim={0.75} lit={false} balcony={false}>
          <Kira f={f} line={0} value={2.523} acts={[{ at: 0, x: 0.2, z: -0.5, turn: -0.2, mood: "cold", pose: "chest" }]} />
          <Halo at={[0.2, 2.2, -1.4]} color="#7cc4ff" size={3.6} opacity={0.3} />
        </Festival>
      ) : <Bare><Lying f={f} mood={f < open ? "smile" : "shock"} />{f < open && <Fade to={0.2} />}</Bare>),
    };
  })(),
  // 1 "Whose blood is this?", then it comes back in pieces
  (() => {
    const back = hush(1) + 2;
    return {
      flash: [[back, "#ff2438"], [back + 18, "#7cc4ff"], [back + 36, "#ffffff"]], lines: [back, back + 18], grade: "saturate(0.85) contrast(1.18) brightness(0.93)",
      shots: [medium(-0.9, -0.2, { dist: 4.4, y: 1.7, dx: 0.8 }), cut(cue(1, "blood", 25), lens([0.5, 2.7, 3], [-0.75, 1.5, 0], 34, { to: [0.2, 2.5, 2.5] })),
        from(back, medium(0, 0.4, { dist: 5, y: 1.7, roll: 0.14 })), from(back + 18, medium(0.6, -1, { dist: 6, y: 1.8 })), from(back + 36, medium(0, 0.2, { dist: 5.6, y: 1.4, roll: -0.12 }))],
      draw: (f) => {
        if (f < back) return <Bare><Hurt f={f} line={1} value={0.214} acts={[{ ...SIT, mood: "shock", ...HANDS, nod: 0.35 }]} /></Bare>;
        if (f < back + 18) return (
          <Festival dim={0.55} lit={false}>
            <pointLight position={[0, 3, 1]} color="#ff3b4a" intensity={22} distance={9} />
            <Milo f={f} value={0.34} acts={[{ at: 0, x: 0, z: 0.4, pose: "curl", mood: "sad" }]} />
            <Man f={f} acts={[{ at: 0, x: -1.4, z: -0.6, turn: 0.9, pose: "point", mood: "angry" }]} />
            <Woman f={f} acts={[{ at: 0, x: 1.4, z: -0.6, turn: -0.9, pose: "point", mood: "angry" }]} />
          </Festival>
        );
        if (f < back + 36) return <Festival dim={0.4} lit={false}><Kira f={f} value={2.523} walking acts={[{ at: 0, x: 0.2, z: -0.4, turn: 2.6, mood: "cold" }, { at: back + 19, x: 1.6, z: -2.4, move: 18 }]} /></Festival>;
        return (
          <River dim={0.45}>
            <Rough f={f} acts={[{ at: 0, x: -1.3, y: -0.55, z: 0.2, turn: 0.9, pose: "down", mood: "shock" }]} />
            <Thief f={f} acts={[{ at: 0, x: 1.3, y: -0.55, z: -0.2, turn: -0.9, pose: "down", mood: "shock" }]} />
            <Milo f={f} value={-5} check="black" acts={[{ at: 0, x: 0, z: 0.5, mood: "cold", nod: 0.25 }]} />
          </River>
        );
      },
    };
  })(),
  // 2 her voice, from before
  { flash: [[0, "#ffe6c8"]], shots: [close(0, 0.4, { dx: -0.6, dist: 2.7, y: 2.4, dur: len(2) })],
    draw: (f) => <Memory><Kira f={f} line={2} value={0.409} acts={[{ at: 0, x: 0, z: 0.4, turn: -0.3, mood: "smile", pose: "chest" }]} /></Memory> },
  // 3 "Then why did you walk away?" and nobody answers
  (() => {
    const quiet = hush(3) + 2;
    return {
      grade: "saturate(0.75) contrast(1.15) brightness(0.9)",
      shots: [eyes(-0.9, 2.1, -0.2), shot([3.4, 3.4, 5.6], [-0.6, 1.2, -1.2], { at: quiet, to: [3.9, 3.9, 6.6], dur: 60, blur: 2 }), from(quiet + 46, lens([1.2, 2.2, 2.4], [0.5, 0, 0.6], 32, { to: [0.9, 1.6, 1.8], dur: 30 }))],
      draw: (f) => <Bare><Hurt f={f} line={3} value={0.214} acts={[{ ...SIT, mood: "sad", nod: f < quiet ? 0.1 : 0.35 }]} /><Sheet at={[0.5, 0.02, 0.6]} /></Bare>,
    };
  })(),
  // 4 "I wrote you that song." He stands, opens the door and steps into the Faded
  (() => {
    const rise = hush(4) + 6, door = rise + 24, out = door + 30;
    return {
      flash: [[out, "#fff0d0"]],
      shots: [lens([1.4, 2.4, 2.6], [0.5, 0.2, 0.6], 34, { to: [1.1, 2, 2.2] }), cut(cue(4, "song", 20), close(-0.2, 0.2, { dist: 3.2, y: 2.4 })),
        from(rise, shot([-1.6, 2.4, 5], [0.8, 1.7, -1.8], { to: [-0.8, 2.2, 3.8], dur: 60, blur: 3 })), from(out, beyond({ pos: [0.6, 3.4, 8.6], dur: 90 }))],
      draw: (f) => {
        if (f >= out) return <Street><Milo f={f} value={0.214} hold={stain} walking={f < out + 50} acts={[{ at: 0, x: 0, z: 3.6, turn: Math.PI }, { at: out + 1, z: 1.4, move: 50 }]} /></Street>;
        return (
          <Bare open={ease(f, door, door + 16)}>
            <Sheet at={[0.5, 0.02, 0.6]} />
            <Hurt f={f} line={4} value={0.214} walking={f > door && f < out} acts={[{ at: 0, x: -0.2, z: 0.2, turn: 0.6, mood: "sad", nod: 0.35 }, { at: rise, nod: 0, turn: 2.4 }, { at: door, x: 1.9, z: -2.9, move: 28 }]} />
          </Bare>
        );
      },
    };
  })(),
  // 5 the beggar
  { shots: [shot([0.5, 2.2, 6], [-0.6, 1.4, -1], { to: [0.2, 2, 5], dur: 70 }), cut(cue(5, "just", 30), lens([0.4, 1.7, 2.6], [-1.3, 1.45, -0.2], 34))],
    draw: (f) => (
      <Street>
        <Beggar f={f} line={5} value={0.377} acts={[{ at: 0, x: -1.3, y: -0.5, z: -0.2, turn: 0.7, pose: "down", mood: "sad", armR: 1.3, elbowR: 0.5 }]} />
        <Milo f={f} value={0.214} hold={stain} walking acts={[{ at: 0, x: 1.6, z: -2, turn: 0 }, { at: 1, x: 0.5, z: 0.3, move: 70 }]} />
      </Street>
    ) },
  // 6 nothing to give
  { shots: [close(0.5, 0.3, { dx: -0.7, dist: 2.8 })],
    draw: (f) => (
      <Street>
        <Beggar f={f} value={0.377} acts={[{ at: 0, x: -1.3, y: -0.5, z: -0.2, turn: 0.7, pose: "down", mood: "sad" }]} />
        <Milo f={f} line={6} value={0.214} hold={stain} acts={[{ at: 0, x: 0.5, z: 0.3, turn: -0.5, mood: "sad", nod: 0.15 }]} />
      </Street>
    ) },
  // 7 a tug of war over a bag
  { lines: [0, 30], shots: [medium(0, -1, { dist: 5, y: 1.8, enter: "whipR", roll: 0.08 })],
    draw: (f) => {
      const pull = Math.sin(f / 4) * 0.18;
      return (
        <Street>
          <Woman f={f} line={7} value={1.031} acts={[{ at: 0, x: -0.75, z: -1, turn: 1.57, pose: "push", mood: "angry", lean: -0.15 }]} />
          <Thief f={f} value={0.873} acts={[{ at: 0, x: 0.75, z: -1, turn: -1.57, pose: "push", mood: "angry", lean: -0.15 }]} />
          <Cube size={[0.42, 0.34, 0.3]} at={[pull, 1.45, -1]} color="#b8863a" r={0.08} />
        </Street>
      );
    } },
  // 8 "Who's going to care?", then the whole of it: wall, towers, clouds
  (() => {
    const wall = hush(8) + 4;
    return {
      shots: [up(0.6, -1, -0.14), from(wall, beyond({ dur: len(8) - wall })), from(wall + 46, lens([0.5, 2.2, 6], [-1, 9, -45], 34, { to: [0.5, 2.2, 4], lookTo: [-1, 22, -55], dur: 50, blur: 1 }))],
      draw: (f) => (f < wall ? (
        <Street><Thief f={f} line={8} value={0.873} acts={[{ at: 0, x: 0.6, z: -1, turn: -0.3, mood: "happy", armR: 1.2, elbowR: 0.9 }]} hold={<Cube size={[0.42, 0.34, 0.3]} at={[0, 0, 0]} color="#b8863a" r={0.08} />} /></Street>
      ) : <Street><Milo f={f} value={0.214} hold={stain} acts={[{ at: 0, x: 0, z: 1.4, turn: Math.PI }]} /></Street>),
    };
  })(),
  // 9 a whole year; then the can
  { shots: [eyes(0, 2.3, 1.4, { dur: len(9) }), cut(cue(9, "next", 30), beyond({ pos: [-1.4, 3.4, 8.6], to: [-1.1, 3.2, 7.8] }))],
    draw: (f) => <Street><Milo f={f} line={9} value={0.214} hold={stain} acts={[{ at: 0, x: 0, z: 1.4, turn: f < cue(9, "next", 30) ? 0 : Math.PI, mood: "sad" }]} /></Street> },
  // 10 "Oi. Look who it is."
  { flash: [[10, "#ffffff"]], shots: [medium(0, 0.7, { dist: 4.6, y: 2 }), cut(14, up(-1.5, 0.1, 0.16))],
    draw: (f) => (
      <Ring f={f} line={10} who="rough" milo={f < 10 ? "sad" : "shock"} mv={0.214} miloActs={[{ at: 0, x: 0, z: 0.7, mood: "sad" }, { at: 10, mood: "shock", nod: 0.5, lean: 0.2 }]}>
        {can(f - 1)}<Shake f={f - 10} amount={0.14} />
      </Ring>
    ) },
  // 11 the woman
  { tone: RED, shots: [up(1.5, 0.2, -0.16)], draw: (f) => <Ring f={f} line={11} who="woman" milo="shock" mv={lerp(f, 0, len(11), 0.214, 0.198)} /> },
  // 12 the man
  { tone: RED, shots: [behind(0.14)], draw: (f) => <Ring f={f} line={12} who="man" milo="sad" mv={lerp(f, 0, len(12), 0.198, 0.171)} /> },
  // 13 disappear
  { shots: [up(1.5, 0.2, 0.1), from(cue(13, "disappear", 25), number(0, 2.88, 0.7))], draw: (f) => <Ring f={f} line={13} who="woman" milo="sad" mv={lerp(f, 0, len(13), 0.171, 0.149)} /> },
  // 14 leave me alone
  { shots: [close(0, 0.7, { dx: 0.5, dist: 2.6, y: 2.35 })], draw: (f) => <Ring f={f} line={14} milo="sad" mv={0.149} /> },
  // 15 play us a song, and they all laugh
  (() => {
    const ha = laughAt(15);
    return {
      shots: [up(-1.5, 0.1, -0.18), from(ha, wide({ pos: [0, 5.4, 6.4], look: [0, 1.2, -0.2], to: [0, 6, 7], orbit: 0.5, dur: len(15) - ha }))],
      draw: (f) => <Ring f={f} line={15} who="rough" milo="sad" laugh={f >= ha} mv={lerp(f, ha, len(15), 0.149, 0.121)} />,
    };
  })(),
  // 16 ENOUGH; and every face stops
  (() => {
    const still = hush(16) + 2;
    return {
      flash: [[8, "#ff2438"]], lines: [0, still],
      shots: [close(0, 0.7, { dx: 0.15, dist: 2.2, y: 2.35, enter: "crash", roll: 0.12 }), cut(cue(16, "she", 40), close(0, 0.7, { dist: 1.9, y: 2.4, roll: -0.1 })),
        from(still, up(-1.5, 0.1)), from(still + 16, up(1.5, 0.2)), from(still + 32, behind()), from(still + 48, wide({ pos: [0, 3.4, 7.6], look: [0, 1.6, -0.6] }))],
      draw: (f) => (
        <Ring f={f} line={16} milo="angry" mv={0.121} frozen={f >= still} miloActs={[{ at: 0, x: 0, z: 0.7, mood: "angry", pose: "open", nod: -0.2 }, { at: still + 20, pose: "rest", mood: "shock", nod: 0 }]}>
          <Shake f={f} amount={0.13} />
        </Ring>
      ),
    };
  })(),
  // 17 "Your girlfriend."
  { shots: [up(-1.5, 0.1, 0.1)], draw: (f) => <Ring f={f} line={17} who="rough" milo="shock" mv={0.121} /> },
  // 18 what a loser; the street turns round him
  (() => {
    const ha = hush(18);
    return {
      tone: RED, flash: [[0, "#ff2438"]], lines: [0, len(18)],
      shots: [behind(-0.2), from(ha, shot([0, 2.2, 4.6], [0, 1.9, 0.5], { orbit: 2.4, dur: len(18) - ha, roll: 0.2, blur: 7 }))],
      draw: (f) => <Ring f={f} line={18} who="man" milo="sad" laugh mv={lerp(f, ha, len(18), 0.121, 0.005)} />,
    };
  })(),
  // 19 "She is. She was." and the last thousandths go
  (() => {
    const tick = hush(19) + 6, step = 22;
    const value = (f: number) => (f < tick ? 0.005 : Math.max(1, 4 - Math.floor((f - tick) / step)) / 1000);
    return {
      grade: "saturate(0.35) contrast(1.25) brightness(0.85)",
      flash: [0, 1, 2, 3].map((k) => [tick + k * step, "#7a0012"] as [number, string]),
      shots: [eyes(0, 2.3, 0.7), from(tick, number(0, 2.88, 0.7, { dur: len(19) - tick }, 4.6)), cut(tick + 2 * step, number(0, 2.88, 0.7, {}, 3.6)), cut(tick + 3 * step, number(0, 2.88, 0.7, {}, 2.9))],
      draw: (f) => <Ring f={f} line={19} milo="sad" laugh={f < tick} mv={value(f)} miloActs={[{ at: 0, x: 0, z: 0.7, mood: "sad", nod: 0.3 }]}><Shake f={(f - tick) % step} amount={f >= tick ? 0.03 : 0} life={8} /></Ring>,
    };
  })(),
  // 20 he lies back in the road
  (() => {
    const sky = hush(20) + 2;
    return {
      grade: "saturate(0.55) contrast(1.15) brightness(0.9)",
      shots: [medium(0, 0.8, { dist: 5.4, dx: 2.6, y: 1.4, dur: 40 }), cut(cue(20, "this", 30) + 8, overhead(5.6, { to: [0.01, 4.6, 1.4], dur: 90 })), from(sky, skyline())],
      draw: (f) => <Fallen f={f} line={20} mood="sad" tilt={FLAT * ease(f, 4, 34)} value={0.001} />,
    };
  })(),
  // 21 what a lousy life; eyes shut, and everything goes
  (() => {
    const shut = hush(21) + 4;
    return {
      grade: "saturate(0.4) contrast(1.12) brightness(0.88)",
      shots: [shot([0.5, 2.6, 1.1], [0, 0.25, -0.5], { to: [0.3, 2.2, 0.8], blur: 7 }), from(shut, overhead(3.6, { to: [0.01, 9, 2.2], dur: len(21) - shut }))],
      draw: (f) => <Fallen f={f} line={21} mood={f < shut ? "sad" : "shut"} value={0.001} bare={f < shut}><Fade to={0.55 * ease(f, shut + 24, len(21) - 6)} /></Fallen>,
    };
  })(),
  // 22 "Wait. Look at his number."
  (() => {
    const flip = cue(22, "look", 15);
    return {
      flash: [[flip + 14, "#ffffff"]],
      shots: [lens([0, 2.6, 3.4], [0, 1.35, -0.2], 34, { to: [0, 2.3, 2.6], dur: len(22), blur: 5 })],
      draw: (f) => (
        <Fallen f={f} mood={f < flip + 14 ? "shut" : "cold"} value={f < flip + 14 ? 0.001 : -5} check={f < flip + 14 ? undefined : "black"} glitch={f < flip ? 0 : 1 - ease(f, flip + 16, flip + 30)}>
          <Fade to={0.55 * (1 - ease(f, 0, 10))} />
        </Fallen>
      ),
    };
  })(),
  // 23 minus five?
  { tone: BLUE, shots: [up(-1.6, 0.4, 0.2)],
    draw: (f) => (
      <Fallen f={f} mood="cold" value={-5} check="black">
        <Rough f={f} line={23} value={1.214} acts={[{ at: 0, x: -1.6, z: 0.4, turn: 0.7, mood: "shock", lean: -0.15 }]} />
      </Fallen>
    ) },
  // 24 "Finally." He comes up off the road without using his hands
  (() => {
    const go = hush(24) - 4;
    return {
      flash: [[0, "#000000"]], grade: "saturate(0.7) contrast(1.3) brightness(0.88)",
      shots: [eyesDown(), from(go, shot([2.8, 0.7, 3.8], [0, 1.4, 0.2], { to: [2.2, 0.9, 3.4], dur: len(24) - go, blur: 4, roll: -0.1 }))],
      draw: (f) => (
        <Fallen f={f} mood="cold" tilt={FLAT * (1 - ease(f, go + 2, go + 30))} value={-5} check="black" bare={f < go}>
          <Dark at={[0, 0, 0.6]} f={start(24) + f} amount={ease(f, 0, 30)} />
          <Halo at={[0, 1.2, -1]} color="#7a1fff" size={4.2} opacity={0.3} />
        </Fallen>
      ),
    };
  })(),
  // 25 the body is mine; he turns to them and the laughing stops
  (() => {
    const turn = hush(25) + 8;
    return {
      grade: "saturate(0.75) contrast(1.3) brightness(0.9)", lines: [0, 20],
      shots: [close(0, 0.7, { dx: 0.3, dist: 2.6, y: 2.4, enter: "crash", roll: 0.1 }), from(turn, shot([0.6, 3, -4.4], [0, 1.9, 0.6], { to: [0.4, 2.8, -3.6], dur: 50, blur: 4 }))],
      draw: (f) => (
        <Ring f={f} line={25} milo="cold" mv={-5} frozen={f >= turn} miloActs={[{ at: 0, x: 0, z: 0.7, mood: "cold", nod: 0.3 }, { at: 8, nod: 0 }, { at: turn, turn: Math.PI }]}>
          <Rating value={-5} at={[0, 2.88, 0.7]} size={0.2} check="black" deep />
          <Dark at={[0, 0, 0.6]} f={start(25) + f} />
        </Ring>
      ),
    };
  })(),
  // 26 "Why is he smiling?"
  (() => {
    const smile = cue(26, "smiling", 20), black = len(26) - 12;
    return {
      tone: PINK, grade: "saturate(0.8) contrast(1.35) brightness(0.9)",
      shots: [up(1.5, 0.2, -0.14), from(smile, eyes(0, 2.3, 0.7, { dur: len(26) - smile })), cut(hush(26) + 46, close(0, 0.7, { dist: 1.7, y: 2.3, dx: 0.1, roll: 0.08 }))],
      draw: (f) => (
        <Ring f={f} line={26} who="woman" milo="smirk" mv={-5} frozen miloActs={[{ at: 0, x: 0, z: 0.7, turn: 0, mood: "smirk", nod: lerp(f, smile, black, 0.05, 0.3) }]}>
          <Rating value={-5} at={[0, 2.88, 0.7]} size={0.2} check="black" deep />
          <Dark at={[0, 0, 0.6]} f={start(26) + f} />
          <Sparks at={[0, 0.3, 0.6]} f={start(26) + f} color="#8a3bff" count={30} spread={1.4} size={0.014} life={70} />
          <Fade to={f >= black ? 1 : 0} />
        </Ring>
      ),
    };
  })(),
];
function eyesDown(): Shot {
  return shot([0.25, 2.3, 0.3], [0, 0.35, -0.75], { to: [0.15, 1.9, 0], blur: 8 });
}

const GRADE = "saturate(0.86) contrast(1.18) brightness(0.93)";

export const video = film(tl, slug, scenes.map((s, i) => ({ ...s, grade: s.grade ?? (i === 2 ? undefined : GRADE) })), tl.frames, { top: "76%", size: 17 });
