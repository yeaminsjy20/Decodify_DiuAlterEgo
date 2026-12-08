/**
 * Zero-dependency procedural Web Audio synthesizer for Decodify.
 *
 * Works completely offline with no audio file dependencies, respects browser
 * autoplay unlock rules, and persists mute state in localStorage.
 */

const MUTE_KEY = 'decodify.mute.v1';

type OscType = OscillatorType;

class AudioManager {
  private ctx: AudioContext | null = null;
  private muted = false;

  constructor() {
    try {
      if (typeof localStorage !== 'undefined') {
        this.muted = localStorage.getItem(MUTE_KEY) === '1';
      }
    } catch {
      this.muted = false;
    }
  }

  get isMuted(): boolean {
    return this.muted;
  }

  toggleMute(): boolean {
    this.muted = !this.muted;
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(MUTE_KEY, this.muted ? '1' : '0');
      }
    } catch {
      // ignore storage errors
    }
    if (!this.muted) this.playUiClick();
    return this.muted;
  }

  private ensureContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    try {
      if (!this.ctx) {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  private tone(
    freqStart: number,
    freqEnd: number,
    durationSec: number,
    type: OscType = 'triangle',
    gainPeak = 0.14,
    delaySec = 0,
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delaySec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(20, freqStart), now);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + durationSec);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + durationSec + 0.02);
  }

  playJump(): void {
    this.tone(240, 560, 0.12, 'triangle', 0.13);
  }

  playDash(): void {
    this.tone(620, 170, 0.14, 'sawtooth', 0.11);
    this.tone(880, 440, 0.1, 'sine', 0.08, 0.015);
  }

  playPhaseShift(phase: 'cyan' | 'amber'): void {
    if (phase === 'cyan') {
      this.tone(360, 720, 0.11, 'sine', 0.13);
      this.tone(540, 1080, 0.13, 'triangle', 0.08, 0.02);
    } else {
      this.tone(660, 330, 0.11, 'sine', 0.13);
      this.tone(495, 248, 0.13, 'triangle', 0.08, 0.02);
    }
  }

  playCoin(): void {
    this.tone(880, 1174, 0.08, 'sine', 0.11);
    this.tone(1318, 1318, 0.1, 'triangle', 0.09, 0.055);
  }

  playShard(): void {
    this.tone(659, 659, 0.08, 'triangle', 0.12, 0);
    this.tone(880, 880, 0.09, 'triangle', 0.12, 0.06);
    this.tone(1318, 1568, 0.16, 'sine', 0.13, 0.12);
  }

  playRelay(): void {
    this.tone(523, 1046, 0.11, 'sine', 0.13);
    this.tone(784, 1568, 0.14, 'triangle', 0.09, 0.04);
  }

  playCheckpoint(): void {
    this.tone(440, 440, 0.09, 'triangle', 0.11, 0);
    this.tone(659, 659, 0.1, 'triangle', 0.11, 0.07);
    this.tone(880, 1174, 0.18, 'sine', 0.12, 0.14);
  }

  playKeyUnlock(): void {
    this.tone(587, 587, 0.08, 'square', 0.08, 0);
    this.tone(880, 880, 0.08, 'square', 0.08, 0.07);
    this.tone(1174, 1480, 0.22, 'triangle', 0.12, 0.14);
  }

  playSpring(): void {
    this.tone(210, 740, 0.19, 'sine', 0.14);
  }

  playStomp(): void {
    this.tone(300, 120, 0.1, 'square', 0.11);
    this.tone(440, 680, 0.09, 'triangle', 0.09, 0.04);
  }

  playHurt(): void {
    this.tone(220, 95, 0.18, 'sawtooth', 0.14);
  }

  playDeath(): void {
    this.tone(280, 140, 0.14, 'sawtooth', 0.14, 0);
    this.tone(180, 65, 0.26, 'sawtooth', 0.14, 0.11);
  }

  playWin(): void {
    const notes = [523, 659, 784, 1046];
    notes.forEach((n, idx) => {
      this.tone(n, n * 1.01, idx === 3 ? 0.28 : 0.11, 'triangle', 0.13, idx * 0.08);
    });
  }

  playUiClick(): void {
    this.tone(520, 700, 0.055, 'sine', 0.08);
  }
}

export const audio = new AudioManager();
