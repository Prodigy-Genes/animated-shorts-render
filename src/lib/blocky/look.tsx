/** The Oddbrook render look: soft reflections, gradient sky, three-point light, then lens blur, glow and grade. */
import React, { useEffect, useLayoutEffect, useMemo } from "react";
import { useThree } from "@react-three/fiber";
import { Bloom, BrightnessContrast, EffectComposer, HueSaturation, N8AO, ToneMapping, Vignette } from "@react-three/postprocessing";
import { ToneMappingMode } from "postprocessing";
import { useCurrentFrame } from "remotion";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { LensBlur } from "../vendor/lensblur";

export type Time = "morning" | "noon" | "evening" | "night";

const TIMES = {
  morning: { top: "#2f7fe0", low: "#cdeeff", sky: "#cfe4ff", bounce: "#a08a70", amb: 0.95, sun: "#ffe6bd", power: 2.3, rim: "#9fd0ff", rimPower: 1.4, at: [7, 11, 8], env: 0.35 },
  noon: { top: "#1f6fd8", low: "#bfe6ff", sky: "#dceaff", bounce: "#9a8a78", amb: 1.0, sun: "#fff6e4", power: 2.4, rim: "#b9dcff", rimPower: 1.1, at: [4, 14, 6], env: 0.4 },
  evening: { top: "#4b3f9e", low: "#ffb073", sky: "#b9a0ff", bounce: "#a0604a", amb: 0.8, sun: "#ff9a4d", power: 2.7, rim: "#ff6fae", rimPower: 1.8, at: [10, 6, 6], env: 0.3 },
  night: { top: "#070a24", low: "#2a3470", sky: "#7f93ff", bounce: "#2b2546", amb: 0.75, sun: "#a9bcff", power: 1.2, rim: "#5ce1ff", rimPower: 1.9, at: [-6, 12, 7], env: 0.15 },
} as const;

const Reflections: React.FC<{ amount: number }> = ({ amount }) => {
  const { gl, scene } = useThree();
  const map = useMemo(() => {
    const gen = new THREE.PMREMGenerator(gl);
    const room = new RoomEnvironment();
    const out = gen.fromScene(room, 0.04).texture;
    gen.dispose();
    return out;
  }, [gl]);
  useLayoutEffect(() => {
    scene.environment = map;
    scene.environmentIntensity = amount;
    return () => { scene.environment = null; };
  }, [scene, map, amount]);
  return null;
};

const Sky: React.FC<{ time: Time }> = ({ time }) => {
  const t = TIMES[time];
  const mat = useMemo(() => new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: {
      top: { value: new THREE.Color(t.top) }, low: { value: new THREE.Color(t.low) },
      sunDir: { value: new THREE.Vector3(-0.35, 0.3, -1).normalize() }, sunColor: { value: new THREE.Color(t.sun) },
      stars: { value: time === "night" ? 1 : 0 },
    },
    vertexShader: "varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }",
    fragmentShader: `uniform vec3 top; uniform vec3 low; uniform vec3 sunDir; uniform vec3 sunColor; uniform float stars; varying vec3 d;
      float hash(vec3 p){ return fract(sin(dot(p, vec3(12.9898,78.233,37.719))) * 43758.5453); }
      void main(){
        vec3 n = normalize(d);
        vec3 c = mix(low, top, pow(smoothstep(-0.02, 0.55, n.y), 0.75));
        float s = max(dot(n, sunDir), 0.);
        c += sunColor * (pow(s, 1800.) * 4.0 + pow(s, 14.) * 0.22);
        vec3 cell = floor(n * 190.);
        c += stars * step(0.9965, hash(cell)) * smoothstep(0.03, 0.3, n.y) * vec3(1.6);
        gl_FragColor = vec4(c, 1.);
      }`,
  }), [t, time]);
  return <mesh material={mat} renderOrder={-2} frustumCulled={false}><sphereGeometry args={[240, 32, 20]} /></mesh>;
};

/** Sky, haze and lights for a time of day. dim 0..1 darkens the world so powers stand out. */
export const Atmosphere: React.FC<{ time?: Time; dim?: number; fog?: boolean }> = ({ time = "morning", dim = 0, fog = true }) => {
  const t = TIMES[time];
  const k = 1 - 0.72 * dim;
  return (
    <>
      <Reflections amount={t.env * k} />
      <Sky time={time} />
      {fog && <fog attach="fog" args={[t.low, 18, 85]} />}
      <hemisphereLight args={[t.sky, t.bounce, t.amb * k]} />
      <directionalLight position={t.at as unknown as [number, number, number]} intensity={t.power * k} color={t.sun} castShadow shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0003} shadow-normalBias={0.02} shadow-camera-left={-11} shadow-camera-right={11} shadow-camera-top={11} shadow-camera-bottom={-11} />
      <directionalLight position={[-7, 6, -9]} intensity={t.rimPower} color={t.rim} />
    </>
  );
};

/** Lens blur (focus set by CameraRig), bloom on anything brighter than white, then a gentle grade. */
export const Cinema: React.FC<{ glow?: number; contact?: boolean }> = ({ glow = 1, contact }) => {
  const frame = useCurrentFrame();
  const camera = useThree((s) => s.camera);
  const lens = useMemo(() => new LensBlur({ maxCoC: 20 }), []);
  useEffect(() => () => lens.dispose(), [lens]);
  useLayoutEffect(() => {
    lens.focus = camera.userData.focus ?? 8;
    lens.cInf = camera.userData.blur ?? 0;
  }, [frame, camera, lens]);
  return (
    <EffectComposer multisampling={4}>
      {contact ? <N8AO aoRadius={0.9} distanceFalloff={1} intensity={3.2} color="#140a22" /> : <></>}
      <primitive object={lens.pre} dispose={null} />
      <primitive object={lens.main} dispose={null} />
      <Bloom mipmapBlur intensity={0.9 * glow} luminanceThreshold={1.05} luminanceSmoothing={0.2} radius={0.72} />
      <ToneMapping mode={ToneMappingMode.NEUTRAL} />
      <HueSaturation saturation={0.12} />
      <BrightnessContrast brightness={-0.015} contrast={0.1} />
      <Vignette offset={0.24} darkness={0.6} />
    </EffectComposer>
  );
};
