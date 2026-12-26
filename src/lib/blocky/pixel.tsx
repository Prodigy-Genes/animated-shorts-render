/** Our own block lettering, so captions and signs match the blocky world and render the same on every machine. */
import React, { useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { clamp01 } from "../timing";
import type { Timeline } from "../types";
import type { V3 } from "../CameraRig";

// 5x7 glyphs, one number per row (bit 4 = left column).
const G: Record<string, number[]> = {
  A: [14, 17, 17, 31, 17, 17, 17], B: [30, 17, 17, 30, 17, 17, 30], C: [14, 17, 16, 16, 16, 17, 14], D: [30, 17, 17, 17, 17, 17, 30],
  E: [31, 16, 16, 30, 16, 16, 31], F: [31, 16, 16, 30, 16, 16, 16], G: [14, 17, 16, 23, 17, 17, 15], H: [17, 17, 17, 31, 17, 17, 17],
  I: [14, 4, 4, 4, 4, 4, 14], J: [7, 2, 2, 2, 2, 18, 12], K: [17, 18, 20, 24, 20, 18, 17], L: [16, 16, 16, 16, 16, 16, 31],
  M: [17, 27, 21, 21, 17, 17, 17], N: [17, 25, 21, 19, 17, 17, 17], O: [14, 17, 17, 17, 17, 17, 14], P: [30, 17, 17, 30, 16, 16, 16],
  Q: [14, 17, 17, 17, 21, 18, 13], R: [30, 17, 17, 30, 20, 18, 17], S: [15, 16, 16, 14, 1, 1, 30], T: [31, 4, 4, 4, 4, 4, 4],
  U: [17, 17, 17, 17, 17, 17, 14], V: [17, 17, 17, 17, 17, 10, 4], W: [17, 17, 17, 21, 21, 21, 10], X: [17, 17, 10, 4, 10, 17, 17],
  Y: [17, 17, 10, 4, 4, 4, 4], Z: [31, 1, 2, 4, 8, 16, 31],
  "0": [14, 17, 19, 21, 25, 17, 14], "1": [4, 12, 4, 4, 4, 4, 14], "2": [14, 17, 1, 2, 4, 8, 31], "3": [31, 2, 4, 2, 1, 17, 14],
  "4": [2, 6, 10, 18, 31, 2, 2], "5": [31, 16, 30, 1, 1, 17, 14], "6": [6, 8, 16, 30, 17, 17, 14], "7": [31, 1, 2, 4, 8, 8, 8],
  "8": [14, 17, 17, 14, 17, 17, 14], "9": [14, 17, 17, 15, 1, 2, 12], "$": [4, 15, 20, 14, 5, 30, 4],
  ".": [0, 0, 0, 0, 0, 12, 12], ",": [0, 0, 0, 0, 12, 4, 8], "?": [14, 17, 1, 2, 4, 0, 4], "!": [4, 4, 4, 4, 4, 0, 4],
  "'": [4, 4, 8, 0, 0, 0, 0], ":": [0, 12, 12, 0, 12, 12, 0], "-": [0, 0, 0, 31, 0, 0, 0],
};

export const cells = (text: string) => {
  const out: [number, number][] = [];
  [...text.toUpperCase().replace(/\u2019/g, "'")].forEach((ch, i) =>
    (G[ch] ?? []).forEach((row, y) => { for (let x = 0; x < 5; x++) if (row & (16 >> x)) out.push([i * 6 + x, y]); }));
  return out;
};
export const width = (text: string) => Math.max(1, text.length * 6 - 1);

export const PixelLine: React.FC<{ words: { w: string; on: boolean; c?: string }[]; px: number }> = ({ words, px }) => {
  const text = words.map((w) => w.w).join(" ");
  let at = 0;
  return (
    <svg width={(width(text) + 2) * px} height={9 * px} viewBox={`-1 -1 ${width(text) + 2} 9`} style={{ display: "block", overflow: "visible" }}>
      {words.map((w, i) => {
        const x0 = at * 6;
        at += w.w.length + 1;
        const c = cells(w.w);
        return (
          <g key={i} transform={`translate(${x0} 0)`}>
            {c.map(([x, y], k) => <rect key={k} x={x - 0.55} y={y - 0.55} width={2.1} height={2.1} fill="#14101f" />)}
            {c.map(([x, y], k) => <rect key={`f${k}`} x={x} y={y} width={1.02} height={1.02} fill={w.c ?? (w.on ? "#ffd93b" : "#ffffff")} />)}
          </g>
        );
      })}
    </svg>
  );
};

/** Chunky white words, the spoken one yellow. No card. */
export const BlockCaptions: React.FC<{ tl: Timeline }> = ({ tl }) => {
  const frame = useCurrentFrame();
  const { width: w } = useVideoConfig();
  const c = tl.captions?.find((x) => frame >= x.from && frame < x.to);
  if (!c) return null;
  const u = w / 1080, pop = clamp01((frame - c.from) / 4);
  const rows: { w: string; on: boolean }[][] = [[]];
  c.words.forEach((word, i) => {
    const on = frame >= word.from && frame < (c.words[i + 1]?.from ?? c.to);
    const row = rows[rows.length - 1];
    if (row.length && [...row.map((r) => r.w), word.w].join(" ").length > 11) rows.push([{ w: word.w, on }]);
    else row.push({ w: word.w, on });
  });
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", top: "68%", left: 0, right: 0, display: "flex", flexDirection: "column", alignItems: "center",
        gap: 14 * u, transform: `scale(${0.8 + 0.2 * pop})` }}>
        {rows.map((r, i) => <PixelLine key={i} words={r} px={Math.min(14, 900 / (width(r.map((x) => x.w).join(" ")) + 2)) * u} />)}
      </div>
    </AbsoluteFill>
  );
};

/** A flat board in the world with block lettering. `size` is its width; height follows the number of rows. */
export const Sign: React.FC<{ rows: string[]; position: V3; size?: number; bg?: string; ink?: string; turn?: number }> =
  ({ rows, position, size = 2, bg = "#ffffff", ink = "#14101f", turn = 0 }) => {
    const cols = Math.max(...rows.map(width)) + 4, lines = rows.length * 9 + 2;
    const key = rows.join("|");
    const map = useMemo(() => {
      const px = 8;
      const c = document.createElement("canvas");
      c.width = cols * px; c.height = lines * px;
      const g = c.getContext("2d")!;
      g.fillStyle = bg; g.fillRect(0, 0, c.width, c.height);
      g.fillStyle = ink;
      rows.forEach((row, i) => cells(row).forEach(([x, y]) =>
        g.fillRect((x + (cols - width(row)) / 2) * px, (y + 2 + i * 9) * px, px, px)));
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      return t;
    }, [key, bg, ink, cols, lines]);
    return (
      <group position={position} rotation={[0, turn, 0]}>
        <mesh castShadow><boxGeometry args={[size + 0.1, (size * lines) / cols + 0.1, 0.1]} /><meshLambertMaterial color="#14101f" /></mesh>
        <mesh position={[0, 0, 0.052]}><planeGeometry args={[size, (size * lines) / cols]} /><meshBasicMaterial map={map} /></mesh>
      </group>
    );
  };
