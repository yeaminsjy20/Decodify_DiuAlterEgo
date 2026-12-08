/**
 * Pure Phaser-free historical position/pose buffer for the Echo Glitch enemy.
 *
 * Records the player's trajectory at regular intervals and replays the exact
 * pose from `delayMs` ago once the spawn grace window has elapsed.
 */

export interface EchoSample {
  x: number;
  y: number;
  flipX: boolean;
  frame: number;
  timeMs: number;
}

export class EchoTrailBuffer {
  private samples: EchoSample[] = [];
  private readonly maxSamples: number;

  constructor(maxSamples = 420) {
    this.maxSamples = Math.max(30, maxSamples);
  }

  get length(): number {
    return this.samples.length;
  }

  record(sample: EchoSample): void {
    this.samples.push(sample);
    if (this.samples.length > this.maxSamples) {
      this.samples.shift();
    }
  }

  /**
   * Returns the sample closest to `nowMs - delayMs`, or `null` if the player
   * has not yet built up enough history (grace period).
   */
  sampleAt(nowMs: number, delayMs: number): EchoSample | null {
    if (this.samples.length === 0) return null;
    const targetTime = nowMs - delayMs;
    if (targetTime < this.samples[0].timeMs) return null;

    let chosen = this.samples[0];
    for (let i = 1; i < this.samples.length; i++) {
      const s = this.samples[i];
      if (s.timeMs <= targetTime) {
        chosen = s;
      } else {
        break;
      }
    }
    return chosen;
  }

  clear(): void {
    this.samples = [];
  }
}
