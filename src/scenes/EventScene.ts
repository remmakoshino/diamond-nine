import * as Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT, COLORS } from '../utils/constants';
import { PlayerData } from '../characters/PlayerData';
import { GameEvent, EventChoice, EventSystem } from '../risshi/EventSystem';
import { RisshiManager } from '../risshi/RisshiManager';
import { AudioGenerator } from '../utils/AudioGenerator';

/**
 * イベント演出・テキスト表示シーン
 */
export class EventScene extends Phaser.Scene {
  private player!: PlayerData;
  private event!: GameEvent;
  private manager!: RisshiManager;

  constructor() {
    super({ key: 'EventScene' });
  }

  init(data: { event: GameEvent; player: PlayerData; manager?: RisshiManager }): void {
    this.event = data.event;
    this.player = data.player;
    if (data.manager) this.manager = data.manager;
  }

  create(): void {
    // 背景
    this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, COLORS.BG_MENU);

    // イベントタイトル
    this.add.text(GAME_WIDTH / 2, GAME_HEIGHT * 0.1, this.event.title, {
      fontFamily: '"M PLUS Rounded 1c", sans-serif',
      fontSize: '28px',
      color: '#FFD700',
      fontStyle: 'bold',
    }).setOrigin(0.5);

    // 区切り線
    const line = this.add.graphics();
    line.lineStyle(2, COLORS.ACCENT, 0.4);
    line.beginPath();
    line.moveTo(GAME_WIDTH * 0.1, GAME_HEIGHT * 0.15);
    line.lineTo(GAME_WIDTH * 0.9, GAME_HEIGHT * 0.15);
    line.strokePath();

    // 説明テキスト
    this.add.text(GAME_WIDTH / 2, GAME_HEIGHT * 0.25, this.event.description, {
      fontFamily: '"M PLUS Rounded 1c", sans-serif',
      fontSize: '18px',
      color: '#FFFFFF',
      wordWrap: { width: GAME_WIDTH * 0.8 },
      lineSpacing: 10,
      align: 'center',
    }).setOrigin(0.5);

    // 選択肢ボタン or 自動効果処理
    if (this.event.choices && this.event.choices.length > 0) {
      this.event.choices.forEach((choice, i) => {
        this.createChoiceButton(
          GAME_WIDTH / 2,
          GAME_HEIGHT * 0.45 + i * 80,
          choice,
          i
        );
      });
    } else if (this.event.autoEffect) {
      // autoEffect: 効果を適用して結果メッセージを表示
      const eventSystem = new EventSystem();
      eventSystem.applyEffect(this.player, this.event.autoEffect);

      this.add.text(GAME_WIDTH / 2, GAME_HEIGHT * 0.45, this.event.autoEffect.message, {
        fontFamily: '"M PLUS Rounded 1c", sans-serif',
        fontSize: '18px',
        color: '#44FF44',
        wordWrap: { width: GAME_WIDTH * 0.8 },
        lineSpacing: 10,
        align: 'center',
      }).setOrigin(0.5);

      // 「つづく」ボタン
      this.createContinueButton(GAME_WIDTH / 2, GAME_HEIGHT * 0.65);
    } else {
      // choices も autoEffect もない場合のフォールバック
      this.createContinueButton(GAME_WIDTH / 2, GAME_HEIGHT * 0.45);
    }
  }

  private createContinueButton(x: number, y: number): void {
    const w = GAME_WIDTH * 0.5;
    const h = 60;
    const bg = this.add.graphics();
    bg.fillStyle(COLORS.CMD_BG, 0.9);
    bg.fillRoundedRect(x - w / 2, y - h / 2, w, h, 10);
    bg.lineStyle(2, COLORS.ACCENT, 0.8);
    bg.strokeRoundedRect(x - w / 2, y - h / 2, w, h, 10);

    this.add.text(x, y, 'つづく', {
      fontFamily: '"M PLUS Rounded 1c", sans-serif',
      fontSize: '22px',
      color: '#FFD700',
      fontStyle: 'bold',
    }).setOrigin(0.5);

    this.add.rectangle(x, y, w, h, 0x000000, 0).setInteractive()
      .on('pointerdown', () => {
        AudioGenerator.playSelectSound();
        this.scene.start('RisshiScene', { player: this.player });
      });
  }

  private createChoiceButton(x: number, y: number, choice: EventChoice, _index: number): void {
    const w = GAME_WIDTH * 0.7;
    const h = 60;
    const bg = this.add.graphics();
    bg.fillStyle(COLORS.CMD_BG, 0.9);
    bg.fillRoundedRect(x - w / 2, y - h / 2, w, h, 10);
    bg.lineStyle(2, COLORS.ACCENT, 0.8);
    bg.strokeRoundedRect(x - w / 2, y - h / 2, w, h, 10);

    this.add.text(x, y, choice.label, {
      fontFamily: '"M PLUS Rounded 1c", sans-serif',
      fontSize: '20px',
      color: '#FFFFFF',
      fontStyle: 'bold',
    }).setOrigin(0.5);

    this.add.rectangle(x, y, w, h, 0x000000, 0).setInteractive()
      .on('pointerdown', () => {
        AudioGenerator.playSelectSound();
        this.applyChoice(choice);
      });
  }

  private applyChoice(choice: EventChoice): void {
    const eventSystem = new EventSystem();
    eventSystem.applyEffect(this.player, choice.effect);

    // 結果表示
    const resultText = this.add.text(GAME_WIDTH / 2, GAME_HEIGHT * 0.7, choice.effect.message, {
      fontFamily: '"M PLUS Rounded 1c", sans-serif',
      fontSize: '18px',
      color: '#44FF44',
      wordWrap: { width: GAME_WIDTH * 0.8 },
      align: 'center',
    }).setOrigin(0.5).setAlpha(0);

    this.tweens.add({
      targets: resultText,
      alpha: 1,
      duration: 300,
    });

    this.time.delayedCall(2000, () => {
      this.scene.start('RisshiScene', { player: this.player });
    });
  }
}
