import * as Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT, COLORS, PITCH_TYPES, rankToNumber } from '../utils/constants';
import { PlayerData, PitchType } from '../characters/PlayerData';
import { PitchingSystem } from '../baseball/PitchingSystem';
import { FieldRenderer } from '../baseball/FieldRenderer';
import { PitchEffect } from '../animations/PitchEffect';
import { AudioGenerator } from '../utils/AudioGenerator';
import { PlayerGenerator } from '../characters/PlayerGenerator';

interface PitchingSceneData {
  player: PlayerData;
  inning?: number;
  outs?: number;
  returnScene?: string;
  returnData?: Record<string, unknown>;
}

export class PitchingScene extends Phaser.Scene {
  private player!: PlayerData;
  private selectedPitch: PitchType | null = null;
  private targetX: number = GAME_WIDTH / 2;
  private targetY: number = GAME_HEIGHT * 0.50;
  private targetGraphics!: Phaser.GameObjects.Graphics;
  private staminaCurrent: number = 100;
  private staminaMax: number = 100;
  private inning: number = 1;
  private outs: number = 0;
  private strikes: number = 0;
  private balls: number = 0;
  private countText!: Phaser.GameObjects.Text;
  private staminaText!: Phaser.GameObjects.Text;
  private pitchButtonContainer!: Phaser.GameObjects.Container;
  private returnScene: string = 'MatchScene';
  private returnData: Record<string, unknown> = {};

  // ストライクゾーン
  private szLeft = GAME_WIDTH / 2 - 90;
  private szTop = GAME_HEIGHT * 0.30;
  private szWidth = 180;
  private szHeight = 200;

  constructor() {
    super({ key: 'PitchingScene' });
  }

  init(data: PitchingSceneData): void {
    this.player = data.player;
    this.inning = data.inning || 1;
    this.outs = data.outs || 0;
    this.returnScene = data.returnScene || 'MatchScene';
    this.returnData = data.returnData || {};
    this.staminaCurrent = rankToNumber(this.player.stamina) * 12 + 40;
    this.staminaMax = this.staminaCurrent;
    this.strikes = 0;
    this.balls = 0;
  }

  create(): void {
    // 背景
    FieldRenderer.drawPitchingBackground(this);

    // ストライクゾーン
    this.drawStrikeZone();

    // 打者キャラ（相手チーム）
    const batterKey = 'pitching_batter';
    PlayerGenerator.generateTexture(this, batterKey, {
      teamId: 'teisei',
      hairColor: '#333333',
      eyeType: 0,
      browType: 0,
      expression: 'normal',
      hasGlove: false,
      hasBat: true,
      isLeftHanded: false,
    }, 2);
    this.add.image(GAME_WIDTH / 2 - 120, GAME_HEIGHT * 0.55, batterKey).setScale(1.2);

    // ターゲットカーソル
    this.targetGraphics = this.add.graphics();
    this.drawTarget();

    // タップでターゲット設定
    const interactArea = this.add.rectangle(
      GAME_WIDTH / 2, GAME_HEIGHT * 0.45,
      this.szWidth + 120, this.szHeight + 120,
      0x000000, 0
    ).setInteractive();

    interactArea.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      this.targetX = Phaser.Math.Clamp(pointer.x, this.szLeft - 50, this.szLeft + this.szWidth + 50);
      this.targetY = Phaser.Math.Clamp(pointer.y, this.szTop - 50, this.szTop + this.szHeight + 50);
      this.drawTarget();
    });

    // カウント表示
    this.countText = this.add.text(GAME_WIDTH * 0.85, GAME_HEIGHT * 0.25, '', {
      fontFamily: '"M PLUS Rounded 1c", sans-serif',
      fontSize: '18px',
      color: '#FFFFFF',
      fontStyle: 'bold',
    }).setOrigin(0.5);
    this.updateCountDisplay();

    // スタミナ表示
    this.staminaText = this.add.text(GAME_WIDTH * 0.1, GAME_HEIGHT * 0.65, '', {
      fontFamily: '"M PLUS Rounded 1c", sans-serif',
      fontSize: '14px',
      color: '#FFFFFF',
    });
    this.updateStaminaDisplay();

    // 球種パレット
    this.createPitchPalette();

    // 投げるボタン
    this.createThrowButton();
  }

  private drawStrikeZone(): void {
    const g = this.add.graphics();
    g.lineStyle(2, COLORS.STRIKE_ZONE, 0.3);
    g.strokeRect(this.szLeft, this.szTop, this.szWidth, this.szHeight);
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

  private drawTarget(): void {
    this.targetGraphics.clear();
    this.targetGraphics.lineStyle(2, 0xFFD700, 0.8);
    // +マーク
    this.targetGraphics.beginPath();
    this.targetGraphics.moveTo(this.targetX - 12, this.targetY);
    this.targetGraphics.lineTo(this.targetX + 12, this.targetY);
    this.targetGraphics.strokePath();
    this.targetGraphics.beginPath();
    this.targetGraphics.moveTo(this.targetX, this.targetY - 12);
    this.targetGraphics.lineTo(this.targetX, this.targetY + 12);
    this.targetGraphics.strokePath();
    // 円
    this.targetGraphics.strokeCircle(this.targetX, this.targetY, 18);
    this.targetGraphics.setDepth(85);
  }

  private createPitchPalette(): void {
    this.pitchButtonContainer = this.add.container(GAME_WIDTH * 0.05, GAME_HEIGHT * 0.72);

    // ストレートは常にある
    const allPitches: PitchType[] = [
      { id: 'straight', name: 'ストレート', category: 'fastball', level: 1, direction: { x: 0, y: 0 } },
      ...this.player.pitches,
    ];

    allPitches.forEach((pitch, i) => {
      const x = (i % 2) * (GAME_WIDTH * 0.45);
      const y = Math.floor(i / 2) * 45;
      const w = GAME_WIDTH * 0.42;
      const h = 40;

      const colors: Record<string, number> = {
        fastball: 0xFF0000, slider: 0x0000FF, curve: 0x00CC00,
        fork: 0xCCCC00, sinker: 0xFF8800, shoot: 0xFF00FF,
      };

      const bg = this.add.graphics();
      bg.fillStyle(colors[pitch.category] || 0x888888, 0.3);
      bg.fillRoundedRect(x, y, w, h, 6);
      bg.lineStyle(1, colors[pitch.category] || 0x888888, 0.6);
      bg.strokeRoundedRect(x, y, w, h, 6);
      this.pitchButtonContainer.add(bg);

      const info = PITCH_TYPES[pitch.id];
      const speed = PitchingSystem.getPitchSpeed(this.player.velocity, pitch.id, this.staminaCurrent / this.staminaMax);
      const label = `${pitch.name} ${speed}km/h`;
      const lvl = pitch.id !== 'straight' ? `${'★'.repeat(pitch.level)}${'☆'.repeat(5 - pitch.level)}` : '';

      const text = this.add.text(x + 8, y + 6, label, {
        fontFamily: '"M PLUS Rounded 1c", sans-serif',
        fontSize: '13px',
        color: '#FFFFFF',
      });
      this.pitchButtonContainer.add(text);

      if (lvl) {
        const lvlText = this.add.text(x + 8, y + 24, lvl, {
          fontFamily: '"M PLUS Rounded 1c", sans-serif',
          fontSize: '10px',
          color: '#FFD700',
        });
        this.pitchButtonContainer.add(lvlText);
      }

      const hitArea = this.add.rectangle(x + w / 2, y + h / 2, w, h, 0x000000, 0).setInteractive();
      this.pitchButtonContainer.add(hitArea);

      hitArea.on('pointerdown', () => {
        this.selectedPitch = pitch;
        AudioGenerator.playCursorSound();
        // 選択中のハイライト
        this.pitchButtonContainer.list.forEach((obj) => {
          if (obj instanceof Phaser.GameObjects.Graphics) {
            // リフレッシュ
          }
        });
      });
    });

    // デフォルトでストレート選択
    this.selectedPitch = allPitches[0];
  }

  private createThrowButton(): void {
    const x = GAME_WIDTH / 2;
    const y = GAME_HEIGHT * 0.93;
    const w = GAME_WIDTH * 0.5;
    const h = 50;

    const bg = this.add.graphics();
    bg.fillStyle(0x2E8B57, 0.9);
    bg.fillRoundedRect(x - w / 2, y - h / 2, w, h, 10);
    bg.lineStyle(2, COLORS.ACCENT, 0.8);
    bg.strokeRoundedRect(x - w / 2, y - h / 2, w, h, 10);

    this.add.text(x, y, '投げる！', {
      fontFamily: '"M PLUS Rounded 1c", sans-serif',
      fontSize: '22px',
      color: '#FFFFFF',
      fontStyle: 'bold',
    }).setOrigin(0.5);

    this.add.rectangle(x, y, w, h, 0x000000, 0).setInteractive()
      .on('pointerdown', () => {
        if (this.selectedPitch) {
          this.executePitch();
        }
      });
  }

  private executePitch(): void {
    if (!this.selectedPitch) return;

    const staminaRatio = this.staminaCurrent / this.staminaMax;

    // 制球ブレ
    const actual = PitchingSystem.getActualTarget(
      this.targetX, this.targetY,
      this.player.control, staminaRatio
    );

    // 変化量
    const breakAmount = PitchingSystem.getBreakAmount(this.selectedPitch, staminaRatio);
    const finalX = actual.x + breakAmount.x;
    const finalY = actual.y + breakAmount.y;

    // スタミナ消費
    const cost = PitchingSystem.getStaminaCost(this.selectedPitch.id);
    this.staminaCurrent = Math.max(0, this.staminaCurrent - cost);
    this.updateStaminaDisplay();

    // ボールアニメーション
    const ball = this.add.circle(GAME_WIDTH / 2, GAME_HEIGHT * 0.6, 6, 0xFFFFFF);
    ball.setDepth(90);

    AudioGenerator.playPitchSound();
    PitchEffect.playReleaseEffect(this, GAME_WIDTH / 2, GAME_HEIGHT * 0.6);

    const trail: Array<{ x: number; y: number }> = [];
    const duration = 500;
    let elapsed = 0;

    // 軌道アニメーション
    this.tweens.add({
      targets: ball,
      x: finalX,
      y: finalY,
      duration,
      ease: 'Sine.easeIn',
      onUpdate: () => {
        trail.push({ x: ball.x, y: ball.y });
        if (trail.length > 10) trail.shift();
      },
      onComplete: () => {
        // トレイル描画
        const trailG = PitchEffect.drawTrail(this, trail);
        this.time.delayedCall(300, () => trailG.destroy());

        // ストライク/ボール判定
        const isStrike = PitchingSystem.isStrike(
          finalX, finalY,
          this.szLeft, this.szTop, this.szWidth, this.szHeight
        );

        // CPU打者のスイング判定
        const swingChance = isStrike ? 0.6 : 0.15;
        const cpuSwings = Math.random() < swingChance;

        if (cpuSwings) {
          // CPU打撃判定（簡易）
          const hitChance = isStrike ? 0.25 : 0.05;
          if (Math.random() < hitChance) {
            // ヒット
            this.showPitchResult('打たれた！', '#FF4444');
            this.time.delayedCall(800, () => {
              ball.destroy();
              this.endPitchAtBat('hit_allowed');
            });
          } else {
            this.strikes++;
            this.showPitchResult('空振り！', '#44FF44');
            ball.destroy();
            this.checkPitchCount();
          }
        } else {
          if (isStrike) {
            this.strikes++;
            this.showPitchResult('見逃しストライク！', '#FFD700');
          } else {
            this.balls++;
            this.showPitchResult('ボール', '#AAAAAA');
          }
          ball.destroy();
          this.checkPitchCount();
        }
      },
    });
  }

  private checkPitchCount(): void {
    this.updateCountDisplay();

    if (this.strikes >= 3) {
      this.showPitchResult('三振！', '#FFD700');
      this.outs++;
      this.strikes = 0;
      this.balls = 0;
      if (this.outs >= 3) {
        this.time.delayedCall(1000, () => this.endPitchAtBat('inning_over'));
      } else {
        this.updateCountDisplay();
        this.time.delayedCall(1000, () => {
          this.strikes = 0;
          this.balls = 0;
          this.updateCountDisplay();
        });
      }
      return;
    }

    if (this.balls >= 4) {
      this.showPitchResult('フォアボール…', '#FF4444');
      this.strikes = 0;
      this.balls = 0;
      this.updateCountDisplay();
      return;
    }
  }

  private showPitchResult(text: string, color: string): void {
    const t = this.add.text(GAME_WIDTH / 2, GAME_HEIGHT * 0.22, text, {
      fontFamily: '"M PLUS Rounded 1c", sans-serif',
      fontSize: '22px',
      color,
      fontStyle: 'bold',
    }).setOrigin(0.5).setDepth(100);

    this.tweens.add({
      targets: t,
      alpha: 0,
      duration: 500,
      delay: 500,
      onComplete: () => t.destroy(),
    });
  }

  private updateCountDisplay(): void {
    this.countText.setText(`B ${this.balls}\nS ${this.strikes}\nO ${this.outs}`);
  }

  private updateStaminaDisplay(): void {
    const ratio = Math.round(this.staminaCurrent / this.staminaMax * 100);
    const bar = '█'.repeat(Math.round(ratio / 10)) + '░'.repeat(10 - Math.round(ratio / 10));
    this.staminaText.setText(`スタミナ: ${bar} ${ratio}%`);
    this.staminaText.setColor(ratio > 50 ? '#FFFFFF' : ratio > 30 ? '#FFC107' : '#FF4444');
  }

  private endPitchAtBat(result: string): void {
    this.scene.start(this.returnScene, {
      ...this.returnData,
      pitchResult: result,
      player: this.player,
    });
  }
}
