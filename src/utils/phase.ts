import type { RankGrade, SignalPhase, TileKind } from '@/types';

/** Flip between the two Decodify signal frequencies. */
export function togglePhase(phase: SignalPhase): SignalPhase {
  return phase === 'cyan' ? 'amber' : 'cyan';
}

/** Whether a tile kind acts as solid ground under the given active signal phase. */
export function isPhaseTileSolid(kind: TileKind | null, activePhase: SignalPhase): boolean {
  if (kind === 'solid') return true;
  if (kind === 'phaseA') return activePhase === 'cyan';
  if (kind === 'phaseB') return activePhase === 'amber';
  return false;
}

/**
 * Compute a speedrun/performance medal rank for completing a level.
 * Pure function so it is deterministic and unit-tested.
 */
export function computeRank(params: {
  timeMs: number;
  deaths: number;
  coins: number;
  parTimeMs?: number;
}): RankGrade {
  const par = params.parTimeMs ?? 32_000;
  let score = 0;

  if (params.deaths === 0) score += 2;
  else if (params.deaths <= 1) score += 1;

  if (params.timeMs <= par) score += 2;
  else if (params.timeMs <= par * 1.45) score += 1;

  if (params.coins >= 8) score += 1;

  if (score >= 4) return 'S';
  if (score >= 3) return 'A';
  if (score >= 2) return 'B';
  return 'C';
}

/** Format milliseconds as `MM:SS.t` for HUD and speedrun cards. */
export function formatTimeMs(ms: number): string {
  const clamped = Math.max(0, Math.floor(ms));
  const tenths = Math.floor((clamped % 1000) / 100);
  const totalSeconds = Math.floor(clamped / 1000);
  const seconds = totalSeconds % 60;
  const minutes = Math.floor(totalSeconds / 60);
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}.${tenths}`;
}
