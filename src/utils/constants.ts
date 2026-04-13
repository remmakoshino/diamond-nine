// ゲーム定数
export const GAME_WIDTH = 720;
export const GAME_HEIGHT = 1280;

// ランク定義
export type Rank = 'G' | 'F' | 'E' | 'D' | 'C' | 'B' | 'A' | 'S';
export const RANKS: Rank[] = ['G', 'F', 'E', 'D', 'C', 'B', 'A', 'S'];

export function rankToNumber(rank: Rank): number {
  return RANKS.indexOf(rank);
}

export function numberToRank(n: number): Rank {
  return RANKS[Math.max(0, Math.min(n, RANKS.length - 1))];
}

// ランクアップに必要なSP
export const RANK_UP_COST: Record<Rank, number> = {
  G: 10, F: 20, E: 40, D: 60, C: 100, B: 150, A: 250, S: 9999
};

// やる気
export type Mood = 'best' | 'good' | 'normal' | 'bad' | 'worst';
export const MOOD_LABELS: Record<Mood, string> = {
  best: '絶好調🔥🔥', good: '好調🔥', normal: '普通', bad: '不調💧', worst: '絶不調💧💧'
};
export const MOOD_SP_MULTIPLIER: Record<Mood, number> = {
  best: 1.5, good: 1.2, normal: 1.0, bad: 0.8, worst: 0.5
};
export const MOOD_STAT_MODIFIER: Record<Mood, number> = {
  best: 0.10, good: 0.05, normal: 0, bad: -0.05, worst: -0.10
};

// ポジション
export type Position = 'pitcher' | 'catcher' | 'infielder' | 'outfielder';
export const POSITION_LABELS: Record<Position, string> = {
  pitcher: '投手', catcher: '捕手', infielder: '内野手', outfielder: '外野手'
};

// カラーパレット
export const COLORS = {
  MAIN: 0x1B3A6B,
  SUB: 0x2E8B57,
  ACCENT: 0xFFD700,
  BG_MENU: 0x0D1117,
  BG_FIELD: 0x4CAF50,
  TEXT: 0xFFFFFF,
  HP_LOW: 0xFF4444,
  HP_HEAL: 0x44FF44,
  SP_BATTING: 0xFF8C00,
  SP_PITCHING: 0x00BCD4,
  SP_FIELDRUN: 0xAEEA00,
  SP_GENERAL: 0x9C27B0,
  STAMINA: 0xFFC107,
  CURSOR: 0xFF0000,
  STRIKE_ZONE: 0xFFFFFF,
  CMD_BG: 0x0D1117,
  MOOD_MAX: 0xFF6B35,
  MOOD_MIN: 0x6C7A89,
  DARK_BG: 0x0D1117,
  FIELD_GREEN: 0x4CAF50,
};

// チームカラー
export interface TeamColors {
  main: number;
  sub: number;
  name: string;
}

export const TEAM_COLORS: Record<string, TeamColors> = {
  hoshinagi: { main: 0x1B2A4A, sub: 0xFFFFFF, name: '星凪高校' },
  teisei: { main: 0x1A1A2E, sub: 0xDC143C, name: '帝星学園' },
  hokurei: { main: 0x87CEEB, sub: 0xFFFFFF, name: '北嶺高校' },
  nanyou: { main: 0xFFFDD0, sub: 0x228B22, name: '南洋学院' },
  kaihin: { main: 0x4169E1, sub: 0xFFD700, name: '海浜高校' },
  nerima: { main: 0x808080, sub: 0x2F2F2F, name: '練馬工業' },
  sakuraoka: { main: 0xFFB6C1, sub: 0xFFFFFF, name: '桜丘学院' },
  shinonome: { main: 0x6A0DAD, sub: 0xDAA520, name: '東雲高校' },
};

// 球種カテゴリ
export type PitchCategory = 'fastball' | 'slider' | 'curve' | 'fork' | 'sinker' | 'shoot';

export interface PitchTypeInfo {
  name: string;
  category: PitchCategory;
  direction: { x: number; y: number };
  speedFactor: number; // 1.0 = ストレートと同速
  description: string;
}

export const PITCH_TYPES: Record<string, PitchTypeInfo> = {
  straight: { name: 'ストレート', category: 'fastball', direction: { x: 0, y: 0 }, speedFactor: 1.0, description: '基本球。球速が最も速い' },
  twoseam: { name: 'ツーシーム', category: 'fastball', direction: { x: 0.3, y: 0.2 }, speedFactor: 0.95, description: '手元で動く直球' },
  slider: { name: 'スライダー', category: 'slider', direction: { x: -1, y: 0.3 }, speedFactor: 0.85, description: '横に滑る変化球' },
  cutter: { name: 'カットボール', category: 'slider', direction: { x: -0.5, y: 0.1 }, speedFactor: 0.92, description: '小さく鋭く横変化' },
  curve: { name: 'カーブ', category: 'curve', direction: { x: -0.5, y: 1 }, speedFactor: 0.72, description: '大きな弧を描く' },
  slowCurve: { name: 'スローカーブ', category: 'curve', direction: { x: -0.4, y: 1.2 }, speedFactor: 0.6, description: '極端に遅い変化球' },
  fork: { name: 'フォーク', category: 'fork', direction: { x: 0, y: 1.2 }, speedFactor: 0.82, description: '打者手前で急落下' },
  changeup: { name: 'チェンジアップ', category: 'fork', direction: { x: 0.1, y: 0.6 }, speedFactor: 0.75, description: '球速差でタイミング外し' },
  sinker: { name: 'シンカー', category: 'sinker', direction: { x: 0.8, y: 0.8 }, speedFactor: 0.83, description: '沈みながら利き腕方向に変化' },
  shoot: { name: 'シュート', category: 'shoot', direction: { x: 1, y: 0.2 }, speedFactor: 0.88, description: '利き腕方向に鋭く曲がる' },
};

// 才能グレード
export type TalentGrade = 'gold' | 'blue' | 'red';

// センスタイプ
export type SenseType = 'positive' | 'negative' | 'none';

// タイミング判定
export type TimingJudge = 'early' | 'just' | 'late';

// 打撃判定結果
export type BatResult = 'perfect' | 'good' | 'hit' | 'miss' | 'looking';

// 行動コマンド
export type ActionCommand = 'battingPractice' | 'pitchingPractice' | 'runFieldPractice' | 'strengthTraining' | 'rest' | 'play' | 'date' | 'specialTraining';

export const ACTION_LABELS: Record<ActionCommand, string> = {
  battingPractice: '打撃練習',
  pitchingPractice: '投球練習',
  runFieldPractice: '走守練習',
  strengthTraining: '筋力トレーニング',
  rest: '休息',
  play: '遊ぶ',
  date: 'デート',
  specialTraining: '特訓',
};

export const ACTION_HP_COST: Record<ActionCommand, number> = {
  battingPractice: 15,
  pitchingPractice: 15,
  runFieldPractice: 15,
  strengthTraining: 25,
  rest: -30,
  play: 5,
  date: 5,
  specialTraining: 35,
};

// 行動で獲得するSP
export interface SPGain {
  batting: number;
  pitching: number;
  fieldRun: number;
  general: number;
}

export const ACTION_SP_GAIN: Record<ActionCommand, SPGain> = {
  battingPractice: { batting: 15, pitching: 0, fieldRun: 0, general: 3 },
  pitchingPractice: { batting: 0, pitching: 15, fieldRun: 0, general: 3 },
  runFieldPractice: { batting: 0, pitching: 0, fieldRun: 15, general: 3 },
  strengthTraining: { batting: 8, pitching: 8, fieldRun: 5, general: 5 },
  rest: { batting: 0, pitching: 0, fieldRun: 0, general: 0 },
  play: { batting: 0, pitching: 0, fieldRun: 0, general: 2 },
  date: { batting: 0, pitching: 0, fieldRun: 0, general: 5 },
  specialTraining: { batting: 12, pitching: 12, fieldRun: 12, general: 8 },
};

// ターン数
export const TOTAL_TURNS = 150;
export const TURNS_PER_YEAR = 50;

// キャラ描画定数
export const CHAR_HEAD_RADIUS = 28;
export const CHAR_BODY_HEIGHT = 26;
export const CHAR_TOTAL_HEIGHT = CHAR_HEAD_RADIUS * 2 + CHAR_BODY_HEIGHT;
export const SKIN_COLOR = '#FFE0BD';
