/** Hand-painted textures drawn in code. Seeded, so every frame and every render is identical. */
import * as THREE from "three";

export const rng = (seed: number) => () => {
  seed = (seed * 16807) % 2147483647;
  return (seed - 1) / 2147483646;
};

export const canvas = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) => {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d")!);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
};

const tile = (t: THREE.Texture, x: number, y: number) => {
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(x, y);
  return t;
};

const dabs = (g: CanvasRenderingContext2D, seed: number, n: number, colors: string[], rx: number, ry: number) => {
  const r = rng(seed);
  for (let i = 0; i < n; i++) {
    g.fillStyle = colors[Math.floor(r() * colors.length)];
    g.beginPath();
    g.ellipse(r() * g.canvas.width, r() * g.canvas.height, rx * (0.5 + r()), ry * (0.5 + r()), r() * 3.14, 0, 7);
    g.fill();
  }
};

export const grass = () => tile(canvas(512, 512, (g) => {
  g.fillStyle = "#74ad48";
  g.fillRect(0, 0, 512, 512);
  dabs(g, 3, 420, ["#6a9f40", "#82bb50", "#5f9440"], 16, 9);
  dabs(g, 9, 500, ["#9bcc5c", "#4f8236"], 2, 9);
}), 14, 14);

export const cobbles = () => tile(canvas(512, 512, (g) => {
  g.fillStyle = "#6f5a4a";
  g.fillRect(0, 0, 512, 512);
  const r = rng(5);
  for (let row = 0; row < 8; row++) {
    for (let i = 0; i < 6; i++) { // 6 stones exactly fill the tile; the last one is drawn twice so it wraps
      g.fillStyle = ["#c9b397", "#bca486", "#d6c1a4", "#ad9a83"][Math.floor(r() * 4)];
      const w = 512 / 6, x = i * w + (row % 2) * (w / 2) + 5;
      for (const dx of [0, -512]) { g.beginPath(); g.roundRect(x + dx, row * 64 + 5, w - 10, 54, 20); g.fill(); }
    }
  }
}), 2, 14);

export const plaster = (color: string, seed: number) => canvas(512, 640, (g) => {
  g.fillStyle = color;
  g.fillRect(0, 0, 512, 640);
  dabs(g, seed, 160, ["rgba(255,255,255,.07)", "rgba(90,50,30,.06)"], 36, 16);
  g.fillStyle = "#8d7a6b";
  g.fillRect(0, 580, 512, 60);
});

export const shingles = (color: string) => tile(canvas(512, 512, (g) => {
  g.fillStyle = color;
  g.fillRect(0, 0, 512, 512);
  const r = rng(11);
  for (let row = 0; row < 8; row++) {
    for (let i = -1; i < 9; i++) {
      const x = i * 64 + (row % 2) * 32;
      g.fillStyle = `rgba(${r() > 0.5 ? "255,220,190" : "60,15,10"},${0.06 + r() * 0.14})`;
      g.beginPath();
      g.roundRect(x, row * 64, 62, 62, [0, 0, 28, 28]);
      g.fill();
      g.strokeStyle = "rgba(50,15,15,.55)";
      g.lineWidth = 4;
      g.stroke();
    }
  }
}), 0.6, 0.6);

export const leaves = (seed: number) => canvas(512, 256, (g) => {
  g.fillStyle = "#3f8c43";
  g.fillRect(0, 0, 512, 256);
  dabs(g, seed, 320, ["#4fa14b", "#357a3c", "#64b354", "#2f6c38"], 15, 8);
});

export const cloud = (seed: number) => canvas(512, 256, (g) => {
  const r = rng(seed);
  g.fillStyle = "#ffffff";
  for (let i = 0; i < 9; i++) {
    const size = 30 + r() * 26 + 28 * Math.sin((Math.PI * i) / 8);
    g.beginPath();
    g.arc(90 + i * 41, 175 - size * 0.6, size, 0, 7);
    g.fill();
  }
});
