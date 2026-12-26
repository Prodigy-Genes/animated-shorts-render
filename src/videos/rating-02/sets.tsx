/** Part 2's own places and tricks: the bare room, the Faded street under the district wall, lying down and fading out. */
import React, { useLayoutEffect, useRef } from "react";
import { useThree } from "@react-three/fiber";
import { useCurrentFrame } from "remotion";
import * as THREE from "three";
import { Atmosphere } from "../../lib/blocky/look";
import { Cube, Glow } from "../../lib/blocky/town";
import { Halo } from "../../lib/blocky/powers";
import { rng } from "../../lib/paint";
import type { V3 } from "../../lib/CameraRig";

/** One mattress, one chair, one song sheet: nobody else lives here. */
export const Bare: React.FC<{ dim?: number; open?: number; children?: React.ReactNode }> = ({ dim = 0.25, open = 0, children }) => (
  <>
    <Atmosphere time="morning" dim={dim} fog={false} />
    <Cube size={[14, 0.2, 12]} at={[0, -0.11, 0]} color="#6b5a52" cast={false} />
    {Array.from({ length: 12 }, (_, i) => <Cube key={i} size={[0.02, 0.008, 12]} at={[-5.5 + i, 0, 0]} color="#56473f" cast={false} r={0} />)}
    <Cube size={[6.4, 5, 0.2]} at={[-1.9, 2.5, -3]} color="#77707e" cast={false} />
    <Cube size={[3, 5, 0.2]} at={[4.1, 2.5, -3]} color="#77707e" cast={false} />
    <Cube size={[1.4, 1.6, 0.2]} at={[1.9, 4.2, -3]} color="#77707e" cast={false} />
    <Cube size={[0.2, 5, 9]} at={[-4.6, 2.5, 0]} color="#655f6e" cast={false} />
    <mesh position={[1.9, 1.7, -3.7]}><planeGeometry args={[2.2, 3.6]} /><Glow color="#ffe2b0" power={1.2 * open + 0.02} /></mesh>
    <group position={[1.22, 0, -2.9]} rotation={[0, -open * 1.7, 0]}>
      <Cube size={[1.36, 3.4, 0.09]} at={[0.68, 1.7, 0]} color="#5c4638" />
    </group>
    <mesh position={[-1.9, 3, -2.87]}><planeGeometry args={[1.2, 1.1]} /><Glow color="#cfe4ff" power={1.3} /></mesh>
    {[-2.52, -1.9, -1.28].map((x) => <Cube key={x} size={[0.07, 1.18, 0.06]} at={[x, 3, -2.84]} color="#453c38" />)}
    {[2.42, 3.58].map((y) => <Cube key={y} size={[1.31, 0.07, 0.06]} at={[-1.9, y, -2.84]} color="#453c38" />)}
    <Cube size={[1.3, 0.2, 2.6]} at={[-0.9, 0.1, -0.6]} color="#b9b3a4" />
    <Cube size={[0.9, 0.16, 0.5]} at={[-0.9, 0.26, -1.65]} color="#e2ddd0" />
    <group position={[2.7, 0, -1.6]} rotation={[0, -0.6, 0]}>
      <Cube size={[0.6, 0.08, 0.6]} at={[0, 0.6, 0]} color="#7a5a40" />
      <Cube size={[0.6, 0.7, 0.08]} at={[0, 0.98, -0.26]} color="#7a5a40" />
      {[-0.24, 0.24].flatMap((x) => [-0.24, 0.24].map((z) => <Cube key={`${x}${z}`} size={[0.08, 0.6, 0.08]} at={[x, 0.3, z]} color="#5c4030" />))}
    </group>
    <pointLight position={[-1.2, 3, -0.8]} color="#dceaff" intensity={13} distance={8} />
    {children}
  </>
);
/** The song he wrote her. */
export const Sheet: React.FC<{ at: V3; turn?: number }> = ({ at, turn = 0.4 }) => (
  <group position={at} rotation={[0, turn, 0]}>
    <Cube size={[0.5, 0.012, 0.66]} at={[0, 0, 0]} color="#f7f2e4" cast={false} r={0.004} />
    {[-0.2, -0.06, 0.08, 0.22].map((z) => (
      <group key={z}>
        <Cube size={[0.4, 0.005, 0.012]} at={[0, 0.01, z]} color="#3a3446" cast={false} r={0} />
        {[-0.14, -0.02, 0.1].map((x, i) => <Cube key={x} size={[0.04, 0.008, 0.032]} at={[x, 0.012, z - 0.02 + i * 0.015]} color="#1d1830" cast={false} r={0.004} />)}
      </group>
    ))}
  </group>
);

const Shack: React.FC<{ at: V3; w: number; h: number; c: string; side: -1 | 1 }> = ({ at, w, h, c, side }) => (
  <group position={at}>
    <Cube size={[2, h, w]} at={[0, h / 2, 0]} color={c} />
    <Cube size={[2.2, 0.16, w + 0.2]} at={[0, h + 0.05, 0]} color="#3a333c" />
    {[-0.6, 0.6].map((z) => <Cube key={z} size={[0.05, 0.6, 0.55]} at={[-side * 1.02, h * 0.55, z * w * 0.45]} color="#201c28" />)}
    <Cube size={[0.08, 0.1, 0.8]} at={[-side * 1.04, h * 0.55, -0.27 * w]} color="#8a6a4a" turn={[0.5, 0, 0]} />
  </group>
);
/** The Faded district: low and broken. Far past its wall stand the districts nobody here may enter. */
export const Street: React.FC<{ dim?: number; children?: React.ReactNode }> = ({ dim = 0.15, children }) => {
  const frame = useCurrentFrame();
  const r = rng(53);
  return (
    <>
      <Atmosphere time="evening" dim={dim} fog={false} />
      <Cube size={[80, 0.2, 90]} at={[0, -0.11, -25]} color="#5b5358" cast={false} />
      {Array.from({ length: 70 }, (_, i) => <Cube key={i} size={[0.08 + r() * 0.3, 0.03 + r() * 0.1, 0.08 + r() * 0.3]} at={[(r() - 0.5) * 9, 0.03, 3 - r() * 16]} color={["#3f3a42", "#7a6a58", "#4a5248"][i % 3]} cast={false} />)}
      {[0, 1, 2, 3].flatMap((i) => ([-1, 1] as const).map((s) => (
        <Shack key={`${i}${s}`} side={s} at={[s * (5 + (i % 2) * 0.4), 0, 0.5 - i * 3.6]} w={2.6 + ((i + s) % 2) * 0.6} h={2 + ((i * 3 + s + 4) % 3) * 0.55} c={["#6e625c", "#5a5460", "#705848"][(i + (s > 0 ? 1 : 0)) % 3]} />
      )))}
      {[[-3.1, -1.5], [3.3, -5]].map(([x, z]) => (
        <group key={x} position={[x, 0, z]}>
          <mesh position={[0, 0.42, 0]} castShadow><cylinderGeometry args={[0.34, 0.3, 0.84, 16]} /><meshStandardMaterial color="#4c3a34" roughness={0.8} /></mesh>
          <Halo at={[0, 1.05, 0]} color="#ff8a2a" size={0.9 + Math.sin(frame / 3 + x) * 0.12} opacity={0.75} />
          <pointLight position={[0, 1.4, 0]} color="#ff9a4a" intensity={5} distance={4} />
        </group>
      ))}
      {/* the district wall */}
      <Cube size={[60, 3.4, 0.8]} at={[0, 1.7, -17]} color="#8b8894" cast={false} />
      <mesh position={[0, 3.55, -16.6]}><boxGeometry args={[60, 0.14, 0.14]} /><Glow color="#ff4a5c" power={2.2} /></mesh>
      {Array.from({ length: 15 }, (_, i) => <Cube key={i} size={[0.3, 3.8, 1]} at={[-28 + i * 4, 1.9, -17]} color="#6f6c7a" cast={false} />)}
      {/* the other districts, a long way past it; the richest go up through the clouds */}
      {Array.from({ length: 26 }, (_, i) => {
        const x = -34 + i * 2.7 + r() * 1.5, z = -52 - r() * 20, h = 8 + r() * 14 + (i % 6 === 2 ? 26 : 0), w = 1.4 + r() * 1.8;
        const c = ["#cfd8f2", "#e8d3e4", "#c6e4e8", "#efe3c2"][i % 4];
        return (
          <group key={i} position={[x, 0, z]}>
            <Cube size={[w, h, w]} at={[0, h / 2, 0]} color={c} cast={false} r={0.12} />
            {Array.from({ length: Math.floor(h / 1.8) }, (_, k) => <mesh key={k} position={[0, 1.4 + k * 1.8, w / 2 + 0.02]}><planeGeometry args={[w * 0.66, 0.28]} /><Glow color="#ffe6a8" power={1.4} /></mesh>)}
          </group>
        );
      })}
      {Array.from({ length: 16 }, (_, i) => {
        const x = -36 + i * 5 + Math.sin(frame / 160 + i) * 0.8, y = 21 + r() * 5, z = -48 - r() * 3;
        return (
          <group key={i} position={[x, y, z]}>
            {[[0, 0, 2.2], [2, -0.2, 1.6], [-2, -0.3, 1.5]].map(([a, b, s]) => <mesh key={a} position={[a, b, 0]} scale={[1.5, 0.55, 0.6]}><sphereGeometry args={[s, 16, 12]} /><meshStandardMaterial color="#f4ecf4" roughness={1} /></mesh>)}
          </group>
        );
      })}
      {children}
    </>
  );
};

/** Tips a figure about its feet: -PI/2 is flat on its back, head away from the camera. */
export const Tipped: React.FC<{ at: V3; tilt: number; children: React.ReactNode }> = ({ at, tilt, children }) => (
  <group position={[at[0], at[1] + 0.22 * Math.sin(-tilt), at[2]]} rotation={[tilt, 0, 0]}>{children}</group>
);

const smoke = (() => {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  const soft = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  soft.addColorStop(0, "rgba(255,255,255,1)"); soft.addColorStop(0.45, "rgba(255,255,255,.7)"); soft.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = soft; g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
})();
/** Black smoke pouring off him. */
export const Dark: React.FC<{ at: V3; f: number; amount?: number }> = ({ at, f, amount = 1 }) => {
  const r = rng(19);
  return (
    <group position={at}>
      {Array.from({ length: 70 }, (_, i) => {
        const a = r() * 6.28, rad = 0.3 + r() * 0.6, o = r(), t = (f / 46 + o) % 1, s = (0.35 + r() * 0.55) * (1 - t * 0.6) * amount + 0.001;
        return (
          <sprite key={i} position={[Math.cos(a) * rad, t * 2.9, Math.sin(a) * rad * 0.7 - 0.35]} scale={[s * 0.6, s * 1.7, 1]}>
            <spriteMaterial map={smoke} color="#07030f" transparent opacity={0.55 * (1 - t)} depthWrite={false} />
          </sprite>
        );
      })}
    </group>
  );
};

/** A black sheet just in front of the lens: 0 is clear, 1 is gone. */
export const Fade: React.FC<{ to: number }> = ({ to }) => {
  const camera = useThree((s) => s.camera);
  const ref = useRef<THREE.Mesh>(null);
  useLayoutEffect(() => {
    const m = ref.current!;
    m.position.set(0, 0, -0.4).applyQuaternion(camera.quaternion).add(camera.position);
    m.quaternion.copy(camera.quaternion);
  });
  return <mesh ref={ref} renderOrder={99} visible={to > 0}><planeGeometry args={[3, 3]} /><meshBasicMaterial color="#000000" transparent opacity={to} depthTest={false} depthWrite={false} /></mesh>;
};
