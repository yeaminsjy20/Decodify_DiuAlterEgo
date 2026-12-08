import Phaser from 'phaser';
import { DEPTH } from '@/config/game';
import { TUNING } from '@/config/physics';
import { bus } from '@/core/EventBus';
import { TEX } from '@/core/textures';
import { Player } from '@/entities/Player';
import { assist } from '@/systems/AssistSettings';
import { audio } from '@/systems/AudioManager';
import { input } from '@/systems/InputManager';
import type { GameScene } from '@/scenes/GameScene';

/**
 * ┌──────────────────────────────────────────────────────────────────┐
 * │  YOUR CHARACTER LIVES HERE                                       │
 * └──────────────────────────────────────────────────────────────────┘
 */
export interface PlayerSpec {
  texture: string;
  body: { width: number; height: number; offsetX: number; offsetY: number };
  anims: {
    idle: number[];
    run: number[];
    jump: number[];
    fall: number[];
    hurt: number[];
  };
  runFrameRate: number;
}

export const PLAYER_SPEC: PlayerSpec = {
  texture: 'hero',
  body: { width: 16, height: 24, offsetX: 8, offsetY: 5 },
  anims: {
    idle: [0],
    run: [1, 2, 3, 4],
    jump: [5],
    fall: [6],
    hurt: [7],
  },
  runFrameRate: 12,
};

const RIBBON_TINTS = [0x38d9a9, 0xff6b9d, 0xffd43b, 0x74c0fc];
const DASH_SPEED = 590;
const DASH_DURATION_MS = 145;
const DASH_COOLDOWN_MS = 180;

/**
 * SignalRunner: Decodify's upgraded hero controller.
 *
 * Adds:
 *  - Signal Dash (`X` / `K` / `J`) with afterimages, particles & hitstop feel
 *  - Squash & stretch on jump and landing + dust puffs
 *  - Web Audio SFX hooks for jump, dash, and landing
 *  - Dash recharge on landing, Relay Nodes, or enemy stomps (or Assist Mode)
 */
export class SignalRunner extends Player {
  private dashAvailable = true;
  private dashRemainingMs = 0;
  private dashCooldownMs = 0;
  private dashVx = 0;
  private dashVy = 0;
  private ghostTimer = 0;
  private wasOnGround = false;
  private wasRising = false;
  private dashCounter = 0;
  private flipTween?: Phaser.Tweens.Tween;
  private squashTween?: Phaser.Tweens.Tween;

  get isDashing(): boolean {
    return this.dashRemainingMs > 0;
  }

  get dashReady(): boolean {
    return this.dashAvailable || assist.infiniteDash;
  }

  get totalDashes(): number {
    return this.dashCounter;
  }

  /** Refill dash charge (called on ground, Relay Node touch, or enemy stomp). */
  rechargeDash(silent = false): void {
    const changed = !this.dashAvailable;
    this.dashAvailable = true;
    if (changed && !silent) {
      bus.emit('dash:changed', { ready: true });
    }
  }

  override bounce(strength = TUNING.stompBounce): void {
    super.bounce(strength);
    this.rechargeDash();
    this.squash(0.84, 1.2);
  }

  override springBounce(): void {
    super.springBounce();
    this.rechargeDash();
    this.squash(0.8, 1.28);
    this.doJoyFlip();
  }

  override kill(): void {
    this.flipTween?.stop();
    this.squashTween?.stop();
    this.setAngle(0);
    this.setScale(1, 1);
    super.kill();
  }

  override update(time: number, delta: number): void {
    if (this.dead) return;

    const onGround = this.body.blocked.down;

    // Landing juice + dash refill
    if (onGround && !this.wasOnGround) {
      this.rechargeDash();
      this.squash(1.22, 0.8);
      this.spawnDust(5);
    }

    if (this.dashCooldownMs > 0) {
      this.dashCooldownMs = Math.max(0, this.dashCooldownMs - delta);
    }

    // Consume dash input
    if (input.consumeDash() && this.dashReady && this.dashRemainingMs <= 0 && this.dashCooldownMs <= 0) {
      this.startDash();
    }

    // Active dash movement overrides normal gravity & acceleration cleanly
    if (this.dashRemainingMs > 0) {
      this.dashRemainingMs -= delta;
      this.ghostTimer -= delta;
      this.body.setAllowGravity(false);
      this.body.setMaxVelocity(DASH_SPEED + 40, DASH_SPEED + 40);
      this.body.setVelocity(this.dashVx, this.dashVy);

      if (this.ghostTimer <= 0) {
        this.ghostTimer = 28;
        this.spawnAfterimage();
      }

      if (this.dashRemainingMs <= 0) {
        this.body.setAllowGravity(true);
        this.body.setVelocity(this.dashVx * 0.45, Math.min(this.dashVy * 0.4, 0));
      }

      this.wasOnGround = onGround;
      return;
    }

    const prevVy = this.body.velocity.y;
    super.update(time, delta);

    // Detect fresh jump launch from base Player.update to trigger audio + stretch
    const nowRising = this.body.velocity.y < -TUNING.jumpVelocity * 0.8;
    if (nowRising && !this.wasRising && prevVy >= -50) {
      audio.playJump();
      this.squash(0.82, 1.22);
      this.spawnDust(4);
    }

    this.wasOnGround = onGround;
    this.wasRising = nowRising;
  }

  private startDash(): void {
    const gameScene = this.scene as GameScene;
    const dx = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    const dy = (input.down ? 1 : 0) - (input.up ? 1 : 0);

    let vx = dx !== 0 ? dx : dy === 0 ? this.direction : 0;
    let vy = dy < 0 ? -0.68 : 0; // Up-diagonal dash feels awesome; prevent downward floor-clip

    const len = Math.hypot(vx, vy) || 1;
    vx /= len;
    vy /= len;

    this.dashVx = vx * DASH_SPEED;
    this.dashVy = vy * DASH_SPEED;
    this.dashRemainingMs = DASH_DURATION_MS;
    this.dashCooldownMs = DASH_COOLDOWN_MS;
    this.ghostTimer = 0;
    this.dashCounter += 1;

    if (!assist.infiniteDash) {
      this.dashAvailable = false;
      bus.emit('dash:changed', { ready: false });
    }

    audio.playDash();
    this.squash(1.26, 0.78);
    if (!this.body.blocked.down) {
      this.doJoyFlip();
    }
    gameScene.cameras.main.shake(50, 0.0022);
    this.spawnAfterimage();
    this.spawnDust(5);
  }

  /** Playful 360-degree mid-air somersault spin (visual only; Arcade body never rotates). */
  private doJoyFlip(): void {
    this.flipTween?.stop();
    const spinDir = this.direction >= 0 ? 360 : -360;
    this.setAngle(0);
    this.flipTween = this.scene.tweens.add({
      targets: this,
      angle: spinDir,
      duration: 310,
      ease: 'Cubic.easeOut',
      onComplete: () => this.setAngle(0),
    });
  }

  private squash(scaleX: number, scaleY: number): void {
    this.squashTween?.stop();
    this.setScale(scaleX, scaleY);
    this.squashTween = this.scene.tweens.add({
      targets: this,
      scaleX: 1,
      scaleY: 1,
      duration: 140,
      ease: 'Quad.easeOut',
    });
  }

  private spawnAfterimage(): void {
    const tint = RIBBON_TINTS[this.dashCounter % RIBBON_TINTS.length] ?? 0x38d9a9;
    const ghost = this.scene.add
      .sprite(this.x, this.y, this.texture.key, this.frame.name)
      .setFlipX(this.flipX)
      .setDepth(DEPTH.player - 1)
      .setTint(tint)
      .setAlpha(0.68);

    this.scene.tweens.add({
      targets: ghost,
      alpha: 0,
      scaleX: 0.85,
      scaleY: 0.85,
      duration: 210,
      onComplete: () => ghost.destroy(),
    });
  }

  private spawnDust(count: number): void {
    const tex = this.scene.textures.exists(TEX.starParticle) ? TEX.starParticle : TEX.particle;
    const emitter = this.scene.add.particles(this.x, this.y + 12, tex, {
      speed: { min: 30, max: 110 },
      angle: { min: 190, max: 350 },
      lifespan: 300,
      scale: { start: 0.65, end: 0 },
      alpha: { start: 0.9, end: 0 },
      tint: [0xffe066, 0x63e6be, 0xff8787],
      emitting: false,
    });
    emitter.setDepth(DEPTH.effects);
    emitter.explode(count);
    this.scene.time.delayedCall(340, () => emitter.destroy());
  }
}

/** Swap this for your own subclass to change how the hero moves. */
export function createPlayer(scene: GameScene, x: number, y: number): Player {
  return new SignalRunner(scene, x, y, PLAYER_SPEC);
}
