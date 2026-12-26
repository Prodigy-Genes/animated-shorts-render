import React from "react";
import { Composition } from "remotion";
import type { Video } from "./lib/types";
import studio from "../config/studio.json";

declare const require: { context(dir: string, deep: boolean, match: RegExp): { keys(): string[]; (k: string): { video: Video } } };

// Every folder in src/videos with an index.tsx is a composition named after the folder.
const found = require.context("./videos", true, /^\.\/[^/]+\/index\.tsx$/);

export const Root: React.FC = () => (
  <>
    {found.keys().map((key) => {
      const id = key.split("/")[1];
      const { component, frames } = found(key).video;
      return <Composition key={id} id={id} component={component} durationInFrames={frames}
        fps={studio.fps} width={studio.width} height={studio.height} />;
    })}
  </>
);
