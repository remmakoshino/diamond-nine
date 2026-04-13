import { Talent } from '../characters/PlayerData';


// 金才能
export const GOLD_TALENTS: Talent[] = [
  { id: 'genius_batter', name: '天才打者', grade: 'gold', description: 'ミート・パワーに大幅ボーナス', effect: { stat: 'meet', modifier: 2, description: '打撃時カーソル補正あり' } },
  { id: 'magic_pitcher', name: '魔球使い', grade: 'gold', description: '変化球の変化量+2', effect: { stat: 'pitching', modifier: 2, description: '打者が体感で球速を速く感じる' } },
  { id: 'iron_arm', name: '鉄腕', grade: 'gold', description: 'スタミナ消費30%軽減', effect: { stat: 'stamina', modifier: 0.3, description: '完投しても疲労しにくい' } },
  { id: 'intimidate', name: '威圧感', grade: 'gold', description: '相手にデバフ効果', effect: { description: '対戦時に相手能力ダウン' } },
  { id: 'clutch', name: '勝負師', grade: 'gold', description: '得点圏打率が大幅上昇', effect: { stat: 'meet', modifier: 1.5, description: '走者あり時の打率UP' } },
];

// 青才能
export const BLUE_TALENTS: Talent[] = [
  { id: 'chance_maker', name: 'チャンスメーカー', grade: 'blue', description: '走者あり時にミート+1段階', effect: { stat: 'meet', modifier: 1, description: 'チャンス時ミートUP' } },
  { id: 'escape_pitch', name: '逃げ球', grade: 'blue', description: '2ストライク時の変化球変化量+1', effect: { description: '追い込んだ後の変化球が鋭い' } },
  { id: 'foul_hit', name: '粘り打ち', grade: 'blue', description: '2ストライク後のファウル率上昇', effect: { description: '粘って投手を疲れさせる' } },
  { id: 'steal_master', name: '盗塁名人', grade: 'blue', description: '盗塁成功率が大幅上昇', effect: { stat: 'speed', modifier: 1.5, description: '盗塁時の判断・走力UP' } },
  { id: 'iron_defense', name: '鉄壁守備', grade: 'blue', description: '守備範囲拡大・エラー率低下', effect: { stat: 'fielding', modifier: 1.5, description: '守備の神' } },
  { id: 'recovery', name: '回復力', grade: 'blue', description: '体力の自然回復量が増加', effect: { description: '毎ターンHP+5' } },
  { id: 'mood_maker', name: 'ムードメーカー', grade: 'blue', description: 'チーム全体のやる気底上げ', effect: { description: 'チーム士気UP' } },
  { id: 'relief_ace', name: '緊急登板', grade: 'blue', description: 'リリーフ時にスタミナ軽減・能力上昇', effect: { description: 'リリーフで輝く' } },
  { id: 'rising_fastball', name: '伸びのある直球', grade: 'blue', description: 'ストレートが打者の手元で伸びる', effect: { description: '空振り率UP' } },
  { id: 'sharp_break', name: 'キレ', grade: 'blue', description: '変化球の曲がり始めが遅い', effect: { description: '変化球が打ちにくい' } },
];

// 赤才能
export const RED_TALENTS: Talent[] = [
  { id: 'nervous', name: 'あがり症', grade: 'red', description: '重要場面で能力ダウン', effect: { modifier: -0.1, description: '大会・ピンチで萎縮' } },
  { id: 'slacker', name: 'サボりぐせ', grade: 'red', description: '練習時にランダムでサボる', effect: { description: 'SP獲得量半減の場合あり' } },
  { id: 'injury_prone', name: '故障持ち', grade: 'red', description: '故障確率が2倍', effect: { description: 'ケガしやすい体質' } },
  { id: 'slow_starter', name: 'スロースターター', grade: 'red', description: '試合序盤の能力ダウン', effect: { description: '1-3回の能力低下' } },
  { id: 'gopher_ball', name: '一発病', grade: 'red', description: '被本塁打率が上昇', effect: { description: '長打を浴びやすい' } },
  { id: 'moody', name: '気分屋', grade: 'red', description: 'やる気がランダムで大幅に上下', effect: { description: 'テンション不安定' } },
];

/**
 * 才能システム — A11: 試合中反映, B6: センス
 */
export class TalentSystem {
  static getRandomBlueTalent(): Talent {
    return BLUE_TALENTS[Math.floor(Math.random() * BLUE_TALENTS.length)];
  }

  static getRandomRedTalent(): Talent {
    return RED_TALENTS[Math.floor(Math.random() * RED_TALENTS.length)];
  }

  static hasTalent(talents: Talent[], id: string): boolean {
    return talents.some(t => t.id === id);
  }

  /**
   * A11: 打撃時の才能補正値を計算
   */
  static getBattingModifier(talents: Talent[], runnersOn: boolean, inning: number): number {
    let mod = 0;
    for (const t of talents) {
      switch (t.id) {
        case 'genius_batter': mod += 0.15; break;
        case 'clutch': if (runnersOn) mod += 0.12; break;
        case 'chance_maker': if (runnersOn) mod += 0.08; break;
        case 'nervous': if (inning >= 7) mod -= 0.08; break;
        case 'slow_starter': if (inning <= 3) mod -= 0.06; break;
        case 'intimidate': mod += 0.05; break;
      }
    }
    return mod;
  }

  /**
   * A11: 投球時の才能補正値を計算
   */
  static getPitchingModifier(talents: Talent[], strikes: number, inning: number): number {
    let mod = 0;
    for (const t of talents) {
      switch (t.id) {
        case 'magic_pitcher': mod += 0.12; break;
        case 'escape_pitch': if (strikes >= 2) mod += 0.10; break;
        case 'rising_fastball': mod += 0.06; break;
        case 'sharp_break': mod += 0.06; break;
        case 'iron_arm': mod += 0.03; break;
        case 'gopher_ball': mod -= 0.08; break;
        case 'nervous': if (inning >= 7) mod -= 0.06; break;
        case 'slow_starter': if (inning <= 3) mod -= 0.05; break;
      }
    }
    return mod;
  }

  /**
   * A11: スタミナ消費補正
   */
  static getStaminaCostModifier(talents: Talent[]): number {
    let mod = 1.0;
    if (this.hasTalent(talents, 'iron_arm')) mod *= 0.7;
    return mod;
  }

  /**
   * チームのベースヒット補正（ムードメーカー等）
   */
  static getTeamModifier(talents: Talent[]): number {
    let mod = 0;
    if (this.hasTalent(talents, 'mood_maker')) mod += 0.05;
    if (this.hasTalent(talents, 'intimidate')) mod += 0.03;
    return mod;
  }

  /**
   * B6: センスによるSPコスト倍率
   */
  static getSPCostMultiplier(sense: string): number {
    if (sense === 'positive') return 0.8;
    if (sense === 'negative') return 1.3;
    return 1.0;
  }
}
