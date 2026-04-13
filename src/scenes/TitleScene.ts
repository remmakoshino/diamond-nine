import * as Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT, COLORS } from '../utils/constants';
import { AudioGenerator } from '../utils/AudioGenerator';

export class TitleScene extends Phaser.Scene {
  private stopBGM: (() => void) | null = null;

  constructor() {
    super({ key: 'TitleScene' });
  }

  create(): void {
    // 背景グラデーション
    const bg = this.add.graphics();
    for (let i = 0; i < GAME_HEIGHT; i++) {
      const t = i / GAME_HEIGHT;
      const r = Math.round(13 + t * 14);
      const g = Math.round(17 + t * 30);
      const b = Math.round(23 + t * 80);
      bg.fillStyle(Phaser.Display.Color.GetColor(r, g, b), 1);
      bg.fillRect(0, i, GAME_WIDTH, 1);
    }

    // ダイヤモンド装飾
    this.drawDiamond(GAME_WIDTH / 2, GAME_HEIGHT * 0.32, 80);

    // タイトルテキスト
    this.add.text(GAME_WIDTH / 2, GAME_HEIGHT * 0.22, '熱闘！', {
      fontFamily: '"M PLUS Rounded 1c", sans-serif',
      fontSize: '36px',
      color: '#FFD700',
      fontStyle: 'bold',
    }).setOrigin(0.5);

    this.add.text(GAME_WIDTH / 2, GAME_HEIGHT * 0.30, 'ダイヤモンドナイン', {
      fontFamily: '"M PLUS Rounded 1c", sans-serif',
      fontSize: '48px',
      color: '#FFFFFF',
      fontStyle: 'bold',
      stroke: '#1B3A6B',
      strokeThickness: 6,
    }).setOrigin(0.5);

    // サブタイトル
    this.add.text(GAME_WIDTH / 2, GAME_HEIGHT * 0.37, '〜 青春の一球 〜', {
      fontFamily: '"M PLUS Rounded 1c", sans-serif',
      fontSize: '22px',
      color: '#87CEEB',
    }).setOrigin(0.5);

    // 主人公キャラ表示
    if (this.textures.exists('player_normal')) {
      const playerImg = this.add.image(GAME_WIDTH / 2, GAME_HEIGHT * 0.52, 'player_normal');
      playerImg.setScale(2.5);
      this.tweens.add({
        targets: playerImg,
        y: GAME_HEIGHT * 0.52 - 8,
        duration: 1200,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
    }

    // メニューボタン
    this.createMenuButton(GAME_WIDTH / 2, GAME_HEIGHT * 0.70, 'はじめから', () => {
      this.stopBGMIfPlaying();
      AudioGenerator.playSelectSound();
      this.scene.start('CharacterCreateScene');
    });

    this.createMenuButton(GAME_WIDTH / 2, GAME_HEIGHT * 0.78, 'つづきから', () => {
      AudioGenerator.playSelectSound();
      this.loadGame();
    });

    // タップで音声を有効化
    const tapText = this.add.text(GAME_WIDTH / 2, GAME_HEIGHT * 0.90, 'タップしてスタート', {
      fontFamily: '"M PLUS Rounded 1c", sans-serif',
      fontSize: '18px',
      color: '#AAAAAA',
    }).setOrigin(0.5);

    this.tweens.add({
      targets: tapText,
      alpha: 0.3,
      duration: 800,
      yoyo: true,
      repeat: -1,
    });

    // 初回タップでAudioContext有効化
    this.input.once('pointerdown', () => {
      AudioGenerator.resume();
      try {
        this.stopBGM = AudioGenerator.playTitleBGM();
      } catch (_e) {
        // Audio失敗は無視
      }
    });

    // バージョン表示
    this.add.text(GAME_WIDTH - 10, GAME_HEIGHT - 10, 'v2.0.0', {
      fontFamily: '"M PLUS Rounded 1c", sans-serif',
      fontSize: '12px',
      color: '#555555',
    }).setOrigin(1, 1);
  }

  private drawDiamond(cx: number, cy: number, size: number): void {
    const g = this.add.graphics();
    g.lineStyle(3, COLORS.ACCENT, 0.6);
    g.beginPath();
    g.moveTo(cx, cy - size);
    g.lineTo(cx + size, cy);
    g.lineTo(cx, cy + size);
    g.lineTo(cx - size, cy);
    g.closePath();
    g.strokePath();
  }

  private createMenuButton(x: number, y: number, label: string, onClick: () => void): void {
    const w = GAME_WIDTH * 0.6;
    const h = 56;
    const bg = this.add.graphics();
    bg.fillStyle(COLORS.CMD_BG, 0.85);
    bg.fillRoundedRect(x - w / 2, y - h / 2, w, h, 12);
    bg.lineStyle(2, COLORS.ACCENT, 1);
    bg.strokeRoundedRect(x - w / 2, y - h / 2, w, h, 12);

    const text = this.add.text(x, y, label, {
      fontFamily: '"M PLUS Rounded 1c", sans-serif',
      fontSize: '24px',
      color: '#FFFFFF',
      fontStyle: 'bold',
    }).setOrigin(0.5);

    const hitArea = this.add.rectangle(x, y, w, h, 0x000000, 0).setInteractive();
    hitArea.on('pointerover', () => {
      bg.clear();
      bg.fillStyle(0x1B3A6B, 0.95);
      bg.fillRoundedRect(x - w / 2, y - h / 2, w, h, 12);
      bg.lineStyle(2, COLORS.ACCENT, 1);
      bg.strokeRoundedRect(x - w / 2, y - h / 2, w, h, 12);
    });
    hitArea.on('pointerout', () => {
      bg.clear();
      bg.fillStyle(COLORS.CMD_BG, 0.85);
      bg.fillRoundedRect(x - w / 2, y - h / 2, w, h, 12);
      bg.lineStyle(2, COLORS.ACCENT, 1);
      bg.strokeRoundedRect(x - w / 2, y - h / 2, w, h, 12);
    });
    hitArea.on('pointerdown', onClick);
  }

  private stopBGMIfPlaying(): void {
    if (this.stopBGM) {
      this.stopBGM();
      this.stopBGM = null;
    }
  }

  private loadGame(): void {
    const saveData = localStorage.getItem('diamond-nine-save');
    if (saveData) {
      try {
        const data = JSON.parse(saveData);
        // v2互換チェック
        if (data.player && !data.player.sense) data.player.sense = 'none';
        if (data.player && !data.player.matchHistory) data.player.matchHistory = [];
        if (data.player && data.player.injuredTurns == null) data.player.injuredTurns = 0;
        if (data.injuredTurns != null && data.player) {
          data.player.injuredTurns = data.injuredTurns;
        }
        this.stopBGMIfPlaying();
        this.scene.start('RisshiScene', { saveData: data });
      } catch {
        this.showMessage('セーブデータが壊れています');
      }
    } else {
      this.showMessage('セーブデータがありません');
    }
  }

  private showMessage(msg: string): void {
    const text = this.add.text(GAME_WIDTH / 2, GAME_HEIGHT * 0.62, msg, {
      fontFamily: '"M PLUS Rounded 1c", sans-serif',
      fontSize: '18px',
      color: '#FF4444',
    }).setOrigin(0.5);
    this.time.delayedCall(2000, () => text.destroy());
  }
}
