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
    // Decodify generates all Cassette-Cat & Sticker-Pop Toybox art procedurally at runtime.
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
    const theme = resolveTheme('meadow');
    createBackground(this, theme, GAME.WIDTH);

    const centerX = GAME.WIDTH / 2;

    // Cheerful Sticker Card Backdrop behind Title Stage
    const stageCard = this.add
      .rectangle(centerX, 255, 680, 340, 0x241b4d, 0.22)
      .setOrigin(0.5);
    stageCard.setStrokeStyle(3, 0xffffff, 0.55);

    // Animated Side-A (♪) & Side-B (♫) musical blocks + spinning Gold Vinyls framing Pip!
    const leftBlock = this.add.image(centerX - 148, 296, TEX.tilePhaseA).setScale(1.45);
    const rightBlock = this.add.image(centerX + 148, 296, TEX.tilePhaseBGhost).setScale(1.45);
    const leftVinyl = this.add.image(centerX - 235, 276, TEX.shard).setScale(1.3);
    const rightVinyl = this.add.image(centerX + 235, 276, TEX.shard).setScale(1.3);

    this.tweens.add({
      targets: [leftVinyl, rightVinyl],
      angle: 360,
      duration: 4200,
      repeat: -1,
    });

    let showSideA = true;
    this.time.addEvent({
      delay: 1100,
      loop: true,
      callback: () => {
        showSideA = !showSideA;
        leftBlock.setTexture(showSideA ? TEX.tilePhaseA : TEX.tilePhaseAGhost);
        rightBlock.setTexture(showSideA ? TEX.tilePhaseBGhost : TEX.tilePhaseB);
      },
    });

    // Candy Drop-Shadow + Bouncy Sticker-Rimmed DECODIFY Title!
    const shadowTitle = this.add
      .text(centerX, 136, 'DECODIFY', {
        fontFamily: GAME.FONT,
        fontSize: '78px',
        fontStyle: 'bold',
        color: '#ff4d6d',
        stroke: '#241b4d',
        strokeThickness: 14,
      })
      .setOrigin(0.5);

    const mainTitle = this.add
      .text(centerX, 128, 'DECODIFY', {
        fontFamily: GAME.FONT,
        fontSize: '78px',
        fontStyle: 'bold',
        color: '#fff9db',
        stroke: '#241b4d',
        strokeThickness: 12,
      })
      .setOrigin(0.5)
      .setShadow(0, 5, '#ff6b9d88', 10);

    this.tweens.add({
      targets: [mainTitle, shadowTitle],
      scaleX: 1.03,
      scaleY: 0.97,
      duration: 650,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    this.add
      .text(centerX, 198, '♪  CASSETTE-CAT BEAT PLATFORMER  ·  AI DJ + MIXTAPE FORGE  ♫', {
        fontFamily: GAME.FONT,
        fontSize: '15px',
        fontStyle: 'bold',
        color: '#241b4d',
        backgroundColor: '#ffe066',
        padding: { x: 14, y: 5 },
      })
      .setOrigin(0.5);

    // Pip the Cassette-Cat dancing center stage!
    const hero = this.add.sprite(centerX, 292, PLAYER_SPEC.texture, 0).setScale(3.2);
    hero.play('player-run');
    this.tweens.add({
      targets: hero,
      y: 274,
      angle: { from: -4, to: 4 },
      duration: 400,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    const playPrompt = this.add
      .text(centerX, 386, '★  Press ENTER or Click to Jam!  ★', {
        fontFamily: GAME.FONT,
        fontSize: '24px',
        fontStyle: 'bold',
        color: '#fff9db',
        stroke: '#241b4d',
        strokeThickness: 6,
      })
      .setOrigin(0.5);

    this.tweens.add({
      targets: playPrompt,
      scale: 1.06,
      duration: 560,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    this.add
      .text(
        centerX,
        444,
        'A/D move  ·  SPACE jump  ·  SHIFT/E flip tape (♪/♫)  ·  X boogie dash  ·  H dj hint  ·  M mute',
        {
          fontFamily: GAME.MONO,
          fontSize: '12px',
          color: '#fff9db',
          backgroundColor: '#241b4dcc',
          padding: { x: 12, y: 5 },
        },
      )
      .setOrigin(0.5);

    this.footer = this.add
      .text(
        centerX,
        GAME.HEIGHT - 24,
        'Decodify Toybox Symphony  ·  6 Stages + AI Mixtape Forge  ·  R twice resets save',
        {
          fontFamily: GAME.MONO,
          fontSize: '12px',
          color: '#241b4d',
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
      this.footer
        .setText('Press R again to erase saved progress')
        .setColor('#c92a2a');
      this.time.delayedCall(2500, () => {
        this.resetArmed = false;
        this.footer
          .setText('Decodify Toybox Symphony  ·  6 Stages + AI Mixtape Forge  ·  R twice resets save')
          .setColor('#241b4d');
      });
      return;
    }

    save.reset();
    this.resetArmed = false;
    this.footer.setText('Saved progress erased! Fresh tape ready ♪').setColor('#087f5b');
  }
}
