import * as Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT, COLORS } from '../utils/constants';

/**
 * 練習選択画面 — RisshiScene内のコマンドメニューで代替するため簡易実装
 */
export class PracticeScene extends Phaser.Scene {
  constructor() {
    super({ key: 'PracticeScene' });
  }

  create(): void {
    this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, COLORS.BG_MENU);
    this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2, '練習中...', {
      fontFamily: '"M PLUS Rounded 1c", sans-serif',
      fontSize: '24px',
      color: '#FFFFFF',
    }).setOrigin(0.5);

    this.time.delayedCall(1000, () => {
      this.scene.start('RisshiScene');
    });
  }
}
