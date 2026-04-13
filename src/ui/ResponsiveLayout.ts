import * as Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT } from '../utils/constants';

/**
 * レスポンシブ対応レイアウトユーティリティ
 */
export class ResponsiveLayout {
  static isPortrait(): boolean {
    return window.innerHeight > window.innerWidth;
  }

  /**
   * 相対座標で位置計算
   */
  static x(ratio: number): number {
    return GAME_WIDTH * ratio;
  }

  static y(ratio: number): number {
    return GAME_HEIGHT * ratio;
  }

  /**
   * フォントサイズを画面サイズに適応
   */
  static fontSize(basePx: number): string {
    const scale = Math.min(GAME_WIDTH / 720, GAME_HEIGHT / 1280);
    return `${Math.round(basePx * scale)}px`;
  }

  /**
   * セーフエリアのマージンを計算
   */
  static safeMargin(): { top: number; bottom: number; left: number; right: number } {
    return {
      top: GAME_HEIGHT * 0.03,
      bottom: GAME_HEIGHT * 0.05,
      left: GAME_WIDTH * 0.05,
      right: GAME_WIDTH * 0.05,
    };
  }
}
