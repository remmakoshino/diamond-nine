import * as Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT } from '../utils/constants';

/**
 * バットスイングエフェクト
 */
export class BatSwingEffect {
  static play(scene: Phaser.Scene, x: number, y: number, isPerfect: boolean): void {
    const g = scene.add.graphics();
    g.setDepth(80);

    // スイングの弧
    g.lineStyle(isPerfect ? 6 : 3, isPerfect ? 0xFFD700 : 0xFFFFFF, 0.8);
    g.beginPath();
    g.arc(x, y, 50, -Math.PI * 0.3, Math.PI * 0.3, false);
    g.strokePath();

    scene.tweens.add({
      targets: g,
      alpha: 0,
      scaleX: 1.5,
      scaleY: 1.5,
      duration: 300,
      onComplete: () => g.destroy(),
    });

    // パーフェクト時のフラッシュ
    if (isPerfect) {
      const flash = scene.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0xFFFFFF, 0.6);
      flash.setDepth(200);
      scene.tweens.add({
        targets: flash,
        alpha: 0,
        duration: 200,
        onComplete: () => flash.destroy(),
      });
    }
  }
}
