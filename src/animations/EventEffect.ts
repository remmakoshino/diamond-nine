import * as Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT, COLORS } from '../utils/constants';

/**
 * イベント演出エフェクト
 */
export class EventEffect {
  /**
   * 能力アップ演出 — 光の粒子
   */
  static playAbilityUp(scene: Phaser.Scene, x: number, y: number): void {
    for (let i = 0; i < 15; i++) {
      const particle = scene.add.circle(
        x + Phaser.Math.Between(-30, 30),
        y + 20,
        Phaser.Math.Between(2, 5),
        0xFFD700,
      );
      particle.setDepth(120);
      scene.tweens.add({
        targets: particle,
        y: y - Phaser.Math.Between(50, 150),
        alpha: 0,
        duration: Phaser.Math.Between(500, 1200),
        delay: Phaser.Math.Between(0, 300),
        onComplete: () => particle.destroy(),
      });
    }
  }

  /**
   * 才能習得演出
   */
  static playTalentAcquire(scene: Phaser.Scene, talentName: string, grade: 'gold' | 'blue' | 'red'): void {
    const color = grade === 'gold' ? 0xFFD700 : grade === 'blue' ? 0x4488FF : 0xFF4444;
    const colorStr = grade === 'gold' ? '#FFD700' : grade === 'blue' ? '#4488FF' : '#FF4444';

    // 光球
    const orb = scene.add.circle(GAME_WIDTH / 2, GAME_HEIGHT * 0.3, 30, color, 0.8);
    orb.setDepth(130);
    scene.tweens.add({
      targets: orb,
      y: GAME_HEIGHT * 0.5,
      scaleX: 0,
      scaleY: 0,
      duration: 800,
      onComplete: () => orb.destroy(),
    });

    // テキスト
    const text = scene.add.text(GAME_WIDTH / 2, GAME_HEIGHT * 0.5, `才能「${talentName}」習得！`, {
      fontFamily: '"M PLUS Rounded 1c", sans-serif',
      fontSize: '28px',
      color: colorStr,
      fontStyle: 'bold',
      stroke: '#000000',
      strokeThickness: 4,
    }).setOrigin(0.5).setDepth(140).setAlpha(0);

    scene.tweens.add({
      targets: text,
      alpha: 1,
      delay: 600,
      duration: 300,
    });
    scene.tweens.add({
      targets: text,
      alpha: 0,
      delay: 2000,
      duration: 500,
      onComplete: () => text.destroy(),
    });
  }

  /**
   * 故障（ケガ）演出
   */
  static playInjury(scene: Phaser.Scene): void {
    const flash = scene.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0xFF0000, 0.4);
    flash.setDepth(200);
    scene.tweens.add({
      targets: flash,
      alpha: 0,
      duration: 500,
      yoyo: true,
      repeat: 1,
      onComplete: () => flash.destroy(),
    });

    const text = scene.add.text(GAME_WIDTH / 2, GAME_HEIGHT * 0.4, '故障発生！', {
      fontFamily: '"M PLUS Rounded 1c", sans-serif',
      fontSize: '36px',
      color: '#FF4444',
      fontStyle: 'bold',
      stroke: '#000000',
      strokeThickness: 4,
    }).setOrigin(0.5).setDepth(210);

    scene.tweens.add({
      targets: text,
      alpha: 0,
      delay: 1500,
      duration: 500,
      onComplete: () => text.destroy(),
    });
  }

  /**
   * 試合勝利演出
   */
  static playVictory(scene: Phaser.Scene): void {
    // 紙吹雪
    for (let i = 0; i < 40; i++) {
      const colors = [0xFFD700, 0xFF4444, 0x4488FF, 0x44FF44, 0xFF88FF];
      const rect = scene.add.rectangle(
        Phaser.Math.Between(0, GAME_WIDTH),
        -10,
        Phaser.Math.Between(4, 10),
        Phaser.Math.Between(8, 16),
        colors[Phaser.Math.Between(0, colors.length - 1)],
      );
      rect.setDepth(150);
      scene.tweens.add({
        targets: rect,
        y: GAME_HEIGHT + 20,
        x: rect.x + Phaser.Math.Between(-60, 60),
        rotation: Phaser.Math.Between(0, 6),
        duration: Phaser.Math.Between(1500, 3000),
        delay: Phaser.Math.Between(0, 1000),
        onComplete: () => rect.destroy(),
      });
    }
  }
}
