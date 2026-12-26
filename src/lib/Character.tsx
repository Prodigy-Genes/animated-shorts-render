import React, { useLayoutEffect, useMemo, useRef } from "react";
import { useThree } from "@react-three/fiber";
import { useCurrentFrame } from "remotion";
import * as THREE from "three";
import { canvas } from "./paint";
import { NOINK } from "./vendor/ink";

export type Mood = "happy" | "shocked" | "worried" | "flat";
export type Look = { coat: string; hair: string; skin?: string; trousers?: string; hat?: string };

const INK = "#24172a";

/** Original cut-out puppet on a 600x1000 card, soles at y = 975. */
const draw = (look: Look, mood: Mood, blink: boolean) => canvas(600, 1000, (g) => {
  const { coat, hair, hat, skin = "#f6c9a0", trousers = "#4a4264" } = look;
  g.lineJoin = g.lineCap = "round";
  const shape = (fill: string, path: () => void, shade = true) => {
    g.beginPath();
    path();
    g.fillStyle = fill;
    g.fill();
    if (shade) { // one hard shadow band on the right side
      g.save(); g.clip(); g.fillStyle = "rgba(70,30,90,.18)"; g.fillRect(345, 0, 300, 1000); g.restore();
      g.beginPath(); path();
    }
    g.strokeStyle = INK;
    g.lineWidth = 15;
    g.stroke();
  };
  const limb = (color: string, width: number, pts: number[]) => {
    for (const [c, w] of [[INK, width + 26], [color, width]] as const) {
      g.strokeStyle = c; g.lineWidth = w;
      g.beginPath(); g.moveTo(pts[0], pts[1]); g.quadraticCurveTo(pts[2], pts[3], pts[4], pts[5]); g.stroke();
    }
  };
  const up = mood === "shocked";
  limb(trousers, 34, [255, 760, 248, 850, 246, 940]);
  limb(trousers, 34, [345, 760, 352, 850, 354, 940]);
  for (const x of [238, 368]) shape("#35222c", () => g.ellipse(x, 950, 50, 25, 0, 0, 7), false);
  limb(coat, 40, [225, 540, 130, up ? 520 : 640, up ? 110 : 160, up ? 400 : 740]);
  limb(coat, 40, [375, 540, 470, up ? 520 : 640, up ? 490 : 440, up ? 400 : 740]);
  for (const x of up ? [110, 490] : [160, 440]) shape(skin, () => g.arc(x, up ? 388 : 752, 30, 0, 7), false);
  shape(coat, () => { g.moveTo(228, 480); g.quadraticCurveTo(300, 455, 372, 480); g.quadraticCurveTo(420, 660, 415, 790);
    g.quadraticCurveTo(300, 825, 185, 790); g.quadraticCurveTo(180, 660, 228, 480); });
  g.fillStyle = INK;
  for (const y of [580, 650, 720]) { g.beginPath(); g.arc(300, y, 11, 0, 7); g.fill(); }
  // head: wider brow, soft narrow chin
  shape(skin, () => { g.moveTo(300, 80); g.bezierCurveTo(505, 75, 515, 300, 450, 410); g.bezierCurveTo(400, 500, 200, 500, 150, 410);
    g.bezierCurveTo(85, 300, 95, 75, 300, 80); });
  shape(hair, () => { g.moveTo(130, 265); g.bezierCurveTo(95, 60, 250, 30, 320, 55); g.bezierCurveTo(470, 40, 520, 160, 470, 265);
    g.quadraticCurveTo(430, 180, 360, 165); g.quadraticCurveTo(280, 215, 130, 265); });
  if (hat) {
    shape(hat, () => g.roundRect(175, 20, 250, 135, [70, 70, 8, 8]));
    shape(hat, () => g.ellipse(300, 155, 195, 30, 0, 0, 7), false);
  }
  g.strokeStyle = INK;
  g.lineWidth = 14;
  for (const [x, dir] of [[232, -1], [368, 1]]) {
    if (blink) { g.beginPath(); g.moveTo(x - 24, 300); g.quadraticCurveTo(x, 314, x + 24, 300); g.stroke(); }
    else { g.fillStyle = INK; g.beginPath(); g.ellipse(x, 300, up ? 27 : 20, up ? 36 : 28, 0, 0, 7); g.fill(); }
    const tilt = mood === "worried" ? -dir * 14 : 0;
    g.beginPath(); g.moveTo(x - 32, (up ? 228 : 248) + tilt); g.quadraticCurveTo(x, up ? 210 : 236, x + 32, (up ? 228 : 248) - tilt); g.stroke();
  }
  g.fillStyle = INK;
  g.beginPath();
  if (up) { g.ellipse(300, 395, 34, 44, 0, 0, 7); g.fill(); }
  else if (mood === "happy") { g.moveTo(250, 375); g.quadraticCurveTo(300, 455, 350, 375); g.closePath(); g.fill(); g.stroke(); }
  else { g.moveTo(262, 400); g.quadraticCurveTo(300, mood === "worried" ? 375 : 400, 338, 400); g.stroke(); }
});

const blob = canvas(128, 128, (g) => {
  const r = g.createRadialGradient(64, 64, 4, 64, 64, 62);
  r.addColorStop(0, "rgba(30,20,45,.5)");
  r.addColorStop(1, "rgba(30,20,45,0)");
  g.fillStyle = r;
  g.fillRect(0, 0, 128, 128);
});

/** A flat puppet standing in the 3D world, turned to the camera. Breathes and blinks by itself. */
export const Character: React.FC<{ look: Look; mood?: Mood; position: [number, number, number]; height?: number; lean?: number; phase?: number }> =
  ({ look, mood = "happy", position, height = 1.8, lean = 0, phase = 0 }) => {
    const frame = useCurrentFrame();
    const blink = (frame + phase * 17) % 67 < 4;
    const key = JSON.stringify(look) + mood;
    const faces = useMemo(() => [draw(look, mood, false), draw(look, mood, true)], [key]);
    const camera = useThree((s) => s.camera);
    const ref = useRef<THREE.Group>(null);
    useLayoutEffect(() => {
      if (ref.current) ref.current.rotation.y = Math.atan2(camera.position.x - position[0], camera.position.z - position[2]);
    });
    const breathe = 1 + Math.sin(frame / 9 + phase) * 0.012;
    return (
      <>
        <group ref={ref} position={position}>
          <group rotation={[0, 0, lean]} scale={[1, breathe, 1]}>
            <mesh layers={NOINK} position={[0, height * 0.475, 0]} castShadow>
              <planeGeometry args={[height * 0.6, height]} />
              <meshBasicMaterial map={faces[blink ? 1 : 0]} alphaTest={0.5} side={THREE.DoubleSide} />
            </mesh>
          </group>
        </group>
        <mesh layers={NOINK} position={[position[0], 0.03, position[2]]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[height * 0.55, height * 0.35]} />
          <meshBasicMaterial map={blob} transparent depthWrite={false} />
        </mesh>
      </>
    );
  };
