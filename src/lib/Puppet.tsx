/** Cut-out puppet with walking, arm poses, moods, hats and hand props. Original design, drawn in code. */
import React, { useLayoutEffect, useRef } from "react";
import { useThree } from "@react-three/fiber";
import { useCurrentFrame } from "remotion";
import * as THREE from "three";
import { canvas } from "./paint";
import { NOINK } from "./vendor/ink";

export type Face = "happy" | "shocked" | "worried" | "angry" | "smug" | "flat";
export type Arms = "down" | "up" | "reach" | "stick" | "hips" | "point" | "head";
export type Hat = "boater" | "cap" | "bowler" | "police" | "crown" | "kerchief" | "coif" | "none";
export type Body = { coat: string; hair: string; skin?: string; trousers?: string; dress?: boolean; wide?: boolean; tie?: string; stache?: boolean; shoes?: string };
type Pose = { face: Face; arms: Arms; hat: Hat; step: number; blink: boolean };

const INK = "#24172a";
const cache = new Map<string, THREE.Texture>();

/** Draws a hat whose brim sits at (x, y). Shared by puppets and loose hats. */
export const drawHat = (g: CanvasRenderingContext2D, hat: Hat, x: number, y: number) => {
  if (hat === "none") return;
  g.strokeStyle = INK;
  g.lineWidth = 14;
  g.lineJoin = "round";
  const part = (fill: string, path: () => void) => { g.beginPath(); path(); g.fillStyle = fill; g.fill(); g.stroke(); };
  if (hat === "boater") {
    part("#f0cd6c", () => g.roundRect(x - 120, y - 112, 240, 112, [18, 18, 4, 4]));
    part("#a8323c", () => g.rect(x - 120, y - 48, 240, 36));
    part("#f7dc86", () => g.ellipse(x, y, 205, 30, 0, 0, 7));
  } else if (hat === "cap") {
    part("#5b6078", () => { g.moveTo(x - 150, y + 10); g.bezierCurveTo(x - 160, y - 130, x + 150, y - 130, x + 150, y + 10); g.closePath(); });
    part("#454a60", () => g.ellipse(x + 90, y + 8, 115, 24, 0, 0, 7));
  } else if (hat === "bowler") {
    part("#33262b", () => { g.moveTo(x - 110, y); g.bezierCurveTo(x - 120, y - 170, x + 120, y - 170, x + 110, y); g.closePath(); });
    part("#33262b", () => g.ellipse(x, y, 170, 24, 0, 0, 7));
  } else if (hat === "crown") {
    part("#f2c230", () => { g.moveTo(x - 120, y + 8); g.lineTo(x - 135, y - 130); g.lineTo(x - 65, y - 65); g.lineTo(x, y - 160); g.lineTo(x + 65, y - 65); g.lineTo(x + 135, y - 130); g.lineTo(x + 120, y + 8); g.closePath(); });
    part("#b8343f", () => g.arc(x, y - 35, 22, 0, 7));
  } else if (hat === "kerchief" || hat === "coif") {
    const c = hat === "coif" ? "#f4efe2" : "#8d6f5a";
    part(c, () => { g.moveTo(x - 200, y + 70); g.bezierCurveTo(x - 190, y - 150, x + 190, y - 150, x + 200, y + 70); g.quadraticCurveTo(x, y - 40, x - 200, y + 70); g.closePath(); });
  } else {
    part("#2f4378", () => g.roundRect(x - 130, y - 110, 260, 115, [60, 60, 6, 6]));
    part("#e8b93f", () => g.arc(x, y - 55, 27, 0, 7));
    part("#1c2544", () => g.ellipse(x, y + 6, 160, 22, 0, 0, 7));
  }
};

const paint = (b: Body, p: Pose) => canvas(700, 1100, (g) => {
  const { coat, hair, skin = "#f6c9a0", trousers = "#4a4264", dress, wide, tie, stache } = b;
  g.translate(50, 100);
  g.lineJoin = g.lineCap = "round";
  const shape = (fill: string, path: () => void, shade = true) => {
    g.beginPath(); path(); g.fillStyle = fill; g.fill();
    if (shade) { g.save(); g.clip(); g.fillStyle = "rgba(70,30,90,.18)"; g.fillRect(345, -100, 400, 1200); g.restore(); g.beginPath(); path(); }
    g.strokeStyle = INK; g.lineWidth = 15; g.stroke();
  };
  const limb = (color: string, width: number, x0: number, y0: number, cx: number, cy: number, x1: number, y1: number) => {
    for (const [c, w] of [[INK, width + 26], [color, width]] as const) {
      g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(cx, cy, x1, y1); g.stroke();
    }
  };
  // step: -1 and 1 are the two stride poses, 0 is standing
  for (const side of [-1, 1]) {
    const swing = p.step * side * 62;
    const lift = p.step === side ? 34 : 0;
    const hip = 300 + side * 45, foot = hip + side * 6 + swing;
    limb(trousers, 34, hip, 760, hip + swing * 0.3, 860, foot, 940 - lift);
    shape(b.shoes ?? "#35222c", () => g.ellipse(foot + (p.step ? p.step * 16 : side * 8), 950 - lift, 50, 25, 0, 0, 7), false);
  }
  const hands: Record<Arms, [number, number, number, number]> = { // left x,y then right x,y
    down: [160, 750, 440, 750], up: [105, 385, 495, 385], reach: [540, 500, 610, 560], stick: [170, 720, 530, 390],
    hips: [215, 690, 385, 690], point: [165, 750, 610, 490], head: [175, 190, 425, 190],
  };
  const [lx, ly, rx, ry] = hands[p.arms];
  if (p.arms === "stick") {
    limb("#8a5a36", 30, rx - 40, ry + 110, rx + 30, ry - 80, rx + 60, ry - 230);
    limb("#c9ced6", 9, rx + 52, ry - 215, rx + 85, ry - 235, rx + 108, ry - 232);
  }
  const elbow = (x: number, y: number, side: number): [number, number] =>
    p.arms === "hips" ? [300 + side * 215, 610] : [(300 + side * 75 + x) / 2 + side * 55, (540 + y) / 2 + 20];
  limb(coat, 40, 228, 540, ...elbow(lx, ly, -1), lx, ly);
  shape(coat, () => {
    const s = wide ? 45 : 0;
    g.moveTo(228 - s, 480); g.quadraticCurveTo(300, 455, 372 + s, 480);
    if (dress) { g.quadraticCurveTo(415, 620, 455, 870); g.quadraticCurveTo(300, 910, 145, 870); g.quadraticCurveTo(185, 620, 228, 480); }
    else { g.quadraticCurveTo(420 + s, 660, 415 + s / 2, 790); g.quadraticCurveTo(300, 825, 185 - s / 2, 790); g.quadraticCurveTo(180 - s, 660, 228 - s, 480); }
  });
  if (tie) { shape("#fbf4e6", () => { g.moveTo(258, 478); g.lineTo(342, 478); g.lineTo(300, 575); g.closePath(); }, false);
    shape(tie, () => { g.moveTo(286, 505); g.lineTo(314, 505); g.lineTo(326, 640); g.lineTo(300, 668); g.lineTo(274, 640); g.closePath(); }, false); }
  else { g.fillStyle = INK; for (const y of [580, 650, 720]) { g.beginPath(); g.arc(300, y, 11, 0, 7); g.fill(); } }
  shape(skin, () => { g.moveTo(300, 80); g.bezierCurveTo(505, 75, 515, 300, 450, 410); g.bezierCurveTo(400, 500, 200, 500, 150, 410); g.bezierCurveTo(85, 300, 95, 75, 300, 80); });
  shape(hair, () => { g.moveTo(130, 265); g.bezierCurveTo(95, 60, 250, 30, 320, 55); g.bezierCurveTo(470, 40, 520, 160, 470, 265);
    g.quadraticCurveTo(430, 180, 360, 165); g.quadraticCurveTo(280, 215, 130, 265); });
  const wideEyes = p.face === "shocked";
  g.strokeStyle = INK; g.lineWidth = 14; g.fillStyle = INK;
  for (const [x, dir] of [[232, -1], [368, 1]]) {
    if (p.blink) { g.beginPath(); g.moveTo(x - 24, 300); g.quadraticCurveTo(x, 314, x + 24, 300); g.stroke(); }
    else { g.beginPath(); g.ellipse(x, 300, wideEyes ? 27 : 20, wideEyes ? 36 : 28, 0, 0, 7); g.fill(); }
    const inner = p.face === "angry" ? 22 : p.face === "worried" ? -16 : p.face === "smug" && dir > 0 ? -18 : 0;
    const y = wideEyes ? 222 : 246;
    g.beginPath(); g.moveTo(x - 32 * dir, y + inner); g.lineTo(x + 32 * dir, y); g.stroke();
  }
  if (stache) shape(hair, () => { g.moveTo(300, 355); g.quadraticCurveTo(380, 340, 390, 390); g.quadraticCurveTo(340, 375, 300, 385); g.quadraticCurveTo(260, 375, 210, 390); g.quadraticCurveTo(220, 340, 300, 355); }, false);
  const my = stache ? 420 : 395;
  g.fillStyle = INK; g.strokeStyle = INK; g.lineWidth = 14; g.beginPath();
  if (p.face === "shocked") { g.ellipse(300, my, 32, 40, 0, 0, 7); g.fill(); }
  else if (p.face === "happy") { g.moveTo(250, my - 20); g.quadraticCurveTo(300, my + 60, 350, my - 20); g.closePath(); g.fill(); g.stroke(); }
  else if (p.face === "angry") { g.roundRect(252, my - 18, 96, 44, 14); g.fill(); g.fillStyle = "#fff"; g.fillRect(262, my - 16, 76, 13); }
  else if (p.face === "smug") { g.moveTo(258, my); g.quadraticCurveTo(320, my + 26, 352, my - 22); g.stroke(); }
  else { g.moveTo(262, my); g.quadraticCurveTo(300, p.face === "worried" ? my - 25 : my, 338, my); g.stroke(); }
  drawHat(g, p.hat, 300, p.hat === "police" ? 165 : 150);
  limb(coat, 40, 372, 540, ...elbow(rx, ry, 1), rx, ry);
  for (const [x, y] of [[lx, ly], [rx, ry]]) shape(skin, () => g.arc(x, y, 30, 0, 7), false);
});

const shadow = canvas(128, 128, (g) => {
  const r = g.createRadialGradient(64, 64, 4, 64, 64, 62);
  r.addColorStop(0, "rgba(30,20,45,.5)"); r.addColorStop(1, "rgba(30,20,45,0)");
  g.fillStyle = r; g.fillRect(0, 0, 128, 128);
});

export type PuppetProps = {
  body: Body; position: [number, number, number]; height?: number; face?: Face; arms?: Arms; hat?: Hat;
  walk?: number; flip?: boolean; lean?: number; phase?: number; tint?: string;
};

/** Feet at position, always turned to the camera. walk = steps per second (0 stands still). */
export const Puppet: React.FC<PuppetProps> = ({ body, position, height = 1.8, face = "flat", arms = "down", hat = "none", walk = 0, flip, lean = 0, phase = 0, tint = "#ffffff" }) => {
  const frame = useCurrentFrame();
  const cycle = Math.floor((frame / 30) * walk * 2 + phase) % 4;
  const step = walk ? [-1, 0, 1, 0][cycle] : 0;
  const pose: Pose = { face, arms, hat, step, blink: (frame + phase * 17) % 71 < 4 };
  const key = JSON.stringify([body, pose]);
  let map = cache.get(key);
  if (!map) cache.set(key, (map = paint(body, pose)));
  const camera = useThree((s) => s.camera);
  const ref = useRef<THREE.Group>(null);
  useLayoutEffect(() => {
    if (ref.current) ref.current.rotation.y = Math.atan2(camera.position.x - position[0], camera.position.z - position[2]);
  });
  const bob = walk ? (step ? 0 : height * 0.03) : 0;
  const breathe = 1 + Math.sin(frame / 9 + phase) * 0.012;
  return (
    <>
      <group ref={ref} position={[position[0], position[1] + bob, position[2]]}>
        <group rotation={[0, 0, lean]} scale={[flip ? -1 : 1, breathe, 1]}>
          {/* card is 700x1100 px of art; the figure's 1000 px is `height`, soles on the ground */}
          <mesh layers={NOINK} position={[0, height * 0.475, 0]} castShadow>
            <planeGeometry args={[height * 0.7, height * 1.1]} />
            <meshBasicMaterial map={map} color={tint} alphaTest={0.5} side={THREE.DoubleSide} />
          </mesh>
        </group>
      </group>
      <mesh layers={NOINK} position={[position[0], position[1] + 0.03, position[2]]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[height * 0.55, height * 0.35]} />
        <meshBasicMaterial map={shadow} transparent depthWrite={false} />
      </mesh>
    </>
  );
};

const loose = new Map<string, THREE.Texture>();

/** A hat on its own: flying, or stomped flat when squash < 1. */
export const LooseHat: React.FC<{ position: [number, number, number]; spin?: number; size?: number; squash?: number; kind?: Hat }> =
  ({ position, spin = 0, size = 0.75, squash = 1, kind = "boater" }) => {
    let map = loose.get(kind);
    if (!map) loose.set(kind, (map = canvas(440, 440, (g) => drawHat(g, kind, 220, 270))));
    const camera = useThree((s) => s.camera);
    return (
      <group position={position} rotation={[0, Math.atan2(camera.position.x - position[0], camera.position.z - position[2]), 0]}>
        <mesh layers={NOINK} rotation={[0, 0, spin]} scale={[1 + (1 - squash) * 0.5, squash, 1]} castShadow>
          <planeGeometry args={[size, size]} />
          <meshBasicMaterial map={map} alphaTest={0.5} side={THREE.DoubleSide} />
        </mesh>
      </group>
    );
  };
