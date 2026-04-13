import * as Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT, COLORS } from '../utils/constants';

/**
 * 打球エフェクト（ヒット・ホームラン）
 */
export class HitEffect {
  /**
   * ホームランエフェクト — 花火＋テキスト
   */
  static playHomerun(scene: Phaser.Scene): void {
    // HOMERUN テキスト
    const text = scene.add.text(GAME_WIDTH / 2, GAME_HEIGHT * 0.4, 'HOMERUN!!', {
      fontFamily: '"M PLUS Rounded 1c", sans-serif',
      fontSize: '56px',
      color: '#FFD700',
      fontStyle: 'bold',
      stroke: '#FF4444',
      strokeThickness: 8,
    }).setOrigin(0.5).setDepth(150).setScale(0);

    scene.tweens.add({
      targets: text,
      scaleX: 1,
      scaleY: 1,
      duration: 400,
      ease: 'Back.easeOut',
    });

    scene.tweens.add({
      targets: text,
      alpha: 0,
      y: GAME_HEIGHT * 0.35,
      duration: 800,
      delay: 1200,
      onComplete: () => text.destroy(),
    });

    // 花火パーティクル
    for (let i = 0; i < 30; i++) {
      const px = GAME_WIDTH / 2 + Phaser.Math.Between(-100, 100);
      const py = GAME_HEIGHT * 0.3 + Phaser.Math.Between(-50, 50);
      const circle = scene.add.circle(px, py, Phaser.Math.Between(3, 8),
        Phaser.Math.Between(0, 1) ? 0xFFD700 : 0xFF4444);
      circle.setDepth(140);
      scene.tweens.add({
        targets: circle,
        x: px + Phaser.Math.Between(-80, 80),
        y: py + Phaser.Math.Between(-80, 80),
        alpha: 0,
        duration: Phaser.Math.Between(500, 1500),
        delay: Phaser.Math.Between(0, 500),
        onComplete: () => circle.destroy(),
      });
    }
  }

  /**
   * ヒットエフェクト
   */
  static playHit(scene: Phaser.Scene, type: string): void {
    let label = '';
    let color = '#FFFFFF';
    switch (type) {
      case 'single': label = 'ヒット！'; color = '#44FF44'; break;
      case 'double': label = '二塁打！'; color = '#4488FF'; break;
      case 'triple': label = '三塁打！'; color = '#FFD700'; break;
    }

    const text = scene.add.text(GAME_WIDTH / 2, GAME_HEIGHT * 0.45, label, {
      fontFamily: '"M PLUS Rounded 1c", sans-serif',
      fontSize: '40px',
      color,
      fontStyle: 'bold',
      stroke: '#000000',
      strokeThickness: 4,
    }).setOrigin(0.5).setDepth(150).setScale(0);

    scene.tweens.add({
      targets: text,
      scaleX: 1,
      scaleY: 1,
      duration: 300,
      ease: 'Back.easeOut',
    });

    scene.tweens.add({
      targets: text,
      alpha: 0,
      duration: 600,
      delay: 800,
      onComplete: () => text.destroy(),
    });
  }

  /**
   * 三振エフェクト
   */
  static playStrikeout(scene: Phaser.Scene): void {
    const text = scene.add.text(GAME_WIDTH / 2, GAME_HEIGHT * 0.45, 'K', {
      fontFamily: '"M PLUS Rounded 1c", sans-serif',
      fontSize: '80px',
      color: '#FF4444',
      fontStyle: 'bold',
      stroke: '#000000',
      strokeThickness: 6,
    }).setOrigin(0.5).setDepth(150).setAlpha(0);

    scene.tweens.add({
      targets: text,
      alpha: 1,
      scaleX: 1.2,
      scaleY: 1.2,
      duration: 200,
      yoyo: true,
      repeat: 0,
      hold: 600,
      onComplete: () => text.destroy(),
    });
  }

  /**
   * アウトエフェクト
   */
  static playOut(scene: Phaser.Scene): void {
    const text = scene.add.text(GAME_WIDTH / 2, GAME_HEIGHT * 0.45, 'アウト！', {
      fontFamily: '"M PLUS Rounded 1c", sans-serif',
      fontSize: '36px',
      color: '#AAAAAA',
      fontStyle: 'bold',
    }).setOrigin(0.5).setDepth(150).setAlpha(0);

    scene.tweens.add({
      targets: text,
      alpha: 1,
      duration: 200,
      hold: 600,
      yoyo: true,
      onComplete: () => text.destroy(),
    });
  }
}
