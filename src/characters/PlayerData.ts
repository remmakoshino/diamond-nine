import { Rank, Mood, Position, PitchCategory, TalentGrade, ActionCommand, SenseType } from '../utils/constants';

export interface PitchType {
  id: string;
  name: string;
  category: PitchCategory;
  level: 1 | 2 | 3 | 4 | 5;
  direction: { x: number; y: number };
}

export interface SkillPoints {
  batting: number;
  pitching: number;
  fieldRun: number;
  general: number;
}

export interface TalentEffect {
  stat?: string;
  modifier?: number;
  description: string;
}

export interface Talent {
  id: string;
  name: string;
  grade: TalentGrade;
  description: string;
  effect: TalentEffect;
}

export interface Relationship {
  npcId: string;
  affinity: number;
  events: string[];
}

export interface MatchHistoryEntry {
  won: boolean;
  playerHits: number;
  playerHR: number;
  playerRBI: number;
  playerStrikeouts: number;
  inningsPitched: number;
  earnedRuns: number;
  scoutBonus: number;
}

export interface PlayerData {
  name: string;
  position: Position;
  throwHand: 'left' | 'right';
  batHand: 'left' | 'right' | 'switch';

  // 投手能力
  velocity: number;
  control: Rank;
  stamina: Rank;
  pitches: PitchType[];

  // 野手能力
  trajectory: 1 | 2 | 3 | 4;
  meet: Rank;
  power: Rank;
  speed: Rank;
  arm: Rank;
  fielding: Rank;

  // 育成パラメータ
  hp: number;
  maxHp: number;
  mood: Mood;
  sp: SkillPoints;

  // 才能
  talents: Talent[];

  // 立志モード
  year: 1 | 2 | 3;
  turn: number;
  scoutRating: number;
  relationships: Relationship[];

  // センス
  sense: SenseType;

  // 故障
  injuredTurns: number;

  // 試合履歴
  matchHistory: MatchHistoryEntry[];

  // パーソナル
  hairColor: string;
  eyeType: number;
  browType: number;
}

export function createDefaultPitcher(name: string): PlayerData {
  return {
    name,
    position: 'pitcher',
    throwHand: 'right',
    batHand: 'right',
    velocity: 130,
    control: 'F',
    stamina: 'F',
    pitches: [{
      id: 'slider',
      name: 'スライダー',
      category: 'slider',
      level: 1,
      direction: { x: -1, y: 0.3 },
    }],
    trajectory: 2,
    meet: 'G',
    power: 'G',
    speed: 'F',
    arm: 'F',
    fielding: 'F',
    hp: 100,
    maxHp: 100,
    mood: 'normal',
    sp: { batting: 0, pitching: 0, fieldRun: 0, general: 0 },
    talents: [],
    year: 1,
    turn: 1,
    scoutRating: 0,
    relationships: [],
    sense: 'none',
    injuredTurns: 0,
    matchHistory: [],
    hairColor: '#333333',
    eyeType: 0,
    browType: 0,
  };
}

export function createDefaultBatter(name: string): PlayerData {
  return {
    name,
    position: 'outfielder',
    throwHand: 'right',
    batHand: 'right',
    velocity: 120,
    control: 'G',
    stamina: 'G',
    pitches: [],
    trajectory: 2,
    meet: 'F',
    power: 'F',
    speed: 'F',
    arm: 'F',
    fielding: 'F',
    hp: 100,
    maxHp: 100,
    mood: 'normal',
    sp: { batting: 0, pitching: 0, fieldRun: 0, general: 0 },
    talents: [],
    year: 1,
    turn: 1,
    scoutRating: 0,
    relationships: [],
    sense: 'none',
    injuredTurns: 0,
    matchHistory: [],
    hairColor: '#333333',
    eyeType: 0,
    browType: 0,
  };
}
