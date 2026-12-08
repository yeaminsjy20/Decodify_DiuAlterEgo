import Phaser from 'phaser';
import { GAME } from '@/config/game';

export interface ButtonOptions {
  width?: number;
  height?: number;
  primary?: boolean;
  onClick: () => void;
}

/**
 * Cheerful Sticker-Pop menu button with white sticker outline and hover bounce!
 */
export class Button extends Phaser.GameObjects.Container {
  private bg: Phaser.GameObjects.Rectangle;
  private labelText: Phaser.GameObjects.Text;
  private normal: number;
  private hover: number;

  constructor(scene: Phaser.Scene, x: number, y: number, label: string, options: ButtonOptions) {
    super(scene, x, y);

    const width = options.width ?? 240;
    const height = options.height ?? 46;
    this.normal = options.primary ? 0xff4d6d : 0x3b287a;
    this.hover = options.primary ? 0xff6b9d : 0x5f3dc4;

    this.bg = scene.add.rectangle(0, 0, width, height, this.normal, 1).setOrigin(0.5);
    this.bg.setStrokeStyle(2.5, options.primary ? 0xffe066 : 0xffffff, 0.9);

    this.labelText = scene.add
      .text(0, 0, label, {
        fontFamily: GAME.FONT,
        fontSize: '17px',
        fontStyle: 'bold',
        color: '#fff9db',
      })
      .setOrigin(0.5);

    this.add([this.bg, this.labelText]);
    this.setSize(width, height);
    this.setInteractive({ useHandCursor: true });

    this.on('pointerover', () => {
      this.bg.setFillStyle(this.hover);
      this.setScale(1.03);
    });
    this.on('pointerout', () => {
      this.bg.setFillStyle(this.normal);
      this.setScale(1);
    });
    this.on('pointerdown', () => {
      this.bg.setFillStyle(this.normal);
      this.setScale(0.97);
      options.onClick();
    });

    scene.add.existing(this);
  }

  setSelected(selected: boolean): void {
    this.bg.setFillStyle(selected ? this.hover : this.normal);
    this.bg.setStrokeStyle(selected ? 3.5 : 2.5, 0xffe066, selected ? 1 : 0.85);
  }
}
