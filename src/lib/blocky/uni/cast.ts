/** Who is who at Oddbrook University. All adults. Change a look here and every episode follows. */
import type { Look } from "./figure";

export const TOBI: Look = {
  skin: "#946a55", hair: { style: "curls", color: "#1c1210" },
  top: { type: "overshirt", color: "#5d7a4e", inner: "#f2efe8", trim: "#46603b" },
  bottom: { type: "cargo", color: "#2b2a33", trim: "#17161d" },
  shoes: { type: "sneaker", color: "#e9e4d8", accent: "#e8913a" },
  backpack: "#3f5b46", watch: "#3a3a46",
};
export const FEMI: Look = {
  skin: "#5f4033", hair: { style: "locs", color: "#160f0e", tie: "#e8c873" },
  top: { type: "varsity", color: "#6a2fb0", inner: "#f4f2f6", trim: "#f2e9d4" },
  bottom: { type: "jeans", color: "#35558a", trim: "#9fb6d8" },
  shoes: { type: "sneaker", color: "#f4f2f6", accent: "#6a2fb0" },
  chain: "#f0c75e", studs: "#eaf6ff", headphones: "#22202c",
};
export const ZARA: Look = {
  build: "her", skin: "#805744", lips: "#a82f45", lashes: true, eyes: "#7a4a22", hair: { style: "pony", color: "#120b0c", tie: "#f0c75e" },
  top: { type: "blazer", color: "#f3e7d3", inner: "#1b1620", trim: "#d9c7a8" },
  bottom: { type: "wide", color: "#f3e7d3" },
  shoes: { type: "heel", color: "#c9a24b", accent: "#f6dc8c" },
  chain: "#f6d478", hoops: "#f6d478", watch: "#f0c75e", shades: "head", bag: "#7d1f35", belt: "#8a6a33",
};
export const AMARA: Look = {
  build: "her", skin: "#54362b", lips: "#7e2438", lashes: true, hair: { style: "braids", color: "#1a1012", tie: "#f0c75e" },
  top: { type: "corset", color: "#1f6f66", inner: "#1f6f66", trim: "#14514b" },
  bottom: { type: "trousers", color: "#1e1b26", trim: "#3b3650" },
  shoes: { type: "heel", color: "#15121c", accent: "#f0c75e" },
  chain: "#f0c75e", hoops: "#f0c75e", bag: "#d9c7a8",
};
export const KIKI: Look = {
  build: "her", skin: "#a87e66", lips: "#c8506a", lashes: true, hair: { style: "puffs", color: "#2a1712", tie: "#ff7fb0" },
  top: { type: "knit", color: "#ef8fb4", inner: "#f4f2f6", trim: "#fbd5e2" },
  bottom: { type: "skirt", color: "#f4f2f6", trim: "#c9c4d4" },
  shoes: { type: "sneaker", color: "#f4f2f6", accent: "#ef8fb4" },
  hoops: "#f0c75e", specs: "#e8c873", bag: "#ef8fb4",
};
export const NOOR: Look = {
  build: "her", skin: "#cca088", lips: "#9c3d46", lashes: true, eyes: "#4a2c1c", hair: { style: "bob", color: "#24140f", tie: "#e8c873" },
  top: { type: "leather", color: "#181420", inner: "#b9243f", trim: "#2c2638" },
  bottom: { type: "jeans", color: "#8fa9cf", trim: "#c4d6ee" },
  shoes: { type: "boot", color: "#181420", accent: "#b9243f" },
  chain: "#dfe3ee", studs: "#eaf6ff", shades: "on",
};
