import { PlayerData, Talent } from '../characters/PlayerData';
import { RelationshipSystem } from './RelationshipSystem';
import { TalentSystem } from './TalentSystem';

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
