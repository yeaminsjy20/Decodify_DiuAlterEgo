import { describe, expect, it } from 'vitest';
import { buildOfflineHint, buildOfflineNpcLines } from '@/ai/oracle';
import { TelemetryTracker } from '@/ai/telemetry';
import { EchoTrailBuffer } from '@/utils/echoTrail';

describe('Echo Glitch Trail Buffer & Oracle Reaction', () => {
  it('returns null during the spawn grace delay, then replays historical poses accurately', () => {
    const buffer = new EchoTrailBuffer(200);
    buffer.record({ x: 100, y: 200, flipX: false, frame: 1, timeMs: 0 });
    buffer.record({ x: 140, y: 190, flipX: false, frame: 2, timeMs: 1000 });
    buffer.record({ x: 200, y: 180, flipX: true, frame: 5, timeMs: 2500 });
    buffer.record({ x: 260, y: 180, flipX: false, frame: 3, timeMs: 3600 });

    // Still inside 2700ms delay window
    expect(buffer.sampleAt(2000, 2700)).toBeNull();

    // Past 2700ms delay -> replays pose near t = 3700 - 2700 = 1000ms
    const sample = buffer.sampleAt(3700, 2700);
    expect(sample).toEqual({ x: 140, y: 190, flipX: false, frame: 2, timeMs: 1000 });
  });

  it('caps memory usage at maxSamples and clears cleanly', () => {
    const buffer = new EchoTrailBuffer(30);
    for (let i = 0; i < 100; i++) {
      buffer.record({ x: i, y: i, flipX: false, frame: 0, timeMs: i * 16 });
    }
    expect(buffer.length).toBe(30);
    buffer.clear();
    expect(buffer.length).toBe(0);
    expect(buffer.sampleAt(5000, 1000)).toBeNull();
  });

  it('triggers dedicated Echo Glitch hints and NPC dialogue when caught by Echo', () => {
    const tracker = new TelemetryTracker();
    tracker.resetForLevel('2-4', 'Core Decryption');
    tracker.recordDeath('echo', 35, 14, 'cyan');

    const hint = buildOfflineHint(tracker.snapshot(), true);
    expect(hint.tactic).toBe('OUTRUN ECHO');
    expect(hint.hint).toContain('Echo');

    const lines = buildOfflineNpcLines('CoreAI', tracker.snapshot());
    expect(lines[0]).toContain('Echo');
  });
});
