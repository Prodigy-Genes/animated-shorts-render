/** Smooth-style test figure (Zara only): turned bodies, tapered limbs, a sculpted head with the drawn face wrapped on it. */
import React, { useMemo } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import type { V3 } from "../../CameraRig";
import { ZARA } from "./cast";
import { faceMap, type Mood } from "./figure";

const SKIN = "#8a5c46", CREAM = "#f1e4cd", SHADE = "#e0cdac", INK = "#1b1620", HAIR = "#140c0d", GOLD = "#f0c75e", WINE = "#7d1f35";

const Mat: React.FC<{ c: string; rough?: number; metal?: number; both?: boolean }> = ({ c, rough = 0.65, metal = 0, both }) =>
  <meshStandardMaterial color={c} roughness={rough} metalness={metal} side={both ? THREE.DoubleSide : THREE.FrontSide} />;
const Gold = () => <Mat c={GOLD} rough={0.22} metal={0.95} />;

/** A shape spun round the upright axis from [radius, height] points; `gap` leaves it open at the front. */
const Turned: React.FC<{ points: [number, number][]; c: string; z?: number; gap?: number; rough?: number; at?: V3 }> = ({ points, c, z = 1, gap = 0, rough, at }) => {
  const g = useMemo(() => {
    const curve = new THREE.SplineCurve(points.map(([r, y]) => new THREE.Vector2(r, y)));
    return new THREE.LatheGeometry(curve.getPoints(48), 56, gap / 2, Math.PI * 2 - gap);
  }, []);
  return <mesh geometry={g} position={at} scale={[1, 1, z]} castShadow receiveShadow><Mat c={c} rough={rough} both /></mesh>;
};

/** A smooth limb or lock of hair through some points, changing thickness along the way, rounded at both ends. */
const Limb: React.FC<{ points: V3[]; radii: number[]; c: string; rough?: number; metal?: number }> = ({ points, radii, c, rough, metal }) => {
  const { g, ends } = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)), false, "catmullrom", 0.35);
    const seg = 48, sides = 20;
    const g = new THREE.TubeGeometry(curve, seg, 1, sides);
    const pos = g.attributes.position as THREE.BufferAttribute;
    const radius = (t: number) => {
      const k = t * (radii.length - 1), i = Math.min(radii.length - 2, Math.floor(k));
      return radii[i] + (radii[i + 1] - radii[i]) * (k - i);
    };
    for (let i = 0; i <= seg; i++) {
      const c0 = curve.getPointAt(i / seg), r = radius(i / seg);
      for (let j = 0; j <= sides; j++) {
        const n = i * (sides + 1) + j;
        const v = new THREE.Vector3().fromBufferAttribute(pos, n).sub(c0).multiplyScalar(r).add(c0);
        pos.setXYZ(n, v.x, v.y, v.z);
      }
    }
    g.computeVertexNormals();
    return { g, ends: [[points[0], radii[0]], [points[points.length - 1], radii[radii.length - 1]]] as [V3, number][] };
  }, []);
  return (
    <group>
      <mesh geometry={g} castShadow receiveShadow><Mat c={c} rough={rough} metal={metal} /></mesh>
      {ends.map(([p, r], i) => <mesh key={i} position={p} castShadow><sphereGeometry args={[r, 20, 14]} /><Mat c={c} rough={rough} metal={metal} /></mesh>)}
    </group>
  );
};

const Orb: React.FC<{ r: number; at: V3; c: string; s?: V3; rot?: V3; rough?: number; metal?: number }> = ({ r, at, c, s, rot, rough, metal }) => (
  <mesh position={at} scale={s} rotation={rot} castShadow><sphereGeometry args={[r, 28, 20]} /><Mat c={c} rough={rough} metal={metal} /></mesh>
);

const BAG = new RoundedBoxGeometry(0.14, 0.2, 0.32, 5, 0.05);
const R = 0.3;
/** Turns a ball into a head: narrower jaw, soft chin, a little taller than wide. */
const sculpt = (g: THREE.BufferGeometry) => {
  const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), t = Math.max(0, -y / R);
    p.setXYZ(i, x * 0.95 * (1 - 0.3 * t * t), y * 1.12, z * (1 - 0.1 * t * t) + (z > 0 ? 0.035 * t * t : 0));
  }
  g.computeVertexNormals();
  return g;
};

const Head: React.FC<{ mood: Mood }> = ({ mood }) => {
  const g = useMemo(() => ({
    skull: sculpt(new THREE.SphereGeometry(R, 64, 48)),
    face: sculpt(new THREE.SphereGeometry(R * 1.006, 48, 48, Math.PI / 2 - 0.95, 1.9, 0.72, 1.72)),
    crown: sculpt(new THREE.SphereGeometry(R * 1.085, 64, 24, 0, Math.PI * 2, 0, 0.82)),
    back: sculpt(new THREE.SphereGeometry(R * 1.075, 64, 40, Math.PI / 2 + 1.02, Math.PI * 2 - 2.04, 0, 2.2)),
  }), []);
  return (
    <group>
      <mesh geometry={g.skull} castShadow receiveShadow><Mat c={SKIN} rough={0.55} /></mesh>
      <mesh geometry={g.face}><meshBasicMaterial map={faceMap(ZARA, mood)} transparent depthWrite={false} toneMapped={false} /></mesh>
      <Orb r={0.019} at={[0, -0.05, 0.298]} c={SKIN} s={[0.95, 0.9, 0.6]} rough={0.6} />
      <mesh geometry={g.crown} castShadow><Mat c={HAIR} rough={0.3} both /></mesh>
      <mesh geometry={g.back} castShadow><Mat c={HAIR} rough={0.3} both /></mesh>
      {[-1, 1].map((s) => (
        <group key={s}>
          <Orb r={0.06} at={[0.285 * s, -0.03, -0.01]} c={SKIN} s={[0.5, 1, 0.8]} />
          <mesh position={[0.31 * s, -0.17, 0.02]} rotation={[0, Math.PI / 2 - 0.3 * s, 0]} castShadow><torusGeometry args={[0.078, 0.012, 12, 40]} /><Gold /></mesh>
        </group>
      ))}
      {/* swept fringe from the parting, then one fine loose lock each side */}
      {[0, 1, 2, 3].map((i) => (
        <Limb key={i} points={[[0.11, 0.34 - i * 0.004, 0.12 + i * 0.035], [-0.04, 0.33 - i * 0.022, 0.2 + i * 0.025], [-0.19, 0.24 - i * 0.03, 0.205 + i * 0.008], [-0.285, 0.08 - i * 0.03, 0.14]]} radii={[0.02, 0.05 - i * 0.006, 0.042 - i * 0.005, 0.008]} c={HAIR} rough={0.3} />
      ))}
      <Limb points={[[0.11, 0.34, 0.16], [0.23, 0.26, 0.19], [0.295, 0.08, 0.15], [0.3, -0.05, 0.12]]} radii={[0.03, 0.045, 0.028, 0.008]} c={HAIR} rough={0.3} />
      {[-1, 1].map((s) => <Limb key={s} points={[[0.27 * s, 0.1, 0.13], [0.3 * s, -0.12, 0.13], [0.275 * s, -0.29, 0.14], [0.3 * s, -0.43, 0.13]]} radii={[0.012, 0.011, 0.009, 0.003]} c={HAIR} rough={0.3} />)}
      {/* high ponytail */}
      <mesh position={[0, 0.32, -0.19]} rotation={[0.95, 0, 0]}><torusGeometry args={[0.09, 0.028, 12, 40]} /><Gold /></mesh>
      {[-2, -1, 0, 1, 2].map((i) => (
        <Limb key={i} points={[[i * 0.025, 0.32, -0.19], [i * 0.04, 0.52 - Math.abs(i) * 0.02, -0.36], [i * 0.09, 0.22, -0.55], [i * 0.1, -0.35, -0.46], [i * 0.075, -0.85 + Math.abs(i) * 0.06, -0.36]]} radii={[0.055, 0.085, 0.075, 0.05, 0.008]} c={HAIR} rough={0.28} />
      ))}
      {/* shades pushed up */}
      <group position={[0, 0.365, 0.235]} rotation={[-0.95, 0, 0]}>
        {[-1, 1].map((s) => (
          <group key={s} position={[0.105 * s, 0, 0]} rotation={[0, 0.3 * s, 0.08 * s]}>
            <mesh scale={[1.4, 0.85, 0.22]}><sphereGeometry args={[0.065, 28, 18]} /><Mat c="#1b1424" rough={0.06} metal={0.7} /></mesh>
            <mesh scale={[1.4, 0.85, 1]}><torusGeometry args={[0.066, 0.007, 8, 40]} /><Gold /></mesh>
          </group>
        ))}
        <Limb points={[[-0.035, 0.015, 0.02], [0, 0.03, 0.035], [0.035, 0.015, 0.02]]} radii={[0.007, 0.007]} c={GOLD} rough={0.2} metal={0.95} />
      </group>
    </group>
  );
};

/** Palm, four fingers and a thumb. Fingers hang down, curled by `curl`. */
const Hand: React.FC<{ at: V3; side: 1 | -1; curl?: number; rot?: V3; children?: React.ReactNode }> = ({ at, side, curl = 0.3, rot, children }) => (
  <group position={at} rotation={rot}>
    <Orb r={0.062} at={[0, -0.045, 0]} c={SKIN} s={[0.95, 1.15, 0.6]} />
    {[-1.5, -0.5, 0.5, 1.5].map((i) => (
      <React.Fragment key={i}>
        <Limb points={[[i * 0.028, -0.08, 0], [i * 0.031, -0.135, curl * 0.035], [i * 0.031, -0.165, curl * 0.1]]} radii={[0.017, 0.015, 0.012]} c={SKIN} rough={0.55} />
        <Orb r={0.011} at={[i * 0.031, -0.176, curl * 0.108]} c={WINE} rough={0.2} />
      </React.Fragment>
    ))}
    <Limb points={[[-side * 0.045, -0.02, 0.01], [-side * 0.078, -0.07, 0.035], [-side * 0.075, -0.11, 0.055]]} radii={[0.022, 0.018, 0.013]} c={SKIN} rough={0.55} />
    {children}
  </group>
);

export const SmoothZara: React.FC<{ position?: V3; turn?: number; mood?: Mood; holdR?: React.ReactNode }> = ({ position = [0, 0, 0], turn = 0, mood = "smirk", holdR }) => (
  <group position={position} rotation={[0, turn, 0]}>
    {/* trousers: fitted at the knee, flaring over the heels */}
    {[-1, 1].map((s) => (
      <group key={s}>
        <Turned at={[0.14 * s, 0, 0]} z={0.86} c={CREAM} points={[[0.195, 0.09], [0.15, 0.3], [0.108, 0.62], [0.118, 0.85], [0.132, 1.08], [0.11, 1.24]]} />
        <group position={[0.14 * s, 0, 0]} rotation={[0, 0.14 * s, 0]}>
          <Limb points={[[0, 0.07, 0.04], [0, 0.045, 0.17], [0, 0.025, 0.27]]} radii={[0.07, 0.05, 0.016]} c="#c9a24b" rough={0.18} metal={0.85} />
          <Limb points={[[0, 0.11, -0.07], [0, 0.01, -0.09]]} radii={[0.028, 0.012]} c="#c9a24b" rough={0.18} metal={0.85} />
        </group>
      </group>
    ))}
    <Turned z={0.7} c={CREAM} points={[[0.04, 0.99], [0.2, 1.05], [0.262, 1.17], [0.252, 1.28], [0.205, 1.43]]} />
    <Turned z={0.7} c="#8a6a33" rough={0.35} points={[[0.226, 1.365], [0.215, 1.41], [0.206, 1.435]]} />
    <mesh position={[0, 1.398, 0.158]}><boxGeometry args={[0.09, 0.055, 0.02]} /><Gold /></mesh>
    {/* top, then the open jacket over it */}
    <Turned z={0.68} c={INK} points={[[0.2, 1.4], [0.19, 1.5], [0.24, 1.76], [0.25, 1.9], [0.2, 2.0], [0.075, 2.06]]} />
    <Turned z={0.72} c={CREAM} gap={0.85} points={[[0.262, 1.3], [0.222, 1.5], [0.27, 1.76], [0.285, 1.9], [0.235, 2.01], [0.11, 2.065]]} />
    {[-1, 1].map((s) => (
      <group key={s}>
        <Limb points={[[0.06 * s, 2.06, 0.07], [0.125 * s, 1.93, 0.175], [0.1 * s, 1.76, 0.19], [0.085 * s, 1.63, 0.17]]} radii={[0.02, 0.04, 0.03, 0.008]} c={SHADE} />
        <Limb points={[[0.09 * s, 1.63, 0.165], [0.092 * s, 1.5, 0.152], [0.112 * s, 1.31, 0.172]]} radii={[0.011, 0.011]} c={SHADE} />
      </group>
    ))}
    {[1.56, 1.47].map((y) => <Orb key={y} r={0.02} at={[0.115, y, 0.16]} c={GOLD} rough={0.2} metal={0.95} />)}
    {/* neck and chain */}
    <Limb points={[[0, 1.98, 0], [0, 2.2, 0.01]]} radii={[0.075, 0.068]} c={SKIN} rough={0.55} />
    <Limb points={[[-0.085, 2.05, 0.06], [-0.06, 1.93, 0.17], [0, 1.85, 0.19], [0.06, 1.93, 0.17], [0.085, 2.05, 0.06]]} radii={[0.008, 0.008]} c={GOLD} rough={0.2} metal={0.95} />
    <Orb r={0.028} at={[0, 1.825, 0.195]} c={GOLD} s={[1, 1.3, 0.6]} rough={0.15} metal={1} />
    {/* left arm relaxed, bag in hand */}
    <Limb points={[[-0.245, 1.93, -0.01], [-0.36, 1.68, -0.04], [-0.39, 1.46, 0.01], [-0.4, 1.3, 0.07]]} radii={[0.092, 0.07, 0.058, 0.047]} c={CREAM} />
    <mesh position={[-0.398, 1.315, 0.065]} rotation={[Math.PI / 2 - 0.35, 0, 0]}><torusGeometry args={[0.052, 0.011, 10, 32]} /><Gold /></mesh>
    <Hand at={[-0.402, 1.29, 0.08]} side={-1} curl={0.9} rot={[0, -0.5, -0.08]}>
      <group position={[0, -0.16, 0.03]}>
        <mesh position={[0, -0.02, 0]} rotation={[0, Math.PI / 2, 0]}><torusGeometry args={[0.095, 0.013, 10, 40, Math.PI]} /><Gold /></mesh>
        <mesh geometry={BAG} position={[0, -0.14, 0]} castShadow><Mat c={WINE} rough={0.22} /></mesh>
        <mesh position={[-0.072, -0.08, 0]}><boxGeometry args={[0.012, 0.012, 0.28]} /><Gold /></mesh>
        <Orb r={0.022} at={[-0.078, -0.09, 0]} c={GOLD} rough={0.15} metal={1} />
      </group>
    </Hand>
    {/* right arm lifts the key */}
    <Limb points={[[0.245, 1.93, -0.01], [0.38, 1.7, -0.03], [0.43, 1.56, 0.06], [0.4, 1.66, 0.22], [0.36, 1.77, 0.31]]} radii={[0.092, 0.07, 0.06, 0.052, 0.046]} c={CREAM} />
    <Hand at={[0.352, 1.79, 0.325]} side={1} curl={1} rot={[Math.PI - 0.5, 0.3, 0.15]}>
      <group position={[0, -0.14, 0.04]} rotation={[Math.PI - 0.3, 0, 0]}>{holdR}</group>
    </Hand>
    <group position={[0, 2.46, 0.02]} rotation={[0.02, -0.06, 0.07]}><Head mood={mood} /></group>
  </group>
);
