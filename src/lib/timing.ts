import type { Timeline } from "./types";

const clean = (s: string) => s.toLowerCase().replace(/[^a-z0-9']/g, "");

/** Frame where a spoken phrase starts, so picture follows the voice. Throws if it is not in the narration. */
export const at = (tl: Timeline, phrase: string, nth = 0): number => {
  const want = phrase.split(/\s+/).map(clean);
  const have = tl.words.map((w) => clean(w.w));
  let seen = 0;
  for (let i = 0; i + want.length <= have.length; i++) {
    if (want.every((t, j) => have[i + j] === t) && seen++ === nth) return tl.words[i].from;
  }
  throw new Error(`"${phrase}" is not in the narration`);
};

export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
/** Smootherstep from 0 to 1 between two frames: slow in, slow out. */
export const ease = (frame: number, from: number, to: number) => {
  const t = clamp01((frame - from) / Math.max(1, to - from));
  return t * t * t * (t * (t * 6 - 15) + 10);
};
