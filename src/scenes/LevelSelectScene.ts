import Phaser from 'phaser';
import { forgeAiLevel, type ForgePreset } from '@/ai/cipherForge';
import { GAME, SCENES } from '@/config/game';
import { resolveTheme } from '@/config/theme';
import { createBackground } from '@/core/background';
import { WORLDS, registerLevel, type World } from '@/levels/worlds';
import { audio } from '@/systems/AudioManager';
import { gameState } from '@/systems/GameState';
import { save } from '@/systems/SaveManager';
import { formatTimeMs } from '@/utils/phase';
import type { LevelDef, RankGrade } from '@/types';

interface Card {
  level: LevelDef;
  container: Phaser.GameObjects.Container;
  frame: Phaser.GameObjects.Rectangle;
  locked: boolean;
}

const RANK_COLORS: Record<RankGrade, string> = {
  S: '#ffd43b',
  A: '#63e6be',
  B: '#74c0fc',
  C: '#dee2e6',
};

const PRESET_ORDER: ForgePreset[] = ['phase', 'dash', 'vertical'];
const PRESET_LABELS: Record<ForgePreset, string> = {
  phase: '♪ MELODY FLIP',
  dash: '★ BOOGIE DASH',
  vertical: '♫ JUKEBOX JAM',
};

/**
 * Mixtape Track Select + interactive AI Mixtape Stage Forge!
 *
 * Preserves `U` judge shortcut to unlock every track immediately,
 * and `ENTER` starting level 1-1 by default.
 */
export class LevelSelectScene extends Phaser.Scene {
  private cards: Card[] = [];
  private selected = 0;
  private forgePresetIndex = 0;
  private forging = false;
  private forgeStatusText!: Phaser.GameObjects.Text;
  private forgePresetText!: Phaser.GameObjects.Text;

  constructor() {
    super(SCENES.LEVEL_SELECT);
  }

  create(): void {
    this.cards = [];
    this.forging = false;

    const theme = resolveTheme('aurora');
    createBackground(this, theme, GAME.WIDTH);

    this.add
      .text(GAME.WIDTH / 2, 34, '♪  Pick a Mixtape Track  ♫', {
        fontFamily: GAME.FONT,
        fontSize: '36px',
        fontStyle: 'bold',
        color: '#fff9db',
        stroke: '#241b4d',
        strokeThickness: 8,
      })
      .setOrigin(0.5);

    this.add
      .text(
        GAME.WIDTH / 2,
        68,
        'Clear tracks to unlock Side 2  ·  Press U to unlock all tracks (Judge Shortcut)',
        {
          fontFamily: GAME.MONO,
          fontSize: '12px',
          color: '#ffe066',
        },
      )
      .setOrigin(0.5);

    const rowTops = [102, 266];
    WORLDS.forEach((world, worldIndex) => {
      const topY = rowTops[worldIndex] ?? 102 + worldIndex * 164;
      this.add
        .text(GAME.WIDTH / 2, topY, `★  ${world.name.toUpperCase()}  ★`, {
          fontFamily: GAME.MONO,
          fontSize: '12px',
          fontStyle: 'bold',
          color: worldIndex === 0 ? '#63e6be' : '#ffdeeb',
        })
        .setOrigin(0.5);

      world.levels.forEach((level, localIndex) => {
        this.createCard(world, level, localIndex, topY + 74);
      });
    });

    this.createCipherForgeBar();

    this.add
      .text(
        GAME.WIDTH / 2,
        GAME.HEIGHT - 16,
        '← → select  ·  ENTER play  ·  1-6 quick play  ·  G ai mixtape  ·  TAB style  ·  U unlock all  ·  ESC title',
        { fontFamily: GAME.MONO, fontSize: '11px', color: '#f3d9fa' },
      )
      .setOrigin(0.5);

    this.select(0);

    this.input.keyboard?.on('keydown-LEFT', () => this.move(-1));
    this.input.keyboard?.on('keydown-RIGHT', () => this.move(1));
    this.input.keyboard?.on('keydown-UP', () => this.move(-2));
    this.input.keyboard?.on('keydown-DOWN', () => this.move(2));
    this.input.keyboard?.on('keydown-ENTER', () => this.startSelected());
    this.input.keyboard?.on('keydown-SPACE', () => this.startSelected());
    this.input.keyboard?.on('keydown-G', () => void this.launchCipherForge());
    this.input.keyboard?.on('keydown-TAB', (e: KeyboardEvent) => {
      e.preventDefault();
      this.cycleForgePreset();
    });
    this.input.keyboard?.on('keydown-U', () => {
      audio.playKeyUnlock();
      save.unlockAll(WORLDS.flatMap((w) => w.levels.map((l) => l.id)));
      this.scene.restart();
    });
    this.input.keyboard?.on('keydown-ESC', () => this.scene.start(SCENES.TITLE));
    this.input.keyboard?.on('keydown', (event: KeyboardEvent) => {
      const match = /^Digit([1-9])$/.exec(event.code);
      if (!match) return;
      const index = Number(match[1]) - 1;
      if (index < this.cards.length) {
        this.select(index);
        this.startSelected();
      }
    });
  }

  private createCard(world: World, level: LevelDef, localIndex: number, y: number): void {
    const unlocked = save.isUnlocked(level.id);
    const count = world.levels.length;
    const width = count > 2 ? 204 : 244;
    const height = 118;
    const gap = count > 2 ? 18 : 28;
    const total = count * width + (count - 1) * gap;
    const x = GAME.WIDTH / 2 - total / 2 + width / 2 + localIndex * (width + gap);

    const levelTheme = resolveTheme(level.theme);

    // Sticker-pop cassette card
    const frame = this.add.rectangle(0, 0, width, height, 0x241b4d, 0.94).setOrigin(0.5);
    frame.setStrokeStyle(2.5, 0xffffff, 0.35);

    const accentBar = this.add
      .rectangle(0, -height / 2 + 4, width - 6, 6, levelTheme.accent, unlocked ? 1 : 0.3)
      .setOrigin(0.5);

    const number = this.add
      .text(-width / 2 + 12, -height / 2 + 13, `TRK ${level.id}`, {
        fontFamily: GAME.MONO,
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#fcc2d7',
      })
      .setOrigin(0, 0);

    const best = save.bestFor(level.id);
    const rankLabel = best?.rank
      ? this.add
          .text(width / 2 - 12, -height / 2 + 12, `★ ${best.rank}`, {
            fontFamily: GAME.MONO,
            fontSize: '12px',
            fontStyle: 'bold',
            color: RANK_COLORS[best.rank],
          })
          .setOrigin(1, 0)
      : this.add.text(0, 0, '').setVisible(false);

    const name = this.add
      .text(0, -10, level.name, {
        fontFamily: GAME.FONT,
        fontSize: count > 2 ? '18px' : '20px',
        fontStyle: 'bold',
        color: unlocked ? '#fff9db' : '#868e96',
        align: 'center',
        wordWrap: { width: width - 20 },
      })
      .setOrigin(0.5);

    const bestLine = best
      ? best.bestTimeMs !== undefined
        ? `${formatTimeMs(best.bestTimeMs)} · ${best.score} pts`
        : `${best.coins} stars · ${best.score} pts`
      : 'unplayed tape';

    const stats = this.add
      .text(0, 18, bestLine, {
        fontFamily: GAME.MONO,
        fontSize: '11px',
        color: '#d0bfff',
        align: 'center',
      })
      .setOrigin(0.5);

    const badge = this.add
      .text(0, height / 2 - 18, unlocked ? '▶ PLAY' : '🔒 LOCKED', {
        fontFamily: GAME.MONO,
        fontSize: '12px',
        fontStyle: 'bold',
        color: unlocked ? '#63e6be' : '#ff8787',
      })
      .setOrigin(0.5);

    const container = this.add.container(x, y, [
      frame,
      accentBar,
      number,
      rankLabel,
      name,
      stats,
      badge,
    ]);
    container.setSize(width, height);
    container.setInteractive({ useHandCursor: true });

    const cardIndex = this.cards.length;
    container.on('pointerover', () => this.select(cardIndex));
    container.on('pointerdown', () => {
      this.select(cardIndex);
      this.startSelected();
    });

    this.cards.push({ level, container, frame, locked: !unlocked });
  }

  private createCipherForgeBar(): void {
    const barY = 468;
    const bg = this.add
      .rectangle(GAME.WIDTH / 2, barY, 850, 56, 0x241b4d, 0.95)
      .setOrigin(0.5);
    bg.setStrokeStyle(2.5, 0xffd43b, 0.9);

    this.add
      .text(GAME.WIDTH / 2 - 406, barY - 11, '♫  AI MIXTAPE STAGE FORGE  (+15% AI BONUS)', {
        fontFamily: GAME.MONO,
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#ffe066',
      })
      .setOrigin(0, 0.5);

    this.forgeStatusText = this.add
      .text(
        GAME.WIDTH / 2 - 406,
        barY + 11,
        'Composes a validated bonus track via /v1 AI (or instant offline remix generator!)',
        {
          fontFamily: GAME.FONT,
          fontSize: '12px',
          color: '#f3d9fa',
        },
      )
      .setOrigin(0, 0.5);

    const presetBtn = this.add
      .rectangle(GAME.WIDTH / 2 + 186, barY, 142, 34, 0x5f3dc4, 1)
      .setOrigin(0.5)
      .setStrokeStyle(2, 0xffffff, 0.85)
      .setInteractive({ useHandCursor: true });

    this.forgePresetText = this.add
      .text(GAME.WIDTH / 2 + 186, barY, PRESET_LABELS[this.currentPreset()], {
        fontFamily: GAME.MONO,
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#fff9db',
      })
      .setOrigin(0.5);

    presetBtn.on('pointerdown', () => this.cycleForgePreset());

    const forgeBtn = this.add
      .rectangle(GAME.WIDTH / 2 + 340, barY, 138, 34, 0xff4d6d, 1)
      .setOrigin(0.5)
      .setStrokeStyle(2, 0xffe066, 1)
      .setInteractive({ useHandCursor: true });

    this.add
      .text(GAME.WIDTH / 2 + 340, barY, 'REMIX [G]', {
        fontFamily: GAME.MONO,
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#ffffff',
      })
      .setOrigin(0.5);

    forgeBtn.on('pointerover', () => forgeBtn.setFillStyle(0xff6b9d));
    forgeBtn.on('pointerout', () => forgeBtn.setFillStyle(0xff4d6d));
    forgeBtn.on('pointerdown', () => void this.launchCipherForge());
  }

  private currentPreset(): ForgePreset {
    return PRESET_ORDER[this.forgePresetIndex % PRESET_ORDER.length];
  }

  private cycleForgePreset(): void {
    audio.playUiClick();
    this.forgePresetIndex = (this.forgePresetIndex + 1) % PRESET_ORDER.length;
    this.forgePresetText.setText(PRESET_LABELS[this.currentPreset()]);
  }

  private async launchCipherForge(): Promise<void> {
    if (this.forging) return;
    this.forging = true;
    audio.playUiClick();

    const preset = this.currentPreset();
    const seed = Math.floor(100 + Math.random() * 899);
    this.forgeStatusText
      .setText(`Composing ${PRESET_LABELS[preset]} (Tape #${seed}) via AI DJ...`)
      .setColor('#63e6be');

    const result = await forgeAiLevel(preset, seed);
    if (!this.scene.isActive()) return;

    registerLevel(result.level);
    gameState.startRun(result.level.id);
    gameState.lastAiSource = result.source;
    this.forging = false;

    this.scene.start(SCENES.GAME, { levelId: result.level.id });
  }

  private select(index: number): void {
    if (this.cards.length === 0) return;
    this.selected = ((index % this.cards.length) + this.cards.length) % this.cards.length;
    this.cards.forEach((card, i) => {
      const active = i === this.selected;
      card.frame.setStrokeStyle(
        active ? 3.5 : 2,
        active ? 0xffd43b : 0xffffff,
        active ? 1 : 0.3,
      );
      card.frame.setFillStyle(active ? 0x3b287a : 0x241b4d, 0.96);
    });
  }

  private move(delta: number): void {
    audio.playUiClick();
    this.select(this.selected + delta);
  }

  private startSelected(): void {
    const card = this.cards[this.selected];
    if (!card) return;

    if (card.locked) {
      audio.playHurt();
      this.cameras.main.shake(120, 0.004);
      return;
    }

    audio.playUiClick();
    gameState.startRun(card.level.id);
    gameState.lastAiSource = null;
    this.scene.start(SCENES.GAME, { levelId: card.level.id });
  }
}
