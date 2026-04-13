import { Rank, Position } from '../utils/constants';
import { PitchType } from './PlayerData';

export interface NPCPlayer {
  id: string;
  name: string;
  position: Position;
  team: string;
  personality: string;
  role: string;
  imageColor: string;

  velocity: number;
  control: Rank;
  stamina: Rank;
  pitches: PitchType[];

  meet: Rank;
  power: Rank;
  speed: Rank;
  arm: Rank;
  fielding: Rank;
  trajectory: 1 | 2 | 3 | 4;

  hairColor: string;
  eyeType: number;
  browType: number;
}

// 星凪高校チームメイト
export const TEAMMATES: NPCPlayer[] = [
  {
    id: 'asahina',
    name: '朝比奈 陽太',
    position: 'outfielder',
    team: 'hoshinagi',
    personality: '明るく元気。ムードメーカー',
    role: '俊足の1番打者',
    imageColor: '#FF8C00',
    velocity: 120, control: 'F', stamina: 'F',
    pitches: [],
    meet: 'D', power: 'E', speed: 'B', arm: 'E', fielding: 'D',
    trajectory: 2,
    hairColor: '#FF8C00', eyeType: 1, browType: 0,
  },
  {
    id: 'takamiya',
    name: '鷹宮 凛',
    position: 'catcher',
    team: 'hoshinagi',
    personality: '冷静沈着。頭脳派',
    role: '女房役',
    imageColor: '#1B3A5C',
    velocity: 115, control: 'E', stamina: 'E',
    pitches: [],
    meet: 'C', power: 'D', speed: 'E', arm: 'C', fielding: 'C',
    trajectory: 2,
    hairColor: '#1B3A5C', eyeType: 2, browType: 1,
  },
  {
    id: 'muto',
    name: '武藤 剛',
    position: 'infielder',
    team: 'hoshinagi',
    personality: '豪快でおおらか',
    role: 'パワーヒッター',
    imageColor: '#8B0000',
    velocity: 110, control: 'G', stamina: 'F',
    pitches: [],
    meet: 'E', power: 'B', speed: 'F', arm: 'D', fielding: 'E',
    trajectory: 3,
    hairColor: '#4A2800', eyeType: 0, browType: 2,
  },
  {
    id: 'seto',
    name: '瀬戸 純',
    position: 'pitcher',
    team: 'hoshinagi',
    personality: '真面目で努力家',
    role: 'オールラウンダー',
    imageColor: '#2E8B57',
    velocity: 135, control: 'D', stamina: 'D',
    pitches: [{ id: 'curve', name: 'カーブ', category: 'curve', level: 2, direction: { x: -0.5, y: 1 } }],
    meet: 'D', power: 'D', speed: 'D', arm: 'D', fielding: 'D',
    trajectory: 2,
    hairColor: '#2E4A2E', eyeType: 3, browType: 0,
  },
];

// ライバル校選手
export const RIVALS: NPCPlayer[] = [
  {
    id: 'ryuzaki',
    name: '龍崎 翔',
    position: 'pitcher',
    team: 'teisei',
    personality: '自信家。実力は本物',
    role: 'エース投手',
    imageColor: '#DC143C',
    velocity: 152, control: 'B', stamina: 'B',
    pitches: [
      { id: 'slider', name: 'スライダー', category: 'slider', level: 4, direction: { x: -1, y: 0.3 } },
      { id: 'fork', name: 'フォーク', category: 'fork', level: 3, direction: { x: 0, y: 1.2 } },
    ],
    meet: 'D', power: 'C', speed: 'C', arm: 'A', fielding: 'C',
    trajectory: 3,
    hairColor: '#1A1A2E', eyeType: 4, browType: 3,
  },
  {
    id: 'himuro',
    name: '氷室 蒼馬',
    position: 'pitcher',
    team: 'hokurei',
    personality: '冷静でミステリアス',
    role: '技巧派サウスポー',
    imageColor: '#B0E0E6',
    velocity: 138, control: 'A', stamina: 'C',
    pitches: [
      { id: 'curve', name: 'カーブ', category: 'curve', level: 4, direction: { x: -0.5, y: 1 } },
      { id: 'changeup', name: 'チェンジアップ', category: 'fork', level: 3, direction: { x: 0.1, y: 0.6 } },
      { id: 'slider', name: 'スライダー', category: 'slider', level: 3, direction: { x: -1, y: 0.3 } },
    ],
    meet: 'E', power: 'E', speed: 'D', arm: 'C', fielding: 'D',
    trajectory: 2,
    hairColor: '#B0E0E6', eyeType: 2, browType: 1,
  },
  {
    id: 'kaneshiro',
    name: '金城 大地',
    position: 'infielder',
    team: 'nanyou',
    personality: '寡黙だが闘志を内に秘める',
    role: '圧倒的パワーの長距離砲',
    imageColor: '#DAA520',
    velocity: 115, control: 'G', stamina: 'F',
    pitches: [],
    meet: 'C', power: 'S', speed: 'D', arm: 'B', fielding: 'D',
    trajectory: 4,
    hairColor: '#DAA520', eyeType: 0, browType: 2,
  },
];

// 恋愛対象
export interface RomanceNPC {
  id: string;
  name: string;
  role: string;
  personality: string;
  talentBonus: string;
  hairColor: string;
  eyeType: number;
}

export const ROMANCE_NPCS: RomanceNPC[] = [
  {
    id: 'sakuraba',
    name: '桜庭 ひなた',
    role: '野球部マネージャー',
    personality: '天然で朗らか。献身的',
    talentBonus: '回復力',
    hairColor: '#FFB6C1',
    eyeType: 5,
  },
  {
    id: 'kurose',
    name: '黒瀬 凛花',
    role: '同級生（文芸部）',
    personality: 'クールで読書家。毒舌',
    talentBonus: '集中力',
    hairColor: '#2F2F4F',
    eyeType: 6,
  },
];

// 全高校のチームデータ
export interface TeamData {
  id: string;
  name: string;
  strength: number; // 1-10
}

export const ALL_TEAMS: TeamData[] = [
  { id: 'hoshinagi', name: '星凪高校', strength: 5 },
  { id: 'kaihin', name: '海浜高校', strength: 4 },
  { id: 'teisei', name: '帝星学園', strength: 9 },
  { id: 'nerima', name: '練馬工業', strength: 3 },
  { id: 'hokurei', name: '北嶺高校', strength: 7 },
  { id: 'sakuraoka', name: '桜丘学院', strength: 4 },
  { id: 'nanyou', name: '南洋学院', strength: 8 },
  { id: 'shinonome', name: '東雲高校', strength: 5 },
];
