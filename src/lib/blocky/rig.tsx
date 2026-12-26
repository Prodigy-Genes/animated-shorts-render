/** Our blocky figure: rounded blocks, elbows and knees, painted faces. A "shadow" is the same figure in solid dark. */
import React from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import type { V3 } from "../CameraRig";

export type Face = "happy" | "sad" | "shock" | "sleep" | "angry" | "tired" | "smirk" | "awe" | "determined";
export type Hair = "crop" | "spiky" | "long" | "bun" | "bald";

const DARK = "#17122a";

const geometries = new Map<string, THREE.BufferGeometry>();
/** Rounded box, shared between every figure and prop of the same size. */
export const rounded = (w: number, h: number, d: number, r = 0.06) => {
  const key = `${w},${h},${d},${r}`;
  let g = geometries.get(key);
  if (!g) geometries.set(key, (g = new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.01, h / 2.01, d / 2.01))));
  return g;
};

/** A thin bright edge on every figure, so it stands off the background. */
const edge = (shader: { fragmentShader: string }) => {
  shader.fragmentShader = shader.fragmentShader.replace("#include <opaque_fragment>",
    "outgoingLight += vec3(0.55, 0.7, 1.0) * pow(1.0 - abs(dot(normal, normalize(vViewPosition))), 3.0) * 0.55;\n#include <opaque_fragment>");
};

let blob: THREE.Texture | null = null;
const contact = () => {
  if (blob) return blob;
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  const grad = g.createRadialGradient(64, 64, 8, 64, 64, 64);
  grad.addColorStop(0, "rgba(20,10,40,.75)"); grad.addColorStop(0.55, "rgba(20,10,40,.35)"); grad.addColorStop(1, "rgba(20,10,40,0)");
  g.fillStyle = grad; g.fillRect(0, 0, 128, 128);
  return (blob = new THREE.CanvasTexture(c));
};

const faces = new Map<string, THREE.Texture>();
/** What makes a face move: a mouth shape while talking, eyelids (1 half, 2 shut) and where the eyes point (-1..1). */
export type Live = { mouth?: { shape: "a" | "o" | "e" | "m"; open: 0 | 1 | 2 | 3 }; lid?: 0 | 1 | 2; gaze?: [number, number] };

const faceTexture = (face: Face, shadow: boolean, eyes?: string, live: Live = {}, adult = false) => {
  const { mouth: speak, lid = 0, gaze = [0, 0] } = live;
  const key = `${face}|${shadow}|${eyes}|${speak ? speak.shape + speak.open : ""}|${lid}|${gaze}|${adult}`;
  const hit = faces.get(key);
  if (hit) return hit;
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const g = c.getContext("2d")!;
  const ink = shadow ? "#ffffff" : "#1c1626";
  g.lineCap = "round"; g.lineJoin = "round";
  const line = (width: number, ...p: number[]) => {
    g.strokeStyle = ink; g.lineWidth = width; g.beginPath(); g.moveTo(p[0], p[1]);
    for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]);
    g.stroke();
  };
  const oval = (x: number, y: number, rx: number, ry: number, color: string) => {
    g.fillStyle = color; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); g.fill();
  };
  const curve = (width: number, x1: number, y1: number, cx: number, cy: number, x2: number, y2: number) => {
    g.strokeStyle = ink; g.lineWidth = width; g.beginPath(); g.moveTo(x1, y1); g.quadraticCurveTo(cx, cy, x2, y2); g.stroke();
  };
  const big = face === "shock" || face === "awe";
  for (const x of [160, 352]) {
    const side = x < 256 ? 1 : -1;
    if (face === "sleep" || lid === 2) curve(22, x - 46, 222, x, 262, x + 46, 222);
    else if (shadow) oval(x, 220, 30, big ? 52 : 44, "#ffffff");
    else {
      const ry = (big ? 70 : face === "tired" ? 36 : 58) * (lid ? 0.5 : 1), y = (face === "tired" ? 240 : 222) + (lid ? 14 : 0);
      const gx = gaze[0] * 12, gy = gaze[1] * 10;
      g.save(); if (adult) { g.translate(x, y); g.scale(0.72, big ? 0.72 : 0.55); g.translate(-x, -y); }
      oval(x, y, 48, ry, "#ffffff");
      oval(x + gx, y + 6 + gy, big ? 27 : 36, Math.max(4, Math.min(ry - 6, big ? 32 : 46)), eyes ?? "#4a2f22");
      oval(x + gx, y + 8 + gy, big ? 13 : 20, Math.max(3, Math.min(ry - 14, big ? 16 : 27)), "#120d16");
      oval(x - 14 + gx, y - 14 * (lid ? 0.4 : 1) + gy, 12, lid ? 7 : 13, "#ffffff");
      if (!lid) oval(x + 14 + gx, y + 22 + gy, 6, 6, "#ffffff");
      curve(17, x - 52, y - ry * 0.55, x, y - ry * 1.35, x + 52, y - ry * 0.55);
      g.restore();
    }
    const brow = face === "angry" || face === "determined" ? [128, 162] : face === "sad" ? [156, 122] : big ? [104, 98] : face === "smirk" && side < 0 ? [118, 108] : [138, 134];
    const drop = adult ? 22 : 0;
    if (face !== "sleep") line(adult ? 27 : 20, x - side * 52, brow[0] + drop, x + side * 42, brow[1] + drop);
  }
  if (!shadow && !adult) { oval(96, 318, 40, 22, "rgba(255,90,110,.28)"); oval(416, 318, 40, 22, "rgba(255,90,110,.28)"); }
  if (!shadow && adult) curve(13, 262, 262, 232, 322, 268, 322);
  const mouth = (rx: number, ry: number, y: number) => { oval(256, y, rx, ry, shadow ? "#ffffff" : "#3a1220"); if (!shadow) oval(256, y + ry * 0.45, rx * 0.65, ry * 0.4, "#ff6b7d"); };
  if (speak && speak.open > 0) {
    const [rx, ry] = { a: [50, 52], o: [30, 44], e: [62, 30], m: [44, 8] }[speak.shape], k = [0, 0.45, 0.75, 1][speak.open];
    mouth(rx * (0.7 + 0.3 * k), Math.max(8, ry * k), 380);
    if (!shadow && speak.shape !== "o" && speak.open > 1) { g.fillStyle = "#ffffff"; g.fillRect(256 - rx * 0.55, 380 - ry * k + 4, rx * 1.1, 11); }
  } else if (speak) line(18, 214, 378, 298, 378);
  else if (face === "happy") {
    g.fillStyle = shadow ? "#ffffff" : "#3a1220"; g.beginPath(); g.moveTo(186, 336); g.quadraticCurveTo(256, 356, 326, 336); g.quadraticCurveTo(312, 428, 256, 430); g.quadraticCurveTo(200, 428, 186, 336); g.fill();
    if (!shadow) { g.fillStyle = "#ffffff"; g.fillRect(212, 344, 88, 18); oval(256, 408, 40, 16, "#ff6b7d"); }
  }
  if (!speak && face === "smirk") curve(20, 196, 378, 276, 402, 336, 346);
  if (!speak && face === "sad") curve(20, 200, 400, 256, 340, 312, 400);
  if (!speak && face === "angry") curve(22, 196, 402, 256, 352, 316, 402);
  if (!speak && face === "determined") line(22, 204, 378, 308, 372);
  if (!speak && face === "shock") mouth(44, 62, 386);
  if (!speak && face === "awe") mouth(56, 40, 376);
  if (!speak && face === "sleep") mouth(22, 26, 372);
  if (!speak && face === "tired") line(20, 208, 384, 304, 384);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  faces.set(key, t);
  return t;
};

export type BlockyProps = {
  position?: V3; turn?: number; scale?: number; face?: Face; shadow?: boolean;
  shirt?: string; pants?: string; skin?: string; hair?: string; hood?: boolean; style?: Hair; trim?: string;
  walk?: number; armL?: number; armR?: number; raiseL?: number; raiseR?: number; legL?: number; legR?: number;
  elbowL?: number; elbowR?: number; kneeL?: number; kneeR?: number; lean?: number; twist?: number;
  lie?: number; nod?: number; look?: number; tie?: boolean;
  /** Glowing eye colour: replaces the normal eyes with light. */
  glowEyes?: string; children?: React.ReactNode;
  /** Talking, blinking and eye direction (see Live). Leave out for a still face. */
  live?: Live; roll?: number;
  /** A grown-up build: longer legs, smaller head, plainer face. */
  adult?: boolean; beard?: string;
  /** Something in the right hand. */
  hold?: React.ReactNode;
  /** Off the ground: no contact shadow. */
  floating?: boolean;
};

/**
 * Angles are radians. arm/leg swing forward (positive), raise lifts an arm out to the side, elbow/knee bend the joint.
 * walk is a phase (undefined = standing). lie 0..1 tips the figure flat on its back, head away. lean tips the torso forward.
 */
export const Blocky: React.FC<BlockyProps> = ({
  position = [0, 0, 0], turn = 0, scale = 1, face = "happy", shadow = false,
  shirt = "#e5484d", pants = "#30407a", skin = "#f4c28f", hair = "#5a3522", hood = false, style = "crop", trim = "#ffffff",
  walk, armL = 0, armR = 0, raiseL = 0.08, raiseR = 0.08, legL = 0, legR = 0,
  elbowL = 0.12, elbowR = 0.12, kneeL = 0, kneeR = 0, lean = 0, twist = 0,
  lie = 0, nod = 0, look = 0, tie = false, glowEyes, floating = false, children, live, roll = 0, adult = false, beard, hold,
}) => {
  const mat = (color: string, rough = 0.66) =>
    shadow ? <meshBasicMaterial color={DARK} /> : <meshStandardMaterial color={color} roughness={rough} metalness={0} onBeforeCompile={edge} />;
  const block = (w: number, h: number, d: number, at: V3, color: string, r = 0.06, rotate?: V3) => (
    <mesh geometry={rounded(w, h, d, r)} position={at} rotation={rotate} castShadow receiveShadow={!shadow}>{mat(color)}</mesh>
  );
  const walking = walk !== undefined;
  const s = walking ? Math.sin(walk) : 0, co = walking ? Math.cos(walk) : 0;
  const bob = walking ? Math.abs(co) * 0.06 : 0;

  const arm = (x: number, fwd: number, out: number, bend: number, item?: React.ReactNode) => (
    <group position={[x, 1.55, 0]} rotation={[-fwd, 0, out]}>
      {block(0.28, 0.44, 0.3, [0, -0.17, 0], shirt, 0.065)}
      <group position={[0, -0.37, 0]} rotation={[-bend, 0, 0]}>
        {block(0.26, 0.3, 0.27, [0, -0.12, 0], shirt, 0.08)}
        {block(0.27, 0.07, 0.28, [0, -0.27, 0], trim, 0.02)}
        {block(0.23, 0.2, 0.25, [0, -0.39, 0], skin, 0.09)}
        {block(0.08, 0.12, 0.1, [x < 0 ? 0.12 : -0.12, -0.36, 0.08], skin, 0.035)}
        {item && <group position={[0, -0.42, 0.06]}>{item}</group>}
      </group>
    </group>
  );
  const leg = (x: number, fwd: number, bend: number) => (
    <group position={[x, 0.85, 0]} rotation={[-fwd, 0, 0]}>
      {block(0.34, 0.46, 0.36, [0, -0.2, 0], pants, 0.08)}
      <group position={[0, -0.42, 0]} rotation={[bend, 0, 0]}>
        {block(0.32, 0.34, 0.34, [0, -0.15, 0], pants, 0.07)}
        {block(0.36, 0.17, 0.46, [0, -0.345, 0.05], "#231d33", 0.07)}
        {block(0.37, 0.05, 0.47, [0, -0.405, 0.05], "#f1eef7", 0.02)}
      </group>
    </group>
  );

  return (
    <group position={position} rotation={[0, turn, 0]} scale={scale}>
      {!shadow && !floating && lie < 0.5 && (
        <mesh position={[0, -position[1] / scale + 0.008, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={Math.max(0.3, 1 - position[1] * 0.45)}>
          <planeGeometry args={[1.5, 1.15]} /><meshBasicMaterial map={contact()} transparent depthWrite={false} opacity={Math.max(0.15, 1 - position[1])} />
        </mesh>
      )}
      <group position={[0, bob + 0.2 * lie, 0]} rotation={[(-Math.PI / 2) * lie, 0, 0]}>
        <group scale={[1, adult ? 1.25 : 1, 1]}>
          {leg(-0.19, legL + s * 0.6, kneeL + (walking ? Math.max(0, -co) * 0.9 : 0))}
          {leg(0.19, legR - s * 0.6, kneeR + (walking ? Math.max(0, co) * 0.9 : 0))}
        </group>
        <group position={[0, adult ? 0.21 : 0, 0]}>
        <group position={[0, 0.85, 0]} rotation={[lean, twist, 0]}>
          <group position={[0, -0.85, 0]}>
            {block(0.74, 0.14, 0.42, [0, 0.9, 0], "#2a2238", 0.04)}
            {block(0.78, 0.7, 0.44, [0, 1.3, 0], shirt, 0.09)}
            {block(0.34, 0.07, 0.1, [0, 1.65, 0.18], trim, 0.03)}
            {!shadow && !tie && block(0.32, 0.18, 0.05, [0, 1.12, 0.215], shirt, 0.04)}
            {!shadow && hood && [-0.09, 0.09].map((x) => <React.Fragment key={x}>{block(0.028, 0.24, 0.03, [x, 1.49, 0.235], trim, 0.012)}</React.Fragment>)}
            {tie && (
              <mesh geometry={rounded(0.12, 0.46, 0.04, 0.02)} position={[0, 1.38, 0.235]}>
                {shadow ? <meshBasicMaterial color="#ff5a5f" /> : <meshStandardMaterial color="#e5484d" />}
              </mesh>
            )}
            {arm(-0.54, armL - s * 0.55, -raiseL, elbowL + (walking ? 0.25 + Math.max(0, -s) * 0.4 : 0))}
            {arm(0.54, armR + s * 0.55, raiseR, elbowR + (walking ? 0.25 + Math.max(0, s) * 0.4 : 0), hold)}
            <group position={[0, 1.99, 0]} rotation={[nod, look, roll]} scale={adult ? 0.84 : 1}>
              {beard && (<>{block(0.62, 0.2, 0.1, [0, -0.27, 0.3], beard, 0.07)}{block(0.3, 0.06, 0.06, [0, -0.085, 0.345], beard, 0.025)}</>)}
              {block(0.2, 0.12, 0.2, [0, -0.33, 0], skin, 0.04)}
              {block(0.74, 0.66, 0.64, [0, 0, 0], skin, 0.14)}
              {!hood && [-0.39, 0.39].map((x) => <React.Fragment key={x}>{block(0.1, 0.18, 0.14, [x, -0.04, -0.02], skin, 0.045)}</React.Fragment>)}
              <mesh position={[0, -0.015, 0.323]}>
                <planeGeometry args={[0.6, 0.6]} />
                <meshBasicMaterial map={faceTexture(face, shadow, undefined, live, adult)} transparent depthWrite={false} toneMapped={false} />
              </mesh>
              {glowEyes && [-0.11, 0.11].map((x) => (
                <mesh key={x} position={[x, 0.02, 0.335]} scale={[1, 1.15, 0.3]}>
                  <sphereGeometry args={[0.062, 16, 12]} />
                  <meshBasicMaterial color={new THREE.Color(glowEyes).multiplyScalar(4)} />
                </mesh>
              ))}
              {hood ? (
                <>
                  {block(0.86, 0.2, 0.76, [0, 0.34, -0.03], shirt, 0.09)}
                  {block(0.13, 0.66, 0.74, [-0.415, 0.02, -0.03], shirt, 0.06)}
                  {block(0.13, 0.66, 0.74, [0.415, 0.02, -0.03], shirt, 0.06)}
                  {block(0.84, 0.68, 0.14, [0, 0.01, -0.37], shirt, 0.07)}
                  {block(0.6, 0.13, 0.14, [0.03, 0.245, 0.31], hair, 0.05, [0, 0, -0.08])}
                </>
              ) : style !== "bald" ? (
                <>
                  {block(0.8, 0.2, 0.7, [0, 0.33, -0.01], hair, 0.09)}
                  {block(0.8, style === "long" ? 0.92 : 0.46, 0.16, [0, style === "long" ? -0.1 : 0.12, -0.31], hair, 0.07)}
                  {block(0.1, style === "long" ? 0.7 : 0.3, 0.4, [-0.375, style === "long" ? -0.02 : 0.17, -0.1], hair, 0.04)}
                  {block(0.1, style === "long" ? 0.7 : 0.3, 0.4, [0.375, style === "long" ? -0.02 : 0.17, -0.1], hair, 0.04)}
                  {block(0.42, 0.13, 0.12, [-0.15, 0.285, 0.31], hair, 0.05, [0, 0, 0.16])}
                  {block(0.3, 0.11, 0.12, [0.22, 0.3, 0.31], hair, 0.045, [0, 0, -0.2])}
                  {style === "spiky" && [-0.25, -0.08, 0.1, 0.27].map((x, i) => (
                    <mesh key={x} position={[x, 0.5 + (i % 2) * 0.05, -0.02 + (i % 2) * 0.1]} rotation={[0.2, 0, -x * 1.3]} castShadow>
                      <coneGeometry args={[0.13, 0.34, 4]} />{mat(hair)}
                    </mesh>
                  ))}
                  {style === "bun" && <mesh position={[0, 0.5, -0.2]} castShadow><sphereGeometry args={[0.2, 20, 16]} />{mat(hair)}</mesh>}
                </>
              ) : null}
            </group>
          </group>
        </group>
        </group>
        {children}
      </group>
    </group>
  );
};
