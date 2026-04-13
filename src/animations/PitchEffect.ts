import * as Phaser from 'phaser';

/**
 * 投球演出エフェクト（球の軌道・変化）
 */
export class PitchEffect {
  /**
   * スピードラインエフェクト
   */
  static playReleaseEffect(scene: Phaser.Scene, x: number, y: number): void {
    const g = scene.add.graphics();
    g.setDepth(70);
    g.lineStyle(2, 0xFFFFFF, 0.7);
    for (let i = 0; i < 5; i++) {
      const angle = Math.random() * Math.PI * 2;
      const len = 20 + Math.random() * 30;
      g.beginPath();
      g.moveTo(x + Math.cos(angle) * 5, y + Math.sin(angle) * 5);
      g.lineTo(x + Math.cos(angle) * len, y + Math.sin(angle) * len);
      g.strokePath();
    }
    scene.tweens.add({
      targets: g,
      alpha: 0,
      duration: 300,
      onComplete: () => g.destroy(),
    });
  }

  /**
   * 変化球のトレイル（残像）
   */
  static drawTrail(scene: Phaser.Scene, points: Array<{ x: number; y: number }>): Phaser.GameObjects.Graphics {
    const g = scene.add.graphics();
    g.setDepth(60);
    for (let i = 1; i < points.length; i++) {
      const alpha = i / points.length * 0.5;
      g.lineStyle(2, 0xFFFFFF, alpha);
      g.beginPath();
      g.moveTo(points[i - 1].x, points[i - 1].y);
      g.lineTo(points[i].x, points[i].y);
      g.strokePath();
    }
    return g;
  }
}
