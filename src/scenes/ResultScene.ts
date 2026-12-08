import Phaser from 'phaser';
import { DEPTH, GAME, SCENES } from '@/config/game';
import { bus } from '@/core/EventBus';
import { TEX } from '@/core/textures';
import { getLevel, nextLevel } from '@/levels/worlds';
import { audio } from '@/systems/AudioManager';
import { gameState } from '@/systems/GameState';
import { save } from '@/systems/SaveManager';
import { Button } from '@/ui/Button';
import { formatTimeMs } from '@/utils/phase';
import type { RankGrade, RunResult } from '@/types';

const RANK_COLORS: Record<RankGrade, string> = {
  S: '#fde047',
  A: '#34d399',
  B: '#38bdf8',
  C: '#cbd5e1',
};

/** End-of-level / game-over screen with Speedrun Time, Rank Medal, and AI provenance badge. */
export class ResultScene extends Phaser.Scene {
  private result!: RunResult;

  constructor() {
    super(SCENES.RESULT);
  }

  create(data: RunResult): void {
    this.result = data;
    const complete = data.outcome === 'complete';
    const level = getLevel(data.levelId);
    const next = data.aiGenerated ? undefined : nextLevel(data.levelId);
    const best = save.bestFor(data.levelId);

    this.add
      .rectangle(0, 0, GAME.WIDTH, GAME.HEIGHT, complete ? 0x241b4d : 0x3b1847, 0.95)
      .setOrigin(0)
      .setDepth(DEPTH.background);

    if (complete && this.textures.exists(TEX.confetti)) {
      const confetti = this.add.particles(GAME.WIDTH / 2, 70, TEX.confetti, {
        x: { min: -340, max: 340 },
        speedY: { min: 60, max: 180 },
        speedX: { min: -60, max: 60 },
        lifespan: 2400,
        rotate: { min: -180, max: 180 },
        scale: { start: 1.1, end: 0.4 },
        tint: [0xff6b9d, 0xffd43b, 0x38d9a9, 0x74c0fc, 0xff922b],
        quantity: 2,
        frequency: 110,
      });
      confetti.setDepth(DEPTH.overlay - 1);
    }

    this.add
      .text(GAME.WIDTH / 2, 84, complete ? '★  TRACK COMPLETE!  ★' : 'TAPE TANGLED!', {
        fontFamily: GAME.FONT,
        fontSize: '48px',
        fontStyle: 'bold',
        color: complete ? '#ffe066' : '#ff8787',
        stroke: '#181136',
        strokeThickness: 9,
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.overlay);

    const subtitle = data.aiGenerated
      ? `${level?.name ?? data.levelId}  ·  ${data.aiSource === 'live' ? 'AI FORGE (LIVE LLM)' : 'AI FORGE (OFFLINE FALLBACK)'}`
      : (level?.name ?? data.levelId);

    this.add
      .text(GAME.WIDTH / 2, 138, subtitle, {
        fontFamily: GAME.MONO,
        fontSize: '15px',
        color: '#bae6fd',
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.overlay);

    if (complete && data.rank) {
      this.add
        .text(GAME.WIDTH / 2 + 230, 232, data.rank, {
          fontFamily: GAME.FONT,
          fontSize: '84px',
          fontStyle: 'bold',
          color: RANK_COLORS[data.rank],
          stroke: '#08121f',
          strokeThickness: 10,
        })
        .setOrigin(0.5)
        .setDepth(DEPTH.overlay);

      this.add
        .text(GAME.WIDTH / 2 + 230, 286, 'RANK MEDAL', {
          fontFamily: GAME.MONO,
          fontSize: '11px',
          color: '#cbd5e1',
        })
        .setOrigin(0.5)
        .setDepth(DEPTH.overlay);
    }

    const timeLabel = data.timeMs !== undefined ? formatTimeMs(data.timeMs) : '--:--.-';
    const lines = complete
      ? [
          `Clear Time        ${timeLabel}`,
          `Deaths            ${data.deaths ?? 0}`,
          `Coins / Shards    ${data.coins}`,
          `Total Score       ${data.score}`,
          `Lives Remaining   ${data.lives}`,
        ]
      : [
          `Time Elapsed      ${timeLabel}`,
          `Coins / Shards    ${data.coins}`,
          `Score             ${data.score}`,
        ];

    this.add
      .text(GAME.WIDTH / 2 - (complete && data.rank ? 50 : 0), 178, lines.join('\n'), {
        fontFamily: GAME.MONO,
        fontSize: '16px',
        color: '#dbe7ff',
        align: 'left',
        lineSpacing: 7,
      })
      .setOrigin(0.5, 0)
      .setDepth(DEPTH.overlay);

    if (complete && best) {
      const bestTimeStr = best.bestTimeMs !== undefined ? `  ·  best ${formatTimeMs(best.bestTimeMs)}` : '';
      this.add
        .text(
          GAME.WIDTH / 2,
          328,
          `personal best: ${best.coins} coins  ·  ${best.score} pts${bestTimeStr}`,
          {
            fontFamily: GAME.MONO,
            fontSize: '12px',
            color: '#94a3b8',
          },
        )
        .setOrigin(0.5)
        .setDepth(DEPTH.overlay);
    }

    if (complete && next) {
      new Button(this, GAME.WIDTH / 2, 392, `Next: ${next.name}`, {
        primary: true,
        width: 270,
        onClick: () => this.startNext(next.id),
      });
      new Button(this, GAME.WIDTH / 2, 452, 'Retry this level', {
        width: 270,
        onClick: () => this.retry(),
      });
    } else {
      new Button(this, GAME.WIDTH / 2, 392, complete ? 'Back to level select' : 'Try again', {
        primary: !complete,
        width: 270,
        onClick: () => (complete ? this.toSelect() : this.retry()),
      });
      new Button(this, GAME.WIDTH / 2, 452, 'Level select', {
        width: 270,
        onClick: () => this.toSelect(),
      });
    }

    this.add
      .text(
        GAME.WIDTH / 2,
        GAME.HEIGHT - 24,
        complete && next
          ? 'ENTER  next      R  retry      ESC  level select'
          : 'ENTER / ESC  level select      R  retry',
        { fontFamily: GAME.MONO, fontSize: '12px', color: '#c9d6e8' },
      )
      .setOrigin(0.5)
      .setDepth(DEPTH.overlay);

    this.input.keyboard?.on('keydown-ENTER', () => {
      if (complete && next) this.startNext(next.id);
      else this.toSelect();
    });
    this.input.keyboard?.on('keydown-ESC', () => this.toSelect());
    this.input.keyboard?.on('keydown-R', () => this.retry());
  }

  private startNext(levelId: string): void {
    audio.playUiClick();
    gameState.startLevel(levelId, true);
    this.scene.start(SCENES.GAME, { levelId });
  }

  private retry(): void {
    audio.playUiClick();
    gameState.startRun(this.result.levelId);
    this.scene.start(SCENES.GAME, { levelId: this.result.levelId });
  }

  private toSelect(): void {
    audio.playUiClick();
    bus.emit('toast', { text: '' });
    gameState.reset();
    this.scene.start(SCENES.LEVEL_SELECT);
  }
}
