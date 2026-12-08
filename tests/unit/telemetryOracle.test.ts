import { describe, expect, it } from 'vitest';
import { buildOfflineHint, buildOfflineNpcLines } from '@/ai/oracle';
import { TelemetryTracker } from '@/ai/telemetry';

describe('Telemetry & Offline Glitch Oracle', () => {
  it('tracks deaths by cause and resets cleanly when switching levels', () => {
    const tracker = new TelemetryTracker();
    tracker.resetForLevel('2-1', 'Frequency Lab');
    tracker.recordDeath('laser', 12, 10, 'cyan');
    tracker.recordDeath('laser', 14, 10, 'amber');
    tracker.recordPhaseFlip();
    tracker.setProgress(15_200, 9);

    const snap = tracker.snapshot();
    expect(snap.deaths).toBe(2);
    expect(snap.lastCause).toBe('laser');
    expect(snap.causeCounts.laser).toBe(2);
    expect(snap.phaseFlips).toBe(1);
    expect(snap.coins).toBe(9);

    // Same level keeps history across respawns
    tracker.resetForLevel('2-1', 'Frequency Lab');
    expect(tracker.snapshot().deaths).toBe(2);

    // Different level resets cleanly
    tracker.resetForLevel('2-2', 'Relay Spire');
    expect(tracker.snapshot().deaths).toBe(0);
    expect(tracker.snapshot().lastCause).toBeNull();
  });

  it('produces tailored offline hints for laser, fall, spike, and enemy deaths', () => {
    const tracker = new TelemetryTracker();
    tracker.resetForLevel('2-3', 'Firewall Vault');

    tracker.recordDeath('laser', 12, 10, 'cyan');
    const laserHint = buildOfflineHint(tracker.snapshot(), true);
    expect(laserHint.source).toBe('fallback');
    expect(laserHint.tactic).toBe('LASER TIMING');
    expect(laserHint.hint).toContain('SHIFT');

    tracker.recordDeath('fall', 20, 16, 'cyan');
    const fallHint = buildOfflineHint(tracker.snapshot(), true);
    expect(fallHint.tactic).toBe('PHASE BRIDGE');

    tracker.recordDeath('enemy', 30, 14, 'amber');
    const enemyHint = buildOfflineHint(tracker.snapshot(), true);
    expect(enemyHint.tactic).toBe('STOMP RECHARGE');
  });

  it('builds reactive offline NPC dialogue reflecting player retries', () => {
    const tracker = new TelemetryTracker();
    tracker.resetForLevel('2-4', 'Core Decryption');
    tracker.recordDeath('laser', 15, 10, 'cyan');
    tracker.recordDeath('laser', 15, 10, 'cyan');

    const lines = buildOfflineNpcLines('Oracle', tracker.snapshot());
    expect(lines.length).toBe(3);
    expect(lines[0]).toContain('laser');
  });
});
