import Phaser from 'phaser';
import { DEPTH, GAME } from '@/config/game';
import type { Theme } from '@/types';

/**
 * Multi-layer parallax backdrop with atmospheric stars, cyber grid accents,
 * glowing sun/moon, hills, and clouds. Pure Phaser Graphics — zero external assets.
 */
export function createBackground(scene: Phaser.Scene, theme: Theme, widthPx: number): void {
  scene.cameras.main.setBackgroundColor(theme.sky);

  const isDark = ((theme.sky >> 16) & 0xff) < 0x50;

  // Starfield / signal motes for dark themes.
  if (isDark) {
    const stars = scene.add
      .graphics()
      .setScrollFactor(0.05)
      .setDepth(DEPTH.background + 5);
    let starSeed = 19;
    const starWidth = widthPx * 0.08 + GAME.WIDTH;
    for (let i = 0; i < 65; i++) {
      starSeed = (starSeed * 1103515245 + 12345) & 0x7fffffff;
      const sx = (starSeed % Math.max(1, Math.floor(starWidth))) + 10;
      starSeed = (starSeed * 1103515245 + 12345) & 0x7fffffff;
      const sy = 24 + (starSeed % (GAME.HEIGHT - 160));
      const r = (i % 5 === 0 ? 2 : 1.2);
      stars.fillStyle(i % 4 === 0 ? theme.accent : 0xe2f1ff, i % 3 === 0 ? 0.65 : 0.35);
      stars.fillCircle(sx, sy, r);
    }

    // Subtle digital horizon grid lines.
    const grid = scene.add
      .graphics()
      .setScrollFactor(0.15)
      .setDepth(DEPTH.hills - 2);
    grid.lineStyle(1, theme.accent, 0.1);
    const gridW = widthPx * 0.2 + GAME.WIDTH;
    for (let x = 0; x < gridW; x += 64) {
      grid.lineBetween(x, 0, x, GAME.HEIGHT);
    }
    for (let y = 64; y < GAME.HEIGHT; y += 64) {
      grid.lineBetween(0, y, gridW, y);
    }
  }

  // Sun / moon / signal core pinned to camera.
  const sun = scene.add
    .graphics()
    .setScrollFactor(0)
    .setDepth(DEPTH.hills - 1);
  sun.fillStyle(isDark ? theme.accent : 0xffffff, isDark ? 0.12 : 0.18);
  sun.fillCircle(GAME.WIDTH - 150, 110, 86);
  sun.fillStyle(isDark ? theme.accent : 0xffffff, isDark ? 0.22 : 0.3);
  sun.fillCircle(GAME.WIDTH - 150, 110, 52);

  const farWidth = widthPx * 0.25 + GAME.WIDTH;
  const far = scene.add.graphics().setScrollFactor(0.25).setDepth(DEPTH.hills);
  far.fillStyle(theme.hillFar, 1);
  for (let x = -80; x < farWidth + 200; x += 180) {
    far.fillEllipse(x, GAME.HEIGHT - 6, 340, 220);
  }

  const nearWidth = widthPx * 0.45 + GAME.WIDTH;
  const near = scene.add
    .graphics()
    .setScrollFactor(0.45)
    .setDepth(DEPTH.hills + 1);
  near.fillStyle(theme.hillNear, 1);
  for (let x = 40; x < nearWidth + 200; x += 240) {
    near.fillEllipse(x, GAME.HEIGHT + 18, 420, 210);
  }

  const cloudWidth = widthPx * 0.1 + GAME.WIDTH;
  const clouds = scene.add.graphics().setScrollFactor(0.1).setDepth(DEPTH.clouds);
  clouds.fillStyle(theme.cloud, isDark ? 0.22 : 0.75);
  let seed = 3;
  for (let x = 0; x < cloudWidth + 300; x += 260) {
    const y = 70 + ((seed = (seed * 7 + 5) % 11) / 11) * 110;
    clouds.fillEllipse(x, y, 150, 34);
    clouds.fillEllipse(x + 50, y - 12, 100, 30);
  }
}
