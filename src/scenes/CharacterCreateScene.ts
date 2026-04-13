import * as Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT, COLORS, POSITION_LABELS, Position } from '../utils/constants';
import { PlayerData, createDefaultPitcher, createDefaultBatter } from '../characters/PlayerData';
import { PlayerGenerator } from '../characters/PlayerGenerator';
import { AudioGenerator } from '../utils/AudioGenerator';

export class CharacterCreateScene extends Phaser.Scene {
  private playerName: string = '';
  private selectedPosition: 'pitcher' | 'batter' = 'pitcher';
  private throwHand: 'left' | 'right' = 'right';
  private batHand: 'left' | 'right' = 'right';
  private previewSprite: Phaser.GameObjects.Image | null = null;

  constructor() {
    super({ key: 'CharacterCreateScene' });
  }

  create(): void {
    // 背景
    this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, COLORS.BG_MENU);

    // タイトル
    this.add.text(GAME_WIDTH / 2, GAME_HEIGHT * 0.05, '主人公作成', {
      fontFamily: '"M PLUS Rounded 1c", sans-serif',
      fontSize: '32px',
      color: '#FFD700',
      fontStyle: 'bold',
    }).setOrigin(0.5);

    let yPos = GAME_HEIGHT * 0.12;

    // 名前入力
    this.add.text(GAME_WIDTH * 0.1, yPos, '名前：', {
      fontFamily: '"M PLUS Rounded 1c", sans-serif',
      fontSize: '20px',
      color: '#FFFFFF',
    });

    const nameDisplay = this.add.text(GAME_WIDTH * 0.35, yPos, 'ヒカル', {
      fontFamily: '"M PLUS Rounded 1c", sans-serif',
      fontSize: '20px',
      color: '#FFD700',
      backgroundColor: '#1A1A2E',
      padding: { x: 12, y: 6 },
    }).setInteractive();

    this.playerName = 'ヒカル';

    nameDisplay.on('pointerdown', () => {
      const name = window.prompt('主人公の名前を入力してください', this.playerName);
      if (name && name.trim()) {
        this.playerName = name.trim().substring(0, 8);
        nameDisplay.setText(this.playerName);
      }
    });

    yPos += 60;

    // ポジション選択
    this.add.text(GAME_WIDTH * 0.1, yPos, 'ポジション：', {
      fontFamily: '"M PLUS Rounded 1c", sans-serif',
      fontSize: '20px',
      color: '#FFFFFF',
    });

    const posButtons: Phaser.GameObjects.Text[] = [];
    const positions: Array<{ key: 'pitcher' | 'batter'; label: string }> = [
      { key: 'pitcher', label: '投手' },
      { key: 'batter', label: '野手' },
    ];

    positions.forEach((pos, i) => {
      const btn = this.add.text(
        GAME_WIDTH * 0.35 + i * 140, yPos,
        pos.label,
        {
          fontFamily: '"M PLUS Rounded 1c", sans-serif',
          fontSize: '20px',
          color: this.selectedPosition === pos.key ? '#FFD700' : '#888888',
          backgroundColor: this.selectedPosition === pos.key ? '#1B3A6B' : '#1A1A2E',
          padding: { x: 16, y: 8 },
        }
      ).setInteractive();

      btn.on('pointerdown', () => {
        AudioGenerator.playCursorSound();
        this.selectedPosition = pos.key;
        posButtons.forEach((b, j) => {
          b.setColor(positions[j].key === pos.key ? '#FFD700' : '#888888');
          b.setBackgroundColor(positions[j].key === pos.key ? '#1B3A6B' : '#1A1A2E');
        });
        this.updatePreview();
      });

      posButtons.push(btn);
    });

    yPos += 60;

    // 利き腕
    this.add.text(GAME_WIDTH * 0.1, yPos, '投げ：', {
      fontFamily: '"M PLUS Rounded 1c", sans-serif',
      fontSize: '20px',
      color: '#FFFFFF',
    });

    const throwButtons: Phaser.GameObjects.Text[] = [];
    const hands: Array<{ key: 'left' | 'right'; label: string }> = [
      { key: 'right', label: '右投げ' },
      { key: 'left', label: '左投げ' },
    ];

    hands.forEach((hand, i) => {
      const btn = this.add.text(
        GAME_WIDTH * 0.35 + i * 140, yPos,
        hand.label,
        {
          fontFamily: '"M PLUS Rounded 1c", sans-serif',
          fontSize: '20px',
          color: this.throwHand === hand.key ? '#FFD700' : '#888888',
          backgroundColor: this.throwHand === hand.key ? '#1B3A6B' : '#1A1A2E',
          padding: { x: 16, y: 8 },
        }
      ).setInteractive();

      btn.on('pointerdown', () => {
        AudioGenerator.playCursorSound();
        this.throwHand = hand.key;
        throwButtons.forEach((b, j) => {
          b.setColor(hands[j].key === hand.key ? '#FFD700' : '#888888');
          b.setBackgroundColor(hands[j].key === hand.key ? '#1B3A6B' : '#1A1A2E');
        });
      });

      throwButtons.push(btn);
    });

    yPos += 60;

    // 打席
    this.add.text(GAME_WIDTH * 0.1, yPos, '打席：', {
      fontFamily: '"M PLUS Rounded 1c", sans-serif',
      fontSize: '20px',
      color: '#FFFFFF',
    });

    const batButtons: Phaser.GameObjects.Text[] = [];
    const batHands: Array<{ key: 'left' | 'right'; label: string }> = [
      { key: 'right', label: '右打ち' },
      { key: 'left', label: '左打ち' },
    ];

    batHands.forEach((hand, i) => {
      const btn = this.add.text(
        GAME_WIDTH * 0.35 + i * 140, yPos,
        hand.label,
        {
          fontFamily: '"M PLUS Rounded 1c", sans-serif',
          fontSize: '20px',
          color: this.batHand === hand.key ? '#FFD700' : '#888888',
          backgroundColor: this.batHand === hand.key ? '#1B3A6B' : '#1A1A2E',
          padding: { x: 16, y: 8 },
        }
      ).setInteractive();

      btn.on('pointerdown', () => {
        AudioGenerator.playCursorSound();
        this.batHand = hand.key;
        batButtons.forEach((b, j) => {
          b.setColor(batHands[j].key === hand.key ? '#FFD700' : '#888888');
          b.setBackgroundColor(batHands[j].key === hand.key ? '#1B3A6B' : '#1A1A2E');
        });
      });

      batButtons.push(btn);
    });

    yPos += 80;

    // プレビュー
    this.add.text(GAME_WIDTH / 2, yPos, 'プレビュー', {
      fontFamily: '"M PLUS Rounded 1c", sans-serif',
      fontSize: '18px',
      color: '#AAAAAA',
    }).setOrigin(0.5);

    this.updatePreview();

    // 決定ボタン
    this.createConfirmButton(GAME_WIDTH / 2, GAME_HEIGHT * 0.88);

    // 戻るボタン
    this.add.text(GAME_WIDTH * 0.08, GAME_HEIGHT * 0.95, '← 戻る', {
      fontFamily: '"M PLUS Rounded 1c", sans-serif',
      fontSize: '18px',
      color: '#888888',
    }).setInteractive().on('pointerdown', () => {
      this.scene.start('TitleScene');
    });
  }

  private updatePreview(): void {
    if (this.previewSprite) {
      this.previewSprite.destroy();
    }

    const key = 'preview_char';
    PlayerGenerator.generateTexture(this, key, {
      teamId: 'hoshinagi',
      hairColor: '#333333',
      eyeType: 0,
      browType: 0,
      expression: 'normal',
      hasGlove: this.selectedPosition === 'pitcher',
      hasBat: this.selectedPosition === 'batter',
      isLeftHanded: this.throwHand === 'left',
    }, 3);

    this.previewSprite = this.add.image(GAME_WIDTH / 2, GAME_HEIGHT * 0.68, key);
    this.previewSprite.setScale(2);
  }

  private createConfirmButton(x: number, y: number): void {
    const w = GAME_WIDTH * 0.5;
    const h = 56;
    const bg = this.add.graphics();
    bg.fillStyle(0x2E8B57, 1);
    bg.fillRoundedRect(x - w / 2, y - h / 2, w, h, 12);
    bg.lineStyle(2, COLORS.ACCENT, 1);
    bg.strokeRoundedRect(x - w / 2, y - h / 2, w, h, 12);

    this.add.text(x, y, '決定！', {
      fontFamily: '"M PLUS Rounded 1c", sans-serif',
      fontSize: '26px',
      color: '#FFFFFF',
      fontStyle: 'bold',
    }).setOrigin(0.5);

    this.add.rectangle(x, y, w, h, 0x000000, 0).setInteractive()
      .on('pointerdown', () => {
        AudioGenerator.playSelectSound();
        this.startGame();
      });
  }

  private startGame(): void {
    let player: PlayerData;
    if (this.selectedPosition === 'pitcher') {
      player = createDefaultPitcher(this.playerName || 'ヒカル');
    } else {
      player = createDefaultBatter(this.playerName || 'ヒカル');
    }
    player.throwHand = this.throwHand;
    player.batHand = this.batHand;

    this.scene.start('RisshiScene', { player, isNew: true });
  }
}
