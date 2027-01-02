/** Cute-style Oddbrook figures: a big soft head, drawn eyes, layered locks of hair and simple clean clothes on blocks. */
import React, { useMemo } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import type { V3 } from "../CameraRig";

export type Mood = "smile" | "happy" | "sad" | "cold" | "shock" | "sing" | "angry" | "smirk" | "shut";
export type CutePose = {
  armL?: number; armR?: number; raiseL?: number; raiseR?: number; elbowL?: number; elbowR?: number;
  legL?: number; legR?: number; kneeL?: number; kneeR?: number; nod?: number; look?: number; roll?: number; lean?: number; twist?: number;
};
export type Style = {
  her?: boolean; skin: string; top: string; trim: string; inner: string; pants: string; shoe: string; sole: string;
  hair: "kira" | "milo" | "short" | "slick" | "spiky" | "long" | "bob" | "bun" | "bald"; root: string; tip: string;
  outfit: "cardigan" | "hoodie" | "suit"; tie?: string; beard?: string; hat?: string; scarf?: string; coat?: string; shades?: boolean; size?: number; kid?: boolean;
  /** No painted lips or lashes, and two round puffs of hair: a teenage girl at home. */
  teen?: boolean; puffs?: string;
};
const man = (o: Partial<Style>): Style => ({ skin: "#b97c5c", top: "#4f6d8a", trim: "#3f5870", inner: "#f2eee8", pants: "#39445f", shoe: "#d9d3cc", sole: "#2a2a36", hair: "short", root: "#140c0e", tip: "#3a2422", outfit: "hoodie", ...o });
const woman = (o: Partial<Style>): Style => ({ her: true, skin: "#c28461", top: "#6fae9a", trim: "#559482", inner: "#fbf8fd", pants: "#efe4d6", shoe: "#8a5a72", sole: "#4c2f42", hair: "long", root: "#1c1012", tip: "#5a2e2a", outfit: "cardigan", ...o });
export const STYLES = {
  kira: woman({ skin: "#d69a78", top: "#b9a3e8", trim: "#9c84d4", hair: "kira" }),
  milo: man({ skin: "#c28461", top: "#d63a3f", trim: "#b42c33", hair: "milo", size: 1 }),
  president: man({ skin: "#9a6448", outfit: "suit", top: "#f4f0e8", trim: "#d8c9a6", inner: "#23273a", tie: "#2f8fe8", pants: "#f4f0e8", shoe: "#23202a", hair: "slick", root: "#8d8894", tip: "#d9d6de", size: 1.08 }),
  mc: man({ skin: "#b0735a", outfit: "suit", top: "#e0a23c", trim: "#b87f24", inner: "#2a2038", tie: "#ff5d8f", pants: "#2a2038", hair: "slick", root: "#1a1012", tip: "#4a2a20", size: 1.03 }),
  spender: man({ skin: "#c98d6e", outfit: "suit", top: "#2f7f5e", trim: "#226246", inner: "#101018", tie: "#ffd45e", pants: "#1b1b26", shoe: "#e8c873", hair: "short", shades: true, size: 1.08 }),
  goon1: man({ skin: "#8d5a3b", top: "#4a4a55", trim: "#35353f", pants: "#25252e", hair: "spiky", beard: "#241612", size: 1.06 }),
  goon2: man({ skin: "#c28461", top: "#5d6b3a", trim: "#47522c", pants: "#2e2a26", hair: "bald", beard: "#3a2a20", size: 1.1 }),
  goon3: man({ skin: "#6b4229", top: "#6a3f6e", trim: "#52305a", pants: "#22242e", hair: "short" }),
  beggar: man({ skin: "#a8745a", top: "#6e6254", trim: "#554b40", pants: "#3c3630", shoe: "#4a4038", hair: "spiky", root: "#57525c", tip: "#a7a2ac", beard: "#8d8894", size: 0.98 }),
  woman: woman({ skin: "#b0735a", top: "#8a3f4e", trim: "#6b2f3c", hair: "bob", root: "#140c0e", tip: "#7a1f34", pants: "#2e2a34", size: 1.02 }),
  bianca: woman({ skin: "#e0a883", top: "#e8b33c", trim: "#c4932a", hair: "long", root: "#6a3c14", tip: "#e8c070", pants: "#2e2a34" }),
  jade: woman({ skin: "#8d5a3b", top: "#2f8a68", trim: "#236b50", hair: "bob", root: "#100a0c", tip: "#2a1a20", pants: "#f0ebe2" }),
  lena: woman({ skin: "#c98d6e", top: "#8fbce8", trim: "#6f9ccc", hair: "bun", root: "#3a1c10", tip: "#8a4a24", pants: "#f4efe6" }),
  girl: woman({ skin: "#b97c5c", top: "#f2c94c", trim: "#d4ac34", hair: "bob", root: "#1c1012", tip: "#5a3020", pants: "#6a7a9a", shoe: "#c2485a", size: 0.6, kid: true }),
  // the ones he erased before he met her
  thug1: man({ skin: "#8d5a3b", top: "#33506b", trim: "#27405a", pants: "#22242e", hair: "spiky", size: 1.05 }),
  thug2: man({ skin: "#d69a78", top: "#7a3a2a", trim: "#602c20", pants: "#2e2a26", hair: "slick", root: "#2a1a10", tip: "#6a4020", size: 1.08 }),
  thug3: man({ skin: "#6b4229", top: "#46603a", trim: "#364c2c", pants: "#25252e", hair: "bald", beard: "#1c1012" }),
  // The Last Ten Seconds: a seller of sparklers, and three years' champion
  kobi: man({ skin: "#a8704e", top: "#4d6b5c", trim: "#3a5346", pants: "#3a3550", shoe: "#8a6a4a", hair: "short", root: "#1a0e0a", tip: "#6a3c22", hat: "#c2703a", scarf: "#e4c98f", size: 0.98 }),
  rook: man({ skin: "#c98d6e", top: "#241a26", trim: "#b3261e", inner: "#f0e6da", pants: "#17131c", shoe: "#b3261e", sole: "#f0e6da", hair: "spiky", root: "#150a0c", tip: "#ff4a22", coat: "#1c1420", size: 1.11 }),
  // Wrong Number: a girl of fifteen in a big sleep hoodie, and her mum back from a late shift
  efua: woman({ skin: "#8a5234", outfit: "hoodie", top: "#8e7fc0", trim: "#6f61a0", pants: "#4a5a78", shoe: "#ece6dc", sole: "#cfc6ba", hair: "bun", root: "#120b0c", tip: "#3a2018", teen: true, puffs: "#f2c14e", size: 0.92 }),
  mum: woman({ skin: "#7c482e", top: "#2f6f78", trim: "#235860", inner: "#e8eef0", pants: "#233a48", shoe: "#2a2a34", sole: "#14141c", hair: "bob", root: "#100a0c", tip: "#3a201c", size: 1.03 }),
  elder: woman({ skin: "#8d5a3b", top: "#7d6a86", trim: "#64546e", inner: "#d9cfc4", pants: "#5a4c52", shoe: "#4a3c42", hair: "bun", root: "#8d8894", tip: "#e4dfe8", size: 0.94 }),
  fan1: woman({ skin: "#8d5a3b", hair: "bun" }),
  fan2: man({ skin: "#d69a78", top: "#3f8fb0", trim: "#31728c", hair: "milo", root: "#4a2c14", tip: "#9a6a34" }),
  fan3: woman({ skin: "#6b4229", top: "#e07a5f", trim: "#c0614a", hair: "bob", pants: "#39445f" }),
  fan4: man({ skin: "#8d5a3b", top: "#e8b33c", trim: "#c4932a", hair: "spiky" }),
  fan5: woman({ skin: "#e0a883", top: "#d86a92", trim: "#b85278", hair: "long", root: "#5a3418", tip: "#c9904a" }),
  fan6: man({ skin: "#6b4229", top: "#7a62b8", trim: "#5f4a96", hair: "short" }),
  fan7: woman({ skin: "#c28461", top: "#4f7ad0", trim: "#3c60aa", hair: "bun", root: "#3a1c10", tip: "#7a3b1d" }),
  fan8: man({ skin: "#b0735a", top: "#2f8a68", trim: "#236b50", hair: "slick" }),
} satisfies Record<string, Style>;
export type Who = keyof typeof STYLES;
export type Mouth = { shape: "a" | "o" | "e" | "m"; open: number };

/* ---------- head: a soft squared ball ---------- */
const HEAD = { a: 0.405, b: 0.425, c: 0.36, n: 2.8 };
const sq = (v: number, n: number) => Math.pow(Math.abs(v), n);
/** Narrows the chin a little. */
const jaw = (y: number) => 1 - 0.2 * sq(Math.min(0, y) / HEAD.b, 2);
/** A point on the head in a given direction, `k` times its size. */
const onHead = (x: number, y: number, z: number, k = 1) => {
  const { a, b, c, n } = HEAD;
  const t = k / Math.pow(sq(x / a, n) + sq(y / b, n) + sq(z / c, n), 1 / n);
  return new THREE.Vector3(x * t * jaw(y * t / k), y * t, z * t);
};
/** Part of the head's surface, by angle round the upright axis (0 = front) and angle down from the top. */
const shell = (k: number, phi0: number, phiLen: number, th0: number, thLen: number) => {
  const g = new THREE.SphereGeometry(1, 72, 48, Math.PI / 2 + phi0, phiLen, th0, thLen);
  const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const v = onHead(p.getX(i), p.getY(i), p.getZ(i), k);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return g;
};
/** The front of the head laid flat for the drawn face, so the eyes don't stretch. */
const FACE = 0.8;
const faceGeometry = () => {
  const g = new THREE.PlaneGeometry(FACE, FACE, 64, 64);
  const p = g.attributes.position as THREE.BufferAttribute;
  const { a, b, c, n } = HEAD;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), wide = x / jaw(y);
    const rest = Math.max(0.02, 1 - sq(wide / a, n) - sq(y / b, n));
    p.setXYZ(i, x, y, c * Math.pow(rest, 1 / n) + 0.006);
  }
  g.computeVertexNormals();
  return g;
};

/* ---------- face ---------- */
const faces = new Map<string, THREE.Texture>();
const face = (who: Who, mood: Mood, mouth?: Mouth, lid = 0) => {
  const st: Style = STYLES[who];
  const her = !!st.her && !st.kid && !st.teen; // a child gets no lashes and no painted lips
  const key = `${her}|${st.kid}|${st.teen}|${mood}|${mouth ? mouth.shape + mouth.open : ""}|${lid}|${st.shades}|${st.beard}`;
  const hit = faces.get(key);
  if (hit) return hit;
  const S = 1024, c = document.createElement("canvas");
  c.width = c.height = S;
  const g = c.getContext("2d")!;
  g.lineCap = "round"; g.lineJoin = "round";
  const ink = "#2a141c";
  const curve = (w: number, color: string, x1: number, y1: number, cx: number, cy: number, x2: number, y2: number) => {
    g.strokeStyle = color; g.lineWidth = w; g.beginPath(); g.moveTo(x1, y1); g.quadraticCurveTo(cx, cy, x2, y2); g.stroke();
  };
  const oval = (x: number, y: number, rx: number, ry: number, color: string | CanvasGradient) => {
    g.fillStyle = color; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); g.fill();
  };
  // blush
  for (const x of [240, 784]) {
    const rose = g.createRadialGradient(x, 680, 4, x, 680, 92);
    const strong = mood === "happy" || mood === "sing" || mood === "shock" ? 0.3 : mood === "cold" ? 0.06 : her ? 0.22 : 0.08;
    rose.addColorStop(0, `rgba(226,72,92,${strong})`); rose.addColorStop(1, "rgba(226,72,92,0)");
    oval(x, 680, 92, 58, rose);
  }
  const Y = 545, rx = her ? 90 : 80;
  for (const [x, side] of [[318, -1], [706, 1]] as const) {
    if (lid > 1 || mood === "shut") curve(her ? 30 : 24, ink, x - rx, Y - 4, x, Y + 26, x + rx, Y - 4);
    else if (mood === "happy" || mood === "sing") {
      curve(30, ink, x - rx, Y + 24, x, Y - 80, x + rx, Y + 24);
      if (her) curve(16, ink, x + side * (rx - 8), Y + 8, x + side * (rx + 22), Y - 4, x + side * (rx + 40), Y - 30);
    } else {
      const ry = (lid ? 0.55 : 1) * (mood === "shock" ? 90 : mood === "smirk" ? 40 : mood === "cold" || mood === "angry" ? 48 : her || st.kid ? 80 : 62);
      const top = Y - ry;
      g.save();
      g.beginPath(); g.ellipse(x, Y, rx, ry, 0, 0, Math.PI * 2); g.fillStyle = "#fffaf6"; g.fill(); g.clip();
      const iris = g.createLinearGradient(0, Y - ry, 0, Y + ry);
      const [dark, mid, light] = her ? ["#2b0f18", "#8a3b34", "#f0a45c"] : ["#140d10", "#4a2a20", "#b9793f"];
      iris.addColorStop(0, dark); iris.addColorStop(0.55, mid); iris.addColorStop(1, light);
      const ir = mood === "shock" ? 0.55 : 0.84;
      oval(x, Y + 6, rx * ir, Math.min(ry * 1.25, 100) * ir, iris);
      oval(x, Y + 4, rx * 0.34 * ir, ry * 0.46 * ir, "#160a10");
      if (mood !== "cold" && mood !== "smirk") {
        oval(x - 24, Y - ry * 0.3, 19, 20, "#ffffff");
        oval(x + 26, Y + ry * 0.34, 9, 10, "#ffffff");
        if (her) oval(x + 40, Y - ry * 0.12, 7, 7, "#ffffff");
      }
      if (mood === "cold") oval(x, Y - ry, rx * 1.2, ry * 0.55, "rgba(30,10,30,.45)");
      g.restore();
      // the heavy upper lid does most of the work
      const slant = mood === "angry" || mood === "smirk" ? 30 * side : mood === "sad" ? -24 * side : 0;
      curve(her ? 38 : 30, ink, x - rx - 4, Y - ry * 0.34 - slant, x, top - 34, x + rx + 4, Y - ry * 0.34 + slant);
      if (her) {
        curve(17, ink, x + side * (rx - 10), Y - ry * 0.5, x + side * (rx + 26), Y - ry * 0.6, x + side * (rx + 46), Y - ry * 0.86);
        curve(13, ink, x + side * (rx + 2), Y - ry * 0.28, x + side * (rx + 26), Y - ry * 0.3, x + side * (rx + 44), Y - ry * 0.46);
      }
      curve(8, "rgba(60,20,28,.55)", x - rx * 0.6, Y + ry - 6, x, Y + ry + 14, x + rx * 0.6, Y + ry - 6);
      if (mood === "sad") oval(x + side * 44, Y + ry + 10, 17, 26, "rgba(170,220,255,.95)");
    }
    // brows
    const inner = x - side * 82, outer = x + side * 92;
    const by = mood === "shock" ? 340 : mood === "happy" || mood === "sing" ? 385 : 395;
    const tilt = mood === "angry" || mood === "smirk" ? 48 : mood === "sad" ? -40 : mood === "cold" ? 12 : 0;
    curve(her ? 15 : 24, "#3a1f1c", inner, by + tilt, x, by - 30, outer, by + 8 - tilt * 0.3);
  }
  // nose: just a shadow tick
  curve(8, "rgba(90,30,20,.35)", 505, 668, 514, 680, 528, 672);
  const M = 772;
  if (st.beard) { g.strokeStyle = st.beard; g.lineWidth = 56; g.beginPath(); g.moveTo(350, 780); g.quadraticCurveTo(360, 900, 512, 915); g.quadraticCurveTo(664, 900, 674, 780); g.stroke(); curve(22, st.beard, 440, 742, 512, 720, 584, 742); }
  if (mouth && mouth.open > 0 && mouth.shape !== "m") {
    const w = mouth.shape === "o" ? 30 : mouth.shape === "e" ? 58 : 48, h = 10 + mouth.open * 16;
    oval(512, M + 10, w, h, "#4a1224");
    if (mouth.open > 1) oval(512, M + 10 + h * 0.5, w * 0.6, h * 0.35, "#f06f80");
    g.strokeStyle = her ? "#b4485c" : "#6e2432"; g.lineWidth = her ? 11 : 8; g.beginPath(); g.ellipse(512, M + 10, w, h, 0, 0, Math.PI * 2); g.stroke();
  } else if (mood === "smirk") {
    g.beginPath(); g.moveTo(400, M - 34); g.quadraticCurveTo(512, M + 16, 640, M - 52); g.quadraticCurveTo(600, M + 66, 505, M + 62); g.quadraticCurveTo(430, M + 56, 400, M - 34);
    g.fillStyle = "#3a0c18"; g.fill(); g.save(); g.clip(); oval(512, M - 6, 120, 18, "#fbf4ee"); g.restore();
    g.strokeStyle = "#3a0c18"; g.lineWidth = 9; g.stroke();
  } else if (mood === "sing" || mood === "happy" || mood === "shock") {
    const w = mood === "shock" ? 34 : mood === "sing" ? 50 : 72, h = mood === "shock" ? 52 : mood === "sing" ? 66 : 64;
    g.beginPath();
    if (mood === "happy") { g.moveTo(512 - w, M - 14); g.quadraticCurveTo(512, M + 2, 512 + w, M - 14); g.quadraticCurveTo(512 + w * 0.7, M + h, 512, M + h); g.quadraticCurveTo(512 - w * 0.7, M + h, 512 - w, M - 14); }
    else g.ellipse(512, M + 14, w, h, 0, 0, Math.PI * 2);
    g.fillStyle = "#4a1224"; g.fill(); g.save(); g.clip(); oval(512, M + h + 6, w * 0.8, h * 0.5, "#f06f80"); g.restore();
    g.strokeStyle = "#7a2238"; g.lineWidth = 9; g.stroke();
  } else if (mood === "cold") curve(14, "#6e2432", 474, M + 8, 512, M + 4, 550, M + 10);
  else if (mood === "sad" || mood === "angry") curve(16, "#6e2432", 460, M + 34, 512, M - 14, 564, M + 34);
  else if (her) {
    g.beginPath(); g.moveTo(452, M - 6); g.quadraticCurveTo(486, M - 14, 512, M); g.quadraticCurveTo(538, M - 14, 572, M - 6);
    g.quadraticCurveTo(544, M + 46, 512, M + 46); g.quadraticCurveTo(480, M + 46, 452, M - 6); g.fillStyle = "#b4485c"; g.fill();
    curve(7, "#6e2432", 454, M - 5, 512, M + 22, 570, M - 5);
  } else curve(16, "#6e2432", 456, M, 512, M + 30, 568, M - 4);
  if (st.shades) {
    for (const x of [318, 706]) { g.fillStyle = "#14101a"; g.beginPath(); g.roundRect(x - 120, Y - 72, 240, 135, 48); g.fill(); curve(14, "rgba(255,255,255,.4)", x - 70, Y - 40, x - 40, Y - 54, x - 5, Y - 46); }
    curve(20, "#14101a", 430, Y - 45, 512, Y - 70, 594, Y - 45);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  faces.set(key, t);
  return t;
};

/* ---------- materials and simple shapes ---------- */
const Mat: React.FC<{ c?: string; rough?: number; metal?: number; vertex?: boolean; glow?: number }> = ({ c = "#ffffff", rough = 0.7, metal = 0, vertex, glow = 0 }) =>
  <meshStandardMaterial color={c} roughness={rough} metalness={metal} vertexColors={vertex} emissive={c} emissiveIntensity={vertex ? 0 : glow} side={THREE.DoubleSide} />;

const boxes = new Map<string, THREE.BufferGeometry>();
/** A rounded block, optionally wider at one end. */
const block = (w: number, h: number, d: number, r: number, topW = w, topD = d) => {
  const key = [w, h, d, r, topW, topD].join();
  let g = boxes.get(key);
  if (g) return g;
  g = new RoundedBoxGeometry(1, h, 1, 6, Math.min(r, h / 2.02, 0.45));
  const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const t = p.getY(i) / h + 0.5;
    const sw = w + (topW - w) * t, sd = d + (topD - d) * t;
    // keep the corners round after stretching a unit box
    p.setX(i, p.getX(i) * sw); p.setZ(i, p.getZ(i) * sd);
  }
  g.computeVertexNormals();
  boxes.set(key, g);
  return g;
};
const B: React.FC<{ s: [number, number, number]; at: V3; c: string; r?: number; top?: [number, number]; rot?: V3; rough?: number; metal?: number; glow?: number }> =
  ({ s, at, c, r = 0.07, top, rot, rough, metal, glow }) => (
    <mesh geometry={block(s[0], s[1], s[2], r, top?.[0], top?.[1])} position={at} rotation={rot} castShadow receiveShadow><Mat c={c} rough={rough} metal={metal} glow={glow} /></mesh>
  );
const Ball: React.FC<{ r: number; at: V3; c: string; s?: V3 }> = ({ r, at, c, s }) =>
  <mesh position={at} scale={s} castShadow><sphereGeometry args={[r, 24, 18]} /><Mat c={c} /></mesh>;

/* ---------- hair ---------- */
/** One flat, tapering lock along some points, shaded from root to tip, lying against the head. */
const lockCache = new Map<string, THREE.BufferGeometry>();
const Lock: React.FC<{ p: V3[]; w: number; t?: number; from: string; to: string; blunt?: number }> = ({ p, w, t = w * 0.34, from, to, blunt = 0 }) => {
  const g = useMemo(() => {
    const cached = [p, w, t, from, to, blunt].join();
    const had = lockCache.get(cached);
    if (had) return had;
    const curve = new THREE.CatmullRomCurve3(p.map((v) => new THREE.Vector3(...v)), false, "catmullrom", 0.5);
    const seg = 40, sides = 14;
    const pos: number[] = [], col: number[] = [], idx: number[] = [];
    const a = new THREE.Color(from), b = new THREE.Color(to), shade = new THREE.Color();
    for (let i = 0; i <= seg; i++) {
      const u = i / seg, at = curve.getPointAt(u), tan = curve.getTangentAt(u);
      const out = at.clone().setY(at.y * 0.4).normalize();
      out.addScaledVector(tan, -out.dot(tan)).normalize();
      const across = new THREE.Vector3().crossVectors(tan, out).normalize();
      const wide = Math.max(blunt, Math.sin(Math.PI * (0.16 + 0.84 * u))) * (u > 0.985 ? 0.2 : 1);
      shade.copy(a).lerp(b, Math.pow(u, 1.5));
      for (let j = 0; j <= sides; j++) {
        const q = (j / sides) * Math.PI * 2;
        const v = at.clone().addScaledVector(across, Math.cos(q) * w * 0.5 * wide).addScaledVector(out, Math.sin(q) * t * 0.5 * wide);
        pos.push(v.x, v.y, v.z); col.push(shade.r, shade.g, shade.b);
      }
    }
    for (let i = 0; i < seg; i++) for (let j = 0; j < sides; j++) {
      const n = i * (sides + 1) + j, m = n + sides + 1;
      idx.push(n, m, n + 1, n + 1, m, m + 1);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    lockCache.set(cached, geo);
    return geo;
  }, []);
  return <mesh geometry={g} castShadow><Mat vertex rough={0.42} /></mesh>;
};

/** A point just above the scalp, at an angle round the head (0 = front) and a height (-1..1). */
const scalp = (deg: number, up: number, k = 1.12): V3 => {
  const q = (deg * Math.PI) / 180, flat = Math.sqrt(1 - up * up);
  return onHead(Math.sin(q) * flat * HEAD.a, up * HEAD.b, Math.cos(q) * flat * HEAD.c, k).toArray() as V3;
};

const Cap: React.FC<{ c: string; low: number }> = ({ c, low }) => {
  const g = useMemo(() => ({ crown: shell(1.075, 0, Math.PI * 2, 0, 0.78), back: shell(1.065, 1.2, Math.PI * 2 - 2.4, 0.5, low) }), [low]);
  return <>{[g.crown, g.back].map((geo, i) => <mesh key={i} geometry={geo} castShadow><Mat c={c} rough={0.45} /></mesh>)}</>;
};

const KiraHair: React.FC = () => {
  const root = "#2a1016", tip = "#a8424e", ribbon = "#ff8fb0";
  return (
    <>
      <Cap c="#35141c" low={1.9} />
      {/* curtain fringe from a parting a little to one side */}
      {[[-2, -16, 0.24, 0.23], [-10, -34, 0.16, 0.26], [-22, -52, 0.08, 0.24], [-36, -74, -0.04, 0.2], [6, 4, 0.3, 0.2], [14, 24, 0.2, 0.25], [22, 44, 0.14, 0.26], [30, 64, 0.04, 0.22], [36, 82, -0.04, 0.18]].map(([a, b, up, w], i) => (
        <Lock key={i} p={[scalp(8, 0.985, 1.09), scalp((a + 8) / 2 + (b < 0 ? -6 : 6), 0.82, 1.17), scalp(a + (b - a) * 0.5, up + 0.3, 1.17), scalp(b, up, 1.12)]} w={w} from={root} to="#7a2c3a" />
      ))}
      {/* the long face-framing strands */}
      {[-1, 1].map((s) => (
        <React.Fragment key={s}>
          <Lock p={[scalp(40 * s, 0.8), scalp(66 * s, 0.2, 1.17), [0.42 * s, -0.32, 0.22], [0.38 * s, -0.62, 0.27], [0.44 * s, -0.84, 0.2]]} w={0.23} t={0.09} from={root} to={tip} />
          <Lock p={[scalp(55 * s, 0.85), scalp(86 * s, 0.25, 1.2), [0.54 * s, -0.36, 0.02], [0.47 * s, -0.78, 0.1], [0.6 * s, -1.02, 0.02]]} w={0.36} t={0.12} from={root} to={tip} />
        </React.Fragment>
      ))}
      {/* the fall down the back, ends flicking out */}
      {[-150, -125, -100, 100, 125, 150, 180, -168, 168].map((a, i) => {
        const x = Math.sin((a * Math.PI) / 180), z = Math.cos((a * Math.PI) / 180), flick = i % 2 ? 0.08 : -0.02;
        return <Lock key={a} p={[scalp(a, 0.82), scalp(a, 0.15, 1.18), [x * 0.52, -0.42, z * 0.4 - 0.04], [x * (0.46 + flick), -0.86, z * 0.38 - 0.06], [x * (0.6 + flick), -1.14 - (i % 3) * 0.06, z * 0.42 - 0.04]]} w={0.44} t={0.13} from={root} to={tip} />;
      })}
      {/* one soft stray and the shine */}
      <Lock p={[scalp(6, 0.99, 1.08), [0.01, 0.49, 0.06], [0.07, 0.51, 0.11], [0.11, 0.47, 0.16]]} w={0.035} from={tip} to={tip} />
      {[[-46, -16], [20, 58]].map(([a, b]) => <Lock key={a} p={[scalp(a, 0.72, 1.215), scalp((a + b) / 2, 0.77, 1.225), scalp(b, 0.7, 1.215)]} w={0.035} t={0.01} from="#e8848c" to="#e8848c" />)}
      {/* ribbon and star clip */}
      <group position={scalp(-62, 0.62, 1.18)} rotation={[0, -1.0, 0.35]} scale={0.6}>
        {[-1, 1].map((s) => <B key={s} s={[0.17, 0.12, 0.055]} at={[0.09 * s, 0, 0]} c={ribbon} r={0.05} rot={[0, 0, 0.3 * s]} />)}
        {[-1, 1].map((s) => <B key={s} s={[0.055, 0.17, 0.03]} at={[0.04 * s, -0.11, -0.01]} c={ribbon} r={0.02} rot={[0, 0, 0.35 * s]} />)}
        <Ball r={0.045} at={[0, 0, 0.02]} c="#ffb7cb" />
      </group>
      <group position={scalp(50, 0.52, 1.24)} rotation={[0, 0.85, 0.2]} scale={0.65}>
        {[0, 1, 2, 3, 4].map((i) => (
          <mesh key={i} rotation={[0, 0, (i * Math.PI * 2) / 5]}><coneGeometry args={[0.028, 0.13, 8]} /><Mat c="#ffd45e" rough={0.25} metal={0.5} glow={0.35} /></mesh>
        ))}
      </group>
    </>
  );
};

const MiloHair: React.FC = () => {
  const root = "#140c0e", tip = "#4a2b2a";
  return (
    <>
      <Cap c="#1a0f11" low={1.75} />
      {/* shaggy fringe, falling to one side */}
      {[[-60, -74, 0.06, 0.15], [-40, -48, 0.3, 0.17], [-18, -28, 0.24, 0.19], [2, -8, 0.33, 0.2], [20, 8, 0.2, 0.17], [34, 40, 0.38, 0.17], [56, 66, 0.22, 0.16]].map(([a, b, up, w], i) => (
        <Lock key={i} p={[scalp(a + 16, 0.95, 1.1), scalp(a + 8, 0.76, 1.2), scalp((a + b) / 2, up + 0.22, 1.19), scalp(b - 6, up, 1.13)]} w={w} t={0.08} from={root} to={tip} />
      ))}
      {/* tufts all round, a few sticking up */}
      {Array.from({ length: 13 }, (_, i) => {
        const a = 70 + i * 18.4;
        return <Lock key={i} p={[scalp(a - 20, 0.93, 1.08), scalp(a - 6, 0.6, 1.22), scalp(a, 0.14, 1.17), scalp(a + 8, -0.2 - (i % 3) * 0.08, 1.14)]} w={0.21} t={0.09} from={root} to={tip} />;
      })}
      {[[-30, -70], [40, 80], [110, 150], [-120, -160], [0, 30]].map(([a, b], i) => (
        <Lock key={i} p={[scalp(a, 0.96, 1.08), scalp((a + b) / 2, 0.9, 1.28), scalp(b, 0.72, 1.36)]} w={0.15} t={0.07} from={root} to={tip} />
      ))}
      <Lock p={[scalp(0, 0.99, 1.08), [-0.02, 0.57, 0], [0.1, 0.62, 0.04], [0.18, 0.55, 0.08]]} w={0.08} from={tip} to={tip} />
    </>
  );
};

const OtherHair: React.FC<{ st: Style }> = ({ st }) => {
  const { hair, root, tip } = st;
  if (hair === "bald") return null;
  const fringe = (list: number[][], w = 0.19) => list.map(([a, b, up], i) => (
    <Lock key={i} p={[scalp(a + 10, 0.95, 1.08), scalp(a + 4, 0.8, 1.17), scalp((a + b) / 2, up + 0.2, 1.17), scalp(b, up, 1.12)]} w={w} t={0.08} from={root} to={tip} />
  ));
  const sides = (low: number, w: number, end: number) => [-160, -130, -100, -74, 74, 100, 130, 160, 180].map((a) => {
    const x = Math.sin((a * Math.PI) / 180), z = Math.cos((a * Math.PI) / 180);
    return <Lock key={a} p={[scalp(a, 0.85), scalp(a, 0.2, 1.16), [x * 0.48, low, z * 0.4 - 0.03], [x * 0.5, end, z * 0.42 - 0.03]]} w={w} t={0.11} from={root} to={tip} />;
  });
  return (
    <>
      <Cap c={root} low={hair === "long" || hair === "bob" ? 1.9 : 1.6} />
      {hair === "short" && fringe([[-50, -66, 0.46], [-22, -36, 0.42], [4, -8, 0.44], [28, 20, 0.42], [52, 56, 0.46]])}
      {hair === "slick" && [-52, -30, -8, 14, 36, 56].map((a) => <Lock key={a} p={[scalp(a, 0.68, 1.08), scalp(a + 22, 0.93, 1.2), scalp(a + 70, 0.92, 1.18), scalp(a + 120, 0.7, 1.1)]} w={0.2} t={0.09} from={root} to={tip} />)}
      {hair === "spiky" && st.coat && Array.from({ length: 12 }, (_, i) => <Lock key={`r${i}`} p={[scalp(i * 30 + 15, 0.62, 1.07), scalp(i * 30 + 28, 0.72, 1.24), scalp(i * 30 + 40, 0.6, 1.42)]} w={0.2} t={0.1} from={root} to={tip} />)}
      {hair === "spiky" && Array.from({ length: 11 }, (_, i) => <Lock key={i} p={[scalp(i * 33, 0.86, 1.05), scalp(i * 33 + 12, 0.95, 1.3), scalp(i * 33 + 20, 0.82, 1.55)]} w={0.17} t={0.09} from={root} to={tip} />)}
      {(hair === "long" || hair === "bob" || hair === "bun") && fringe([[-4, -30, 0.22], [-18, -58, 0.04], [6, 16, 0.3], [18, 44, 0.16], [30, 70, 0]], 0.22)}
      {hair === "long" && sides(-0.45, 0.36, -1.0)}
      {hair === "bob" && sides(-0.22, 0.34, -0.42)}
      {hair === "bun" && <><mesh position={[0, 0.5, -0.14]}><sphereGeometry args={[0.19, 24, 18]} /><Mat c={root} rough={0.45} /></mesh><mesh position={[0, 0.39, -0.11]} rotation={[1.25, 0, 0]}><torusGeometry args={[0.12, 0.028, 10, 32]} /><Mat c="#ffd45e" rough={0.3} metal={0.7} /></mesh></>}
    </>
  );
};

/** What shows under a knitted hat: the back of the head and two short side locks. */
const UnderHat: React.FC<{ st: Style }> = ({ st }) => (
  <>
    <Cap c={st.root} low={1.6} />
    {[-1, 1].map((s) => <Lock key={s} p={[scalp(52 * s, 0.62, 1.1), scalp(70 * s, 0.28, 1.14), scalp(74 * s, -0.06, 1.12)]} w={0.14} t={0.06} from={st.root} to={st.tip} />)}
    <Lock p={[scalp(-22, 0.62, 1.12), scalp(-6, 0.46, 1.19), scalp(16, 0.34, 1.15)]} w={0.14} t={0.05} from={st.root} to={st.tip} />
  </>
);

/** Hair drawn back tight into two puffs, with a few soft curls left at the front. */
const TeenHair: React.FC<{ st: Style }> = ({ st }) => (
  <>
    <Cap c={st.root} low={1.7} />
    {[-1, 1].map((s) => <Lock key={s} p={[scalp(30 * s, 0.72, 1.1), scalp(52 * s, 0.4, 1.17), scalp(57 * s, 0.08, 1.15), scalp(50 * s, -0.12, 1.16)]} w={0.07} t={0.04} from={st.root} to={st.tip} />)}
    <Lock p={[scalp(-6, 0.8, 1.1), scalp(12, 0.62, 1.18), scalp(30, 0.5, 1.15), scalp(34, 0.36, 1.17)]} w={0.08} t={0.04} from={st.root} to={st.tip} />
  </>
);
/** One round, springy puff: a ball of small curls tied at the root. */
const Puff: React.FC<{ at: V3; c: string; band: string; side: number }> = ({ at, c, band, side }) => (
  <group position={at}>
    <mesh position={[0.04 * side, 0.08, 0]} castShadow><sphereGeometry args={[0.18, 28, 20]} /><Mat c={c} rough={0.95} /></mesh>
    {Array.from({ length: 46 }, (_, i) => {
      const y = 1 - (2 * (i + 0.5)) / 46, r = Math.sqrt(1 - y * y), a = i * 2.399;
      return <mesh key={i} position={[0.04 * side + Math.cos(a) * r * 0.165, 0.08 + y * 0.165, Math.sin(a) * r * 0.165]} castShadow><sphereGeometry args={[0.058, 10, 8]} /><Mat c={c} rough={0.95} /></mesh>;
    })}
    <mesh position={[-0.02 * side, -0.06, 0]} rotation={[Math.PI / 2, 0.6 * side, 0]}><torusGeometry args={[0.09, 0.028, 10, 24]} /><Mat c={band} rough={0.6} /></mesh>
  </group>
);

/* ---------- body ---------- */
export const Cute: React.FC<{ who: Who; mood?: Mood; pose?: CutePose; position?: V3; turn?: number; scale?: number; holdR?: React.ReactNode; holdL?: React.ReactNode; mouth?: Mouth; lid?: number; eye?: { side: -1 | 0 | 1; color: string; power: number }; grounded?: boolean }> =
  ({ who, mood = "smile", pose = {}, position = [0, 0, 0], turn = 0, scale = 1, holdR, holdL, mouth, lid, eye, grounded }) => {
    const { armL = 0, armR = 0, raiseL = 0.14, raiseR = 0.14, elbowL = 0.16, elbowR = 0.16, legL = 0, legR = 0, kneeL = 0, kneeR = 0, nod = 0, look = 0, roll = 0, lean = 0, twist = 0 } = pose;
    const st: Style = STYLES[who];
    const her = !!st.her, skin = st.skin;
    const geo = useMemo(() => ({ skull: shell(1, 0, Math.PI * 2, 0, Math.PI), face: faceGeometry(), beanie: shell(1.2, 0, Math.PI * 2, 0, 0.98) }), []);
    const { top, trim, pants } = st;
    const size = scale * (st.size ?? 1);

    const hip = her ? 1.2 : 1.28;
    // keeps the lower foot on the floor however the knees are bent
    const reach = (fwd: number, bend: number) => 0.56 * Math.cos(fwd) + 0.65 * Math.cos(fwd - bend);
    const drop = grounded ? Math.max(0, 1.21 - Math.max(reach(legL, kneeL), reach(legR, kneeR))) : 0;
    const leg = (s: -1 | 1, fwd: number, bend: number) => (
      <group position={[s * (her ? 0.12 : 0.15), hip, 0]} rotation={[-fwd, 0, 0]}>
        {her ? <B s={[0.205, 0.6, 0.23]} at={[0, -0.28, 0]} c={pants} top={[0.235, 0.26]} /> : <B s={[0.245, 0.62, 0.265]} at={[0, -0.29, 0]} c={pants} />}
        <group position={[0, -0.56, 0]} rotation={[bend, 0, 0]}>
          {her ? <B s={[0.29, 0.55, 0.3]} at={[0, -0.24, 0]} c={pants} top={[0.2, 0.225]} r={0.05} /> : (
            <>
              <B s={[0.24, 0.54, 0.26]} at={[0, -0.25, 0]} c={pants} />
              {who === "milo" && s > 0 && <B s={[0.11, 0.1, 0.012]} at={[0.01, 0.02, 0.135]} c="#55627f" r={0.004} rot={[0, 0, 0.15]} />}
            </>
          )}
        <group position={[0, 0.63 - hip, 0.05]}>
          <B s={[her ? 0.2 : 0.27, 0.12, her ? 0.34 : 0.42]} at={[0, 0, 0]} c={st.shoe} r={0.06} />
          <B s={[her ? 0.206 : 0.276, 0.045, her ? 0.3 : 0.426]} at={[0, -0.055, 0]} c={st.sole} r={0.018} />
          {who === "milo" && s < 0 && <B s={[0.09, 0.012, 0.09]} at={[0.03, 0.064, 0.09]} c="#9a958f" r={0.004} rot={[0, 0.5, 0]} />}
          </group>
        </group>
      </group>
    );

    const arm = (s: -1 | 1, fwd: number, out: number, bend: number, item?: React.ReactNode) => {
      const w = her ? 0.17 : 0.22;
      return (
        <group position={[s * (her ? 0.31 : 0.4), 1.44, 0]} rotation={[-fwd, 0, s * out]}>
          <B s={[w, 0.34, w]} at={[0, -0.14, 0]} c={top} top={[w * 1.05, w * 1.05]} r={0.08} />
          <group position={[0, -0.3, 0]} rotation={[-bend, 0, 0]}>
            <B s={[w * 1.12, 0.3, w * 1.12]} at={[0, -0.12, 0]} c={top} top={[w * 0.94, w * 0.94]} r={0.08} />
            <B s={[w * 1.18, 0.07, w * 1.18]} at={[0, -0.27, 0]} c={trim} r={0.03} />
            <B s={[w * 0.82, 0.15, w * 0.82]} at={[0, -0.36, 0]} c={skin} r={0.07} />
            <Ball r={w * 0.19} at={[-s * w * 0.4, -0.35, 0.045]} c={skin} />
            {item && <group position={[0, -0.38, 0.06]}>{item}</group>}
          </group>
        </group>
      );
    };

    return (
      <group position={[position[0], position[1] - drop * size, position[2]]} rotation={[0, turn, 0]} scale={size}>
        {leg(-1, legL, kneeL)}
        {leg(1, legR, kneeR)}
        {her ? (
          <>
            <B s={[0.47, 0.2, 0.262]} at={[0, 1.2, 0]} c={pants} top={[0.385, 0.255]} r={0.04} />
            <B s={[0.385, 0.06, 0.275]} at={[0, 1.31, 0]} c="#6d4a5e" r={0.02} />
          </>
        ) : <B s={[0.54, 0.18, 0.3]} at={[0, 1.29, 0]} c={pants} />}
        <group position={[0, hip + 0.07, 0]} rotation={[lean, twist, 0]}>
          <group position={[0, -0.93, 0]}>
            {st.outfit === "cardigan" ? (
              <>
                <B s={[0.4, 0.6, 0.27]} at={[0, 1.24, 0]} c={st.inner} top={[0.47, 0.3]} r={0.1} />
                {/* the back of it, closed: it only opens at the front */}
                <B s={[0.22, 0.58, 0.16]} at={[0, 1.23, -0.085]} c={top} r={0.03} />
                {/* open cardigan */}
                {[-1, 1].map((s) => (
                  <React.Fragment key={s}>
                    <B s={[0.16, 0.58, 0.305]} at={[0.15 * s, 1.23, 0]} c={top} top={[0.17, 0.33]} r={0.06} rot={[0, 0, -0.06 * s]} />
                    <B s={[0.04, 0.55, 0.012]} at={[0.085 * s, 1.24, 0.162]} c={trim} r={0.004} rot={[0, 0, -0.1 * s]} />
                    <B s={[0.11, 0.1, 0.02]} at={[0.17 * s, 1.04, 0.158]} c={trim} r={0.008} />
                    <B s={[0.13, 0.085, 0.03]} at={[0.075 * s, 1.5, 0.15]} c="#ffffff" r={0.012} rot={[0, 0, 0.5 * s]} />
                  </React.Fragment>
                ))}
                {/* fine gold necklace */}
                {!st.kid && <>
                <mesh position={[0, 1.53, 0.15]} rotation={[-0.2, 0, Math.PI]}><torusGeometry args={[0.1, 0.008, 8, 32, Math.PI]} /><Mat c="#ffd45e" rough={0.25} metal={0.8} glow={0.2} /></mesh>
                <Ball r={0.022} at={[0, 1.42, 0.172]} c="#ffd45e" />
                </>}
              </>
            ) : st.outfit === "suit" ? (
              <>
                <B s={[0.56, 0.68, 0.33]} at={[0, 1.22, 0]} c={top} top={[0.66, 0.37]} r={0.08} />
                <B s={[0.2, 0.42, 0.012]} at={[0, 1.36, 0.186]} c={st.inner} top={[0.3, 0.012]} r={0.004} />
                <B s={[0.07, 0.34, 0.016]} at={[0, 1.34, 0.196]} c={st.tie ?? trim} r={0.006} />
                {[-1, 1].map((s) => <B key={s} s={[0.09, 0.4, 0.03]} at={[0.13 * s, 1.37, 0.19]} c={trim} r={0.01} rot={[0, 0, -0.3 * s]} />)}
                {[0, 1].map((k) => <Ball key={k} r={0.025} at={[0.02, 1.08 - k * 0.1, 0.19]} c={trim} />)}
              </>
            ) : (
              <>
                {/* hoodie */}
                <B s={[0.56, 0.66, 0.34]} at={[0, 1.23, 0]} c={top} top={[0.64, 0.37]} r={0.11} />
                <B s={[0.59, 0.08, 0.37]} at={[0, 0.93, 0]} c={trim} r={0.03} />
                <B s={[0.38, 0.2, 0.04]} at={[0, 1.08, 0.172]} c={trim} r={0.018} />
                <B s={[0.5, 0.2, 0.2]} at={[0, 1.54, -0.17]} c={trim} r={0.09} />
                <B s={[0.3, 0.07, 0.36]} at={[0, 1.57, 0]} c={trim} r={0.03} />
                {[-1, 1].map((s) => (
                  <React.Fragment key={s}>
                    <B s={[0.022, 0.24, 0.016]} at={[0.075 * s, 1.41, 0.19]} c="#f2e9e0" r={0.007} rot={[0, 0, 0.04 * s]} />
                    <Ball r={0.022} at={[0.08 * s, 1.28, 0.192]} c="#f2e9e0" />
                  </React.Fragment>
                ))}
              </>
            )}
            {/* a long champion's coat, open over the hoodie */}
            {st.coat && (
              <>
                <B s={[0.62, 0.9, 0.12]} at={[0, 0.88, -0.2]} c={st.coat} top={[0.66, 0.12]} r={0.04} rot={[0.07, 0, 0]} />
                {[-1, 1].map((s) => (
                  <React.Fragment key={s}>
                    <B s={[0.17, 1.05, 0.4]} at={[0.25 * s, 1.02, -0.01]} c={st.coat!} top={[0.18, 0.41]} r={0.05} rot={[0, 0, 0.05 * s]} />
                    <B s={[0.035, 1.03, 0.012]} at={[0.17 * s, 1.02, 0.2]} c={trim} r={0.004} rot={[0, 0, 0.05 * s]} />
                    <B s={[0.17, 0.25, 0.14]} at={[0.2 * s, 1.66, -0.12]} c={trim} r={0.04} rot={[0, 0.4 * s, -0.35 * s]} />
                  </React.Fragment>
                ))}
                <mesh position={[0, 1.54, 0.2]} rotation={[-0.15, 0, Math.PI]}><torusGeometry args={[0.15, 0.022, 10, 40, Math.PI]} /><Mat c="#e0b048" rough={0.3} metal={0.85} /></mesh>
                <Ball r={0.055} at={[0, 1.37, 0.215]} c="#e0b048" />
              </>
            )}
            {st.scarf && (
              <>
                <B s={[0.44, 0.14, 0.42]} at={[0, 1.57, 0]} c={st.scarf} r={0.065} />
                <B s={[0.14, 0.44, 0.05]} at={[0.13, 1.33, 0.2]} c={st.scarf} r={0.022} rot={[0, 0, 0.07]} />
                <B s={[0.15, 0.05, 0.055]} at={[0.145, 1.13, 0.202]} c="#c2703a" r={0.01} rot={[0, 0, 0.07]} />
              </>
            )}
            {arm(-1, armL, raiseL, elbowL, holdL)}
            {arm(1, armR, raiseR, elbowR, holdR)}
            <B s={[0.17, 0.16, 0.17]} at={[0, 1.6, 0]} c={skin} />
            <group position={[0, 1.6, 0]} rotation={[nod, look, roll]}>
              <group position={[0, st.kid ? 0.36 : 0.3, 0]} scale={st.kid ? 1 : 0.8}>
                <mesh geometry={geo.skull} castShadow><Mat c={skin} rough={0.6} glow={0.17} /></mesh>
                <mesh geometry={geo.face}><meshBasicMaterial map={face(who, mood, mouth, lid)} transparent depthWrite={false} toneMapped={false} /></mesh>
                {[-1, 1].map((s) => <Ball key={s} r={0.07} at={[0.425 * s, -0.07, -0.02]} c={skin} s={[0.55, 1, 0.8]} />)}
                {/* one eye lit from within */}
                {eye && eye.power > 0 && (eye.side === 0 ? [-1, 1] : [eye.side]).map((side) => (
                  <mesh key={side} position={eye.side === 0 ? [side * 0.15, -0.026, 0.455] : [side * 0.135, 0.015, 0.455]} scale={[1, 0.6, 0.2]}>
                    <sphereGeometry args={[eye.side === 0 ? 0.026 : 0.042, 20, 14]} />
                    <meshBasicMaterial color={new THREE.Color(eye.color).multiplyScalar(1.5)} transparent opacity={eye.power * 0.8} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
                  </mesh>
                ))}
                {st.hat && (
                  <group position={[0, 0.02, -0.01]}>
                    <mesh geometry={geo.beanie} castShadow><Mat c={st.hat} rough={0.9} /></mesh>
                    <mesh position={[0, 0.235, 0]} rotation={[Math.PI / 2 - 0.16, 0, 0]} scale={[1, 0.9, 1]}><torusGeometry args={[0.4, 0.06, 12, 48]} /><Mat c={st.hat} rough={0.95} /></mesh>
                    <Ball r={0.11} at={[0, 0.56, -0.04]} c={st.scarf ?? st.hat} />
                  </group>
                )}
                {who === "kira" && [-1, 1].map((s) => <Ball key={s} r={0.026} at={[0.455 * s, -0.14, 0.0]} c="#ffd45e" />)}
                {st.puffs && [-1, 1].map((s) => <Puff key={s} at={[0.27 * s, 0.43, -0.07]} c={st.root} band={st.puffs!} side={s} />)}
                {st.hat ? <UnderHat st={st} /> : st.puffs ? <TeenHair st={st} /> : st.hair === "kira" ? <KiraHair /> : st.hair === "milo" && who === "milo" ? <MiloHair /> : st.hair === "milo" ? <OtherHair st={{ ...st, hair: "short" }} /> : <OtherHair st={st} />}
              </group>
            </group>
          </group>
        </group>
      </group>
    );
  };
