import * as Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT, COLORS, rankToNumber, TimingJudge } from '../utils/constants';
import { PlayerData, PitchType } from '../characters/PlayerData';
import { BattingSystem, BatResultType } from '../baseball/BattingSystem';
import { PitchingSystem } from '../baseball/PitchingSystem';
import { FieldRenderer } from '../baseball/FieldRenderer';
import { BatSwingEffect } from '../animations/BatSwingEffect';
import { HitEffect } from '../animations/HitEffect';
import { AudioGenerator } from '../utils/AudioGenerator';
import { PlayerGenerator } from '../characters/PlayerGenerator';
import { SpriteGenerator } from '../utils/SpriteGenerator';

interface BattingSceneData {
  player: PlayerData;
  opponentPitch?: PitchType;
  opponentVelocity?: number;
  opponentControl?: string;
  inning?: number;
  outs?: number;
  strikes?: number;
  balls?: number;
  onResult?: (result: string) => void;
  returnScene?: string;
  returnData?: Record<string, unknown>;
}

export class BattingScene extends Phaser.Scene {
  private player!: PlayerData;
  private isStrongSwing: boolean = true;
  private cursorX: number = GAME_WIDTH / 2;
  private cursorY: number = GAME_HEIGHT * 0.50;
  private cursorGraphics!: Phaser.GameObjects.Graphics;
  private ballSprite!: Phaser.GameObjects.Arc;
  private swingMode!: Phaser.GameObjects.Text;
  private countText!: Phaser.GameObjects.Text;
  private strikes: number = 0;
  private balls: number = 0;
  private outs: number = 0;
  private isPitchInFlight: boolean = false;
  private hasSwung: boolean = false;
  private swingTime: number = 0;
  private pitchArrivalTime: number = 0;
  private returnScene: string = 'MatchScene';
  private returnData: Record<string, unknown> = {};
  private results: string[] = [];

  // ストライクゾーン定義
  private szLeft = GAME_WIDTH / 2 - 90;
  private szTop = GAME_HEIGHT * 0.38;
  private szWidth = 180;
  private szHeight = 200;

  constructor() {
    super({ key: 'BattingScene' });
  }

  init(data: BattingSceneData): void {
    this.player = data.player;
    this.strikes = data.strikes || 0;
    this.balls = data.balls || 0;
    this.outs = data.outs || 0;
    this.returnScene = data.returnScene || 'MatchScene';
    this.returnData = data.returnData || {};
    this.results = [];
  }

  create(): void {
    // 背景
    FieldRenderer.drawBattingBackground(this);

    // ストライクゾーン
    this.drawStrikeZone();

    // 投手キャラ
    const pitcherKey = 'batting_pitcher';
    PlayerGenerator.generateTexture(this, pitcherKey, {
      teamId: 'teisei',
      hairColor: '#1A1A2E',
      eyeType: 4,
      browType: 3,
      expression: 'normal',
      hasGlove: true,
      hasBat: false,
      isLeftHanded: false,
    }, 2);
    const pitcher = this.add.image(GAME_WIDTH / 2, GAME_HEIGHT * 0.18, pitcherKey).setScale(1.5);

    // 打者キャラ
    const batterKey = 'batting_batter';
    PlayerGenerator.generateTexture(this, batterKey, {
      teamId: 'hoshinagi',
      hairColor: this.player.hairColor,
      eyeType: this.player.eyeType,
      browType: this.player.browType,
      expression: 'normal',
      hasGlove: false,
      hasBat: true,
      isLeftHanded: this.player.batHand === 'left',
    }, 2);
    this.add.image(
      this.player.batHand === 'left' ? GAME_WIDTH / 2 + 130 : GAME_WIDTH / 2 - 130,
      GAME_HEIGHT * 0.66,
      batterKey
    ).setScale(1.5);

    // 芯カーソル
    this.cursorGraphics = this.add.graphics();
    this.cursorX = GAME_WIDTH / 2;
    this.cursorY = GAME_HEIGHT * 0.50;
    this.drawCursor();

    // ボール
    this.ballSprite = this.add.circle(GAME_WIDTH / 2, GAME_HEIGHT * 0.15, 8, 0xFFFFFF);
    this.ballSprite.setDepth(90);
    this.ballSprite.setVisible(false);

    // 操作エリア（カーソル移動用）
    const interactArea = this.add.rectangle(
      GAME_WIDTH / 2, GAME_HEIGHT * 0.50,
      this.szWidth + 100, this.szHeight + 100,
      0x000000, 0
    ).setInteractive();
    this.input.setDraggable(interactArea);

    interactArea.on('drag', (_pointer: Phaser.Input.Pointer, dragX: number, dragY: number) => {
      this.cursorX = Phaser.Math.Clamp(dragX, this.szLeft - 40, this.szLeft + this.szWidth + 40);
      this.cursorY = Phaser.Math.Clamp(dragY, this.szTop - 40, this.szTop + this.szHeight + 40);
      this.drawCursor();
    });

    interactArea.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (this.isPitchInFlight) {
        this.hasSwung = true;
        this.swingTime = Date.now();
      }
    });

    // 強振/ミート切り替えボタン
    const btnY = GAME_HEIGHT * 0.82;
    this.createSwingButton(GAME_WIDTH * 0.25, btnY, '強振', true);
    this.createSwingButton(GAME_WIDTH * 0.75, btnY, 'ミート打ち', false);

    // スイングモード表示
    this.swingMode = this.add.text(GAME_WIDTH / 2, GAME_HEIGHT * 0.76, '強振', {
      fontFamily: '"M PLUS Rounded 1c", sans-serif',
      fontSize: '18px',
      color: '#FFD700',
    }).setOrigin(0.5);

    // カウント表示
    this.countText = this.add.text(GAME_WIDTH * 0.85, GAME_HEIGHT * 0.32, '', {
      fontFamily: '"M PLUS Rounded 1c", sans-serif',
      fontSize: '18px',
      color: '#FFFFFF',
      fontStyle: 'bold',
    }).setOrigin(0.5);
    this.updateCountDisplay();

    // 投球開始
    this.time.delayedCall(1000, () => this.throwPitch());
  }

  private drawStrikeZone(): void {
    const g = this.add.graphics();
    g.lineStyle(2, COLORS.STRIKE_ZONE, 0.3);
    g.strokeRect(this.szLeft, this.szTop, this.szWidth, this.szHeight);

    // 9分割
    const cellW = this.szWidth / 3;
    const cellH = this.szHeight / 3;
    g.lineStyle(1, COLORS.STRIKE_ZONE, 0.15);
    for (let i = 1; i < 3; i++) {
      g.beginPath();
      g.moveTo(this.szLeft + cellW * i, this.szTop);
      g.lineTo(this.szLeft + cellW * i, this.szTop + this.szHeight);
      g.strokePath();
      g.beginPath();
      g.moveTo(this.szLeft, this.szTop + cellH * i);
      g.lineTo(this.szLeft + this.szWidth, this.szTop + cellH * i);
      g.strokePath();
    }
  }

  private drawCursor(): void {
    this.cursorGraphics.clear();

    const cursorR = BattingSystem.getCursorRadius(this.player.meet, this.isStrongSwing);
    const sweetR = BattingSystem.getSweetSpotRadius(this.player.meet);

    // カーソル外枠
    this.cursorGraphics.lineStyle(2, COLORS.CURSOR, 0.4);
    this.cursorGraphics.strokeCircle(this.cursorX, this.cursorY, cursorR);
    // カーソル塗り
    this.cursorGraphics.fillStyle(COLORS.CURSOR, 0.08);
    this.cursorGraphics.fillCircle(this.cursorX, this.cursorY, cursorR);
    // 芯（スイートスポット）
    this.cursorGraphics.fillStyle(0xFF0000, 0.6);
    this.cursorGraphics.fillCircle(this.cursorX, this.cursorY, sweetR);

    this.cursorGraphics.setDepth(85);
  }

  private throwPitch(): void {
    if (this.strikes >= 3 || this.balls >= 4) return;

    this.isPitchInFlight = true;
    this.hasSwung = false;

    // 投球位置をランダムに決定
    const targetX = this.szLeft + Math.random() * this.szWidth;
    const targetY = this.szTop + Math.random() * this.szHeight;

    // ブレ適用（CPU投手の制球）
    const deviation = 20;
    const actualX = targetX + (Math.random() - 0.5) * deviation * 2;
    const actualY = targetY + (Math.random() - 0.5) * deviation * 2;

    // ボールアニメーション
    this.ballSprite.setPosition(GAME_WIDTH / 2, GAME_HEIGHT * 0.15);
    this.ballSprite.setVisible(true);
    this.ballSprite.setScale(0.5);

    const duration = 600 + Math.random() * 200;

    // 変化球の軌道（途中で曲がる）
    const midX = GAME_WIDTH / 2 + (actualX - GAME_WIDTH / 2) * 0.3;
    const midY = GAME_HEIGHT * 0.30;

    this.tweens.add({
      targets: this.ballSprite,
      x: actualX,
      y: actualY,
      scaleX: 1.2,
      scaleY: 1.2,
      duration,
      ease: 'Sine.easeIn',
      onComplete: () => {
        this.isPitchInFlight = false;
        this.pitchArrivalTime = Date.now();
        this.judgeBatting(actualX, actualY);
      },
    });

    AudioGenerator.playPitchSound();
  }

  private judgeBatting(ballX: number, ballY: number): void {
    const isStrike = PitchingSystem.isStrike(
      ballX, ballY,
      this.szLeft, this.szTop, this.szWidth, this.szHeight
    );

    if (!this.hasSwung) {
      // 見逃し
      if (isStrike) {
        this.strikes++;
        this.showPitchResult('ストライク！', '#FFD700');
      } else {
        this.balls++;
        this.showPitchResult('ボール', '#44FF44');
      }
    } else {
      // スイング
      const timing = BattingSystem.judgeTimiming(this.swingTime, this.pitchArrivalTime);
      const judgement = BattingSystem.judge(
        ballX, ballY,
        this.cursorX, this.cursorY,
        this.player.meet,
        this.player.power,
        this.isStrongSwing,
        true,
        this.player.talents, false, 1,
        timing,
      );

      if (judgement.type === 'miss') {
        this.strikes++;
        AudioGenerator.playSwingSound();
        BatSwingEffect.play(this, this.cursorX, this.cursorY, false);
        this.showTimingLabel(timing);
        this.showPitchResult('空振り！', '#FF4444');
      } else {
        const outcome = BattingSystem.getBatOutcome(judgement, this.player.trajectory);

        if (outcome === 'homerun') {
          AudioGenerator.playHomerunSound();
          BatSwingEffect.play(this, this.cursorX, this.cursorY, true);
          this.showTimingLabel(timing);
          HitEffect.playHomerun(this);
          this.results.push('homerun');
          this.time.delayedCall(2500, () => this.endAtBat('homerun'));
          return;
        } else if (outcome === 'single' || outcome === 'double' || outcome === 'triple') {
          AudioGenerator.playHitSound();
          BatSwingEffect.play(this, this.cursorX, this.cursorY, judgement.type === 'perfect');
          this.showTimingLabel(timing);
          HitEffect.playHit(this, outcome);
          this.results.push(outcome);
          this.time.delayedCall(1500, () => this.endAtBat(outcome));
          return;
        } else {
          AudioGenerator.playHitSound();
          BatSwingEffect.play(this, this.cursorX, this.cursorY, false);
          this.results.push(outcome);
          HitEffect.playOut(this);
          this.time.delayedCall(1200, () => this.endAtBat(outcome));
          return;
        }
      }
    }

    this.ballSprite.setVisible(false);
    this.updateCountDisplay();

    // 三振/四球チェック
    if (this.strikes >= 3) {
      HitEffect.playStrikeout(this);
      AudioGenerator.playSwingSound();
      this.time.delayedCall(1200, () => this.endAtBat('strikeout'));
      return;
    }
    if (this.balls >= 4) {
      this.showPitchResult('フォアボール！', '#44FF44');
      this.time.delayedCall(1000, () => this.endAtBat('walk'));
      return;
    }

    // 次の投球
    this.time.delayedCall(1000, () => this.throwPitch());
  }

  private showPitchResult(text: string, color: string): void {
    const t = this.add.text(GAME_WIDTH / 2, GAME_HEIGHT * 0.35, text, {
      fontFamily: '"M PLUS Rounded 1c", sans-serif',
      fontSize: '24px',
      color,
      fontStyle: 'bold',
    }).setOrigin(0.5).setDepth(100);

    this.tweens.add({
      targets: t,
      alpha: 0,
      y: GAME_HEIGHT * 0.32,
      duration: 600,
      delay: 400,
      onComplete: () => t.destroy(),
    });
  }

  /** B5: タイミング判定表示 */
  private showTimingLabel(timing: TimingJudge): void {
    const labels: Record<TimingJudge, { text: string; color: string }> = {
      early: { text: '早い！', color: '#FF8844' },
      just: { text: 'ジャスト！', color: '#FFD700' },
      late: { text: '遅い！', color: '#4488FF' },
    };
    const info = labels[timing];
    const t = this.add.text(GAME_WIDTH / 2, GAME_HEIGHT * 0.42, info.text, {
      fontFamily: '"M PLUS Rounded 1c", sans-serif',
      fontSize: '18px',
      color: info.color,
      fontStyle: 'bold',
    }).setOrigin(0.5).setDepth(100);

    this.tweens.add({
      targets: t, alpha: 0, y: GAME_HEIGHT * 0.40, duration: 500, delay: 500,
      onComplete: () => t.destroy(),
    });
  }

  private updateCountDisplay(): void {
    this.countText.setText(`B ${this.balls}\nS ${this.strikes}\nO ${this.outs}`);
  }

  private endAtBat(result: string): void {
    this.scene.start(this.returnScene, {
      ...this.returnData,
      batResult: result,
      player: this.player,
    });
  }

  private createSwingButton(x: number, y: number, label: string, isStrong: boolean): void {
    const w = GAME_WIDTH * 0.38;
    const h = 50;
    const bg = this.add.graphics();
    bg.fillStyle(isStrong ? 0x8B0000 : 0x1B3A6B, 0.9);
    bg.fillRoundedRect(x - w / 2, y - h / 2, w, h, 10);
    bg.lineStyle(2, COLORS.ACCENT, 0.6);
    bg.strokeRoundedRect(x - w / 2, y - h / 2, w, h, 10);

    this.add.text(x, y, label, {
      fontFamily: '"M PLUS Rounded 1c", sans-serif',
      fontSize: '20px',
      color: '#FFFFFF',
      fontStyle: 'bold',
    }).setOrigin(0.5);

    this.add.rectangle(x, y, w, h, 0x000000, 0).setInteractive()
      .on('pointerdown', () => {
        this.isStrongSwing = isStrong;
        this.swingMode.setText(isStrong ? '強振' : 'ミート打ち');
        this.drawCursor();
        AudioGenerator.playCursorSound();
      });
  }
}
