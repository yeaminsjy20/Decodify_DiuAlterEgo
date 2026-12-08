import { describe, expect, it } from 'vitest';
import {
  generateFallbackLevel,
  sanitizeGeneratedLevel,
  type ForgePreset,
} from '@/ai/cipherForge';
import { validateLevel } from '@/utils/validateLevel';

describe('AI Cipher Forge Sanitizer & Offline Procedural Generator', () => {
  it('generates schema-valid playable levels offline across all presets and seeds', () => {
    const presets: ForgePreset[] = ['phase', 'dash', 'vertical'];
    for (const preset of presets) {
      for (const seed of [101, 250, 777]) {
        const level = generateFallbackLevel(preset, seed);
        const result = validateLevel(level, level.id);
        expect(result.errors).toEqual([]);
        expect(result.warnings).toEqual([]);
        expect(level.objects?.some((o) => o.type === 'goal')).toBe(true);
      }
    }
  });

  it('repairs ragged rows, unknown legend tiles, bad spawn, and missing goal', () => {
    const brokenLlmOutput = {
      name: 'Broken Output',
      theme: 'unknown-theme',
      playerStart: { x: 0, y: 0 },
      legend: { '#': 'solid', Q: 'invalid_kind' },
      map: [
        '####???',
        '................................',
        '................................',
        '................................',
        '................................',
        '................................',
        '................................',
        '................................',
        '................................',
        '................................',
        '................................',
        '################################',
      ],
      objects: [
        { type: 'unknown.entity', x: 5, y: 5 },
        { type: 'coin', x: 10, y: 10 },
      ],
    };

    const { level, repaired } = sanitizeGeneratedLevel(brokenLlmOutput, 'ai-test-1', 'phase');
    expect(repaired).toBe(true);
    expect(level).not.toBeNull();

    const check = validateLevel(level, 'ai-test-1');
    expect(check.errors).toEqual([]);
    expect(level?.objects?.some((o) => o.type === 'goal')).toBe(true);
  });

  it('rejects non-object or severely malformed payloads cleanly', () => {
    expect(sanitizeGeneratedLevel(null, 'ai-bad').level).toBeNull();
    expect(sanitizeGeneratedLevel({ map: ['short'] }, 'ai-bad').level).toBeNull();
  });
});
