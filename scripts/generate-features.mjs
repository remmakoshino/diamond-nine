/**
 * Feature generation script - implements all 35 features from the gap analysis
 * Run with: node scripts/generate-features.mjs
 */
import { writeFileSync } from 'fs';

// ============================================================
// 1. PracticeSystem.ts - B1/B2 Tag/Combo practice, B6 Sense
// ============================================================
writeFileSync('src/risshi/PracticeSystem.ts', `import { PlayerData, SkillPoints } from '../characters/PlayerData';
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
`);

// ============================================================
// 2. ConditionSystem.ts - B9 Mood match effects
// ============================================================
writeFileSync('src/risshi/ConditionSystem.ts', `import { Mood, MOOD_STAT_MODIFIER } from '../utils/constants';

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
`);

// ============================================================
// 3. RelationshipSystem.ts - A9/A10 Full relationship system
// ============================================================
writeFileSync('src/risshi/RelationshipSystem.ts', `import { PlayerData, Relationship, Talent } from '../characters/PlayerData';
import { TEAMMATES, ROMANCE_NPCS } from '../characters/NPCData';
import { TalentSystem, BLUE_TALENTS } from './TalentSystem';

/**
 * 人間関係システム — A9: 好感度イベント, A10: 恋愛イベント
 */
export class RelationshipSystem {
  static getAffinity(player: PlayerData, npcId: string): number {
    const rel = player.relationships.find(r => r.npcId === npcId);
    return rel ? rel.affinity : 0;
  }

  static changeAffinity(player: PlayerData, npcId: string, amount: number): void {
    let rel = player.relationships.find(r => r.npcId === npcId);
    if (!rel) {
      rel = { npcId, affinity: 0, events: [] };
      player.relationships.push(rel);
    }
    rel.affinity = Math.max(0, Math.min(100, rel.affinity + amount));
  }

  static addEvent(player: PlayerData, npcId: string, eventId: string): void {
    let rel = player.relationships.find(r => r.npcId === npcId);
    if (!rel) {
      rel = { npcId, affinity: 0, events: [] };
      player.relationships.push(rel);
    }
    if (!rel.events.includes(eventId)) {
      rel.events.push(eventId);
    }
  }

  static hasHadEvent(player: PlayerData, npcId: string, eventId: string): boolean {
    const rel = player.relationships.find(r => r.npcId === npcId);
    return rel ? rel.events.includes(eventId) : false;
  }

  /**
   * A9: 好感度による才能習得チェック
   */
  static checkAffinityTalentUnlock(player: PlayerData): Talent | null {
    for (const npc of TEAMMATES) {
      const affinity = this.getAffinity(player, npc.id);
      if (affinity >= 80 && !this.hasHadEvent(player, npc.id, 'talent_unlock')) {
        this.addEvent(player, npc.id, 'talent_unlock');
        // チームメイト固有の才能付与
        const talentMap: Record<string, string> = {
          asahina: 'steal_master',     // 朝比奈 → 盗塁名人
          takamiya: 'sharp_break',     // 鷹宮 → キレ
          muto: 'chance_maker',        // 武藤 → チャンスメーカー
          seto: 'rising_fastball',     // 瀬戸 → 伸びのある直球
        };
        const talentId = talentMap[npc.id];
        if (talentId) {
          const talent = BLUE_TALENTS.find(t => t.id === talentId);
          if (talent && !TalentSystem.hasTalent(player.talents, talentId)) {
            return talent;
          }
        }
      }
    }
    return null;
  }

  /**
   * A10: 恋愛対象の好感度チェック
   */
  static checkRomanceTalentUnlock(player: PlayerData): Talent | null {
    for (const npc of ROMANCE_NPCS) {
      const affinity = this.getAffinity(player, npc.id);
      if (affinity >= 80 && !this.hasHadEvent(player, npc.id, 'romance_talent')) {
        this.addEvent(player, npc.id, 'romance_talent');
        const talentMap: Record<string, string> = {
          sakuraba: 'recovery',
          kurose: 'foul_hit',
        };
        const talentId = talentMap[npc.id];
        if (talentId) {
          const talent = BLUE_TALENTS.find(t => t.id === talentId);
          if (talent && !TalentSystem.hasTalent(player.talents, talentId)) {
            return talent;
          }
        }
      }
    }
    return null;
  }

  /**
   * A10: デートコマンド処理
   */
  static processDate(player: PlayerData): { npcId: string; npcName: string; affinityGain: number } | null {
    // 最も好感度の高い恋愛対象とデート
    let bestNpc: typeof ROMANCE_NPCS[0] | null = null;
    let bestAffinity = -1;
    for (const npc of ROMANCE_NPCS) {
      const affinity = this.getAffinity(player, npc.id);
      if (affinity > bestAffinity) {
        bestAffinity = affinity;
        bestNpc = npc;
      }
    }
    if (!bestNpc) return null;
    const gain = 8 + Math.floor(Math.random() * 7);
    this.changeAffinity(player, bestNpc.id, gain);
    return { npcId: bestNpc.id, npcName: bestNpc.name, affinityGain: gain };
  }

  /**
   * 全NPCのサマリー取得
   */
  static getAllRelationshipSummary(player: PlayerData): Array<{ id: string; name: string; affinity: number; type: string }> {
    const result: Array<{ id: string; name: string; affinity: number; type: string }> = [];
    for (const npc of TEAMMATES) {
      result.push({ id: npc.id, name: npc.name, affinity: this.getAffinity(player, npc.id), type: 'teammate' });
    }
    for (const npc of ROMANCE_NPCS) {
      result.push({ id: npc.id, name: npc.name, affinity: this.getAffinity(player, npc.id), type: 'romance' });
    }
    return result;
  }
}
`);

// ============================================================
// 4. TalentSystem.ts - A11 match effects, B6 sense costs
// ============================================================
writeFileSync('src/risshi/TalentSystem.ts', `import { Talent } from '../characters/PlayerData';
import { rankToNumber, Rank } from '../utils/constants';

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
`);

console.log('Phase 1 complete: PracticeSystem, ConditionSystem, RelationshipSystem, TalentSystem');

// ============================================================
// 5. EventSystem.ts - B7/B8 Fixed events, character chains, A10 romance
// ============================================================
writeFileSync('src/risshi/EventSystem.ts', `import { PlayerData, Talent } from '../characters/PlayerData';
import { RelationshipSystem } from './RelationshipSystem';
import { TalentSystem, BLUE_TALENTS, RED_TALENTS, GOLD_TALENTS } from './TalentSystem';

export interface GameEvent {
  id: string;
  title: string;
  description: string;
  choices?: EventChoice[];
  autoEffect?: EventEffect;
  npcId?: string;
  expression?: string;
}

export interface EventChoice {
  label: string;
  effect: EventEffect;
}

export interface EventEffect {
  hpChange?: number;
  moodChange?: number;
  spBonus?: { batting?: number; pitching?: number; fieldRun?: number; general?: number };
  talent?: Talent;
  scoutRating?: number;
  affinityChange?: { npcId: string; amount: number };
  message: string;
}

// ランダムイベント（10種）
const RANDOM_EVENTS: GameEvent[] = [
  {
    id: 'friend_practice', title: '仲間との練習', npcId: 'asahina',
    description: '朝比奈が「一緒に特打ちしようぜ！」と誘ってきた。',
    choices: [
      { label: '一緒に練習する', effect: { hpChange: -10, spBonus: { batting: 20, general: 5 }, affinityChange: { npcId: 'asahina', amount: 10 }, message: '朝比奈と二人で打ち込んだ！打撃SPが大幅アップ！' } },
      { label: '断って休む', effect: { hpChange: 15, message: 'ゆっくり休んで体力が回復した。' } },
    ],
  },
  {
    id: 'catcher_advice', title: '鷹宮の助言', npcId: 'takamiya',
    description: '鷹宮が「お前の配球、もう少し工夫できるぞ」とアドバイスしてきた。',
    choices: [
      { label: '詳しく聞く', effect: { spBonus: { pitching: 15, general: 5 }, affinityChange: { npcId: 'takamiya', amount: 10 }, message: '鷹宮の的確なアドバイスで投球の引き出しが増えた！' } },
      { label: '自分のスタイルを貫く', effect: { moodChange: 1, message: '自分を信じる気持ちが強まった！やる気アップ！' } },
    ],
  },
  {
    id: 'muscle_training', title: '武藤の筋トレ誘い', npcId: 'muto',
    description: '武藤「おい、ウェイトトレーニングやろうぜ！デカくなろう！」',
    choices: [
      { label: '一緒にやる', effect: { hpChange: -15, spBonus: { batting: 10, pitching: 5, fieldRun: 5 }, affinityChange: { npcId: 'muto', amount: 10 }, message: '武藤とハードなトレーニング！全体的にSPアップ！' } },
      { label: '遠慮する', effect: { message: '無理は禁物…今日は見学にした。' } },
    ],
  },
  {
    id: 'rival_encounter', title: 'ライバルとの遭遇',
    description: '練習試合で龍崎翔と対戦する機会が訪れた！',
    choices: [
      { label: '全力で挑む', effect: { hpChange: -20, spBonus: { batting: 15, pitching: 15, general: 10 }, scoutRating: 3, message: '龍崎との真剣勝負で大きな経験を得た！スカウト評価もアップ！' } },
      { label: '観察に徹する', effect: { spBonus: { general: 10 }, message: '龍崎のプレーを冷静に分析した。汎用SPアップ！' } },
    ],
  },
  {
    id: 'stomachache', title: 'アクシデント！',
    description: 'なんだかお腹が痛い…食あたりか？',
    autoEffect: { hpChange: -15, moodChange: -1, message: '食あたりで体調を崩した…体力とやる気がダウン。' },
  },
  {
    id: 'lucky_find', title: 'ラッキー！',
    description: 'グラウンド整備中にお守りを見つけた。',
    autoEffect: { moodChange: 1, spBonus: { general: 10 }, message: '幸運のお守りを見つけた！やる気と汎用SPアップ！' },
  },
  {
    id: 'manager_support', title: 'マネージャーの差し入れ', npcId: 'sakuraba',
    description: '桜庭ひなたが手作りのおにぎりを持ってきてくれた。',
    autoEffect: { hpChange: 15, moodChange: 1, affinityChange: { npcId: 'sakuraba', amount: 5 }, message: 'ひなたの手作りおにぎりで体力とやる気が回復！' },
  },
  {
    id: 'seto_challenge', title: '瀬戸からの挑戦状', npcId: 'seto',
    description: '瀬戸が「練習で勝負しないか？」と目を輝かせて言ってきた。',
    choices: [
      { label: '受けて立つ', effect: { hpChange: -10, spBonus: { batting: 10, pitching: 10, fieldRun: 5 }, affinityChange: { npcId: 'seto', amount: 10 }, message: '瀬戸との切磋琢磨で大きく成長した！' } },
      { label: '今日はやめておく', effect: { message: 'また今度な、と約束した。' } },
    ],
  },
  {
    id: 'rainy_day', title: '雨の日',
    description: '雨で外での練習ができない。室内メニューに切り替えだ。',
    autoEffect: { spBonus: { general: 5 }, message: '室内トレーニングで汎用SPを少し獲得。' },
  },
  {
    id: 'test_week', title: '定期テスト週間',
    description: '定期テストが迫っている。勉強しないと練習参加を制限されるかも…',
    choices: [
      { label: 'しっかり勉強する', effect: { moodChange: -1, spBonus: { general: 8 }, message: 'テストを乗り越えた。集中力が身についた気がする。' } },
      { label: '練習に専念', effect: { hpChange: -5, spBonus: { batting: 5, pitching: 5 }, message: 'テストはギリギリ…でも練習は充実した。' } },
    ],
  },
];

// B7: 固定ストーリーイベント（ターン依存）
const FIXED_EVENTS: Array<{ turn: number; event: GameEvent }> = [
  { turn: 1, event: { id: 'join_club', title: '入部！', description: '星凪高校野球部に入部した！新しい仲間たちと甲子園を目指す日々が始まる。', autoEffect: { moodChange: 1, message: '新たな挑戦の始まりだ！やる気アップ！' } } },
  { turn: 10, event: { id: 'captain_speech', title: 'キャプテンの檄', description: 'キャプテンが「夏の大会まであと少しだ、気合入れていくぞ！」と叫んだ。', autoEffect: { moodChange: 1, spBonus: { general: 10 }, message: 'チーム全体の士気が上がった！' } } },
  { turn: 25, event: { id: 'summer_tournament_prep', title: '大会目前！', description: '夏の地区大会が目の前に迫っている。背筋が伸びる思いだ。', autoEffect: { moodChange: 1, spBonus: { batting: 5, pitching: 5, fieldRun: 5 }, message: '大会への気持ちが高まった！' } } },
  { turn: 51, event: { id: 'new_year', title: '2年生になった', description: '新学期。後輩も入ってきた。チームを引っ張る立場になった。', autoEffect: { moodChange: 1, spBonus: { general: 15 }, message: '新たな決意！汎用SPアップ！' } } },
  { turn: 75, event: { id: 'captain_election', title: 'キャプテン就任', description: 'チームメイトの推薦で、新キャプテンに就任した。', autoEffect: { moodChange: 2, spBonus: { general: 20 }, scoutRating: 5, message: 'キャプテンとしての責任を背負い、大きく成長した！' } } },
  { turn: 101, event: { id: 'final_year', title: '最後の年', description: '高校野球最後の1年。全てをこの1年に賭ける。', autoEffect: { moodChange: 1, spBonus: { batting: 10, pitching: 10, fieldRun: 10, general: 10 }, message: '最後の年、気合が入った！全SPアップ！' } } },
  { turn: 140, event: { id: 'last_summer', title: '最後の夏', description: 'この夏が終わったら、もう甲子園を目指すことはできない。一球一球を大切に。', autoEffect: { moodChange: 2, spBonus: { general: 10 }, scoutRating: 3, message: '集大成の夏が来た！' } } },
];

// B8: チームメイト固有イベントチェーン
const CHARACTER_EVENT_CHAINS: Array<{ npcId: string; chain: Array<{ affinityThreshold: number; eventId: string; event: GameEvent }> }> = [
  {
    npcId: 'asahina', chain: [
      { affinityThreshold: 20, eventId: 'asahina_1', event: { id: 'asahina_1', title: '朝比奈の悩み', npcId: 'asahina', description: '朝比奈「最近走りが鈍いんだよな…一緒にトレーニングしてくれよ！」', choices: [
        { label: '一緒に走り込む', effect: { hpChange: -10, spBonus: { fieldRun: 15 }, affinityChange: { npcId: 'asahina', amount: 15 }, message: '朝比奈と走り込みをした！走守SPアップ＆好感度UP！' } },
        { label: '後で付き合う', effect: { affinityChange: { npcId: 'asahina', amount: 5 }, message: '朝比奈はちょっと残念そうだ。' } },
      ] } },
      { affinityThreshold: 50, eventId: 'asahina_2', event: { id: 'asahina_2', title: '朝比奈の決意', npcId: 'asahina', description: '朝比奈「俺、スタメンどうしても外せない！もっと速くなりたいんだ！」', autoEffect: { spBonus: { fieldRun: 20, general: 10 }, affinityChange: { npcId: 'asahina', amount: 10 }, message: '朝比奈の熱い思いに応え、一緒に特訓した！' } } },
      { affinityThreshold: 80, eventId: 'asahina_3', event: { id: 'asahina_3', title: '朝比奈　親友の絆', npcId: 'asahina', description: '朝比奈「お前と一緒にプレーできて、ほんとよかった。俺たち、最高のコンビだろ？」', autoEffect: { moodChange: 1, spBonus: { general: 20 }, message: '朝比奈との絆が最高潮に！友情の才能を獲得するかも…' } } },
    ],
  },
  {
    npcId: 'takamiya', chain: [
      { affinityThreshold: 20, eventId: 'takamiya_1', event: { id: 'takamiya_1', title: '鷹宮の分析', npcId: 'takamiya', description: '鷹宮「次の相手のデータ、分析してみたんだけど見てくれないか？」', choices: [
        { label: 'じっくり見る', effect: { spBonus: { pitching: 10, general: 10 }, affinityChange: { npcId: 'takamiya', amount: 15 }, message: '鷹宮の緻密なデータ分析に感心した！' } },
        { label: "ピンとこない", effect: { affinityChange: { npcId: 'takamiya', amount: 3 }, message: '鷹宮は肩をすくめた。' } },
      ] } },
      { affinityThreshold: 50, eventId: 'takamiya_2', event: { id: 'takamiya_2', title: '鷹宮の信頼', npcId: 'takamiya', description: '鷹宮「お前のリードなら、俺は全力で投げられる。信じてるぞ。」', autoEffect: { spBonus: { pitching: 15, general: 10 }, affinityChange: { npcId: 'takamiya', amount: 15 }, message: '鷹宮との信頼関係が深まった！' } } },
      { affinityThreshold: 80, eventId: 'takamiya_3', event: { id: 'takamiya_3', title: '鷹宮　最高のバッテリー', npcId: 'takamiya', description: '鷹宮「俺たちは最高のバッテリーだ。甲子園、行くぞ。」', autoEffect: { moodChange: 1, spBonus: { pitching: 20, general: 10 }, scoutRating: 3, message: '鷹宮との絆が最高潮に！' } } },
    ],
  },
  {
    npcId: 'muto', chain: [
      { affinityThreshold: 20, eventId: 'muto_1', event: { id: 'muto_1', title: '武藤のパワー特訓', npcId: 'muto', description: '武藤「今日は1000スイングやるぞ！付き合え！」', choices: [
        { label: '付き合う', effect: { hpChange: -15, spBonus: { batting: 20 }, affinityChange: { npcId: 'muto', amount: 15 }, message: '武藤と1000本スイング達成！打撃SPが大幅アップ！' } },
        { label: '100本で勘弁', effect: { spBonus: { batting: 5 }, affinityChange: { npcId: 'muto', amount: 5 }, message: '武藤はちょっとがっかりした。' } },
      ] } },
      { affinityThreshold: 50, eventId: 'muto_2', event: { id: 'muto_2', title: '武藤の背中', npcId: 'muto', description: '武藤「俺はパワーしか取り柄がないけど、それを極めてやる！」', autoEffect: { spBonus: { batting: 15, general: 5 }, affinityChange: { npcId: 'muto', amount: 10 }, message: '武藤の不器用な努力に刺激を受けた！' } } },
      { affinityThreshold: 80, eventId: 'muto_3', event: { id: 'muto_3', title: '武藤　漢の約束', npcId: 'muto', description: '武藤「甲子園で、俺のホームランで勝とうぜ！約束だ！」', autoEffect: { moodChange: 1, spBonus: { batting: 20, general: 10 }, message: '武藤との友情が不動のものに！' } } },
    ],
  },
  {
    npcId: 'seto', chain: [
      { affinityThreshold: 20, eventId: 'seto_1', event: { id: 'seto_1', title: '瀬戸の自主練', npcId: 'seto', description: '瀬戸が夜遅くまで一人で練習している姿を見かけた。', choices: [
        { label: '一緒に練習する', effect: { hpChange: -10, spBonus: { batting: 5, pitching: 5, fieldRun: 5, general: 5 }, affinityChange: { npcId: 'seto', amount: 15 }, message: '瀬戸と夜練！全SPが少しずつアップ！' } },
        { label: '声をかけずに去る', effect: { message: '瀬戸は黙々と練習を続けていた。' } },
      ] } },
      { affinityThreshold: 50, eventId: 'seto_2', event: { id: 'seto_2', title: '瀬戸のライバル宣言', npcId: 'seto', description: '瀬戸「俺はお前をライバルだと思ってる。いつか超えてやる。」', autoEffect: { moodChange: 1, spBonus: { batting: 10, pitching: 10 }, affinityChange: { npcId: 'seto', amount: 10 }, message: '瀬戸との友情は、ライバル心で更に燃え上がった！' } } },
      { affinityThreshold: 80, eventId: 'seto_3', event: { id: 'seto_3', title: '瀬戸　最高のライバル', npcId: 'seto', description: '瀬戸「ありがとう。お前がいたから、ここまで来れた。」', autoEffect: { moodChange: 2, spBonus: { batting: 10, pitching: 10, fieldRun: 10, general: 15 }, scoutRating: 2, message: '瀬戸との絆は永遠のものに！' } } },
    ],
  },
];

// A10: 恋愛イベント
const ROMANCE_EVENTS: Array<{ npcId: string; chain: Array<{ affinityThreshold: number; eventId: string; event: GameEvent }> }> = [
  {
    npcId: 'sakuraba', chain: [
      { affinityThreshold: 15, eventId: 'sakuraba_1', event: { id: 'sakuraba_1', title: 'ひなたの応援', npcId: 'sakuraba', description: 'ひなたが「頑張ってね！私、応援してるから！」と満面の笑みで言った。', autoEffect: { moodChange: 1, hpChange: 10, affinityChange: { npcId: 'sakuraba', amount: 5 }, message: 'ひなたの応援でやる気と体力が回復！' }, expression: 'happy' } },
      { affinityThreshold: 40, eventId: 'sakuraba_2', event: { id: 'sakuraba_2', title: 'ひなたのお弁当', npcId: 'sakuraba', description: 'ひなたが特製弁当を作ってきてくれた。「今日は特別メニューだよ！」', choices: [
        { label: 'おいしい！ありがとう', effect: { hpChange: 20, moodChange: 1, affinityChange: { npcId: 'sakuraba', amount: 10 }, message: 'ひなたの手料理で体力大幅回復！好感度UP！' } },
        { label: '…照れる', effect: { hpChange: 10, affinityChange: { npcId: 'sakuraba', amount: 5 }, message: '照れながらも嬉しかった。' } },
      ] } },
      { affinityThreshold: 70, eventId: 'sakuraba_3', event: { id: 'sakuraba_3', title: 'ひなたの告白？', npcId: 'sakuraba', description: 'ひなた「あのね、ずっと言いたかったんだけど…あなたのこと…応援以上に、大切に思ってるの。」', choices: [
        { label: '俺もだよ', effect: { moodChange: 2, affinityChange: { npcId: 'sakuraba', amount: 20 }, message: '二人の距離が一気に縮まった！好感度大幅UP！' } },
        { label: '今は野球に集中したい', effect: { spBonus: { general: 15 }, affinityChange: { npcId: 'sakuraba', amount: 5 }, message: 'ひなたは少し寂しそうだが、応援し続けると言ってくれた。' } },
      ] } },
    ],
  },
  {
    npcId: 'kurose', chain: [
      { affinityThreshold: 15, eventId: 'kurose_1', event: { id: 'kurose_1', title: '黒瀬との出会い', npcId: 'kurose', description: '図書室で文芸部の黒瀬凛花と出会った。「…何？人の顔じろじろ見ないでくれる？」', choices: [
        { label: 'ごめん、つい', effect: { affinityChange: { npcId: 'kurose', amount: 10 }, message: '黒瀬は少しだけ笑った…気がする。' } },
        { label: '…すいません', effect: { affinityChange: { npcId: 'kurose', amount: 5 }, message: '黒瀬は本に目を戻した。' } },
      ] } },
      { affinityThreshold: 40, eventId: 'kurose_2', event: { id: 'kurose_2', title: '黒瀬の本', npcId: 'kurose', description: '黒瀬「この本、面白いから読んでみたら？集中力が上がるかもよ。」', autoEffect: { spBonus: { general: 15 }, affinityChange: { npcId: 'kurose', amount: 10 }, message: '黒瀬おすすめの本を読んだ。集中力が身についた！' } } },
      { affinityThreshold: 70, eventId: 'kurose_3', event: { id: 'kurose_3', title: '黒瀬の応援', npcId: 'kurose', description: '黒瀬「別に応援してるわけじゃないけど…頑張りなさいよ。」と、小さなお守りを差し出した。', autoEffect: { moodChange: 2, affinityChange: { npcId: 'kurose', amount: 20 }, message: '不器用な黒瀬の応援が心に響いた！' } } },
    ],
  },
];

/**
 * イベント管理システム — 全イベント統合
 */
export class EventSystem {
  private occurredEvents: Set<string> = new Set();

  /**
   * ランダムイベント発生チェック
   */
  checkEvent(player: PlayerData): GameEvent | null {
    if (Math.random() > 0.25) return null;
    const available = RANDOM_EVENTS.filter(e => !this.occurredEvents.has(e.id) || Math.random() < 0.3);
    if (available.length === 0) return null;
    const event = available[Math.floor(Math.random() * available.length)];
    this.occurredEvents.add(event.id);
    return event;
  }

  /**
   * B7: 固定イベントチェック（ターン依存）
   */
  checkFixedEvent(player: PlayerData): GameEvent | null {
    const fixed = FIXED_EVENTS.find(f => f.turn === player.turn);
    if (fixed && !this.occurredEvents.has(fixed.event.id)) {
      this.occurredEvents.add(fixed.event.id);
      return fixed.event;
    }
    return null;
  }

  /**
   * B8: キャラクター固有イベントチェーン
   */
  checkCharacterEvent(player: PlayerData): GameEvent | null {
    for (const chain of CHARACTER_EVENT_CHAINS) {
      const affinity = RelationshipSystem.getAffinity(player, chain.npcId);
      for (const stage of chain.chain) {
        if (affinity >= stage.affinityThreshold && !RelationshipSystem.hasHadEvent(player, chain.npcId, stage.eventId)) {
          RelationshipSystem.addEvent(player, chain.npcId, stage.eventId);
          return stage.event;
        }
      }
    }
    return null;
  }

  /**
   * A10: 恋愛イベントチェック
   */
  checkRomanceEvent(player: PlayerData): GameEvent | null {
    for (const chain of ROMANCE_EVENTS) {
      const affinity = RelationshipSystem.getAffinity(player, chain.npcId);
      for (const stage of chain.chain) {
        if (affinity >= stage.affinityThreshold && !RelationshipSystem.hasHadEvent(player, chain.npcId, stage.eventId)) {
          RelationshipSystem.addEvent(player, chain.npcId, stage.eventId);
          return stage.event;
        }
      }
    }
    return null;
  }

  /**
   * A14: 冬季合宿イベント
   */
  getWinterCampEvent(): GameEvent {
    return {
      id: 'winter_camp', title: '冬季合宿！',
      description: '冬季合宿が始まった！朝から晩まで猛練習の日々が待っている！',
      choices: [
        { label: '全力で取り組む', effect: { hpChange: -30, spBonus: { batting: 30, pitching: 30, fieldRun: 30, general: 20 }, moodChange: 1, message: '冬季合宿で全能力が大幅アップ！体力は消耗したが、確実に強くなった！' } },
        { label: 'ペース配分する', effect: { hpChange: -10, spBonus: { batting: 15, pitching: 15, fieldRun: 15, general: 10 }, message: '無理せず合宿を乗り切った。バランスよく成長した。' } },
      ],
    };
  }

  /**
   * エフェクト適用
   */
  applyEffect(player: PlayerData, effect: EventEffect): void {
    if (effect.hpChange) {
      player.hp = Math.max(0, Math.min(player.maxHp, player.hp + effect.hpChange));
    }
    if (effect.moodChange) {
      const moods: Array<typeof player.mood> = ['worst', 'bad', 'normal', 'good', 'best'];
      const idx = moods.indexOf(player.mood);
      const newIdx = Math.max(0, Math.min(moods.length - 1, idx + effect.moodChange));
      player.mood = moods[newIdx];
    }
    if (effect.spBonus) {
      if (effect.spBonus.batting) player.sp.batting += effect.spBonus.batting;
      if (effect.spBonus.pitching) player.sp.pitching += effect.spBonus.pitching;
      if (effect.spBonus.fieldRun) player.sp.fieldRun += effect.spBonus.fieldRun;
      if (effect.spBonus.general) player.sp.general += effect.spBonus.general;
    }
    if (effect.talent) {
      if (!TalentSystem.hasTalent(player.talents, effect.talent.id)) {
        player.talents.push(effect.talent);
      }
    }
    if (effect.scoutRating) {
      player.scoutRating = Math.min(100, player.scoutRating + effect.scoutRating);
    }
    if (effect.affinityChange) {
      RelationshipSystem.changeAffinity(player, effect.affinityChange.npcId, effect.affinityChange.amount);
    }
  }
}
`);

console.log('Phase 2 complete: EventSystem');

// ============================================================
// 6. RisshiManager.ts — Full integration
// ============================================================
writeFileSync('src/risshi/RisshiManager.ts', `import { PlayerData, SkillPoints, Talent } from '../characters/PlayerData';
import {
  ActionCommand, ACTION_HP_COST, ACTION_SP_GAIN, SPGain,
  MOOD_SP_MULTIPLIER, TOTAL_TURNS, TURNS_PER_YEAR,
  Mood, Rank, rankToNumber, numberToRank, RANK_UP_COST
} from '../utils/constants';
import { ConditionSystem } from './ConditionSystem';
import { EventSystem, GameEvent } from './EventSystem';
import { PracticeSystem, PracticeResult } from './PracticeSystem';
import { RelationshipSystem } from './RelationshipSystem';
import { TalentSystem } from './TalentSystem';

export interface TurnResult {
  action: ActionCommand;
  spGained: SkillPoints;
  hpChange: number;
  moodChange: boolean;
  event: GameEvent | null;
  injured: boolean;
  injuryTurns: number;
  practiceResult?: PracticeResult;
  talentAcquired?: Talent;
  dateResult?: { npcId: string; npcName: string; affinityGain: number };
}

export interface ScheduleEvent {
  turn: number;
  type: 'tournament' | 'camp' | 'story';
  label: string;
}

export class RisshiManager {
  player: PlayerData;
  injuredTurns: number = 0;
  private eventSystem: EventSystem;
  /** 試合戦績 */
  matchWins: number = 0;
  matchLosses: number = 0;

  constructor(player: PlayerData) {
    this.player = player;
    this.eventSystem = new EventSystem();
  }

  getCurrentSchedule(): { year: number; month: number; week: number; label: string } {
    const turn = this.player.turn;
    const year = Math.min(3, Math.floor((turn - 1) / TURNS_PER_YEAR) + 1) as 1 | 2 | 3;
    const turnInYear = ((turn - 1) % TURNS_PER_YEAR);
    const month = Math.floor(turnInYear / 4) + 4;
    const week = (turnInYear % 4) + 1;
    const displayMonth = ((month - 1) % 12) + 1;
    return { year, month: displayMonth, week, label: \`\${year}年目 \${displayMonth}月 第\${week}週\` };
  }

  executeTurn(action: ActionCommand): TurnResult {
    const result: TurnResult = {
      action, spGained: { batting: 0, pitching: 0, fieldRun: 0, general: 0 },
      hpChange: 0, moodChange: false, event: null, injured: false, injuryTurns: 0,
    };

    // 回復才能チェック
    if (TalentSystem.hasTalent(this.player.talents, 'recovery')) {
      this.player.hp = Math.min(this.player.maxHp, this.player.hp + 5);
    }

    // 気分屋チェック
    if (TalentSystem.hasTalent(this.player.talents, 'moody') && Math.random() < 0.2) {
      const moods: Mood[] = ['worst', 'bad', 'normal', 'good', 'best'];
      this.player.mood = moods[Math.floor(Math.random() * moods.length)];
      result.moodChange = true;
    }

    if (this.injuredTurns > 0) {
      this.injuredTurns--;
      this.player.turn++;
      this.updateYear();
      result.hpChange = 10;
      this.player.hp = Math.min(this.player.maxHp, this.player.hp + 10);
      return result;
    }

    // 体力消費・回復
    const hpCost = ACTION_HP_COST[action];
    result.hpChange = -hpCost;
    this.player.hp = Math.max(0, Math.min(this.player.maxHp, this.player.hp - hpCost));

    // SP獲得（タッグ練習・コンボ対応）
    if (action !== 'rest') {
      const practiceResult = PracticeSystem.calculateFullPractice(action, this.player);
      result.practiceResult = practiceResult;
      result.spGained = practiceResult.totalSP;
      this.player.sp.batting += practiceResult.totalSP.batting;
      this.player.sp.pitching += practiceResult.totalSP.pitching;
      this.player.sp.fieldRun += practiceResult.totalSP.fieldRun;
      this.player.sp.general += practiceResult.totalSP.general;
    }

    // 休息
    if (action === 'rest') {
      if (Math.random() < 0.4) { this.improveMood(); result.moodChange = true; }
    }
    if (action === 'play') {
      this.improveMood(); this.improveMood(); result.moodChange = true;
    }
    // A10: デート
    if (action === 'date') {
      this.improveMood(); result.moodChange = true;
      result.dateResult = RelationshipSystem.processDate(this.player) || undefined;
    }

    // 故障判定（故障持ちは2倍）
    if (action !== 'rest' && action !== 'play' && action !== 'date') {
      let injuryChance = ConditionSystem.getInjuryChance(this.player.hp, action === 'specialTraining');
      if (TalentSystem.hasTalent(this.player.talents, 'injury_prone')) injuryChance *= 2;
      if (Math.random() < injuryChance) {
        result.injured = true;
        const severe = action === 'specialTraining' && Math.random() < 0.3;
        result.injuryTurns = severe ? Phaser.Math.Between(5, 10) : Phaser.Math.Between(1, 3);
        this.injuredTurns = result.injuryTurns;
        if (severe) this.decreaseRandomStat();
      }
    }

    // イベント発生（優先度: 固定 > キャラ固有 > 恋愛 > ランダム）
    result.event = this.eventSystem.checkFixedEvent(this.player)
      || this.eventSystem.checkCharacterEvent(this.player)
      || this.eventSystem.checkRomanceEvent(this.player)
      || this.eventSystem.checkEvent(this.player);

    // 好感度による才能チェック
    const affinityTalent = RelationshipSystem.checkAffinityTalentUnlock(this.player);
    const romanceTalent = RelationshipSystem.checkRomanceTalentUnlock(this.player);
    const newTalent = affinityTalent || romanceTalent;
    if (newTalent && !TalentSystem.hasTalent(this.player.talents, newTalent.id)) {
      this.player.talents.push(newTalent);
      result.talentAcquired = newTalent;
    }

    this.player.turn++;
    this.updateYear();
    return result;
  }

  isTournamentTurn(): ScheduleEvent | null {
    const schedule = this.getCurrentSchedule();
    const { year, month } = schedule;
    if (month === 7 && schedule.week === 3) {
      return { turn: this.player.turn, type: 'tournament', label: \`\${year}年目 夏の地区大会\` };
    }
    if (month === 10 && schedule.week === 2) {
      return { turn: this.player.turn, type: 'tournament', label: \`\${year}年目 秋季大会\` };
    }
    if (month === 12 && schedule.week === 2) {
      return { turn: this.player.turn, type: 'camp', label: \`\${year}年目 冬季合宿\` };
    }
    return null;
  }

  tryRankUp(stat: string): boolean {
    const currentRank = this.getStatRank(stat);
    if (currentRank === 'S') return false;
    // B6: センスによるコスト倍率
    const baseCost = RANK_UP_COST[currentRank];
    const senseMult = TalentSystem.getSPCostMultiplier(this.player.sense);
    const cost = Math.round(baseCost * senseMult);
    const spType = this.getSpType(stat);

    let availableSP = 0;
    if (spType === 'batting') availableSP = this.player.sp.batting + this.player.sp.general;
    else if (spType === 'pitching') availableSP = this.player.sp.pitching + this.player.sp.general;
    else availableSP = this.player.sp.fieldRun + this.player.sp.general;

    if (availableSP < cost) return false;

    let remaining = cost;
    if (spType === 'batting') {
      const from = Math.min(this.player.sp.batting, remaining);
      this.player.sp.batting -= from; remaining -= from;
    } else if (spType === 'pitching') {
      const from = Math.min(this.player.sp.pitching, remaining);
      this.player.sp.pitching -= from; remaining -= from;
    } else {
      const from = Math.min(this.player.sp.fieldRun, remaining);
      this.player.sp.fieldRun -= from; remaining -= from;
    }
    if (remaining > 0) this.player.sp.general -= remaining;

    const newRank = numberToRank(rankToNumber(currentRank) + 1);
    this.setStatRank(stat, newRank);
    this.updateScoutRating();
    return true;
  }

  getStatRank(stat: string): Rank {
    switch (stat) {
      case 'meet': return this.player.meet;
      case 'power': return this.player.power;
      case 'speed': return this.player.speed;
      case 'arm': return this.player.arm;
      case 'fielding': return this.player.fielding;
      case 'control': return this.player.control;
      case 'stamina': return this.player.stamina;
      default: return 'G';
    }
  }

  private setStatRank(stat: string, rank: Rank): void {
    switch (stat) {
      case 'meet': this.player.meet = rank; break;
      case 'power': this.player.power = rank; break;
      case 'speed': this.player.speed = rank; break;
      case 'arm': this.player.arm = rank; break;
      case 'fielding': this.player.fielding = rank; break;
      case 'control': this.player.control = rank; break;
      case 'stamina': this.player.stamina = rank; break;
    }
  }

  private getSpType(stat: string): 'batting' | 'pitching' | 'fieldRun' {
    switch (stat) {
      case 'meet': case 'power': return 'batting';
      case 'control': case 'stamina': return 'pitching';
      default: return 'fieldRun';
    }
  }

  private improveMood(): void {
    const moods: Mood[] = ['worst', 'bad', 'normal', 'good', 'best'];
    const idx = moods.indexOf(this.player.mood);
    if (idx < moods.length - 1) this.player.mood = moods[idx + 1];
  }

  private decreaseRandomStat(): void {
    const stats = ['meet', 'power', 'speed', 'arm', 'fielding'];
    const stat = stats[Math.floor(Math.random() * stats.length)];
    const current = this.getStatRank(stat);
    if (rankToNumber(current) > 0) this.setStatRank(stat, numberToRank(rankToNumber(current) - 1));
  }

  private updateYear(): void {
    this.player.year = Math.min(3, Math.floor((this.player.turn - 1) / TURNS_PER_YEAR) + 1) as 1 | 2 | 3;
  }

  updateScoutRating(): void {
    let total = 0;
    const stats = ['meet', 'power', 'speed', 'arm', 'fielding'];
    for (const s of stats) total += rankToNumber(this.getStatRank(s));
    if (this.player.position === 'pitcher') {
      total += rankToNumber(this.player.control) * 2;
      total += rankToNumber(this.player.stamina) * 2;
      total += Math.floor((this.player.velocity - 130) / 5) * 2;
    }
    // A15: 試合成績ボーナス
    for (const h of this.player.matchHistory) {
      total += h.scoutBonus;
    }
    const talentBonus = this.player.talents.filter(t => t.grade === 'gold').length * 3
      + this.player.talents.filter(t => t.grade === 'blue').length * 1;
    total += talentBonus;
    this.player.scoutRating = Math.min(100, Math.round(total * 2.5));
  }

  saveGame(): void {
    const saveData = {
      player: this.player,
      injuredTurns: this.injuredTurns,
      matchWins: this.matchWins,
      matchLosses: this.matchLosses,
      version: 2,
    };
    localStorage.setItem('diamond-nine-save', JSON.stringify(saveData));
  }

  isGameEnd(): boolean {
    return this.player.turn > TOTAL_TURNS;
  }
}
`);

console.log('Phase 3 complete: RisshiManager');

// ============================================================
// 7. MatchEngine.ts — B10 CPU AI, A11 talent effects, A15 stats tracking
// ============================================================
writeFileSync('src/baseball/MatchEngine.ts', `import { Rank, rankToNumber } from '../utils/constants';
import { NPCPlayer } from '../characters/NPCData';
import { PlayerData, Talent } from '../characters/PlayerData';
import { TalentSystem } from '../risshi/TalentSystem';
import { ConditionSystem } from '../risshi/ConditionSystem';

export interface MatchResult {
  homeTeam: string;
  awayTeam: string;
  homeScore: number;
  awayScore: number;
  inningScores: { home: number[]; away: number[] };
  playerStats: PlayerMatchStats;
}

export interface PlayerMatchStats {
  atBats: number;
  hits: number;
  homeRuns: number;
  rbis: number;
  strikeouts: number;
  inningsPitched: number;
  earnedRuns: number;
  pitchStrikeouts: number;
  walks: number;
}

/**
 * 試合シミュレーションエンジン — B10: CPU AI, A11: 才能反映
 */
export class MatchEngine {
  /**
   * B10: 能力値ベースのハーフイニングシミュレーション
   */
  static simulateHalfInning(teamStrength: number, opponentPitching: number, talents?: Talent[], inning: number = 1): number {
    let runs = 0;
    let outs = 0;
    let runners = 0;
    const talentMod = talents ? TalentSystem.getTeamModifier(talents) : 0;

    while (outs < 3) {
      const hitChance = 0.20 + (teamStrength - opponentPitching) * 0.03 + talentMod;
      const roll = Math.random();

      if (roll < hitChance * 0.1) {
        runs += 1 + runners;
        runners = 0;
      } else if (roll < hitChance * 0.4) {
        if (runners > 0 && Math.random() < 0.4) {
          runs += 1;
          runners = Math.min(3, runners);
        } else {
          runners = Math.min(3, runners + 1);
        }
      } else if (roll < hitChance * 0.6) {
        if (runners >= 3) runs++;
        runners = Math.min(3, runners + 1);
      } else {
        if (runners > 0 && Math.random() < 0.3) {
          if (Math.random() < 0.4) runs++;
        }
        outs++;
      }
    }
    return runs;
  }

  /**
   * 完全オート試合（能力値ベース）
   */
  static simulateFullMatch(homeStrength: number, awayStrength: number, playerData?: PlayerData): MatchResult {
    const home: number[] = [];
    const away: number[] = [];
    const stats: PlayerMatchStats = {
      atBats: 0, hits: 0, homeRuns: 0, rbis: 0, strikeouts: 0,
      inningsPitched: 0, earnedRuns: 0, pitchStrikeouts: 0, walks: 0,
    };

    const talents = playerData?.talents;
    const moodMod = playerData ? ConditionSystem.getBattingModifier(playerData.mood) : 0;
    const adjustedHome = homeStrength + moodMod * 5;

    for (let i = 0; i < 9; i++) {
      away.push(this.simulateHalfInning(awayStrength, adjustedHome, undefined, i + 1));

      if (i === 8) {
        const homeTotal = home.reduce((a, b) => a + b, 0);
        const awayTotal = away.reduce((a, b) => a + b, 0);
        if (homeTotal > awayTotal) break;
      }
      home.push(this.simulateHalfInning(adjustedHome, awayStrength, talents, i + 1));

      // 選手成績シミュ
      if (playerData) {
        if (playerData.position === 'pitcher') {
          stats.inningsPitched++;
          stats.earnedRuns += away[i] || 0;
          stats.pitchStrikeouts += Math.random() < 0.3 ? 1 : 0;
          stats.walks += Math.random() < 0.15 ? 1 : 0;
        } else {
          if (Math.random() < 0.7) {
            stats.atBats++;
            const meetBonus = rankToNumber(playerData.meet) * 0.03 + moodMod;
            const talentBatMod = talents ? TalentSystem.getBattingModifier(talents, false, i + 1) : 0;
            if (Math.random() < 0.22 + meetBonus + talentBatMod) {
              stats.hits++;
              if (Math.random() < 0.08 + rankToNumber(playerData.power) * 0.015) {
                stats.homeRuns++;
                stats.rbis += 1 + Math.floor(Math.random() * 3);
              } else {
                stats.rbis += Math.random() < 0.3 ? 1 : 0;
              }
            } else if (Math.random() < 0.2) {
              stats.strikeouts++;
            }
          }
        }
      }
    }

    const homeScore = home.reduce((a, b) => a + b, 0);
    const awayScore = away.reduce((a, b) => a + b, 0);

    return {
      homeTeam: '', awayTeam: '',
      homeScore, awayScore,
      inningScores: { home, away },
      playerStats: stats,
    };
  }

  static getTeamStrength(members: NPCPlayer[]): number {
    if (members.length === 0) return 5;
    let total = 0;
    for (const m of members) {
      total += rankToNumber(m.meet) + rankToNumber(m.power) + rankToNumber(m.speed);
      total += rankToNumber(m.fielding) + rankToNumber(m.arm);
    }
    return total / members.length;
  }

  /**
   * プレイヤーを含むチーム総合力（A15 評価用）
   */
  static getPlayerTeamStrength(player: PlayerData, teammates: NPCPlayer[]): number {
    const baseStrength = this.getTeamStrength(teammates);
    const playerStrength = (rankToNumber(player.meet) + rankToNumber(player.power) + rankToNumber(player.speed)
      + rankToNumber(player.arm) + rankToNumber(player.fielding)) / 5;
    return (baseStrength * teammates.length + playerStrength) / (teammates.length + 1);
  }
}
`);

console.log('Phase 4 complete: MatchEngine');

// ============================================================
// 8. BattingSystem.ts — B5 Timing, A11 talent effects
// ============================================================
writeFileSync('src/baseball/BattingSystem.ts', `import { rankToNumber, Rank, TimingJudge } from '../utils/constants';
import { PlayerData, PitchType, Talent } from '../characters/PlayerData';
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
`);

console.log('Phase 5 complete: BattingSystem');

// ============================================================
// 9. AudioGenerator.ts — B13 Scene-specific BGM
// ============================================================
writeFileSync('src/utils/AudioGenerator.ts', `/**
 * Web Audio APIを使用してBGM/SEをプログラム生成 — B13: 場面別BGM
 */
export class AudioGenerator {
  private static audioCtx: AudioContext | null = null;

  static getContext(): AudioContext {
    if (!this.audioCtx) this.audioCtx = new AudioContext();
    return this.audioCtx;
  }

  static resume(): void {
    if (this.audioCtx && this.audioCtx.state === 'suspended') this.audioCtx.resume();
  }

  static playHitSound(): void {
    const ctx = this.getContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain); gain.connect(ctx.destination);
    osc.type = 'sine';
    osc.frequency.setValueAtTime(800, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(200, ctx.currentTime + 0.3);
    gain.gain.setValueAtTime(0.5, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.3);
    osc.start(ctx.currentTime); osc.stop(ctx.currentTime + 0.3);
  }

  static playHomerunSound(): void {
    const ctx = this.getContext();
    const osc1 = ctx.createOscillator();
    const gain1 = ctx.createGain();
    osc1.connect(gain1); gain1.connect(ctx.destination);
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(1000, ctx.currentTime);
    osc1.frequency.exponentialRampToValueAtTime(100, ctx.currentTime + 0.5);
    gain1.gain.setValueAtTime(0.6, ctx.currentTime);
    gain1.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.5);
    osc1.start(ctx.currentTime); osc1.stop(ctx.currentTime + 0.5);
    // 歓声風
    const noise = ctx.createBufferSource();
    const bufferSize = ctx.sampleRate * 1;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = (Math.random() * 2 - 1) * 0.1 * (1 - i / bufferSize);
    noise.buffer = buffer;
    const noiseGain = ctx.createGain();
    noise.connect(noiseGain); noiseGain.connect(ctx.destination);
    noiseGain.gain.setValueAtTime(0, ctx.currentTime);
    noiseGain.gain.linearRampToValueAtTime(0.3, ctx.currentTime + 0.2);
    noiseGain.gain.linearRampToValueAtTime(0, ctx.currentTime + 1.5);
    noise.start(ctx.currentTime + 0.1); noise.stop(ctx.currentTime + 1.5);
  }

  static playSwingSound(): void {
    const ctx = this.getContext();
    const noise = ctx.createBufferSource();
    const bufferSize = ctx.sampleRate * 0.15;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize) * 0.3;
    noise.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass'; filter.frequency.value = 2000;
    noise.connect(filter);
    const gain = ctx.createGain();
    filter.connect(gain); gain.connect(ctx.destination);
    gain.gain.setValueAtTime(0.4, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.15);
    noise.start(ctx.currentTime); noise.stop(ctx.currentTime + 0.15);
  }

  static playPitchSound(): void {
    const ctx = this.getContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain); gain.connect(ctx.destination);
    osc.type = 'sine';
    osc.frequency.setValueAtTime(400, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(600, ctx.currentTime + 0.1);
    gain.gain.setValueAtTime(0.2, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.1);
    osc.start(ctx.currentTime); osc.stop(ctx.currentTime + 0.1);
  }

  static playSelectSound(): void {
    const ctx = this.getContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain); gain.connect(ctx.destination);
    osc.type = 'square';
    osc.frequency.setValueAtTime(523, ctx.currentTime);
    osc.frequency.setValueAtTime(659, ctx.currentTime + 0.05);
    gain.gain.setValueAtTime(0.15, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.15);
    osc.start(ctx.currentTime); osc.stop(ctx.currentTime + 0.15);
  }

  static playCursorSound(): void {
    const ctx = this.getContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain); gain.connect(ctx.destination);
    osc.type = 'square';
    osc.frequency.setValueAtTime(440, ctx.currentTime);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.05);
    osc.start(ctx.currentTime); osc.stop(ctx.currentTime + 0.05);
  }

  static playLevelUpSound(): void {
    const ctx = this.getContext();
    const notes = [523, 659, 784, 1047];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain); gain.connect(ctx.destination);
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, ctx.currentTime + i * 0.1);
      gain.gain.setValueAtTime(0.2, ctx.currentTime + i * 0.1);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + i * 0.1 + 0.3);
      osc.start(ctx.currentTime + i * 0.1); osc.stop(ctx.currentTime + i * 0.1 + 0.3);
    });
  }

  /** 才能取得音 (A12) */
  static playTalentAcquireSound(): void {
    const ctx = this.getContext();
    const notes = [392, 523, 659, 784, 1047];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain); gain.connect(ctx.destination);
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, ctx.currentTime + i * 0.15);
      gain.gain.setValueAtTime(0.25, ctx.currentTime + i * 0.15);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + i * 0.15 + 0.4);
      osc.start(ctx.currentTime + i * 0.15); osc.stop(ctx.currentTime + i * 0.15 + 0.4);
    });
  }

  /** B13: タイトルBGM */
  static playTitleBGM(): () => void {
    const ctx = this.getContext();
    const melody = [
      { f: 523, d: 0.3 }, { f: 587, d: 0.3 }, { f: 659, d: 0.3 }, { f: 784, d: 0.6 },
      { f: 659, d: 0.3 }, { f: 523, d: 0.6 }, { f: 440, d: 0.3 }, { f: 523, d: 0.6 },
    ];
    let playing = true;
    const masterGain = ctx.createGain();
    masterGain.gain.value = 0.1; masterGain.connect(ctx.destination);
    const playLoop = () => {
      if (!playing) return;
      let time = ctx.currentTime;
      melody.forEach(note => {
        const osc = ctx.createOscillator();
        const noteGain = ctx.createGain();
        osc.connect(noteGain); noteGain.connect(masterGain);
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(note.f, time);
        noteGain.gain.setValueAtTime(0.3, time);
        noteGain.gain.exponentialRampToValueAtTime(0.01, time + note.d * 0.9);
        osc.start(time); osc.stop(time + note.d);
        time += note.d;
      });
      setTimeout(() => playLoop(), melody.reduce((s, n) => s + n.d * 1000, 0));
    };
    playLoop();
    return () => { playing = false; masterGain.gain.value = 0; };
  }

  /** B13: 練習BGM */
  static playPracticeBGM(): () => void {
    const ctx = this.getContext();
    const melody = [
      { f: 440, d: 0.25 }, { f: 523, d: 0.25 }, { f: 587, d: 0.25 }, { f: 659, d: 0.5 },
      { f: 587, d: 0.25 }, { f: 523, d: 0.25 }, { f: 440, d: 0.5 }, { f: 392, d: 0.25 },
      { f: 440, d: 0.25 }, { f: 523, d: 0.5 }, { f: 587, d: 0.25 }, { f: 523, d: 0.5 },
    ];
    let playing = true;
    const masterGain = ctx.createGain();
    masterGain.gain.value = 0.06; masterGain.connect(ctx.destination);
    const playLoop = () => {
      if (!playing) return;
      let time = ctx.currentTime;
      melody.forEach(note => {
        const osc = ctx.createOscillator();
        const noteGain = ctx.createGain();
        osc.connect(noteGain); noteGain.connect(masterGain);
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(note.f, time);
        noteGain.gain.setValueAtTime(0.25, time);
        noteGain.gain.exponentialRampToValueAtTime(0.01, time + note.d * 0.9);
        osc.start(time); osc.stop(time + note.d);
        time += note.d;
      });
      setTimeout(() => playLoop(), melody.reduce((s, n) => s + n.d * 1000, 0));
    };
    playLoop();
    return () => { playing = false; masterGain.gain.value = 0; };
  }

  /** B13: 試合BGM */
  static playMatchBGM(): () => void {
    const ctx = this.getContext();
    const melody = [
      { f: 659, d: 0.2 }, { f: 784, d: 0.2 }, { f: 880, d: 0.4 }, { f: 784, d: 0.2 },
      { f: 659, d: 0.2 }, { f: 587, d: 0.4 }, { f: 659, d: 0.2 }, { f: 784, d: 0.2 },
      { f: 880, d: 0.2 }, { f: 1047, d: 0.6 }, { f: 880, d: 0.2 }, { f: 784, d: 0.4 },
    ];
    let playing = true;
    const masterGain = ctx.createGain();
    masterGain.gain.value = 0.08; masterGain.connect(ctx.destination);
    const playLoop = () => {
      if (!playing) return;
      let time = ctx.currentTime;
      melody.forEach(note => {
        const osc = ctx.createOscillator();
        const noteGain = ctx.createGain();
        osc.connect(noteGain); noteGain.connect(masterGain);
        osc.type = 'square';
        osc.frequency.setValueAtTime(note.f, time);
        noteGain.gain.setValueAtTime(0.2, time);
        noteGain.gain.exponentialRampToValueAtTime(0.01, time + note.d * 0.9);
        osc.start(time); osc.stop(time + note.d);
        time += note.d;
      });
      setTimeout(() => playLoop(), melody.reduce((s, n) => s + n.d * 1000, 0));
    };
    playLoop();
    return () => { playing = false; masterGain.gain.value = 0; };
  }

  /** B13: イベントBGM */
  static playEventBGM(): () => void {
    const ctx = this.getContext();
    const melody = [
      { f: 392, d: 0.4 }, { f: 440, d: 0.4 }, { f: 523, d: 0.8 },
      { f: 440, d: 0.4 }, { f: 392, d: 0.4 }, { f: 349, d: 0.8 },
    ];
    let playing = true;
    const masterGain = ctx.createGain();
    masterGain.gain.value = 0.06; masterGain.connect(ctx.destination);
    const playLoop = () => {
      if (!playing) return;
      let time = ctx.currentTime;
      melody.forEach(note => {
        const osc = ctx.createOscillator();
        const noteGain = ctx.createGain();
        osc.connect(noteGain); noteGain.connect(masterGain);
        osc.type = 'sine';
        osc.frequency.setValueAtTime(note.f, time);
        noteGain.gain.setValueAtTime(0.2, time);
        noteGain.gain.exponentialRampToValueAtTime(0.01, time + note.d * 0.9);
        osc.start(time); osc.stop(time + note.d);
        time += note.d;
      });
      setTimeout(() => playLoop(), melody.reduce((s, n) => s + n.d * 1000, 0));
    };
    playLoop();
    return () => { playing = false; masterGain.gain.value = 0; };
  }
}
`);

console.log('Phase 6 complete: AudioGenerator');

// ============================================================
// 10. StatusPanel.ts — B12 full status display
// ============================================================
writeFileSync('src/ui/StatusPanel.ts', `import * as Phaser from 'phaser';
import { PlayerData } from '../characters/PlayerData';
import { GAME_WIDTH, COLORS, MOOD_LABELS, POSITION_LABELS, Rank, PITCH_TYPES } from '../utils/constants';

/**
 * ステータス表示パネル — B12: フルステータス（才能+変化球リスト）
 */
export class StatusPanel {
  private scene: Phaser.Scene;
  private container: Phaser.GameObjects.Container;

  constructor(scene: Phaser.Scene, x: number, y: number, player: PlayerData) {
    this.scene = scene;
    this.container = scene.add.container(x, y);
    this.update(player);
  }

  update(player: PlayerData): void {
    this.container.removeAll(true);
    const w = GAME_WIDTH * 0.9;
    const style = { fontFamily: '"M PLUS Rounded 1c", sans-serif', fontSize: '14px', color: '#FFFFFF' };

    let yOff = 10;
    let h = 10;

    // 名前
    this.container.add(this.scene.add.text(10, yOff, \`\${player.name} | \${POSITION_LABELS[player.position]}\`, { ...style, fontSize: '18px', color: '#FFD700' }));
    yOff += 28;

    // やる気
    this.container.add(this.scene.add.text(10, yOff, \`やる気: \${MOOD_LABELS[player.mood]}\`, style));
    yOff += 22;

    // 体力
    this.container.add(this.scene.add.text(10, yOff, '体力:', style));
    this.drawGauge(55, yOff + 2, 150, 14, player.hp / player.maxHp,
      player.hp > 50 ? 0x44FF44 : player.hp > 30 ? COLORS.SP_BATTING : COLORS.HP_LOW);
    this.container.add(this.scene.add.text(210, yOff, \`\${player.hp}/\${player.maxHp}\`, { ...style, fontSize: '12px' }));
    yOff += 22;

    // SP
    const spLabels = [
      { label: '打撃SP', value: player.sp.batting, color: COLORS.SP_BATTING },
      { label: '投球SP', value: player.sp.pitching, color: COLORS.SP_PITCHING },
      { label: '走守SP', value: player.sp.fieldRun, color: COLORS.SP_FIELDRUN },
      { label: '汎用SP', value: player.sp.general, color: COLORS.SP_GENERAL },
    ];
    spLabels.forEach((sp, i) => {
      const tx = 10 + (i % 2) * (w / 2 - 10);
      const ty = yOff + Math.floor(i / 2) * 20;
      this.container.add(this.scene.add.text(tx, ty, \`\${sp.label}: \`, style));
      this.container.add(this.scene.add.text(tx + 65, ty, \`\${sp.value}\`, {
        ...style, color: \`#\${sp.color.toString(16).padStart(6, '0')}\`,
      }));
    });
    yOff += 50;

    // 能力値
    if (player.position === 'pitcher') {
      this.drawStatRow(10, yOff, w, '球速', \`\${player.velocity}km/h\`, this.velocityColor(player.velocity));
      yOff += 18;
      this.drawStatRow(10, yOff, w, '制球', player.control, this.rankColor(player.control));
      yOff += 18;
      this.drawStatRow(10, yOff, w, 'スタミナ', player.stamina, this.rankColor(player.stamina));
      yOff += 18;
    }

    const batStats: Array<{ label: string; value: string; rank: Rank }> = [
      { label: 'ミート', value: player.meet, rank: player.meet },
      { label: 'パワー', value: player.power, rank: player.power },
      { label: '走力', value: player.speed, rank: player.speed },
      { label: '肩力', value: player.arm, rank: player.arm },
      { label: '守備力', value: player.fielding, rank: player.fielding },
    ];
    batStats.forEach((s, i) => {
      const col = i % 3;
      const row = Math.floor(i / 3);
      this.drawStatRow(10 + col * (w / 3 - 5), yOff + row * 18, w / 3, s.label, s.value, this.rankColor(s.rank));
    });
    yOff += 42;

    // 弾道
    this.container.add(this.scene.add.text(10, yOff, \`弾道: \${'●'.repeat(player.trajectory)}\${'○'.repeat(4 - player.trajectory)}\`, { ...style, color: '#FFD700' }));
    yOff += 22;

    // B12: 変化球リスト
    if (player.pitches.length > 0) {
      this.container.add(this.scene.add.text(10, yOff, '── 変化球 ──', { ...style, fontSize: '12px', color: '#FFD700' }));
      yOff += 18;
      player.pitches.forEach((p) => {
        const stars = '★'.repeat(p.level) + '☆'.repeat(5 - p.level);
        this.container.add(this.scene.add.text(10, yOff, \`\${p.name} \${stars}\`, { ...style, fontSize: '12px', color: '#88CCFF' }));
        yOff += 16;
      });
    }

    // B12: 才能リスト
    const talents = player.talents || [];
    if (talents.length > 0) {
      yOff += 5;
      this.container.add(this.scene.add.text(10, yOff, '── 特殊能力 ──', { ...style, fontSize: '12px', color: '#FFD700' }));
      yOff += 18;
      talents.forEach((t) => {
        const gradeColors: Record<string, string> = { gold: '#FFD700', blue: '#4488FF', red: '#FF4444' };
        const color = gradeColors[t.grade] || '#FFFFFF';
        const prefix = t.grade === 'gold' ? '★ ' : t.grade === 'blue' ? '◆ ' : '▼ ';
        this.container.add(this.scene.add.text(10, yOff, \`\${prefix}\${t.name}\`, { ...style, fontSize: '12px', color }));
        yOff += 16;
      });
    }

    // スカウト評価
    yOff += 5;
    this.container.add(this.scene.add.text(10, yOff, \`スカウト評価: \${player.scoutRating}点\`, { ...style, fontSize: '13px', color: '#FFD700' }));
    yOff += 20;

    // センス
    if (player.sense !== 'none') {
      const senseLabel = player.sense === 'positive' ? 'センス○' : 'センス×';
      const senseColor = player.sense === 'positive' ? '#FFD700' : '#FF4444';
      this.container.add(this.scene.add.text(10, yOff, senseLabel, { ...style, fontSize: '13px', color: senseColor }));
      yOff += 20;
    }

    h = yOff + 10;

    // 背景描画
    const bg = this.scene.add.graphics();
    bg.fillStyle(COLORS.CMD_BG, 0.92);
    bg.fillRoundedRect(0, 0, w, h, 10);
    bg.lineStyle(1, COLORS.ACCENT, 0.5);
    bg.strokeRoundedRect(0, 0, w, h, 10);
    this.container.addAt(bg, 0);

    this.container.setDepth(300);
  }

  private drawGauge(x: number, y: number, w: number, h: number, ratio: number, color: number): void {
    const g = this.scene.add.graphics();
    g.fillStyle(0x333333, 1);
    g.fillRect(x, y, w, h);
    g.fillStyle(color, 1);
    g.fillRect(x, y, w * Math.max(0, Math.min(1, ratio)), h);
    this.container.add(g);
  }

  private drawStatRow(x: number, y: number, _w: number, label: string, value: string, color: string): void {
    const style = { fontFamily: '"M PLUS Rounded 1c", sans-serif', fontSize: '13px', color: '#AAAAAA' };
    this.container.add(this.scene.add.text(x, y, \`\${label}:\`, style));
    this.container.add(this.scene.add.text(x + 60, y, value, { ...style, color, fontStyle: 'bold' }));
  }

  private rankColor(rank: Rank): string {
    const colors: Record<Rank, string> = {
      G: '#888888', F: '#AAAAAA', E: '#CCCCCC', D: '#88CC88',
      C: '#44BB44', B: '#4488FF', A: '#FFD700', S: '#FF4444',
    };
    return colors[rank];
  }

  private velocityColor(v: number): string {
    if (v >= 155) return '#FF4444';
    if (v >= 145) return '#FFD700';
    if (v >= 140) return '#4488FF';
    return '#AAAAAA';
  }

  setVisible(visible: boolean): void { this.container.setVisible(visible); }
  destroy(): void { this.container.destroy(); }
}
`);

console.log('Phase 7 complete: StatusPanel');

// ============================================================
// 11. AbilityUpScene.ts — A6/A7 velocity, pitches, trajectory
// ============================================================
writeFileSync('src/scenes/AbilityUpScene.ts', `import * as Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT, COLORS, Rank, rankToNumber, numberToRank, PITCH_TYPES, PitchTypeInfo } from '../utils/constants';
import { PlayerData, PitchType } from '../characters/PlayerData';
import { AudioGenerator } from '../utils/AudioGenerator';
import { EventEffect } from '../animations/EventEffect';
import { TalentSystem } from '../risshi/TalentSystem';

interface AbilityUpSceneData {
  player: PlayerData;
}

export class AbilityUpScene extends Phaser.Scene {
  private player!: PlayerData;
  private scrollY: number = 0;

  constructor() { super({ key: 'AbilityUpScene' }); }

  init(data: AbilityUpSceneData): void { this.player = { ...data.player }; }

  create(): void {
    this.cameras.main.setBackgroundColor(0x1A1A2E);
    this.add.rectangle(GAME_WIDTH / 2, 0, GAME_WIDTH, 80, COLORS.DARK_BG, 0.9).setOrigin(0.5, 0);
    this.add.text(GAME_WIDTH / 2, 30, '能力アップ', {
      fontFamily: '"M PLUS Rounded 1c", sans-serif', fontSize: '24px', color: '#FFD700', fontStyle: 'bold',
    }).setOrigin(0.5);

    const spText = this.add.text(GAME_WIDTH / 2, 60, '', {
      fontFamily: '"M PLUS Rounded 1c", sans-serif', fontSize: '14px', color: '#FFFFFF',
    }).setOrigin(0.5);
    spText.setText(\`打\${this.player.sp.batting} 投\${this.player.sp.pitching} 走守\${this.player.sp.fieldRun} 汎\${this.player.sp.general}\`);

    const senseMult = TalentSystem.getSPCostMultiplier(this.player.sense);
    let y = 95;

    // A6: 球速アップ（投手のみ）
    if (this.player.position === 'pitcher') {
      const velCost = Math.round((20 + (this.player.velocity - 130) * 3) * senseMult);
      const canAffordVel = this.player.sp.pitching + this.player.sp.general >= velCost;
      y = this.drawUpgradeRow(y, \`球速 \${this.player.velocity}km/h → \${this.player.velocity + 1}km/h\`, velCost,
        canAffordVel, () => {
          if (this.consumeSPFrom('pitching', velCost)) {
            this.player.velocity++;
            AudioGenerator.playLevelUpSound();
            EventEffect.playAbilityUp(this, GAME_WIDTH / 2, GAME_HEIGHT / 2);
            this.time.delayedCall(400, () => this.scene.restart({ player: this.player }));
          }
        });
    }

    // 通常能力ランクアップ
    const stats: Array<{ key: string; label: string; spType: 'batting' | 'pitching' | 'fieldRun' }> = [
      { key: 'meet', label: 'ミート', spType: 'batting' },
      { key: 'power', label: 'パワー', spType: 'batting' },
      { key: 'speed', label: '走力', spType: 'fieldRun' },
      { key: 'arm', label: '肩力', spType: 'fieldRun' },
      { key: 'fielding', label: '守備力', spType: 'fieldRun' },
      { key: 'control', label: '制球', spType: 'pitching' },
      { key: 'stamina', label: 'スタミナ', spType: 'pitching' },
    ];

    for (const stat of stats) {
      const current = (this.player as any)[stat.key] as Rank;
      if (!current || rankToNumber(current) >= 7) continue;
      const next = numberToRank(rankToNumber(current) + 1);
      const baseCost = this.calcCost(current);
      const cost = Math.round(baseCost * senseMult);
      const sp = stat.spType === 'batting' ? this.player.sp.batting
        : stat.spType === 'pitching' ? this.player.sp.pitching : this.player.sp.fieldRun;
      const canAfford = sp + this.player.sp.general >= cost;

      y = this.drawUpgradeRow(y, \`\${stat.label} \${current} → \${next}\`, cost, canAfford, () => {
        if (this.consumeSPFrom(stat.spType, cost)) {
          (this.player as any)[stat.key] = next;
          AudioGenerator.playLevelUpSound();
          EventEffect.playAbilityUp(this, GAME_WIDTH / 2, GAME_HEIGHT / 2);
          this.time.delayedCall(400, () => this.scene.restart({ player: this.player }));
        }
      });
    }

    // A6: 弾道アップ
    if (this.player.trajectory < 4) {
      const trajCost = Math.round([0, 30, 60, 100][this.player.trajectory] * senseMult);
      const canAffordTraj = this.player.sp.batting + this.player.sp.general >= trajCost;
      y = this.drawUpgradeRow(y, \`弾道 \${this.player.trajectory} → \${this.player.trajectory + 1}\`, trajCost,
        canAffordTraj, () => {
          if (this.consumeSPFrom('batting', trajCost)) {
            (this.player as any).trajectory = Math.min(4, this.player.trajectory + 1);
            AudioGenerator.playLevelUpSound();
            EventEffect.playAbilityUp(this, GAME_WIDTH / 2, GAME_HEIGHT / 2);
            this.time.delayedCall(400, () => this.scene.restart({ player: this.player }));
          }
        });
    }

    // A7: 変化球追加・レベルアップ
    if (this.player.position === 'pitcher') {
      y += 10;
      this.add.text(GAME_WIDTH / 2, y, '── 変化球 ──', {
        fontFamily: '"M PLUS Rounded 1c", sans-serif', fontSize: '16px', color: '#FFD700',
      }).setOrigin(0.5);
      y += 25;

      // 既存変化球のレベルアップ
      for (const pitch of this.player.pitches) {
        if (pitch.level < 5) {
          const lvlCost = Math.round((20 + pitch.level * 20) * senseMult);
          const canAfford = this.player.sp.pitching + this.player.sp.general >= lvlCost;
          const stars = '★'.repeat(pitch.level) + '☆'.repeat(5 - pitch.level);
          y = this.drawUpgradeRow(y, \`\${pitch.name} \${stars} → Lv\${pitch.level + 1}\`, lvlCost, canAfford, () => {
            if (this.consumeSPFrom('pitching', lvlCost)) {
              pitch.level = Math.min(5, pitch.level + 1) as 1 | 2 | 3 | 4 | 5;
              AudioGenerator.playLevelUpSound();
              this.time.delayedCall(400, () => this.scene.restart({ player: this.player }));
            }
          });
        }
      }

      // 新球種の習得
      const ownedIds = new Set(this.player.pitches.map(p => p.id));
      const availablePitches = Object.entries(PITCH_TYPES)
        .filter(([id]) => id !== 'straight' && !ownedIds.has(id));
      for (const [id, info] of availablePitches) {
        const newCost = Math.round(80 * senseMult);
        const canAfford = this.player.sp.pitching + this.player.sp.general >= newCost;
        y = this.drawUpgradeRow(y, \`新球種: \${info.name}\`, newCost, canAfford, () => {
          if (this.consumeSPFrom('pitching', newCost)) {
            this.player.pitches.push({
              id, name: info.name, category: info.category,
              level: 1, direction: info.direction,
            });
            AudioGenerator.playLevelUpSound();
            EventEffect.playAbilityUp(this, GAME_WIDTH / 2, GAME_HEIGHT / 2);
            this.time.delayedCall(400, () => this.scene.restart({ player: this.player }));
          }
        });
        if (y > GAME_HEIGHT - 120) break;
      }
    }

    // 戻るボタン
    const btnY = GAME_HEIGHT - 50;
    this.add.graphics().fillStyle(COLORS.ACCENT, 0.9).fillRoundedRect(GAME_WIDTH / 2 - 80, btnY - 20, 160, 40, 8);
    this.add.text(GAME_WIDTH / 2, btnY, '戻る', {
      fontFamily: '"M PLUS Rounded 1c", sans-serif', fontSize: '18px', color: '#FFFFFF', fontStyle: 'bold',
    }).setOrigin(0.5);
    this.add.rectangle(GAME_WIDTH / 2, btnY, 160, 40, 0x000000, 0).setInteractive()
      .on('pointerdown', () => {
        AudioGenerator.playSelectSound();
        this.scene.start('RisshiScene', { player: this.player });
      });
  }

  private drawUpgradeRow(y: number, label: string, cost: number, canAfford: boolean, onUp: () => void): number {
    const bg = this.add.graphics();
    bg.fillStyle(0x222244, 0.7);
    bg.fillRoundedRect(20, y, GAME_WIDTH - 40, 44, 6);

    this.add.text(35, y + 6, label, {
      fontFamily: '"M PLUS Rounded 1c", sans-serif', fontSize: '14px', color: '#FFFFFF',
    });
    this.add.text(GAME_WIDTH - 160, y + 6, \`\${cost} SP\`, {
      fontFamily: '"M PLUS Rounded 1c", sans-serif', fontSize: '14px',
      color: canAfford ? '#44FF44' : '#FF4444', fontStyle: 'bold',
    });

    if (canAfford) {
      const btnX = GAME_WIDTH - 55;
      const btnG = this.add.graphics();
      btnG.fillStyle(0x2E8B57, 0.9);
      btnG.fillRoundedRect(btnX - 25, y + 6, 50, 30, 6);
      this.add.text(btnX, y + 21, 'UP', {
        fontFamily: '"M PLUS Rounded 1c", sans-serif', fontSize: '14px', color: '#FFFFFF', fontStyle: 'bold',
      }).setOrigin(0.5);
      this.add.rectangle(btnX, y + 21, 50, 30, 0x000000, 0).setInteractive().on('pointerdown', onUp);
    }
    return y + 50;
  }

  private calcCost(rank: Rank): number {
    const costs: Record<Rank, number> = { G: 15, F: 25, E: 40, D: 60, C: 100, B: 160, A: 250, S: 9999 };
    return costs[rank];
  }

  private consumeSPFrom(type: 'batting' | 'pitching' | 'fieldRun', cost: number): boolean {
    let remaining = cost;
    if (type === 'batting') {
      const from = Math.min(this.player.sp.batting, remaining);
      this.player.sp.batting -= from; remaining -= from;
    } else if (type === 'pitching') {
      const from = Math.min(this.player.sp.pitching, remaining);
      this.player.sp.pitching -= from; remaining -= from;
    } else {
      const from = Math.min(this.player.sp.fieldRun, remaining);
      this.player.sp.fieldRun -= from; remaining -= from;
    }
    if (remaining > 0) {
      if (this.player.sp.general >= remaining) {
        this.player.sp.general -= remaining;
        return true;
      }
      return false;
    }
    return true;
  }
}
`);

console.log('Phase 8 complete: AbilityUpScene');

// ============================================================
// 12. MatchScene.ts — A4/A5 Full 9-inning progression
// ============================================================
writeFileSync('src/scenes/MatchScene.ts', `import * as Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT, COLORS, rankToNumber } from '../utils/constants';
import { PlayerData } from '../characters/PlayerData';
import { MatchEngine, PlayerMatchStats } from '../baseball/MatchEngine';
import { FieldRenderer } from '../baseball/FieldRenderer';
import { AudioGenerator } from '../utils/AudioGenerator';
import { TEAMMATES } from '../characters/NPCData';
import { ALL_TEAMS } from '../characters/NPCData';
import { PlayerGenerator } from '../characters/PlayerGenerator';

interface MatchSceneData {
  player: PlayerData;
  opponentTeamId?: string;
  tournamentRound?: number;
  batResult?: string;
  pitchResult?: string;
  pendingInning?: number;
  pendingIsTop?: boolean;
  pendingPlayerScore?: number[];
  pendingOpponentScore?: number[];
  pendingOuts?: number;
  pendingPlayerStats?: PlayerMatchStats;
}

export class MatchScene extends Phaser.Scene {
  private player!: PlayerData;
  private opponentTeamId: string = 'teisei';
  private tournamentRound: number = 1;
  private inning: number = 1;
  private isTop: boolean = true;
  private playerScore: number[] = [];
  private opponentScore: number[] = [];
  private outs: number = 0;
  private playerStats!: PlayerMatchStats;
  private stopBGM: (() => void) | null = null;
  private scoreContainer: Phaser.GameObjects.Container | null = null;

  constructor() { super({ key: 'MatchScene' }); }

  init(data: MatchSceneData): void {
    this.player = data.player;
    this.opponentTeamId = data.opponentTeamId || 'teisei';
    this.tournamentRound = data.tournamentRound || 1;

    if (data.pendingInning != null) {
      this.inning = data.pendingInning;
      this.isTop = data.pendingIsTop ?? true;
      this.playerScore = data.pendingPlayerScore || new Array(9).fill(0);
      this.opponentScore = data.pendingOpponentScore || new Array(9).fill(0);
      this.outs = data.pendingOuts || 0;
      this.playerStats = data.pendingPlayerStats || this.emptyStats();

      // 打席・投球の結果を処理
      if (data.batResult) this.processBatReturn(data.batResult);
      if (data.pitchResult) this.processPitchReturn(data.pitchResult);
    } else {
      this.playerScore = new Array(9).fill(0);
      this.opponentScore = new Array(9).fill(0);
      this.inning = 1;
      this.isTop = true;
      this.outs = 0;
      this.playerStats = this.emptyStats();
    }
  }

  create(): void {
    this.cameras.main.setBackgroundColor(COLORS.BG_FIELD);
    this.stopBGM = AudioGenerator.playMatchBGM();

    // ヘッダー
    this.add.rectangle(GAME_WIDTH / 2, 40, GAME_WIDTH, 80, COLORS.DARK_BG, 0.9);
    this.add.text(GAME_WIDTH / 2, 15, \`\${this.tournamentRound}回戦\`, {
      fontFamily: '"M PLUS Rounded 1c", sans-serif', fontSize: '16px', color: '#FFD700', fontStyle: 'bold',
    }).setOrigin(0.5);
    this.add.text(GAME_WIDTH / 2, 45, \`星凪高校 vs \${this.getTeamName(this.opponentTeamId)}\`, {
      fontFamily: '"M PLUS Rounded 1c", sans-serif', fontSize: '20px', color: '#FFFFFF', fontStyle: 'bold',
    }).setOrigin(0.5);

    // A5: スコアボード
    this.scoreContainer = FieldRenderer.drawScoreboard(
      this, 15, 90, '星凪高校', this.getTeamName(this.opponentTeamId),
      this.playerScore, this.opponentScore, this.inning,
    );

    // 試合進行
    this.startMatch();
  }

  private getTeamName(id: string): string {
    const names: Record<string, string> = {
      teisei: '帝星学園', hokurei: '北嶺高校', nanyou: '南洋学院',
      kaihin: '海浜高校', nerima: '練馬工業', sakuraoka: '桜丘学院',
      shinonome: '東雲高校', hoshinagi: '星凪高校',
    };
    return names[id] || id;
  }

  private emptyStats(): PlayerMatchStats {
    return { atBats: 0, hits: 0, homeRuns: 0, rbis: 0, strikeouts: 0,
      inningsPitched: 0, earnedRuns: 0, pitchStrikeouts: 0, walks: 0 };
  }

  private startMatch(): void {
    const label = this.add.text(GAME_WIDTH / 2, GAME_HEIGHT * 0.35, '', {
      fontFamily: '"M PLUS Rounded 1c", sans-serif', fontSize: '28px', color: '#FFFFFF', fontStyle: 'bold',
    }).setOrigin(0.5).setDepth(100);
    this.processInning(label);
  }

  private processInning(label: Phaser.GameObjects.Text): void {
    if (this.inning > 9) {
      this.showMatchResult();
      return;
    }

    if (this.isTop) {
      // 表（相手攻撃）
      label.setText(\`\${this.inning}回 表\`);
      this.tweens.add({ targets: label, alpha: { from: 0, to: 1 }, duration: 300 });

      this.time.delayedCall(800, () => {
        // A4: 投手の場合はインタラクティブ操作
        if (this.player.position === 'pitcher' && this.shouldPlayerControl()) {
          this.goToPitchingScene();
          return;
        }
        // CPU シミュレーション
        const teamStr = MatchEngine.getTeamStrength(TEAMMATES);
        const opponentStr = this.getOpponentStrength();
        const runs = MatchEngine.simulateHalfInning(opponentStr, teamStr, undefined, this.inning);
        this.opponentScore[this.inning - 1] = runs;
        this.refreshScoreboard();

        if (this.player.position === 'pitcher') {
          this.playerStats.inningsPitched++;
          this.playerStats.earnedRuns += runs;
        }

        this.isTop = false;
        this.time.delayedCall(600, () => this.processInning(label));
      });
    } else {
      // 裏（自チーム攻撃）
      label.setText(\`\${this.inning}回 裏\`);
      this.tweens.add({ targets: label, alpha: { from: 0, to: 1 }, duration: 300 });

      this.time.delayedCall(800, () => {
        // A4: 野手の場合はインタラクティブ操作
        if (this.player.position !== 'pitcher' && this.shouldPlayerControl()) {
          this.goToBattingScene();
          return;
        }
        const teamStr = MatchEngine.getPlayerTeamStrength(this.player, TEAMMATES);
        const opponentStr = this.getOpponentStrength();
        const runs = MatchEngine.simulateHalfInning(teamStr, opponentStr, this.player.talents, this.inning);
        this.playerScore[this.inning - 1] = runs;
        this.refreshScoreboard();

        if (this.player.position !== 'pitcher') {
          this.playerStats.atBats++;
          if (Math.random() < 0.3) this.playerStats.hits++;
        }

        this.isTop = true;
        this.inning++;
        this.time.delayedCall(600, () => this.processInning(label));
      });
    }
  }

  /** プレイヤーが操作する回かどうか */
  private shouldPlayerControl(): boolean {
    // 1,4,7回に操作
    return this.inning % 3 === 1;
  }

  private goToBattingScene(): void {
    this.stopBGMIfPlaying();
    this.scene.start('BattingScene', {
      player: this.player,
      returnScene: 'MatchScene',
      returnData: {
        player: this.player,
        opponentTeamId: this.opponentTeamId,
        tournamentRound: this.tournamentRound,
        pendingInning: this.inning,
        pendingIsTop: false,
        pendingPlayerScore: [...this.playerScore],
        pendingOpponentScore: [...this.opponentScore],
        pendingOuts: 0,
        pendingPlayerStats: { ...this.playerStats },
      },
    });
  }

  private goToPitchingScene(): void {
    this.stopBGMIfPlaying();
    this.scene.start('PitchingScene', {
      player: this.player,
      inning: this.inning,
      returnScene: 'MatchScene',
      returnData: {
        player: this.player,
        opponentTeamId: this.opponentTeamId,
        tournamentRound: this.tournamentRound,
        pendingInning: this.inning,
        pendingIsTop: true,
        pendingPlayerScore: [...this.playerScore],
        pendingOpponentScore: [...this.opponentScore],
        pendingOuts: 0,
        pendingPlayerStats: { ...this.playerStats },
      },
    });
  }

  private processBatReturn(result: string): void {
    let runsThisInning = 0;
    if (result === 'homerun') { runsThisInning = 1 + Math.floor(Math.random() * 3); this.playerStats.homeRuns++; this.playerStats.hits++; this.playerStats.rbis += runsThisInning; }
    else if (result === 'triple') { runsThisInning = Math.random() < 0.5 ? 1 : 0; this.playerStats.hits++; }
    else if (result === 'double') { runsThisInning = Math.random() < 0.3 ? 1 : 0; this.playerStats.hits++; }
    else if (result === 'single') { this.playerStats.hits++; }
    else if (result === 'strikeout') { this.playerStats.strikeouts++; }
    this.playerStats.atBats++;
    this.playerScore[this.inning - 1] += runsThisInning;
    this.isTop = true;
    this.inning++;
  }

  private processPitchReturn(result: string): void {
    this.playerStats.inningsPitched++;
    if (result === 'inning_over') {
      this.playerStats.pitchStrikeouts += 1;
    } else if (result === 'hit_allowed') {
      this.opponentScore[this.inning - 1] += 1;
      this.playerStats.earnedRuns += 1;
    }
    this.isTop = false;
  }

  private refreshScoreboard(): void {
    if (this.scoreContainer) { this.scoreContainer.destroy(); }
    this.scoreContainer = FieldRenderer.drawScoreboard(
      this, 15, 90, '星凪高校', this.getTeamName(this.opponentTeamId),
      this.playerScore, this.opponentScore, this.inning,
    );
  }

  private getOpponentStrength(): number {
    const team = (globalThis as any).ALL_TEAMS_DATA?.find((t: any) => t.id === this.opponentTeamId);
    return team ? team.strength : 5;
  }

  private showMatchResult(): void {
    const totalPlayer = this.playerScore.reduce((a, b) => a + b, 0);
    const totalOpponent = this.opponentScore.reduce((a, b) => a + b, 0);
    const won = totalPlayer > totalOpponent;

    this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x000000, 0.7).setDepth(200);

    const resultText = won ? '勝利！' : (totalPlayer === totalOpponent ? '引き分け' : '敗北…');
    const resultColor = won ? '#FFD700' : (totalPlayer === totalOpponent ? '#FFFFFF' : '#FF4444');

    if (won) AudioGenerator.playLevelUpSound();

    this.add.text(GAME_WIDTH / 2, GAME_HEIGHT * 0.35, resultText, {
      fontFamily: '"M PLUS Rounded 1c", sans-serif', fontSize: '48px', color: resultColor,
      fontStyle: 'bold', stroke: '#000000', strokeThickness: 4,
    }).setOrigin(0.5).setDepth(201);

    this.add.text(GAME_WIDTH / 2, GAME_HEIGHT * 0.45, \`\${totalPlayer} - \${totalOpponent}\`, {
      fontFamily: '"M PLUS Rounded 1c", sans-serif', fontSize: '32px', color: '#FFFFFF', fontStyle: 'bold',
    }).setOrigin(0.5).setDepth(201);

    // A16: スカウト登場演出
    if (won && this.player.scoutRating >= 30) {
      this.showScoutAppearance();
    }

    const btnY = GAME_HEIGHT * 0.6;
    this.add.graphics().fillStyle(COLORS.ACCENT, 0.9).fillRoundedRect(
      GAME_WIDTH / 2 - 80, btnY - 20, 160, 40, 8).setDepth(201);
    this.add.text(GAME_WIDTH / 2, btnY, '続ける', {
      fontFamily: '"M PLUS Rounded 1c", sans-serif', fontSize: '18px', color: '#FFFFFF', fontStyle: 'bold',
    }).setOrigin(0.5).setDepth(202);

    this.add.rectangle(GAME_WIDTH / 2, btnY, 160, 40, 0x000000, 0).setInteractive().setDepth(203)
      .on('pointerdown', () => {
        AudioGenerator.playSelectSound();
        this.stopBGMIfPlaying();
        // A15: 試合成績をmatchHistoryに追加
        this.player.matchHistory.push({
          won, playerHits: this.playerStats.hits, playerHR: this.playerStats.homeRuns,
          playerRBI: this.playerStats.rbis, playerStrikeouts: this.playerStats.strikeouts,
          inningsPitched: this.playerStats.inningsPitched, earnedRuns: this.playerStats.earnedRuns,
          scoutBonus: won ? 3 + this.playerStats.hits + this.playerStats.homeRuns * 3 : 1,
        });
        this.scene.start('ResultScene', {
          player: this.player, won,
          playerScore: this.playerScore, opponentScore: this.opponentScore,
          opponentTeamId: this.opponentTeamId, tournamentRound: this.tournamentRound,
          playerStats: this.playerStats,
        });
      });
  }

  /** A16: スカウト登場演出 */
  private showScoutAppearance(): void {
    const scoutText = this.add.text(GAME_WIDTH - 20, GAME_HEIGHT * 0.25, '👀', {
      fontFamily: '"M PLUS Rounded 1c", sans-serif', fontSize: '32px',
    }).setOrigin(1, 0.5).setDepth(220).setAlpha(0);

    this.tweens.add({ targets: scoutText, alpha: 1, x: GAME_WIDTH - 40, duration: 800, ease: 'Power2' });

    const scoutLabel = this.add.text(GAME_WIDTH - 50, GAME_HEIGHT * 0.30, 'スカウトが注目している…', {
      fontFamily: '"M PLUS Rounded 1c", sans-serif', fontSize: '12px', color: '#FFD700',
    }).setOrigin(1, 0.5).setDepth(220).setAlpha(0);

    this.tweens.add({ targets: scoutLabel, alpha: 1, duration: 600, delay: 500 });
  }

  private stopBGMIfPlaying(): void {
    if (this.stopBGM) { this.stopBGM(); this.stopBGM = null; }
  }
}
`);

console.log('Phase 9 complete: MatchScene');

// ============================================================
// 13. EndingScene.ts — A17 Multi-ending
// ============================================================
writeFileSync('src/scenes/EndingScene.ts', `import * as Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT, COLORS, rankToNumber, POSITION_LABELS } from '../utils/constants';
import { PlayerData } from '../characters/PlayerData';
import { AudioGenerator } from '../utils/AudioGenerator';
import { EventEffect } from '../animations/EventEffect';
import { PlayerGenerator } from '../characters/PlayerGenerator';

interface EndingSceneData {
  player: PlayerData;
  matchWins?: number;
  matchLosses?: number;
}

interface EndingResult {
  type: 'first_round' | 'middle_round' | 'late_round' | 'undrafted' | 'team_champion';
  round: number;
  team: string;
  message: string;
}

export class EndingScene extends Phaser.Scene {
  private player!: PlayerData;
  private matchWins: number = 0;

  constructor() { super({ key: 'EndingScene' }); }

  init(data: EndingSceneData): void {
    this.player = data.player;
    this.matchWins = data.matchWins || this.player.matchHistory.filter(h => h.won).length;
  }

  create(): void {
    this.cameras.main.setBackgroundColor(0x0A0A1E);

    const evaluation = this.calcEvaluation();
    const ending = this.getEnding(evaluation);

    // タイトル
    this.add.text(GAME_WIDTH / 2, 50, '育成完了', {
      fontFamily: '"M PLUS Rounded 1c", sans-serif', fontSize: '28px', color: '#FFD700',
      fontStyle: 'bold', stroke: '#000000', strokeThickness: 3,
    }).setOrigin(0.5);

    // キャラ表示
    const charKey = 'ending_player';
    PlayerGenerator.generateTexture(this, charKey, {
      teamId: 'hoshinagi', hairColor: this.player.hairColor || '#333333',
      eyeType: this.player.eyeType, browType: this.player.browType,
      expression: ending.type !== 'undrafted' ? 'happy' : 'sad',
      hasGlove: this.player.position === 'pitcher',
      hasBat: this.player.position !== 'pitcher',
      isLeftHanded: this.player.throwHand === 'left',
    }, 3);
    this.add.image(GAME_WIDTH / 2, 160, charKey);

    // 選手名
    this.add.text(GAME_WIDTH / 2, 230, this.player.name, {
      fontFamily: '"M PLUS Rounded 1c", sans-serif', fontSize: '22px', color: '#FFFFFF', fontStyle: 'bold',
    }).setOrigin(0.5);
    this.add.text(GAME_WIDTH / 2, 258, \`\${POSITION_LABELS[this.player.position]} | \${this.player.throwHand === 'left' ? '左' : '右'}投\${this.player.batHand === 'left' ? '左' : this.player.batHand === 'right' ? '右' : '両'}打\`, {
      fontFamily: '"M PLUS Rounded 1c", sans-serif', fontSize: '14px', color: '#AAAAAA',
    }).setOrigin(0.5);

    // 能力サマリー
    this.drawAbilitySummary(290);

    // スカウト評価
    this.add.text(GAME_WIDTH / 2, 530, \`スカウト評価: \${evaluation}点\`, {
      fontFamily: '"M PLUS Rounded 1c", sans-serif', fontSize: '20px', color: '#FFD700', fontStyle: 'bold',
    }).setOrigin(0.5);

    // 試合成績
    this.add.text(GAME_WIDTH / 2, 555, \`通算成績: \${this.matchWins}勝\`, {
      fontFamily: '"M PLUS Rounded 1c", sans-serif', fontSize: '14px', color: '#AAAAAA',
    }).setOrigin(0.5);

    // A17: マルチエンディング
    this.showEndingResult(ending, 580);

    // 才能
    this.drawTalents(730);

    this.createEndButtons();

    if (ending.type !== 'undrafted') EventEffect.playVictory(this);
  }

  private calcEvaluation(): number {
    let score = 0;
    const stats: Array<keyof PlayerData> = ['control', 'stamina', 'meet', 'power', 'speed', 'arm', 'fielding'];
    stats.forEach((stat) => {
      const val = this.player[stat] as string;
      if (val) score += rankToNumber(val as any) * 3;
    });
    (this.player.talents || []).forEach((t) => {
      if (t.grade === 'gold') score += 8;
      else if (t.grade === 'blue') score += 3;
    });
    // 試合ボーナス
    score += this.matchWins * 3;
    for (const h of this.player.matchHistory) {
      score += h.scoutBonus;
    }
    return Math.min(100, score);
  }

  /** A17: マルチエンディング分岐 */
  private getEnding(evaluation: number): EndingResult {
    // 甲子園優勝エンディング
    if (this.matchWins >= 6 && evaluation >= 70) {
      return { type: 'team_champion', round: 1, team: '甲子園優勝チーム', message: '甲子園優勝＆ドラフト1位！最高の結末だ！' };
    }
    if (evaluation >= 80) return { type: 'first_round', round: 1, team: 'プロ球団A', message: 'ドラフト1位指名！夢のプロ野球生活が始まる！' };
    if (evaluation >= 65) return { type: 'middle_round', round: 3, team: 'プロ球団B', message: 'ドラフト中位指名！プロの世界で這い上がれ！' };
    if (evaluation >= 50) return { type: 'late_round', round: 5, team: 'プロ球団C', message: 'ドラフト下位指名。ここからが本当の勝負だ。' };
    if (evaluation >= 35) return { type: 'late_round', round: 8, team: 'プロ球団D', message: '育成ドラフト指名。支配下を目指して頑張れ！' };
    return { type: 'undrafted', round: 0, team: '', message: '指名漏れ…だが野球人生はまだ終わらない。大学で再挑戦だ！' };
  }

  private showEndingResult(result: EndingResult, y: number): void {
    if (result.type !== 'undrafted') {
      const title = result.type === 'team_champion' ? '甲子園優勝 × ドラフト1位！！' : \`ドラフト\${result.round}位指名！\`;
      const color = result.round <= 2 ? '#FFD700' : '#44FF44';
      this.add.text(GAME_WIDTH / 2, y, title, {
        fontFamily: '"M PLUS Rounded 1c", sans-serif', fontSize: '24px', color, fontStyle: 'bold',
      }).setOrigin(0.5);
      this.add.text(GAME_WIDTH / 2, y + 32, result.message, {
        fontFamily: '"M PLUS Rounded 1c", sans-serif', fontSize: '13px', color: '#CCCCCC',
        wordWrap: { width: GAME_WIDTH * 0.8 }, align: 'center',
      }).setOrigin(0.5);
    } else {
      this.add.text(GAME_WIDTH / 2, y, '指名漏れ…', {
        fontFamily: '"M PLUS Rounded 1c", sans-serif', fontSize: '22px', color: '#FF6666', fontStyle: 'bold',
      }).setOrigin(0.5);
      this.add.text(GAME_WIDTH / 2, y + 28, result.message, {
        fontFamily: '"M PLUS Rounded 1c", sans-serif', fontSize: '13px', color: '#AAAAAA',
        wordWrap: { width: GAME_WIDTH * 0.8 }, align: 'center',
      }).setOrigin(0.5);
    }
  }

  private drawAbilitySummary(startY: number): void {
    const isPitcher = this.player.position === 'pitcher';
    const items: Array<{ label: string; value: string }> = isPitcher
      ? [{ label: '球速', value: String(this.player.velocity) }, { label: '制球', value: String(this.player.control) }, { label: 'スタミナ', value: String(this.player.stamina) }, { label: 'ミート', value: String(this.player.meet) }, { label: 'パワー', value: String(this.player.power) }, { label: '走力', value: String(this.player.speed) }]
      : [{ label: 'ミート', value: String(this.player.meet) }, { label: 'パワー', value: String(this.player.power) }, { label: '走力', value: String(this.player.speed) }, { label: '肩力', value: String(this.player.arm) }, { label: '守備力', value: String(this.player.fielding) }];

    const cols = 3;
    const cellW = (GAME_WIDTH - 60) / cols;
    const cellH = 60;
    items.forEach((item, i) => {
      const col = i % cols;
      const row = Math.floor(i / cols);
      const x = 30 + col * cellW + cellW / 2;
      const y = startY + row * cellH;
      this.add.text(x, y, item.label, { fontFamily: '"M PLUS Rounded 1c", sans-serif', fontSize: '12px', color: '#888888' }).setOrigin(0.5);
      this.add.text(x, y + 22, item.value, { fontFamily: '"M PLUS Rounded 1c", sans-serif', fontSize: '24px', color: this.getRankColor(item.value), fontStyle: 'bold' }).setOrigin(0.5);
    });
  }

  private getRankColor(rank: string): string {
    const colors: Record<string, string> = { G: '#888888', F: '#AAAAAA', E: '#66CCFF', D: '#44FF44', C: '#FFFF44', B: '#FF8844', A: '#FF4444', S: '#FFD700' };
    return colors[rank] || '#FFFFFF';
  }

  private drawTalents(startY: number): void {
    const talents = this.player.talents || [];
    if (talents.length === 0) return;
    this.add.text(GAME_WIDTH / 2, startY, '── 特殊能力 ──', { fontFamily: '"M PLUS Rounded 1c", sans-serif', fontSize: '14px', color: '#FFD700' }).setOrigin(0.5);
    talents.forEach((talent, i) => {
      const gradeColors: Record<string, string> = { gold: '#FFD700', blue: '#4488FF', red: '#FF4444' };
      const color = gradeColors[talent.grade] || '#FFFFFF';
      const prefix = talent.grade === 'gold' ? '★ ' : talent.grade === 'blue' ? '◆ ' : '▼ ';
      this.add.text(GAME_WIDTH / 2, startY + 25 + i * 22, \`\${prefix}\${talent.name}\`, { fontFamily: '"M PLUS Rounded 1c", sans-serif', fontSize: '13px', color }).setOrigin(0.5);
    });
  }

  private createEndButtons(): void {
    this.makeButton(GAME_WIDTH / 2, GAME_HEIGHT - 110, 'もう一度遊ぶ', () => { AudioGenerator.playSelectSound(); this.scene.start('CharacterCreateScene'); });
    this.makeButton(GAME_WIDTH / 2, GAME_HEIGHT - 55, 'タイトルに戻る', () => { AudioGenerator.playSelectSound(); this.scene.start('TitleScene'); });
  }

  private makeButton(x: number, y: number, text: string, callback: () => void): void {
    const w = 220; const h = 42;
    this.add.graphics().fillStyle(COLORS.ACCENT, 0.85).fillRoundedRect(x - w / 2, y - h / 2, w, h, 8);
    this.add.text(x, y, text, { fontFamily: '"M PLUS Rounded 1c", sans-serif', fontSize: '16px', color: '#FFFFFF', fontStyle: 'bold' }).setOrigin(0.5);
    this.add.rectangle(x, y, w, h, 0x000000, 0).setInteractive().on('pointerdown', callback);
  }
}
`);

console.log('Phase 10 complete: EndingScene');
console.log('All phases complete!');
