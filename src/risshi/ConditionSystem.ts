import { Mood, MOOD_STAT_MODIFIER } from '../utils/constants';

/**
 * 体調・コンディション管理 — B9: やる気システム拡充
 */
export class ConditionSystem {
  /**
   * 故障確率を計算
   */
  static getInjuryChance(hp: number, isSpecialTraining: boolean): number {
    let base = 0.02;
    if (hp <= 30) base = 0.15;
    else if (hp <= 50) base = 0.06;
    if (isSpecialTraining) base *= 2;
    return base;
  }

  /**
   * やる気のランダム変動
   */
  static shouldMoodChange(): boolean {
    return Math.random() < 0.1;
  }

  /**
   * B9: 試合時の打撃補正（やる気ベース）
   */
  static getBattingModifier(mood: Mood): number {
    return MOOD_STAT_MODIFIER[mood];
  }

  /**
   * B9: 試合時の投球補正（やる気ベース）
   */
  static getPitchingModifier(mood: Mood): number {
    return MOOD_STAT_MODIFIER[mood];
  }

  /**
   * B9: 試合前日のやる気変動（絶好調/不調判定）
   */
  static getPreMatchMood(mood: Mood): Mood {
    const moods: Mood[] = ['worst', 'bad', 'normal', 'good', 'best'];
    const idx = moods.indexOf(mood);
    const roll = Math.random();
    if (roll < 0.08) return moods[Math.max(0, idx - 1)];
    if (roll > 0.92) return moods[Math.min(moods.length - 1, idx + 1)];
    return mood;
  }
}
