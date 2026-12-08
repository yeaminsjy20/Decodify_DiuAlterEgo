import Phaser from 'phaser';
import { DEPTH, GAME } from '@/config/game';
import type { Theme } from '@/types';

/**
 * Whimsical "Cassette Carnival & Toybox Symphony" parallax backdrop!
 *
 * Layers:
 *  1. Twinkling sky stars & floating musical notes (♪ ♫ ★)
 *  2. Spinning Golden Vinyl-Sun / Turntable Moon pinned in the sky
 *  3. Colorful Carnival Pennant Bunting draped overhead
 *  4. Rounded Toy-Equalizer Skyline bars
 *  5. Two layers of bouncy rolling Sticker-Book Hills
 *  6. Smiling Puffy Sticker-Clouds
 */
export function createBackground(scene: Phaser.Scene, theme: Theme, widthPx: number): void {
  scene.cameras.main.setBackgroundColor(theme.sky);

  const isNight = ((theme.sky >> 16) & 0xff) < 0x55;

  // 1. Twinkling stars & floating musical notes across the sky
  const sparkles = scene.add
    .graphics()
    .setScrollFactor(0.06)
    .setDepth(DEPTH.background + 4);
  const sparkleWidth = widthPx * 0.08 + GAME.WIDTH;
  const candyPalette = [0xffe066, 0xff8787, 0x63e6be, 0x99e9f2, 0xffffff];
  let starSeed = 23;
  for (let i = 0; i < 42; i++) {
    starSeed = (starSeed * 1103515245 + 12345) & 0x7fffffff;
    const sx = (starSeed % Math.max(1, Math.floor(sparkleWidth))) + 12;
    starSeed = (starSeed * 1103515245 + 12345) & 0x7fffffff;
    const sy = 26 + (starSeed % (GAME.HEIGHT - 210));
    const col = candyPalette[i % candyPalette.length] ?? 0xffffff;
    sparkles.fillStyle(col, isNight ? 0.72 : 0.45);
    sparkles.fillCircle(sx, sy, i % 4 === 0 ? 2.6 : 1.6);
  }

  // Gentle floating musical notes (♪ / ♫) in deep parallax
  const noteGlyphs = ['♪', '♫', '★', '♪', '♫'];
  const noteColors = ['#ffe066', '#ff8787', '#63e6be', '#a5d8ff', '#fcc2d7'];
  for (let i = 0; i < 8; i++) {
    const nx = 90 + i * 165;
    const ny = 95 + (i % 3) * 58;
    const note = scene.add
      .text(nx, ny, noteGlyphs[i % noteGlyphs.length] ?? '♪', {
        fontFamily: GAME.FONT,
        fontSize: i % 2 === 0 ? '20px' : '16px',
        color: noteColors[i % noteColors.length] ?? '#ffe066',
      })
      .setOrigin(0.5)
      .setAlpha(isNight ? 0.48 : 0.38)
      .setScrollFactor(0.12)
      .setDepth(DEPTH.hills - 3);

    scene.tweens.add({
      targets: note,
      y: ny - 12,
      angle: { from: -8, to: 8 },
      duration: 1600 + (i % 4) * 320,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }

  // 2. Spinning Vinyl-Record Sun / Moon pinned to upper-right sky
  const vinyl = scene.add
    .graphics()
    .setScrollFactor(0)
    .setDepth(DEPTH.hills - 4);
  const vx = GAME.WIDTH - 135;
  const vy = 108;
  vinyl.fillStyle(theme.accent, 0.18);
  vinyl.fillCircle(vx, vy, 78);
  vinyl.fillStyle(isNight ? 0x241b4d : 0xffd43b, 0.92);
  vinyl.fillCircle(vx, vy, 50);
  vinyl.lineStyle(2, 0xffffff, 0.35);
  vinyl.strokeCircle(vx, vy, 38);
  vinyl.strokeCircle(vx, vy, 28);
  vinyl.fillStyle(0xff6b9d, 0.95);
  vinyl.fillCircle(vx, vy, 16);
  vinyl.fillStyle(0xfff9db, 1);
  vinyl.fillCircle(vx, vy, 5);

  // 3. Cheerful Carnival Pennant Bunting draped along the top!
  const bunting = scene.add
    .graphics()
    .setScrollFactor(0.18)
    .setDepth(DEPTH.clouds + 1);
  const buntingWidth = widthPx * 0.2 + GAME.WIDTH + 200;
  const pennantColors = [0xff6b9d, 0xffd43b, 0x38d9a9, 0x74c0fc, 0xff922b];
  let flagIdx = 0;
  for (let spanX = -40; spanX < buntingWidth; spanX += 220) {
    bunting.lineStyle(2, 0xffffff, 0.45);
    bunting.beginPath();
    bunting.moveTo(spanX, 56);
    for (let step = 0; step <= 220; step += 22) {
      const sag = Math.sin((step / 220) * Math.PI) * 20;
      bunting.lineTo(spanX + step, 56 + sag);
    }
    bunting.strokePath();

    for (let step = 16; step < 210; step += 28) {
      const sag = Math.sin((step / 220) * Math.PI) * 20;
      const px = spanX + step;
      const py = 56 + sag;
      bunting.fillStyle(pennantColors[flagIdx % pennantColors.length] ?? 0xffd43b, 0.85);
      bunting.fillTriangle(px - 7, py, px + 7, py, px, py + 15);
      flagIdx += 1;
    }
  }

  // 4. Soft Rounded Equalizer-Bar Skyline behind the hills
  const eqWidth = widthPx * 0.2 + GAME.WIDTH;
  const eq = scene.add
    .graphics()
    .setScrollFactor(0.2)
    .setDepth(DEPTH.hills - 1);
  let eqSeed = 11;
  for (let x = -20; x < eqWidth + 160; x += 38) {
    eqSeed = (eqSeed * 17 + 13) % 29;
    const barH = 75 + (eqSeed / 29) * 140;
    eq.fillStyle(theme.accent, isNight ? 0.22 : 0.18);
    eq.fillRoundedRect(x, GAME.HEIGHT - barH - 40, 26, barH + 50, 10);
  }

  // 5. Rolling Sticker-Book Hills (Far + Near with crisp highlight rims)
  const farWidth = widthPx * 0.25 + GAME.WIDTH;
  const far = scene.add.graphics().setScrollFactor(0.25).setDepth(DEPTH.hills);
  for (let x = -80; x < farWidth + 200; x += 180) {
    far.fillStyle(0xffffff, 0.22);
    far.fillEllipse(x, GAME.HEIGHT - 10, 346, 226);
    far.fillStyle(theme.hillFar, 1);
    far.fillEllipse(x, GAME.HEIGHT - 6, 340, 220);
  }

  const nearWidth = widthPx * 0.45 + GAME.WIDTH;
  const near = scene.add
    .graphics()
    .setScrollFactor(0.45)
    .setDepth(DEPTH.hills + 1);
  for (let x = 40; x < nearWidth + 200; x += 240) {
    near.fillStyle(0xffffff, 0.24);
    near.fillEllipse(x, GAME.HEIGHT + 14, 426, 216);
    near.fillStyle(theme.hillNear, 1);
    near.fillEllipse(x, GAME.HEIGHT + 18, 420, 210);
  }

  // 6. Smiling Puffy Sticker-Clouds!
  const cloudWidth = widthPx * 0.12 + GAME.WIDTH;
  const clouds = scene.add.graphics().setScrollFactor(0.12).setDepth(DEPTH.clouds);
  let seed = 3;
  for (let x = 20; x < cloudWidth + 300; x += 270) {
    const y = 84 + ((seed = (seed * 7 + 5) % 11) / 11) * 95;
    clouds.fillStyle(theme.cloud, isNight ? 0.34 : 0.9);
    clouds.fillEllipse(x, y, 136, 36);
    clouds.fillEllipse(x + 36, y - 13, 88, 34);
    clouds.fillEllipse(x - 28, y - 8, 72, 28);

    if (!isNight) {
      // Tiny cute cloud eyes & rosy cheeks!
      clouds.fillStyle(0x3b1847, 0.55);
      clouds.fillCircle(x + 24, y - 10, 2);
      clouds.fillCircle(x + 42, y - 10, 2);
      clouds.fillStyle(0xff8787, 0.55);
      clouds.fillCircle(x + 19, y - 6, 2.2);
      clouds.fillCircle(x + 47, y - 6, 2.2);
    }
  }
}
