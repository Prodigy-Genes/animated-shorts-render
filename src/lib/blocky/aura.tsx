/** Living auras: flowing flame, ribbons of energy, rising embers, a lit ground, a pillar and a shockwave.
 *  Everything is driven by the `t` (seconds) passed in, so a frame always renders the same. */
import React, { useMemo } from "react";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import type { V3 } from "../CameraRig";
import { rng } from "../paint";

const NOISE = `
float hash(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
  return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y); }
float fbm(vec2 p){ float a = .5, s = 0.; for(int i=0;i<4;i++){ s += a*noise(p); p = p*2.03 + 7.1; a *= .5; } return s/.9375; }
`;

/** Makes a shader material once and feeds it fresh uniforms on every render. */
const useShader = (vertexShader: string, fragmentShader: string, values: Record<string, number | string>, blending: THREE.Blending = THREE.AdditiveBlending) => {
  const mat = useMemo(() => new THREE.ShaderMaterial({
    vertexShader, fragmentShader, blending, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    uniforms: Object.fromEntries(Object.entries(values).map(([k, v]) => [k, { value: typeof v === "string" ? new THREE.Color(v) : v }])),
  }), []);
  for (const [k, v] of Object.entries(values)) {
    if (typeof v === "string") (mat.uniforms[k].value as THREE.Color).set(v);
    else mat.uniforms[k].value = v;
  }
  return mat;
};

/* ---------- flame ---------- */
const BOARD = `uniform float w; uniform float h; uniform float back; varying vec2 v;
void main(){ v = vec2(position.x*2., position.y + .5);
  vec4 mv = modelViewMatrix * vec4(0.,0.,0.,1.);
  mv.xy += vec2(position.x*w, (position.y+.5)*h); mv.z -= back;
  gl_Position = projectionMatrix * mv; }`;
const FLAME = `uniform float t; uniform float power; uniform float side; uniform float gain; uniform float smoke; uniform vec3 core; uniform vec3 hot; varying vec2 v;
${NOISE}
void main(){
  vec2 q = vec2(v.x*2.6, v.y*3.2 - t*2.4);
  float n = fbm(q + vec2(fbm(q*.7 + t*.6)*1.4, 0.));
  float fine = fbm(vec2(v.x*7., v.y*6. - t*4.6));
  float width = mix(.86, .1, smoothstep(.45, 1., v.y)) * (.55 + .45*smoothstep(0., .16, v.y));
  float d = abs(v.x + (n-.5)*.34*v.y) / width + (.55 - n)*1.25 + (.5 - fine)*.45;
  float body = smoothstep(1.12, .55, d);
  float edge = body * smoothstep(.34, .96, d);
  float mask = side == 0. ? 1. : smoothstep(-.06, .1, side*v.x + (fine-.5)*.22);
  float fade = smoothstep(0., .07, v.y) * smoothstep(1., .72, v.y) * smoothstep(1., .8, abs(v.x));
  float a = mix(body*.2 + edge*.95, body*.85, smoke) * fade * mask * power;
  vec3 c = mix(core, hot, clamp(edge*1.5 + (fine-.5)*.7, 0., 1.)) * gain;
  gl_FragColor = vec4(c, a);
}`;
export const Flame: React.FC<{ t: number; at: V3; core: string; hot: string; power?: number; w?: number; h?: number; side?: number; back?: number; gain?: number; smoke?: boolean }> =
  ({ t, at, core, hot, power = 1, w = 2.6, h = 4.2, side = 0, back = 0.35, gain = 2.2, smoke }) => {
    const mat = useShader(BOARD, FLAME, { t, power, side, gain: smoke ? 1 : gain, smoke: smoke ? 1 : 0, core, hot, w, h, back }, smoke ? THREE.NormalBlending : THREE.AdditiveBlending);
    if (power <= 0.001) return null;
    return <mesh position={at} material={mat} frustumCulled={false} renderOrder={smoke ? 2 : 3}><planeGeometry args={[1, 1]} /></mesh>;
  };

/* ---------- ribbons ---------- */
const strip = () => {
  const n = 120, s: number[] = [], e: number[] = [], idx: number[] = [], pos: number[] = [];
  for (let i = 0; i <= n; i++) for (const k of [-1, 1]) { s.push(i / n); e.push(k); pos.push(0, 0, 0); }
  for (let i = 0; i < n; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("s", new THREE.Float32BufferAttribute(s, 1));
  g.setAttribute("e", new THREE.Float32BufferAttribute(e, 1));
  g.setIndex(idx);
  return g;
};
const COIL = `attribute float s; attribute float e; uniform float t; uniform float phase; uniform float radius; uniform float height; uniform float turns; uniform float width; uniform float speed; varying float vs; varying float ve;
void main(){ vs = s; ve = e;
  float a = s*turns*6.2831 + t*speed + phase;
  float r = radius * (1. - .35*s) * (1. + .12*sin(s*11. + t*3. + phase));
  vec3 p = vec3(cos(a)*r, s*height + e*width*sin(s*3.1416), sin(a)*r);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }`;
const STREAM = `uniform float t; uniform float phase; uniform float power; uniform vec3 color; uniform float side; varying float vs; varying float ve;
void main(){
  float pulse = pow(fract(vs*1.3 - t*1.1 + phase*.37), 2.2);
  float a = (1. - abs(ve)) * sin(vs*3.1416) * (.18 + pulse) * power;
  gl_FragColor = vec4(color * (2. + 2.5*pulse*(1. - abs(ve))), a); }`;
const Ribbon: React.FC<{ t: number; phase: number; radius: number; height: number; turns: number; width: number; speed: number; color: string; power: number; geometry: THREE.BufferGeometry }> =
  ({ geometry, ...u }) => {
    const mat = useShader(COIL, STREAM, { ...u, side: 0 });
    return <mesh geometry={geometry} material={mat} frustumCulled={false} renderOrder={4} />;
  };
export const Ribbons: React.FC<{ t: number; at: V3; color: string; power?: number; count?: number; radius?: number; height?: number; speed?: number }> =
  ({ t, at, color, power = 1, count = 5, radius = 0.8, height = 3.2, speed = 3 }) => {
    const geometry = useMemo(strip, []);
    if (power <= 0.001) return null;
    return (
      <group position={at}>
        {Array.from({ length: count }, (_, i) => (
          <Ribbon key={i} geometry={geometry} t={t} phase={(i / count) * 6.2831} radius={radius * (0.75 + (i % 3) * 0.2)} height={height * (0.7 + ((i * 2) % 5) * 0.09)}
            turns={1 + (i % 3) * 0.35} width={0.03 + (i % 2) * 0.03} speed={speed * (1 + (i % 4) * 0.12)} color={color} power={power} />
        ))}
      </group>
    );
  };

/* ---------- embers ---------- */
const RISE = `attribute vec4 seed; uniform float t; uniform float radius; uniform float height; uniform float size; uniform float px; varying float life;
void main(){
  life = fract(seed.y + t*(.18 + .3*seed.w));
  float a = seed.x*6.2831 + t*(seed.w - .5)*2. + life*2.;
  float r = radius * (.25 + seed.z) * (1. - .3*life);
  vec4 mv = modelViewMatrix * vec4(cos(a)*r, life*height, sin(a)*r, 1.);
  gl_PointSize = size * px * (.5 + seed.w) / -mv.z;
  gl_Position = projectionMatrix * mv; }`;
const DOT = `uniform vec3 color; uniform float power; varying float life;
void main(){ float d = length(gl_PointCoord - .5)*2.; float a = smoothstep(1., .15, d) * sin(life*3.1416) * power; gl_FragColor = vec4(color*3., a); }`;
export const Embers: React.FC<{ t: number; at: V3; color: string; power?: number; count?: number; radius?: number; height?: number; size?: number; seed?: number }> =
  ({ t, at, color, power = 1, count = 140, radius = 1.3, height = 4, size = 0.06, seed = 3 }) => {
    const h = useThree((s) => s.size.height);
    const geometry = useMemo(() => {
      const r = rng(seed * 31 + 7), g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(new Array(count * 3).fill(0), 3));
      g.setAttribute("seed", new THREE.Float32BufferAttribute(Array.from({ length: count * 4 }, () => r()), 4));
      return g;
    }, [count, seed]);
    const mat = useShader(RISE, DOT, { t, radius, height, size, px: h * 1.1, color, power });
    if (power <= 0.001) return null;
    return <points position={at} geometry={geometry} material={mat} frustumCulled={false} renderOrder={4} />;
  };

/* ---------- ground, pillar, shockwave ---------- */
const FLAT = "varying vec2 v; void main(){ v = uv*2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }";
const POOL = `uniform float t; uniform float power; uniform vec3 color; varying vec2 v; ${NOISE}
void main(){ float r = length(v), a = atan(v.y, v.x);
  float rays = fbm(vec2(a*5., r*3. - t*1.8));
  float glow = smoothstep(1., 0., r) * (.35 + rays*rays*1.6) + smoothstep(.06, 0., abs(r - .42 - .03*rays))*.6;
  gl_FragColor = vec4(color*2., glow*power*smoothstep(1., .75, r)); }`;
export const Pool: React.FC<{ t: number; at: V3; color: string; power?: number; radius?: number }> = ({ t, at, color, power = 1, radius = 2.2 }) => {
  const mat = useShader(FLAT, POOL, { t, color, power });
  if (power <= 0.001) return null;
  return <mesh position={[at[0], at[1] + 0.02, at[2]]} rotation={[-Math.PI / 2, 0, 0]} material={mat} renderOrder={1}><planeGeometry args={[radius * 2, radius * 2]} /></mesh>;
};

const TUBE = "varying vec2 v; varying float facing; void main(){ v = uv; vec4 mv = modelViewMatrix * vec4(position,1.); facing = abs(dot(normalize(normalMatrix*normal), normalize(-mv.xyz))); gl_Position = projectionMatrix * mv; }";
const BEAM = `uniform float t; uniform float power; uniform vec3 color; varying vec2 v; varying float facing; ${NOISE}
void main(){ float n = fbm(vec2(v.x*22., v.y*5. - t*5.));
  float a = smoothstep(.42, .85, n) * pow(1. - v.y, 1.3) * smoothstep(0., .04, v.y) * (.45 + .55*facing) * power;
  gl_FragColor = vec4(color*2.6, a); }`;
export const Pillar: React.FC<{ t: number; at: V3; color: string; power?: number; radius?: number; height?: number }> = ({ t, at, color, power = 1, radius = 1, height = 14 }) => {
  const mat = useShader(TUBE, BEAM, { t, color, power });
  mat.side = THREE.BackSide; // only the far wall, so it never washes out whoever stands inside
  if (power <= 0.001) return null;
  return <mesh position={[at[0], at[1] + height / 2, at[2]]} material={mat} renderOrder={1}><cylinderGeometry args={[radius * 1.5, radius, height, 64, 1, true]} /></mesh>;
};

const WAVE = `uniform float k; uniform vec3 color; varying vec2 v;
void main(){ float r = length(v);
  float a = smoothstep(.2, 0., abs(r - .8)) * (1. - k) + smoothstep(.8, .2, r)*.0;
  gl_FragColor = vec4(color*4., a); }`;
/** `k` runs 0 to 1: a ring racing out along the ground and another facing the camera. */
export const Burst: React.FC<{ k: number; at: V3; color: string; radius?: number; up?: number }> = ({ k, at, color, radius = 7, up = 1.4 }) => {
  const ground = useShader(FLAT, WAVE, { k, color });
  const air = useShader(BOARD.replace("(position.y+.5)*h", "position.y*h").replace("position.y + .5", "position.y*2."), WAVE, { k, color, w: radius * k * 1.6, h: radius * k * 1.6, back: 0 });
  if (k <= 0 || k >= 1) return null;
  const s = radius * (1 - Math.pow(1 - k, 3)) * 2 + 0.01;
  return (
    <>
      <mesh position={[at[0], at[1] + 0.05, at[2]]} rotation={[-Math.PI / 2, 0, 0]} scale={[s, s, 1]} material={ground} renderOrder={4}><planeGeometry args={[1, 1]} /></mesh>
      <mesh position={[at[0], at[1] + up, at[2]]} material={air} frustumCulled={false} renderOrder={4}><planeGeometry args={[1, 1]} /></mesh>
    </>
  );
};
