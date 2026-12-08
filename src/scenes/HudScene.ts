import Phaser from 'phaser';
import { DEPTH, GAME, SCENES } from '@/config/game';
import { bus } from '@/core/EventBus';
import { TEX } from '@/core/textures';
import { getLevel } from '@/levels/worlds';
import { assist } from '@/systems/AssistSettings';
import { gameState } from '@/systems/GameState';
import { TouchControls } from '@/ui/TouchControls';
import { formatTimeMs } from '@/utils/phase';
import type { AiStatus, SignalPhase } from '@/types';

interface HudData {
  levelId?: string;
  hasPhase?: boolean;
  keysRequired?: number;
  letters?: string[];
}

/**
 * Parallel HUD scene: coins, score, speedrun timer, live Signal Phase badge,
 * Dash charge pip, Cipher Key counter, AI Oracle status pill, and toasts.
 */
export class HudScene extends Phaser.Scene {
  private coinsText!: Phaser.GameObjects.Text;
  private scoreText!: Phaser.GameObjects.Text;
  private timerText!: Phaser.GameObjects.Text;
  private phasePill!: Phaser.GameObjects.Text;
  private dashPill!: Phaser.GameObjects.Text;
  private keysPill!: Phaser.GameObjects.Text;
  private scanlineOverlay?: Phaser.GameObjects.TileSprite;
  private aiPill!: Phaser.GameObjects.Text;
  private livesText!: Phaser.GameObjects.Text;
  private toast!: Phaser.GameObjects.Text;
  private touch?: TouchControls;
  private unsubscribers: Array<() => void> = [];
  private levelId = '';

  constructor() {
    super(SCENES.HUD);
  }

  create(data: HudData): void {
    this.levelId = data.levelId ?? gameState.currentLevelId;
    const level = getLevel(this.levelId);

    this.add
      .rectangle(0, 0, GAME.WIDTH, 56, 0x07101f, 0.72)
      .setOrigin(0)
      .setScrollFactor(0)
      .setDepth(DEPTH.hud - 1);

    this.add
      .rectangle(0, 56, GAME.WIDTH, 2, 0x22d3ee, 0.35)
      .setOrigin(0)
      .setScrollFactor(0)
      .setDepth(DEPTH.hud - 1);

    // Left: Coins, Score, Dash & Phase pills
    this.add.image(26, 28, TEX.coin).setScrollFactor(0).setDepth(DEPTH.hud);

    this.coinsText = this.add
      .text(44, 28, '', { fontFamily: GAME.FONT, fontSize: '18px', color: '#ffe9a8' })
      .setOrigin(0, 0.5)
      .setDepth(DEPTH.hud);

    this.scoreText = this.add
      .text(98, 28, '', { fontFamily: GAME.MONO, fontSize: '13px', color: '#dbe7ff' })
      .setOrigin(0, 0.5)
      .setDepth(DEPTH.hud);

    this.phasePill = this.add
      .text(224, 28, 'PHASE: CYAN', {
        fontFamily: GAME.MONO,
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#083344',
        backgroundColor: '#22d3ee',
        padding: { x: 8, y: 4 },
      })
      .setOrigin(0, 0.5)
      .setDepth(DEPTH.hud);

    this.dashPill = this.add
      .text(334, 28, 'DASH ●', {
        fontFamily: GAME.MONO,
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#064e3b',
        backgroundColor: '#34d399',
        padding: { x: 7, y: 4 },
      })
      .setOrigin(0, 0.5)
      .setDepth(DEPTH.hud);

    // Center: Level name + Speedrun timer
    this.add
      .text(GAME.WIDTH / 2 + 30, 14, level?.name ?? '', {
        fontFamily: GAME.FONT,
        fontSize: '15px',
        fontStyle: 'bold',
        color: '#ffffff',
      })
      .setOrigin(0.5, 0)
      .setDepth(DEPTH.hud)
      .setShadow(0, 2, '#00000088', 3);

    this.timerText = this.add
      .text(GAME.WIDTH / 2 + 30, 35, formatTimeMs(gameState.levelElapsedMs), {
        fontFamily: GAME.MONO,
        fontSize: '12px',
        color: '#93c5fd',
      })
      .setOrigin(0.5, 0)
      .setDepth(DEPTH.hud);

    // Keys badge (only visible when level has cipher keys)
    this.keysPill = this.add
      .text(GAME.WIDTH - 285, 28, '', {
        fontFamily: GAME.MONO,
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#fef08a',
        backgroundColor: '#451a03cc',
        padding: { x: 7, y: 4 },
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.hud)
      .setVisible((data.keysRequired ?? 0) > 0);

    // AI Status badge
    this.aiPill = this.add
      .text(GAME.WIDTH - 180, 28, 'AI: READY [H]', {
        fontFamily: GAME.MONO,
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#bae6fd',
        backgroundColor: '#0f2744cc',
        padding: { x: 7, y: 4 },
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.hud);

    // Right: Lives + Pause button
    this.livesText = this.add
      .text(GAME.WIDTH - 54, 28, '', { fontFamily: GAME.FONT, fontSize: '19px', color: '#fb7185' })
      .setOrigin(1, 0.5)
      .setDepth(DEPTH.hud);

    this.add
      .text(GAME.WIDTH - 22, 28, '❚❚', {
        fontFamily: GAME.MONO,
        fontSize: '16px',
        color: '#ffffff',
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.hud)
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', () => this.pauseGame());

    // Bottom mini controls bar
    this.add
      .text(
        GAME.WIDTH / 2,
        GAME.HEIGHT - 12,
        'SHIFT/E phase shift   ·   X signal dash   ·   H ai hint   ·   M mute   ·   R restart   ·   ~ tune',
        {
          fontFamily: GAME.MONO,
          fontSize: '11px',
          color: '#cbd5e1',
          backgroundColor: '#07101f88',
          padding: { x: 10, y: 3 },
        },
      )
      .setOrigin(0.5, 1)
      .setDepth(DEPTH.hud);

    // Floating toast notification
    this.toast = this.add
      .text(GAME.WIDTH / 2, GAME.HEIGHT - 56, '', {
        fontFamily: GAME.FONT,
        fontSize: '15px',
        color: '#ffffff',
        backgroundColor: '#0b1220e0',
        padding: { x: 14, y: 8 },
        align: 'center',
        wordWrap: { width: 680 },
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.hud)
      .setAlpha(0);

    // Subtle toggleable CRT scanlines overlay (respects AssistSettings.scanlines)
    if (this.textures.exists(TEX.scanlines)) {
      this.scanlineOverlay = this.add
        .tileSprite(0, 0, GAME.WIDTH, GAME.HEIGHT, TEX.scanlines)
        .setOrigin(0)
        .setScrollFactor(0)
        .setDepth(DEPTH.hud - 2)
        .setAlpha(0.18)
        .setVisible(assist.scanlines);
    }

    this.refreshStats();
    this.updatePhase('cyan');
    this.updateKeys(
      0,
      data.keysRequired ?? 0,
      data.letters,
      data.letters?.map(() => false),
    );

    this.unsubscribers.push(
      bus.on('coins:changed', () => this.refreshStats()),
      bus.on('score:changed', () => this.refreshStats()),
      bus.on('lives:changed', () => this.refreshStats()),
      bus.on('phase:changed', ({ phase }) => this.updatePhase(phase)),
      bus.on('dash:changed', ({ ready }) => this.updateDash(ready)),
      bus.on('keys:changed', ({ collected, required, letters, collectedMask }) =>
        this.updateKeys(collected, required, letters, collectedMask),
      ),
      bus.on('timer:tick', ({ elapsedMs }) => this.timerText.setText(formatTimeMs(elapsedMs))),
      bus.on('ai:status', ({ status }) => this.updateAiStatus(status)),
      bus.on('toast', ({ text }) => {
        if (text) this.showToast(text);
      }),
    );

    if (level?.hint) {
      this.time.delayedCall(380, () => this.showToast(level.hint ?? ''));
    }

    if (typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches) {
      this.touch = new TouchControls(this);
    }

    this.events.once('shutdown', () => {
      this.unsubscribers.forEach((off) => off());
      this.unsubscribers = [];
      this.touch?.destroy();
      this.touch = undefined;
    });
  }

  private refreshStats(): void {
    this.coinsText.setText(`${gameState.coins}`);
    this.scoreText.setText(`PTS ${gameState.score}`);
    const filled = '♥'.repeat(gameState.lives);
    const empty = '♡'.repeat(Math.max(0, 3 - gameState.lives));
    this.livesText.setText(filled + empty);
  }

  private updatePhase(phase: SignalPhase): void {
    if (phase === 'cyan') {
      this.phasePill
        .setText('PHASE: CYAN')
        .setColor('#083344')
        .setBackgroundColor('#22d3ee');
    } else {
      this.phasePill
        .setText('PHASE: AMBER')
        .setColor('#451a03')
        .setBackgroundColor('#fbbf24');
    }
  }

  private updateDash(ready: boolean): void {
    if (ready) {
      this.dashPill.setText('DASH ●').setColor('#064e3b').setBackgroundColor('#34d399');
    } else {
      this.dashPill.setText('DASH ○').setColor('#94a3b8').setBackgroundColor('#1e293b');
    }
  }

  override update(): void {
    if (this.scanlineOverlay) {
      this.scanlineOverlay.setVisible(assist.scanlines);
    }
  }

  private updateKeys(
    collected: number,
    required: number,
    letters?: string[],
    mask?: boolean[],
  ): void {
    if (required <= 0) {
      this.keysPill.setVisible(false);
      return;
    }
    this.keysPill.setVisible(true);
    if (letters && letters.length > 0) {
      const display = letters
        .map((ch, i) => (mask?.[i] ? ch : '·'))
        .join(' ');
      this.keysPill.setText(`[ ${display} ]`);
    } else {
      this.keysPill.setText(`KEY ${collected}/${required}`);
    }
    if (collected >= required) {
      this.keysPill.setColor('#064e3b').setBackgroundColor('#34d399');
    } else {
      this.keysPill.setColor('#fef08a').setBackgroundColor('#312e81cc');
    }
  }

  private updateAiStatus(status: AiStatus): void {
    switch (status) {
      case 'live':
        this.aiPill.setText('AI: LIVE [H]').setColor('#052e16').setBackgroundColor('#4ade80');
        break;
      case 'thinking':
        this.aiPill.setText('AI: SYNC...').setColor('#451a03').setBackgroundColor('#fde047');
        break;
      case 'offline':
        this.aiPill.setText('AI: FALLBACK [H]').setColor('#fef3c7').setBackgroundColor('#92400e');
        break;
      default:
        this.aiPill.setText('AI: READY [H]').setColor('#bae6fd').setBackgroundColor('#0f2744cc');
    }
  }

  private showToast(text: string): void {
    this.tweens.killTweensOf(this.toast);
    this.toast.setText(text).setAlpha(0);

    this.tweens.add({
      targets: this.toast,
      alpha: 1,
      duration: 180,
      onComplete: () => {
        this.time.delayedCall(4500, () => {
          this.tweens.add({ targets: this.toast, alpha: 0, duration: 380 });
        });
      },
    });
  }

  private pauseGame(): void {
    if (this.scene.isPaused(SCENES.GAME)) return;
    this.scene.pause(SCENES.GAME);
    this.scene.launch(SCENES.PAUSE, { levelId: this.levelId });
  }
}
