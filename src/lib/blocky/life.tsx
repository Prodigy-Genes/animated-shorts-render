/** The small things that make a place feel lived in: signs, rooftops, stalls, weeds, animals, smoke and dust. */
import React from "react";
import * as THREE from "three";
import type { V3 } from "../CameraRig";
import { rng } from "../paint";
import { Glow } from "./town";
import { Sign } from "./pixel";
import { Box, Rod, Wire } from "./world";

const soft = (() => {
  let t: THREE.Texture | undefined;
  return () => {
    if (t) return t;
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const g = c.getContext("2d")!;
    const s = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    s.addColorStop(0, "rgba(255,255,255,1)"); s.addColorStop(0.5, "rgba(255,255,255,.45)"); s.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = s; g.fillRect(0, 0, 128, 128);
    return (t = new THREE.CanvasTexture(c));
  };
})();
const Puff: React.FC<{ at: V3; size: [number, number]; color: string; opacity: number; glow?: boolean }> = ({ at, size, color, opacity, glow }) => (
  <sprite position={at} scale={[size[0], size[1], 1]}>
    <spriteMaterial map={soft()} color={color} transparent opacity={opacity} depthWrite={false} blending={glow ? THREE.AdditiveBlending : THREE.NormalBlending} />
  </sprite>
);
export const Smoke: React.FC<{ at: V3; f: number; seed?: number; color?: string }> = ({ at, f, seed = 2, color = "#cbb8c8" }) => (
  <>
    {Array.from({ length: 9 }, (_, i) => {
      const t = (f / 90 + i / 9 + seed * 0.13) % 1, s = 0.3 + t * 1.1;
      return <Puff key={i} at={[at[0] + Math.sin(t * 5 + seed) * 0.2 + t * 0.7, at[1] + t * 2.4, at[2]]} size={[s, s]} color={color} opacity={0.32 * (1 - t)} />;
    })}
  </>
);
/** Dust and embers drifting in the light. */
export const Motes: React.FC<{ f: number; n?: number; box?: V3; at?: V3; color?: string; size?: number }> =
  ({ f, n = 120, box = [9, 4, 14], at = [0, 0, -4], color = "#ffd9a0", size = 0.05 }) => {
    const r = rng(41);
    return (
      <>
        {Array.from({ length: n }, (_, i) => {
          const x = at[0] + (r() - 0.5) * box[0], y = at[1] + ((r() * box[1] + f * 0.004 * (1 + r())) % box[1]), z = at[2] + (r() - 0.5) * box[2], s = size * (0.5 + r());
          return <Puff key={i} at={[x + Math.sin(f / 40 + i) * 0.12, y, z]} size={[s, s]} color={color} opacity={0.75} glow />;
        })}
      </>
    );
  };
const falloff = (() => {
  let t: THREE.Texture | undefined;
  return () => {
    if (t) return t;
    const c = document.createElement("canvas");
    c.width = 4; c.height = 128;
    const g = c.getContext("2d")!;
    const s = g.createLinearGradient(0, 0, 0, 128);
    s.addColorStop(0, "rgba(255,255,255,1)"); s.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = s; g.fillRect(0, 0, 4, 128);
    return (t = new THREE.CanvasTexture(c));
  };
})();
/** A cone of lit air, fading out as it falls. */
export const Shaft: React.FC<{ at: V3; h: number; r: number; color?: string; opacity?: number; turn?: V3 }> = ({ at, h, r, color = "#ffbe72", opacity = 0.1, turn }) => (
  <group position={at} rotation={turn}>
    {[1, 0.82, 0.64, 0.46, 0.28].map((k) => (
      <mesh key={k} position={[0, -h / 2, 0]}>
        <cylinderGeometry args={[r * 0.12 * k, r * k, h, 24, 1, true]} />
        <meshBasicMaterial map={falloff()} color={color} transparent opacity={opacity * 0.55} depthWrite={false} blending={THREE.AdditiveBlending} side={THREE.DoubleSide} />
      </mesh>
    ))}
  </group>
);
export const Tufts: React.FC<{ seed?: number; n?: number; x?: number[]; from?: number; to?: number }> = ({ seed = 5, n = 46, x = [-3.5, 3.5], from = 3, to = -15 }) => {
  const r = rng(seed);
  return (
    <>
      {Array.from({ length: n }, (_, i) => {
        const px = x[i % x.length] + (r() - 0.5) * 0.7, pz = from + r() * (to - from);
        return (
          <group key={i} position={[px, 0, pz]}>
            {Array.from({ length: 6 }, (_, k) => {
              const h = 0.12 + r() * 0.2;
              return (
                <mesh key={k} position={[(r() - 0.5) * 0.16, h / 2, (r() - 0.5) * 0.16]} rotation={[(r() - 0.5) * 0.7, 0, (r() - 0.5) * 0.7]} castShadow>
                  <coneGeometry args={[0.022, h, 5]} /><meshStandardMaterial color={["#7a8a4a", "#9a9458", "#5f7a48"][k % 3]} roughness={0.9} />
                </mesh>
              );
            })}
          </group>
        );
      })}
    </>
  );
};
export const Cat: React.FC<{ at: V3; turn?: number; f: number }> = ({ at, turn = 0, f }) => (
  <group position={at} rotation={[0, turn, 0]}>
    <Box size={[0.26, 0.26, 0.42]} at={[0, 0.17, 0]} color="#2c2630" r={0.12} />
    <Box size={[0.28, 0.24, 0.24]} at={[0, 0.38, 0.2]} color="#2c2630" r={0.11} />
    {[-0.08, 0.08].map((x) => (
      <group key={x}>
        <mesh position={[x, 0.53, 0.2]}><coneGeometry args={[0.055, 0.11, 4]} /><meshStandardMaterial color="#2c2630" /></mesh>
        <mesh position={[x * 0.8, 0.4, 0.325]}><sphereGeometry args={[0.028, 10, 8]} /><Glow color="#ffd24a" power={f % 110 < 5 ? 0.2 : 1.6} /></mesh>
        <Box size={[0.08, 0.09, 0.12]} at={[x, 0.045, 0.17]} color="#2c2630" r={0.03} />
      </group>
    ))}
    <group position={[0, 0.22, -0.2]} rotation={[-0.5, 0, Math.sin(f / 14) * 0.5]}><Box size={[0.07, 0.42, 0.07]} at={[0, 0.2, 0]} color="#2c2630" r={0.03} /></group>
  </group>
);
export const Pigeon: React.FC<{ at: V3; turn?: number; f: number; seed?: number }> = ({ at, turn = 0, f, seed = 0 }) => (
  <group position={at} rotation={[0, turn, 0]}>
    <Box size={[0.14, 0.13, 0.24]} at={[0, 0.13, 0]} color="#8a8498" r={0.06} />
    <Box size={[0.1, 0.06, 0.14]} at={[0, 0.14, -0.15]} color="#5c566c" r={0.025} />
    <group position={[0, (f + seed * 17) % 50 < 12 ? -0.09 : 0, 0]}>
      <Box size={[0.1, 0.11, 0.1]} at={[0, 0.24, 0.11]} color="#6a7890" r={0.045} />
      <Box size={[0.03, 0.025, 0.06]} at={[0, 0.23, 0.18]} color="#d8a050" r={0.008} />
    </group>
    {[-0.035, 0.035].map((x) => <Rod key={x} at={[x, 0.04, 0]} r={0.008} h={0.08} color="#c8605a" />)}
  </group>
);
/** A stall selling almost nothing. */
export const Stall: React.FC<{ at: V3; turn?: number }> = ({ at, turn = 0 }) => (
  <group position={at} rotation={[0, turn, 0]}>
    <Box size={[1.5, 0.1, 0.7]} at={[0, 0.82, 0]} color="#8a6844" paint="planks" />
    <Box size={[1.42, 0.62, 0.05]} at={[0, 0.46, 0.3]} color="#6a5040" paint="planks" />
    {[-0.68, 0.68].map((x) => <Rod key={x} at={[x, 0.95, -0.28]} r={0.035} h={1.9} color="#5c4030" />)}
    <group position={[0, 1.9, 0.02]} rotation={[0.2, 0, 0]}>
      {Array.from({ length: 6 }, (_, i) => <Box key={i} size={[0.27, 0.04, 0.95]} at={[-0.675 + i * 0.27, 0, 0]} color={i % 2 ? "#cfc2a8" : "#4f6a80"} paint="cloth" r={0.012} />)}
    </group>
    {[[-0.45, "#b0453f"], [-0.25, "#c8a04a"], [0.3, "#6a8a5a"]].map(([x, c]) => <mesh key={x as number} position={[x as number, 0.94, 0.05]} castShadow><sphereGeometry args={[0.09, 14, 10]} /><meshStandardMaterial color={c as string} roughness={0.5} /></mesh>)}
    <Rod at={[0.55, 0.96, -0.05]} r={0.08} h={0.18} color="#9aa0ac" metal={0.7} rough={0.35} />
    <mesh position={[-0.68, 1.55, -0.12]}><sphereGeometry args={[0.07, 12, 10]} /><Glow color="#ffcf80" power={2.2} /></mesh>
  </group>
);
/** What sits above and behind the houses. */
export const Rooftops: React.FC<{ f: number }> = ({ f }) => {
  const r = rng(29);
  return (
    <>
      {([-1, 1] as const).flatMap((s) => Array.from({ length: 6 }, (_, i) => {
        const z = 1 - i * 3 + r(), h = 3.3 + r() * 1.6, x = s * (8 + r() * 1.4);
        return (
          <group key={`${s}${i}`} position={[x, 0, z]}>
            <Box size={[2.4, h, 2.6]} at={[0, h / 2, 0]} color={["#5c4a58", "#4c5066", "#5e4a44"][i % 3]} paint="plaster" tile={[1, h / 2.6]} />
            <Box size={[2.7, 0.14, 2.9]} at={[0, h + 0.05, 0]} color="#3c343e" paint="tin" />
            {[0.55, 0.8].map((k) => <mesh key={k} position={[-s * 1.22, h * k, (r() - 0.5) * 1.4]} rotation={[0, -s * Math.PI / 2, 0]}><planeGeometry args={[0.45, 0.5]} />{r() < 0.45 ? <Glow color="#ffbe68" power={1.1} /> : <meshStandardMaterial color="#1b2036" roughness={0.15} metalness={0.7} />}</mesh>)}
            {i % 2 === 0 ? (
              <>
                <Box size={[0.36, 0.9, 0.36]} at={[-s * 0.5, h + 0.55, 0.4]} color="#7a4e42" paint="brick" />
                <Smoke at={[-s * 0.5, h + 1.1, 0.4]} f={f} seed={i + s + 2} />
              </>
            ) : (
              <group position={[-s * 0.4, h + 0.1, -0.3]}>
                {[-0.28, 0.28].flatMap((a) => [-0.28, 0.28].map((b) => <Rod key={`${a}${b}`} at={[a, 0.3, b]} r={0.03} h={0.6} color="#3a3038" />))}
                <Rod at={[0, 1, 0]} r={0.46} h={0.8} color="#7a5a44" />
                <mesh position={[0, 1.55, 0]}><coneGeometry args={[0.52, 0.34, 18]} /><meshStandardMaterial color="#54464c" metalness={0.4} roughness={0.5} /></mesh>
              </group>
            )}
          </group>
        );
      }))}
    </>
  );
};
/** Birds going somewhere better. */
export const Birds: React.FC<{ f: number; at?: V3 }> = ({ f, at = [-6, 11, -30] }) => (
  <>
    {Array.from({ length: 7 }, (_, i) => {
      const x = at[0] + i * 1.3 + ((f * 0.03) % 20), y = at[1] + Math.sin(i * 2.1) * 1.1, flap = Math.sin(f / 4 + i) * 0.5;
      return (
        <group key={i} position={[x, y, at[2] - (i % 3)]}>
          {[-1, 1].map((s) => <mesh key={s} position={[s * 0.16, 0, 0]} rotation={[0, 0, s * (0.25 + flap)]}><boxGeometry args={[0.34, 0.035, 0.09]} /><meshBasicMaterial color="#2a2040" /></mesh>)}
        </group>
      );
    })}
  </>
);
/** Everything extra on the Faded road. */
export const StreetLife: React.FC<{ f: number }> = ({ f }) => (
  <>
    <Rooftops f={f} />
    <Sign rows={["PAWN"]} position={[-4.86, 2.2, -2]} size={1.2} bg="#3a2c40" ink="#ffd45e" turn={Math.PI / 2} />
    <Sign rows={["NO ONE", "CARES"]} position={[4.86, 2.2, -5.4]} size={1.1} bg="#cfc2a8" ink="#7a1f34" turn={-Math.PI / 2} />
    <Sign rows={["ROOMS 0.3"]} position={[-4.86, 2.1, -8.8]} size={1.3} bg="#2f4a54" ink="#f4ecdc" turn={Math.PI / 2} />
    <Sign rows={["NO ENTRY", "UNDER 1.000"]} position={[-4.15, 2.5, -16.3]} size={1.85} bg="#7a1f2c" ink="#ffffff" />
    <Sign rows={["FESTIVAL", "ONCE A YEAR"]} position={[4.15, 2.5, -16.3]} size={1.85} bg="#c8a04a" ink="#2a1830" />
    <Stall at={[3.55, 0.14, -1.7]} turn={-Math.PI / 2} />
    <Tufts />
    <Tufts seed={8} n={18} x={[-7, -5, 5, 7]} from={-15.6} to={-16.4} />
    <Cat at={[-3.9, 1.09, -3.4]} turn={1.2} f={f} />
    <Pigeon at={[1.6, 0, -3.4]} turn={-0.7} f={f} />
    <Pigeon at={[2.1, 0, -3.9]} turn={0.9} f={f} seed={1} />
    <Pigeon at={[1.25, 0, -4.2]} turn={2.6} f={f} seed={2} />
    <Wire a={[-6, 5, -2]} b={[6, 4.6, -12]} sag={0.45} />
    {([[-3, 3.55, -5.2, 1], [3, 3.55, -10, -1]] as const).map(([x, y, z]) => <Shaft key={z} at={[x, y, z]} h={3.5} r={1.3} opacity={0.11} />)}
    <Smoke at={[-3.1, 1.2, -1.4]} f={f} seed={4} color="#8a7484" />
    <Motes f={f} />
    <Motes f={f} n={26} box={[0.9, 2.4, 0.9]} at={[-3.1, 0.9, -1.4]} color="#ff9a3a" size={0.06} />
    {Array.from({ length: 14 }, (_, i) => <Puff key={i} at={[-13 + i * 2 + Math.sin(f / 70 + i) * 0.5, 0.35, -15.2 - (i % 3) * 0.3]} size={[3.6, 1.1]} color="#c8a0c0" opacity={0.2} />)}
    <Birds f={f} />
  </>
);
/** Everything extra in her dressing room. */
export const StudioLife: React.FC<{ f: number }> = ({ f }) => (
  <>
    {/* a vase of roses from somebody, shoes she never had, gift boxes and a trophy */}
    <group position={[-0.62, 0.97, -2.3]}>
      <Rod at={[0, 0.13, 0]} r={0.08} top={0.11} h={0.26} color="#cfe4ff" rough={0.1} metal={0.5} />
      {Array.from({ length: 11 }, (_, i) => (
        <mesh key={i} position={[Math.cos(i * 2.4) * 0.11 * ((i % 3) / 2 + 0.3), 0.38 + (i % 4) * 0.05, Math.sin(i * 2.4) * 0.08]} castShadow>
          <dodecahedronGeometry args={[0.065]} /><meshStandardMaterial color={["#d8384f", "#f06a80", "#b82440"][i % 3]} roughness={0.6} />
        </mesh>
      ))}
    </group>
    {[[-0.45, "#e8b0c0"], [-0.1, "#c82a44"], [0.25, "#2a2440"]].flatMap(([x, c]) => [0, 0.12].map((d) => (
      <group key={`${x}${d}`} position={[(x as number) + d, 0, -2.45]}>
        <Box size={[0.09, 0.05, 0.22]} at={[0, 0.07, 0.02]} color={c as string} r={0.022} rough={0.3} />
        <Box size={[0.03, 0.1, 0.03]} at={[0, 0.05, -0.08]} color={c as string} r={0.008} />
      </group>
    )))}
    {[[1.25, 0.22, 0.44, "#6a4a9a"], [1.27, 0.57, 0.3, "#e87a9a"], [1.24, 0.8, 0.18, "#d8b25a"]].map(([x, y, s, c]) => (
      <group key={y as number} position={[x as number, y as number, -2.45]} rotation={[0, (y as number) * 0.7, 0]}>
        <Box size={[(s as number) * 1.2, s === 0.44 ? 0.44 : (s as number) * 0.85, s as number]} at={[0, 0, 0]} color={c as string} r={0.03} />
        <Box size={[0.05, s === 0.44 ? 0.46 : (s as number) * 0.87, (s as number) + 0.02]} at={[0, 0, 0]} color="#f4ecdc" r={0.006} />
      </group>
    ))}
    <group position={[-2.45, 1.29, -2.82]}>
      <Box size={[0.22, 0.08, 0.16]} at={[0, 0.04, 0]} color="#3a2a30" />
      <Rod at={[0, 0.16, 0]} r={0.02} h={0.16} color="#d8b25a" metal={0.9} rough={0.2} />
      <Rod at={[0, 0.34, 0]} r={0.05} top={0.14} h={0.22} color="#d8b25a" metal={0.9} rough={0.2} />
    </group>
    <Sign rows={["KIRA"]} position={[-1.35, 3.62, -2.8]} size={0.9} bg="#d8b25a" ink="#3a1c30" />
    <Shaft at={[1.9, 4.4, -2.75]} h={4.2} r={0.9} color="#ffb4a0" opacity={0.06} turn={[-0.2, 0, -0.22]} />
    <Shaft at={[0.7, 4.4, -2.75]} h={4.2} r={0.65} color="#ffb4a0" opacity={0.05} turn={[-0.2, 0, -0.22]} />
    <Motes f={f} n={70} box={[5, 3.6, 3]} at={[0.4, 0.2, -1.2]} color="#ffe6c8" size={0.026} />
  </>
);
