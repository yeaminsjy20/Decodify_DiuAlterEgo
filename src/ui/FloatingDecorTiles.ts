import Phaser from 'phaser';
import { DEPTH, GAME } from '@/config/game';
import { TEX } from '@/core/textures';
import { audio } from '@/systems/AudioManager';
import { computeTileHoverLift, computeTileHoverScale } from '@/utils/cursorTile';

interface DecorSlot {
  sprite: Phaser.GameObjects.Image;
  baseX: number;
  baseY: number;
  phaseOffset: number;
}

/**
 * Spawns playful floating pixel-art cassette & melody tiles around menu screens
 * that levitate, scale up, tilt, and sparkle whenever the user moves their
 * cursor over or near them!
 */
export class FloatingDecorTiles {
  private slots: DecorSlot[] = [];
  private cursorX = -999;
  private cursorY = -999;
  private cursorActive = false;

  constructor(
    private scene: Phaser.Scene,
    positions: Array<{ x: number; y: number; tex?: string }>,
  ) {
    const palette = [
      TEX.tilePhaseA,
      TEX.tilePhaseB,
      TEX.cursorFloatTile,
      TEX.tileCyberTop,
      TEX.tileGrass,
    ];

    positions.forEach((pos, idx) => {
      const tex = pos.tex ?? palette[idx % palette.length] ?? TEX.tilePhaseA;
      const sprite = scene.add
        .image(pos.x, pos.y, tex)
        .setDepth(DEPTH.clouds + 2)
        .setAlpha(0.92)
        .setInteractive({ useHandCursor: true });

      sprite.on('pointerover', () => {
        audio.playCoinNote(idx % 6);
        this.sparkle(sprite.x, sprite.y);
      });

      this.slots.push({
        sprite,
        baseX: pos.x,
        baseY: pos.y,
        phaseOffset: idx * 0.85,
      });
    });

    scene.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      this.cursorX = pointer.x;
      this.cursorY = pointer.y;
      this.cursorActive = true;
    });

    scene.events.on('update', this.onUpdate, this);
    scene.events.once('shutdown', () => {
      scene.events.off('update', this.onUpdate, this);
    });
  }

  private onUpdate = (time: number, delta: number): void => {
    const blend = Math.min(1, delta * 0.016);
    for (const slot of this.slots) {
      if (!slot.sprite.active) continue;
      const idleBob = Math.sin(time * 0.0028 + slot.phaseOffset) * 5;
      const hoverLift = this.cursorActive
        ? computeTileHoverLift(slot.baseX, slot.baseY, this.cursorX, this.cursorY, 130, 16)
        : 0;
      const hoverScale = this.cursorActive
        ? computeTileHoverScale(slot.baseX, slot.baseY, this.cursorX, this.cursorY, 130, 0.32)
        : 1;

      const targetY = slot.baseY + idleBob + hoverLift;
      slot.sprite.y += (targetY - slot.sprite.y) * blend;

      const nextScale = slot.sprite.scaleX + (hoverScale - slot.sprite.scaleX) * blend;
      slot.sprite.setScale(nextScale);

      const targetAngle = hoverLift < -2 ? Math.sin(time * 0.01 + slot.phaseOffset) * 9 : 0;
      slot.sprite.angle += (targetAngle - slot.sprite.angle) * blend;
    }
  };

  private sparkle(x: number, y: number): void {
    if (!this.scene.textures.exists(TEX.starParticle)) return;
    const emitter = this.scene.add.particles(x, y, TEX.starParticle, {
      speed: { min: 35, max: 110 },
      angle: { min: 0, max: 360 },
      lifespan: 360,
      scale: { start: 0.75, end: 0 },
      alpha: { start: 1, end: 0 },
      tint: [0xffe066, 0x63e6be, 0xff6b9d],
      emitting: false,
    });
    emitter.setDepth(DEPTH.overlay);
    emitter.explode(6);
    this.scene.time.delayedCall(400, () => {
      if (this.scene && emitter.active) emitter.destroy();
    });
  }
}

/** Default border constellation positions for 960x540 menu screens. */
export const MENU_FLOATING_TILE_SLOTS: Array<{ x: number; y: number }> = [
  { x: 56, y: 120 },
  { x: 96, y: 230 },
  { x: 58, y: 345 },
  { x: 112, y: 452 },
  { x: GAME.WIDTH - 56, y: 124 },
  { x: GAME.WIDTH - 96, y: 234 },
  { x: GAME.WIDTH - 58, y: 348 },
  { x: GAME.WIDTH - 112, y: 452 },
];
