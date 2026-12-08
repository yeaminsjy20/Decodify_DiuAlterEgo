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
  drone: 'drone',
  npc: 'npc',
  coin: 'coin',
  shard: 'shard',
  relay: 'relay',
  checkpoint: 'checkpoint',
  checkpointActive: 'checkpoint-active',
  cipherKey: 'cipher-key',
  cipherGate: 'cipher-gate',
  laserEmitter: 'laser-emitter',
  goal: 'goal',
  spring: 'spring',
  spike: 'spike',
  platform: 'platform',
  particle: 'particle',
  tileGrass: 'tile-grass',
  tileDirt: 'tile-dirt',
  tileOneway: 'tile-oneway',
  tileCyberTop: 'tile-cyber-top',
  tileCyberFill: 'tile-cyber-fill',
  tileCyberOneway: 'tile-cyber-oneway',
  tilePhaseA: 'tile-phase-a',
  tilePhaseAGhost: 'tile-phase-a-ghost',
  tilePhaseB: 'tile-phase-b',
  tilePhaseBGhost: 'tile-phase-b-ghost',
  scanlines: 'crt-scanlines',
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

function drawHero(ctx: Ctx): void {
  const chassis = '#1e293b';
  const chassisLight = '#334155';
  const visorBg = '#04121f';
  const visorGlow = '#22d3ee';
  const scarf = '#f43f5e';
  const boot = '#0f172a';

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
      footA = 24;
      footB = 24;
      offA = -5;
      offB = 1;
    } else if (index === 6) {
      offA = -8;
      offB = 4;
    } else if (hurt) {
      footA = 25;
      footB = 25;
      offA = -8;
      offB = 4;
    }

    // Signal antenna
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(ox + 16, 7 + bob);
    ctx.lineTo(ox + 16, 2 + bob);
    ctx.stroke();
    ctx.fillStyle = hurt ? '#fb7185' : visorGlow;
    circle(ctx, ox + 16, 2 + bob, 2.2);
    ctx.fill();

    // Hover boots
    ctx.fillStyle = boot;
    rounded(ctx, ox + 16 + offA, footA, 6, 4, 2);
    ctx.fill();
    rounded(ctx, ox + 16 + offB, footB, 6, 4, 2);
    ctx.fill();
    // Tiny thruster sparks on jump
    if (index === 5) {
      ctx.fillStyle = visorGlow;
      ctx.fillRect(ox + 17 + offA, footA + 4, 4, 2);
      ctx.fillRect(ox + 17 + offB, footB + 4, 4, 2);
    }

    // Decoder Bot chassis
    ctx.fillStyle = chassis;
    rounded(ctx, ox + 8, 7 + bob, 16, 20, 6);
    ctx.fill();
    ctx.fillStyle = chassisLight;
    rounded(ctx, ox + 9, 8 + bob, 14, 9, 5);
    ctx.fill();

    // Flowing neon signal scarf
    ctx.fillStyle = scarf;
    rounded(ctx, ox + 7, 17 + bob, 18, 4, 2);
    ctx.fill();
    const tailLen = isRun ? 6 : 4;
    ctx.fillRect(ox + 22, 18 + bob, tailLen, 3);

    // Visor screen
    ctx.fillStyle = visorBg;
    rounded(ctx, ox + 10, 10 + bob, 13, 6.5, 2.5);
    ctx.fill();

    if (hurt) {
      ctx.strokeStyle = '#fb7185';
      ctx.lineWidth = 1.5;
      [13.5, 19.5].forEach((x) => {
        ctx.beginPath();
        ctx.moveTo(ox + x - 1.5, 11.8 + bob);
        ctx.lineTo(ox + x + 1.5, 14.8 + bob);
        ctx.moveTo(ox + x + 1.5, 11.8 + bob);
        ctx.lineTo(ox + x - 1.5, 14.8 + bob);
        ctx.stroke();
      });
    } else {
      // Glowing digital eyes
      ctx.fillStyle = visorGlow;
      rounded(ctx, ox + 12, 11.8 + bob, 3, 3, 1);
      ctx.fill();
      rounded(ctx, ox + 18, 11.8 + bob, 3, 3, 1);
      ctx.fill();
    }

    // Core indicator dot on torso
    ctx.fillStyle = '#34d399';
    circle(ctx, ox + 16, 23 + bob, 1.8);
    ctx.fill();

    // Arms
    ctx.fillStyle = chassisLight;
    if (index === 5) {
      rounded(ctx, ox + 5, 11 + bob, 4, 7, 2);
      ctx.fill();
    } else {
      rounded(ctx, ox + 5, 16 + bob, 4, 7, 2);
      ctx.fill();
      rounded(ctx, ox + 23, 16 + bob, 4, 7, 2);
      ctx.fill();
    }

    // Neon rim outline
    ctx.strokeStyle = 'rgba(103, 232, 249, 0.72)';
    ctx.lineWidth = 1.1;
    rounded(ctx, ox + 8, 7 + bob, 16, 20, 6);
    ctx.stroke();

    ctx.restore();
  };

  for (let i = 0; i < HERO_FRAME_COUNT; i++) drawFrame(i);
}

/* ------------------------------------------------------------------- cyber */

function drawCyberFill(ctx: Ctx): void {
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, 32, 32);

  ctx.fillStyle = '#1e293b';
  ctx.fillRect(2, 2, 28, 28);

  // Circuit trace lines
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.22)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(4, 10);
  ctx.lineTo(14, 10);
  ctx.lineTo(18, 16);
  ctx.lineTo(28, 16);
  ctx.moveTo(10, 24);
  ctx.lineTo(22, 24);
  ctx.stroke();

  ctx.fillStyle = 'rgba(56, 189, 248, 0.35)';
  circle(ctx, 14, 10, 1.6);
  ctx.fill();
  circle(ctx, 22, 24, 1.6);
  ctx.fill();

  ctx.strokeStyle = 'rgba(15, 23, 42, 0.8)';
  ctx.lineWidth = 1;
  ctx.strokeRect(0.5, 0.5, 31, 31);
}

function drawCyberTop(ctx: Ctx): void {
  drawCyberFill(ctx);

  // Glowing neon deck cap
  ctx.fillStyle = '#0284c7';
  ctx.fillRect(0, 0, 32, 6);
  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(0, 0, 32, 3);
  ctx.fillStyle = '#bae6fd';
  ctx.fillRect(3, 1, 10, 1.5);
  ctx.fillRect(19, 1, 8, 1.5);
}

function drawCyberOneway(ctx: Ctx): void {
  ctx.clearRect(0, 0, 32, 32);
  ctx.fillStyle = '#1e293b';
  rounded(ctx, 0, 5, 32, 9, 2);
  ctx.fill();
  ctx.fillStyle = '#34d399';
  ctx.fillRect(1, 5, 30, 3);
  ctx.fillStyle = 'rgba(52, 211, 153, 0.45)';
  ctx.fillRect(5, 10, 6, 2);
  ctx.fillRect(21, 10, 6, 2);
}

function drawScanlines(ctx: Ctx): void {
  ctx.clearRect(0, 0, 4, 4);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.36)';
  ctx.fillRect(0, 0, 4, 1);
}

function drawPhaseSolid(ctx: Ctx, primary: string, hi: string, dark: string): void {
  ctx.clearRect(0, 0, 32, 32);
  ctx.fillStyle = dark;
  rounded(ctx, 1, 1, 30, 30, 5);
  ctx.fill();

  ctx.fillStyle = primary;
  rounded(ctx, 3, 3, 26, 26, 4);
  ctx.fill();

  ctx.fillStyle = hi;
  ctx.fillRect(5, 4, 22, 4);

  // Inner circuit trace glyph
  ctx.strokeStyle = dark;
  ctx.lineWidth = 2;
  ctx.strokeRect(8, 10, 16, 12);
  ctx.fillStyle = hi;
  circle(ctx, 16, 16, 3);
  ctx.fill();

  ctx.strokeStyle = hi;
  ctx.lineWidth = 1.5;
  rounded(ctx, 1.5, 1.5, 29, 29, 5);
  ctx.stroke();
}

function drawPhaseGhost(ctx: Ctx, stroke: string): void {
  ctx.clearRect(0, 0, 32, 32);
  ctx.fillStyle = stroke;
  ctx.globalAlpha = 0.12;
  rounded(ctx, 2, 2, 28, 28, 5);
  ctx.fill();

  ctx.globalAlpha = 0.78;
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 2;
  ctx.setLineDash([5, 4]);
  rounded(ctx, 2.5, 2.5, 27, 27, 5);
  ctx.stroke();
  ctx.setLineDash([]);

  // Center hollow dot
  ctx.globalAlpha = 0.55;
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 1.5;
  circle(ctx, 16, 16, 3.5);
  ctx.stroke();
  ctx.globalAlpha = 1;
}

function drawRelay(ctx: Ctx): void {
  ctx.clearRect(0, 0, 28, 28);
  ctx.fillStyle = 'rgba(34, 211, 238, 0.28)';
  circle(ctx, 14, 14, 12);
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(14, 2);
  ctx.lineTo(25, 14);
  ctx.lineTo(14, 26);
  ctx.lineTo(3, 14);
  ctx.closePath();
  ctx.fillStyle = '#06b6d4';
  ctx.fill();
  ctx.strokeStyle = '#a5f3fc';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(14, 7);
  ctx.lineTo(20, 14);
  ctx.lineTo(14, 21);
  ctx.lineTo(8, 14);
  ctx.closePath();
  ctx.fillStyle = '#ecfeff';
  ctx.fill();
}

function drawShard(ctx: Ctx): void {
  ctx.clearRect(0, 0, 26, 26);
  ctx.beginPath();
  ctx.moveTo(13, 1);
  ctx.lineTo(23, 10);
  ctx.lineTo(17, 25);
  ctx.lineTo(9, 25);
  ctx.lineTo(3, 10);
  ctx.closePath();
  ctx.fillStyle = '#34d399';
  ctx.fill();
  ctx.strokeStyle = '#d1fae5';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(13, 4);
  ctx.lineTo(19, 11);
  ctx.lineTo(13, 21);
  ctx.lineTo(7, 11);
  ctx.closePath();
  ctx.fillStyle = '#a7f3d0';
  ctx.fill();
}

function drawCheckpoint(ctx: Ctx, active: boolean): void {
  ctx.clearRect(0, 0, 32, 48);
  // Base pedestal
  ctx.fillStyle = '#334155';
  rounded(ctx, 4, 40, 24, 8, 3);
  ctx.fill();
  // Pillar
  ctx.fillStyle = '#64748b';
  ctx.fillRect(13, 14, 6, 27);
  // Beacon housing
  ctx.fillStyle = '#1e293b';
  rounded(ctx, 7, 4, 18, 14, 4);
  ctx.fill();
  // Beacon light
  ctx.fillStyle = active ? '#34d399' : '#94a3b8';
  rounded(ctx, 10, 7, 12, 8, 3);
  ctx.fill();
  if (active) {
    ctx.fillStyle = 'rgba(52, 211, 153, 0.35)';
    circle(ctx, 16, 11, 10);
    ctx.fill();
  }
}

function drawCipherKey(ctx: Ctx): void {
  ctx.clearRect(0, 0, 28, 28);
  ctx.fillStyle = 'rgba(251, 191, 36, 0.25)';
  circle(ctx, 14, 14, 12);
  ctx.fill();

  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 3;
  circle(ctx, 10, 14, 5.5);
  ctx.stroke();

  ctx.fillStyle = '#fde68a';
  ctx.fillRect(15, 12.5, 10, 3);
  ctx.fillRect(20, 15, 2.5, 4);
  ctx.fillRect(23.5, 15, 2.5, 3);
}

function drawCipherGate(ctx: Ctx): void {
  ctx.clearRect(0, 0, 32, 96);
  // Top and bottom emitters
  ctx.fillStyle = '#334155';
  rounded(ctx, 4, 0, 24, 10, 3);
  ctx.fill();
  rounded(ctx, 4, 86, 24, 10, 3);
  ctx.fill();

  // Energy barrier field
  ctx.fillStyle = 'rgba(244, 63, 94, 0.35)';
  ctx.fillRect(9, 10, 14, 76);
  ctx.fillStyle = '#fb7185';
  ctx.fillRect(14, 10, 4, 76);

  // Lock emblem in center
  ctx.fillStyle = '#0f172a';
  rounded(ctx, 8, 38, 16, 20, 4);
  ctx.fill();
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 2;
  rounded(ctx, 8, 38, 16, 20, 4);
  ctx.stroke();
  ctx.fillStyle = '#fbbf24';
  circle(ctx, 16, 48, 3);
  ctx.fill();
}

function drawLaserEmitter(ctx: Ctx): void {
  ctx.clearRect(0, 0, 32, 32);
  ctx.fillStyle = '#1e293b';
  rounded(ctx, 4, 4, 24, 24, 6);
  ctx.fill();
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 2;
  rounded(ctx, 4, 4, 24, 24, 6);
  ctx.stroke();
  ctx.fillStyle = '#f43f5e';
  circle(ctx, 16, 16, 6);
  ctx.fill();
  ctx.fillStyle = '#fecdd3';
  circle(ctx, 16, 16, 2.5);
  ctx.fill();
}

function drawDrone(ctx: Ctx): void {
  ctx.clearRect(0, 0, 64, 32);
  const drawFrame = (ox: number, wingLift: number) => {
    // Thruster glow
    ctx.fillStyle = 'rgba(244, 63, 94, 0.35)';
    circle(ctx, ox + 16, 26, 5);
    ctx.fill();

    // Wings
    ctx.fillStyle = '#475569';
    rounded(ctx, ox + 2, 11 + wingLift, 8, 5, 2);
    ctx.fill();
    rounded(ctx, ox + 22, 11 + wingLift, 8, 5, 2);
    ctx.fill();

    // Chassis
    ctx.fillStyle = '#1e293b';
    rounded(ctx, ox + 6, 7, 20, 16, 7);
    ctx.fill();
    ctx.strokeStyle = '#fb7185';
    ctx.lineWidth = 1.6;
    rounded(ctx, ox + 6, 7, 20, 16, 7);
    ctx.stroke();

    // Scanning optic visor
    ctx.fillStyle = '#f43f5e';
    rounded(ctx, ox + 10, 12, 12, 5, 2.5);
    ctx.fill();
    ctx.fillStyle = '#ffe4e6';
    circle(ctx, ox + 16 + (ox === 0 ? -2 : 2), 14.5, 1.8);
    ctx.fill();
  };
  drawFrame(0, 0);
  drawFrame(32, -2);
}

/* ------------------------------------------------------------------- entry */

export function createGameTextures(scene: Phaser.Scene): void {
  makeCanvas(scene, TEX.tileDirt, 32, 32, drawDirt);
  makeCanvas(scene, TEX.tileGrass, 32, 32, drawGrassTop);
  makeCanvas(scene, TEX.tileOneway, 32, 32, drawOneway);
  makeCanvas(scene, TEX.tileCyberFill, 32, 32, drawCyberFill);
  makeCanvas(scene, TEX.tileCyberTop, 32, 32, drawCyberTop);
  makeCanvas(scene, TEX.tileCyberOneway, 32, 32, drawCyberOneway);
  makeCanvas(scene, TEX.scanlines, 4, 4, drawScanlines);
  makeCanvas(scene, TEX.tilePhaseA, 32, 32, (ctx) =>
    drawPhaseSolid(ctx, '#0891b2', '#67e8f9', '#083344'),
  );
  makeCanvas(scene, TEX.tilePhaseAGhost, 32, 32, (ctx) => drawPhaseGhost(ctx, '#22d3ee'));
  makeCanvas(scene, TEX.tilePhaseB, 32, 32, (ctx) =>
    drawPhaseSolid(ctx, '#d97706', '#fde68a', '#451a03'),
  );
  makeCanvas(scene, TEX.tilePhaseBGhost, 32, 32, (ctx) => drawPhaseGhost(ctx, '#fbbf24'));
  makeCanvas(scene, TEX.spike, 32, 32, drawSpike);
  makeCanvas(scene, TEX.spring, 32, 32, drawSpring);
  makeCanvas(scene, TEX.platform, 96, 24, drawPlatform);
  makeCanvas(scene, TEX.coin, 24, 24, drawCoin);
  makeCanvas(scene, TEX.shard, 26, 26, drawShard);
  makeCanvas(scene, TEX.relay, 28, 28, drawRelay);
  makeCanvas(scene, TEX.checkpoint, 32, 48, (ctx) => drawCheckpoint(ctx, false));
  makeCanvas(scene, TEX.checkpointActive, 32, 48, (ctx) => drawCheckpoint(ctx, true));
  makeCanvas(scene, TEX.cipherKey, 28, 28, drawCipherKey);
  makeCanvas(scene, TEX.cipherGate, 32, 96, drawCipherGate);
  makeCanvas(scene, TEX.laserEmitter, 32, 32, drawLaserEmitter);
  makeCanvas(scene, TEX.goal, 32, 96, drawGoal);
  makeCanvas(scene, TEX.npc, 32, 32, drawNpc);
  makeCanvas(scene, TEX.walker, 64, 32, drawWalker);
  makeCanvas(scene, TEX.drone, 64, 32, drawDrone);
  makeCanvas(scene, TEX.particle, 8, 8, (ctx) => {
    circle(ctx, 4, 4, 4);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
  });

  // Hero, walker, and drone are strips, so we slice them into frames manually.
  makeCanvas(scene, TEX.hero, HERO_FRAME_SIZE * HERO_FRAME_COUNT, HERO_FRAME_SIZE, (ctx) => {
    drawHero(ctx);
  });
  addStripFrames(scene, TEX.hero, HERO_FRAME_COUNT, HERO_FRAME_SIZE);

  addStripFrames(scene, TEX.walker, 2, 32);
  addStripFrames(scene, TEX.drone, 2, 32);
}

function addStripFrames(scene: Phaser.Scene, key: string, count: number, size: number): void {
  const texture = scene.textures.get(key);
  if (texture.frameTotal > 1) return;
  for (let i = 0; i < count; i++) {
    texture.add(i, 0, i * size, 0, size, size);
  }
}
