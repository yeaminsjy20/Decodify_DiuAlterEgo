import Phaser from 'phaser';
import { DEPTH, GAME, SCENES } from '@/config/game';
import { assist } from '@/systems/AssistSettings';
import { audio } from '@/systems/AudioManager';
import { gameState } from '@/systems/GameState';
import { input } from '@/systems/InputManager';
import { Button } from '@/ui/Button';

/**
 * Pause overlay with Assist Mode accessibility toggles, CRT Scanlines & Audio mute.
 */
export class PauseScene extends Phaser.Scene {
  private levelId = '1-1';

  constructor() {
    super(SCENES.PAUSE);
  }

  create(data: { levelId?: string }): void {
    this.levelId = data.levelId ?? '1-1';
    input.clearTransient();
    this.scene.bringToTop(SCENES.PAUSE);

    this.add
      .rectangle(0, 0, GAME.WIDTH, GAME.HEIGHT, 0x0b071e, 0.86)
      .setOrigin(0)
      .setScrollFactor(0)
      .setDepth(DEPTH.overlay - 1);

    this.add
      .text(GAME.WIDTH / 2, 64, 'PAUSED', {
        fontFamily: GAME.FONT,
        fontSize: '36px',
        fontStyle: 'bold',
        color: '#fff9db',
        stroke: '#241b4d',
        strokeThickness: 8,
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.overlay);

    const w = 340;
    const h = 40;
    const startY = 136;
    const step = 48;

    new Button(this, GAME.WIDTH / 2, startY, 'Resume', {
      primary: true,
      width: w,
      height: h,
      onClick: () => this.resume(),
    });
    new Button(this, GAME.WIDTH / 2, startY + step, 'Restart level', {
      width: w,
      height: h,
      onClick: () => this.restart(),
    });
    new Button(
      this,
      GAME.WIDTH / 2,
      startY + step * 2,
      `Assist · Slow-Mo 80%: ${assist.slowMo ? 'ON' : 'OFF'}`,
      {
        width: w,
        height: h,
        onClick: () => {
          assist.toggleSlowMo();
          audio.playUiClick();
          this.scene.restart({ levelId: this.levelId });
        },
      },
    );
    new Button(
      this,
      GAME.WIDTH / 2,
      startY + step * 3,
      `Assist · Infinite Dash: ${assist.infiniteDash ? 'ON' : 'OFF'}`,
      {
        width: w,
        height: h,
        onClick: () => {
          assist.toggleInfiniteDash();
          audio.playUiClick();
          this.scene.restart({ levelId: this.levelId });
        },
      },
    );
    new Button(
      this,
      GAME.WIDTH / 2,
      startY + step * 4,
      `Assist · Pause Echo Glitch: ${assist.calmEcho ? 'ON' : 'OFF'}`,
      {
        width: w,
        height: h,
        onClick: () => {
          assist.toggleCalmEcho();
          audio.playUiClick();
          this.scene.restart({ levelId: this.levelId });
        },
      },
    );
    new Button(
      this,
      GAME.WIDTH / 2,
      startY + step * 5,
      `CRT Scanlines: ${assist.scanlines ? 'ON' : 'OFF'}  ·  Audio: ${audio.isMuted ? 'MUTE' : 'ON'}`,
      {
        width: w,
        height: h,
        onClick: () => {
          assist.toggleScanlines();
          audio.playUiClick();
          this.scene.restart({ levelId: this.levelId });
        },
      },
    );
    new Button(this, GAME.WIDTH / 2, startY + step * 6, 'Quit to level select', {
      width: w,
      height: h,
      onClick: () => this.quit(),
    });

    this.add
      .text(GAME.WIDTH / 2, GAME.HEIGHT - 22, 'ESC/P RESUME · R RESTART · M MUTE · Q QUIT', {
        fontFamily: GAME.MONO,
        fontSize: '10px',
        color: '#f3d9fa',
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.overlay);

    this.input.keyboard?.on('keydown-ESC', () => this.resume());
    this.input.keyboard?.on('keydown-P', () => this.resume());
    this.input.keyboard?.on('keydown-R', () => this.restart());
    this.input.keyboard?.on('keydown-M', () => {
      audio.toggleMute();
      this.scene.restart({ levelId: this.levelId });
    });
    this.input.keyboard?.on('keydown-Q', () => this.quit());
  }

  private resume(): void {
    audio.playUiClick();
    this.scene.resume(SCENES.GAME);
    this.scene.stop();
  }

  private restart(): void {
    audio.playUiClick();
    gameState.clearCheckpoint();
    const manager = this.scene.manager;
    manager.stop(SCENES.PAUSE);
    manager.stop(SCENES.HUD);
    manager.stop(SCENES.GAME);
    manager.start(SCENES.GAME, { levelId: this.levelId });
  }

  private quit(): void {
    audio.playUiClick();
    gameState.clearCheckpoint();
    const manager = this.scene.manager;
    manager.stop(SCENES.PAUSE);
    manager.stop(SCENES.HUD);
    manager.stop(SCENES.GAME);
    manager.start(SCENES.LEVEL_SELECT);
  }
}
