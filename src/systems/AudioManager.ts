/**
 * Zero-dependency "Toybox Symphony" Web Audio synthesizer for Decodify!
 *
 * Features a pentatonic marimba scale for coin streaks, cassette-flip chords,
 * bouncy bongo springs, and a cheerful carnival victory fanfare.
 */

const MUTE_KEY = 'decodify.mute.v1';

// Cheerful C-Major Pentatonic scale (C5 -> C7) so coin lines play a real song!
const MARIMBA_SCALE = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51, 1567.98];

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
    this.tone(290, 660, 0.12, 'sine', 0.13);
    this.tone(580, 920, 0.07, 'triangle', 0.06, 0.02);
  }

  playDash(): void {
    this.tone(440, 880, 0.11, 'triangle', 0.12);
    this.tone(660, 1320, 0.1, 'sine', 0.09, 0.025);
  }

  playPhaseShift(phase: 'cyan' | 'amber'): void {
    // Tactile cassette click + bright Side-A / Side-B musical chord!
    this.tone(180, 90, 0.03, 'square', 0.06);
    if (phase === 'cyan') {
      // Side A: Sparkly Mint-Pop Major Triad
      this.tone(523.25, 523.25, 0.11, 'triangle', 0.1, 0.015);
      this.tone(659.25, 659.25, 0.12, 'sine', 0.1, 0.035);
      this.tone(783.99, 1046.5, 0.13, 'sine', 0.09, 0.055);
    } else {
      // Side B: Warm Sun-Funk Chord
      this.tone(440, 440, 0.11, 'triangle', 0.1, 0.015);
      this.tone(554.37, 554.37, 0.12, 'sine', 0.1, 0.035);
      this.tone(659.25, 880, 0.13, 'sine', 0.09, 0.055);
    }
  }

  playCoin(): void {
    this.playCoinNote(0);
  }

  /** Climbs a joyful pentatonic marimba scale on consecutive coin pickups! */
  playCoinNote(comboStep: number): void {
    const idx = Math.max(0, Math.min(MARIMBA_SCALE.length - 1, comboStep));
    const note = MARIMBA_SCALE[idx] ?? 523.25;
    this.tone(note, note, 0.13, 'sine', 0.13);
    this.tone(note * 2, note * 2, 0.07, 'triangle', 0.05, 0.01);
  }

  playShard(): void {
    this.tone(659.25, 659.25, 0.09, 'triangle', 0.12, 0);
    this.tone(783.99, 783.99, 0.09, 'triangle', 0.12, 0.055);
    this.tone(1046.5, 1046.5, 0.1, 'sine', 0.12, 0.11);
    this.tone(1318.5, 1568, 0.18, 'sine', 0.13, 0.16);
  }

  playRelay(): void {
    this.tone(587.33, 1174.66, 0.12, 'sine', 0.13);
    this.tone(880, 1760, 0.14, 'triangle', 0.09, 0.04);
  }

  playCheckpoint(): void {
    this.tone(523.25, 523.25, 0.09, 'triangle', 0.11, 0);
    this.tone(659.25, 659.25, 0.09, 'triangle', 0.11, 0.06);
    this.tone(783.99, 1046.5, 0.2, 'sine', 0.12, 0.12);
  }

  playKeyUnlock(): void {
    this.tone(587.33, 587.33, 0.08, 'triangle', 0.11, 0);
    this.tone(783.99, 783.99, 0.08, 'triangle', 0.11, 0.06);
    this.tone(1174.66, 1567.98, 0.22, 'sine', 0.13, 0.12);
  }

  playSpring(): void {
    // Cheerful bongo-boing!
    this.tone(190, 780, 0.2, 'sine', 0.15);
    this.tone(380, 960, 0.12, 'triangle', 0.08, 0.03);
  }

  playStomp(): void {
    // Playful toy squeak-pop!
    this.tone(280, 520, 0.08, 'sine', 0.13);
    this.tone(520, 880, 0.1, 'triangle', 0.1, 0.04);
  }

  playHurt(): void {
    this.tone(260, 120, 0.16, 'triangle', 0.14);
  }

  playDeath(): void {
    // Gentle descending slide-whistle / tape-stop instead of harsh buzz
    this.tone(440, 220, 0.14, 'triangle', 0.13, 0);
    this.tone(220, 98, 0.24, 'sine', 0.13, 0.11);
  }

  playWin(): void {
    // Joyful 5-note Carnival Encore Fanfare!
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51];
    notes.forEach((n, idx) => {
      this.tone(n, n * 1.005, idx === 4 ? 0.34 : 0.11, 'triangle', 0.13, idx * 0.075);
      if (idx === 4) {
        this.tone(783.99, 783.99, 0.32, 'sine', 0.08, idx * 0.075);
      }
    });
  }

  playUiClick(): void {
    this.tone(587.33, 880, 0.055, 'sine', 0.09);
  }
}

export const audio = new AudioManager();
