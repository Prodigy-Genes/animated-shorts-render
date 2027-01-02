/** The town every episode shares: rounded detailed blocks, depth, and windows and lamps that light up after dark. */
import React, { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import type { V3 } from "../CameraRig";
import { rng } from "../paint";
import { Atmosphere, type Time } from "./look";
import { rounded } from "./rig";

export type { Time };

export const Cube: React.FC<{ size: V3; at: V3; color: string; cast?: boolean; r?: number; turn?: V3 }> =
  ({ size, at, color, cast = true, r = 0.04, turn }) => (
    <mesh geometry={rounded(size[0], size[1], size[2], r)} position={at} rotation={turn} castShadow={cast} receiveShadow>
      <meshStandardMaterial color={color} roughness={0.7} />
    </mesh>
  );

/** A surface that gives off light; power above 1 blooms. */
export const Glow: React.FC<{ color: string; power?: number; opacity?: number }> = ({ color, power = 2.5, opacity = 1 }) => (
  <meshBasicMaterial color={new THREE.Color(color).multiplyScalar(power)} transparent={opacity < 1} opacity={opacity} depthWrite={opacity >= 1} />
);

const Pane: React.FC<{ at: V3; lit: boolean; shutter: string }> = ({ at, lit, shutter }) => (
  <group position={at}>
    <Cube size={[0.86, 0.86, 0.1]} at={[0, 0, 0]} color="#fff8ee" />
    <mesh position={[0, 0, 0.056]}>
      <planeGeometry args={[0.66, 0.66]} />
      {lit ? <Glow color="#ffc56b" power={1.5} /> : <meshStandardMaterial color="#4d9fd6" roughness={0.08} metalness={0.55} />}
    </mesh>
    <Cube size={[0.05, 0.66, 0.04]} at={[0, 0, 0.07]} color="#fff8ee" />
    <Cube size={[0.66, 0.05, 0.04]} at={[0, 0, 0.07]} color="#fff8ee" />
    <Cube size={[0.2, 0.86, 0.08]} at={[-0.56, 0, 0]} color={shutter} />
    <Cube size={[0.2, 0.86, 0.08]} at={[0.56, 0, 0]} color={shutter} />
    <Cube size={[1.0, 0.12, 0.24]} at={[0, -0.49, 0.06]} color="#d9cfc0" />
  </group>
);

const House: React.FC<{ x: number; z: number; wall: string; roof: string; h: number; lit: boolean }> = ({ x, z, wall, roof, h, lit }) => {
  const gable = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(-1.72, 0); s.lineTo(0, 1.35); s.lineTo(1.72, 0); s.closePath();
    return new THREE.ExtrudeGeometry(s, { depth: 2.2, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelSegments: 2 });
  }, []);
  return (
    <group position={[x, 0, z]}>
      <Cube size={[2.9, h, 2.1]} at={[0, h / 2, 0]} color={wall} r={0.08} />
      <Cube size={[3.02, 0.3, 2.22]} at={[0, 0.15, 0]} color="#8d8798" />
      <mesh geometry={gable} position={[0, h, -1.1]} castShadow receiveShadow><meshStandardMaterial color={wall} roughness={0.75} /></mesh>
      {[-1, 1].map((s) => (
        <group key={s} position={[s * 0.9, h + 0.71, 0]} rotation={[0, 0, -s * 0.667]}>
          <Cube size={[2.34, 0.2, 2.55]} at={[0, 0, 0]} color={roof} />
          {[-0.75, -0.25, 0.25, 0.75].map((i) => <Cube key={i} size={[0.07, 0.07, 2.57]} at={[i, 0.11, 0]} color={roof} />)}
        </group>
      ))}
      <Cube size={[0.34, 0.9, 0.34]} at={[0.85, h + 1.15, -0.4]} color="#a5665a" />
      <Cube size={[0.44, 0.14, 0.44]} at={[0.85, h + 1.62, -0.4]} color="#6d4038" />
      <Cube size={[0.92, 1.42, 0.1]} at={[-0.68, 0.71, 1.06]} color="#fff8ee" />
      <Cube size={[0.72, 1.3, 0.12]} at={[-0.68, 0.66, 1.09]} color={roof} />
      <mesh position={[-0.44, 0.66, 1.17]}><sphereGeometry args={[0.055, 12, 10]} /><meshStandardMaterial color="#ffd45e" metalness={0.8} roughness={0.25} /></mesh>
      <Cube size={[1.2, 0.12, 0.7]} at={[-0.68, 1.56, 1.34]} color={roof} turn={[0.28, 0, 0]} />
      <Cube size={[1.1, 0.14, 0.45]} at={[-0.68, 0.07, 1.34]} color="#cfc8d8" />
      <Pane at={[0.62, 1.0, 1.07]} lit={lit} shutter={roof} />
      {h > 2.9 && <Pane at={[-0.66, h - 0.72, 1.07]} lit={false} shutter={roof} />}
      {h > 2.9 && <Pane at={[0.66, h - 0.72, 1.07]} lit={lit} shutter={roof} />}
    </group>
  );
};

const Tree: React.FC<{ x: number; z: number; s?: number }> = ({ x, z, s = 1 }) => (
  <group position={[x, 0, z]} scale={s}>
    <Cube size={[0.34, 1.3, 0.34]} at={[0, 0.65, 0]} color="#8a5a36" r={0.1} />
    <Cube size={[1.35, 0.95, 1.35]} at={[0, 1.65, 0]} color="#37a455" r={0.28} />
    <Cube size={[0.95, 0.75, 0.95]} at={[0.18, 2.3, 0.1]} color="#45bd63" r={0.24} />
    <Cube size={[0.6, 0.5, 0.6]} at={[-0.3, 2.62, -0.05]} color="#62d477" r={0.18} />
  </group>
);

const Lamp: React.FC<{ x: number; z: number; on: boolean }> = ({ x, z, on }) => (
  <group position={[x, 0, z]}>
    <Cube size={[0.3, 0.16, 0.3]} at={[0, 0.08, 0]} color="#2e2a42" />
    <mesh position={[0, 1.55, 0]} castShadow><cylinderGeometry args={[0.055, 0.075, 3, 10]} /><meshStandardMaterial color="#38334f" metalness={0.6} roughness={0.4} /></mesh>
    <Cube size={[0.42, 0.09, 0.42]} at={[0, 3.36, 0]} color="#2e2a42" />
    <mesh position={[0, 3.17, 0]}><boxGeometry args={[0.28, 0.28, 0.28]} />{on ? <Glow color="#ffd27a" power={4} /> : <meshStandardMaterial color="#fdf3d8" />}</mesh>
    {on && <pointLight position={[0, 3, 0.2]} color="#ffc56b" intensity={9} distance={7} />}
  </group>
);

const Fence: React.FC<{ x: number; z: number; n: number }> = ({ x, z, n }) => (
  <group position={[x, 0, z]}>
    {Array.from({ length: n }, (_, i) => <Cube key={i} size={[0.12, 0.62, 0.07]} at={[i * 0.28, 0.31, 0]} color="#fff4e2" />)}
    <Cube size={[n * 0.28, 0.07, 0.05]} at={[((n - 1) * 0.28) / 2, 0.42, -0.05]} color="#e8d9bf" />
  </group>
);

/** Thousands of small things drawn in one go: grass blades and flower heads on the lawns. */
const Scatter: React.FC<{ count: number; size: V3; colors: string[]; seed: number; y: number }> = ({ count, size, colors, seed, y }) => {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const r = rng(seed), m = new THREE.Object3D(), c = new THREE.Color();
    for (let i = 0; i < count; i++) {
      // the lawn strips in front of the sidewalk and between road and houses
      const back = r() > 0.35;
      m.position.set(-13 + r() * 26, y, back ? -4.8 - r() * 1.4 : 2.95 + r() * 5);
      m.rotation.set(0, r() * 3, (r() - 0.5) * 0.4);
      m.scale.setScalar(0.6 + r() * 0.8);
      m.updateMatrix();
      ref.current!.setMatrixAt(i, m.matrix);
      ref.current!.setColorAt(i, c.set(colors[Math.floor(r() * colors.length)]));
    }
    ref.current!.instanceMatrix.needsUpdate = true;
    ref.current!.instanceColor!.needsUpdate = true;
  }, [count, colors, seed, y]);
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, count]} receiveShadow frustumCulled={false}>
      <boxGeometry args={size} /><meshStandardMaterial roughness={0.8} />
    </instancedMesh>
  );
};
const GRASS = ["#4fb35f", "#6bd072", "#3f9a54"], PETALS = ["#ffd93b", "#ff7b9c", "#ffffff", "#b58cff"];

const Cloud: React.FC<{ at: V3; s?: number }> = ({ at, s = 1 }) => (
  <group position={at} scale={s}>
    {[[0, 0, 2.3], [-2.4, -0.5, 1.6], [2.5, -0.4, 1.7], [1.0, 0.7, 1.5], [-1.1, 0.6, 1.4]].map(([x, y, r], i) => (
      <mesh key={i} position={[x, y, 0]} scale={[1, 0.78, 0.7]}><sphereGeometry args={[r, 20, 14]} /><meshBasicMaterial color="#ffffff" fog={false} /></mesh>
    ))}
  </group>
);

/** Far hills and roofs, softened by haze, so the street sits in a place. */
const Distance: React.FC = () => (
  <>
    {[[-26, 9, "#4f9a78"], [-9, 7, "#5aa985"], [10, 10, "#478f72"], [27, 8, "#55a27f"]].map(([x, r, c]) => (
      <mesh key={x} position={[x as number, -1.5, -34]} scale={[1.7, 0.8, 0.6]}><sphereGeometry args={[r as number, 24, 16]} /><meshStandardMaterial color={c as string} roughness={1} /></mesh>
    ))}
    {Array.from({ length: 13 }, (_, i) => (
      <group key={i} position={[-18 + i * 3, 0, -15 - (i % 3) * 1.5]}>
        <Cube size={[2.2, 2.6 + (i % 4) * 0.7, 1.6]} at={[0, 1.3 + (i % 4) * 0.35, 0]} color={["#c9a6d8", "#a7c4e8", "#f0c3a0", "#b8dcb4"][i % 4]} cast={false} />
        <mesh position={[0, 3.1 + (i % 4) * 0.7, 0]} rotation={[0, Math.PI / 4, 0]}><coneGeometry args={[1.75, 1.1, 4]} /><meshStandardMaterial color={["#8a5a9e", "#56719c", "#b0685a", "#5a9474"][i % 4]} /></mesh>
      </group>
    ))}
  </>
);

/** Paving stones, each a little different, with dark joints between them. */
const Paving: React.FC = () => {
  const ref = useRef<THREE.InstancedMesh>(null);
  const across = 40, deep = 4;
  useLayoutEffect(() => {
    const r = rng(21), m = new THREE.Object3D(), c = new THREE.Color();
    for (let i = 0; i < across * deep; i++) {
      const x = i % across, z = Math.floor(i / across);
      m.position.set(-22 + x * 1.1 + (z % 2) * 0.55, -0.046 + r() * 0.006, -1.05 + z * 1.1);
      m.updateMatrix();
      ref.current!.setMatrixAt(i, m.matrix);
      ref.current!.setColorAt(i, c.set("#a9a6b8").offsetHSL((r() - 0.5) * 0.03, 0, (r() - 0.5) * 0.09));
    }
    ref.current!.instanceMatrix.needsUpdate = true;
    ref.current!.instanceColor!.needsUpdate = true;
  }, []);
  return (
    <>
      <Cube size={[44, 0.05, 4.4]} at={[0, -0.04, 0.6]} color="#5f5b70" cast={false} r={0.01} />
      <instancedMesh ref={ref} args={[rounded(1.06, 0.1, 1.06, 0.035), undefined, across * deep]} receiveShadow frustumCulled={false}>
        <meshStandardMaterial roughness={0.82} />
      </instancedMesh>
    </>
  );
};

/** Sidewalk (z around 0) with road behind it and a row of houses. dim darkens everything for power moments. */
export const Street: React.FC<{ time?: Time; dim?: number; children?: React.ReactNode }> = ({ time = "morning", dim = 0, children }) => {
  const dark = time === "night" || time === "evening";
  return (
    <>
      <Atmosphere time={time} dim={dim} />
      <Cube size={[80, 0.2, 80]} at={[0, -0.12, 0]} color="#57b862" cast={false} />
      <Paving />
      <Cube size={[44, 0.16, 0.24]} at={[0, 0.0, -1.7]} color="#e2e4ec" />
      <Cube size={[44, 0.16, 0.24]} at={[0, 0.0, -4.55]} color="#e2e4ec" />
      <Cube size={[44, 0.1, 2.65]} at={[0, -0.06, -3.12]} color="#4a4e62" cast={false} r={0.01} />
      {Array.from({ length: 16 }, (_, i) => <Cube key={i} size={[1.1, 0.02, 0.12]} at={[-18 + i * 2.4, 0.0, -3.12]} color="#ffd93b" cast={false} r={0} />)}
      <Scatter count={1400} size={[0.035, 0.16, 0.035]} colors={GRASS} seed={3} y={0.06} />
      <Scatter count={130} size={[0.09, 0.09, 0.09]} colors={PETALS} seed={11} y={0.1} />
      <House x={-6.8} z={-7.4} wall="#ffd575" roof="#d9454f" h={2.8} lit={dark} />
      <House x={-3.2} z={-8} wall="#86dcee" roof="#3d5da8" h={3.5} lit={dark} />
      <House x={0.6} z={-7.4} wall="#ffabc6" roof="#7a4cbf" h={2.6} lit={dark} />
      <House x={4.4} z={-8.1} wall="#bdee98" roof="#2f8a68" h={3.3} lit={dark} />
      <House x={8.1} z={-7.4} wall="#ffba8c" roof="#a04440" h={2.8} lit={dark} />
      <Fence x={-5.2} z={-5.6} n={9} />
      <Fence x={2} z={-5.6} n={9} />
      <Tree x={-5} z={-5.9} />
      <Tree x={2.5} z={-6.1} s={1.15} />
      <Tree x={10} z={-5.8} />
      <Lamp x={-2.5} z={-1.45} on={dark} />
      <Lamp x={3.1} z={-1.45} on={dark} />
      <Distance />
      {time !== "night" && (
        <>
          <Cloud at={[-17, 16, -48]} />
          <Cloud at={[13, 21, -52]} s={1.2} />
          <Cloud at={[2, 12, -55]} s={0.8} />
        </>
      )}
      {children}
    </>
  );
};

/** A room with a window, floorboards and a warm lamp: bedroom or office, depending on what is put in it. */
export const Indoors: React.FC<{ time?: Time; dim?: number; wall: string; floor: string; children?: React.ReactNode }> =
  ({ time = "morning", dim = 0, wall, floor, children }) => (
    <>
      <Atmosphere time={time} dim={dim} fog={false} />
      <Cube size={[14, 0.2, 14]} at={[0, -0.11, 0]} color={floor} cast={false} />
      {Array.from({ length: 15 }, (_, i) => <Cube key={i} size={[0.025, 0.012, 14]} at={[-7 + i, 0, 0]} color="#6c6478" cast={false} r={0} />)}
      <Cube size={[14, 10, 0.2]} at={[0, 5, -2.6]} color={wall} cast={false} />
      <Cube size={[14, 0.28, 0.12]} at={[0, 0.14, -2.45]} color="#ffffff" />
      <Cube size={[14, 0.1, 0.09]} at={[0, 1.15, -2.47]} color="#ffffff" />
      <group position={[1.9, 2.55, -2.46]}>
        <Cube size={[1.5, 1.7, 0.08]} at={[0, 0, 0]} color="#ffffff" />
        <mesh position={[0, 0, 0.05]}><planeGeometry args={[1.3, 1.5]} /><Glow color={time === "night" ? "#2b3a8c" : "#bfe6ff"} power={1.15} /></mesh>
        <Cube size={[0.07, 1.5, 0.05]} at={[0, 0, 0.07]} color="#ffffff" />
        <Cube size={[1.3, 0.07, 0.05]} at={[0, 0, 0.07]} color="#ffffff" />
        <Cube size={[0.34, 1.9, 0.12]} at={[-0.9, -0.05, 0.08]} color="#e5657a" r={0.12} />
        <Cube size={[0.34, 1.9, 0.12]} at={[0.9, -0.05, 0.08]} color="#e5657a" r={0.12} />
      </group>
      {children}
    </>
  );

export const AlarmClock: React.FC<{ position: V3; ring?: number; scale?: number }> = ({ position, ring = 0, scale = 1 }) => (
  <group position={position} scale={scale} rotation={[0, 0, ring ? Math.sin(ring * 2.4) * 0.16 : 0]}>
    <Cube size={[0.9, 0.9, 0.4]} at={[0, 0.55, 0]} color="#e5484d" r={0.18} />
    <mesh position={[0, 0.55, 0.205]}><circleGeometry args={[0.34, 32]} /><meshStandardMaterial color="#ffffff" /></mesh>
    <Cube size={[0.05, 0.24, 0.02]} at={[0, 0.66, 0.22]} color="#14101f" />
    <Cube size={[0.2, 0.05, 0.02]} at={[0.08, 0.55, 0.22]} color="#14101f" />
    <Cube size={[0.32, 0.2, 0.3]} at={[-0.34, 1.1, 0]} color="#ffd93b" r={0.1} />
    <Cube size={[0.32, 0.2, 0.3]} at={[0.34, 1.1, 0]} color="#ffd93b" r={0.1} />
    <Cube size={[0.14, 0.16, 0.2]} at={[-0.3, 0.06, 0]} color="#14101f" />
    <Cube size={[0.14, 0.16, 0.2]} at={[0.3, 0.06, 0]} color="#14101f" />
  </group>
);

export const LunchBox: React.FC<{ position: V3; color?: string }> = ({ position, color = "#ffd93b" }) => (
  <group position={position}>
    <Cube size={[0.2, 0.3, 0.42]} at={[0, 0, 0]} color={color} r={0.07} />
    <Cube size={[0.08, 0.1, 0.2]} at={[0, 0.19, 0]} color="#14101f" />
  </group>
);
