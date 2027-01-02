/** Flat drawn props: anything that is easier to draw than to model. */
import React from "react";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { canvas } from "./paint";
import type { V3 } from "./CameraRig";
import { NOINK } from "./vendor/ink";

export const INK = "#24172a";
export type Art = (g: CanvasRenderingContext2D) => void;
const cache = new Map<string, THREE.Texture>();

/** A drawing on a 400x400 canvas, shown `size` units wide. Faces the camera unless `flat` (lying on the ground). */
export const Card: React.FC<{ id: string; art: Art; position: V3; size?: number; flat?: boolean; spin?: number; tint?: string; opacity?: number }> =
  ({ id, art, position, size = 1, flat, spin = 0, tint = "#ffffff", opacity = 1 }) => {
    let map = cache.get(id);
    if (!map) cache.set(id, (map = canvas(400, 400, (g) => { g.lineJoin = g.lineCap = "round"; g.strokeStyle = INK; g.lineWidth = 12; art(g); })));
    const camera = useThree((s) => s.camera);
    const turn = Math.atan2(camera.position.x - position[0], camera.position.z - position[2]);
    return (
      <group position={position} rotation={flat ? [0, 0, 0] : [0, turn, 0]}>
        <mesh layers={NOINK} rotation={flat ? [-Math.PI / 2, 0, spin] : [0, 0, spin]}>
          <planeGeometry args={[size, size]} />
          <meshBasicMaterial map={map} color={tint} opacity={opacity} transparent alphaTest={0.05} depthWrite={!flat} side={THREE.DoubleSide} />
        </mesh>
      </group>
    );
  };

/** Soft round light (lamps, windows, moon haze). */
export const Glow: React.FC<{ position: V3; size?: number; color?: string; opacity?: number }> = ({ position, size = 2, color = "#ffd27a", opacity = 0.8 }) => (
  <Card id="glow" position={position} size={size} tint={color} opacity={opacity} art={(g) => {
    const r = g.createRadialGradient(200, 200, 5, 200, 200, 195);
    r.addColorStop(0, "rgba(255,255,255,.95)"); r.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = r; g.fillRect(0, 0, 400, 400);
  }} />
);

const fill = (g: CanvasRenderingContext2D, color: string, path: () => void, stroke = true) => {
  g.beginPath(); path(); g.fillStyle = color; g.fill(); if (stroke) g.stroke();
};
export const text = (g: CanvasRenderingContext2D, t: string, y: number, size: number, color = INK) => {
  g.fillStyle = color; g.textAlign = "center"; g.textBaseline = "middle"; g.font = `900 ${size}px Limelight, Arial`; g.fillText(t, 200, y, 320);
};

export const art = {
  shoeprint: (g: CanvasRenderingContext2D) => {
    g.fillStyle = "#1e2544";
    g.beginPath(); g.ellipse(200, 140, 70, 110, 0, 0, 7); g.fill();
    g.beginPath(); g.ellipse(200, 315, 55, 55, 0, 0, 7); g.fill();
  },
  dove: (g: CanvasRenderingContext2D) => {
    fill(g, "#fdfbf4", () => { g.ellipse(190, 230, 100, 70, -0.15, 0, 7); });
    fill(g, "#fdfbf4", () => { g.moveTo(100, 235); g.lineTo(30, 270); g.lineTo(40, 205); g.closePath(); });
    fill(g, "#e9e4d8", () => { g.moveTo(150, 205); g.quadraticCurveTo(170, 60, 270, 90); g.quadraticCurveTo(240, 180, 235, 235); g.closePath(); });
    fill(g, "#fdfbf4", () => g.arc(285, 170, 45, 0, 7));
    fill(g, "#e8a33a", () => { g.moveTo(325, 165); g.lineTo(375, 185); g.lineTo(322, 192); g.closePath(); });
    fill(g, INK, () => g.arc(298, 158, 8, 0, 7), false);
  },
  candle: (g: CanvasRenderingContext2D) => {
    fill(g, "#f4ead2", () => g.roundRect(160, 200, 80, 180, 12));
    fill(g, "#ffb33a", () => { g.moveTo(200, 80); g.quadraticCurveTo(250, 160, 200, 190); g.quadraticCurveTo(150, 160, 200, 80); });
    fill(g, "#fff0a0", () => g.ellipse(200, 160, 14, 24, 0, 0, 7), false);
  },
  question: (g: CanvasRenderingContext2D) => { g.lineWidth = 26; g.strokeText("?", 200, 200); text(g, "?", 205, 300, "#f6e7b0"); },
  slipper: (g: CanvasRenderingContext2D) => {
    fill(g, "#f2c230", () => { g.moveTo(40, 220); g.quadraticCurveTo(60, 160, 140, 200); g.quadraticCurveTo(250, 250, 350, 230); g.quadraticCurveTo(375, 290, 300, 300); g.lineTo(130, 300); g.lineTo(110, 265); g.lineTo(100, 330); g.lineTo(60, 330); g.closePath(); });
    fill(g, "#fff3b0", () => g.ellipse(250, 275, 40, 10, 0, 0, 7), false);
  },
  redShoes: (g: CanvasRenderingContext2D) => {
    for (const x of [30, 205]) {
      fill(g, "#c22f3a", () => { g.moveTo(x, 180); g.quadraticCurveTo(x + 50, 150, x + 80, 210); g.quadraticCurveTo(x + 175, 215, x + 165, 275); g.lineTo(x, 275); g.closePath(); });
      fill(g, "#ffd9d0", () => g.ellipse(x + 40, 175, 30, 12, 0.3, 0, 7));
    }
  },
  note: (g: CanvasRenderingContext2D) => {
    g.lineWidth = 22; g.strokeStyle = INK;
    for (const [x, y] of [[120, 290], [270, 260]]) fill(g, INK, () => g.ellipse(x, y, 52, 36, -0.4, 0, 7), false);
    g.beginPath(); g.moveTo(165, 280); g.lineTo(165, 100); g.lineTo(315, 70); g.lineTo(315, 250); g.stroke();
  },
  cross: (g: CanvasRenderingContext2D) => { g.strokeStyle = "#c22f3a"; g.lineWidth = 46; g.beginPath(); g.moveTo(70, 70); g.lineTo(330, 330); g.moveTo(330, 70); g.lineTo(70, 330); g.stroke(); },
};

/** A paper sign or document with up to three lines of text. */
export const Paper: React.FC<{ lines: string[]; position: V3; size?: number; spin?: number; color?: string }> = ({ lines, position, size = 1, spin, color = INK }) => (
  <Card id={"paper" + lines.join("|") + color} position={position} size={size} spin={spin} art={(g) => {
    fill(g, "#fbf1da", () => g.roundRect(20, 60, 360, 280, 16));
    lines.forEach((l, i) => text(g, l, 200 + (i - (lines.length - 1) / 2) * 75, Math.min(70, 560 / Math.max(6, l.length)), i ? INK : color));
  }} />
);
