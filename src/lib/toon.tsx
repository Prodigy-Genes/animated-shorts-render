import React from "react";
import * as THREE from "three";

/** Three-step shading ramp: flat cartoon light bands. */
const ramp = (() => {
  const t = new THREE.DataTexture(new Uint8Array([105, 105, 105, 255, 190, 190, 190, 255, 255, 255, 255, 255]), 3, 1);
  t.minFilter = t.magFilter = THREE.NearestFilter;
  t.needsUpdate = true;
  return t;
})();

/** The studio's one world material. Ink lines are added afterwards by PostFX. */
export const Toon: React.FC<{ color?: string; map?: THREE.Texture }> = ({ color = "#ffffff", map = null }) => (
  <meshToonMaterial color={color} map={map} gradientMap={ramp} />
);
