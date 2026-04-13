import * as Phaser from 'phaser';
import { GAME_WIDTH, COLORS } from '../utils/constants';

export interface MenuItem {
  label: string;
  key: string;
  enabled?: boolean;
}

/**
 * コマンド選択メニュー
 */
export class CommandMenu {
  private scene: Phaser.Scene;
  private container: Phaser.GameObjects.Container;
  private onSelect: ((key: string) => void) | null = null;

  constructor(scene: Phaser.Scene, x: number, y: number, items: MenuItem[], columns: number = 2) {
    this.scene = scene;
    this.container = scene.add.container(x, y);

    const btnW = (GAME_WIDTH * 0.85) / columns - 8;
    const btnH = 50;
    const gap = 8;

    items.forEach((item, i) => {
      const col = i % columns;
      const row = Math.floor(i / columns);
      const bx = col * (btnW + gap);
      const by = row * (btnH + gap);

      const bg = scene.add.graphics();
      const enabled = item.enabled !== false;
      bg.fillStyle(enabled ? COLORS.CMD_BG : 0x222222, 0.9);
      bg.fillRoundedRect(bx, by, btnW, btnH, 8);
      bg.lineStyle(2, enabled ? COLORS.ACCENT : 0x444444, 0.8);
      bg.strokeRoundedRect(bx, by, btnW, btnH, 8);
      this.container.add(bg);

      const text = scene.add.text(bx + btnW / 2, by + btnH / 2, item.label, {
        fontFamily: '"M PLUS Rounded 1c", sans-serif',
        fontSize: '18px',
        color: enabled ? '#FFFFFF' : '#666666',
        fontStyle: 'bold',
      }).setOrigin(0.5);
      this.container.add(text);

      if (enabled) {
        const hitArea = scene.add.rectangle(bx + btnW / 2, by + btnH / 2, btnW, btnH, 0x000000, 0).setInteractive();
        this.container.add(hitArea);

        hitArea.on('pointerover', () => {
          bg.clear();
          bg.fillStyle(0x1B3A6B, 0.95);
          bg.fillRoundedRect(bx, by, btnW, btnH, 8);
          bg.lineStyle(2, COLORS.ACCENT, 1);
          bg.strokeRoundedRect(bx, by, btnW, btnH, 8);
        });

        hitArea.on('pointerout', () => {
          bg.clear();
          bg.fillStyle(COLORS.CMD_BG, 0.9);
          bg.fillRoundedRect(bx, by, btnW, btnH, 8);
          bg.lineStyle(2, COLORS.ACCENT, 0.8);
          bg.strokeRoundedRect(bx, by, btnW, btnH, 8);
        });

        hitArea.on('pointerdown', () => {
          if (this.onSelect) this.onSelect(item.key);
        });
      }
    });
  }

  setOnSelect(callback: (key: string) => void): void {
    this.onSelect = callback;
  }

  destroy(): void {
    this.container.destroy();
  }

  setVisible(visible: boolean): void {
    this.container.setVisible(visible);
  }
}
