import Phaser from 'phaser';
import { DEPTH, GAME } from '@/config/game';
import { TEX } from '@/core/textures';
import type { GameScene } from '@/scenes/GameScene';

/**
 * Cipher Gate: solid firewall barrier that opens once the required number of
 * Cipher Keys in the level have been collected.
 */
export class CipherGate extends Phaser.Physics.Arcade.Image {
  declare body: Phaser.Physics.Arcade.StaticBody;

  readonly requiredKeys: number;
  unlocked = false;
  private label: Phaser.GameObjects.Text;

  constructor(scene: GameScene, x: number, y: number, requiredKeys = 1) {
    super(scene, x, y + GAME.TILE_SIZE / 2, TEX.cipherGate);
    this.setOrigin(0.5, 1);
    this.requiredKeys = Math.max(1, requiredKeys);

    scene.add.existing(this);
    scene.physics.add.existing(this, true);
    this.setDepth(DEPTH.platforms);
    this.body.setSize(20, 96);
    this.body.setOffset(6, 0);

    scene.groups.gates.add(this);

    this.label = scene.add
      .text(x, y - 88, `0/${this.requiredKeys} KEY`, {
        fontFamily: GAME.MONO,
        fontSize: '10px',
        color: '#fde68a',
        backgroundColor: '#0f172acc',
        padding: { x: 4, y: 2 },
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.platforms + 1);

    this.once('destroy', () => this.label.destroy());
  }

  updateProgress(collected: number): boolean {
    if (this.unlocked) return false;
    this.label.setText(`${Math.min(collected, this.requiredKeys)}/${this.requiredKeys} KEY`);
    if (collected >= this.requiredKeys) {
      this.open();
      return true;
    }
    return false;
  }

  private open(): void {
    this.unlocked = true;
    this.body.enable = false;
    this.label.setText('OPEN').setColor('#34d399');
    this.scene.tweens.add({
      targets: this,
      alpha: 0,
      scaleX: 0.1,
      duration: 280,
      ease: 'Cubic.easeOut',
      onComplete: () => this.destroy(),
    });
  }
}
