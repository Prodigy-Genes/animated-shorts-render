/** Reusable set pieces: sky, light, ground, houses, trees, fences. */
import React, { useMemo } from "react";
import * as THREE from "three";
import { cloud, cobbles, grass, leaves, plaster, rng, shingles } from "./paint";
import { Toon } from "./toon";
import type { V3 } from "./CameraRig";
import { NOINK } from "./vendor/ink";

const HORIZON = "#c3d9ee";

export type Time = "day" | "dusk" | "night";
const TIMES = {
  day: { top: "#2f72cc", low: HORIZON, sky: "#b9d2ff", bounce: "#8a7a62", amb: 1.5, sun: "#ffedc8", power: 2.3, cloud: "#ffffff" },
  dusk: { top: "#4a4f9c", low: "#ffbd84", sky: "#9a8ad0", bounce: "#8a5a4a", amb: 1.3, sun: "#ffa45c", power: 2.4, cloud: "#ffd2b0" },
  night: { top: "#0d1440", low: "#3d4f8c", sky: "#6f86d8", bounce: "#2a2a4a", amb: 1.25, sun: "#aebfff", power: 1.2, cloud: "#7080b8" },
};

export const Sky: React.FC<{ time?: Time }> = ({ time = "day" }) => {
  const t = TIMES[time];
  const mat = useMemo(() => new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color(t.top) }, low: { value: new THREE.Color(t.low) } },
    vertexShader: "varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }",
    fragmentShader: `uniform vec3 top; uniform vec3 low; varying vec3 d;
      void main(){ gl_FragColor = vec4(mix(low, top, smoothstep(0., .45, normalize(d).y)), 1.);
      #include <colorspace_fragment>
      }`,
  }), [t]);
  const puffs = useMemo(() => [1, 2, 3, 4, 5].map((s) => cloud(s)), []);
  return (
    <>
      <mesh layers={NOINK} material={mat} renderOrder={-2}><sphereGeometry args={[300, 24, 16]} /></mesh>
      {puffs.map((tex, i) => (
        <mesh key={i} layers={NOINK} renderOrder={-1} position={[-90 + i * 45, 26 + (i % 3) * 14, -160]}>
          <planeGeometry args={[44, 22]} />
          <meshBasicMaterial map={tex} color={t.cloud} transparent depthWrite={false} fog={false} opacity={0.92} />
        </mesh>
      ))}
    </>
  );
};

/** Sun (or moon), ambient colour and haze for the time of day. */
export const Daylight: React.FC<{ time?: Time }> = ({ time = "day" }) => {
  const t = TIMES[time];
  return (
    <>
      <fog attach="fog" args={[t.low, 30, 200]} />
      <hemisphereLight args={[t.sky, t.bounce, t.amb]} />
      <directionalLight position={[9, 14, 10]} intensity={t.power} color={t.sun} castShadow shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0004} shadow-camera-left={-18} shadow-camera-right={18} shadow-camera-top={18} shadow-camera-bottom={-18} />
    </>
  );
};

export const Ground: React.FC = () => {
  const [g, c] = useMemo(() => [grass(), cobbles()], []);
  return (
    <>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[160, 160]} /><Toon map={g} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, -8]} receiveShadow>
        <planeGeometry args={[4.2, 44]} /><Toon map={c} />
      </mesh>
    </>
  );
};

export const Box: React.FC<{ size: V3; at: V3; color: string }> = ({ size, at, color }) => (
  <mesh position={at} castShadow receiveShadow><boxGeometry args={size} /><Toon color={color} /></mesh>
);

export const House: React.FC<{ position: V3; wall?: string; roof?: string; turn?: number; seed?: number }> =
  ({ position, wall = "#ecd7a6", roof = "#b9503c", turn = 0, seed = 1 }) => {
    const tex = useMemo(() => ({ wall: plaster(wall, seed + 2), roof: shingles(roof) }), [wall, roof, seed]);
    const gable = useMemo(() => {
      const s = new THREE.Shape();
      s.moveTo(-1.85, 0); s.lineTo(0, 1.7); s.lineTo(1.85, 0); s.closePath();
      return new THREE.ExtrudeGeometry(s, { depth: 3, bevelEnabled: false });
    }, []);
    return (
      <group position={position} rotation={[0, turn, 0]}>
        <mesh position={[0, 1.6, 0]} castShadow receiveShadow><boxGeometry args={[3.2, 3.2, 2.7]} /><Toon map={tex.wall} /></mesh>
        <mesh geometry={gable} position={[0, 3.2, -1.5]} castShadow receiveShadow><Toon map={tex.roof} /></mesh>
        <Box size={[0.4, 1.1, 0.4]} at={[0.95, 4.4, -0.4]} color="#9a6254" />
        <Box size={[0.95, 1.6, 0.14]} at={[0, 0.8, 1.4]} color="#f3ead8" />
        <Box size={[0.75, 1.45, 0.2]} at={[0, 0.72, 1.42]} color="#7a4a2c" />
        {[[-1.05, 2.3], [0, 2.3], [1.05, 2.3], [-1.05, 0.95], [1.05, 0.95]].map(([x, y]) => (
          <group key={`${x}${y}`} position={[x, y, 1.36]}>
            <Box size={[0.66, 0.72, 0.1]} at={[0, 0, 0]} color="#f3ead8" />
            <Box size={[0.5, 0.56, 0.14]} at={[0, 0, 0]} color="#5f8fb0" />
            <Box size={[0.06, 0.56, 0.17]} at={[0, 0, 0]} color="#f3ead8" />
            <Box size={[0.78, 0.1, 0.24]} at={[0, -0.41, 0.04]} color="#8d6a52" />
          </group>
        ))}
      </group>
    );
  };

export const Tree: React.FC<{ position: V3; scale?: number; seed?: number }> = ({ position, scale = 1, seed = 7 }) => {
  const map = useMemo(() => leaves(seed), [seed]);
  const blobs: [V3, number][] = [[[0, 2.5, 0], 1.05], [[-0.75, 2.05, 0.15], 0.72], [[0.78, 2.15, -0.1], 0.75], [[0.1, 3.3, 0.05], 0.68]];
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 0.9, 0]} castShadow receiveShadow><cylinderGeometry args={[0.18, 0.3, 1.8, 10]} /><Toon color="#8a5a36" /></mesh>
      {blobs.map(([p, r], i) => (
        <mesh key={i} position={p} castShadow receiveShadow><sphereGeometry args={[r, 20, 14]} /><Toon map={map} /></mesh>
      ))}
    </group>
  );
};

export const Fence: React.FC<{ position: V3; length?: number; turn?: number }> = ({ position, length = 4, turn = 0 }) => (
  <group position={position} rotation={[0, turn, 0]}>
    {Array.from({ length: Math.floor(length / 0.4) + 1 }, (_, i) => (
      <Box key={i} size={[0.14, 0.85, 0.08]} at={[i * 0.4 - length / 2, 0.42, 0]} color="#d9b98c" />
    ))}
    <Box size={[length + 0.14, 0.1, 0.06]} at={[0, 0.3, -0.06]} color="#c09a6c" />
    <Box size={[length + 0.14, 0.1, 0.06]} at={[0, 0.65, -0.06]} color="#c09a6c" />
  </group>
);

export const Flowers: React.FC<{ count?: number; seed?: number }> = ({ count = 90, seed = 21 }) => {
  const spots = useMemo(() => {
    const r = rng(seed);
    return Array.from({ length: count }, () => ({
      x: (r() > 0.5 ? 1 : -1) * (2.4 + r() * 4), z: 5 - r() * 16, c: ["#ffd23f", "#ff7b9c", "#ffffff"][Math.floor(r() * 3)],
    }));
  }, [count, seed]);
  return (
    <>
      {spots.map((s, i) => (
        <mesh key={i} position={[s.x, 0.09, s.z]} castShadow><icosahedronGeometry args={[0.08, 0]} /><Toon color={s.c} /></mesh>
      ))}
    </>
  );
};
