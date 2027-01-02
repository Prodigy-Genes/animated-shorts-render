import { useThree } from "@react-three/fiber";
import { useLayoutEffect } from "react";
import { useCurrentFrame } from "remotion";
import * as THREE from "three";
import { ease } from "./timing";

export type V3 = [number, number, number];
export type Shot = { frame: number; pos: V3; look: V3; glide?: number; blur?: number };

const mix = (a: V3, b: V3, t: number) => new THREE.Vector3(...a).lerp(new THREE.Vector3(...b), t);

/** Glides into each shot (glide frames; 0 = hard cut), then keeps creeping in so no hold is ever static. */
export const CameraRig: React.FC<{ shots: Shot[] }> = ({ shots }) => {
  const frame = useCurrentFrame();
  const camera = useThree((s) => s.camera);
  useLayoutEffect(() => {
    let i = 0;
    while (i + 1 < shots.length && frame >= shots[i + 1].frame) i++;
    const cur = shots[i];
    const prev = shots[Math.max(0, i - 1)];
    const t = cur.glide === 0 || i === 0 ? 1 : ease(frame, cur.frame, cur.frame + (cur.glide ?? 24));
    const look = mix(prev.look, cur.look, t);
    const pos = mix(prev.pos, cur.pos, t).lerp(look, Math.min(0.12, (frame - cur.frame) * 0.0008));
    camera.position.copy(pos);
    camera.lookAt(look);
    camera.userData.focus = pos.distanceTo(look); // read by PostFX
    camera.userData.blur = THREE.MathUtils.lerp(prev.blur ?? 0, cur.blur ?? 0, t);
  }, [frame, shots, camera]);
  return null;
};
