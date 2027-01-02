/** The side view of a storybook figure, facing +x, with a walk that keeps each planted foot still on the ground. */
import type { Cast } from "./actor";
import { drawItem, INK, limb, path, type G, type Item } from "./draw";

export const STEP = 250; // canvas units the body travels in one step
const SOLE = 1150;
const smooth = (t: number) => t * t * (3 - 2 * t);

export type SideFrame = { t: number; walked: number; walking: number; blink: number; talk: number; mouth: number; open: number; brow: number; smile: number; item?: Item; aim: boolean };

export const paintSide = (g: G, cast: Cast, fr: SideFrame) => {
  const { t, walking: w, item } = fr;
  const skin = cast.skin ?? "#f2bd92", coat = cast.coat, trousers = cast.trousers ?? "#3b3148", boots = cast.boots ?? "#2a1a22", hair = cast.hair;
  const p = fr.walked / (2 * STEP);
  const wave = Math.cos(p * Math.PI * 2);
  const bob = -Math.abs(Math.sin(p * Math.PI * 2)) * 20 * w + Math.sin(t / 11) * 4 * (1 - w);
  const kid = cast.child ? 1 : 0;
  g.lineJoin = g.lineCap = "round";

  const hipY = 878 + bob + kid * 40, ankleY = SOLE - 34, bone = (ankleY - 878 - kid * 40) / 2 + 9;
  const leg = (far: boolean) => {
    const q = (((p + (far ? 0.5 : 0)) % 1) + 1) % 1;
    const stance = q < 0.5, u = stance ? q * 2 : (q - 0.5) * 2;
    const fx = 400 + (far ? 18 : -10) + (stance ? STEP / 2 - STEP * u : -STEP / 2 + STEP * smooth(u)) * w;
    const lift = stance ? 0 : Math.sin(Math.PI * u) * 72 * w;
    const fy = ankleY - lift, hx = 400 + (far ? 14 : -10);
    const dx = fx - hx, dy = fy - hipY, d = Math.min(Math.hypot(dx, dy), bone * 2 - 1);
    const bend = Math.acos(Math.min(1, d / (2 * bone)));
    const aim = Math.atan2(dx, dy) + bend; // the knee points the way they walk
    const knee = [hx + Math.sin(aim) * bone, hipY + Math.cos(aim) * bone];
    limb(g, trousers, 66, 52, [hx, hipY], knee, [fx, fy]);
    const toe = stance ? (u > 0.75 ? (u - 0.75) * 1.6 : u < 0.15 ? -(0.15 - u) * 2 : 0) * w : 0.35 * Math.sin(Math.PI * u) * w;
    g.save(); g.translate(fx, fy); g.rotate(toe);
    path(g, boots, () => { g.moveTo(-34, -14); g.quadraticCurveTo(10, -26, 34, -4); g.quadraticCurveTo(86, 0, 84, 26); g.quadraticCurveTo(30, 40, -34, 32); g.closePath(); });
    g.restore();
    if (far) { g.save(); g.globalCompositeOperation = "source-atop"; g.fillStyle = "rgba(25,8,50,.3)"; g.fillRect(0, hipY - 20, 800, 400); g.restore(); }
  };

  const shY = 612 + bob + kid * 50;
  const holding = item && item !== "lantern";
  const arm = (far: boolean) => {
    const swing = (far ? 1 : -1) * wave * 0.62 * w + Math.sin(t / 13 + (far ? 2 : 0)) * 0.04;
    let a = swing + 0.04, b = a + 0.32 + Math.max(0, swing) * 0.5;
    if (!far && holding) {
      if (item === "sack") { a = -0.35; b = -2.0; }            // slung back over the shoulder
      else if (item === "keys") { a = 0.35; b = 1.2; }
      else if (fr.aim) { a = 1.35; b = 1.6; }
      else { a = 0.15 + swing * 0.2; b = item === "rifle" ? 1.25 : 0.9; }
    }
    const sh = [396 + (far ? 26 : 0), shY];
    const el = [sh[0] + Math.sin(a) * 138, sh[1] + Math.cos(a) * 138];
    const hand = [el[0] + Math.sin(b) * 126, el[1] + Math.cos(b) * 126];
    limb(g, coat, 68, 54, sh, el, hand);
    path(g, skin, () => g.arc(hand[0], hand[1], 32, 0, 7));
    if (far) { g.save(); g.globalCompositeOperation = "source-atop"; g.fillStyle = "rgba(25,8,50,.3)"; g.fillRect(0, shY - 60, 800, 270); g.restore(); }
    return hand;
  };

  arm(true);
  leg(true);
  leg(false);

  // torso
  const top = 562 + bob + kid * 50, hem = cast.dress ? 1040 + kid * 10 : 915 + bob * 0.4;
  const flap = -wave * wave * 26 * w + Math.sin(t / 10) * 4;
  const body = () => {
    g.moveTo(350, top); g.quadraticCurveTo(410, top - 26, 462, top + 8);
    if (cast.dress) { g.quadraticCurveTo(500, 720, 532 + flap, hem); g.quadraticCurveTo(400, hem + 40, 268 + flap, hem); g.quadraticCurveTo(318, 720, 350, top); }
    else { g.quadraticCurveTo(505, 700, 486 + flap * 0.3, hem); g.quadraticCurveTo(400, hem + 26, 320 + flap, hem); g.quadraticCurveTo(300, 700, 350, top); }
  };
  path(g, coat, body);
  g.save(); g.beginPath(); body(); g.clip();
  g.fillStyle = "rgba(30,8,60,.26)"; g.fillRect(260, top - 40, 100, 600); g.fillStyle = "rgba(30,8,60,.3)"; g.fillRect(250, top - 40, 320, 62);
  g.restore();
  if (cast.apron) path(g, cast.apron, () => { g.moveTo(448, 700); g.quadraticCurveTo(505, 800, 512 + flap, hem - 30); g.lineTo(456 + flap, hem - 24); g.quadraticCurveTo(440, 800, 420, 706); g.closePath(); }, 8);
  if (cast.cut === "santa") {
    path(g, "#2a1a22", () => g.roundRect(312, 788 + bob, 182, 46, 14), 9);             // belt
    path(g, "#f0c95a", () => g.roundRect(452, 790 + bob, 40, 42, 7), 7);
    path(g, "#fff7ea", () => g.roundRect(316 + flap, hem - 20, 178 - flap * 0.7, 40, 19), 9); // fur hem
  }
  if (cast.scarf) path(g, cast.scarf, () => { g.moveTo(348, top - 6); g.quadraticCurveTo(420, top + 40, 480, top + 6); g.lineTo(466, top + 40); g.quadraticCurveTo(410, top + 66, 366, top + 40); g.quadraticCurveTo(300, top + 70 + flap, 270 + flap, top + 130); g.lineTo(248 + flap, top + 96); g.quadraticCurveTo(300, top + 20, 348, top - 6); }, 9);

  // head
  const k = cast.child ? 1.12 : 1;
  g.save();
  g.translate(408, 570 + bob + kid * 50); g.rotate(Math.sin(t / 19) * 0.015 + w * 0.03); g.scale(k, k); g.translate(-408, -570);
  const cut = cast.cut ?? "short";
  if (cut === "braids") for (let i = 0; i < 4; i++) path(g, hair, () => g.ellipse(262 - i * 10 + Math.sin(t / 8 + i) * 5 * i * w, 470 + i * 52, 36 - i * 4, 34, 0, 0, 7), 9);
  if (cut === "bun") path(g, hair, () => g.arc(245, 270, 72, 0, 7));
  path(g, skin, () => { g.moveTo(405, 200); g.bezierCurveTo(545, 200, 578, 300, 574, 372); g.quadraticCurveTo(628, 430, 570, 444); g.bezierCurveTo(568, 530, 500, 578, 420, 578); g.bezierCurveTo(300, 578, 226, 500, 228, 390); g.bezierCurveTo(230, 280, 290, 200, 405, 200); }, 12);
  // eye and brow
  const open = fr.open * (1 - fr.blink);
  if (open < 0.18) { g.strokeStyle = INK; g.lineWidth = 12; g.beginPath(); g.moveTo(468, 388); g.quadraticCurveTo(500, 406, 532, 388); g.stroke(); }
  else {
    const ry = 44 * Math.min(open, 1.3);
    path(g, "#fffaf2", () => g.ellipse(500, 385, 33, ry, 0, 0, 7), 9);
    path(g, INK, () => g.arc(510, 390, 17, 0, 7), 0);
    path(g, "#fff", () => g.arc(503, 381, 8, 0, 7), 0);
    g.strokeStyle = INK; g.lineWidth = 12; g.beginPath(); g.ellipse(500, 385, 33, ry, 0, Math.PI * 1.08, Math.PI * 1.92); g.stroke();
  }
  g.strokeStyle = hair === "#f7f2ea" ? "#d9d2c4" : hair; g.lineWidth = cast.old || cast.beard ? 23 : 16;
  g.beginPath(); g.moveTo(464, 316 + fr.brow * 4); g.quadraticCurveTo(502, 300, 540, 316 + fr.brow * 24); g.stroke();
  const cheek = g.createRadialGradient(482, 462, 4, 482, 462, 50); cheek.addColorStop(0, "rgba(225,80,90,.45)"); cheek.addColorStop(1, "rgba(225,80,90,0)"); g.fillStyle = cheek; g.fillRect(430, 410, 110, 110);
  if (cast.freckles) { g.fillStyle = "rgba(150,70,40,.55)"; for (const [x, y] of [[470, 442], [494, 462], [520, 440]]) { g.beginPath(); g.arc(x, y, 6, 0, 7); g.fill(); } }
  // beard and mouth
  if (cast.beard === "full") path(g, hair, () => { g.moveTo(330, 440); g.bezierCurveTo(330, 620, 450, 690, 540, 640); g.bezierCurveTo(600, 600, 590, 500, 562, 476); g.bezierCurveTo(500, 520, 420, 500, 330, 440); }, 11);
  const gape = Math.max(fr.mouth, fr.talk), my = cast.beard ? 516 : 502;
  if (gape > 0.12) path(g, "#5a1830", () => { g.moveTo(498, my - 6); g.quadraticCurveTo(540, my - 14, 562, my - 12); g.quadraticCurveTo(548, my + gape * 62, 498, my - 6); }, 8);
  else { g.strokeStyle = INK; g.lineWidth = 11; g.beginPath(); g.moveTo(500, my - fr.smile * 6); g.quadraticCurveTo(534, my + fr.smile * 18, 564, my - 8 - fr.smile * 12); g.stroke(); }
  if (cast.beard) path(g, hair, () => { g.moveTo(560, 462); g.bezierCurveTo(520, 452, 470, 470, 462, 512); g.bezierCurveTo(505, 488, 540, 500, 578, 488); g.quadraticCurveTo(590, 466, 560, 462); }, 9);
  // ear
  path(g, skin, () => g.ellipse(372, 412, 34, 44, 0, 0, 7), 9);
  g.strokeStyle = "rgba(130,50,50,.55)"; g.lineWidth = 8; g.beginPath(); g.arc(374, 414, 16, 0.6, 4.6); g.stroke();
  // hair and hats
  if (cut !== "bald") path(g, hair, () => {
    g.moveTo(560, 300); g.bezierCurveTo(540, 175, 330, 140, 250, 250); g.bezierCurveTo(196, 320, 196, 440, 262, 510);
    g.bezierCurveTo(290, 470, 330, 450, 336, 392); g.quadraticCurveTo(352, 340, 420, 320); g.quadraticCurveTo(440, 270, 560, 300); g.closePath();
  });
  else path(g, hair, () => g.ellipse(262, 388, 40, 70, 0.2, 0, 7), 9);
  if (cut === "santa") {
    path(g, "#c22f35", () => { g.moveTo(566, 270); g.bezierCurveTo(540, 90, 300, 80, 190, 190); g.quadraticCurveTo(120 - wave * 12 * w, 260, 138, 340); g.quadraticCurveTo(180, 250, 232, 268); g.lineTo(236, 300); g.closePath(); });
    path(g, "#fff7ea", () => g.roundRect(226, 246, 356, 68, 32));
    path(g, "#fff7ea", () => g.arc(138, 356 + Math.sin(t / 7) * 6 + wave * 12 * w, 40, 0, 7));
  }
  if (cut === "cap") {
    path(g, "#4b4658", () => { g.moveTo(228, 292); g.bezierCurveTo(230, 130, 560, 130, 570, 270); g.closePath(); });
    path(g, "#37333f", () => g.ellipse(556, 278, 86, 24, 0.12, 0, 7));
  }
  if (cut === "police") {
    path(g, "#2b3a5c", () => { g.moveTo(232, 276); g.bezierCurveTo(240, 110, 560, 110, 566, 260); g.closePath(); });
    path(g, "#161d33", () => g.roundRect(228, 250, 348, 48, 18));
    path(g, "#161d33", () => g.ellipse(580, 292, 62, 18, 0.14, 0, 7));
    path(g, "#e8c25a", () => g.arc(536, 214, 21, 0, 7), 8);
  }
  g.restore();

  const hand = arm(false);
  if (item && item !== "paper") drawItem(g, item, hand[0], hand[1], t, item === "rifle" ? (fr.aim ? -0.05 : -0.5) : fr.aim ? -0.04 : 0.45, skin);
};
