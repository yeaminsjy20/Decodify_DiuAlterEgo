import Phaser from 'phaser';
import { DEPTH, GAME } from '@/config/game';
import { TEX } from '@/core/textures';
import type { GameScene } from '@/scenes/GameScene';
import type { SignalPhase } from '@/types';

export interface PulseLaserOptions {
  /** Number of tiles the beam spans from the emitter. */
  length?: number;
  /** Direction the beam fires. */
  orientation?: 'vertical' | 'horizontal';
  /** Idle duration before telegraphing, ms. */
  offMs?: number;
  /** Warning telegraph duration, ms. */
  warnMs?: number;
  /** Active lethal beam duration, ms. */
  onMs?: number;
  /** Optional phase lock: beam is only lethal when the world is on this phase. */
  phase?: SignalPhase;
  /** Optional starting offset in ms to stagger multiple lasers. */
  offsetMs?: number;
}

/**
 * Telegraphed Pulse Laser hazard.
 *
 * Cycles IDLE -> TELEGRAPH (thin warning line) -> ACTIVE (lethal neon beam).
 * When `phase` is set, players can Phase-Decode Shift to pass safely through it!
 */
export class PulseLaser extends Phaser.GameObjects.Container {
  private emitterSprite: Phaser.GameObjects.Image;
  private beamRect: Phaser.GameObjects.Rectangle;
  private coreRect: Phaser.GameObjects.Rectangle;
  private beamHitbox: Phaser.GameObjects.Zone;

  private readonly offMs: number;
  private readonly warnMs: number;
  private readonly onMs: number;
  private readonly cycleMs: number;
  private readonly offsetMs: number;
  private readonly phaseLock?: SignalPhase;
  private elapsed = 0;
  private activeLethal = false;

  constructor(scene: GameScene, x: number, y: number, options: PulseLaserOptions = {}) {
    super(scene, x, y);

    const lengthTiles = Math.max(1, options.length ?? 4);
    const lengthPx = lengthTiles * GAME.TILE_SIZE;
    const horizontal = options.orientation === 'horizontal';

    this.offMs = Math.max(200, options.offMs ?? 1200);
    this.warnMs = Math.max(200, options.warnMs ?? 650);
    this.onMs = Math.max(250, options.onMs ?? 1100);
    this.cycleMs = this.offMs + this.warnMs + this.onMs;
    this.offsetMs = options.offsetMs ?? 0;
    this.phaseLock = options.phase;

    const beamColor =
      this.phaseLock === 'cyan'
        ? 0x22d3ee
        : this.phaseLock === 'amber'
          ? 0xf59e0b
          : 0xf43f5e;

    const bw = horizontal ? lengthPx : 12;
    const bh = horizontal ? 12 : lengthPx;
    const bx = horizontal ? lengthPx / 2 + 10 : 0;
    const by = horizontal ? 0 : lengthPx / 2 + 10;

    this.beamRect = scene.add.rectangle(bx, by, bw, bh, beamColor, 0.35).setOrigin(0.5);
    this.coreRect = scene.add
      .rectangle(bx, by, horizontal ? lengthPx : 4, horizontal ? 4 : lengthPx, 0xffffff, 0.9)
      .setOrigin(0.5);

    this.emitterSprite = scene.add.image(0, 0, TEX.laserEmitter);
    if (this.phaseLock === 'cyan') this.emitterSprite.setTint(0x67e8f9);
    if (this.phaseLock === 'amber') this.emitterSprite.setTint(0xfde68a);

    this.add([this.beamRect, this.coreRect, this.emitterSprite]);
    this.setDepth(DEPTH.hazards + 1);
    scene.add.existing(this);

    // Separate physics zone in world coordinates for reliable overlap detection.
    this.beamHitbox = scene.add.zone(x + bx, y + by, horizontal ? lengthPx - 8 : 10, horizontal ? 10 : lengthPx - 8);
    scene.physics.add.existing(this.beamHitbox, true);
    scene.groups.lasers.add(this.beamHitbox);

    this.once('destroy', () => {
      this.beamHitbox.destroy();
    });

    this.updateVisuals(0, 'cyan');
  }

  tick(delta: number, activePhase: SignalPhase): void {
    this.elapsed += delta;
    this.updateVisuals(this.elapsed, activePhase);
  }

  isBeamLethal(): boolean {
    return this.activeLethal;
  }

  private updateVisuals(timeMs: number, activePhase: SignalPhase): void {
    const body = this.beamHitbox.body as Phaser.Physics.Arcade.StaticBody | null;
    const phaseBlocked = this.phaseLock !== undefined && this.phaseLock !== activePhase;

    const t = (timeMs + this.offsetMs) % this.cycleMs;

    if (phaseBlocked) {
      this.activeLethal = false;
      this.beamRect.setAlpha(0.08);
      this.coreRect.setAlpha(0);
      if (body) body.enable = false;
      return;
    }

    if (t < this.offMs) {
      this.activeLethal = false;
      this.beamRect.setAlpha(0);
      this.coreRect.setAlpha(0);
      if (body) body.enable = false;
    } else if (t < this.offMs + this.warnMs) {
      this.activeLethal = false;
      const pulse = 0.22 + 0.25 * Math.sin(timeMs / 40);
      this.beamRect.setAlpha(pulse);
      this.coreRect.setAlpha(0.28);
      if (body) body.enable = false;
    } else {
      this.activeLethal = true;
      this.beamRect.setAlpha(0.75 + 0.15 * Math.sin(timeMs / 25));
      this.coreRect.setAlpha(0.95);
      if (body) body.enable = true;
    }
  }
}
