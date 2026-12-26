/** Storybook actor: a jointed cut-out redrawn every frame, so poses, faces and walks move continuously. Original design. */
import React, { useLayoutEffect, useMemo, useRef } from "react";
import { useThree } from "@react-three/fiber";
import { useCurrentFrame } from "remotion";
import * as THREE from "three";
import { rng } from "../paint";
import { clamp01 } from "../timing";
import { NOINK } from "../vendor/ink";
import { drawItem, INK, limb, path, type G, type Item } from "./draw";
import { paintSide, STEP } from "./side";

export type { Item } from "./draw";

const W = 1100, PAD = 150, H = 1200, SOLE = 1150, FIGURE = 950;

export type Cast = {
  coat: string; hair: string; skin?: string; trousers?: string; boots?: string; vest?: string; apron?: string; scarf?: string;
  dress?: boolean; cut?: "short" | "part" | "bun" | "braids" | "cap" | "bald" | "santa" | "police"; beard?: "stache" | "full"; old?: boolean; child?: boolean; freckles?: boolean; shade?: boolean;
};

type Face = { brow: number; lift: number; open: number; pupil: number; smile: number; gape: number; wide: number };
export const FACES = {
  calm: { brow: 0, lift: 0, open: 1, pupil: 1, smile: 0.15, gape: 0, wide: 1 },
  happy: { brow: -0.1, lift: 0.4, open: 0.95, pupil: 1.1, smile: 1, gape: 0.25, wide: 1.1 },
  worried: { brow: -0.8, lift: 0.3, open: 1.05, pupil: 0.85, smile: -0.5, gape: 0, wide: 0.85 },
  scared: { brow: -1, lift: 0.95, open: 1.3, pupil: 0.55, smile: -0.4, gape: 0.65, wide: 0.8 },
  angry: { brow: 1, lift: -0.3, open: 0.85, pupil: 0.8, smile: -0.7, gape: 0.2, wide: 1.1 },
  stern: { brow: 0.6, lift: -0.2, open: 0.65, pupil: 0.9, smile: -0.35, gape: 0, wide: 1 },
  wary: { brow: 0.25, lift: 0.1, open: 0.6, pupil: 0.8, smile: -0.2, gape: 0, wide: 0.9 },
  shocked: { brow: -0.4, lift: 1, open: 1.35, pupil: 0.65, smile: 0, gape: 1, wide: 0.7 },
} satisfies Record<string, Face>;
export type Mood = keyof typeof FACES;

/** Arm angles [left upper, left forearm, right upper, right forearm], radians from hanging, positive = outward. */
export const POSES = {
  down: [0.16, 0.12, 0.16, 0.12], point: [0.2, 0.2, 1.55, 0.06], reach: [0.35, 0.5, 1.2, 0.35], up: [2.35, 0.45, 2.35, 0.45],
  hips: [0.85, -1.75, 0.85, -1.75], head: [1.9, 1.85, 1.9, 1.85], lantern: [0.18, 0.15, 0.85, 1.25], stop: [0.2, 0.2, 0.75, 2.05],
  fear: [0.5, -2.6, 0.5, -2.6], paper: [0.5, -1.5, 0.5, -1.5], clutch: [0.25, -2.0, 0.2, 0.2], shrug: [0.75, 0.9, 0.75, 0.9],
} satisfies Record<string, number[]>;
export type Pose = keyof typeof POSES;

export type Act = {
  at: number; pose?: Pose; mood?: Mood; x?: number; z?: number; walk?: number; // walk = frames taken to get to x/z
  tilt?: number; lean?: number; look?: number; flip?: boolean; shake?: boolean; nod?: boolean;
  side?: -1 | 0 | 1; duck?: boolean; // side view while standing; crouch from a fright
};
export type ActorProps = {
  cast: Cast; acts: Act[]; height?: number; phase?: number; talk?: [number, number][]; item?: Item;
  tint?: string; rim?: string; rimSide?: -1 | 1; y?: number;
  watch?: (f: number) => number; // world x of whatever this person is looking at
};

const backOut = (t: number) => 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2; // overshoots, then settles
const smooth = (t: number) => t * t * (3 - 2 * t);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

type State = { arms: number[]; face: Face; x: number; z: number; tilt: number; lean: number; look: number; flip: boolean; walking: number; shake: boolean; nod: boolean; walked: number; heading: -1 | 0 | 1; side: -1 | 0 | 1; duck: number };

const stateAt = (acts: Act[], f: number): State => {
  const first = acts[0];
  const s: State = {
    arms: [...POSES[first.pose ?? "down"]], face: { ...FACES[first.mood ?? "calm"] }, x: first.x ?? 0, z: first.z ?? 0,
    tilt: first.tilt ?? 0, lean: first.lean ?? 0, look: first.look ?? 0, flip: !!first.flip, walking: 0, shake: !!first.shake, nod: !!first.nod, walked: 0, heading: 0, side: first.side ?? 0, duck: first.duck ? 1 : 0,
  };
  for (const a of acts.slice(1)) {
    if (f < a.at) break;
    const d = f - a.at;
    if (a.pose) { const t = backOut(clamp01(d / 11)); s.arms = s.arms.map((v, i) => lerp(v, POSES[a.pose!][i], t)); }
    if (a.mood) { const t = smooth(clamp01(d / 6)), to = FACES[a.mood]; (Object.keys(to) as (keyof Face)[]).forEach((k) => (s.face[k] = lerp(s.face[k], to[k], t))); }
    if (a.x !== undefined || a.z !== undefined) {
      const walk = a.walk ?? 0;
      const lin = clamp01(d / (walk || 14));
      const t = walk ? lin * 0.75 + smooth(lin) * 0.25 : smooth(lin); // a walk keeps a near steady pace
      const dx = (a.x ?? s.x) - s.x, dz = (a.z ?? s.z) - s.z;
      if (walk) {
        s.walked += Math.hypot(dx, dz) * t;
        if (d < walk) { s.walking = Math.min(1, 0.35 + d / 6, (walk - d) / 6); s.heading = Math.abs(dx) > Math.abs(dz) * 0.6 ? (dx > 0 ? 1 : -1) : 0; }
      }
      s.x += dx * t; s.z += dz * t;
    }
    const t = smooth(clamp01(d / 12));
    if (a.tilt !== undefined) s.tilt = lerp(s.tilt, a.tilt, t);
    if (a.lean !== undefined) s.lean = lerp(s.lean, a.lean, t);
    if (a.look !== undefined) s.look = lerp(s.look, a.look, smooth(clamp01(d / 4)));
    if (a.flip !== undefined) s.flip = a.flip;
    s.shake = !!a.shake; s.nod = !!a.nod;
    if (a.side !== undefined) s.side = a.side;
    if (a.duck !== undefined) s.duck = lerp(s.duck, a.duck ? 1 : 0, backOut(clamp01(d / 7)));
  }
  return s;
};

type Frame = { s: State; t: number; blink: number; talk: number; item?: Item; hands: number[][] };

const paint = (g: G, cast: Cast, fr: Frame) => {
  const { s, t, blink, talk, item } = fr;
  const skin = cast.shade ? "#171021" : cast.skin ?? "#f2bd92";
  const coat = cast.coat, trousers = cast.trousers ?? "#3b3148", boots = cast.boots ?? "#2a1a22", hair = cast.hair;
  const stride = s.walking * Math.sin(t / 3.2);
  const bob = s.walking * Math.abs(Math.cos(t / 3.2)) * -16 + Math.sin(t / 11) * 4;
  const k = cast.child ? 1.12 : 1; // children: bigger head on a shorter body
  g.lineJoin = g.lineCap = "round";

  // legs
  const hipY = 880 + bob * 0.5 + (cast.child ? 40 : 0);
  for (const side of [-1, 1]) {
    const lift = Math.max(0, s.walking * Math.sin(t / 3.2 + (side > 0 ? 0 : Math.PI))) * 55;
    const hip = [400 + side * 48, hipY];
    const foot = [400 + side * 62 + stride * side * 55, SOLE - 30 - lift];
    const knee = [(hip[0] + foot[0]) / 2 + side * 8 + lift * 0.35 * side, (hip[1] + foot[1]) / 2 - lift * 0.25];
    limb(g, trousers, 62, 52, hip, knee, foot);
    path(g, boots, () => g.ellipse(foot[0] + side * 16 + stride * 8, foot[1] + 14, 58, 33, 0, 0, 7));
  }

  // arms: shoulders, elbows, hands
  const shY = 615 + bob + (cast.child ? 50 : 0);
  const arm = (i: number, side: number) => {
    const swing = stride * -side * 0.4;
    const a = s.arms[i] + swing + Math.sin(t / 13 + i) * 0.025, b = a + s.arms[i + 1];
    const sh = [400 + side * 92, shY];
    const el = [sh[0] + side * Math.sin(a) * 140, sh[1] + Math.cos(a) * 140];
    const hand = [el[0] + side * Math.sin(b) * 130, el[1] + Math.cos(b) * 130];
    return { sh, el, hand, raised: b > 1.4 && b < 4.6 };
  };
  const arms = [arm(0, -1), arm(2, 1)];
  fr.hands.length = 0; arms.forEach((a) => fr.hands.push(a.hand));
  const drawArm = (i: number) => {
    const { sh, el, hand } = arms[i], side = i ? 1 : -1;
    limb(g, coat, 68, 54, sh, el, hand);
    path(g, skin, () => g.arc(hand[0], hand[1], 33, 0, 7));
    path(g, skin, () => g.ellipse(hand[0] - side * 24, hand[1] - 16, 13, 20, -side * 0.6, 0, 7), 8);
  };
  // an arm crossing the body is drawn over the torso, a hanging one behind it
  const front = arms.map((a) => Math.abs(a.hand[0] - 400) < 190 || a.raised);
  [0, 1].forEach((i) => !front[i] && drawArm(i));

  // torso
  const top = 565 + bob + (cast.child ? 50 : 0), hem = cast.dress ? 1040 + (cast.child ? 10 : 0) : 915;
  const sway = Math.sin(t / 10) * 5 + stride * 14;
  path(g, coat, () => {
    g.moveTo(318, top); g.quadraticCurveTo(400, top - 30, 482, top);
    if (cast.dress) { g.quadraticCurveTo(505, 760, 560 + sway, hem); g.quadraticCurveTo(400 + sway, hem + 45, 240 + sway, hem); g.quadraticCurveTo(295, 760, 318, top); }
    else { g.quadraticCurveTo(532, 720, 512 + sway, hem); g.quadraticCurveTo(400 + sway, hem + 32, 288 + sway, hem); g.quadraticCurveTo(268, 720, 318, top); }
  });
  g.save(); g.clip();
  g.fillStyle = "rgba(30,8,60,.26)"; g.beginPath(); g.moveTo(448, top - 40); g.quadraticCurveTo(420, 780, 470, hem + 60); g.lineTo(700, hem + 60); g.lineTo(700, top - 40); g.fill();
  g.fillStyle = "rgba(30,8,60,.3)"; g.fillRect(150, top - 40, 500, 70); // under the chin
  if (cast.dress) { g.strokeStyle = "rgba(30,8,60,.22)"; g.lineWidth = 12; for (const x of [345, 400, 462]) { g.beginPath(); g.moveTo(x, 800); g.quadraticCurveTo(x + sway * 0.6, 900, x + (x - 400) * 0.7 + sway, hem + 30); g.stroke(); } }
  g.restore();
  if (cast.vest) {
    path(g, cast.vest, () => { g.moveTo(325, top + 6); g.lineTo(400, top + 140); g.lineTo(475, top + 6); g.lineTo(492, 850); g.quadraticCurveTo(400, 872, 308, 850); g.closePath(); }, 9);
    g.fillStyle = "#d8b45a"; for (const y of [top + 175, top + 220]) { g.beginPath(); g.arc(400, y, 10, 0, 7); g.fill(); }
  } else if (!cast.apron) { g.fillStyle = INK; for (const y of [top + 90, top + 165, top + 240]) { g.beginPath(); g.arc(400, y, 9, 0, 7); g.fill(); } }
  if (cast.apron) path(g, cast.apron, () => { g.moveTo(350, top + 110); g.lineTo(450, top + 110); g.lineTo(468, 790); g.quadraticCurveTo(515 + sway, 900, 505 + sway, hem - 30); g.quadraticCurveTo(400 + sway, hem, 295 + sway, hem - 30); g.quadraticCurveTo(285 + sway, 900, 332, 790); g.closePath(); }, 8);
  path(g, "#efe6d6", () => { g.moveTo(340, top - 4); g.lineTo(400, top + 62); g.lineTo(460, top - 4); g.quadraticCurveTo(400, top + 20, 340, top - 4); }, 8);
  if (cast.scarf) path(g, cast.scarf, () => { g.moveTo(312, top - 6); g.quadraticCurveTo(400, top + 56, 488, top - 6); g.quadraticCurveTo(496, top + 40, 440, top + 58); g.lineTo(452 + sway, top + 190); g.lineTo(404 + sway, top + 180); g.lineTo(396, top + 62); g.quadraticCurveTo(320, top + 52, 312, top - 6); }, 9);
  [0, 1].forEach((i) => front[i] && arms[i].hand[1] > shY - 40 && drawArm(i));

  if (item === "paper") {
    const [a, b] = fr.hands;
    g.save(); g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 40); g.rotate(Math.sin(t / 17) * 0.03);
    path(g, "#efe3c6", () => g.roundRect(-165, -115, 330, 230, 8));
    g.fillStyle = INK; g.textAlign = "center"; g.font = "bold 44px Georgia"; g.fillText("MÜNCHEN", 0, -55);
    g.fillRect(-140, -36, 280, 7);
    for (let i = 0; i < 6; i++) { g.fillStyle = "rgba(29,18,38,.45)"; g.fillRect(-140, -12 + i * 20, 130, 9); g.fillRect(12, -12 + i * 20, 128 - (i % 3) * 26, 9); }
    g.restore();
    for (const side of [-1, 1]) path(g, skin, () => g.ellipse((a[0] + b[0]) / 2 + side * 162, (a[1] + b[1]) / 2 - 10, 28, 36, 0, 0, 7), 9);
  }

  // head, tilting about the neck
  const nod = s.nod ? Math.sin(t / 3) * 10 : 0;
  g.save();
  g.translate(400 + (s.shake ? Math.sin(t / 2.4) * 16 : 0), 570 + bob + (cast.child ? 50 : 0));
  g.rotate(s.tilt + Math.sin(t / 19) * 0.015);
  g.scale(k, k);
  g.translate(-400, -570 + nod);
  const turn = s.look * 16 + (s.shake ? Math.sin(t / 2.4) * 26 : 0);

  if (cast.cut === "braids") for (const side of [-1, 1]) for (let i = 0; i < 4; i++) path(g, hair, () => g.ellipse(400 + side * (168 + i * 6) + Math.sin(t / 10 + i) * 4 * i, 470 + i * 52, 36 - i * 4, 34, 0, 0, 7), 9);
  if (cast.cut === "bun") path(g, hair, () => g.arc(400, 195, 72, 0, 7));
  for (const side of [-1, 1]) path(g, skin, () => g.ellipse(400 + side * 180 + turn * 0.3, 400, 30, 40, 0, 0, 7));
  path(g, skin, () => { g.moveTo(400, 205); g.bezierCurveTo(580, 200, 595, 355, 572, 440); g.bezierCurveTo(545, 545, 470, 578, 400, 578); g.bezierCurveTo(330, 578, 255, 545, 228, 440); g.bezierCurveTo(205, 355, 220, 200, 400, 205); }, 12);
  g.save(); g.clip();
  g.fillStyle = "rgba(120,30,60,.17)"; g.beginPath(); g.moveTo(498 + turn, 180); g.bezierCurveTo(470 + turn, 370, 545, 500, 420, 590); g.lineTo(640, 600); g.lineTo(640, 180); g.fill();
  g.fillStyle = "rgba(255,238,200,.18)"; g.beginPath(); g.ellipse(322 + turn, 300, 80, 56, -0.5, 0, 7); g.fill();
  g.restore();

  const f = s.face, ex = 400 + turn;
  if (cast.beard === "full") path(g, hair, () => { g.moveTo(232, 430); g.bezierCurveTo(240, 660, 345, 660, ex, 655); g.bezierCurveTo(455, 660, 560, 660, 568, 430); g.bezierCurveTo(520, 500, 470, 455, ex, 462); g.bezierCurveTo(330, 455, 280, 500, 232, 430); });
  if (!cast.shade) for (const side of [-1, 1]) {
    const x = ex + side * 118; const r = g.createRadialGradient(x, 460, 4, x, 460, 52);
    r.addColorStop(0, "rgba(225,80,90,.42)"); r.addColorStop(1, "rgba(225,80,90,0)"); g.fillStyle = r; g.fillRect(x - 55, 405, 110, 110);
  }
  if (cast.freckles) { g.fillStyle = "rgba(150,70,40,.55)"; for (const [x, y] of [[-105, 440], [-78, 462], [-52, 442], [105, 440], [78, 462], [52, 442]]) { g.beginPath(); g.arc(ex + x, y, 6, 0, 7); g.fill(); } }

  // eyes
  const open = f.open * (1 - blink);
  for (const side of [-1, 1]) {
    const x = ex + side * 76, y = 385;
    if (cast.shade) { g.fillStyle = "#e9f0ff"; g.shadowColor = "#bcd0ff"; g.shadowBlur = 30; g.beginPath(); g.ellipse(x, y, 24, 13 * Math.max(0.1, open), 0, 0, 7); g.fill(); g.shadowBlur = 0; continue; }
    if (open < 0.18) { g.strokeStyle = INK; g.lineWidth = 12; g.beginPath(); g.moveTo(x - 36, y + 4); g.quadraticCurveTo(x, y + 22, x + 36, y + 4); g.stroke(); continue; }
    const ry = 46 * Math.min(open, 1.35);
    path(g, "#fffaf2", () => g.ellipse(x, y, 41, ry, 0, 0, 7), 9);
    g.save(); g.clip();
    const px = x + s.look * 15 + Math.sin(Math.floor(t / 23) * 2.3) * 4, py = y + 5;
    path(g, "#5b3a2e", () => g.arc(px, py, 27 * f.pupil + 3, 0, 7), 0);
    path(g, INK, () => g.arc(px, py, 16 * f.pupil + 2, 0, 7), 0);
    path(g, "#fff", () => g.arc(px - 10, py - 12, 10, 0, 7), 0);
    path(g, "#fff", () => g.arc(px + 10, py + 9, 4, 0, 7), 0);
    g.fillStyle = "rgba(60,20,70,.2)"; g.fillRect(x - 50, y - ry, 100, ry * 0.45);
    g.restore();
    g.strokeStyle = INK; g.lineWidth = 13; g.beginPath(); g.ellipse(x, y, 41, ry, 0, Math.PI * 1.08, Math.PI * 1.92); g.stroke();
    if (cast.old) { g.strokeStyle = "rgba(120,50,50,.45)"; g.lineWidth = 6; g.beginPath(); g.moveTo(x - 26, y + ry + 16); g.quadraticCurveTo(x, y + ry + 27, x + 26, y + ry + 16); g.stroke(); }
  }
  // brows
  g.strokeStyle = cast.shade ? INK : hair; g.lineWidth = cast.old || cast.beard ? 24 : 17;
  for (const side of [-1, 1]) {
    const x = ex + side * 80, y = 310 - f.lift * 30;
    g.beginPath(); g.moveTo(x - side * 40, y + f.brow * 26); g.quadraticCurveTo(x, y - 14, x + side * 42, y - f.brow * 8); g.stroke();
  }
  // nose
  g.strokeStyle = "rgba(130,50,50,.6)"; g.lineWidth = 9; g.beginPath(); g.moveTo(ex + 6 + turn * 0.3, 405); g.quadraticCurveTo(ex + 28 + turn * 0.5, 452, ex - 6 + turn * 0.3, 455); g.stroke();
  // mouth
  const gape = Math.max(f.gape, talk), mw = 46 * f.wide, my = cast.beard ? 512 : 505;
  if (!cast.shade) {
    if (gape > 0.12) {
      path(g, "#5a1830", () => { g.moveTo(ex - mw, my - f.smile * 10); g.quadraticCurveTo(ex, my - 12 - gape * 10 + f.smile * 6, ex + mw, my - f.smile * 10); g.quadraticCurveTo(ex, my + gape * 80 + f.smile * 30, ex - mw, my - f.smile * 10); }, 9);
      g.save(); g.clip(); path(g, "#fff6ee", () => g.rect(ex - mw, my - 40, mw * 2, 36), 0); path(g, "#d9546a", () => g.ellipse(ex, my + gape * 46 + 10, mw * 0.6, 20, 0, 0, 7), 0); g.restore();
    } else { g.strokeStyle = INK; g.lineWidth = 11; g.beginPath(); g.moveTo(ex - mw, my - f.smile * 14); g.quadraticCurveTo(ex, my + f.smile * 30, ex + mw, my - f.smile * 14); g.stroke(); }
  }
  if (cast.beard) path(g, hair, () => { g.moveTo(ex, 468); g.bezierCurveTo(ex + 55, 448, ex + 105, 480, ex + 112, 515); g.bezierCurveTo(ex + 60, 490, ex + 25, 505, ex, 492); g.bezierCurveTo(ex - 25, 505, ex - 60, 490, ex - 112, 515); g.bezierCurveTo(ex - 105, 480, ex - 55, 448, ex, 468); }, 9);

  // hair on top
  const cut = cast.cut ?? "short";
  if (cut !== "bald") {
    path(g, hair, () => {
      g.moveTo(218, 400);
      g.bezierCurveTo(185, 215, 300, 160, 405, 170);
      g.bezierCurveTo(545, 160, 620, 265, 580, 400);
      if (cut === "part") { g.bezierCurveTo(560, 300, 500, 260, 350, 238); g.quadraticCurveTo(300, 310, 240, 335); }
      else if (cut === "bun" || cut === "braids") { g.bezierCurveTo(555, 290, 480, 250, 405, 235); g.bezierCurveTo(330, 250, 255, 290, 218, 400); }
      else { g.quadraticCurveTo(550, 290, 490, 285); g.quadraticCurveTo(470, 245, 440, 262); g.quadraticCurveTo(395, 315, 355, 262); g.quadraticCurveTo(330, 300, 278, 285); g.quadraticCurveTo(240, 310, 218, 400); }
      g.closePath();
    });
    g.strokeStyle = "rgba(255,255,255,.22)"; g.lineWidth = 16; g.beginPath(); g.moveTo(285, 215); g.quadraticCurveTo(370, 180, 470, 200); g.stroke();
  } else for (const side of [-1, 1]) path(g, hair, () => g.ellipse(400 + side * 172, 345, 34, 68, side * 0.2, 0, 7), 9);
  if (cut === "cap") {
    path(g, "#4b4658", () => { g.moveTo(215, 285); g.bezierCurveTo(215, 120, 590, 120, 590, 285); g.closePath(); });
    path(g, "#37333f", () => g.ellipse(455 + turn, 285, 155, 30, 0.04, 0, 7));
  }
  if (cut === "santa") {
    path(g, "#c22f35", () => { g.moveTo(222, 280); g.bezierCurveTo(250, 100, 470, 60, 610, 190); g.quadraticCurveTo(665, 260, 650, 330); g.quadraticCurveTo(610, 230, 570, 250); g.lineTo(580, 290); g.closePath(); });
    path(g, "#fff7ea", () => g.roundRect(200, 250, 405, 72, 34));
    path(g, "#fff7ea", () => g.arc(650 + Math.sin(t / 9) * 6, 345, 40, 0, 7));
  }
  if (cut === "police") {
    path(g, "#2b3a5c", () => { g.moveTo(222, 270); g.bezierCurveTo(230, 120, 575, 120, 582, 270); g.closePath(); });
    path(g, "#161d33", () => g.roundRect(215, 258, 375, 46, 18));
    path(g, "#e8c25a", () => g.arc(400 + turn, 215, 24, 0, 7), 8);
  }
  g.restore();

  // raised hands pass in front of the face
  [0, 1].forEach((i) => front[i] && arms[i].hand[1] <= shY - 40 && drawArm(i));

  if (item && item !== "paper") {
    const [hx, hy] = fr.hands[item === "sack" ? 0 : 1];
    const up = s.arms[2] > 1.1;
    drawItem(g, item, hx, hy, t, item === "rifle" ? (up ? -0.15 : -0.75) : up ? -0.06 : 0.9, skin);
  }
};

const shadow = (() => {
  let t: THREE.Texture | undefined;
  return () => {
    if (t) return t;
    const c = document.createElement("canvas"); c.width = c.height = 128;
    const g = c.getContext("2d")!, r = g.createRadialGradient(64, 64, 4, 64, 64, 62);
    r.addColorStop(0, "rgba(16,8,36,.65)"); r.addColorStop(1, "rgba(16,8,36,0)"); g.fillStyle = r; g.fillRect(0, 0, 128, 128);
    return (t = new THREE.CanvasTexture(c));
  };
})();

/** Feet on the ground, turned to the camera. Give it a list of acts; it moves between them by itself. */
export const Actor: React.FC<ActorProps> = ({ cast, acts, height = 1.8, phase = 0, talk, item, tint = "#ffffff", rim = "#ffe2b0", rimSide = -1, y = 0, watch }) => {
  const frame = useCurrentFrame();
  const f = frame - (React.useContext(SceneStart) ?? 0);
  const unit = height / FIGURE;
  const s = stateAt(acts, f);
  if (watch) {
    const to = Math.max(-1, Math.min(1, (watch(f) - s.x) * 0.9));
    s.look = to; s.tilt += to * 0.07;
  }
  // which way the body faces; turning squeezes the figure for a few frames, like a paper doll flipping round
  const view = (st: State) => (st.walking > 0 && st.heading ? st.heading : st.side);
  const facing = view(s);
  let turning = 1;
  for (let k = 3; k >= 1; k--) if (f - k >= 0 && view(stateAt(acts, f - k)) !== facing) turning = 0.55 + 0.15 * (k - 1);
  const stage = useMemo(() => {
    const make = () => { const c = document.createElement("canvas"); c.width = W; c.height = H; return c; };
    const art = make(), edge = make(), out = make();
    const map = new THREE.CanvasTexture(out);
    map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
    return { art, edge, out, map };
  }, []);
  const hands = useMemo<number[][]>(() => [], []);

  const t = f + phase * 23;
  const cycle = (t + Math.floor(rng(phase + 2)() * 40)) % 83;
  const blink = cycle < 3 ? 1 : cycle < 5 ? 0.6 : 0;
  const speaking = talk?.some(([a, b]) => f >= a && f < b);
  const talkOpen = speaking ? [0.15, 0.7, 0.35, 0.9, 0.2, 0.55][Math.floor(f / 3) % 6] : 0;

  const g = stage.art.getContext("2d")!;
  g.clearRect(0, 0, W, H);
  g.save(); g.translate(PAD, 0);
  if (facing) {
    if (facing < 0) { g.translate(800, 0); g.scale(-1, 1); }
    paintSide(g, cast, { t, walked: s.walked / unit, walking: s.walking, blink, talk: talkOpen, mouth: s.face.gape, open: s.face.open, brow: s.face.brow, smile: s.face.smile, item, aim: s.arms[2] > 1.1 });
  } else paint(g, cast, { s, t, blink, talk: talkOpen, item, hands });
  g.restore();
  // rim light: the sliver of the silhouette that faces the light
  const e = stage.edge.getContext("2d")!;
  e.globalCompositeOperation = "source-over"; e.clearRect(0, 0, W, H); e.drawImage(stage.art, 0, 0);
  e.globalCompositeOperation = "destination-out"; e.drawImage(stage.art, -rimSide * 20, 9);
  e.globalCompositeOperation = "source-in"; e.fillStyle = rim; e.fillRect(0, 0, W, H);
  const o = stage.out.getContext("2d")!;
  o.globalCompositeOperation = "source-over"; o.clearRect(0, 0, W, H); o.drawImage(stage.art, 0, 0);
  o.globalCompositeOperation = "source-atop";
  o.globalAlpha = 0.75; o.drawImage(stage.edge, 0, 0); o.globalAlpha = 1;
  const down = o.createLinearGradient(0, 200, 0, H);
  down.addColorStop(0, "rgba(255,240,210,.05)"); down.addColorStop(0.55, "rgba(40,20,80,0)"); down.addColorStop(1, "rgba(40,20,80,.34)");
  o.fillStyle = down; o.fillRect(0, 0, W, H);
  o.globalCompositeOperation = "source-over";
  stage.map.needsUpdate = true;

  const camera = useThree((st) => st.camera);
  const ref = useRef<THREE.Group>(null);
  useLayoutEffect(() => {
    if (ref.current) ref.current.rotation.y = Math.atan2(camera.position.x - s.x, camera.position.z - s.z);
  });
  // a puff of street dust behind each of the last few steps
  const step = STEP * unit;
  const puffs = facing && s.walking > 0 ? [0, 1, 2].map((i) => {
    const since = (s.walked % step) + i * step;
    return { x: s.x - facing * since, age: since / (3 * step) };
  }) : [];
  return (
    <>
      {puffs.map((p, i) => (
        <sprite key={i} layers={NOINK} position={[p.x, y + 0.06 + p.age * 0.14, s.z + 0.02]} scale={[0.18 + p.age * 0.5, 0.1 + p.age * 0.24, 1]}>
          <spriteMaterial map={shadow()} color="#ffffff" transparent depthWrite={false} opacity={0.5 * (1 - p.age)} />
        </sprite>
      ))}
      <group ref={ref} position={[s.x, y, s.z]}>
        <group rotation={[0, 0, s.lean]} scale={[(s.flip && !facing ? -1 : 1) * turning * (1 + s.duck * 0.05), (1 + Math.sin(t / 9) * 0.008) * (1 - s.duck * 0.14), 1]}>
          <mesh layers={NOINK} position={[0, (SOLE - H / 2) * unit, 0]}>
            <planeGeometry args={[W * unit, H * unit]} />
            <meshBasicMaterial map={stage.map} color={tint} alphaTest={0.5} side={THREE.DoubleSide} />
          </mesh>
        </group>
      </group>
      <mesh layers={NOINK} position={[s.x, y + 0.02, s.z]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[height * 0.75, height * 0.42]} />
        <meshBasicMaterial map={shadow()} transparent depthWrite={false} />
      </mesh>
    </>
  );
};

/** The frame the current scene began on, so acts are written in scene time. */
export const SceneStart = React.createContext<number>(0);
