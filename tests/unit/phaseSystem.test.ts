import { describe, expect, it } from 'vitest';
import { computeRank, formatTimeMs, isPhaseTileSolid, togglePhase } from '@/utils/phase';

describe('Phase Shift & Speedrun Rank Utilities', () => {
  it('toggles between cyan and amber phases', () => {
    expect(togglePhase('cyan')).toBe('amber');
    expect(togglePhase('amber')).toBe('cyan');
  });

  it('resolves tile solidity accurately for each signal phase', () => {
    expect(isPhaseTileSolid('solid', 'cyan')).toBe(true);
    expect(isPhaseTileSolid('solid', 'amber')).toBe(true);

    expect(isPhaseTileSolid('phaseA', 'cyan')).toBe(true);
    expect(isPhaseTileSolid('phaseA', 'amber')).toBe(false);

    expect(isPhaseTileSolid('phaseB', 'cyan')).toBe(false);
    expect(isPhaseTileSolid('phaseB', 'amber')).toBe(true);

    expect(isPhaseTileSolid('oneway', 'cyan')).toBe(false);
    expect(isPhaseTileSolid(null, 'amber')).toBe(false);
  });

  it('awards S, A, B, and C ranks deterministically', () => {
    expect(computeRank({ timeMs: 18_000, deaths: 0, coins: 12, parTimeMs: 30_000 })).toBe('S');
    expect(computeRank({ timeMs: 35_000, deaths: 0, coins: 4, parTimeMs: 30_000 })).toBe('A');
    expect(computeRank({ timeMs: 40_000, deaths: 1, coins: 2, parTimeMs: 30_000 })).toBe('B');
    expect(computeRank({ timeMs: 90_000, deaths: 4, coins: 0, parTimeMs: 30_000 })).toBe('C');
  });

  it('formats milliseconds as MM:SS.t', () => {
    expect(formatTimeMs(0)).toBe('00:00.0');
    expect(formatTimeMs(12_450)).toBe('00:12.4');
    expect(formatTimeMs(65_900)).toBe('01:05.9');
  });
});
