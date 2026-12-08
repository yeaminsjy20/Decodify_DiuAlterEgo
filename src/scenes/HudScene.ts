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
 * Pixel-Art Heads-Up Display: coins, score, speedrun timer, Side-A/Side-B tape
 * badge, Boogie Dash badge, centered `[ D E C O D E ]` letter sub-banner,
 * pixel-art Heart sprites, AI DJ status pill, and crisp pixel toasts.
 */
export class HudScene extends Phaser.Scene {
  private coinsText!: Phaser.GameObjects.Text;
  private scoreText!: Phaser.GameObjects.Text;
  private timerText!: Phaser.GameObjects.Text;
  private phasePill!: Phaser.GameObjects.Text;
  private dashPill!: Phaser.GameObjects.Text;
  private keysPill!: Phaser.GameObjects.Text;
  private aiPill!: Phaser.GameObjects.Text;
  private heartSprites: Phaser.GameObjects.Image[] = [];
  private scanlineOverlay?: Phaser.GameObjects.TileSprite;
  private toast!: Phaser.GameObjects.Text;
  private touch?: TouchControls;
  private unsubscribers: Array<() => void> = [];
  private levelId = '';

  constructor() {
    super(SCENES.HUD);
  }

  create(data: HudData): void {
    this.levelId = data.levelId ?? gameState.currentLevelId;
    this.heartSprites = [];
    const level = getLevel(this.levelId);

    this.add
      .rectangle(0, 0, GAME.WIDTH, 56, 0x241b4d, 0.88)
      .setOrigin(0)
      .setScrollFactor(0)
      .setDepth(DEPTH.hud - 1);

    this.add
      .rectangle(0, 56, GAME.WIDTH, 3, 0xffd43b, 0.85)
      .setOrigin(0)
      .setScrollFactor(0)
      .setDepth(DEPTH.hud - 1);

    // Left cluster: Coin icon, count, score, Side pill, Boogie pill
    this.add.image(22, 28, TEX.coin).setScrollFactor(0).setDepth(DEPTH.hud);

    this.coinsText = this.add
      .text(38, 28, '', { fontFamily: GAME.FONT, fontSize: '14px', color: '#ffe066' })
      .setOrigin(0, 0.5)
      .setDepth(DEPTH.hud);

    this.scoreText = this.add
      .text(88, 28, '', { fontFamily: GAME.MONO, fontSize: '11px', color: '#f3d9fa' })
      .setOrigin(0, 0.5)
      .setDepth(DEPTH.hud);

    this.phasePill = this.add
      .text(204, 28, 'SIDE A', {
        fontFamily: GAME.MONO,
        fontSize: '10px',
        fontStyle: 'bold',
        color: '#083344',
        backgroundColor: '#63e6be',
        padding: { x: 6, y: 4 },
      })
      .setOrigin(0, 0.5)
      .setDepth(DEPTH.hud);

    this.dashPill = this.add
      .text(286, 28, 'DASH ON', {
        fontFamily: GAME.MONO,
        fontSize: '10px',
        fontStyle: 'bold',
        color: '#241b4d',
        backgroundColor: '#ffe066',
        padding: { x: 6, y: 4 },
      })
      .setOrigin(0, 0.5)
      .setDepth(DEPTH.hud);

    // Center: Track name + Speedrun timer
    this.add
      .text(GAME.WIDTH / 2 + 24, 13, (level?.name ?? '').toUpperCase(), {
        fontFamily: GAME.FONT,
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#fff9db',
      })
      .setOrigin(0.5, 0)
      .setDepth(DEPTH.hud)
      .setShadow(0, 2, '#120a2a', 0);

    this.timerText = this.add
      .text(GAME.WIDTH / 2 + 24, 34, formatTimeMs(gameState.levelElapsedMs), {
        fontFamily: GAME.MONO,
        fontSize: '11px',
        color: '#99e9f2',
      })
      .setOrigin(0.5, 0)
      .setDepth(DEPTH.hud);

    // Centered sub-banner below top HUD for `[ D E C O D E ]` Cipher Letters (zero overlap!)
    this.keysPill = this.add
      .text(GAME.WIDTH / 2 + 24, 74, '', {
        fontFamily: GAME.MONO,
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#ffe066',
        backgroundColor: '#241b4de8',
        padding: { x: 10, y: 4 },
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.hud)
      .setVisible((data.keysRequired ?? 0) > 0);

    // Right cluster: AI status pill + Pixel-Art Hearts + `[II]` Pause button
    this.aiPill = this.add
      .text(GAME.WIDTH - 190, 28, 'AI:READY [H]', {
        fontFamily: GAME.MONO,
        fontSize: '10px',
        fontStyle: 'bold',
        color: '#99e9f2',
        backgroundColor: '#3b287add',
        padding: { x: 6, y: 4 },
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.hud);

    for (let i = 0; i < 3; i++) {
      const heart = this.add
        .image(GAME.WIDTH - 104 + i * 22, 28, TEX.heartFull)
        .setScrollFactor(0)
        .setDepth(DEPTH.hud);
      this.heartSprites.push(heart);
    }

    this.add
      .text(GAME.WIDTH - 24, 28, 'II', {
        fontFamily: GAME.MONO,
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#fff9db',
        backgroundColor: '#5f3dc4',
        padding: { x: 5, y: 3 },
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.hud)
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', () => this.pauseGame());

    // Bottom pixel controls legend (mentions cursor floating tiles!)
    this.add
      .text(
        GAME.WIDTH / 2,
        GAME.HEIGHT - 10,
        'SHIFT flip tape · X dash · CLICK air: float tile · H ai hint · M mute · R retry',
        {
          fontFamily: GAME.MONO,
          fontSize: '9px',
          color: '#fff9db',
          backgroundColor: '#241b4dcc',
          padding: { x: 10, y: 3 },
        },
      )
      .setOrigin(0.5, 1)
      .setDepth(DEPTH.hud);

    this.toast = this.add
      .text(GAME.WIDTH / 2, GAME.HEIGHT - 54, '', {
        fontFamily: GAME.FONT,
        fontSize: '11px',
        color: '#fff9db',
        backgroundColor: '#241b4dee',
        padding: { x: 12, y: 8 },
        align: 'center',
        wordWrap: { width: 700 },
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.hud)
      .setAlpha(0);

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

  override update(): void {
    if (this.scanlineOverlay) {
      this.scanlineOverlay.setVisible(assist.scanlines);
    }
  }

  private refreshStats(): void {
    this.coinsText.setText(`${gameState.coins}`);
    this.scoreText.setText(`PTS ${gameState.score}`);
    this.heartSprites.forEach((heart, idx) => {
      heart.setTexture(idx < gameState.lives ? TEX.heartFull : TEX.heartEmpty);
    });
  }

  private updatePhase(phase: SignalPhase): void {
    if (phase === 'cyan') {
      this.phasePill.setText('SIDE A').setColor('#083344').setBackgroundColor('#63e6be');
    } else {
      this.phasePill.setText('SIDE B').setColor('#451a03').setBackgroundColor('#ff922b');
    }
  }

  private updateDash(ready: boolean): void {
    if (ready) {
      this.dashPill.setText('DASH ON').setColor('#241b4d').setBackgroundColor('#ffe066');
    } else {
      this.dashPill.setText('DASH ..').setColor('#adb5bd').setBackgroundColor('#343a40');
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
      const display = letters.map((ch, i) => (mask?.[i] ? ch : '_')).join(' ');
      this.keysPill.setText(`CIPHER [ ${display} ]`);
    } else {
      this.keysPill.setText(`KEYS ${collected}/${required}`);
    }
    if (collected >= required) {
      this.keysPill.setColor('#064e3b').setBackgroundColor('#63e6be');
    } else {
      this.keysPill.setColor('#ffe066').setBackgroundColor('#241b4de8');
    }
  }

  private updateAiStatus(status: AiStatus): void {
    switch (status) {
      case 'live':
        this.aiPill.setText('AI:LIVE [H]').setColor('#052e16').setBackgroundColor('#63e6be');
        break;
      case 'thinking':
        this.aiPill.setText('AI:SYNC...').setColor('#451a03').setBackgroundColor('#ffe066');
        break;
      case 'offline':
        this.aiPill.setText('AI:LOCAL [H]').setColor('#fff9db').setBackgroundColor('#b45309');
        break;
      default:
        this.aiPill.setText('AI:READY [H]').setColor('#99e9f2').setBackgroundColor('#3b287add');
    }
  }

  private showToast(text: string): void {
    this.tweens.killTweensOf(this.toast);
    // Strip any stray non-ASCII symbols so Silkscreen renders every glyph crisply
    const clean = text.replace(/[★♪♫]/g, '*');
    this.toast.setText(clean).setAlpha(0);

    this.tweens.add({
      targets: this.toast,
      alpha: 1,
      duration: 180,
      onComplete: () => {
        this.time.delayedCall(4400, () => {
          if (this.toast.active) {
            this.tweens.add({ targets: this.toast, alpha: 0, duration: 380 });
          }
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
