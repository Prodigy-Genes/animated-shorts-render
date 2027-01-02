/** Storybook player: snappy camera, ink and lens effects, dips between places, and big word-by-word lettering. */
import React, { useEffect, useLayoutEffect, useMemo, useState } from "react";
import { useThree } from "@react-three/fiber";
import { ThreeCanvas } from "@remotion/three";
import { Bloom, BrightnessContrast, EffectComposer, HueSaturation, ToneMapping, Vignette } from "@react-three/postprocessing";
import { ToneMappingMode } from "postprocessing";
import { AbsoluteFill, Audio, continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import * as THREE from "three";
import type { V3 } from "../CameraRig";
import { Stamp, type Kind } from "../Story";
import font from "../fonts/Limelight-Regular.ttf";
import { clamp01 } from "../timing";
import type { Timeline, Video } from "../types";
import { InkPass } from "../vendor/ink";
import { LensBlur } from "../vendor/lensblur";
import { SceneStart } from "./actor";

/** A camera position. It arrives in `move` frames (0 = cut), fast first then settling, and then keeps creeping. */
export type Cam = { at: number; pos: V3; look: V3; move?: number; blur?: number; roll?: number };
export type Scene = { cam: Cam[]; draw: (f: number) => React.ReactNode; dip?: boolean };

const out = (t: number) => (t >= 1 ? 1 : 1 - 2 ** (-7 * t));
const mix = (a: V3, b: V3, t: number) => new THREE.Vector3(...a).lerp(new THREE.Vector3(...b), t);

const Camera: React.FC<{ cam: Cam[]; f: number }> = ({ cam, f }) => {
  const camera = useThree((s) => s.camera);
  useLayoutEffect(() => {
    // every scene arrives with a small burst, as if the camera had just swung onto it
    const first = cam[0];
    let pos = mix([first.pos[0] + 0.35, first.pos[1] + 0.12, first.pos[2] + 0.9], first.pos, out(clamp01(f / 16)));
    let look = new THREE.Vector3(...first.look), blur = first.blur ?? 4, roll = first.roll ?? 0, since = f;
    for (const c of cam.slice(1)) {
      if (f < c.at) break;
      const t = c.move === 0 ? 1 : out(clamp01((f - c.at) / (c.move ?? 18)));
      pos = pos.lerp(new THREE.Vector3(...c.pos), t); look = look.lerp(new THREE.Vector3(...c.look), t);
      blur += ((c.blur ?? blur) - blur) * t; roll += ((c.roll ?? 0) - roll) * t; since = f - c.at;
    }
    pos.lerp(look, Math.min(0.1, since * 0.0009));
    camera.position.copy(pos);
    camera.position.x += Math.sin(f / 23) * 0.012;
    camera.position.y += Math.sin(f / 31) * 0.01;
    camera.lookAt(look);
    camera.rotateZ(roll);
    camera.userData.focus = camera.position.distanceTo(look);
    camera.userData.blur = blur;
  });
  return null;
};

const Effects: React.FC = () => {
  const frame = useCurrentFrame();
  const { camera, scene } = useThree();
  const fx = useMemo(() => ({
    ink: new InkPass(scene, camera as THREE.PerspectiveCamera, { widthNear: 3.6, widthFar: 1.8 }),
    lens: new LensBlur({ maxCoC: 24 }),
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
      <Bloom mipmapBlur intensity={0.85} luminanceThreshold={0.92} luminanceSmoothing={0.2} radius={0.7} />
      <ToneMapping mode={ToneMappingMode.NEUTRAL} />
      <HueSaturation saturation={-0.02} />
      <BrightnessContrast brightness={-0.01} contrast={0.09} />
      <Vignette offset={0.22} darkness={0.66} />
    </EffectComposer>
  );
};

/** A few words at a time in cream lettering; the spoken word turns gold and hops. */
export const Lettering: React.FC<{ tl: Timeline }> = ({ tl }) => {
  const frame = useCurrentFrame();
  const { width } = useVideoConfig();
  const [handle] = useState(() => delayRender("lettering font"));
  useEffect(() => {
    new FontFace("Limelight", `url(${font})`).load().then((f) => { (document.fonts as unknown as Set<FontFace>).add(f); continueRender(handle); });
  }, [handle]);
  const c = tl.captions?.find((x) => frame >= x.from && frame < x.to);
  if (!c) return null;
  const u = width / 1080, pop = out(clamp01((frame - c.from) / 7));
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", top: "71%", left: 80 * u, right: 80 * u, textAlign: "center", fontFamily: "Limelight",
        fontSize: 108 * u, lineHeight: 1.12, textTransform: "uppercase", transform: `scale(${0.82 + 0.18 * pop})` }}>
        {c.words.map((w, i) => {
          const on = frame >= w.from && frame < (c.words[i + 1]?.from ?? c.to);
          return (
            <React.Fragment key={i}>
              <span style={{ display: "inline-block", margin: `0 ${14 * u}px`, color: on ? "#ffc83d" : "#fdf3dc", WebkitTextStroke: `${20 * u}px #1d1226`, paintOrder: "stroke fill",
                textShadow: `0 ${10 * u}px 0 rgba(29,18,38,.55)`, transform: on ? `translateY(${-10 * u}px) scale(1.08) rotate(-2deg)` : "none" }}>{w.w}</span>{" "}
            </React.Fragment>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

export const tale = (tl: Timeline, audio: string, kind: Kind, scenes: Scene[], frames = tl.frames): Video => {
  const starts = scenes.map((_, i) => tl.lines![i]);
  const index = (frame: number) => { let i = 0; while (i + 1 < scenes.length && frame >= starts[i + 1]) i++; return i; };
  const World: React.FC = () => {
    const frame = useCurrentFrame();
    const i = index(frame), f = frame - starts[i];
    return (
      <SceneStart.Provider value={starts[i]}>
        <Camera key={`c${i}`} cam={scenes[i].cam} f={f} />
        <React.Fragment key={i}>{scenes[i].draw(f)}</React.Fragment>
        <Effects />
      </SceneStart.Provider>
    );
  };
  const Short: React.FC = () => {
    const frame = useCurrentFrame();
    const { width, height } = useVideoConfig();
    const i = index(frame);
    const dip = scenes[i].dip ? 1 - clamp01((frame - starts[i]) / 8) : 0;
    return (
      <AbsoluteFill style={{ background: "#000" }}>
        <ThreeCanvas width={width} height={height} shadows flat camera={{ fov: 46, near: 0.15, far: 800 }}>
          <World />
        </ThreeCanvas>
        {dip > 0 && <AbsoluteFill style={{ background: "#0b0714", opacity: dip }} />}
        <Lettering tl={tl} />
        <Stamp kind={kind} />
        <Audio src={staticFile(`audio/${audio}/mix.wav`)} />
      </AbsoluteFill>
    );
  };
  return { component: Short, frames };
};
