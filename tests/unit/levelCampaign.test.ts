import { describe, expect, it } from 'vitest';
import { WORLDS, allLevels } from '@/levels/worlds';
import { SaveManager, type StorageLike } from '@/systems/SaveManager';
import { validateLevel } from '@/utils/validateLevel';

function memoryStorage(): StorageLike {
  const data = new Map<string, string>();
  return {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => void data.set(key, value),
    removeItem: (key) => void data.delete(key),
  };
}

describe('Campaign Levels & Progression', () => {
  it('registers at least 6 playable levels across 2 worlds, all passing validateLevel cleanly', () => {
    const levels = allLevels();
    expect(WORLDS.length).toBeGreaterThanOrEqual(2);
    expect(levels.length).toBeGreaterThanOrEqual(6);

    const seenIds = new Set<string>();
    for (const def of levels) {
      expect(seenIds.has(def.id)).toBe(false);
      seenIds.add(def.id);

      const { errors, warnings } = validateLevel(def, def.id);
      expect(errors).toEqual([]);
      expect(warnings).toEqual([]);
    }
  });

  it('judge shortcut unlockAll unlocks every level across all worlds', () => {
    const save = new SaveManager(memoryStorage());
    const ids = WORLDS.flatMap((w) => w.levels.map((l) => l.id));
    save.unlockAll(ids);
    for (const id of ids) {
      expect(save.isUnlocked(id)).toBe(true);
    }
  });

  it('keeps fastest bestTimeMs and highest Rank medal across runs', () => {
    const save = new SaveManager(memoryStorage());
    save.recordBest('2-1', { coins: 6, score: 400, bestTimeMs: 31_000, rank: 'B' });
    save.recordBest('2-1', { coins: 12, score: 950, bestTimeMs: 22_400, rank: 'S' });
    save.recordBest('2-1', { coins: 3, score: 200, bestTimeMs: 45_000, rank: 'C' });

    expect(save.bestFor('2-1')).toEqual({
      coins: 12,
      score: 950,
      bestTimeMs: 22_400,
      rank: 'S',
    });
  });
});
