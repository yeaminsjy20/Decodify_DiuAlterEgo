import { bus } from '@/core/EventBus';

/**
 * Run state that survives scene restarts: lives, coins, score, checkpoint,
 * and per-level speedrun timing & death counters.
 */
class GameState {
  lives = 3;
  coins = 0;
  score = 0;
  levelCoins = 0;
  levelDeaths = 0;
  levelElapsedMs = 0;
  currentLevelId = '';
  checkpoint: { levelId: string; x: number; y: number } | null = null;
  checkpointKeyIndices: number[] = [];
  lastAiSource: 'live' | 'fallback' | null = null;

  startRun(levelId: string): void {
    this.lives = 3;
    this.coins = 0;
    this.score = 0;
    this.checkpoint = null;
    this.startLevel(levelId, true);
  }

  /** Entering a new level keeps lives/score; respawning on the same level preserves timer/deaths/checkpoint. */
  startLevel(levelId: string, resetProgress = false): void {
    const switching = this.currentLevelId !== levelId;
    this.currentLevelId = levelId;
    this.levelCoins = 0;
    if (switching || resetProgress) {
      this.levelDeaths = 0;
      this.levelElapsedMs = 0;
      this.checkpoint = null;
      this.checkpointKeyIndices = [];
    }
  }

  setCheckpoint(levelId: string, x: number, y: number, collectedKeyIndices: number[] = []): void {
    this.checkpoint = { levelId, x, y };
    this.checkpointKeyIndices = [...collectedKeyIndices];
  }

  getCheckpointFor(levelId: string): { x: number; y: number } | null {
    if (!this.checkpoint || this.checkpoint.levelId !== levelId) return null;
    return { x: this.checkpoint.x, y: this.checkpoint.y };
  }

  clearCheckpoint(): void {
    this.checkpoint = null;
    this.checkpointKeyIndices = [];
  }

  addCoin(points = 10): void {
    this.coins += 1;
    this.levelCoins += 1;
    this.addScore(points);
    bus.emit('coins:changed', { coins: this.coins });
  }

  addScore(points: number): void {
    this.score += points;
    bus.emit('score:changed', { score: this.score });
  }

  recordDeath(): void {
    this.levelDeaths += 1;
  }

  /** Returns true when the player still has lives left. */
  loseLife(): boolean {
    this.lives = Math.max(0, this.lives - 1);
    bus.emit('lives:changed', { lives: this.lives });
    return this.lives > 0;
  }

  reset(): void {
    this.lives = 3;
    this.coins = 0;
    this.score = 0;
    this.levelCoins = 0;
    this.levelDeaths = 0;
    this.levelElapsedMs = 0;
    this.currentLevelId = '';
    this.checkpoint = null;
    this.checkpointKeyIndices = [];
    this.lastAiSource = null;
  }
}

export const gameState = new GameState();
