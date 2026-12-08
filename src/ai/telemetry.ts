/**
 * Lightweight Phaser-free run telemetry tracker.
 *
 * Feeds both live AI prompts (Oracle NPC dialogue & Adaptive Hints) and
 * deterministic offline fallback advice so hints react to *how* the player
 * actually plays.
 */

export type DeathCause = 'spike' | 'laser' | 'enemy' | 'echo' | 'fall' | 'unknown';

export interface DeathRecord {
  cause: DeathCause;
  tileX: number;
  tileY: number;
  phase: 'cyan' | 'amber';
}

export interface TelemetrySnapshot {
  levelId: string;
  levelName: string;
  deaths: number;
  lastCause: DeathCause | null;
  lastDeathTile: { x: number; y: number } | null;
  causeCounts: Record<DeathCause, number>;
  phaseFlips: number;
  dashes: number;
  elapsedSec: number;
  coins: number;
}

export class TelemetryTracker {
  private levelId = '';
  private levelName = '';
  private records: DeathRecord[] = [];
  private phaseFlips = 0;
  private dashes = 0;
  private elapsedMs = 0;
  private coins = 0;

  resetForLevel(levelId: string, levelName: string): void {
    if (this.levelId === levelId) return;
    this.levelId = levelId;
    this.levelName = levelName;
    this.records = [];
    this.phaseFlips = 0;
    this.dashes = 0;
    this.elapsedMs = 0;
    this.coins = 0;
  }

  hardReset(): void {
    this.levelId = '';
    this.levelName = '';
    this.records = [];
    this.phaseFlips = 0;
    this.dashes = 0;
    this.elapsedMs = 0;
    this.coins = 0;
  }

  recordDeath(cause: DeathCause, tileX: number, tileY: number, phase: 'cyan' | 'amber'): void {
    this.records.push({ cause, tileX, tileY, phase });
  }

  recordPhaseFlip(): void {
    this.phaseFlips += 1;
  }

  recordDash(): void {
    this.dashes += 1;
  }

  setProgress(elapsedMs: number, coins: number): void {
    this.elapsedMs = elapsedMs;
    this.coins = coins;
  }

  snapshot(): TelemetrySnapshot {
    const causeCounts: Record<DeathCause, number> = {
      spike: 0,
      laser: 0,
      enemy: 0,
      echo: 0,
      fall: 0,
      unknown: 0,
    };
    for (const r of this.records) {
      causeCounts[r.cause] += 1;
    }
    const last = this.records[this.records.length - 1] ?? null;

    return {
      levelId: this.levelId,
      levelName: this.levelName,
      deaths: this.records.length,
      lastCause: last ? last.cause : null,
      lastDeathTile: last ? { x: last.tileX, y: last.tileY } : null,
      causeCounts,
      phaseFlips: this.phaseFlips,
      dashes: this.dashes,
      elapsedSec: Math.round(this.elapsedMs / 100) / 10,
      coins: this.coins,
    };
  }
}

export const telemetry = new TelemetryTracker();
