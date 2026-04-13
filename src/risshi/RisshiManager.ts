import { PlayerData, SkillPoints, Talent } from '../characters/PlayerData';
import {
  ActionCommand, ACTION_HP_COST,
  TOTAL_TURNS, TURNS_PER_YEAR,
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

function randomBetween(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

export class RisshiManager {
  player: PlayerData;
  private eventSystem: EventSystem;
  /** 試合戦績 */
  matchWins: number = 0;
  matchLosses: number = 0;

  get injuredTurns(): number { return this.player.injuredTurns; }
  set injuredTurns(v: number) { this.player.injuredTurns = v; }

  constructor(player: PlayerData) {
    this.player = player;
    // v1 セーブ互換
    if (this.player.injuredTurns == null) this.player.injuredTurns = 0;
    this.eventSystem = new EventSystem();
  }

  getCurrentSchedule(): { year: number; month: number; week: number; label: string } {
    const turn = this.player.turn;
    const year = Math.min(3, Math.floor((turn - 1) / TURNS_PER_YEAR) + 1) as 1 | 2 | 3;
    const turnInYear = ((turn - 1) % TURNS_PER_YEAR);
    const month = Math.floor(turnInYear / 4) + 4;
    const week = (turnInYear % 4) + 1;
    const displayMonth = ((month - 1) % 12) + 1;
    return { year, month: displayMonth, week, label: `${year}年目 ${displayMonth}月 第${week}週` };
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
        result.injuryTurns = severe ? randomBetween(5, 10) : randomBetween(1, 3);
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
      return { turn: this.player.turn, type: 'tournament', label: `${year}年目 夏の地区大会` };
    }
    if (month === 10 && schedule.week === 2) {
      return { turn: this.player.turn, type: 'tournament', label: `${year}年目 秋季大会` };
    }
    if (month === 12 && schedule.week === 2) {
      return { turn: this.player.turn, type: 'camp', label: `${year}年目 冬季合宿` };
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
