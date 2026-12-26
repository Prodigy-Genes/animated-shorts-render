/** Shared canvas drawing for the storybook rig: inked shapes, two-part limbs and real period props. */
export const INK = "#1d1226";
export type G = CanvasRenderingContext2D;
export type Item = "lantern" | "paper" | "sack" | "pistol" | "rifle" | "keys";

export const path = (g: G, fill: string | CanvasGradient, draw: () => void, line = 11) => {
  g.beginPath(); draw(); g.fillStyle = fill; g.fill();
  if (line) { g.lineWidth = line; g.strokeStyle = INK; g.stroke(); }
};
/** A sleeve or leg: a rounded tapering stroke with ink around it and a lit edge. */
export const limb = (g: G, color: string, w0: number, w1: number, a: number[], b: number[], c: number[]) => {
  for (const [col, grow] of [[INK, 20], [color, 0]] as const) {
    g.strokeStyle = col; g.lineCap = "round";
    g.lineWidth = w0 + grow; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke();
    g.lineWidth = w1 + grow; g.beginPath(); g.moveTo(b[0], b[1]); g.lineTo(c[0], c[1]); g.stroke();
  }
  g.strokeStyle = "rgba(255,255,255,.13)"; g.lineWidth = w1 * 0.28;
  g.beginPath(); g.moveTo(a[0] - w0 * 0.22, a[1]); g.lineTo(b[0] - w1 * 0.22, b[1]); g.lineTo(c[0] - w1 * 0.2, c[1]); g.stroke();
};

const steel = (g: G, y0: number, y1: number) => {
  const s = g.createLinearGradient(0, y0, 0, y1);
  s.addColorStop(0, "#a9adbd"); s.addColorStop(0.35, "#5d6072"); s.addColorStop(1, "#2c2c3a");
  return s;
};
const wood = (g: G, y0: number, y1: number) => {
  const s = g.createLinearGradient(0, y0, 0, y1);
  s.addColorStop(0, "#b4743f"); s.addColorStop(0.5, "#84492a"); s.addColorStop(1, "#52291a");
  return s;
};

/** A six-shot revolver, muzzle towards +x, the hand at 0,0. */
const revolver = (g: G) => {
  path(g, steel(g, -62, -34), () => g.roundRect(34, -58, 128, 22, 5), 7);          // barrel
  path(g, "#3b3b49", () => g.roundRect(40, -38, 96, 9, 4), 6);                      // ejector rod
  path(g, "#2c2c3a", () => { g.moveTo(150, -58); g.lineTo(158, -76); g.lineTo(164, -58); g.closePath(); }, 6); // front sight
  path(g, steel(g, -66, -10), () => { g.moveTo(-34, -30); g.quadraticCurveTo(-28, -64, 6, -62); g.lineTo(46, -60); g.lineTo(46, -18); g.lineTo(-4, -12); g.lineTo(-30, -4); g.closePath(); }, 8); // frame
  path(g, steel(g, -62, -18), () => g.roundRect(-16, -62, 54, 44, 14), 7);           // cylinder
  g.strokeStyle = "rgba(20,15,30,.75)"; g.lineWidth = 5; for (const y of [-50, -34]) { g.beginPath(); g.moveTo(-6, y); g.lineTo(30, y); g.stroke(); }
  path(g, "#4a4b5a", () => { g.moveTo(-30, -54); g.quadraticCurveTo(-52, -74, -44, -82); g.lineTo(-26, -66); g.closePath(); }, 6); // hammer
  g.strokeStyle = INK; g.lineWidth = 8; g.beginPath(); g.arc(12, -6, 24, 0, Math.PI); g.stroke(); // trigger guard
  g.lineWidth = 6; g.beginPath(); g.moveTo(10, -14); g.quadraticCurveTo(4, 0, 14, 6); g.stroke();
  path(g, wood(g, -20, 76), () => { g.moveTo(-32, -18); g.quadraticCurveTo(-4, -16, -6, 2); g.quadraticCurveTo(-22, 36, -12, 70); g.quadraticCurveTo(-36, 88, -64, 66); g.quadraticCurveTo(-52, 20, -44, -4); g.closePath(); }, 8);
  path(g, "#d8b45a", () => g.arc(-30, 20, 8, 0, 7), 4);
};

/** A lever-action rifle, muzzle towards +x, the trigger hand at 0,0. */
const rifle = (g: G) => {
  path(g, wood(g, -20, 80), () => { g.moveTo(-46, -20); g.quadraticCurveTo(-100, -6, -172, 2); g.lineTo(-178, 68); g.quadraticCurveTo(-110, 54, -54, 24); g.closePath(); }, 8); // stock
  path(g, "#3b3b49", () => g.roundRect(-186, 0, 16, 70, 6), 6);                      // butt plate
  g.strokeStyle = INK; g.lineWidth = 17; g.beginPath(); g.ellipse(-6, 22, 34, 22, 0.15, 0, 7); g.stroke();
  g.strokeStyle = "#6a6d7e"; g.lineWidth = 7; g.stroke();                            // lever loop
  path(g, steel(g, -30, 14), () => { g.moveTo(-52, -22); g.lineTo(46, -28); g.lineTo(52, 12); g.lineTo(-48, 16); g.closePath(); }, 8); // receiver
  path(g, "#4a4b5a", () => { g.moveTo(-36, -22); g.quadraticCurveTo(-48, -44, -36, -48); g.lineTo(-22, -26); g.closePath(); }, 5); // hammer
  path(g, steel(g, -26, -10), () => g.roundRect(46, -26, 250, 15, 4), 6);            // barrel
  path(g, steel(g, -8, 6), () => g.roundRect(46, -9, 232, 13, 5), 6);                // magazine tube
  path(g, wood(g, -24, 12), () => { g.moveTo(48, -16); g.lineTo(150, -16); g.quadraticCurveTo(160, -4, 148, 10); g.lineTo(52, 14); g.closePath(); }, 7); // forearm
  path(g, "#2c2c3a", () => g.roundRect(154, -20, 12, 30, 3), 4);                     // band
  path(g, "#2c2c3a", () => { g.moveTo(280, -26); g.lineTo(286, -42); g.lineTo(292, -26); g.closePath(); }, 4); // sight
};

/** A stitched burlap sack hanging from the hand at 0,0. */
const sack = (g: G, sway: number) => {
  g.scale(0.86, 0.86);
  g.save(); g.rotate(sway);
  const body = () => { g.moveTo(-20, 26); g.bezierCurveTo(-70, 50, -150, 130, -140, 220); g.bezierCurveTo(-135, 295, -60, 300, 0, 292); g.bezierCurveTo(80, 302, 145, 280, 138, 205); g.bezierCurveTo(132, 120, 62, 52, 22, 26); g.closePath(); };
  path(g, "#a98355", body, 11);
  g.save(); g.beginPath(); body(); g.clip();
  g.lineWidth = 3; g.strokeStyle = "rgba(70,40,20,.28)";
  for (let i = -170; i <= 170; i += 17) { g.beginPath(); g.moveTo(i, 20); g.lineTo(i + 26, 310); g.stroke(); }
  for (let y = 40; y <= 300; y += 17) { g.beginPath(); g.moveTo(-170, y); g.lineTo(170, y - 12); g.stroke(); }
  g.fillStyle = "rgba(40,15,40,.28)"; g.beginPath(); g.ellipse(100, 210, 80, 130, 0.2, 0, 7); g.fill();
  g.restore();
  path(g, "#8a6a44", () => g.roundRect(-92, 160, 66, 60, 8), 6);                     // patch
  g.strokeStyle = "#f0dcae"; g.lineWidth = 5; g.setLineDash([11, 9]); g.strokeRect(-85, 167, 52, 46);
  g.beginPath(); g.moveTo(12, 70); g.quadraticCurveTo(34, 170, 10, 286); g.stroke(); g.setLineDash([]); // seam
  path(g, "#b99462", () => { g.moveTo(-42, -34); g.quadraticCurveTo(0, -12, 44, -38); g.quadraticCurveTo(26, 0, 24, 24); g.lineTo(-22, 24); g.quadraticCurveTo(-24, -2, -42, -34); }, 9); // gathered neck
  path(g, "#e0b95c", () => g.roundRect(-32, 14, 64, 20, 9), 7);                      // rope
  g.strokeStyle = "#e0b95c"; g.lineWidth = 9; g.beginPath(); g.moveTo(24, 26); g.quadraticCurveTo(58, 50, 44, 92); g.stroke();
  g.restore();
};

/** A ring with two old skeleton keys, hanging from the hand at 0,0. */
const keys = (g: G, sway: number) => {
  g.save(); g.translate(4, 30); g.rotate(sway);
  g.strokeStyle = INK; g.lineWidth = 17; g.beginPath(); g.arc(0, 8, 30, 0, 7); g.stroke();
  g.strokeStyle = "#c9ccd8"; g.lineWidth = 7; g.stroke();
  for (const [a, metal] of [[0.32, "#d9a73f"], [-0.26, "#f0c95a"]] as const) {
    g.save(); g.translate(0, 36); g.rotate(a);
    g.strokeStyle = INK; g.lineWidth = 24; g.beginPath(); g.arc(0, 14, 16, 0, 7); g.stroke(); g.strokeStyle = metal; g.lineWidth = 11; g.stroke();
    path(g, metal, () => g.roundRect(-7, 32, 14, 88, 5), 6);
    path(g, metal, () => { g.moveTo(5, 86); g.lineTo(36, 86); g.lineTo(36, 100); g.lineTo(23, 100); g.lineTo(23, 108); g.lineTo(36, 108); g.lineTo(36, 122); g.lineTo(5, 122); g.closePath(); }, 6);
    g.restore();
  }
  g.restore();
};

/** Draws a hand prop at the hand, then the fingers closed round it. */
export const drawItem = (g: G, item: Item, hx: number, hy: number, t: number, angle: number, skin: string) => {
  g.save(); g.translate(hx, hy);
  const sway = Math.sin(t / 8) * 0.07;
  if (item === "pistol") { g.rotate(angle); revolver(g); }
  if (item === "rifle") { g.rotate(angle); rifle(g); }
  if (item === "sack") sack(g, sway);
  if (item === "keys") keys(g, sway * 2.4);
  if (item === "lantern") {
    g.translate(0, 14); g.rotate(sway);
    g.strokeStyle = INK; g.lineWidth = 10; g.beginPath(); g.arc(0, 30, 30, Math.PI, 0); g.stroke();
    path(g, "#3a2f36", () => g.roundRect(-50, 28, 100, 24, 8), 9);
    const glow = g.createRadialGradient(0, 105, 6, 0, 105, 70); glow.addColorStop(0, "#fffbe0"); glow.addColorStop(0.5, "#ffc54d"); glow.addColorStop(1, "#e06a1f");
    path(g, glow, () => g.roundRect(-40, 52, 80, 105, 20), 9);
    path(g, "#3a2f36", () => g.roundRect(-52, 154, 104, 26, 8), 9);
    g.strokeStyle = INK; g.lineWidth = 7; for (const x of [-16, 16]) { g.beginPath(); g.moveTo(x, 54); g.lineTo(x, 154); g.stroke(); }
  }
  g.restore();
  if (item === "lantern" || item === "paper") return;
  path(g, skin, () => g.arc(hx, hy, 29, 0, 7), 9);
  g.strokeStyle = INK; g.lineWidth = 6; for (const dy of [-9, 7]) { g.beginPath(); g.moveTo(hx - 2, hy + dy); g.lineTo(hx + 24, hy + dy); g.stroke(); }
};
