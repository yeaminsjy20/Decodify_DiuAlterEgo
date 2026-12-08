import Phaser from 'phaser';
import { DEPTH, GAME } from '@/config/game';
import { TEX } from '@/core/textures';
import type { GameScene } from '@/scenes/GameScene';

/**
 * Cipher Key / D-E-C-O-D-E Letter fragment that unlocks Firewall Gates.
 *
 * When `letter` is provided (e.g. "D", "E", "C", "O", "D", "E"), displays a
 * glowing holographic letter glyph above the collectible and lights up the
 * matching slot in the HUD.
 */
export class CipherKey extends Phaser.Physics.Arcade.Image {
  declare body: Phaser.Physics.Arcade.Body;

  readonly letter?: string;
  collected = false;
  private glyph?: Phaser.GameObjects.Text;

  constructor(scene: GameScene, x: number, y: number, letter?: string) {
    super(scene, x, y, TEX.cipherKey);
    this.letter = letter ? letter.trim().slice(0, 1).toUpperCase() : undefined;

    scene.add.existing(this);
    scene.physics.add.existing(this);

    this.setDepth(DEPTH.items);
    this.body.setAllowGravity(false);
    this.body.setImmovable(true);
    this.body.setSize(24, 24);
    this.body.setOffset(2, 2);

    scene.groups.keys.add(this);

    if (this.letter) {
      this.setAlpha(0.35);
      this.glyph = scene.add
        .text(x, y, this.letter, {
          fontFamily: GAME.MONO,
          fontSize: '18px',
          fontStyle: 'bold',
          color: '#fde047',
          stroke: '#08121f',
          strokeThickness: 5,
          backgroundColor: '#1e1b4bcc',
          padding: { x: 5, y: 2 },
        })
        .setOrigin(0.5)
        .setDepth(DEPTH.items + 1);
    }

    const targets = this.glyph ? [this, this.glyph] : [this];
    scene.tweens.add({
      targets,
      y: y - 5,
      duration: 750,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    this.once('destroy', () => this.glyph?.destroy());
  }

  collect(): boolean {
    if (this.collected) return false;
    this.collected = true;
    this.body.enable = false;
    const targets = this.glyph ? [this, this.glyph] : [this];
    this.scene.tweens.killTweensOf(this);
    if (this.glyph) this.scene.tweens.killTweensOf(this.glyph);
    this.scene.tweens.add({
      targets,
      y: this.y - 26,
      alpha: 0,
      scale: 1.8,
      duration: 240,
      onComplete: () => this.destroy(),
    });
    return true;
  }
}
