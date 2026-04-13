import { PlayerData, SkillPoints } from '../characters/PlayerData';
import { ActionCommand, ACTION_SP_GAIN, MOOD_SP_MULTIPLIER } from '../utils/constants';
import { RelationshipSystem } from './RelationshipSystem';
import { TalentSystem } from './TalentSystem';
import { TEAMMATES } from '../characters/NPCData';

export interface PracticeResult {
  baseSP: SkillPoints;
  tagBonus: SkillPoints;
  comboBonus: SkillPoints;
  totalSP: SkillPoints;
  tagNPCs: string[];
  isSenseBoosted: boolean;
}

/**
 * 練習システム — タッグ練習・コンボ練習・センス対応
 */
export class PracticeSystem {
  static calculateSPGain(action: ActionCommand, player: PlayerData): SkillPoints {
    const base = ACTION_SP_GAIN[action];
    const multiplier = MOOD_SP_MULTIPLIER[player.mood];
    // B6: センス○/センス× でSP倍率変動
    let senseMod = 1.0;
    if (player.sense === 'positive') senseMod = 1.2;
    else if (player.sense === 'negative') senseMod = 0.8;
    // 赤才能「サボりぐせ」チェック
    if (TalentSystem.hasTalent(player.talents, 'slacker') && Math.random() < 0.15) {
      senseMod *= 0.5;
    }
    return {
      batting: Math.round(base.batting * multiplier * senseMod),
      pitching: Math.round(base.pitching * multiplier * senseMod),
      fieldRun: Math.round(base.fieldRun * multiplier * senseMod),
      general: Math.round(base.general * multiplier * senseMod),
    };
  }

  /**
   * B1/B2: タッグ練習・コンボ練習を含む完全な練習結果計算
   */
  static calculateFullPractice(action: ActionCommand, player: PlayerData): PracticeResult {
    const baseSP = this.calculateSPGain(action, player);
    const tagNPCs = this.getTagPartners(action, player);

    let tagBonus: SkillPoints = { batting: 0, pitching: 0, fieldRun: 0, general: 0 };
    let comboBonus: SkillPoints = { batting: 0, pitching: 0, fieldRun: 0, general: 0 };

    // B1: タッグ練習（好感度30以上のNPCが同じ練習に参加）
    if (tagNPCs.length >= 1) {
      const tagMult = 0.5;
      tagBonus = {
        batting: Math.round(baseSP.batting * tagMult),
        pitching: Math.round(baseSP.pitching * tagMult),
        fieldRun: Math.round(baseSP.fieldRun * tagMult),
        general: Math.round(baseSP.general * tagMult),
      };
    }
    // B2: コンボ練習（2人以上のNPC参加で指数関数的にSP増加）
    if (tagNPCs.length >= 2) {
      const comboMult = 0.3 * tagNPCs.length;
      comboBonus = {
        batting: Math.round(baseSP.batting * comboMult),
        pitching: Math.round(baseSP.pitching * comboMult),
        fieldRun: Math.round(baseSP.fieldRun * comboMult),
        general: Math.round(baseSP.general * comboMult),
      };
    }

    return {
      baseSP,
      tagBonus,
      comboBonus,
      totalSP: {
        batting: baseSP.batting + tagBonus.batting + comboBonus.batting,
        pitching: baseSP.pitching + tagBonus.pitching + comboBonus.pitching,
        fieldRun: baseSP.fieldRun + tagBonus.fieldRun + comboBonus.fieldRun,
        general: baseSP.general + tagBonus.general + comboBonus.general,
      },
      tagNPCs,
      isSenseBoosted: player.sense === 'positive',
    };
  }

  /**
   * B1: タッグパートナーを判定（好感度ベース）
   */
  static getTagPartners(action: ActionCommand, player: PlayerData): string[] {
    const partners: string[] = [];
    const practiceActions: string[] = ['battingPractice', 'pitchingPractice', 'runFieldPractice', 'strengthTraining', 'specialTraining'];
    if (!practiceActions.includes(action)) return partners;
    for (const npc of TEAMMATES) {
      const affinity = RelationshipSystem.getAffinity(player, npc.id);
      if (affinity >= 30 && Math.random() < 0.25 + affinity * 0.005) {
        partners.push(npc.id);
      }
    }
    return partners;
  }

  /**
   * B6: センス取得コスト倍率
   */
  static getSenseCostMultiplier(player: PlayerData): number {
    if (player.sense === 'positive') return 0.8;
    if (player.sense === 'negative') return 1.3;
    return 1.0;
  }
}
