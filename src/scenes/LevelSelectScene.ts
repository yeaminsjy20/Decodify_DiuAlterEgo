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
  S: '#fde047',
  A: '#34d399',
  B: '#38bdf8',
  C: '#cbd5e1',
};

const PRESET_ORDER: ForgePreset[] = ['phase', 'dash', 'vertical'];
const PRESET_LABELS: Record<ForgePreset, string> = {
  phase: 'PHASE LAB',
  dash: 'DASH GAUNTLET',
  vertical: 'FIREWALL VAULT',
};

/**
 * Multi-world Level Select + interactive AI Cipher Forge launcher.
 *
 * Preserves `U` judge shortcut to unlock every level across all worlds immediately,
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

    const theme = resolveTheme('cyber');
    createBackground(this, theme, GAME.WIDTH);

    this.add
      .text(GAME.WIDTH / 2, 36, 'Choose a Level', {
        fontFamily: GAME.FONT,
        fontSize: '36px',
        fontStyle: 'bold',
        color: '#ffffff',
        stroke: '#083344',
        strokeThickness: 8,
      })
      .setOrigin(0.5);

    this.add
      .text(GAME.WIDTH / 2, 68, 'Beat stages to unlock World 2 · Press U to unlock all (Judge Shortcut)', {
        fontFamily: GAME.MONO,
        fontSize: '12px',
        color: '#bae6fd',
      })
      .setOrigin(0.5);

    // Render worlds in compact rows that fit cleanly in 960x540
    const rowTops = [102, 266];
    WORLDS.forEach((world, worldIndex) => {
      const topY = rowTops[worldIndex] ?? 102 + worldIndex * 164;
      this.add
        .text(GAME.WIDTH / 2, topY, `— ${world.name.toUpperCase()} —`, {
          fontFamily: GAME.MONO,
          fontSize: '12px',
          fontStyle: 'bold',
          color: worldIndex === 0 ? '#fde68a' : '#67e8f9',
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
        '← → select  ·  ENTER play  ·  1-6 quick play  ·  G ai forge  ·  TAB preset  ·  U unlock all  ·  ESC back',
        { fontFamily: GAME.MONO, fontSize: '11px', color: '#cbd5e1' },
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
    const width = count > 2 ? 204 : 240;
    const height = 118;
    const gap = count > 2 ? 18 : 28;
    const total = count * width + (count - 1) * gap;
    const x = GAME.WIDTH / 2 - total / 2 + width / 2 + localIndex * (width + gap);

    const levelTheme = resolveTheme(level.theme);

    const frame = this.add.rectangle(0, 0, width, height, 0x0f1c2e, 0.94).setOrigin(0.5);
    frame.setStrokeStyle(2, 0xffffff, 0.2);

    const accentBar = this.add
      .rectangle(0, -height / 2 + 3, width - 4, 5, levelTheme.accent, unlocked ? 0.95 : 0.25)
      .setOrigin(0.5);

    const number = this.add
      .text(-width / 2 + 12, -height / 2 + 13, level.id, {
        fontFamily: GAME.MONO,
        fontSize: '12px',
        color: '#94a3b8',
      })
      .setOrigin(0, 0);

    const best = save.bestFor(level.id);
    const rankLabel = best?.rank
      ? this.add
          .text(width / 2 - 12, -height / 2 + 11, `RANK ${best.rank}`, {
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
        color: unlocked ? '#ffffff' : '#64748b',
        align: 'center',
        wordWrap: { width: width - 20 },
      })
      .setOrigin(0.5);

    const bestLine = best
      ? best.bestTimeMs !== undefined
        ? `${formatTimeMs(best.bestTimeMs)} · ${best.score} pts`
        : `${best.coins} coins · ${best.score} pts`
      : 'not cleared yet';

    const stats = this.add
      .text(0, 18, bestLine, {
        fontFamily: GAME.MONO,
        fontSize: '11px',
        color: '#9fb4cc',
        align: 'center',
      })
      .setOrigin(0.5);

    const badge = this.add
      .text(0, height / 2 - 18, unlocked ? 'PLAY' : 'LOCKED', {
        fontFamily: GAME.MONO,
        fontSize: '12px',
        fontStyle: 'bold',
        color: unlocked ? '#34d399' : '#f87171',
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
      .rectangle(GAME.WIDTH / 2, barY, 840, 56, 0x0c2138, 0.94)
      .setOrigin(0.5);
    bg.setStrokeStyle(2, 0x22d3ee, 0.7);

    this.add
      .text(GAME.WIDTH / 2 - 400, barY - 12, 'AI CIPHER FORGE  (+15% AI BONUS)', {
        fontFamily: GAME.MONO,
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#67e8f9',
      })
      .setOrigin(0, 0.5);

    this.forgeStatusText = this.add
      .text(
        GAME.WIDTH / 2 - 400,
        barY + 10,
        'Generates schema-validated playable stage via /v1 LLM (or seeded algorithmic fallback offline)',
        {
          fontFamily: GAME.FONT,
          fontSize: '12px',
          color: '#cbd5e1',
        },
      )
      .setOrigin(0, 0.5);

    // Preset toggle pill
    const presetBtn = this.add
      .rectangle(GAME.WIDTH / 2 + 190, barY, 134, 34, 0x16324f, 1)
      .setOrigin(0.5)
      .setStrokeStyle(1.5, 0x38bdf8, 0.8)
      .setInteractive({ useHandCursor: true });

    this.forgePresetText = this.add
      .text(GAME.WIDTH / 2 + 190, barY, PRESET_LABELS[this.currentPreset()], {
        fontFamily: GAME.MONO,
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#e0f2fe',
      })
      .setOrigin(0.5);

    presetBtn.on('pointerdown', () => this.cycleForgePreset());

    // Launch Forge button
    const forgeBtn = this.add
      .rectangle(GAME.WIDTH / 2 + 340, barY, 138, 34, 0x0891b2, 1)
      .setOrigin(0.5)
      .setStrokeStyle(1.5, 0x67e8f9, 1)
      .setInteractive({ useHandCursor: true });

    this.add
      .text(GAME.WIDTH / 2 + 340, barY, 'FORGE [G]', {
        fontFamily: GAME.MONO,
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#ffffff',
      })
      .setOrigin(0.5);

    forgeBtn.on('pointerover', () => forgeBtn.setFillStyle(0x06b6d4));
    forgeBtn.on('pointerout', () => forgeBtn.setFillStyle(0x0891b2));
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
      .setText(`Forging ${PRESET_LABELS[preset]} (seed #${seed}) via AI gateway...`)
      .setColor('#fde047');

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
      card.frame.setStrokeStyle(active ? 3 : 2, active ? 0xfde047 : 0xffffff, active ? 0.95 : 0.2);
      card.frame.setFillStyle(active ? 0x172b45 : 0x0f1c2e, 0.95);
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
