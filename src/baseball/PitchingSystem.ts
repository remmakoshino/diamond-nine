import { rankToNumber, Rank, PITCH_TYPES } from '../utils/constants';
import { PlayerData, PitchType } from '../characters/PlayerData';

/**
 * 投球ロジック — 球種・コース制御
 */
export class PitchingSystem {
  /**
   * 投球ターゲットのブレ量を計算
   * @returns ブレの最大ピクセル距離
   */
  static getControlDeviation(controlRank: Rank, staminaRatio: number): number {
    const base = 60 - rankToNumber(controlRank) * 7;
    const fatigueMod = staminaRatio < 0.3 ? 2.0 : staminaRatio < 0.5 ? 1.3 : 1.0;
    return base * fatigueMod;
  }

  /**
   * 制球ブレを適用した実際の着弾点を計算
   */
  static getActualTarget(
    targetX: number, targetY: number,
    controlRank: Rank, staminaRatio: number,
  ): { x: number; y: number } {
    const dev = this.getControlDeviation(controlRank, staminaRatio);
    const angle = Math.random() * Math.PI * 2;
    const dist = Math.random() * dev;
    return {
      x: targetX + Math.cos(angle) * dist,
      y: targetY + Math.sin(angle) * dist,
    };
  }

  /**
   * 変化球の変化量を計算（ピクセル単位のオフセット）
   */
  static getBreakAmount(pitch: PitchType, staminaRatio: number): { x: number; y: number } {
    const info = PITCH_TYPES[pitch.id];
    if (!info) return { x: 0, y: 0 };
    const fatigueMod = staminaRatio < 0.3 ? 0.5 : staminaRatio < 0.5 ? 0.8 : 1.0;
    const levelMod = pitch.level * 12;
    return {
      x: info.direction.x * levelMod * fatigueMod,
      y: info.direction.y * levelMod * fatigueMod,
    };
  }

  /**
   * 球速計算
   */
  static getPitchSpeed(velocity: number, pitchId: string, staminaRatio: number): number {
    const info = PITCH_TYPES[pitchId];
    const speedFactor = info ? info.speedFactor : 1.0;
    const fatigueMod = staminaRatio < 0.3 ? 0.88 : staminaRatio < 0.5 ? 0.95 : 1.0;
    return Math.round(velocity * speedFactor * fatigueMod);
  }

  /**
   * スタミナ消費量
   */
  static getStaminaCost(pitchId: string): number {
    const info = PITCH_TYPES[pitchId];
    if (!info) return 3;
    if (info.category === 'fastball') return 2;
    return 4;
  }

  /**
   * ストライクゾーン内判定
   */
  static isStrike(
    x: number, y: number,
    zoneLeft: number, zoneTop: number,
    zoneWidth: number, zoneHeight: number,
  ): boolean {
    return x >= zoneLeft && x <= zoneLeft + zoneWidth &&
           y >= zoneTop && y <= zoneTop + zoneHeight;
  }
}
