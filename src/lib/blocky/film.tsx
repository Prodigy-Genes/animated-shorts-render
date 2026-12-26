/** Player and camera for Oddbrook: cuts, whip pans, crash zooms and orbits, flashes, speed lines and one-word captions. */
import React, { useLayoutEffect } from "react";
import { useThree } from "@react-three/fiber";
import { ThreeCanvas } from "@remotion/three";
import { AbsoluteFill, Audio, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import * as THREE from "three";
import type { V3 } from "../CameraRig";
import { rng } from "../paint";
import { clamp01, ease } from "../timing";
import type { Timeline, Video } from "../types";
import { Cinema } from "./look";
import { PixelLine } from "./pixel";

/**
 * One camera set-up from frame `at`. It opens hard (cut), swinging in (whip) or slamming closer (crash),
 * then travels to `to`/`lookTo` over `dur` frames and/or circles its target by `orbit` radians.
 */
export type Shot = {
  at: number; pos: V3; look: V3; to?: V3; lookTo?: V3; dur?: number; orbit?: number;
  enter?: "cut" | "whipL" | "whipR" | "crash"; roll?: number; fov?: number; blur?: number;
};
export type Scene = { shots: Shot[]; draw: (f: number) => React.ReactNode; flash?: [number, string][]; lines?: [number, number]; tone?: string; title?: string; grade?: string };

const out = (t: number) => 1 - Math.pow(1 - clamp01(t), 3);

const Director: React.FC<{ shots: Shot[]; f: number }> = ({ shots, f }) => {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  useLayoutEffect(() => {
    let i = 0;
    while (i + 1 < shots.length && f >= shots[i + 1].at) i++;
    const s = shots[i], n = f - s.at;
    const k = ease(n, 0, s.dur ?? 60);
    const look = new THREE.Vector3(...s.look).lerp(new THREE.Vector3(...(s.lookTo ?? s.look)), k);
    const arm = new THREE.Vector3(...s.pos).lerp(new THREE.Vector3(...(s.to ?? s.pos)), k).sub(look);
    arm.applyAxisAngle(new THREE.Vector3(0, 1, 0), (s.orbit ?? 0) * k);
    arm.multiplyScalar(1 - Math.min(0.1, n * 0.001)); // never fully still
    if (s.enter === "crash") arm.multiplyScalar(1 + 0.55 * (1 - out(n / 6)));
    camera.position.copy(look).add(arm);
    camera.position.x += Math.sin(f / 13) * 0.025 + Math.sin(f / 5.3) * 0.008;
    camera.position.y += Math.cos(f / 17) * 0.022;
    camera.lookAt(look);
    const swing = s.enter === "whipL" ? 1 : s.enter === "whipR" ? -1 : 0;
    if (swing) camera.rotateOnWorldAxis(new THREE.Vector3(0, 1, 0), swing * 0.95 * (1 - out(n / 9)));
    camera.rotateZ((s.roll ?? 0) * (1 - 0.35 * k) + swing * 0.05 * (1 - out(n / 12)));
    camera.fov = (s.fov ?? 46) + (s.enter === "crash" ? -6 * (1 - out(n / 10)) : 0);
    camera.updateProjectionMatrix();
    camera.userData.focus = arm.length();
    camera.userData.blur = s.blur ?? 5;
  }, [f, shots, camera]);
  return null;
};

const SpeedLines: React.FC<{ strength: number }> = ({ strength }) => {
  const frame = useCurrentFrame();
  const r = rng(Math.floor(frame / 2) + 5);
  return (
    <svg viewBox="0 0 1080 1920" width="100%" height="100%" style={{ position: "absolute", opacity: strength }}>
      {Array.from({ length: 46 }, (_, i) => {
        const a = (i / 46) * Math.PI * 2 + r() * 0.12, w = 0.006 + r() * 0.012, near = 620 + r() * 300;
        const pt = (ang: number, d: number) => `${540 + Math.cos(ang) * d * 0.8},${900 + Math.sin(ang) * d * 1.3}`;
        return <polygon key={i} points={`${pt(a, near)} ${pt(a - w, 1500)} ${pt(a + w, 1500)}`} fill="#ffffff" opacity={0.85} />;
      })}
    </svg>
  );
};

/** One word at a time, big, popping in as it is said. */
export type Caption = { top: string; size: number };
export const PopWords: React.FC<{ tl: Timeline; tone?: string; look?: Caption }> = ({ tl, tone, look }) => {
  const frame = useCurrentFrame();
  const { width } = useVideoConfig();
  // the captions carry the script's spelling; the raw word list is what the voice model heard
  const words = (tl.captions ?? []).flatMap((c) => c.words.map((w, k) => ({ ...w, to: c.words[k + 1]?.from ?? c.to })));
  let i = -1;
  while (i + 1 < words.length && frame >= words[i + 1].from) i++;
  const word = words[i];
  if (!word || frame > word.to + 14) return null;
  const u = width / 1080, pop = clamp01((frame - word.from) / 4);
  const px = Math.min(look?.size ?? 26, 860 / (word.w.length * 6 + 2)) * u;
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", top: look?.top ?? "69%", left: 0, right: 0, display: "flex", justifyContent: "center",
        transform: `scale(${1.3 - 0.3 * out(pop)}) rotate(${(i % 2 ? 1.6 : -1.6) * (1 - pop * 0.5)}deg)` }}>
        <PixelLine words={[{ w: word.w, on: word.w.length > 4 || /[!?]$/.test(word.w), c: tone }]} px={px} />
      </div>
    </AbsoluteFill>
  );
};

/** One scene per narration line. `frames` cuts the film short (for samples). */
export const film = (tl: Timeline, audio: string, scenes: Scene[], frames = tl.frames, caption?: Caption): Video => {
  const starts = scenes.map((_, i) => tl.lines![i]);
  const find = (frame: number) => { let i = 0; while (i + 1 < scenes.length && frame >= starts[i + 1]) i++; return i; };
  const World: React.FC = () => {
    const frame = useCurrentFrame();
    const i = find(frame), f = frame - starts[i];
    return (
      <>
        <React.Fragment key={i}>
          <Director shots={scenes[i].shots} f={f} />
          {scenes[i].draw(f)}
        </React.Fragment>
        <Cinema />
      </>
    );
  };
  const Film: React.FC = () => {
    const { width, height } = useVideoConfig();
    const frame = useCurrentFrame();
    const i = find(frame), f = frame - starts[i], scene = scenes[i];
    return (
      <AbsoluteFill style={{ background: "#000" }}>
        <AbsoluteFill style={{ filter: scene.grade }}>
          <ThreeCanvas width={width} height={height} shadows flat camera={{ fov: 46, near: 0.2, far: 800 }}>
            <World />
          </ThreeCanvas>
        </AbsoluteFill>
        {scene.grade && <AbsoluteFill style={{ background: "radial-gradient(ellipse 90% 70% at 50% 44%, transparent 45%, rgba(3,2,12,0.72) 100%)" }} />}
        {scene.lines && f >= scene.lines[0] && f < scene.lines[1] && <SpeedLines strength={clamp01((f - scene.lines[0]) / 4) * clamp01((scene.lines[1] - f) / 8)} />}
        {scene.flash?.map(([at, color]) => f >= at && f < at + 7 && <AbsoluteFill key={at} style={{ background: color, opacity: 0.85 * (1 - (f - at) / 7) }} />)}
        <PopWords tl={tl} tone={scene.tone} look={caption} />
        {scene.title && (
          <div style={{ position: "absolute", top: "8%", left: 0, right: 0, display: "flex", justifyContent: "center" }}>
            <PixelLine words={[{ w: scene.title, on: true }]} px={width / 108} />
          </div>
        )}
        <Audio src={staticFile(`audio/${audio}/mix.wav`)} />
      </AbsoluteFill>
    );
  };
  return { component: Film, frames };
};
