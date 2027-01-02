import { useThree } from "@react-three/fiber";
import { EffectComposer } from "@react-three/postprocessing";
import React, { useEffect, useLayoutEffect, useMemo } from "react";
import { useCurrentFrame } from "remotion";
import type * as THREE from "three";
import { InkPass } from "./vendor/ink";
import { LensBlur } from "./vendor/lensblur";

/** Ink outlines, then lens blur. Must come after <CameraRig>, which says where to focus. */
export const PostFX: React.FC = () => {
  const frame = useCurrentFrame();
  const { camera, scene } = useThree();
  const fx = useMemo(() => ({
    ink: new InkPass(scene, camera as THREE.PerspectiveCamera, { widthNear: 4.2, widthFar: 2.4 }),
    lens: new LensBlur({ maxCoC: 22 }),
  }), [camera, scene]);
  useEffect(() => () => { fx.ink.dispose(); fx.lens.dispose(); }, [fx]);
  useLayoutEffect(() => {
    fx.lens.focus = camera.userData.focus ?? 8;
    fx.lens.cInf = camera.userData.blur ?? 0;
  }, [frame, camera, fx]);
  return (
    <EffectComposer multisampling={4}>
      <primitive object={fx.ink} dispose={null} />
      <primitive object={fx.lens.pre} dispose={null} />
      <primitive object={fx.lens.main} dispose={null} />
    </EffectComposer>
  );
};
