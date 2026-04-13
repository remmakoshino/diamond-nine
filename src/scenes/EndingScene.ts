import * as Phaser from 'phaser';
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
    this.add.text(GAME_WIDTH / 2, 258, `${POSITION_LABELS[this.player.position]} | ${this.player.throwHand === 'left' ? '左' : '右'}投${this.player.batHand === 'left' ? '左' : this.player.batHand === 'right' ? '右' : '両'}打`, {
      fontFamily: '"M PLUS Rounded 1c", sans-serif', fontSize: '14px', color: '#AAAAAA',
    }).setOrigin(0.5);

    // 能力サマリー
    this.drawAbilitySummary(290);

    // スカウト評価
    this.add.text(GAME_WIDTH / 2, 530, `スカウト評価: ${evaluation}点`, {
      fontFamily: '"M PLUS Rounded 1c", sans-serif', fontSize: '20px', color: '#FFD700', fontStyle: 'bold',
    }).setOrigin(0.5);

    // 試合成績
    this.add.text(GAME_WIDTH / 2, 555, `通算成績: ${this.matchWins}勝`, {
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
      const title = result.type === 'team_champion' ? '甲子園優勝 × ドラフト1位！！' : `ドラフト${result.round}位指名！`;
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
      this.add.text(GAME_WIDTH / 2, startY + 25 + i * 22, `${prefix}${talent.name}`, { fontFamily: '"M PLUS Rounded 1c", sans-serif', fontSize: '13px', color }).setOrigin(0.5);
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
