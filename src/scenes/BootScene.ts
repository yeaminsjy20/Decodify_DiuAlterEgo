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
import { FloatingDecorTiles, MENU_FLOATING_TILE_SLOTS } from '@/ui/FloatingDecorTiles';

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

    // Wait briefly (max 120ms) for bundled Silkscreen pixel font so Title renders pixel-crisp immediately
    const go = () => {
      if (this.scene.isActive()) this.scene.start(SCENES.TITLE);
    };
    if (typeof document !== 'undefined' && document.fonts?.ready) {
      let launched = false;
      const launchOnce = () => {
        if (launched) return;
        launched = true;
        go();
      };
      void document.fonts.ready.then(launchOnce);
      this.time.delayedCall(120, launchOnce);
    } else {
      go();
    }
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

    // Cursor-reactive floating pixel tiles framing the Title screen!
    new FloatingDecorTiles(this, MENU_FLOATING_TILE_SLOTS);

    const centerX = GAME.WIDTH / 2;

    const stageCard = this.add
      .rectangle(centerX, 256, 650, 344, 0x241b4d, 0.28)
      .setOrigin(0.5);
    stageCard.setStrokeStyle(3, 0xffffff, 0.65);

    // Animated Side-A & Side-B musical blocks + spinning Gold Vinyls framing Pip
    const leftBlock = this.add.image(centerX - 144, 296, TEX.tilePhaseA).setScale(1.45);
    const rightBlock = this.add.image(centerX + 144, 296, TEX.tilePhaseBGhost).setScale(1.45);
    const leftVinyl = this.add.image(centerX - 228, 276, TEX.shard).setScale(1.3);
    const rightVinyl = this.add.image(centerX + 228, 276, TEX.shard).setScale(1.3);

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

    // Pixel Candy Drop-Shadow + Bouncy Sticker-Rimmed DECODIFY Title!
    const shadowTitle = this.add
      .text(centerX, 134, 'DECODIFY', {
        fontFamily: GAME.FONT,
        fontSize: '60px',
        fontStyle: 'bold',
        color: '#ff4d6d',
        stroke: '#241b4d',
        strokeThickness: 12,
      })
      .setOrigin(0.5);

    const mainTitle = this.add
      .text(centerX, 126, 'DECODIFY', {
        fontFamily: GAME.FONT,
        fontSize: '60px',
        fontStyle: 'bold',
        color: '#fff9db',
        stroke: '#241b4d',
        strokeThickness: 10,
      })
      .setOrigin(0.5);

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
      .text(centerX, 198, '* CASSETTE-CAT PLATFORMER · AI DJ + MIXTAPE FORGE *', {
        fontFamily: GAME.FONT,
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#241b4d',
        backgroundColor: '#ffe066',
        padding: { x: 12, y: 5 },
      })
      .setOrigin(0.5);

    // Pip the Cassette-Cat dancing center stage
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
      .text(centerX, 386, '> PRESS ENTER OR CLICK TO JAM! <', {
        fontFamily: GAME.FONT,
        fontSize: '18px',
        fontStyle: 'bold',
        color: '#fff9db',
        stroke: '#241b4d',
        strokeThickness: 6,
      })
      .setOrigin(0.5);

    this.tweens.add({
      targets: playPrompt,
      scale: 1.05,
      duration: 560,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    this.add
      .text(
        centerX,
        444,
        'A/D MOVE · SPACE JUMP · SHIFT FLIP TAPE · X DASH · CLICK AIR: FLOAT TILE',
        {
          fontFamily: GAME.MONO,
          fontSize: '10px',
          color: '#fff9db',
          backgroundColor: '#241b4ddd',
          padding: { x: 10, y: 5 },
        },
      )
      .setOrigin(0.5);

    this.footer = this.add
      .text(
        centerX,
        GAME.HEIGHT - 22,
        'HOVER TILES WITH CURSOR! · 6 TRACKS + AI FORGE · R TWICE RESETS SAVE',
        {
          fontFamily: GAME.MONO,
          fontSize: '10px',
          color: '#241b4d',
        },
      )
      .setOrigin(0.5);

    stageCard.setInteractive({ useHandCursor: true }).on('pointerdown', () => this.play());
    playPrompt.setInteractive({ useHandCursor: true }).on('pointerdown', () => this.play());
    this.input.keyboard?.on('keydown-ENTER', () => this.play());
    this.input.keyboard?.on('keydown-SPACE', () => this.play());
    this.input.keyboard?.on('keydown-R', () => this.resetProgress());
  }

  private play(): void {
    audio.playUiClick();
    this.scene.start(SCENES.LEVEL_SELECT);
  }

  private resetProgress(): void {
    if (!this.resetArmed) {
      this.resetArmed = true;
      this.footer.setText('PRESS R AGAIN TO ERASE SAVED PROGRESS').setColor('#c92a2a');
      this.time.delayedCall(2500, () => {
        if (!this.footer.active) return;
        this.resetArmed = false;
        this.footer
          .setText('HOVER TILES WITH CURSOR! · 6 TRACKS + AI FORGE · R TWICE RESETS SAVE')
          .setColor('#241b4d');
      });
      return;
    }

    save.reset();
    this.resetArmed = false;
    this.footer.setText('SAVED PROGRESS ERASED! FRESH TAPE READY!').setColor('#087f5b');
  }
}
