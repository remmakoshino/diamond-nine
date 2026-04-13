import * as Phaser from 'phaser';
import { gameConfig } from './config';

const game = new Phaser.Game(gameConfig);

// 画面回転対応
function handleOrientationChange(): void {
  if (game.scale) {
    game.scale.refresh();
  }
}

window.addEventListener('orientationchange', handleOrientationChange);
window.addEventListener('resize', handleOrientationChange);

export default game;
