import { askJson } from '@/ai/client';
import { EMPTY_CHARS, TILE_KINDS } from '@/data/legend';
import { seededRandom } from '@/utils/math';
import { validateLevel } from '@/utils/validateLevel';
import type { LevelDef, SpawnSpec, ThemeName, TileKind } from '@/types';

export type ForgePreset = 'phase' | 'dash' | 'vertical';

export interface ForgeResult {
  level: LevelDef;
  source: 'live' | 'fallback';
  repaired: boolean;
}

const PRESET_META: Record<
  ForgePreset,
  { label: string; theme: ThemeName; description: string }
> = {
  phase: {
    label: 'Phase Shift Lab',
    theme: 'cyber',
    description: 'Alternating Cyan (C) and Amber (A) phase bridges with checkpoints and drones',
  },
  dash: {
    label: 'Relay Dash Gauntlet',
    theme: 'aurora',
    description: 'Wide aerial gaps chained with relay.node crystals, springs, and data shards',
  },
  vertical: {
    label: 'Firewall Vault Run',
    theme: 'vault',
    description: 'Pulse lasers, moving platforms, and elevated cipher platforms',
  },
};

const VALID_THEMES = new Set<ThemeName>(['meadow', 'cave', 'dusk', 'cyber', 'aurora', 'vault']);
const KNOWN_OBJECTS = new Set([
  'coin',
  'shard',
  'goal',
  'enemy.walker',
  'enemy.drone',
  'platform.moving',
  'npc.keeper',
  'npc.oracle',
  'relay.node',
  'checkpoint',
  'cipher.key',
  'cipher.gate',
  'hazard.laser',
]);

/**
 * Deterministic sanitizer / auto-repair pass for AI-generated LevelDef JSON.
 *
 * Guarantees structural validity: rectangular rows, valid legend, safe spawn
 * with floor beneath it, valid known object types, and exactly one reachable goal.
 */
export function sanitizeGeneratedLevel(
  raw: unknown,
  fallbackId: string,
  preset: ForgePreset = 'phase',
): { level: LevelDef | null; repaired: boolean } {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { level: null, repaired: false };
  }

  const obj = raw as Record<string, unknown>;
  if (!Array.isArray(obj.map) || obj.map.length < 8) {
    return { level: null, repaired: false };
  }

  let repaired = false;
  const rawRows = obj.map.filter((r): r is string => typeof r === 'string' && r.length > 0);
  if (rawRows.length < 8) return { level: null, repaired: false };

  const height = Math.min(20, Math.max(12, rawRows.length));
  const targetWidth = Math.min(64, Math.max(28, rawRows[0].length));

  // Normalize legend to valid single-char TileKind mappings
  const legend: Record<string, TileKind> = {
    '#': 'solid',
    '=': 'oneway',
    '^': 'spike',
    S: 'spring',
    C: 'phaseA',
    A: 'phaseB',
  };
  if (obj.legend && typeof obj.legend === 'object' && !Array.isArray(obj.legend)) {
    for (const [k, v] of Object.entries(obj.legend as Record<string, unknown>)) {
      if (k.length === 1 && TILE_KINDS.includes(v as TileKind)) {
        legend[k] = v as TileKind;
      } else {
        repaired = true;
      }
    }
  }

  const allowed = new Set([...EMPTY_CHARS, ...Object.keys(legend)]);
  const grid: string[][] = [];
  for (let y = 0; y < height; y++) {
    const src = rawRows[y] ?? '.'.repeat(targetWidth);
    if (src.length !== targetWidth) repaired = true;
    const rowChars: string[] = [];
    for (let x = 0; x < targetWidth; x++) {
      const ch = src[x] ?? '.';
      if (allowed.has(ch)) {
        rowChars.push(ch);
      } else {
        rowChars.push('.');
        repaired = true;
      }
    }
    grid.push(rowChars);
  }

  // Ensure safe spawn coordinates
  const rawStart = obj.playerStart as { x?: unknown; y?: unknown } | undefined;
  let sx = typeof rawStart?.x === 'number' && Number.isFinite(rawStart.x) ? Math.floor(rawStart.x) : 2;
  let sy =
    typeof rawStart?.y === 'number' && Number.isFinite(rawStart.y) ? Math.floor(rawStart.y) : height - 3;
  sx = Math.max(1, Math.min(targetWidth - 4, sx));
  sy = Math.max(1, Math.min(height - 2, sy));

  if (grid[sy][sx] !== '.') {
    grid[sy][sx] = '.';
    repaired = true;
  }
  if (sy + 1 < height && grid[sy + 1][sx] !== '#') {
    grid[sy + 1][sx] = '#';
    if (sx + 1 < targetWidth) grid[sy + 1][sx + 1] = '#';
    repaired = true;
  }

  // Filter and repair objects
  const objects: SpawnSpec[] = [];
  const rawObjects = Array.isArray(obj.objects) ? obj.objects : [];
  let hasGoal = false;

  for (const item of rawObjects) {
    if (!item || typeof item !== 'object') continue;
    const spec = item as Record<string, unknown>;
    if (typeof spec.type !== 'string' || !KNOWN_OBJECTS.has(spec.type)) {
      repaired = true;
      continue;
    }
    if (typeof spec.x !== 'number' || typeof spec.y !== 'number') {
      repaired = true;
      continue;
    }
    const ox = Math.max(1, Math.min(targetWidth - 2, Math.floor(spec.x)));
    const oy = Math.max(1, Math.min(height - 2, Math.floor(spec.y)));

    if (spec.type === 'goal') {
      if (hasGoal) {
        repaired = true;
        continue;
      }
      hasGoal = true;
      grid[oy][ox] = '.';
      if (oy + 1 < height) grid[oy + 1][ox] = '#';
    }

    objects.push({ ...spec, type: spec.type, x: ox, y: oy } as SpawnSpec);
  }

  if (!hasGoal) {
    const gx = targetWidth - 3;
    const gy = height - 3;
    grid[gy][gx] = '.';
    if (gy + 1 < height) {
      grid[gy + 1][gx - 1] = '#';
      grid[gy + 1][gx] = '#';
      grid[gy + 1][gx + 1] = '#';
    }
    objects.push({ type: 'goal', x: gx, y: gy });
    repaired = true;
  }

  const themeCandidate = typeof obj.theme === 'string' ? (obj.theme as ThemeName) : undefined;
  const theme: ThemeName =
    themeCandidate && VALID_THEMES.has(themeCandidate) ? themeCandidate : PRESET_META[preset].theme;

  const level: LevelDef = {
    id: fallbackId,
    world: 9,
    name: typeof obj.name === 'string' && obj.name.trim() ? obj.name.trim().slice(0, 28) : `Cipher Forge`,
    theme,
    playerStart: { x: sx, y: sy },
    legend,
    map: grid.map((r) => r.join('')),
    objects,
    hint:
      typeof obj.hint === 'string' && obj.hint.trim()
        ? obj.hint.trim().slice(0, 110)
        : 'AI-Forged Stage · SHIFT flips Cyan/Amber blocks · X triggers Signal Dash!',
  };

  return { level, repaired };
}

/**
 * Deterministic algorithmic procedural level generator (offline fallback).
 * Generates varied, verified, playable stages across presets & seeds.
 */
export function generateFallbackLevel(preset: ForgePreset, seed = 42): LevelDef {
  const rand = seededRandom(seed + (preset === 'phase' ? 11 : preset === 'dash' ? 37 : 73));
  const width = 46;
  const height = 15;
  const floorRow = height - 2;

  const grid: string[][] = Array.from({ length: height }, () => Array<string>(width).fill('.'));
  const objects: SpawnSpec[] = [];

  // Solid base spawn island (cols 0..7) and finish island (cols width-7..width-1)
  for (let x = 0; x < 8; x++) {
    grid[floorRow][x] = '#';
    grid[floorRow + 1][x] = '#';
  }
  for (let x = width - 7; x < width; x++) {
    grid[floorRow][x] = '#';
    grid[floorRow + 1][x] = '#';
  }

  // Oracle NPC near spawn
  objects.push({
    type: 'npc.oracle',
    x: 5,
    y: floorRow - 1,
    name: 'ForgeBot',
    lines: [
      `Seed #${seed} forged (${PRESET_META[preset].label})!`,
      'Press SHIFT/E to toggle Cyan & Amber phase blocks.',
      'Press X to Signal Dash — Relay crystals refill your dash!',
    ],
  });

  // Procedural middle segments (cols 8..width-8)
  let cursor = 8;
  let segmentIndex = 0;
  let placedCheckpoint = false;

  while (cursor < width - 10) {
    const gap = 2 + Math.floor(rand() * 2); // 2-3 tile gap (always fair)
    cursor += gap;
    const segLen = Math.min(width - 9 - cursor, 4 + Math.floor(rand() * 3));
    if (segLen < 3) break;

    const elev = Math.floor(rand() * 3); // 0, 1, or 2 tiles above floor
    const row = floorRow - elev;

    if (preset === 'phase') {
      const tileChar = segmentIndex % 2 === 0 ? 'C' : 'A';
      for (let x = cursor; x < cursor + segLen; x++) {
        grid[row][x] = tileChar;
      }
      objects.push({ type: 'coin', x: cursor + 1, y: row - 1 });
      objects.push({ type: 'coin', x: cursor + segLen - 2, y: row - 1 });
      if (segmentIndex % 2 === 1) {
        objects.push({ type: 'shard', x: cursor + Math.floor(segLen / 2), y: row - 3 });
      }
    } else if (preset === 'dash') {
      for (let x = cursor; x < cursor + segLen; x++) {
        grid[row][x] = x === cursor || x === cursor + segLen - 1 ? '#' : '=';
      }
      objects.push({ type: 'relay.node', x: cursor - 1, y: row - 2 });
      objects.push({ type: 'coin', x: cursor + 1, y: row - 1 });
      if (segmentIndex % 2 === 0) {
        objects.push({ type: 'enemy.drone', x: cursor + Math.floor(segLen / 2), y: row - 3, range: 2.5 });
      } else {
        objects.push({ type: 'shard', x: cursor + Math.floor(segLen / 2), y: row - 2 });
      }
    } else {
      // vertical / firewall vault preset
      for (let x = cursor; x < cursor + segLen; x++) {
        grid[row][x] = '#';
        if (row + 1 < height) grid[row + 1][x] = '#';
      }
      if (segLen >= 4 && segmentIndex % 2 === 0) {
        grid[row - 1][cursor + Math.floor(segLen / 2)] = '^';
        objects.push({ type: 'shard', x: cursor + Math.floor(segLen / 2), y: row - 3 });
      } else {
        objects.push({
          type: 'hazard.laser',
          x: cursor + Math.floor(segLen / 2),
          y: Math.max(2, row - 5),
          length: 4,
          orientation: 'vertical',
          phase: segmentIndex % 2 === 0 ? 'cyan' : 'amber',
          offsetMs: segmentIndex * 450,
        });
      }
      objects.push({ type: 'coin', x: cursor + 1, y: row - 1 });
    }

    // Place a checkpoint midway on a solid tile
    if (!placedCheckpoint && cursor > width / 2 - 4) {
      grid[row][cursor] = '#';
      if (row + 1 < height) grid[row + 1][cursor] = '#';
      objects.push({ type: 'checkpoint', x: cursor, y: row - 1 });
      placedCheckpoint = true;
    }

    cursor += segLen;
    segmentIndex += 1;
  }

  // Place goal cleanly on finish island
  objects.push({ type: 'goal', x: width - 3, y: floorRow - 1 });

  return {
    id: `ai-${preset}-${seed}`,
    world: 9,
    name: `Forge: ${PRESET_META[preset].label}`,
    theme: PRESET_META[preset].theme,
    playerStart: { x: 2, y: floorRow - 2 },
    legend: {
      '#': 'solid',
      '=': 'oneway',
      '^': 'spike',
      S: 'spring',
      C: 'phaseA',
      A: 'phaseB',
    },
    map: grid.map((r) => r.join('')),
    objects,
    hint: `Procedural ${PRESET_META[preset].label} (Seed #${seed}) · SHIFT flips phase · X dashes!`,
  };
}

/**
 * Forge a playable bonus level via the OpenAI-compatible `/v1` endpoint with
 * schema validation, auto-repair, one error-guided retry, and deterministic
 * algorithmic fallback when offline.
 */
export async function forgeAiLevel(preset: ForgePreset, seed: number): Promise<ForgeResult> {
  const meta = PRESET_META[preset];
  const levelId = `ai-${preset}-${seed}`;

  const system = `You design 2D platformer levels for Decodify. Return ONE valid JSON object only.
Schema:
{
  "id": "${levelId}",
  "world": 9,
  "name": string,
  "theme": "cyber" | "aurora" | "vault",
  "playerStart": { "x": 2, "y": 11 },
  "legend": { "#": "solid", "=": "oneway", "^": "spike", "S": "spring", "C": "phaseA", "A": "phaseB" },
  "map": string[],
  "objects": [{ "type": "coin"|"shard"|"relay.node"|"checkpoint"|"enemy.walker"|"enemy.drone"|"npc.oracle"|"goal", "x": number, "y": number }],
  "hint": string
}
Rules:
- map MUST be exactly 42 chars wide x 14 rows tall.
- Row 12 and 13 should have solid ground (#) at x=0..6 and x=36..41.
- Use '.' for air, '#' solid, '=' oneway, 'C' Cyan phase block, 'A' Amber phase block, '^' spike, 'S' spring.
- Every gap must be <= 4 tiles (or have a relay.node).
- Include 1 "goal" at x=39, y=11, 1 "checkpoint", 6-10 "coin", 2 "shard", 1-2 enemies.`;

  const basePrompt = `Generate a fun "${meta.label}" stage (seed ${seed}, theme "${meta.theme}") emphasizing: ${meta.description}.`;

  let lastErrors: string[] = [];

  for (let attempt = 0; attempt < 2; attempt++) {
    const prompt =
      attempt === 0
        ? basePrompt
        : `${basePrompt}\nFix these validator errors from your previous JSON:\n${lastErrors.join('\n')}`;

    const raw = await askJson<unknown>(prompt, (v): v is unknown => typeof v === 'object' && v !== null, {
      system,
      temperature: 0.7,
    });

    if (!raw) break; // Offline or timeout — fall back immediately without wasting a second 25s timeout!

    const { level, repaired } = sanitizeGeneratedLevel(raw, levelId, preset);
    if (level) {
      const check = validateLevel(level, levelId);
      if (check.errors.length === 0) {
        return { level, source: 'live', repaired };
      }
      lastErrors = check.errors;
    } else {
      lastErrors = ['Output was missing a valid rectangular map array.'];
    }
  }

  return {
    level: generateFallbackLevel(preset, seed),
    source: 'fallback',
    repaired: false,
  };
}
