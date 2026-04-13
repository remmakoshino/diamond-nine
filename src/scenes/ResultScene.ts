import * as Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT, COLORS, POSITION_LABELS } from '../utils/constants';
import { PlayerData } from '../characters/PlayerData';
import { AudioGenerator } from '../utils/AudioGenerator';

interface ResultSceneData {
  player: PlayerData;
  won: boolean;
  playerScore: number[];
  opponentScore: number[];
  opponentTeamId: string;
  tournamentRound: number;
  playerStats?: { atBats: number; hits: number; homeRuns: number; rbis: number; strikeouts: number; inningsPitched: number; earnedRuns: number; pitchStrikeouts: number; walks: number };
}

export class ResultScene extends Phaser.Scene {
  private player!: PlayerData;
  private won: boolean = false;
  private playerScore: number[] = [];
  private opponentScore: number[] = [];
  private opponentTeamId: string = '';
  private tournamentRound: number = 1;
  private playerStats: ResultSceneData['playerStats'] = undefined;

  constructor() {
    super({ key: 'ResultScene' });
  }

  init(data: ResultSceneData): void {
    this.player = data.player;
    this.won = data.won;
    this.playerScore = data.playerScore || [];
    this.opponentScore = data.opponentScore || [];
    this.opponentTeamId = data.opponentTeamId || '';
    this.tournamentRound = data.tournamentRound || 1;
    this.playerStats = data.playerStats;
  }

  create(): void {
    this.cameras.main.setBackgroundColor(0x0D0D1A);

    // 結果ヘッダー
    const resultTitle = this.won ? '試合結果 - 勝利！' : '試合結果 - 敗北';
    const titleColor = this.won ? '#FFD700' : '#FF6666';

    this.add.text(GAME_WIDTH / 2, 50, resultTitle, {
      fontFamily: '"M PLUS Rounded 1c", sans-serif',
      fontSize: '28px',
      color: titleColor,
      fontStyle: 'bold',
      stroke: '#000000',
      strokeThickness: 3,
    }).setOrigin(0.5);

    // スコア表示
    const totalPlayer = this.playerScore.reduce((a, b) => a + b, 0);
    const totalOpponent = this.opponentScore.reduce((a, b) => a + b, 0);

    this.add.text(GAME_WIDTH / 2, 100, `${totalPlayer} - ${totalOpponent}`, {
      fontFamily: '"M PLUS Rounded 1c", sans-serif',
      fontSize: '36px',
      color: '#FFFFFF',
      fontStyle: 'bold',
    }).setOrigin(0.5);

    // イニング詳細
    const innY = 150;
    this.add.text(60, innY, '回', {
      fontFamily: '"M PLUS Rounded 1c", sans-serif', fontSize: '12px', color: '#888888',
    });

    for (let i = 0; i < 9; i++) {
      const x = 100 + i * 60;
      this.add.text(x, innY, `${i + 1}`, {
        fontFamily: '"M PLUS Rounded 1c", sans-serif', fontSize: '12px', color: '#888888',
      }).setOrigin(0.5);
      this.add.text(x, innY + 20, `${this.playerScore[i] || 0}`, {
        fontFamily: '"M PLUS Rounded 1c", sans-serif', fontSize: '14px', color: '#FFFFFF',
      }).setOrigin(0.5);
      this.add.text(x, innY + 40, `${this.opponentScore[i] || 0}`, {
        fontFamily: '"M PLUS Rounded 1c", sans-serif', fontSize: '14px', color: '#AAAAAA',
      }).setOrigin(0.5);
    }

    this.add.text(20, innY + 20, '星凪高校', {
      fontFamily: '"M PLUS Rounded 1c", sans-serif', fontSize: '11px', color: '#FFFFFF',
    });
    this.add.text(20, innY + 40, '相手', {
      fontFamily: '"M PLUS Rounded 1c", sans-serif', fontSize: '11px', color: '#AAAAAA',
    });

    // ボーナスSP
    const bonusSP = this.won ? 50 : 15;
    this.player.sp.batting += Math.floor(bonusSP / 2);
    this.player.sp.pitching += Math.ceil(bonusSP / 2);

    this.add.text(GAME_WIDTH / 2, 280, `ボーナスSP: +${bonusSP}`, {
      fontFamily: '"M PLUS Rounded 1c", sans-serif',
      fontSize: '20px',
      color: '#44FF44',
      fontStyle: 'bold',
    }).setOrigin(0.5);

    // 選手成績（簡易）
    this.drawPlayerStats(340);

    // ボタン
    const btnY = GAME_HEIGHT - 60;
    this.createButton(GAME_WIDTH / 2, btnY, '立志モードへ戻る', () => {
      AudioGenerator.playSelectSound();
      this.scene.start('RisshiScene', { player: this.player });
    });
  }

  private drawPlayerStats(startY: number): void {
    this.add.text(GAME_WIDTH / 2, startY, '── 選手成績 ──', {
      fontFamily: '"M PLUS Rounded 1c", sans-serif',
      fontSize: '16px',
      color: '#FFD700',
    }).setOrigin(0.5);

    const stats: string[] = [
      `${this.player.name} | ${POSITION_LABELS[this.player.position]}`,
    ];

    if (this.playerStats) {
      if (this.player.position === 'pitcher') {
        stats.push(`投球回: ${this.playerStats.inningsPitched} | 被安打: - | 自責点: ${this.playerStats.earnedRuns}`);
        stats.push(`奪三振: ${this.playerStats.pitchStrikeouts} | 四球: ${this.playerStats.walks}`);
      }
      stats.push(`打数: ${this.playerStats.atBats} | 安打: ${this.playerStats.hits} | HR: ${this.playerStats.homeRuns}`);
      stats.push(`打点: ${this.playerStats.rbis} | 三振: ${this.playerStats.strikeouts}`);
    } else {
      stats.push(
        this.player.position === 'pitcher'
          ? `球速: ${this.player.velocity} | 制球: ${this.player.control} | スタミナ: ${this.player.stamina}`
          : `ミート: ${this.player.meet} | パワー: ${this.player.power} | 走力: ${this.player.speed}`,
      );
    }

    stats.forEach((line, i) => {
      this.add.text(GAME_WIDTH / 2, startY + 30 + i * 24, line, {
        fontFamily: '"M PLUS Rounded 1c", sans-serif',
        fontSize: '13px',
        color: '#CCCCCC',
      }).setOrigin(0.5);
    });
  }

  private createButton(x: number, y: number, text: string, callback: () => void): void {
    const w = 200;
    const h = 45;
    this.add.graphics().fillStyle(COLORS.ACCENT, 0.9).fillRoundedRect(x - w / 2, y - h / 2, w, h, 8);
    this.add.text(x, y, text, {
      fontFamily: '"M PLUS Rounded 1c", sans-serif',
      fontSize: '16px',
      color: '#FFFFFF',
      fontStyle: 'bold',
    }).setOrigin(0.5);
    this.add.rectangle(x, y, w, h, 0x000000, 0).setInteractive().on('pointerdown', callback);
  }
}
