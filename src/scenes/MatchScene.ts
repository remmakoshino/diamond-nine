import * as Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT, COLORS } from '../utils/constants';
import { PlayerData } from '../characters/PlayerData';
import { MatchEngine, PlayerMatchStats } from '../baseball/MatchEngine';
import { FieldRenderer } from '../baseball/FieldRenderer';
import { AudioGenerator } from '../utils/AudioGenerator';
import { TEAMMATES } from '../characters/NPCData';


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
  private _outs = 0;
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
      this._outs = data.pendingOuts || 0;
      this.playerStats = data.pendingPlayerStats || this.emptyStats();

      // 打席・投球の結果を処理
      if (data.batResult) this.processBatReturn(data.batResult);
      if (data.pitchResult) this.processPitchReturn(data.pitchResult);
    } else {
      this.playerScore = new Array(9).fill(0);
      this.opponentScore = new Array(9).fill(0);
      this.inning = 1;
      this.isTop = true;
      this._outs = 0;
      this.playerStats = this.emptyStats();
    }
  }

  create(): void {
    this.cameras.main.setBackgroundColor(COLORS.BG_FIELD);
    this.stopBGM = AudioGenerator.playMatchBGM();

    // ヘッダー
    this.add.rectangle(GAME_WIDTH / 2, 40, GAME_WIDTH, 80, COLORS.DARK_BG, 0.9);
    this.add.text(GAME_WIDTH / 2, 15, `${this.tournamentRound}回戦`, {
      fontFamily: '"M PLUS Rounded 1c", sans-serif', fontSize: '16px', color: '#FFD700', fontStyle: 'bold',
    }).setOrigin(0.5);
    this.add.text(GAME_WIDTH / 2, 45, `星凪高校 vs ${this.getTeamName(this.opponentTeamId)}`, {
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
      label.setText(`${this.inning}回 表`);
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
      label.setText(`${this.inning}回 裏`);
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

    this.add.text(GAME_WIDTH / 2, GAME_HEIGHT * 0.45, `${totalPlayer} - ${totalOpponent}`, {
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
