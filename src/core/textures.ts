import Phaser from 'phaser';
import { seededRandom } from '@/utils/math';

/**
 * All art in the starter is **generated at runtime** with the canvas API.
 *
 * That is a deliberate choice:
 *  - no external asset downloads, no licensing questions
 *  - every pixel is replaceable — see docs/ASSETS.md
 *  - participants can read exactly how a sprite is made
 *
 * To use your own art, drop a PNG in `public/assets/` and either load it in
 * PreloadScene or replace a generator here.
 */

export const TEX = {
  hero: 'hero',
  walker: 'walker',
  jam: 'jam',
  cng: 'cng',
  npc: 'npc',
  coin: 'coin',
  tender: 'tender',
  checkpoint: 'checkpoint',
  damBolt: 'dam-bolt',
  generator: 'generator',
  gate: 'gate',
  addaSwitch: 'adda-switch',
  loadShade: 'load-shade',
  goal: 'goal',
  spring: 'spring',
  spike: 'spike',
  platform: 'platform',
  particle: 'particle',
  tileGrass: 'tile-grass',
  tileDirt: 'tile-dirt',
  tileOneway: 'tile-oneway',
} as const;

/** The hero sheet is 8 frames of 32×32, laid out left to right. */
export const HERO_FRAME_SIZE = 32;
export const HERO_FRAME_COUNT = 8;

type Ctx = CanvasRenderingContext2D;

function makeCanvas(
  scene: Phaser.Scene,
  key: string,
  width: number,
  height: number,
  draw: (ctx: Ctx) => void,
): void {
  if (scene.textures.exists(key)) return;
  const texture = scene.textures.createCanvas(key, width, height);
  if (!texture) return;
  const ctx = texture.getContext();
  ctx.imageSmoothingEnabled = false;
  draw(ctx);
  texture.refresh();
}

function rounded(ctx: Ctx, x: number, y: number, w: number, h: number, r: number): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function circle(ctx: Ctx, x: number, y: number, r: number): void {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.closePath();
}

/* ------------------------------------------------------------------ tiles */

function drawDirt(ctx: Ctx): void {
  ctx.fillStyle = '#7a5230';
  ctx.fillRect(0, 0, 32, 32);

  // subtle banding so large ground masses do not look flat
  ctx.fillStyle = 'rgba(0, 0, 0, 0.10)';
  ctx.fillRect(0, 22, 32, 10);

  const rand = seededRandom(7);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.16)';
  for (let i = 0; i < 9; i++) {
    ctx.fillRect(Math.floor(rand() * 28), 10 + Math.floor(rand() * 20), 3, 2);
  }
  ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
  for (let i = 0; i < 5; i++) {
    ctx.fillRect(Math.floor(rand() * 28), 4 + Math.floor(rand() * 16), 2, 2);
  }

  ctx.strokeStyle = 'rgba(0, 0, 0, 0.25)';
  ctx.lineWidth = 1;
  ctx.strokeRect(0.5, 0.5, 31, 31);
}

function drawGrassTop(ctx: Ctx): void {
  drawDirt(ctx);

  ctx.fillStyle = '#4fae56';
  ctx.fillRect(0, 0, 32, 9);
  ctx.fillStyle = '#6fd272';
  ctx.fillRect(0, 0, 32, 4);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.12)';
  ctx.fillRect(0, 9, 32, 2);

  // little blades poking down into the dirt
  ctx.fillStyle = '#4fae56';
  for (let i = 0; i < 4; i++) {
    const x = 3 + i * 8;
    ctx.fillRect(x, 9, 3, 3);
    ctx.fillRect(x + 1, 12, 1, 2);
  }
}

function drawOneway(ctx: Ctx): void {
  ctx.clearRect(0, 0, 32, 32);
  ctx.fillStyle = '#c98a4b';
  ctx.fillRect(0, 6, 32, 8);
  ctx.fillStyle = '#e8ab63';
  ctx.fillRect(0, 6, 32, 3);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.18)';
  ctx.fillRect(0, 12, 32, 2);
  // a hint of support so the platform reads as solid
  ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
  ctx.fillRect(6, 14, 3, 4);
  ctx.fillRect(23, 14, 3, 4);
}

function drawSpike(ctx: Ctx): void {
  ctx.clearRect(0, 0, 32, 32);
  ctx.fillStyle = '#3d4450';
  ctx.fillRect(2, 26, 28, 5);
  ctx.fillStyle = '#c9d1d9';
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 4; i++) {
    const x = 2 + i * 7;
    ctx.beginPath();
    ctx.moveTo(x, 26);
    ctx.lineTo(x + 3.5, 12);
    ctx.lineTo(x + 7, 26);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
  for (let i = 0; i < 4; i++) {
    const x = 2 + i * 7;
    ctx.fillRect(x + 3, 16, 1, 8);
  }
}

function drawSpring(ctx: Ctx): void {
  ctx.clearRect(0, 0, 32, 32);
  // base
  ctx.fillStyle = '#4b5563';
  ctx.fillRect(3, 27, 26, 5);
  // coil
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(9, 26);
  ctx.lineTo(23, 23);
  ctx.lineTo(9, 20);
  ctx.lineTo(23, 17);
  ctx.stroke();
  // top plate
  ctx.fillStyle = '#ef476f';
  rounded(ctx, 4, 11, 24, 7, 3);
  ctx.fill();
  ctx.fillStyle = '#ff7a99';
  ctx.fillRect(6, 11, 20, 3);
}

function drawPlatform(ctx: Ctx): void {
  ctx.clearRect(0, 0, 96, 24);
  ctx.fillStyle = '#b07a3c';
  rounded(ctx, 0, 2, 96, 18, 5);
  ctx.fill();
  ctx.fillStyle = '#d79a55';
  ctx.fillRect(2, 3, 92, 5);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
  ctx.fillRect(2, 17, 92, 3);
  ctx.fillStyle = '#5d3d1c';
  [10, 48, 86].forEach((x) => {
    circle(ctx, x, 11, 2);
    ctx.fill();
  });
}

/* ------------------------------------------------------------------- items */

function drawCoin(ctx: Ctx): void {
  ctx.clearRect(0, 0, 24, 24);
  circle(ctx, 12, 12, 10);
  ctx.fillStyle = '#c98a12';
  ctx.fill();
  circle(ctx, 12, 12, 8);
  ctx.fillStyle = '#ffd166';
  ctx.fill();
  circle(ctx, 12, 12, 5);
  ctx.fillStyle = '#f2b632';
  ctx.fill();
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath();
  ctx.arc(9, 8, 3, Math.PI * 0.9, Math.PI * 1.7);
  ctx.strokeStyle = '#fff3c4';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#b8790a';
  ctx.fillRect(11, 7, 2, 10);
}

function drawGoal(ctx: Ctx): void {
  ctx.clearRect(0, 0, 32, 96);
  // pole
  ctx.fillStyle = '#b9c2cc';
  ctx.fillRect(13, 6, 6, 90);
  ctx.fillStyle = '#e8eef4';
  ctx.fillRect(13, 6, 2, 90);
  // ball on top
  circle(ctx, 16, 6, 4);
  ctx.fillStyle = '#ffd166';
  ctx.fill();
  // flag
  ctx.fillStyle = '#ef476f';
  ctx.beginPath();
  ctx.moveTo(19, 10);
  ctx.lineTo(31, 18);
  ctx.lineTo(19, 26);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ff8ba5';
  ctx.beginPath();
  ctx.moveTo(19, 10);
  ctx.lineTo(26, 14);
  ctx.lineTo(19, 18);
  ctx.closePath();
  ctx.fill();
}

function drawNpc(ctx: Ctx): void {
  ctx.clearRect(0, 0, 32, 32);
  // antenna
  ctx.strokeStyle = '#9fb4cc';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(16, 7);
  ctx.lineTo(16, 3);
  ctx.stroke();
  circle(ctx, 16, 3, 2);
  ctx.fillStyle = '#ffd166';
  ctx.fill();
  // body
  ctx.fillStyle = '#5aa9f2';
  rounded(ctx, 7, 7, 18, 20, 7);
  ctx.fill();
  ctx.fillStyle = '#8ac6ff';
  rounded(ctx, 9, 8, 14, 8, 5);
  ctx.fill();
  // visor
  ctx.fillStyle = '#122030';
  rounded(ctx, 9, 14, 14, 7, 3);
  ctx.fill();
  ctx.fillStyle = '#7ef2d0';
  circle(ctx, 13, 17, 1.6);
  ctx.fill();
  circle(ctx, 19, 17, 1.6);
  ctx.fill();
  // feet
  ctx.fillStyle = '#2f5f8f';
  rounded(ctx, 8, 26, 6, 4, 2);
  ctx.fill();
  rounded(ctx, 18, 26, 6, 4, 2);
  ctx.fill();
}

function drawWalker(ctx: Ctx): void {
  // two 32×32 frames side by side
  ctx.clearRect(0, 0, 64, 32);
  const frame = (ox: number, squash: number, footShift: number) => {
    const h = 18 + squash;
    const top = 30 - h;
    ctx.fillStyle = '#8f5cf7';
    rounded(ctx, ox + 6, top, 20, h, 8);
    ctx.fill();
    ctx.fillStyle = '#b58bff';
    rounded(ctx, ox + 8, top + 2, 16, 7, 5);
    ctx.fill();

    // eyes
    ctx.fillStyle = '#ffffff';
    circle(ctx, ox + 12, top + 8, 3);
    ctx.fill();
    circle(ctx, ox + 20, top + 8, 3);
    ctx.fill();
    ctx.fillStyle = '#241a12';
    circle(ctx, ox + 12.8, top + 8.4, 1.4);
    ctx.fill();
    circle(ctx, ox + 20.8, top + 8.4, 1.4);
    ctx.fill();

    // feet
    ctx.fillStyle = '#4a2f99';
    rounded(ctx, ox + 7 + footShift, 27, 7, 4, 2);
    ctx.fill();
    rounded(ctx, ox + 18 - footShift, 27, 7, 4, 2);
    ctx.fill();
  };
  frame(0, 0, 1);
  frame(32, 2, -1);
}

/** A wide, slow traffic-jam block: flat roof, two windows, amber stripe. */
function drawJam(ctx: Ctx): void {
  ctx.clearRect(0, 0, 48, 32);

  ctx.fillStyle = '#d64545';
  rounded(ctx, 2, 9, 44, 15, 5);
  ctx.fill();
  ctx.fillStyle = '#f2a03d';
  rounded(ctx, 7, 3, 34, 9, 4);
  ctx.fill();
  ctx.fillStyle = '#243042';
  ctx.fillRect(11, 5, 10, 6);
  ctx.fillRect(27, 5, 10, 6);
  ctx.fillStyle = '#ffe0a3';
  ctx.fillRect(4, 18, 40, 3);
  ctx.fillStyle = '#1f2430';
  circle(ctx, 13, 26, 4);
  ctx.fill();
  circle(ctx, 35, 26, 4);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.lineWidth = 1;
  rounded(ctx, 2, 9, 44, 15, 5);
  ctx.stroke();
}

/** A CNG auto-rickshaw: green shell, black canopy, single headlight. */
function drawCng(ctx: Ctx): void {
  ctx.clearRect(0, 0, 40, 28);

  ctx.fillStyle = '#12321f';
  rounded(ctx, 6, 2, 28, 11, 5);
  ctx.fill();
  ctx.fillStyle = '#2f7d4f';
  rounded(ctx, 3, 9, 34, 13, 6);
  ctx.fill();
  ctx.fillStyle = '#9fe8c0';
  ctx.fillRect(8, 12, 10, 5);
  ctx.fillStyle = '#ffd166';
  circle(ctx, 33, 16, 3);
  ctx.fill();
  ctx.fillStyle = '#1f2430';
  circle(ctx, 11, 23, 4);
  ctx.fill();
  circle(ctx, 29, 23, 4);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.lineWidth = 1;
  rounded(ctx, 3, 9, 34, 13, 6);
  ctx.stroke();
}

/** A sealed envelope: white paper, fold lines, red wax seal. */
function drawTender(ctx: Ctx): void {
  ctx.clearRect(0, 0, 24, 24);

  ctx.fillStyle = '#f4f8ff';
  rounded(ctx, 2, 5, 20, 14, 3);
  ctx.fill();
  ctx.strokeStyle = '#8fa3bd';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(3, 6);
  ctx.lineTo(12, 13);
  ctx.lineTo(21, 6);
  ctx.stroke();
  ctx.strokeStyle = '#b9c9dd';
  ctx.lineWidth = 1;
  rounded(ctx, 2, 5, 20, 14, 3);
  ctx.stroke();
  ctx.fillStyle = '#ef476f';
  circle(ctx, 18, 16, 3);
  ctx.fill();
}

/** A roadside tea stall: striped awning, counter, two cups and a kettle. */
function drawCheckpoint(ctx: Ctx): void {
  ctx.clearRect(0, 0, 32, 44);

  // awning
  ctx.fillStyle = '#d9534f';
  ctx.fillRect(2, 3, 28, 10);
  ctx.fillStyle = '#fff3e0';
  for (let i = 0; i < 4; i++) ctx.fillRect(3 + i * 7, 3, 4, 10);
  ctx.fillStyle = '#7a2b28';
  ctx.fillRect(1, 12, 30, 3);

  // poles
  ctx.fillStyle = '#6b4a32';
  ctx.fillRect(4, 13, 3, 24);
  ctx.fillRect(25, 13, 3, 24);

  // counter
  ctx.fillStyle = '#8b5e3c';
  rounded(ctx, 3, 30, 26, 10, 2);
  ctx.fill();
  ctx.fillStyle = '#b9855a';
  ctx.fillRect(5, 31, 22, 3);

  // cups
  ctx.fillStyle = '#f4f8ff';
  rounded(ctx, 9, 24, 6, 6, 1);
  ctx.fill();
  rounded(ctx, 18, 24, 6, 6, 1);
  ctx.fill();
  ctx.fillStyle = '#a8612f';
  ctx.fillRect(10, 25, 4, 2);
  ctx.fillRect(19, 25, 4, 2);

  // kettle
  ctx.fillStyle = '#3d4450';
  rounded(ctx, 13, 16, 7, 6, 2);
  ctx.fill();
  ctx.strokeStyle = '#3d4450';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(20, 18);
  ctx.lineTo(24, 16);
  ctx.stroke();

  // steam
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.7)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(12, 22);
  ctx.quadraticCurveTo(10, 19, 12, 17);
  ctx.moveTo(21, 22);
  ctx.quadraticCurveTo(23, 19, 21, 17);
  ctx.stroke();
}

/** A "Dam-er Bolt": a brass bolt wearing a price-hike tag. */
function drawDamBolt(ctx: Ctx): void {
  ctx.clearRect(0, 0, 32, 32);

  // shaft + thread
  ctx.fillStyle = '#c8a03c';
  rounded(ctx, 13, 12, 8, 17, 2);
  ctx.fill();
  ctx.fillStyle = '#8f6d21';
  ctx.fillRect(13, 16, 8, 2);
  ctx.fillRect(13, 20, 8, 2);
  ctx.fillRect(13, 24, 8, 2);

  // hex head
  ctx.fillStyle = '#f0c95b';
  ctx.beginPath();
  ctx.moveTo(10, 12);
  ctx.lineTo(12, 5);
  ctx.lineTo(22, 5);
  ctx.lineTo(24, 12);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#fff0b8';
  ctx.fillRect(12, 6, 10, 2);

  // price tag
  ctx.fillStyle = '#ef476f';
  ctx.beginPath();
  ctx.moveTo(3, 4);
  ctx.lineTo(15, 4);
  ctx.lineTo(18, 9);
  ctx.lineTo(15, 14);
  ctx.lineTo(3, 14);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 9px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('+', 10, 11);

  // feet
  ctx.fillStyle = '#4a3a12';
  rounded(ctx, 12, 28, 4, 3, 1);
  ctx.fill();
  rounded(ctx, 18, 28, 4, 3, 1);
  ctx.fill();
}

/** A hand-portable generator: yellow case, handle, and a lightning bolt. */
function drawGenerator(ctx: Ctx): void {
  ctx.clearRect(0, 0, 28, 28);

  // handle
  ctx.strokeStyle = '#3d4450';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(9, 7);
  ctx.lineTo(9, 4);
  ctx.lineTo(19, 4);
  ctx.lineTo(19, 7);
  ctx.stroke();

  // case
  ctx.fillStyle = '#d9a326';
  rounded(ctx, 3, 7, 22, 18, 4);
  ctx.fill();
  ctx.fillStyle = '#ffd166';
  rounded(ctx, 5, 9, 18, 6, 3);
  ctx.fill();
  ctx.fillStyle = '#8a6415';
  ctx.fillRect(5, 21, 18, 2);

  // bolt
  ctx.fillStyle = '#7ef2d0';
  ctx.beginPath();
  ctx.moveTo(16, 11);
  ctx.lineTo(11, 18);
  ctx.lineTo(15, 18);
  ctx.lineTo(12, 24);
  ctx.lineTo(19, 16);
  ctx.lineTo(15, 16);
  ctx.closePath();
  ctx.fill();
}

/** A shutter barricade with a bold HARTAL banner, tall enough to block a jump. */
function drawGate(ctx: Ctx): void {
  ctx.clearRect(0, 0, 64, 224);
  ctx.fillStyle = '#2b3038';
  ctx.fillRect(0, 0, 64, 224);
  ctx.fillStyle = '#3c434e';
  for (let y = 4; y < 224; y += 22) ctx.fillRect(2, y, 60, 16);
  ctx.fillStyle = '#1b1f27';
  ctx.fillRect(0, 0, 5, 224);
  ctx.fillRect(59, 0, 5, 224);

  // banner
  ctx.fillStyle = '#d64545';
  ctx.fillRect(0, 88, 64, 48);
  ctx.fillStyle = '#ffe9a8';
  ctx.fillRect(0, 92, 64, 3);
  ctx.fillRect(0, 129, 64, 3);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 15px ui-monospace, monospace';
  ctx.textAlign = 'center';
  ctx.fillText('HARTAL', 32, 120);

  // padlock
  ctx.fillStyle = '#ffd166';
  rounded(ctx, 25, 150, 14, 12, 3);
  ctx.fill();
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(32, 150, 5, Math.PI, 0);
  ctx.stroke();
}

/** A small adda switchboard: lever up means "ready to open". */
function drawAddaSwitch(ctx: Ctx): void {
  ctx.clearRect(0, 0, 28, 28);
  ctx.fillStyle = '#3d4450';
  rounded(ctx, 2, 12, 24, 14, 3);
  ctx.fill();
  ctx.fillStyle = '#6b7a8d';
  rounded(ctx, 5, 15, 18, 4, 2);
  ctx.fill();
  ctx.fillStyle = '#7ef2d0';
  ctx.fillRect(6, 21, 5, 3);
  ctx.fillStyle = '#ef476f';
  ctx.fillRect(17, 21, 5, 3);
  // lever
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(14, 14);
  ctx.lineTo(19, 5);
  ctx.stroke();
  ctx.fillStyle = '#ffd166';
  circle(ctx, 19, 5, 3);
  ctx.fill();
}

function drawHero(ctx: Ctx): void {
  const ink = '#241a12';
  const body = '#f7a83c';
  const bodyDark = '#d9842a';
  const scarf = '#ef476f';
  const shoe = '#2c2f3a';

  const drawFrame = (index: number) => {
    const ox = index * HERO_FRAME_SIZE;
    ctx.save();
    ctx.clearRect(ox, 0, 32, 32);

    const isRun = index >= 1 && index <= 4;
    const phase = isRun ? index - 1 : 0;
    const bob = isRun && phase % 2 === 1 ? 1 : 0;
    const hurt = index === 7;

    let footA = 26;
    let footB = 26;
    let offA = -6;
    let offB = 2;

    if (isRun) {
      const swing = [0, 2, 0, -2][phase] ?? 0;
      const lift = [0, 1, 0, 1][phase] ?? 0;
      offA = -6 + swing;
      offB = 2 - swing;
      footA = 26 - lift;
      footB = 26 - (1 - lift);
    } else if (index === 5) {
      // jump: feet tucked
      footA = 24;
      footB = 24;
      offA = -5;
      offB = 1;
    } else if (index === 6) {
      // fall: feet spread
      offA = -8;
      offB = 4;
    } else if (hurt) {
      footA = 25;
      footB = 25;
      offA = -8;
      offB = 4;
    }

    // shoes
    ctx.fillStyle = shoe;
    rounded(ctx, ox + 16 + offA, footA, 6, 4, 2);
    ctx.fill();
    rounded(ctx, ox + 16 + offB, footB, 6, 4, 2);
    ctx.fill();

    // body
    ctx.fillStyle = body;
    rounded(ctx, ox + 8, 7 + bob, 16, 20, 7);
    ctx.fill();
    ctx.fillStyle = bodyDark;
    rounded(ctx, ox + 8, 21 + bob, 16, 6, 5);
    ctx.fill();

    // scarf
    ctx.fillStyle = scarf;
    rounded(ctx, ox + 8, 16 + bob, 16, 4, 2);
    ctx.fill();
    ctx.fillRect(ox + 21, 18 + bob, 5, 3);

    // eyes
    ctx.fillStyle = '#ffffff';
    circle(ctx, ox + 13, 12.5 + bob, 2.9);
    ctx.fill();
    circle(ctx, ox + 20, 12.5 + bob, 2.9);
    ctx.fill();

    if (hurt) {
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.4;
      [13, 20].forEach((x) => {
        ctx.beginPath();
        ctx.moveTo(ox + x - 1.6, 11 + bob);
        ctx.lineTo(ox + x + 1.6, 14.2 + bob);
        ctx.moveTo(ox + x + 1.6, 11 + bob);
        ctx.lineTo(ox + x - 1.6, 14.2 + bob);
        ctx.stroke();
      });
    } else {
      ctx.fillStyle = ink;
      circle(ctx, ox + 14, 13.2 + bob, 1.3);
      ctx.fill();
      circle(ctx, ox + 21, 13.2 + bob, 1.3);
      ctx.fill();
    }

    // arms
    ctx.fillStyle = body;
    if (index === 5) {
      rounded(ctx, ox + 5, 10 + bob, 4, 8, 2);
      ctx.fill();
    } else {
      rounded(ctx, ox + 5, 15 + bob, 4, 7, 2);
      ctx.fill();
      rounded(ctx, ox + 23, 15 + bob, 4, 7, 2);
      ctx.fill();
    }

    // outline
    ctx.strokeStyle = 'rgba(36, 26, 18, 0.55)';
    ctx.lineWidth = 1;
    rounded(ctx, ox + 8, 7 + bob, 16, 20, 7);
    ctx.stroke();

    ctx.restore();
  };

  for (let i = 0; i < HERO_FRAME_COUNT; i++) drawFrame(i);
}

/* ------------------------------------------------------------------- entry */

export function createGameTextures(scene: Phaser.Scene): void {
  makeCanvas(scene, TEX.tileDirt, 32, 32, drawDirt);
  makeCanvas(scene, TEX.tileGrass, 32, 32, drawGrassTop);
  makeCanvas(scene, TEX.tileOneway, 32, 32, drawOneway);
  makeCanvas(scene, TEX.spike, 32, 32, drawSpike);
  makeCanvas(scene, TEX.spring, 32, 32, drawSpring);
  makeCanvas(scene, TEX.platform, 96, 24, drawPlatform);
  makeCanvas(scene, TEX.coin, 24, 24, drawCoin);
  makeCanvas(scene, TEX.goal, 32, 96, drawGoal);
  makeCanvas(scene, TEX.npc, 32, 32, drawNpc);
  makeCanvas(scene, TEX.walker, 64, 32, drawWalker);
  makeCanvas(scene, TEX.jam, 48, 32, drawJam);
  makeCanvas(scene, TEX.cng, 40, 28, drawCng);
  makeCanvas(scene, TEX.tender, 24, 24, drawTender);
  makeCanvas(scene, TEX.checkpoint, 32, 44, drawCheckpoint);
  makeCanvas(scene, TEX.damBolt, 32, 32, drawDamBolt);
  makeCanvas(scene, TEX.generator, 28, 28, drawGenerator);
  makeCanvas(scene, TEX.gate, 64, 224, drawGate);
  makeCanvas(scene, TEX.addaSwitch, 28, 28, drawAddaSwitch);
  // Blank canvas: GameScene paints the darkness hole into it each frame.
  makeCanvas(scene, TEX.loadShade, 960, 540, () => {});
  makeCanvas(scene, TEX.particle, 8, 8, (ctx) => {
    circle(ctx, 4, 4, 4);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
  });

  // Hero and walker are strips, so we slice them into frames manually.
  makeCanvas(scene, TEX.hero, HERO_FRAME_SIZE * HERO_FRAME_COUNT, HERO_FRAME_SIZE, (ctx) => {
    drawHero(ctx);
  });
  addStripFrames(scene, TEX.hero, HERO_FRAME_COUNT, HERO_FRAME_SIZE);

  addStripFrames(scene, TEX.walker, 2, 32);
}

function addStripFrames(scene: Phaser.Scene, key: string, count: number, size: number): void {
  const texture = scene.textures.get(key);
  if (texture.frameTotal > 1) return;
  for (let i = 0; i < count; i++) {
    texture.add(i, 0, i * size, 0, size, size);
  }
}
