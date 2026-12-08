import Phaser from 'phaser';
import { DEPTH } from '@/config/game';
import { TEX } from '@/core/textures';
import type { GameScene } from '@/scenes/GameScene';

/**
 * Signal Relay Node: floating diamond crystal that recharges the player's
 * Signal Dash mid-air and grants a small upward lift, then regenerates after 2.2s.
 */
export class RelayNode extends Phaser.Physics.Arcade.Image {
  declare body: Phaser.Physics.Arcade.StaticBody;

  private ready = true;
  private baseY: number;

  constructor(scene: GameScene, x: number, y: number) {
    super(scene, x, y, TEX.relay);
    this.baseY = y;
    scene.add.existing(this);
    scene.physics.add.existing(this, true);
    this.setDepth(DEPTH.items);
    this.body.setSize(26, 26);
    this.body.setOffset(1, 1);

    scene.groups.relays.add(this);

    scene.tweens.add({
      targets: this,
      y: y - 5,
      duration: 900,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }

  trigger(): boolean {
    if (!this.ready) return false;
    this.ready = false;
    this.setAlpha(0.22);
    this.setScale(0.65);

    this.scene.time.delayedCall(2200, () => {
      if (!this.active) return;
      this.ready = true;
      this.y = this.baseY;
      this.setAlpha(1);
      this.scene.tweens.add({
        targets: this,
        scale: { from: 0.6, to: 1 },
        duration: 180,
        ease: 'Back.easeOut',
      });
    });

    return true;
  }
}
