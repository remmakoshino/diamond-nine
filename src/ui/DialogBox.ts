import * as Phaser from 'phaser';
import { GAME_WIDTH, COLORS } from '../utils/constants';

/**
 * ダイアログボックス — 台詞・イベントテキスト表示
 */
export class DialogBox {
  private scene: Phaser.Scene;
  private container: Phaser.GameObjects.Container;
  private bg: Phaser.GameObjects.Graphics;
  private nameText: Phaser.GameObjects.Text;
  private bodyText: Phaser.GameObjects.Text;
  private continueIndicator: Phaser.GameObjects.Text;
  private onClose: (() => void) | null = null;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    this.container = scene.add.container(0, 0);
    this.container.setDepth(100);

    const boxW = GAME_WIDTH * 0.9;
    const boxH = 180;
    const boxX = (GAME_WIDTH - boxW) / 2;
    const boxY = scene.scale.height * 0.65;

    this.bg = scene.add.graphics();
    this.bg.fillStyle(COLORS.CMD_BG, 0.9);
    this.bg.fillRoundedRect(boxX, boxY, boxW, boxH, 12);
    this.bg.lineStyle(2, COLORS.ACCENT, 1);
    this.bg.strokeRoundedRect(boxX, boxY, boxW, boxH, 12);
    this.container.add(this.bg);

    this.nameText = scene.add.text(boxX + 16, boxY + 12, '', {
      fontFamily: '"M PLUS Rounded 1c", sans-serif',
      fontSize: '18px',
      color: '#FFD700',
      fontStyle: 'bold',
    });
    this.container.add(this.nameText);

    this.bodyText = scene.add.text(boxX + 16, boxY + 40, '', {
      fontFamily: '"M PLUS Rounded 1c", sans-serif',
      fontSize: '16px',
      color: '#FFFFFF',
      wordWrap: { width: boxW - 32 },
      lineSpacing: 8,
    });
    this.container.add(this.bodyText);

    this.continueIndicator = scene.add.text(boxX + boxW - 30, boxY + boxH - 24, '▼', {
      fontFamily: '"M PLUS Rounded 1c", sans-serif',
      fontSize: '16px',
      color: '#FFD700',
    });
    this.container.add(this.continueIndicator);

    scene.tweens.add({
      targets: this.continueIndicator,
      alpha: 0.3,
      duration: 500,
      yoyo: true,
      repeat: -1,
    });

    this.container.setVisible(false);
  }

  show(name: string, text: string, onClose?: () => void): void {
    this.nameText.setText(name);
    this.bodyText.setText(text);
    this.onClose = onClose || null;
    this.container.setVisible(true);

    this.scene.input.once('pointerdown', () => {
      this.hide();
      if (this.onClose) this.onClose();
    });
  }

  hide(): void {
    this.container.setVisible(false);
  }

  destroy(): void {
    this.container.destroy();
  }
}
