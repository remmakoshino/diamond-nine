import * as Phaser from 'phaser';

/**
 * ゲージバー（体力・スタミナ等）
 */
export class GaugeBar {
  private scene: Phaser.Scene;
  private container: Phaser.GameObjects.Container;
  private fillBar: Phaser.GameObjects.Graphics;
  private x: number;
  private y: number;
  private width: number;
  private height: number;
  private fillColor: number;

  constructor(scene: Phaser.Scene, x: number, y: number, width: number, height: number, fillColor: number) {
    this.scene = scene;
    this.x = x;
    this.y = y;
    this.width = width;
    this.height = height;
    this.fillColor = fillColor;
    this.container = scene.add.container(x, y);

    // 背景
    const bgBar = scene.add.graphics();
    bgBar.fillStyle(0x333333, 1);
    bgBar.fillRoundedRect(0, 0, width, height, height / 2);
    this.container.add(bgBar);

    // フィル
    this.fillBar = scene.add.graphics();
    this.container.add(this.fillBar);
  }

  setValue(ratio: number): void {
    this.fillBar.clear();
    const r = Math.max(0, Math.min(1, ratio));
    if (r > 0) {
      this.fillBar.fillStyle(this.fillColor, 1);
      this.fillBar.fillRoundedRect(0, 0, this.width * r, this.height, this.height / 2);
    }
  }

  setColor(color: number): void {
    this.fillColor = color;
  }

  destroy(): void {
    this.container.destroy();
  }

  setDepth(depth: number): void {
    this.container.setDepth(depth);
  }
}
