/** Ability effects. Everything is a pure function of `f` (frames since it started), so any frame renders alone. */
import React, { useLayoutEffect, useMemo, useRef } from "react";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import type { V3 } from "../CameraRig";
import { rng } from "../paint";
import { clamp01 } from "../timing";

const hdr = (color: string, power: number) => new THREE.Color(color).multiplyScalar(power);
const additive = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false } as const;

/** Soft round halo that always faces the camera. */
export const Halo: React.FC<{ at: V3; color: string; size: number; opacity?: number }> = ({ at, color, size, opacity = 0.8 }) => {
  const map = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const g = c.getContext("2d")!;
    const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    grad.addColorStop(0, "rgba(255,255,255,1)"); grad.addColorStop(0.3, "rgba(255,255,255,.45)"); grad.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = grad; g.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
  }, []);
  return <sprite position={at} scale={[size, size, 1]}><spriteMaterial map={map} color={hdr(color, 1.6)} opacity={opacity} {...additive} /></sprite>;
};

const dot = (() => {
  let t: THREE.Texture | null = null;
  return () => {
    if (t) return t;
    const c = document.createElement("canvas");
    c.width = c.height = 64;
    const g = c.getContext("2d")!;
    const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, "rgba(255,255,255,1)"); grad.addColorStop(0.22, "rgba(255,255,255,.9)"); grad.addColorStop(0.5, "rgba(255,255,255,.22)"); grad.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = grad; g.fillRect(0, 0, 64, 64);
    return (t = new THREE.CanvasTexture(c));
  };
})();

type Motion = "rise" | "burst" | "orbit" | "fall";
/** A cloud of glowing motes: rising embers, an outward burst, a swirl, or drifting snow. */
export const Sparks: React.FC<{ at: V3; f: number; color: string; motion?: Motion; count?: number; spread?: number; size?: number; seed?: number; life?: number }> =
  ({ at, f, color, motion = "rise", count = 90, spread = 1, size = 0.05, seed = 5, life = 36 }) => {
    const ref = useRef<THREE.InstancedMesh>(null);
    const camera = useThree((s) => s.camera);
    const bits = useMemo(() => {
      const r = rng(seed);
      return Array.from({ length: count }, () => ({ a: r() * Math.PI * 2, b: r() * 2 - 1, d: r(), o: r(), s: 0.45 + Math.pow(r(), 3) * 1.6 }));
    }, [count, seed]);
    useLayoutEffect(() => {
      const m = new THREE.Object3D(), spin = new THREE.Quaternion(), z1 = new THREE.Vector3(0, 0, 1);
      const inverse = camera.quaternion.clone().invert();
      bits.forEach((p, i) => {
        const where = (frame: number) => {
          const t = motion === "burst" ? clamp01(frame / (life * (0.6 + p.o * 0.6))) : ((frame / life + p.o) % 1);
          const out = 1 - Math.pow(1 - t, 3);
          const v = new THREE.Vector3();
          if (motion === "rise") { const r = spread * (0.2 + p.d * 0.8); v.set(Math.cos(p.a + t * 3) * r, t * spread * 3, Math.sin(p.a + t * 3) * r); }
          if (motion === "burst") { const r = spread * (1 + p.d * 2.4) * out, h = Math.sqrt(1 - p.b * p.b); v.set(Math.cos(p.a) * h * r, p.b * r - t * t * spread, Math.sin(p.a) * h * r); }
          if (motion === "orbit") { const r = spread * (0.8 + p.d * 0.35), a = p.a + frame * (0.09 + p.d * 0.06); v.set(Math.cos(a) * r, p.b * spread * 0.9 + Math.sin(a * 2) * 0.1, Math.sin(a) * r); }
          if (motion === "fall") v.set((p.d * 2 - 1) * spread * 2.4, (1 - t) * spread * 3.4, p.b * spread * 1.6);
          return { v, t };
        };
        const now = where(f), before = where(Math.max(0, f - 1));
        const move = now.v.clone().sub(before.v).applyQuaternion(inverse);
        const speed = Math.hypot(move.x, move.y);
        const stretch = motion === "fall" || speed > 0.9 ? 1 : 1 + Math.min(5, speed / (size * 1.6));
        const fade = motion === "orbit" ? 1 : motion === "burst" ? 1 - now.t : Math.sin(Math.PI * now.t);
        const w = Math.max(0.0001, p.s * fade * size * 3.4);
        m.position.copy(now.v);
        m.quaternion.copy(camera.quaternion).multiply(spin.setFromAxisAngle(z1, Math.atan2(move.y, move.x)));
        m.scale.set(w * stretch, w, 1);
        m.updateMatrix();
        ref.current!.setMatrixAt(i, m.matrix);
      });
      ref.current!.instanceMatrix.needsUpdate = true;
    });
    return (
      <group position={at}>
        <instancedMesh ref={ref} args={[undefined, undefined, count]} frustumCulled={false}>
          <planeGeometry args={[1, 1]} /><meshBasicMaterial map={dot()} color={hdr(color, 3.5)} {...additive} />
        </instancedMesh>
      </group>
    );
  };

const flame = `uniform vec3 color; uniform float time; uniform float power; varying vec2 u;
  float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
  float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
    return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y); }
  float fbm(vec2 p){ return .55*noise(p) + .3*noise(p*2.13) + .15*noise(p*4.37); }
  void main(){
    float t = time * .09;
    vec2 q = vec2((u.x - .5) * 2., u.y);
    float wobble = (fbm(vec2(q.x*2.5, q.y*3.5 - t*2.)) - .5) * .55;
    float body = 1. - smoothstep(.15, .85, abs(q.x + wobble * q.y * 1.6) * (1. + q.y * 1.1));
    float tongues = fbm(vec2(q.x*5. + wobble, q.y*4. - t*3.2));
    float a = body * smoothstep(.34, .78, tongues + (1. - q.y) * .28) * smoothstep(1., .45, q.y) * smoothstep(0., .1, q.y);
    float core = smoothstep(.55, 1., a);
    gl_FragColor = vec4(mix(color * 2.2, vec3(3.0), core * .45) * power, clamp(a * power * 1.15, 0., 1.));
  }`;
/** Licking energy round a body, drawn behind it (strong) and in front (faint), always facing the camera. */
export const Aura: React.FC<{ at: V3; f: number; color: string; power?: number; scale?: number }> = ({ at, f, color, power = 1, scale = 1 }) => {
  const camera = useThree((s) => s.camera);
  const group = useRef<THREE.Group>(null);
  const mats = useMemo(() => [0, 1].map(() => new THREE.ShaderMaterial({
    ...additive,
    uniforms: { color: { value: new THREE.Color() }, time: { value: 0 }, power: { value: 1 } },
    vertexShader: "varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }",
    fragmentShader: flame,
  })), []);
  mats.forEach((m, i) => {
    m.uniforms.color.value.set(color);
    m.uniforms.time.value = f + i * 40;
    m.uniforms.power.value = power * (i ? 0.22 : 0.95);
  });
  useLayoutEffect(() => {
    group.current!.rotation.y = Math.atan2(camera.position.x - at[0], camera.position.z - at[2]);
  });
  return (
    <group position={at} scale={scale}>
      <group ref={group}>
        <mesh material={mats[0]} position={[0, 2.0, -0.55]}><planeGeometry args={[2.9, 4.4]} /></mesh>
        <mesh material={mats[1]} position={[0, 1.7, 0.55]}><planeGeometry args={[2.0, 3.4]} /></mesh>
      </group>
      <pointLight position={[0, 0.5, 0.9]} color={color} intensity={4 * power} distance={6} />
    </group>
  );
};

/** A turning seal of light on the ground under whoever is awakening. */
export const Sigil: React.FC<{ at: V3; f: number; color: string; radius?: number; power?: number }> = ({ at, f, color, radius = 1.6, power = 1 }) => {
  const map = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = c.height = 512;
    const g = c.getContext("2d")!;
    g.strokeStyle = g.fillStyle = "#ffffff";
    g.translate(256, 256);
    for (const [r, w] of [[246, 8], [222, 3], [150, 5], [64, 3]]) { g.lineWidth = w; g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.stroke(); }
    const r = rng(77);
    for (let i = 0; i < 24; i++) {
      g.save(); g.rotate((i / 24) * Math.PI * 2);
      for (let k = 0; k < 4; k++) if (r() > 0.4) g.fillRect(-16 + k * 9, -214 + (r() > 0.5 ? 0 : 16), 6, 26);
      g.restore();
    }
    g.lineWidth = 4;
    for (let k = 0; k < 2; k++) {
      g.beginPath();
      for (let i = 0; i <= 3; i++) { const a = (i / 3) * Math.PI * 2 + k * Math.PI; g.lineTo(Math.cos(a) * 150, Math.sin(a) * 150); }
      g.stroke();
    }
    return new THREE.CanvasTexture(c);
  }, []);
  if (power <= 0) return null;
  return (
    <mesh position={[at[0], at[1] + 0.02, at[2]]} rotation={[-Math.PI / 2, 0, f * 0.035]} scale={radius * (0.6 + 0.4 * power)}>
      <planeGeometry args={[2, 2]} /><meshBasicMaterial map={map} color={hdr(color, 2.6)} opacity={power} {...additive} />
    </mesh>
  );
};

/** Glowing splits running out through the paving. */
export const Cracks: React.FC<{ at: V3; f: number; color: string; radius?: number; seed?: number }> = ({ at, f, color, radius = 2, seed = 12 }) => {
  const arms = useMemo(() => {
    const r = rng(seed);
    return Array.from({ length: 9 }, (_, i) => {
      let x = 0, z = 0, a = (i / 9) * Math.PI * 2 + r() * 0.4;
      return Array.from({ length: 6 }, (_, k) => {
        a += (r() - 0.5) * 1.1;
        const len = (radius / 6) * (0.7 + r() * 0.6);
        const piece = { x: x + (Math.cos(a) * len) / 2, z: z + (Math.sin(a) * len) / 2, a, len, w: 0.05 * (1 - k / 7) };
        x += Math.cos(a) * len; z += Math.sin(a) * len;
        return piece;
      });
    });
  }, [seed, radius]);
  const shown = f < 0 ? 0 : Math.ceil(clamp01(f / 8) * 6);
  return (
    <group position={[at[0], at[1] + 0.015, at[2]]}>
      {arms.flatMap((arm, i) => arm.slice(0, shown).map((p, k) => (
        <mesh key={`${i}-${k}`} position={[p.x, 0, p.z]} rotation={[0, -p.a, 0]}>
          <boxGeometry args={[p.len * 1.08, 0.008, p.w]} /><meshBasicMaterial color={hdr(color, 3.5)} />
        </mesh>
      )))}
    </group>
  );
};

/** Flat ring racing out along the ground. */
export const Shockwave: React.FC<{ at: V3; f: number; color: string; radius?: number; life?: number }> = ({ at, f, color, radius = 4, life = 18 }) => {
  const t = clamp01(f / life);
  if (f < 0 || t >= 1) return null;
  const r = radius * (1 - Math.pow(1 - t, 3)) + 0.1;
  return (
    <mesh position={[at[0], at[1] + 0.04, at[2]]} rotation={[-Math.PI / 2, 0, 0]} scale={r}>
      <ringGeometry args={[0.82, 1, 64]} /><meshBasicMaterial color={hdr(color, 4)} opacity={1 - t} side={THREE.DoubleSide} {...additive} />
    </mesh>
  );
};

/** A jagged bolt between two points, redrawn every other frame. */
export const Lightning: React.FC<{ from: V3; to: V3; f: number; color?: string; width?: number; jag?: number; seed?: number; forks?: number }> =
  ({ from, to, f, color = "#8fd8ff", width = 0.035, jag = 0.45, seed = 1, forks = 3 }) => {
    const tick = Math.floor(f / 2);
    const bolts = useMemo(() => {
      const r = rng(seed * 997 + tick * 31 + 1);
      const path = (a: THREE.Vector3, b: THREE.Vector3, amount: number) => {
        const pts = Array.from({ length: 11 }, (_, i) => {
          const p = a.clone().lerp(b, i / 10);
          if (i > 0 && i < 10) p.add(new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).multiplyScalar(amount));
          return p;
        });
        const line = new THREE.CurvePath<THREE.Vector3>();
        for (let i = 0; i < 10; i++) line.add(new THREE.LineCurve3(pts[i], pts[i + 1]));
        return { line, pts };
      };
      const main = path(new THREE.Vector3(...from), new THREE.Vector3(...to), jag);
      const out = [{ geo: new THREE.TubeGeometry(main.line, 40, width, 5, false), w: 1 }];
      const halo = new THREE.TubeGeometry(main.line, 40, width * 4, 8, false);
      for (let k = 0; k < forks; k++) {
        const start = main.pts[2 + Math.floor(r() * 7)];
        const end = start.clone().add(new THREE.Vector3(r() - 0.5, -r() * 0.6, r() - 0.5).multiplyScalar(1.4));
        out.push({ geo: new THREE.TubeGeometry(path(start, end, jag * 0.5).line, 30, width * 0.45, 4, false), w: 0.6 });
      }
      return { out, halo };
    }, [tick, seed, from.join(), to.join(), width, jag, forks]);
    useLayoutEffect(() => () => { bolts.out.forEach((b) => b.geo.dispose()); bolts.halo.dispose(); }, [bolts]);
    return (
      <>
        <mesh geometry={bolts.halo}><meshBasicMaterial color={hdr(color, 1.6)} opacity={0.35} {...additive} /></mesh>
        {bolts.out.map((b, i) => <mesh key={i} geometry={b.geo}><meshBasicMaterial color={hdr(color, 6 * b.w)} fog={false} /></mesh>)}
        <pointLight position={to} color={color} intensity={tick % 2 ? 18 : 8} distance={7} />
      </>
    );
  };

/** A burning ball with a licking shell and embers, for hands and throws. */
export const Fireball: React.FC<{ at: V3; f: number; size?: number }> = ({ at, f, size = 0.28 }) => (
  <group position={at}>
    <mesh scale={size * (1 + 0.08 * Math.sin(f * 1.3))}><icosahedronGeometry args={[1, 3]} /><meshBasicMaterial color={hdr("#ffb438", 2.8)} fog={false} /></mesh>
    <mesh scale={size * (1.45 + 0.12 * Math.sin(f * 0.9))} rotation={[f * 0.17, f * 0.23, 0]}><icosahedronGeometry args={[1, 1]} /><meshBasicMaterial color={hdr("#ff5a14", 2.5)} opacity={0.55} wireframe {...additive} /></mesh>
    <Halo at={[0, 0, 0]} color="#ff7a1a" size={size * 7} />
    <Sparks at={[0, 0, 0]} f={f} color="#ff8a2a" spread={size * 1.3} count={50} size={size * 0.14} life={18} />
    <pointLight color="#ff8a2a" intensity={8} distance={7} />
  </group>
);

/** Crystals that punch up out of the ground in a ring. */
export const IceSpikes: React.FC<{ at: V3; f: number; radius?: number; count?: number; seed?: number }> = ({ at, f, radius = 1.3, count = 22, seed = 9 }) => {
  const bits = useMemo(() => {
    const r = rng(seed);
    return Array.from({ length: count }, (_, i) => ({ a: (i / count) * Math.PI * 2 + r() * 0.3, d: 0.7 + r() * 0.55, h: 0.35 + r() * 1.0, t: r() * 8 }));
  }, [count, seed]);
  return (
    <group position={at}>
      {bits.map((s, i) => {
        const g = clamp01((f - s.t) / 7), h = s.h * (g + Math.sin(g * Math.PI) * 0.25);
        if (h <= 0) return null;
        return (
          <mesh key={i} position={[Math.cos(s.a) * s.d * radius, h / 2, Math.sin(s.a) * s.d * radius]} rotation={[Math.sin(s.a) * 0.35, s.a, -Math.cos(s.a) * 0.35]} castShadow>
            <coneGeometry args={[0.13 + s.h * 0.07, h, 5]} />
            <meshStandardMaterial color="#bfeeff" emissive="#4fc3ff" emissiveIntensity={0.7} roughness={0.05} metalness={0.4} transparent opacity={0.88} />
          </mesh>
        );
      })}
      <pointLight position={[0, 0.8, 0]} color="#7fd8ff" intensity={10 * clamp01(f / 8)} distance={7} />
    </group>
  );
};

/** Chunks of the sidewalk lifting off and turning slowly, for gravity powers. */
export const Debris: React.FC<{ at: V3; f: number; count?: number; seed?: number }> = ({ at, f, count = 26, seed = 4 }) => {
  const bits = useMemo(() => {
    const r = rng(seed);
    return Array.from({ length: count }, () => ({ a: r() * Math.PI * 2, d: 0.7 + r() * 1.6, h: 0.3 + r() * 2.2, s: 0.07 + r() * 0.17, t: r() * 14, k: r() * 6 }));
  }, [count, seed]);
  return (
    <group position={at}>
      {bits.map((b, i) => {
        const g = clamp01((f - b.t) / 26), y = b.s / 2 + b.h * (1 - Math.pow(1 - g, 3)) + Math.sin(f / 9 + b.k) * 0.06 * g;
        return (
          <mesh key={i} position={[Math.cos(b.a) * b.d, y, Math.sin(b.a) * b.d * 0.8]} rotation={[b.k + f * 0.02 * g, b.a + f * 0.015 * g, 0]} scale={b.s} castShadow>
            <dodecahedronGeometry args={[1, 0]} /><meshStandardMaterial color="#6f6a80" roughness={0.85} flatShading emissive="#3a2166" emissiveIntensity={0.25} />
          </mesh>
        );
      })}
    </group>
  );
};

/** Camera jolt after a hit. Place it after CameraRig (scenes are, inside `story`). */
export const Shake: React.FC<{ f: number; amount?: number; life?: number }> = ({ f, amount = 0.14, life = 16 }) => {
  const camera = useThree((s) => s.camera);
  useLayoutEffect(() => {
    if (f < 0 || f > life) return;
    const k = amount * Math.pow(1 - f / life, 2);
    const dx = Math.sin(f * 7.3) * k, dy = Math.cos(f * 9.1) * k;
    camera.position.x += dx; camera.position.y += dy;
    return () => { camera.position.x -= dx; camera.position.y -= dy; };
  }, [f, amount, life, camera]);
  return null;
};
