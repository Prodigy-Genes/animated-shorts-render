/** Shared player for story shorts: one scene per script line, captions, the true/tale stamp and the mix. */
import React from "react";
import { ThreeCanvas } from "@remotion/three";
import { AbsoluteFill, Audio, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { CameraRig, type Shot, type V3 } from "./CameraRig";
import { Captions } from "./Captions";
import { PostFX } from "./PostFX";
import { clamp01 } from "./timing";
import type { Timeline, Video } from "./types";

export type Scene = { shots: Shot[]; draw: (f: number, len: number) => React.ReactNode };
export type Kind = "IT HAPPENED" | "ONCE TOLD";

/** Camera that opens on a hard cut and slowly pushes in. */
export const push = (pos: V3, look: V3, blur = 6, end = 0.86): Shot[] => [
  { frame: 0, pos, look, blur },
  { frame: 6, pos: [0, 1, 2].map((i) => look[i] + (pos[i] - look[i]) * end) as V3, look, blur, glide: 90 },
];

export const Stamp: React.FC<{ kind: Kind }> = ({ kind }) => {
  const frame = useCurrentFrame();
  const { width } = useVideoConfig();
  if (frame > 84) return null;
  const u = width / 1080, pop = clamp01((frame - 4) / 7), color = kind === "IT HAPPENED" ? "#b8343f" : "#3f6f8f";
  return (
    <AbsoluteFill style={{ alignItems: "center" }}>
      <div style={{
        position: "absolute", top: "9%", fontFamily: "Limelight", fontSize: 72 * u, color: "#24172a", background: "#fbf1da",
        border: `${8 * u}px solid #24172a`, borderRadius: 14 * u, padding: `${20 * u}px ${44 * u}px`,
        boxShadow: `inset 0 0 0 ${7 * u}px #fbf1da, inset 0 0 0 ${13 * u}px ${color}`,
        opacity: pop * (1 - clamp01((frame - 72) / 12)), transform: `rotate(-3deg) scale(${1.7 - 0.7 * pop})`,
      }}>{kind}</div>
    </AbsoluteFill>
  );
};

type Look = { captions?: React.FC<{ tl: Timeline }>; ink?: boolean; post?: React.ReactNode };

/** kind null = an invented story with no stamp. look swaps the captions and ink lines for another channel's style. */
export const story = (tl: Timeline, slug: string, kind: Kind | null, scenes: Scene[], look: Look = {}): Video => {
  const Words = look.captions ?? Captions;
  const starts = scenes.map((_, i) => tl.lines?.[i] ?? Math.round((i * tl.frames) / scenes.length));
  const shots = scenes.flatMap((s, i) => s.shots.map((c, j) => ({ ...c, frame: starts[i] + c.frame, glide: j === 0 ? 0 : c.glide })));
  const World: React.FC = () => {
    const frame = useCurrentFrame();
    let i = 0;
    while (i + 1 < scenes.length && frame >= starts[i + 1]) i++;
    return (
      <>
        <CameraRig shots={shots} />
        <React.Fragment key={i}>{scenes[i].draw(frame - starts[i], (starts[i + 1] ?? tl.frames) - starts[i])}</React.Fragment>
        {look.ink === false ? look.post ?? null : <PostFX />}
      </>
    );
  };
  const Short: React.FC = () => {
    const { width, height } = useVideoConfig();
    return (
      <AbsoluteFill style={{ background: "#000" }}>
        <ThreeCanvas width={width} height={height} shadows flat camera={{ fov: 46, near: 0.2, far: 800 }}>
          <World />
        </ThreeCanvas>
        <Words tl={tl} />
        {kind && <Stamp kind={kind} />}
        <Audio src={staticFile(`audio/${slug}/mix.wav`)} />
      </AbsoluteFill>
    );
  };
  return { component: Short, frames: tl.frames };
};
