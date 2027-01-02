/** Zara's supercar, our own design: wedge body, glass canopy, scissor doors, spoked wheels. Nose points to +z. */
import React, { useMemo } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import type { V3 } from "../../CameraRig";

const PAINT = "#c81e5b";
const Paint: React.FC<{ c?: string }> = ({ c = PAINT }) => <meshPhysicalMaterial color={c} metalness={0.55} roughness={0.26} clearcoat={1} clearcoatRoughness={0.06} />;
const Gloss: React.FC<{ c?: string }> = ({ c = "#121017" }) => <meshStandardMaterial color={c} roughness={0.25} metalness={0.5} />;
const Chrome: React.FC<{ c?: string }> = ({ c = "#e7e9f2" }) => <meshStandardMaterial color={c} roughness={0.16} metalness={1} />;
const Lamp: React.FC<{ c: string; k: number }> = ({ c, k }) => <meshBasicMaterial color={new THREE.Color(c).multiplyScalar(k)} />;

const Block: React.FC<{ s: V3; at: V3; rot?: V3; r?: number; children: React.ReactNode }> = ({ s, at, rot, r = 0.03, children }) => {
  const g = useMemo(() => new RoundedBoxGeometry(s[0], s[1], s[2], 3, Math.min(r, Math.min(...s) / 2.05)), [s[0], s[1], s[2], r]);
  return <mesh geometry={g} position={at} rotation={rot} castShadow receiveShadow>{children}</mesh>;
};

/** A side outline in (length, height), pulled across the car's width. */
const useProfile = (draw: (s: THREE.Shape) => void, width: number, bevel: number) => useMemo(() => {
  const shape = new THREE.Shape();
  draw(shape);
  const g = new THREE.ExtrudeGeometry(shape, { depth: width - bevel * 2, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 4, curveSegments: 28 });
  g.translate(0, 0, -(width - bevel * 2) / 2);
  g.rotateY(-Math.PI / 2);
  g.computeVertexNormals();
  return g;
}, []);

const Wheel: React.FC<{ at: V3; side: -1 | 1; r: number }> = ({ at, side, r }) => (
  <group position={at}>
    <mesh rotation={[0, Math.PI / 2, 0]} castShadow><torusGeometry args={[r - 0.11, 0.11, 18, 48]} /><meshStandardMaterial color="#14121a" roughness={0.85} /></mesh>
    <mesh rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[r - 0.17, r - 0.17, 0.14, 40]} /><Gloss c="#201d29" /></mesh>
    <group position={[side * 0.1, 0, 0]} rotation={[0, side * Math.PI / 2, 0]}>
      <mesh><torusGeometry args={[r - 0.17, 0.022, 10, 48]} /><Chrome /></mesh>
      {[0, 1, 2, 3, 4].map((i) => (
        <group key={i} rotation={[0, 0, (i / 5) * Math.PI * 2]}>
          {[-0.14, 0.14].map((a) => <mesh key={a} position={[Math.sin(a) * (r - 0.17) / 2, (r - 0.17) / 2, 0]} rotation={[0, 0, -a]}><boxGeometry args={[0.032, r - 0.18, 0.03]} /><Chrome /></mesh>)}
        </group>
      ))}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.01]}><cylinderGeometry args={[0.062, 0.062, 0.06, 20]} /><Chrome c="#f0c75e" /></mesh>
    </group>
    <mesh position={[side * 0.02, 0.12, 0.12]} rotation={[0.8, 0, 0]}><boxGeometry args={[0.08, 0.1, 0.18]} /><Gloss c="#f0c75e" /></mesh>
  </group>
);

export const SuperCar: React.FC<{ position?: V3; turn?: number; door?: number; lights?: number }> = ({ position = [0, 0, 0], turn = 0, door = 0, lights = 1 }) => {
  const R = 0.44, FRONT = 1.45, REAR = -1.4;
  const body = useProfile((s) => {
    s.moveTo(-2.25, 0.34);
    s.lineTo(REAR - 0.54, 0.26); s.absarc(REAR, R, 0.54, Math.PI + 0.33, -0.33, true);
    s.lineTo(FRONT - 0.54, 0.24); s.absarc(FRONT, R, 0.54, Math.PI + 0.33, -0.33, true);
    s.lineTo(2.3, 0.27); s.quadraticCurveTo(2.48, 0.32, 2.4, 0.46);
    s.quadraticCurveTo(2.0, 0.66, 1.45, 0.98); s.quadraticCurveTo(1.0, 0.99, 0.72, 0.9);
    s.lineTo(-0.9, 0.93); s.quadraticCurveTo(-1.45, 1.14, -2.18, 1.0);
    s.quadraticCurveTo(-2.36, 0.72, -2.25, 0.34);
  }, 1.92, 0.12);
  const canopy = useProfile((s) => {
    s.moveTo(0.9, 0.88); s.quadraticCurveTo(0.2, 1.4, -0.36, 1.43); s.quadraticCurveTo(-0.95, 1.4, -1.55, 1.02); s.lineTo(-1.5, 0.88); s.lineTo(0.9, 0.88);
  }, 1.42, 0.14);
  const roof = useProfile((s) => {
    s.moveTo(0.16, 1.35); s.quadraticCurveTo(-0.36, 1.5, -0.92, 1.33); s.quadraticCurveTo(-0.36, 1.41, 0.16, 1.35);
  }, 1.04, 0.03);
  return (
    <group position={position} rotation={[0, turn, 0]}>
      <mesh geometry={body} castShadow receiveShadow><Paint /></mesh>
      <mesh geometry={canopy} castShadow><meshPhysicalMaterial color="#14202f" metalness={0.4} roughness={0.04} clearcoat={1} /></mesh>
      <mesh geometry={roof} castShadow><Paint /></mesh>
      {[-1, 1].map((s) => (
        <group key={s}>
          <Wheel at={[s * 0.93, R, FRONT]} side={s as 1 | -1} r={R} />
          <Wheel at={[s * 0.93, R, REAR]} side={s as 1 | -1} r={R} />
          {/* headlights: a dark slot with a bright blade */}
          <Block s={[0.52, 0.09, 0.26]} at={[s * 0.56, 0.662, 2.02]} rot={[0.52, s * 0.22, s * 0.06]}><Gloss /></Block>
          <Block s={[0.44, 0.028, 0.035]} at={[s * 0.57, 0.672, 2.13]} rot={[0.5, s * 0.22, s * 0.1]} r={0.012}><Lamp c="#dff4ff" k={1 + 2.2 * lights} /></Block>
          <Block s={[0.5, 0.17, 0.12]} at={[s * 0.62, 0.36, 2.36]} rot={[0, s * 0.2, 0]}><Gloss /></Block>
          <Block s={[0.03, 0.17, 0.42]} at={[s * 0.945, 0.64, -0.5]} rot={[0.4, 0, 0]} r={0.012}><Gloss /></Block>
          <Block s={[0.11, 0.09, 1.78]} at={[s * 0.92, 0.3, 0.02]}><Gloss /></Block>
          {/* mirrors */}
          <Block s={[0.42, 0.04, 0.06]} at={[s * 0.84, 0.95, 0.68]}><Gloss /></Block>
          <Block s={[0.2, 0.11, 0.14]} at={[s * 1.08, 1.0, 0.68]} rot={[0, s * -0.2, 0]} r={0.05}><Paint /></Block>
          <Block s={[0.07, 0.24, 0.1]} at={[s * 0.62, 1.1, -2.02]}><Gloss /></Block>
        </group>
      ))}
      <Block s={[1.86, 0.045, 0.34]} at={[0, 1.24, -2.04]} rot={[0.08, 0, 0]}><Paint /></Block>
      <Block s={[1.6, 0.07, 0.22]} at={[0, 0.26, 2.33]}><Gloss /></Block>
      <Block s={[1.64, 0.05, 0.03]} at={[0, 0.83, -2.32]} r={0.012}><Lamp c="#ff2a4a" k={1 + 1.6 * lights} /></Block>
      <Block s={[1.5, 0.3, 0.14]} at={[0, 0.45, -2.27]}><Gloss /></Block>
      {[-0.5, -0.25, 0.25, 0.5].map((x) => <Block key={x} s={[0.03, 0.2, 0.2]} at={[x, 0.34, -2.34]} r={0.01}><Gloss c="#2a2634" /></Block>)}
      {[-0.11, 0.11].map((x) => <mesh key={x} position={[x, 0.46, -2.35]}><torusGeometry args={[0.085, 0.025, 10, 28]} /><Chrome /></mesh>)}
      <Block s={[0.5, 0.13, 0.02]} at={[0, 0.66, -2.34]} r={0.008}><Chrome c="#f4f2f6" /></Block>
      {/* cockpit opening and seat, seen when the door is up */}
      {door > 0.05 && (
        <group position={[0.9, 0, 0]}>
          <Block s={[0.14, 0.56, 1.34]} at={[0.02, 0.66, 0.12]}><meshStandardMaterial color="#0b090f" roughness={0.9} /></Block>
          <Block s={[0.1, 0.62, 0.3]} at={[0.07, 0.72, -0.3]} rot={[-0.2, 0, 0]} r={0.05}><meshStandardMaterial color="#efe3cf" roughness={0.6} /></Block>
          <Block s={[0.1, 0.14, 0.62]} at={[0.07, 0.47, 0.06]} r={0.05}><meshStandardMaterial color="#efe3cf" roughness={0.6} /></Block>
        </group>
      )}
      {/* scissor door, hinged at the front */}
      <group position={[1.0, 0.72, 0.82]} rotation={[door * 1.1, door * 0.12, 0]}>
        <Block s={[0.09, 0.5, 1.45]} at={[0, -0.08, -0.7]} r={0.04}><Paint /></Block>
        <Block s={[0.05, 0.3, 0.95]} at={[-0.035, 0.3, -0.82]} rot={[0, 0, 0.3]} r={0.02}><meshPhysicalMaterial color="#14202f" metalness={0.4} roughness={0.04} /></Block>
        <Block s={[0.02, 0.03, 0.2]} at={[0.05, 0.08, -1.24]} r={0.008}><Chrome /></Block>
      </group>
    </group>
  );
};

/** Her key fob, big enough to read on screen. */
export const KeyFob: React.FC<{ lit?: boolean }> = ({ lit }) => (
  <group>
    <Block s={[0.1, 0.2, 0.06]} at={[0, 0, 0]} r={0.028}><Gloss /></Block>
    <Block s={[0.06, 0.05, 0.015]} at={[0, 0.03, 0.035]} r={0.008}><Chrome c="#f0c75e" /></Block>
    <mesh position={[0, -0.045, 0.036]}><sphereGeometry args={[0.018, 12, 10]} /><Lamp c="#ff3355" k={lit ? 4 : 0.6} /></mesh>
    <mesh position={[0, 0.13, 0]}><torusGeometry args={[0.035, 0.008, 8, 24]} /><Chrome /></mesh>
  </group>
);
