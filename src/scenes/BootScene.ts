import Phaser from 'phaser';
import { GAME, SCENES } from '@/config/game';
import { loadTuningOverrides } from '@/config/physics';
import { resolveTheme } from '@/config/theme';
import { registerAnimations } from '@/core/animations';
import { createBackground } from '@/core/background';
import { TEX, createGameTextures } from '@/core/textures';
import { PLAYER_SPEC } from '@/content/player';
import { audio } from '@/systems/AudioManager';
import { save } from '@/systems/SaveManager';

export class BootScene extends Phaser.Scene {
  constructor() {
    super(SCENES.BOOT);
  }

  create(): void {
    loadTuningOverrides();
    createGameTextures(this);
    this.scene.start(SCENES.PRELOAD);
  }
}

export class PreloadScene extends Phaser.Scene {
  constructor() {
    super(SCENES.PRELOAD);
  }

  preload(): void {
    // External assets can be preloaded here; Decodify generates crisp procedural art by default.
  }

  create(): void {
    registerAnimations(this, PLAYER_SPEC);
    this.scene.start(SCENES.TITLE);
  }
}

export class TitleScene extends Phaser.Scene {
  private resetArmed = false;
  private footer!: Phaser.GameObjects.Text;

  constructor() {
    super(SCENES.TITLE);
  }

  create(): void {
    const theme = resolveTheme('cyber');
    createBackground(this, theme, GAME.WIDTH);

    const centerX = GAME.WIDTH / 2;

    // Animated decorative phase blocks framing the title hero
    const leftBlock = this.add.image(centerX - 130, 304, TEX.tilePhaseA).setScale(1.3);
    const rightBlock = this.add.image(centerX + 130, 304, TEX.tilePhaseBGhost).setScale(1.3);
    let showCyan = true;
    this.time.addEvent({
      delay: 1300,
      loop: true,
      callback: () => {
        showCyan = !showCyan;
        leftBlock.setTexture(showCyan ? TEX.tilePhaseA : TEX.tilePhaseAGhost);
        rightBlock.setTexture(showCyan ? TEX.tilePhaseBGhost : TEX.tilePhaseB);
      },
    });

    // RGB cyber-glitch shadow layers behind the DECODIFY title logo
    const glitchCyan = this.add
      .text(centerX - 3, 134, 'DECODIFY', {
        fontFamily: GAME.FONT,
        fontSize: '76px',
        fontStyle: 'bold',
        color: '#22d3ee',
      })
      .setOrigin(0.5)
      .setAlpha(0);

    const glitchMagenta = this.add
      .text(centerX + 3, 134, 'DECODIFY', {
        fontFamily: GAME.FONT,
        fontSize: '76px',
        fontStyle: 'bold',
        color: '#f43f5e',
      })
      .setOrigin(0.5)
      .setAlpha(0);

    const mainTitle = this.add
      .text(centerX, 134, 'DECODIFY', {
        fontFamily: GAME.FONT,
        fontSize: '76px',
        fontStyle: 'bold',
        color: '#ffffff',
        stroke: '#083344',
        strokeThickness: 12,
      })
      .setOrigin(0.5)
      .setShadow(0, 6, '#22d3ee88', 18);

    this.time.addEvent({
      delay: 2400,
      loop: true,
      callback: () => {
        glitchCyan.setPosition(centerX - 5, 132).setAlpha(0.75);
        glitchMagenta.setPosition(centerX + 5, 136).setAlpha(0.75);
        mainTitle.setX(centerX + 2);
        this.time.delayedCall(90, () => {
          glitchCyan.setPosition(centerX + 4, 135).setAlpha(0.55);
          glitchMagenta.setPosition(centerX - 4, 133).setAlpha(0.55);
          mainTitle.setX(centerX - 1);
        });
        this.time.delayedCall(170, () => {
          glitchCyan.setAlpha(0);
          glitchMagenta.setAlpha(0);
          mainTitle.setX(centerX);
        });
      },
    });

    this.add
      .text(centerX, 202, 'SIGNAL-SHIFT PLATFORMER  ·  AI ORACLE + CIPHER FORGE', {
        fontFamily: GAME.MONO,
        fontSize: '14px',
        fontStyle: 'bold',
        color: '#67e8f9',
      })
      .setOrigin(0.5);

    const hero = this.add.sprite(centerX, 292, PLAYER_SPEC.texture, 0).setScale(3);
    hero.play('player-run');
    this.tweens.add({
      targets: hero,
      y: 276,
      duration: 420,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    const playPrompt = this.add
      .text(centerX, 386, 'Press ENTER or click to play', {
        fontFamily: GAME.FONT,
        fontSize: '24px',
        fontStyle: 'bold',
        color: '#fde047',
      })
      .setOrigin(0.5)
      .setShadow(0, 3, '#00000088', 6);

    this.tweens.add({
      targets: playPrompt,
      alpha: 0.55,
      duration: 680,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    this.add
      .text(
        centerX,
        438,
        'A/D move  ·  SPACE jump  ·  SHIFT/E phase shift  ·  X signal dash  ·  H ai hint  ·  M mute',
        {
          fontFamily: GAME.MONO,
          fontSize: '12px',
          color: '#cbd5e1',
        },
      )
      .setOrigin(0.5);

    this.footer = this.add
      .text(
        centerX,
        GAME.HEIGHT - 26,
        'Decodify 2.0  ·  6 Handcrafted Stages + AI Cipher Forge  ·  R twice resets save',
        {
          fontFamily: GAME.MONO,
          fontSize: '12px',
          color: '#94a3b8',
        },
      )
      .setOrigin(0.5);

    this.input.keyboard?.on('keydown-ENTER', () => this.play());
    this.input.keyboard?.on('keydown-SPACE', () => this.play());
    this.input.once('pointerdown', () => this.play());
    this.input.keyboard?.on('keydown-R', () => this.resetProgress());
  }

  private play(): void {
    audio.playUiClick();
    this.scene.start(SCENES.LEVEL_SELECT);
  }

  private resetProgress(): void {
    if (!this.resetArmed) {
      this.resetArmed = true;
      this.footer.setText('Press R again to erase saved progress').setColor('#fda4af');
      this.time.delayedCall(2500, () => {
        this.resetArmed = false;
        this.footer
          .setText('Decodify 2.0  ·  6 Handcrafted Stages + AI Cipher Forge  ·  R twice resets save')
          .setColor('#94a3b8');
      });
      return;
    }

    save.reset();
    this.resetArmed = false;
    this.footer.setText('Saved progress erased.').setColor('#6ee7b7');
  }
}
