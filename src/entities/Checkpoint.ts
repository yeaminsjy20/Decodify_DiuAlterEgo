import Phaser from 'phaser';
import { DEPTH, GAME } from '@/config/game';
import { TEX } from '@/core/textures';
import type { GameScene } from '@/scenes/GameScene';

/**
 * Checkpoint Beacon: touching it locks in a mid-level respawn point so dying
 * returns you here cleanly instead of restarting from the start of the stage.
 */
export class Checkpoint extends Phaser.Physics.Arcade.Image {
  declare body: Phaser.Physics.Arcade.StaticBody;

  activated = false;
  readonly spawnX: number;
  readonly spawnY: number;
  private tag: Phaser.GameObjects.Text;

  constructor(scene: GameScene, x: number, y: number) {
    super(scene, x, y + GAME.TILE_SIZE / 2, TEX.checkpoint);
    this.setOrigin(0.5, 1);
    this.spawnX = x;
    this.spawnY = y - 4;

    scene.add.existing(this);
    scene.physics.add.existing(this, true);
    this.setDepth(DEPTH.items - 1);
    this.body.setSize(26, 44);
    this.body.setOffset(3, 4);

    scene.groups.checkpoints.add(this);

    this.tag = scene.add
      .text(x, y - 34, 'SYNC', {
        fontFamily: GAME.MONO,
        fontSize: '10px',
        color: '#94a3b8',
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.items);

    this.once('destroy', () => this.tag.destroy());
  }

  activate(): boolean {
    if (this.activated) return false;
    this.activated = true;
    this.setTexture(TEX.checkpointActive);
    this.tag.setText('SYNCED').setColor('#34d399');
    this.scene.tweens.add({
      targets: this,
      scaleY: 1.18,
      scaleX: 0.9,
      duration: 120,
      yoyo: true,
      ease: 'Back.easeOut',
    });
    return true;
  }
}
