import { rankToNumber } from '../utils/constants';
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
