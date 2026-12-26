import React, { useEffect, useState } from "react";
import { AbsoluteFill, continueRender, delayRender, useCurrentFrame, useVideoConfig } from "remotion";
import font from "./fonts/Limelight-Regular.ttf";
import { clamp01 } from "./timing";
import type { Timeline } from "./types";

const INK = "#24172a", PAPER = "#fbf1da", RED = "#b8343f", STRAW = "#f2cc62";

/** The little straw boater that sits on top of each card. */
const Boater: React.FC<{ size: number }> = ({ size }) => (
  <svg width={size} height={size * 0.5} viewBox="0 0 120 60">
    <ellipse cx="60" cy="44" rx="56" ry="12" fill={STRAW} stroke={INK} strokeWidth="6" />
    <path d="M30 44 L32 12 Q60 4 88 12 L90 44 Q60 52 30 44 Z" fill={STRAW} stroke={INK} strokeWidth="6" strokeLinejoin="round" />
    <path d="M31 30 Q60 38 89 30 L90 42 Q60 50 30 42 Z" fill={RED} />
  </svg>
);

/** 1920s title cards with the spoken word in hat-band red. Sits above the Shorts title and buttons. */
export const Captions: React.FC<{ tl: Timeline }> = ({ tl }) => {
  const frame = useCurrentFrame();
  const { width } = useVideoConfig();
  const [handle] = useState(() => delayRender("caption font"));
  useEffect(() => {
    new FontFace("Limelight", `url(${font})`).load().then((f) => { (document.fonts as unknown as Set<FontFace>).add(f); continueRender(handle); });
  }, [handle]);
  const n = tl.captions?.findIndex((x) => frame >= x.from && frame < x.to) ?? -1;
  if (n < 0) return null;
  const c = tl.captions![n];
  const u = width / 1080;
  const pop = clamp01((frame - c.from) / 5);
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", top: "74%", left: 0, right: 0, display: "flex", justifyContent: "center" }}>
        <div style={{
          position: "relative", maxWidth: 940 * u, padding: `${34 * u}px ${48 * u}px ${26 * u}px`, textAlign: "center",
          background: PAPER, border: `${8 * u}px solid ${INK}`, borderRadius: 14 * u,
          boxShadow: `inset 0 0 0 ${7 * u}px ${PAPER}, inset 0 0 0 ${11 * u}px ${RED}, 0 ${12 * u}px 0 rgba(36,23,42,.45)`,
          fontFamily: "Limelight", fontSize: 76 * u, lineHeight: 1.2, textTransform: "uppercase", color: INK,
          transform: `rotate(${n % 2 ? 1.2 : -1.2}deg) scale(${0.86 + 0.14 * pop + 0.05 * Math.sin(Math.PI * pop)})`,
        }}>
          <div style={{ position: "absolute", top: -50 * u, left: "50%", marginLeft: -55 * u, lineHeight: 0 }}><Boater size={110 * u} /></div>
          {c.words.map((w, i) => (
            <React.Fragment key={i}>
              <span style={{ color: frame >= w.from && frame < (c.words[i + 1]?.from ?? c.to) ? RED : INK }}>{w.w}</span>{" "}
            </React.Fragment>
          ))}
        </div>
      </div>
    </AbsoluteFill>
  );
};
