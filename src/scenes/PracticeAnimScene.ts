import * as Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT, COLORS, ActionCommand, ACTION_LABELS, SKIN_COLOR } from '../utils/constants';
import { PlayerData } from '../characters/PlayerData';
import { PlayerGenerator } from '../characters/PlayerGenerator';
import { AudioGenerator } from '../utils/AudioGenerator';
import { EventEffect } from '../animations/EventEffect';
import { TurnResult } from '../risshi/RisshiManager';

interface PracticeAnimSceneData {
  action: ActionCommand;
  player: PlayerData;
  turnResult: TurnResult;
}

/**
 * 練習演出シーン — 各アクションに応じたアニメーションを表示してからリザルトを出す
 */
export class PracticeAnimScene extends Phaser.Scene {
  private action!: ActionCommand;
  private player!: PlayerData;
  private turnResult!: TurnResult;

  constructor() {
    super({ key: 'PracticeAnimScene' });
  }

  init(data: PracticeAnimSceneData): void {
    this.action = data.action;
    this.player = data.player;
    this.turnResult = data.turnResult;
  }

  create(): void {
    // 背景
    this.cameras.main.setBackgroundColor(COLORS.BG_MENU);

    // アクションタイトル
    const title = this.add.text(GAME_WIDTH / 2, 40, ACTION_LABELS[this.action], {
      fontFamily: '"M PLUS Rounded 1c", sans-serif',
      fontSize: '26px',
      color: '#FFD700',
      fontStyle: 'bold',
    }).setOrigin(0.5).setAlpha(0);

    this.tweens.add({
      targets: title,
      alpha: 1,
      y: 50,
      duration: 300,
      ease: 'Back.easeOut',
    });

    // アクションに応じた演出を再生
    switch (this.action) {
      case 'battingPractice':
        this.playBattingPractice();
        break;
      case 'pitchingPractice':
        this.playPitchingPractice();
        break;
      case 'runFieldPractice':
        this.playRunFieldPractice();
        break;
      case 'strengthTraining':
        this.playStrengthTraining();
        break;
      case 'rest':
        this.playRest();
        break;
      case 'play':
        this.playFreeTime();
        break;
      case 'date':
        this.playDate();
        break;
      case 'specialTraining':
        this.playSpecialTraining();
        break;
    }
  }

  // ========== 打撃練習 ==========
  private playBattingPractice(): void {
    // グラウンド
    this.drawGround();

    // バッターキャラ
    const charKey = 'prac_batter';
    PlayerGenerator.generateTexture(this, charKey, {
      teamId: 'hoshinagi',
      hairColor: this.player.hairColor,
      eyeType: this.player.eyeType,
      browType: this.player.browType,
      expression: 'normal',
      hasGlove: false,
      hasBat: true,
      isLeftHanded: this.player.batHand === 'left',
    }, 2.5);
    const batter = this.add.image(GAME_WIDTH * 0.35, GAME_HEIGHT * 0.45, charKey);
    batter.setScale(1.5);

    // ティーバッティングのスタンド
    const teeX = GAME_WIDTH * 0.52;
    const teeY = GAME_HEIGHT * 0.52;
    const tee = this.add.graphics();
    tee.fillStyle(0x888888, 1);
    tee.fillRect(teeX - 3, teeY - 40, 6, 40);
    tee.fillStyle(0x444444, 1);
    tee.fillCircle(teeX, teeY, 10);

    // 「カキーン！」表示テキスト（あとで表示）
    const effectTexts = ['カキーン！', 'バシッ！', 'ガツン！', 'パシッ！'];

    // 素振り反復アニメーション
    let swingCount = 0;
    const maxSwings = 4;

    const doSwing = () => {
      // 構え → スイング
      this.tweens.add({
        targets: batter,
        scaleX: 1.4,
        duration: 200,
        yoyo: false,
        ease: 'Quad.easeIn',
        onComplete: () => {
          // スイング！
          this.tweens.add({
            targets: batter,
            scaleX: 1.65,
            angle: this.player.batHand === 'left' ? 15 : -15,
            duration: 80,
            onComplete: () => {
              // ボール飛ばし
              AudioGenerator.playHitSound();
              this.launchBall(teeX, teeY - 40);
              this.showImpactText(
                GAME_WIDTH * 0.6,
                GAME_HEIGHT * 0.35,
                effectTexts[swingCount % effectTexts.length]
              );

              // 戻り
              this.tweens.add({
                targets: batter,
                scaleX: 1.5,
                angle: 0,
                duration: 300,
                ease: 'Quad.easeOut',
                onComplete: () => {
                  swingCount++;
                  if (swingCount < maxSwings) {
                    this.time.delayedCall(400, doSwing);
                  } else {
                    this.time.delayedCall(500, () => this.showResult());
                  }
                },
              });
            },
          });
        },
      });
    };

    this.time.delayedCall(500, doSwing);
  }

  // ========== 投球練習 ==========
  private playPitchingPractice(): void {
    this.drawGround();

    // ピッチャーキャラ
    const charKey = 'prac_pitcher';
    PlayerGenerator.generateTexture(this, charKey, {
      teamId: 'hoshinagi',
      hairColor: this.player.hairColor,
      eyeType: this.player.eyeType,
      browType: this.player.browType,
      expression: 'normal',
      hasGlove: true,
      hasBat: false,
      isLeftHanded: this.player.throwHand === 'left',
    }, 2.5);
    const pitcher = this.add.image(GAME_WIDTH / 2, GAME_HEIGHT * 0.35, charKey);
    pitcher.setScale(1.5);

    // ミット（キャッチャー位置）
    const mittX = GAME_WIDTH / 2;
    const mittY = GAME_HEIGHT * 0.65;
    const mitt = this.add.graphics();
    mitt.fillStyle(0x8B4513, 1);
    mitt.fillCircle(mittX, mittY, 18);
    mitt.fillStyle(0xA0522D, 1);
    mitt.fillCircle(mittX, mittY, 12);

    const pitchTexts = ['ビシッ！', 'ズバッ！', 'キレてる！', 'ナイスボール！'];
    let pitchCount = 0;
    const maxPitches = 4;

    const doPitch = () => {
      // ワインドアップ
      this.tweens.add({
        targets: pitcher,
        y: GAME_HEIGHT * 0.33,
        scaleY: 1.55,
        duration: 300,
        ease: 'Quad.easeIn',
        onComplete: () => {
          // リリース
          this.tweens.add({
            targets: pitcher,
            y: GAME_HEIGHT * 0.37,
            scaleY: 1.45,
            angle: this.player.throwHand === 'left' ? -10 : 10,
            duration: 100,
            onComplete: () => {
              AudioGenerator.playPitchSound();
              // ボール → ミットへ
              const ball = this.add.circle(GAME_WIDTH / 2, GAME_HEIGHT * 0.40, 5, 0xFFFFFF);
              ball.setDepth(50);

              // スピードライン
              this.drawSpeedLines(GAME_WIDTH / 2, GAME_HEIGHT * 0.40, mittY);

              this.tweens.add({
                targets: ball,
                x: mittX + Phaser.Math.Between(-15, 15),
                y: mittY,
                scaleX: 0.6,
                scaleY: 0.6,
                duration: 250,
                ease: 'Quad.easeIn',
                onComplete: () => {
                  ball.destroy();
                  // ミット衝撃
                  this.cameras.main.shake(50, 0.003);
                  this.showImpactText(
                    mittX + 40,
                    mittY - 15,
                    pitchTexts[pitchCount % pitchTexts.length]
                  );

                  // 戻り
                  this.tweens.add({
                    targets: pitcher,
                    angle: 0,
                    scaleY: 1.5,
                    y: GAME_HEIGHT * 0.35,
                    duration: 400,
                    onComplete: () => {
                      pitchCount++;
                      if (pitchCount < maxPitches) {
                        this.time.delayedCall(300, doPitch);
                      } else {
                        this.time.delayedCall(500, () => this.showResult());
                      }
                    },
                  });
                },
              });
            },
          });
        },
      });
    };

    this.time.delayedCall(500, doPitch);
  }

  // ========== 走塁・守備練習 ==========
  private playRunFieldPractice(): void {
    this.drawGround();

    // ダイヤモンド描画
    const cx = GAME_WIDTH / 2;
    const cy = GAME_HEIGHT * 0.45;
    const baseSize = 100;
    const diamond = this.add.graphics();
    diamond.lineStyle(2, 0xFFFFFF, 0.4);
    diamond.beginPath();
    diamond.moveTo(cx, cy - baseSize);         // 二塁
    diamond.lineTo(cx + baseSize, cy);          // 一塁
    diamond.lineTo(cx, cy + baseSize);          // ホーム
    diamond.lineTo(cx - baseSize, cy);          // 三塁
    diamond.closePath();
    diamond.strokePath();

    // ベース描画
    [
      { x: cx, y: cy - baseSize },
      { x: cx + baseSize, y: cy },
      { x: cx, y: cy + baseSize },
      { x: cx - baseSize, y: cy },
    ].forEach(pos => {
      this.add.rectangle(pos.x, pos.y, 12, 12, 0xFFFFFF).setAngle(45);
    });

    // ランナー（丸）
    const runner = this.add.circle(cx, cy + baseSize, 10, 0xFF6B35);
    runner.setDepth(60);

    // ダッシュ表示テキスト
    const dashTexts = ['ダッシュ！', '全力疾走！', 'セーフ！', 'ナイスラン！'];

    // ベースランニング
    const bases = [
      { x: cx + baseSize, y: cy },       // 一塁へ
      { x: cx, y: cy - baseSize },       // 二塁へ
      { x: cx - baseSize, y: cy },       // 三塁へ
      { x: cx, y: cy + baseSize },       // ホームへ
    ];

    let baseIdx = 0;
    const runToBase = () => {
      const target = bases[baseIdx];
      // ダッシュエフェクト
      this.spawnDustTrail(runner.x, runner.y);
      this.tweens.add({
        targets: runner,
        x: target.x,
        y: target.y,
        duration: 500,
        ease: 'Quad.easeInOut',
        onUpdate: () => this.spawnDustTrail(runner.x, runner.y),
        onComplete: () => {
          this.showImpactText(target.x + 20, target.y - 20, dashTexts[baseIdx]);
          baseIdx++;
          if (baseIdx < bases.length) {
            this.time.delayedCall(300, runToBase);
          } else {
            this.time.delayedCall(600, () => this.showResult());
          }
        },
      });
    };

    this.time.delayedCall(600, runToBase);
  }

  // ========== 筋力トレーニング ==========
  private playStrengthTraining(): void {
    this.cameras.main.setBackgroundColor(0x1A1A2E);

    // 室内ジム風
    const gymBg = this.add.graphics();
    gymBg.fillStyle(0x2A2A3E, 1);
    gymBg.fillRect(0, GAME_HEIGHT * 0.2, GAME_WIDTH, GAME_HEIGHT * 0.5);
    gymBg.lineStyle(2, 0x444466, 0.5);
    gymBg.strokeRect(0, GAME_HEIGHT * 0.2, GAME_WIDTH, GAME_HEIGHT * 0.5);

    // キャラ
    const charKey = 'prac_muscle';
    PlayerGenerator.generateTexture(this, charKey, {
      teamId: 'hoshinagi',
      hairColor: this.player.hairColor,
      eyeType: this.player.eyeType,
      browType: this.player.browType,
      expression: 'happy',
      hasGlove: false,
      hasBat: false,
      isLeftHanded: false,
    }, 2.5);
    const char = this.add.image(GAME_WIDTH / 2, GAME_HEIGHT * 0.40, charKey);
    char.setScale(1.5);

    // ダンベル
    const dumbbell1 = this.drawDumbbell(GAME_WIDTH * 0.28, GAME_HEIGHT * 0.43);
    const dumbbell2 = this.drawDumbbell(GAME_WIDTH * 0.72, GAME_HEIGHT * 0.43);

    const repTexts = ['ふんっ！', 'はぁっ！', 'うおおお！', 'パワーアップ！'];
    let rep = 0;
    const maxReps = 4;

    const doRep = () => {
      // 上げる
      this.tweens.add({
        targets: [char, dumbbell1, dumbbell2],
        y: `-=20`,
        scaleY: char === char ? 1.6 : 1,
        duration: 300,
        ease: 'Quad.easeOut',
        onComplete: () => {
          this.cameras.main.shake(40, 0.002);
          this.showImpactText(GAME_WIDTH / 2 + 80, GAME_HEIGHT * 0.33, repTexts[rep]);

          // 汗エフェクト
          this.spawnSweat(GAME_WIDTH / 2, GAME_HEIGHT * 0.30);

          // 下ろす
          this.tweens.add({
            targets: [char, dumbbell1, dumbbell2],
            y: `+=20`,
            scaleY: 1.5,
            duration: 400,
            ease: 'Quad.easeIn',
            onComplete: () => {
              rep++;
              if (rep < maxReps) {
                this.time.delayedCall(250, doRep);
              } else {
                this.time.delayedCall(500, () => this.showResult());
              }
            },
          });
        },
      });
    };

    this.time.delayedCall(600, doRep);
  }

  // ========== 休息 ==========
  private playRest(): void {
    this.cameras.main.setBackgroundColor(0x0A0A1E);

    // 夜空
    for (let i = 0; i < 30; i++) {
      const star = this.add.circle(
        Phaser.Math.Between(0, GAME_WIDTH),
        Phaser.Math.Between(0, GAME_HEIGHT * 0.6),
        Phaser.Math.Between(1, 3),
        0xFFFFFF,
        Phaser.Math.FloatBetween(0.3, 1.0)
      );
      this.tweens.add({
        targets: star,
        alpha: 0.2,
        duration: Phaser.Math.Between(800, 2000),
        yoyo: true,
        repeat: -1,
      });
    }

    // ベッド風
    const bed = this.add.graphics();
    bed.fillStyle(0x3355AA, 0.8);
    bed.fillRoundedRect(GAME_WIDTH * 0.15, GAME_HEIGHT * 0.45, GAME_WIDTH * 0.7, 80, 10);
    bed.fillStyle(0xFFFFFF, 0.9);
    bed.fillRoundedRect(GAME_WIDTH * 0.18, GAME_HEIGHT * 0.44, 60, 30, 8); // 枕

    // キャラ寝てる
    const charKey = 'prac_rest';
    PlayerGenerator.generateTexture(this, charKey, {
      teamId: 'hoshinagi',
      hairColor: this.player.hairColor,
      eyeType: this.player.eyeType,
      browType: this.player.browType,
      expression: 'happy',
      hasGlove: false,
      hasBat: false,
      isLeftHanded: false,
    }, 2);
    const sleeper = this.add.image(GAME_WIDTH / 2, GAME_HEIGHT * 0.42, charKey);
    sleeper.setAngle(90);
    sleeper.setScale(1.3);

    // Zzz演出
    let zCount = 0;
    const spawnZ = () => {
      const z = this.add.text(
        GAME_WIDTH * 0.6 + Phaser.Math.Between(-10, 10),
        GAME_HEIGHT * 0.38,
        'Z',
        {
          fontFamily: '"M PLUS Rounded 1c", sans-serif',
          fontSize: `${20 + zCount * 4}px`,
          color: '#88BBFF',
          fontStyle: 'bold',
        }
      ).setAlpha(0);

      this.tweens.add({
        targets: z,
        alpha: 1,
        y: GAME_HEIGHT * 0.28 - zCount * 20,
        x: GAME_WIDTH * 0.62 + zCount * 15,
        scale: 1.3,
        duration: 1200,
        ease: 'Sine.easeOut',
        onComplete: () => {
          this.tweens.add({
            targets: z,
            alpha: 0,
            duration: 400,
            onComplete: () => z.destroy(),
          });
        },
      });

      zCount++;
      if (zCount < 5) {
        this.time.delayedCall(600, spawnZ);
      } else {
        this.time.delayedCall(800, () => this.showResult());
      }
    };

    this.time.delayedCall(400, spawnZ);
  }

  // ========== 遊ぶ ==========
  private playFreeTime(): void {
    this.cameras.main.setBackgroundColor(0x87CEEB);

    // 公園風背景
    const park = this.add.graphics();
    park.fillStyle(0x228B22, 1);
    park.fillRect(0, GAME_HEIGHT * 0.55, GAME_WIDTH, GAME_HEIGHT * 0.45);
    // 木
    this.drawTree(GAME_WIDTH * 0.15, GAME_HEIGHT * 0.50);
    this.drawTree(GAME_WIDTH * 0.85, GAME_HEIGHT * 0.48);

    // 太陽
    const sun = this.add.circle(GAME_WIDTH * 0.8, GAME_HEIGHT * 0.15, 35, 0xFFD700);
    this.tweens.add({ targets: sun, scale: 1.1, duration: 1500, yoyo: true, repeat: -1 });

    // キャラ
    const charKey = 'prac_play';
    PlayerGenerator.generateTexture(this, charKey, {
      teamId: 'hoshinagi',
      hairColor: this.player.hairColor,
      eyeType: this.player.eyeType,
      browType: this.player.browType,
      expression: 'happy',
      hasGlove: false,
      hasBat: false,
      isLeftHanded: false,
    }, 2.5);
    const char = this.add.image(GAME_WIDTH / 2, GAME_HEIGHT * 0.44, charKey);
    char.setScale(1.4);

    // ジャンプ演出
    const jumpTexts = ['わーい！', 'たのしい！', 'リフレッシュ！', 'いい気分♪'];
    let jump = 0;
    const maxJumps = 4;

    const doJump = () => {
      this.tweens.add({
        targets: char,
        y: GAME_HEIGHT * 0.36,
        angle: Phaser.Math.Between(-10, 10),
        duration: 300,
        ease: 'Quad.easeOut',
        yoyo: true,
        onYoyo: () => {
          this.showImpactText(
            GAME_WIDTH / 2 + Phaser.Math.Between(-60, 60),
            GAME_HEIGHT * 0.30,
            jumpTexts[jump]
          );
          // 音符エフェクト
          this.spawnNote(char.x + Phaser.Math.Between(-30, 30), char.y - 40);
        },
        onComplete: () => {
          char.setAngle(0);
          jump++;
          if (jump < maxJumps) {
            this.time.delayedCall(400, doJump);
          } else {
            this.time.delayedCall(600, () => this.showResult());
          }
        },
      });
    };

    this.time.delayedCall(500, doJump);
  }

  // ========== デート ==========
  private playDate(): void {
    // 夕焼け背景
    const bg = this.add.graphics();
    for (let i = 0; i < GAME_HEIGHT; i++) {
      const t = i / GAME_HEIGHT;
      const r = Math.round(255 - t * 100);
      const g = Math.round(140 - t * 80);
      const b = Math.round(50 + t * 100);
      bg.fillStyle(Phaser.Display.Color.GetColor(r, g, b), 1);
      bg.fillRect(0, i, GAME_WIDTH, 1);
    }

    // 太陽（夕日）
    this.add.circle(GAME_WIDTH * 0.5, GAME_HEIGHT * 0.40, 50, 0xFF6633, 0.8);

    // キャラ2人
    const charKey1 = 'prac_date1';
    PlayerGenerator.generateTexture(this, charKey1, {
      teamId: 'hoshinagi',
      hairColor: this.player.hairColor,
      eyeType: this.player.eyeType,
      browType: this.player.browType,
      expression: 'happy',
      hasGlove: false,
      hasBat: false,
      isLeftHanded: false,
    }, 2);
    const char1 = this.add.image(GAME_WIDTH * 0.38, GAME_HEIGHT * 0.52, charKey1);
    char1.setScale(1.3);

    const charKey2 = 'prac_date2';
    PlayerGenerator.generateTexture(this, charKey2, {
      teamId: 'hoshinagi',
      hairColor: '#8B4513',
      eyeType: 1,
      browType: 1,
      expression: 'happy',
      hasGlove: false,
      hasBat: false,
      isLeftHanded: false,
    }, 2);
    const char2 = this.add.image(GAME_WIDTH * 0.62, GAME_HEIGHT * 0.52, charKey2);
    char2.setScale(1.3);

    // ハートエフェクト
    let heartCount = 0;
    const spawnHeart = () => {
      const hx = GAME_WIDTH / 2 + Phaser.Math.Between(-50, 50);
      const hy = GAME_HEIGHT * 0.45;
      const heart = this.add.text(hx, hy, '♥', {
        fontSize: `${Phaser.Math.Between(20, 36)}px`,
        color: Phaser.Math.RND.pick(['#FF69B4', '#FF1493', '#FF6B9D', '#FFB6C1']),
      }).setOrigin(0.5).setAlpha(0);

      this.tweens.add({
        targets: heart,
        alpha: 1,
        y: hy - 80 - heartCount * 15,
        scale: 1.2,
        duration: 1000,
        ease: 'Sine.easeOut',
        onComplete: () => {
          this.tweens.add({
            targets: heart,
            alpha: 0,
            duration: 500,
            onComplete: () => heart.destroy(),
          });
        },
      });

      heartCount++;
      if (heartCount < 6) {
        this.time.delayedCall(500, spawnHeart);
      } else {
        this.time.delayedCall(800, () => this.showResult());
      }
    };

    // 2人揺れ
    this.tweens.add({
      targets: [char1, char2],
      y: GAME_HEIGHT * 0.51,
      duration: 1200,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    this.time.delayedCall(500, spawnHeart);
  }

  // ========== 特訓 ==========
  private playSpecialTraining(): void {
    // 激しい背景
    this.cameras.main.setBackgroundColor(0x1A0A0A);

    // 炎エフェクト背景
    const flameBg = this.add.graphics();
    flameBg.fillStyle(0x330000, 0.5);
    flameBg.fillRect(0, GAME_HEIGHT * 0.2, GAME_WIDTH, GAME_HEIGHT * 0.5);

    // キャラ（気合の表情）
    const charKey = 'prac_special';
    PlayerGenerator.generateTexture(this, charKey, {
      teamId: 'hoshinagi',
      hairColor: this.player.hairColor,
      eyeType: this.player.eyeType,
      browType: this.player.browType,
      expression: 'moodMax',
      hasGlove: false,
      hasBat: true,
      isLeftHanded: this.player.batHand === 'left',
    }, 2.5);
    const char = this.add.image(GAME_WIDTH / 2, GAME_HEIGHT * 0.40, charKey);
    char.setScale(1.5);

    // 炎を周囲にスパーク
    this.spawnFlames(char.x, char.y);

    const specialTexts = ['うおおお！', '限界突破！', 'まだまだ！', '全力だ！', '超えろ！'];
    let phase = 0;

    const doPhase = () => {
      // 激しい動き
      this.tweens.add({
        targets: char,
        scaleX: 1.6,
        scaleY: 1.4,
        angle: Phaser.Math.Between(-8, 8),
        duration: 150,
        yoyo: true,
        repeat: 2,
        onRepeat: () => {
          this.cameras.main.shake(40, 0.004);
          AudioGenerator.playSwingSound();
        },
        onComplete: () => {
          this.showImpactText(
            GAME_WIDTH / 2 + Phaser.Math.Between(-80, 80),
            GAME_HEIGHT * 0.28,
            specialTexts[phase],
            '#FF4444'
          );
          this.spawnFlames(char.x, char.y);

          phase++;
          if (phase < specialTexts.length) {
            this.time.delayedCall(500, doPhase);
          } else {
            // 最後に大爆発
            this.time.delayedCall(300, () => {
              this.cameras.main.flash(300, 255, 200, 50);
              this.showImpactText(GAME_WIDTH / 2, GAME_HEIGHT * 0.25, '完了！！', '#FFD700', 36);
              this.time.delayedCall(800, () => this.showResult());
            });
          }
        },
      });
    };

    this.time.delayedCall(600, doPhase);
  }

  // ========= 共通ヘルパー =========

  private drawGround(): void {
    const g = this.add.graphics();
    g.fillStyle(COLORS.BG_FIELD, 0.4);
    g.fillRect(0, GAME_HEIGHT * 0.50, GAME_WIDTH, GAME_HEIGHT * 0.5);

    // 土部分
    g.fillStyle(0xC19A6B, 0.3);
    g.fillEllipse(GAME_WIDTH / 2, GAME_HEIGHT * 0.60, GAME_WIDTH * 0.7, 80);
  }

  private launchBall(x: number, y: number): void {
    const ball = this.add.circle(x, y, 5, 0xFFFFFF);
    ball.setDepth(50);

    const angle = Phaser.Math.Between(-40, 40) * (Math.PI / 180);
    const speed = Phaser.Math.Between(300, 500);
    const dx = Math.sin(angle) * speed;
    const dy = -Math.cos(angle) * speed * 0.7;

    this.tweens.add({
      targets: ball,
      x: x + dx,
      y: y + dy,
      alpha: 0,
      scale: 0.3,
      duration: 800,
      ease: 'Quad.easeOut',
      onComplete: () => ball.destroy(),
    });
  }

  private showImpactText(x: number, y: number, text: string, color: string = '#FFFFFF', size: number = 22): void {
    const t = this.add.text(x, y, text, {
      fontFamily: '"M PLUS Rounded 1c", sans-serif',
      fontSize: `${size}px`,
      color,
      fontStyle: 'bold',
      stroke: '#000000',
      strokeThickness: 3,
    }).setOrigin(0.5).setAlpha(0).setDepth(100);

    this.tweens.add({
      targets: t,
      alpha: 1,
      y: y - 20,
      scale: 1.2,
      duration: 200,
      ease: 'Back.easeOut',
      onComplete: () => {
        this.tweens.add({
          targets: t,
          alpha: 0,
          y: y - 50,
          duration: 600,
          delay: 300,
          onComplete: () => t.destroy(),
        });
      },
    });
  }

  private drawSpeedLines(x: number, startY: number, endY: number): void {
    const g = this.add.graphics();
    g.setDepth(40);
    for (let i = 0; i < 8; i++) {
      const lx = x + Phaser.Math.Between(-30, 30);
      g.lineStyle(1, 0xCCCCCC, 0.4);
      g.beginPath();
      g.moveTo(lx, startY + Phaser.Math.Between(-10, 10));
      g.lineTo(lx + Phaser.Math.Between(-5, 5), endY - 20);
      g.strokePath();
    }
    this.tweens.add({
      targets: g,
      alpha: 0,
      duration: 400,
      delay: 200,
      onComplete: () => g.destroy(),
    });
  }

  private spawnDustTrail(x: number, y: number): void {
    if (Math.random() > 0.3) return; // 間引く
    const dust = this.add.circle(
      x + Phaser.Math.Between(-5, 5),
      y + Phaser.Math.Between(-3, 3),
      Phaser.Math.Between(2, 5),
      0xC19A6B,
      0.6
    );
    this.tweens.add({
      targets: dust,
      alpha: 0,
      scale: 2,
      y: y + Phaser.Math.Between(5, 15),
      duration: 400,
      onComplete: () => dust.destroy(),
    });
  }

  private spawnSweat(x: number, y: number): void {
    for (let i = 0; i < 3; i++) {
      const drop = this.add.text(
        x + Phaser.Math.Between(-30, 30),
        y,
        '💧',
        { fontSize: '14px' }
      ).setDepth(100);

      this.tweens.add({
        targets: drop,
        y: y + 40 + Phaser.Math.Between(10, 30),
        alpha: 0,
        duration: 600,
        delay: i * 100,
        onComplete: () => drop.destroy(),
      });
    }
  }

  private spawnNote(x: number, y: number): void {
    const notes = ['♪', '♫', '♬'];
    const note = this.add.text(
      x, y,
      Phaser.Math.RND.pick(notes),
      {
        fontSize: '22px',
        color: Phaser.Math.RND.pick(['#FFD700', '#FF69B4', '#66CCFF']),
      }
    ).setOrigin(0.5).setDepth(100);

    this.tweens.add({
      targets: note,
      y: y - 60,
      alpha: 0,
      scale: 1.5,
      duration: 1000,
      ease: 'Sine.easeOut',
      onComplete: () => note.destroy(),
    });
  }

  private spawnFlames(cx: number, cy: number): void {
    for (let i = 0; i < 12; i++) {
      const fx = cx + Phaser.Math.Between(-50, 50);
      const fy = cy + Phaser.Math.Between(-20, 30);
      const flame = this.add.text(fx, fy, '🔥', {
        fontSize: `${Phaser.Math.Between(14, 24)}px`,
      }).setAlpha(0).setDepth(80);

      this.tweens.add({
        targets: flame,
        alpha: 1,
        y: fy - Phaser.Math.Between(30, 80),
        scale: Phaser.Math.FloatBetween(0.5, 1.2),
        duration: Phaser.Math.Between(400, 800),
        delay: i * 50,
        onComplete: () => {
          this.tweens.add({
            targets: flame,
            alpha: 0,
            duration: 300,
            onComplete: () => flame.destroy(),
          });
        },
      });
    }
  }

  private drawDumbbell(x: number, y: number): Phaser.GameObjects.Container {
    const container = this.add.container(x, y);
    const bar = this.add.rectangle(0, 0, 60, 6, 0xAAAAAA);
    const left = this.add.rectangle(-30, 0, 14, 24, 0x444444);
    const right = this.add.rectangle(30, 0, 14, 24, 0x444444);
    container.add([bar, left, right]);
    container.setDepth(50);
    return container;
  }

  private drawTree(x: number, y: number): void {
    const g = this.add.graphics();
    g.fillStyle(0x8B4513, 1);
    g.fillRect(x - 6, y, 12, 40);
    g.fillStyle(0x228B22, 1);
    g.fillCircle(x, y - 5, 30);
    g.fillStyle(0x2E8B2E, 0.7);
    g.fillCircle(x - 12, y + 5, 20);
    g.fillCircle(x + 12, y + 5, 20);
  }

  // ========= リザルト表示 =========
  private showResult(): void {
    const result = this.turnResult;

    // オーバーレイ
    const overlay = this.add.rectangle(
      GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x000000, 0
    ).setDepth(200);

    this.tweens.add({
      targets: overlay,
      fillAlpha: 0.7,
      duration: 300,
    });

    // 結果パネル
    const panelY = GAME_HEIGHT * 0.40;
    const panel = this.add.graphics().setDepth(201);
    panel.fillStyle(0x1A1A2E, 0.95);
    panel.fillRoundedRect(GAME_WIDTH * 0.08, panelY - 80, GAME_WIDTH * 0.84, 340, 12);
    panel.lineStyle(2, COLORS.ACCENT, 0.6);
    panel.strokeRoundedRect(GAME_WIDTH * 0.08, panelY - 80, GAME_WIDTH * 0.84, 340, 12);

    // タイトル
    this.add.text(GAME_WIDTH / 2, panelY - 55, '練習結果', {
      fontFamily: '"M PLUS Rounded 1c", sans-serif',
      fontSize: '22px',
      color: '#FFD700',
      fontStyle: 'bold',
    }).setOrigin(0.5).setDepth(202);

    // SP獲得
    const lines: string[] = [];
    if (result.spGained.batting > 0) lines.push(`打撃SP  +${result.spGained.batting}`);
    if (result.spGained.pitching > 0) lines.push(`投球SP  +${result.spGained.pitching}`);
    if (result.spGained.fieldRun > 0) lines.push(`走守SP  +${result.spGained.fieldRun}`);
    if (result.spGained.general > 0) lines.push(`汎用SP  +${result.spGained.general}`);
    if (result.hpChange < 0) lines.push(`体力  ${result.hpChange}`);
    if (result.hpChange > 0) lines.push(`体力  +${result.hpChange}`);
    if (result.moodChange) lines.push('やる気変動！');
    // B1/B2: タッグ・コンボ表示
    if (result.practiceResult && result.practiceResult.tagNPCs.length > 0) {
      lines.push(`タッグ練習！ (+${result.practiceResult.tagNPCs.length}人)`);
      if (result.practiceResult.tagNPCs.length >= 2) lines.push('コンボボーナス発動！');
    }
    // B6: センスブースト表示
    if (result.practiceResult && result.practiceResult.isSenseBoosted) {
      lines.push('センス○ SP UP！');
    }
    // 才能取得
    if (result.talentAcquired) {
      lines.push(`★ ${result.talentAcquired.name} 取得！`);
    }
    // デート結果
    if (result.dateResult) {
      lines.push(`${result.dateResult.npcName}とデート♪ 好感度+${result.dateResult.affinityGain}`);
    }

    lines.forEach((line, i) => {
      const color = line.includes('+') ? '#44FF44' : line.includes('-') ? '#FF4444' : '#FFFFFF';
      const t = this.add.text(GAME_WIDTH / 2, panelY - 15 + i * 28, line, {
        fontFamily: '"M PLUS Rounded 1c", sans-serif',
        fontSize: '17px',
        color,
        fontStyle: 'bold',
      }).setOrigin(0.5).setDepth(202).setAlpha(0);

      this.tweens.add({
        targets: t,
        alpha: 1,
        x: GAME_WIDTH / 2,
        duration: 200,
        delay: i * 120,
        ease: 'Back.easeOut',
      });
    });

    // 故障
    if (result.injured) {
      EventEffect.playInjury(this);
      const injText = this.add.text(GAME_WIDTH / 2, panelY + 170, `⚠ 故障発生！${result.injuryTurns}週間離脱`, {
        fontFamily: '"M PLUS Rounded 1c", sans-serif',
        fontSize: '16px',
        color: '#FF4444',
        fontStyle: 'bold',
      }).setOrigin(0.5).setDepth(202);
      this.cameras.main.shake(100, 0.005);
    }

    // 続けるボタン
    const btnY = panelY + 230;
    const btnBg = this.add.graphics().setDepth(202);
    btnBg.fillStyle(COLORS.ACCENT, 0.9);
    btnBg.fillRoundedRect(GAME_WIDTH / 2 - 80, btnY - 20, 160, 40, 8);

    this.add.text(GAME_WIDTH / 2, btnY, 'OK', {
      fontFamily: '"M PLUS Rounded 1c", sans-serif',
      fontSize: '20px',
      color: '#000000',
      fontStyle: 'bold',
    }).setOrigin(0.5).setDepth(203);

    this.add.rectangle(GAME_WIDTH / 2, btnY, 160, 40, 0x000000, 0)
      .setInteractive().setDepth(204)
      .on('pointerdown', () => {
        AudioGenerator.playSelectSound();
        // イベントあれば遷移、なければRisshiSceneに戻る
        if (result.event) {
          this.scene.start('EventScene', {
            event: result.event,
            player: this.player,
          });
        } else {
          this.scene.start('RisshiScene', { player: this.player });
        }
      });
  }
}
