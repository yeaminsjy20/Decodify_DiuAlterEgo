import Phaser from 'phaser';
import { DEPTH } from '@/config/game';
import { TEX } from '@/core/textures';
import type { GameScene } from '@/scenes/GameScene';

/**
 * Data Shard: rare high-value collectible (50 pts) placed on skill routes
 * and secret alcoves.
 */
export class DataShard extends Phaser.Physics.Arcade.Image {
  declare body: Phaser.Physics.Arcade.Body;

  collected = false;
  readonly bonusPoints = 50;

  constructor(scene: GameScene, x: number, y: number) {
    super(scene, x, y, TEX.shard);
    scene.add.existing(this);
    scene.physics.add.existing(this);

    this.setDepth(DEPTH.items);
    this.body.setAllowGravity(false);
    this.body.setImmovable(true);
    this.body.setSize(20, 22);
    this.body.setOffset(3, 2);

    scene.groups.shards.add(this);

    scene.tweens.add({
      targets: this,
      y: y - 6,
      angle: { from: -8, to: 8 },
      duration: 850,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }

  collect(): boolean {
    if (this.collected) return false;
    this.collected = true;
    this.body.enable = false;
    this.scene.tweens.killTweensOf(this);
    this.scene.tweens.add({
      targets: this,
      y: this.y - 26,
      alpha: 0,
      scale: 1.9,
      angle: 90,
      duration: 280,
      onComplete: () => this.destroy(),
    });
    return true;
  }
}
