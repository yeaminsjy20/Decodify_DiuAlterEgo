import { Enemy } from '@/entities/Enemy';
import { GAME } from '@/config/game';
import { TEX } from '@/core/textures';
import type { GameScene } from '@/scenes/GameScene';

export interface SentinelDroneOptions {
  /** Patrol distance in tiles. */
  range?: number;
  /** Horizontal cruise speed in px/s. */
  speed?: number;
}

/**
 * Sentinel Drone: original hovering cyber enemy that glides smoothly along a
 * sine-wave flight path. Stomping it awards 200 pts and recharges Signal Dash!
 */
export class SentinelDrone extends Enemy {
  private readonly anchorX: number;
  private readonly anchorY: number;
  private readonly rangePx: number;
  private dir = 1;
  private phase = 0;

  constructor(scene: GameScene, x: number, y: number, options: SentinelDroneOptions = {}) {
    super(scene, x, y, TEX.drone, 0);
    this.anchorX = x;
    this.anchorY = y;
    this.rangePx = Math.max(1.5, options.range ?? 4) * GAME.TILE_SIZE;
    this.speed = Math.max(40, options.speed ?? 88);
    this.points = 200;

    scene.groups.enemies.add(this);
    this.body.setAllowGravity(false);
    this.body.setSize(24, 18);
    this.body.setOffset(4, 7);

    if (!scene.anims.exists('drone-hover')) {
      scene.anims.create({
        key: 'drone-hover',
        frames: [
          { key: TEX.drone, frame: 0 },
          { key: TEX.drone, frame: 1 },
        ],
        frameRate: 8,
        repeat: -1,
      });
    }
    this.play('drone-hover');
  }

  protected tick(_time: number, delta: number): void {
    this.phase += delta * 0.0045;
    if (this.x > this.anchorX + this.rangePx || this.body.blocked.right) this.dir = -1;
    if (this.x < this.anchorX - this.rangePx || this.body.blocked.left) this.dir = 1;

    this.body.setVelocityX(this.dir * this.speed);
    const targetY = this.anchorY + Math.sin(this.phase) * 14;
    this.body.setVelocityY((targetY - this.y) * 6);
    this.setFlipX(this.dir < 0);
  }
}
