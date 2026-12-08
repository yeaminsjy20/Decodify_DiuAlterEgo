import Phaser from 'phaser';
import { DEPTH, GAME } from '@/config/game';
import { TEX } from '@/core/textures';
import { assist } from '@/systems/AssistSettings';
import { EchoTrailBuffer } from '@/utils/echoTrail';
import type { GameScene } from '@/scenes/GameScene';

export interface EchoGlitchOptions {
  /** How far behind the player (in ms) the Echo replays. Default 2700ms. */
  delayMs?: number;
}

/**
 * Echo Glitch: a corrupted neon-magenta phantom clone that faithfully replays
 * the player's exact past movements ~2.7 seconds behind them.
 *
 * Standing still or doubling back lets your own past catch up to you!
 */
export class EchoGlitch extends Phaser.Physics.Arcade.Sprite {
  declare body: Phaser.Physics.Arcade.Body;

  private readonly trail = new EchoTrailBuffer(480);
  private readonly delayMs: number;
  private elapsedMs = 0;
  private ghostTimer = 0;
  private activeChase = false;
  private tag: Phaser.GameObjects.Text;

  constructor(scene: GameScene, x: number, y: number, options: EchoGlitchOptions = {}) {
    super(scene, x, y, TEX.hero, 0);
    this.delayMs = Math.max(1200, options.delayMs ?? 2700);

    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.setDepth(DEPTH.enemies + 2);
    this.setTint(0xcc5de8);
    this.setAlpha(0.32);

    scene.groups.echoes.add(this);
    this.body.setAllowGravity(false);
    this.body.setImmovable(true);
    this.body.setSize(14, 20);
    this.body.setOffset(9, 7);
    this.body.enable = false;

    this.tag = scene.add
      .text(x, y - 22, '<< REWIND...', {
        fontFamily: GAME.MONO,
        fontSize: '9px',
        fontStyle: 'bold',
        color: '#f3d9fa',
        backgroundColor: '#3b1847dd',
        padding: { x: 4, y: 2 },
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.enemies + 3);

    this.once('destroy', () => this.tag.destroy());
  }

  get isChasing(): boolean {
    return this.activeChase;
  }

  tick(deltaMs: number, player: Phaser.Physics.Arcade.Sprite): void {
    if (this.trail.length === 0) {
      this.setPosition(player.x, player.y);
    }

    if (assist.calmEcho) {
      this.activeChase = false;
      this.body.enable = false;
      this.setAlpha(0.18);
      this.tag.setText('<< PAUSED').setPosition(this.x, this.y - 22);
      return;
    }

    this.elapsedMs += deltaMs;

    const frameNum = Number(player.frame.name) || 0;
    this.trail.record({
      x: player.x,
      y: player.y,
      flipX: player.flipX,
      frame: frameNum,
      timeMs: this.elapsedMs,
    });

    const past = this.trail.sampleAt(this.elapsedMs, this.delayMs);
    if (!past) {
      const remain = Math.max(0.1, (this.delayMs - this.elapsedMs) / 1000).toFixed(1);
      this.setAlpha(0.22 + 0.14 * Math.sin(this.elapsedMs / 90));
      this.tag.setText(`<< ${remain}s`).setPosition(this.x, this.y - 22);
      this.body.enable = false;
      return;
    }

    if (!this.activeChase) {
      this.activeChase = true;
      this.body.enable = true;
    }

    const jitterX = Math.sin(this.elapsedMs * 0.045) > 0.9 ? (Math.random() - 0.5) * 6 : 0;
    this.setPosition(past.x + jitterX, past.y);
    this.setFlipX(past.flipX);
    this.setFrame(past.frame);
    this.setAlpha(0.82 + 0.14 * Math.sin(this.elapsedMs / 65));
    this.tag.setText('<< REWIND').setColor('#ffdeeb').setPosition(this.x, this.y - 22);

    this.ghostTimer -= deltaMs;
    if (this.ghostTimer <= 0) {
      this.ghostTimer = 95;
      this.spawnGlitchTrail();
    }
  }

  private spawnGlitchTrail(): void {
    const ghost = this.scene.add
      .sprite(this.x, this.y, TEX.hero, this.frame.name)
      .setFlipX(this.flipX)
      .setDepth(DEPTH.enemies + 1)
      .setTint(0xe879f9)
      .setAlpha(0.42);

    this.scene.tweens.add({
      targets: ghost,
      alpha: 0,
      scaleX: 1.15,
      duration: 210,
      onComplete: () => ghost.destroy(),
    });
  }
}
