/** Stages shared by the story shorts: plain ground, rooms, pines, barns, timber houses. */
import React, { useMemo } from "react";
import { plaster, shingles } from "./paint";
import { Box, Daylight, Sky, type Time } from "./set";
import { Toon } from "./toon";
import type { V3 } from "./CameraRig";

export const Outdoors: React.FC<{ time?: Time; ground: string; children?: React.ReactNode }> = ({ time = "day", ground, children }) => (
  <>
    <Sky time={time} />
    <Daylight time={time} />
    <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[200, 200]} /><Toon color={ground} /></mesh>
    {children}
  </>
);

export const Room: React.FC<{ wall: string; floor: string; time?: Time; children?: React.ReactNode }> = ({ wall, floor, time = "day", children }) => {
  const tex = useMemo(() => plaster(wall, 31), [wall]);
  return (
    <>
      <color attach="background" args={[wall]} />
      <Daylight time={time} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[30, 30]} /><Toon color={floor} /></mesh>
      <mesh position={[0, 4, -3.2]} receiveShadow><boxGeometry args={[14, 9, 0.3]} /><Toon map={tex} /></mesh>
      <Box size={[14, 0.2, 0.1]} at={[0, 1.0, -3]} color="#5a3f30" />
      {children}
    </>
  );
};

export const Pine: React.FC<{ position: V3; scale?: number; color?: string }> = ({ position, scale = 1, color = "#2f5a48" }) => (
  <group position={position} scale={scale}>
    <Box size={[0.25, 0.8, 0.25]} at={[0, 0.4, 0]} color="#5a3f30" />
    {[0, 1, 2].map((i) => (
      <mesh key={i} position={[0, 1.2 + i * 0.75, 0]} castShadow><coneGeometry args={[1.05 - i * 0.24, 1.3, 9]} /><Toon color={color} /></mesh>
    ))}
  </group>
);

/** A row of pines along the back. */
export const Forest: React.FC<{ z?: number; color?: string }> = ({ z = -12, color }) => (
  <>{Array.from({ length: 22 }, (_, i) => (
    <Pine key={i} position={[-14 + i * 1.3 + Math.sin(i * 7) * 0.4, 0, z - (i % 3) * 1.6]} scale={1.3 + (i % 4) * 0.28} color={color} />
  ))}</>
);

export const Gabled: React.FC<{ position: V3; wall: string; roof: string; size?: V3; beams?: boolean; turn?: number; lit?: boolean; door?: number }> =
  ({ position, wall, roof, size = [3.6, 2.6, 3], beams, turn = 0, lit, door = 0 }) => {
    const [w, h, d] = size;
    const tex = useMemo(() => ({ wall: plaster(wall, 5), roof: shingles(roof) }), [wall, roof]);
    const half = Math.hypot(w / 2 + 0.25, 1.4), tilt = Math.atan2(1.4, w / 2 + 0.25);
    return (
      <group position={position} rotation={[0, turn, 0]}>
        <mesh position={[0, h / 2, 0]} castShadow receiveShadow><boxGeometry args={[w, h, d]} /><Toon map={tex.wall} /></mesh>
        {[0, 1, 2, 3, 4].map((i) => <Box key={i} size={[w * (1 - i / 5), 0.28, d - 0.05]} at={[0, h + 0.14 + i * 0.27, 0]} color={wall} />)}
        {[-1, 1].map((s) => (
          <mesh key={s} position={[s * (w / 4 + 0.12), h + 0.72, 0]} rotation={[0, 0, -s * tilt]} castShadow>
            <boxGeometry args={[half, 0.18, d + 0.4]} /><Toon map={tex.roof} />
          </mesh>
        ))}
        {/* door: 0 shut, 1 wide open */}
        <Box size={[0.9, 1.6, 0.1]} at={[0, 0.8, d / 2]} color="#1c1420" />
        <group position={[-0.42, 0.8, d / 2 + 0.09]} rotation={[0, -door * 1.9, 0]}><Box size={[0.84, 1.55, 0.08]} at={[0.42, 0, 0]} color="#7a4a2c" /></group>
        {[-w * 0.32, w * 0.32].map((x) => (
          <group key={x} position={[x, 1.4, d / 2 + 0.03]}>
            <Box size={[0.66, 0.72, 0.06]} at={[0, 0, 0]} color="#4a3428" />
            <mesh><boxGeometry args={[0.52, 0.58, 0.1]} />{lit ? <meshBasicMaterial color="#ffd878" /> : <Toon color="#3c5470" />}</mesh>
          </group>
        ))}
        {beams && [-w / 2 + 0.06, -0.62, 0.62, w / 2 - 0.06].map((x) => <Box key={x} size={[0.12, h, 0.05]} at={[x, h / 2, d / 2 + 0.01]} color="#4a3428" />)}
        {beams && [0.08, 1.95, h - 0.06].map((y) => <Box key={y} size={[w, 0.12, 0.05]} at={[0, y, d / 2 + 0.01]} color="#4a3428" />)}
      </group>
    );
  };
