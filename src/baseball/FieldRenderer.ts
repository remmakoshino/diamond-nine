import * as Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT, COLORS } from '../utils/constants';

/**
 * 球場・フィールド描画
 */
export class FieldRenderer {
  /**
   * 打撃画面の背景を描画
   */
  static drawBattingBackground(scene: Phaser.Scene): void {
    const g = scene.add.graphics();

    // 空
    g.fillGradientStyle(0x87CEEB, 0x87CEEB, 0x4682B4, 0x4682B4, 1);
    g.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT * 0.35);

    // グラウンド
    g.fillStyle(COLORS.BG_FIELD, 1);
    g.fillRect(0, GAME_HEIGHT * 0.35, GAME_WIDTH, GAME_HEIGHT * 0.65);

    // マウンド（簡易表現）
    g.fillStyle(0x8B6914, 1);
    g.fillEllipse(GAME_WIDTH / 2, GAME_HEIGHT * 0.25, 60, 20);

    // ストライクゾーン枠線背景
    const szX = GAME_WIDTH / 2 - 90;
    const szY = GAME_HEIGHT * 0.38;
    const szW = 180;
    const szH = 200;
    g.fillStyle(0x000000, 0.3);
    g.fillRect(szX, szY, szW, szH);
  }

  /**
   * 投球画面の背景を描画
   */
  static drawPitchingBackground(scene: Phaser.Scene): void {
    const g = scene.add.graphics();

    // グラウンド全体
    g.fillStyle(COLORS.BG_FIELD, 1);
    g.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

    // 内野ダート
    g.fillStyle(0x8B6914, 0.6);
    g.fillEllipse(GAME_WIDTH / 2, GAME_HEIGHT * 0.6, GAME_WIDTH * 0.8, GAME_HEIGHT * 0.4);

    // ホームベース
    g.fillStyle(0xFFFFFF, 1);
    const hx = GAME_WIDTH / 2;
    const hy = GAME_HEIGHT * 0.75;
    g.beginPath();
    g.moveTo(hx, hy - 8);
    g.lineTo(hx + 10, hy);
    g.lineTo(hx + 8, hy + 8);
    g.lineTo(hx - 8, hy + 8);
    g.lineTo(hx - 10, hy);
    g.closePath();
    g.fillPath();
  }

  /**
   * スコアボードを描画
   */
  static drawScoreboard(
    scene: Phaser.Scene,
    x: number, y: number,
    homeTeam: string, awayTeam: string,
    homeScores: number[], awayScores: number[],
    currentInning: number,
  ): Phaser.GameObjects.Container {
    const container = scene.add.container(x, y);
    const w = GAME_WIDTH * 0.9;
    const h = 70;

    const bg = scene.add.graphics();
    bg.fillStyle(0x000000, 0.8);
    bg.fillRoundedRect(0, 0, w, h, 6);
    bg.lineStyle(1, COLORS.ACCENT, 0.5);
    bg.strokeRoundedRect(0, 0, w, h, 6);
    container.add(bg);

    const headerStyle = { fontFamily: '"M PLUS Rounded 1c", sans-serif', fontSize: '10px', color: '#AAAAAA' };
    const scoreStyle = { fontFamily: '"M PLUS Rounded 1c", sans-serif', fontSize: '13px', color: '#FFFFFF' };
    const teamStyle = { fontFamily: '"M PLUS Rounded 1c", sans-serif', fontSize: '12px', color: '#FFD700' };

    // ヘッダ
    const colW = (w - 100) / 10;
    for (let i = 0; i < 9; i++) {
      container.add(scene.add.text(100 + i * colW + colW / 2, 6, `${i + 1}`, headerStyle).setOrigin(0.5));
    }
    container.add(scene.add.text(100 + 9 * colW + colW / 2, 6, 'R', headerStyle).setOrigin(0.5));

    // チーム名と得点
    container.add(scene.add.text(8, 22, awayTeam, teamStyle));
    container.add(scene.add.text(8, 42, homeTeam, teamStyle));

    for (let i = 0; i < 9; i++) {
      const awayScore = i < awayScores.length ? `${awayScores[i]}` : '-';
      const homeScore = i < homeScores.length ? `${homeScores[i]}` : '-';
      container.add(scene.add.text(100 + i * colW + colW / 2, 22, awayScore, scoreStyle).setOrigin(0.5));
      container.add(scene.add.text(100 + i * colW + colW / 2, 42, homeScore, scoreStyle).setOrigin(0.5));
    }

    // 合計
    const awayTotal = awayScores.reduce((a, b) => a + b, 0);
    const homeTotal = homeScores.reduce((a, b) => a + b, 0);
    container.add(scene.add.text(100 + 9 * colW + colW / 2, 22, `${awayTotal}`, { ...scoreStyle, fontStyle: 'bold' }).setOrigin(0.5));
    container.add(scene.add.text(100 + 9 * colW + colW / 2, 42, `${homeTotal}`, { ...scoreStyle, fontStyle: 'bold' }).setOrigin(0.5));

    container.setDepth(50);
    return container;
  }
}
