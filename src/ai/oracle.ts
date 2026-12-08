import { askJson, askLines } from '@/ai/client';
import type { TelemetrySnapshot } from '@/ai/telemetry';

export interface AdaptiveHintResult {
  hint: string;
  tactic: string;
  source: 'live' | 'fallback';
}

export interface NpcDialogueResult {
  lines: string[];
  source: 'live' | 'fallback';
}

function isHintPayload(value: unknown): value is { hint: string; tactic: string } {
  if (!value || typeof value !== 'object') return false;
  const obj = value as Record<string, unknown>;
  return (
    typeof obj.hint === 'string' &&
    obj.hint.trim().length > 0 &&
    typeof obj.tactic === 'string' &&
    obj.tactic.trim().length > 0
  );
}

/**
 * Deterministic, telemetry-aware offline hint generator.
 * Always produces an immediately helpful, context-specific tip with zero latency.
 */
export function buildOfflineHint(snap: TelemetrySnapshot, hasPhaseTiles: boolean): AdaptiveHintResult {
  if (snap.lastCause === 'echo') {
    return {
      tactic: 'OUTRUN ECHO',
      hint: 'Your Echo replays your path 2.7s behind! Never backtrack — keep moving forward with Signal Dash (X).',
      source: 'fallback',
    };
  }

  if (snap.lastCause === 'laser') {
    return {
      tactic: 'LASER TIMING',
      hint: hasPhaseTiles
        ? 'Watch the thin laser telegraph! Press SHIFT to flip phase or dash (X) through during the gap.'
        : 'Wait for the thin warning line to finish firing, then Signal Dash (X) through while the emitter cools down.',
      source: 'fallback',
    };
  }

  if (snap.lastCause === 'fall') {
    if (hasPhaseTiles && snap.phaseFlips < 2) {
      return {
        tactic: 'PHASE BRIDGE',
        hint: 'Hollow dashed blocks become solid when you press SHIFT (or E). Flip mid-jump to catch the next platform!',
        source: 'fallback',
      };
    }
    return {
      tactic: 'AERIAL CHAIN',
      hint: 'Jump at the ledge edge (coyote time helps!), then tap X mid-air to Signal Dash across wide gaps.',
      source: 'fallback',
    };
  }

  if (snap.lastCause === 'spike') {
    return {
      tactic: 'CLEAN ARC',
      hint: 'Release Jump early for short hops, or hold Jump + tap X to clear spike beds cleanly.',
      source: 'fallback',
    };
  }

  if (snap.lastCause === 'enemy') {
    return {
      tactic: 'STOMP RECHARGE',
      hint: 'Landing directly on walkers or drones defeats them AND instantly refills your Signal Dash (X)!',
      source: 'fallback',
    };
  }

  if (hasPhaseTiles) {
    return {
      tactic: 'SIGNAL SYNC',
      hint: `In "${snap.levelName}", press SHIFT/E to swap Cyan & Amber blocks, and X to Signal Dash between Relay Nodes.`,
      source: 'fallback',
    };
  }

  return {
    tactic: 'SPEEDRUN FLOW',
    hint: `Combine Space jump + X Signal Dash in "${snap.levelName}". Look above high ledges for green Data Shards!`,
    source: 'fallback',
  };
}

/**
 * Deterministic offline reactive NPC lines keyed to the player's run telemetry.
 */
export function buildOfflineNpcLines(npcName: string, snap: TelemetrySnapshot): string[] {
  if (snap.lastCause === 'echo') {
    return [
      `${npcName}: Your own Echo caught you! Don't hesitate or double back.`,
      'Use Signal Dash (X) to stay ahead of your past shadow.',
      'Need breathing room? Pause (ESC) lets you pause the Echo.',
    ];
  }
  if (snap.deaths >= 2 && snap.lastCause === 'laser') {
    return [
      `${npcName}: Those pulse lasers telegraph before firing.`,
      'Flip phase with SHIFT or dash with X on cooldown!',
      'Sync at the green beacon to lock your progress.',
    ];
  }
  if (snap.deaths >= 2) {
    return [
      `${npcName}: ${snap.deaths} retries already — you are getting closer!`,
      'Remember: X triggers Signal Dash and stomps refill it.',
      'Need a breather? Pause (ESC) has Assist Mode toggles.',
    ];
  }
  if (snap.coins >= 8) {
    return [
      `${npcName}: Nice haul — ${snap.coins} coins decoded already!`,
      'Green Data Shards on upper paths boost your Rank toward S.',
      'Stay sharp — the firewall thickens ahead.',
    ];
  }
  return [
    `${npcName}: Welcome to ${snap.levelName}, runner.`,
    'Press SHIFT/E to flip Cyan & Amber phase blocks.',
    'Press X to Signal Dash and H anytime for an AI tactical hint.',
  ];
}

/**
 * Request an adaptive tactical hint from the configured OpenAI-compatible `/v1`
 * endpoint. Falls back cleanly to deterministic telemetry analysis when offline.
 */
export async function requestAdaptiveHint(
  snap: TelemetrySnapshot,
  hasPhaseTiles: boolean,
): Promise<AdaptiveHintResult> {
  const prompt = [
    `Player is in Decodify level "${snap.levelName}" (id ${snap.levelId}).`,
    `Stats: deaths=${snap.deaths}, lastDeath=${snap.lastCause ?? 'none'}, phaseFlips=${snap.phaseFlips}, dashes=${snap.dashes}, coins=${snap.coins}, time=${snap.elapsedSec}s.`,
    `Controls: A/D move, Space jump, X Signal Dash (refills on Relay Nodes & stomps), SHIFT/E Phase Shift (Cyan/Amber blocks).`,
    `Return JSON: {"tactic":"2-WORD TAG","hint":"one crisp actionable tip <= 18 words"}.`,
  ].join('\n');

  const live = await askJson<{ hint: string; tactic: string }>(prompt, isHintPayload, {
    system: 'You are Glitch Oracle, a concise cyber-platformer coach for Decodify. Return JSON only.',
    temperature: 0.5,
  });

  if (live) {
    return {
      tactic: live.tactic.slice(0, 22).toUpperCase(),
      hint: live.hint.slice(0, 140),
      source: 'live',
    };
  }

  return buildOfflineHint(snap, hasPhaseTiles);
}

/**
 * Request reactive NPC dialogue lines in the background (non-blocking).
 * Falls back cleanly to telemetry-aware authored dialogue when offline.
 */
export async function requestNpcDialogue(
  npcName: string,
  snap: TelemetrySnapshot,
  theme: string,
): Promise<NpcDialogueResult> {
  const prompt = [
    `You are ${npcName}, a witty cyber-guide NPC in the platformer Decodify.`,
    `Level: "${snap.levelName}" (theme: ${theme}).`,
    `Player telemetry: ${snap.deaths} deaths (last cause: ${snap.lastCause ?? 'none'}), ${snap.coins} coins, ${snap.phaseFlips} phase flips.`,
    `Write exactly 3 short speech-bubble lines (max 11 words each) reacting to the player and hinting at SHIFT phase-shift or X dash.`,
    `No numbering, no quotes.`,
  ].join('\n');

  const liveLines = await askLines(prompt, {
    system: 'Write crisp, readable platformer NPC dialogue lines. Plain text, one line per bubble.',
    temperature: 0.75,
  });

  if (liveLines && liveLines.length > 0) {
    return {
      lines: liveLines.slice(0, 3).map((line) => line.slice(0, 84)),
      source: 'live',
    };
  }

  return {
    lines: buildOfflineNpcLines(npcName, snap),
    source: 'fallback',
  };
}
