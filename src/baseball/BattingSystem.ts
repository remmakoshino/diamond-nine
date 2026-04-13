import { rankToNumber, Rank, TimingJudge } from '../utils/constants';
import { Talent } from '../characters/PlayerData';
import { TalentSystem } from '../risshi/TalentSystem';

export type BatResultType = 'perfect' | 'good' | 'contact' | 'miss' | 'looking';

export interface BatJudgement {
  type: BatResultType;
  distance: number;
  power: number;
  direction: number;
  resultText: string;
  timing?: TimingJudge;
}

/**
 * 打撃ロジック — A1/A2 芯カーソル + B5 タイミング + A11 才能反映
 */
export class BattingSystem {
  static getCursorRadius(meetRank: Rank, isStrongSwing: boolean): number {
    const base = 20 + rankToNumber(meetRank) * 8;
    return isStrongSwing ? base * 0.75 : base * 1.2;
  }

  static getSweetSpotRadius(meetRank: Rank): number {
    return 5 + rankToNumber(meetRank) * 1.5;
  }

  /**
   * B5: タイミング判定
   */
  static judgeTimiming(swingTime: number, arrivalTime: number): TimingJudge {
    const diff = swingTime - arrivalTime;
    if (Math.abs(diff) < 80) return 'just';
    return diff < 0 ? 'early' : 'late';
  }

  /**
   * A1/A2: 打撃判定（才能・タイミング対応）
   */
  static judge(
    ballX: number, ballY: number,
    cursorX: number, cursorY: number,
    meetRank: Rank, powerRank: Rank,
    isStrongSwing: boolean, swung: boolean,
    talents?: Talent[], runnersOn: boolean = false, inning: number = 1,
    timing: TimingJudge = 'just',
  ): BatJudgement {
    if (!swung) {
      return { type: 'looking', distance: 999, power: 0, direction: 0, resultText: '' };
    }
    const dx = ballX - cursorX;
    const dy = ballY - cursorY;
    const distance = Math.sqrt(dx * dx + dy * dy);

    const cursorR = this.getCursorRadius(meetRank, isStrongSwing);
    const sweetR = this.getSweetSpotRadius(meetRank);

    const powerValue = rankToNumber(powerRank);
    const direction = dx > 5 ? 1 : dx < -5 ? -1 : 0;

    // A11: 才能補正
    let talentBonus = 0;
    if (talents) {
      talentBonus = TalentSystem.getBattingModifier(talents, runnersOn, inning) * 30;
      // 天才打者: カーソル補正（ミスでもコンタクト判定に）
      if (TalentSystem.hasTalent(talents, 'genius_batter') && distance <= cursorR * 1.3) {
        if (distance > cursorR) {
          return { type: 'contact', distance, power: 15 + powerValue * 3 + talentBonus, direction, resultText: '当たり', timing };
        }
      }
    }

    // B5: タイミングによるパワー補正
    let timingMult = 1.0;
    if (timing === 'just') timingMult = 1.2;
    else if (timing === 'early') timingMult = 0.7;
    else timingMult = 0.8;

    if (distance <= sweetR) {
      const basePow = (isStrongSwing ? 80 + powerValue * 15 : 40 + powerValue * 8) * timingMult + talentBonus;
      return { type: 'perfect', distance, power: basePow, direction, resultText: '完璧！', timing };
    } else if (distance <= cursorR * 0.5) {
      const basePow = (isStrongSwing ? 50 + powerValue * 10 : 30 + powerValue * 6) * timingMult + talentBonus;
      return { type: 'good', distance, power: basePow, direction, resultText: '良い当たり！', timing };
    } else if (distance <= cursorR) {
      const basePow = (isStrongSwing ? 20 + powerValue * 5 : 15 + powerValue * 3) * timingMult + talentBonus;
      return { type: 'contact', distance, power: basePow, direction, resultText: '当たり', timing };
    } else {
      // 粘り打ちチェック
      if (talents && TalentSystem.hasTalent(talents, 'foul_hit') && distance <= cursorR * 1.3 && Math.random() < 0.4) {
        return { type: 'contact', distance, power: 5, direction, resultText: 'ファウル', timing };
      }
      return { type: 'miss', distance, power: 0, direction: 0, resultText: '空振り！', timing };
    }
  }

  static getBatOutcome(judgement: BatJudgement, trajectory: number): string {
    if (judgement.type === 'miss' || judgement.type === 'looking') return 'strike';
    const power = judgement.power + trajectory * 5;
    if (power >= 100) return 'homerun';
    if (power >= 70) return 'triple';
    if (power >= 50) return 'double';
    if (power >= 30) return 'single';
    if (power >= 15) return Math.random() < 0.4 ? 'single' : 'groundout';
    return Math.random() < 0.5 ? 'groundout' : 'flyout';
  }
}
