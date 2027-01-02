/** The price floating over a head: always faces the camera; turns hot when the number is large. */
import React, { useMemo } from "react";
import * as THREE from "three";
import type { V3 } from "../CameraRig";
import { cells, width } from "./pixel";

const textures = new Map<string, { map: THREE.Texture; ratio: number }>();
const draw = (value: number) => {
  const text = "$" + Math.round(value).toLocaleString("en-US");
  const hit = textures.get(text);
  if (hit) return hit;
  const px = 10, cols = width(text) + 6, rows = 13;
  const c = document.createElement("canvas");
  c.width = cols * px; c.height = rows * px;
  const g = c.getContext("2d")!;
  const hot = value >= 1_000_000, mid = value >= 1000;
  const color = hot ? "#ff4d4d" : mid ? "#ffb13b" : value > 0 ? "#ffe86b" : "#8ee6a0";
  g.fillStyle = color; g.beginPath(); g.roundRect(0, 0, c.width, c.height, 3 * px); g.fill();
  g.fillStyle = "#120f1c"; g.beginPath(); g.roundRect(px, px, c.width - 2 * px, c.height - 2 * px, 2 * px); g.fill();
  g.fillStyle = color;
  for (const [x, y] of cells(text)) g.fillRect((x + 3) * px, (y + 3) * px, px, px);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  const out = { map, ratio: cols / rows };
  textures.set(text, out);
  return out;
};

/** `size` is the tag's height in the world. */
export const Tag: React.FC<{ value: number; at: V3; size?: number }> = ({ value, at, size = value >= 1_000_000 ? 0.22 : 0.27 }) => {
  const { map, ratio } = useMemo(() => draw(value), [value]);
  return <sprite position={at} scale={[size * ratio, size, 1]}><spriteMaterial map={map} toneMapped={false} fog={false} depthWrite={false} /></sprite>;
};
