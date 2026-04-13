import * as Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT, COLORS, ActionCommand, ACTION_LABELS, MOOD_LABELS, TOTAL_TURNS } from '../utils/constants';
import { PlayerData, createDefaultPitcher } from '../characters/PlayerData';
import { RisshiManager } from '../risshi/RisshiManager';
import { EventSystem, GameEvent, EventChoice } from '../risshi/EventSystem';
import { StatusPanel } from '../ui/StatusPanel';
import { CommandMenu } from '../ui/CommandMenu';
import { DialogBox } from '../ui/DialogBox';
import { AudioGenerator } from '../utils/AudioGenerator';
import { EventEffect } from '../animations/EventEffect';
import { PlayerGenerator } from '../characters/PlayerGenerator';

export class RisshiScene extends Phaser.Scene {
  private manager!: RisshiManager;
  private statusPanel!: StatusPanel;
  private commandMenu!: CommandMenu;
  private dialog!: DialogBox;
  private scheduleText!: Phaser.GameObjects.Text;
  private playerSprite!: Phaser.GameObjects.Image;

  constructor() {
    super({ key: 'RisshiScene' });
  }

  init(data: { player?: PlayerData; isNew?: boolean; saveData?: { player: PlayerData; injuredTurns: number } }): void {
    if (data.saveData) {
      this.manager = new RisshiManager(data.saveData.player);
      this.manager.injuredTurns = data.saveData.injuredTurns;
    } else if (data.player) {
      this.manager = new RisshiManager(data.player);
    } else {
      // フォールバック：デフォルト選手で初期化
      this.manager = new RisshiManager(createDefaultPitcher('選手'));
    }
  }

  create(): void {
    const player = this.manager.player;

    // 背景
    this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, COLORS.BG_MENU);

    // グラウンド風背景
    const bgGr = this.add.graphics();
    bgGr.fillStyle(COLORS.BG_FIELD, 0.3);
    bgGr.fillRect(0, GAME_HEIGHT * 0.25, GAME_WIDTH, GAME_HEIGHT * 0.25);

    // スケジュール表示
    const schedule = this.manager.getCurrentSchedule();
    this.scheduleText = this.add.text(GAME_WIDTH / 2, GAME_HEIGHT * 0.04, schedule.label, {
      fontFamily: '"M PLUS Rounded 1c", sans-serif',
      fontSize: '22px',
      color: '#FFD700',
      fontStyle: 'bold',
    }).setOrigin(0.5);

    // ターン数表示
    this.add.text(GAME_WIDTH - 15, GAME_HEIGHT * 0.04, `${player.turn}/${TOTAL_TURNS}`, {
      fontFamily: '"M PLUS Rounded 1c", sans-serif',
      fontSize: '14px',
      color: '#888888',
    }).setOrigin(1, 0.5);

    // やる気表示
    this.add.text(15, GAME_HEIGHT * 0.08, MOOD_LABELS[player.mood], {
      fontFamily: '"M PLUS Rounded 1c", sans-serif',
      fontSize: '16px',
      color: player.mood === 'best' ? '#FF6B35' : player.mood === 'worst' ? '#6C7A89' : '#FFFFFF',
    });

    // 体力バー
    this.drawHPBar(GAME_WIDTH * 0.35, GAME_HEIGHT * 0.075, GAME_WIDTH * 0.3, 16, player.hp / player.maxHp);

    // SP表示（簡易）
    const spText = `打${player.sp.batting} 投${player.sp.pitching} 走守${player.sp.fieldRun} 汎${player.sp.general}`;
    this.add.text(GAME_WIDTH / 2, GAME_HEIGHT * 0.105, spText, {
      fontFamily: '"M PLUS Rounded 1c", sans-serif',
      fontSize: '13px',
      color: '#AAAAAA',
    }).setOrigin(0.5);

    // キャラクター表示
    const charKey = 'risshi_player';
    PlayerGenerator.generateTexture(this, charKey, {
      teamId: 'hoshinagi',
      hairColor: player.hairColor,
      eyeType: player.eyeType,
      browType: player.browType,
      expression: player.mood === 'best' ? 'moodMax' : player.mood === 'worst' ? 'moodMin' : 'normal',
      hasGlove: false,
      hasBat: false,
      isLeftHanded: player.throwHand === 'left',
    }, 2.5);

    this.playerSprite = this.add.image(GAME_WIDTH / 2, GAME_HEIGHT * 0.30, charKey);
    this.playerSprite.setScale(1.8);
    this.tweens.add({
      targets: this.playerSprite,
      y: GAME_HEIGHT * 0.30 - 5,
      duration: 1500,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    // 故障中メッセージ
    if (this.manager.injuredTurns > 0) {
      this.add.text(GAME_WIDTH / 2, GAME_HEIGHT * 0.42, `故障中… あと${this.manager.injuredTurns}週`, {
        fontFamily: '"M PLUS Rounded 1c", sans-serif',
        fontSize: '20px',
        color: '#FF4444',
        fontStyle: 'bold',
      }).setOrigin(0.5);
    }

    // コマンドメニュー
    const menuItems = [
      { label: '打撃練習', key: 'battingPractice' },
      { label: '投球練習', key: 'pitchingPractice' },
      { label: '走守練習', key: 'runFieldPractice' },
      { label: '筋トレ', key: 'strengthTraining' },
      { label: '休息', key: 'rest' },
      { label: '遊ぶ', key: 'play' },
      { label: 'デート', key: 'date' },
      { label: '特訓', key: 'specialTraining' },
    ];

    // 故障中はほぼ行動不能
    const disabled = new Set<string>();
    if (this.manager.injuredTurns > 0) {
      menuItems.forEach(item => {
        if (item.key !== 'rest') disabled.add(item.key);
      });
    }

    this.commandMenu = new CommandMenu(
      this,
      GAME_WIDTH * 0.075,
      GAME_HEIGHT * 0.55,
      menuItems.map(m => ({ ...m, enabled: !disabled.has(m.key) })),
      2
    );

    this.commandMenu.setOnSelect((key) => {
      AudioGenerator.playSelectSound();
      this.executeAction(key as ActionCommand);
    });

    // ダイアログ
    this.dialog = new DialogBox(this);

    // 各種ボタン
    this.createSmallButton(GAME_WIDTH * 0.15, GAME_HEIGHT * 0.48, 'ステータス', () => this.showStatusDetail());
    this.createSmallButton(GAME_WIDTH * 0.5, GAME_HEIGHT * 0.48, '能力UP', () => this.goToAbilityUp());
    this.createSmallButton(GAME_WIDTH * 0.85, GAME_HEIGHT * 0.48, 'セーブ', () => this.saveGame());

    // 大会チェック
    const tournamentEvent = this.manager.isTournamentTurn();
    if (tournamentEvent) {
      this.time.delayedCall(500, () => {
        if (tournamentEvent.type === 'tournament') {
          this.dialog.show('大会情報', `${tournamentEvent.label}が始まります！`, () => {
            // 大会：ランダムな対戦相手を選出
            const opponents = ['teisei', 'hokurei', 'nanyou', 'kaihin', 'nerima', 'sakuraoka', 'shinonome'];
            const opponentId = opponents[Math.floor(Math.random() * opponents.length)];
            this.scene.start('MatchScene', {
              player: this.manager.player,
              opponentTeamId: opponentId,
              tournamentRound: 1,
            });
          });
        } else if (tournamentEvent.type === 'camp') {
          // A14: 冬季合宿イベント
          const eventSystem = new EventSystem();
          const campEvent = eventSystem.getWinterCampEvent();
          this.scene.start('EventScene', {
            event: campEvent,
            player: this.manager.player,
            manager: this.manager,
          });
        }
      });
    }

    // ゲーム終了チェック
    if (this.manager.isGameEnd()) {
      this.time.delayedCall(500, () => {
        this.scene.start('EndingScene', { player: this.manager.player });
      });
    }
  }

  private executeAction(action: ActionCommand): void {
    const result = this.manager.executeTurn(action);

    // 練習演出シーンへ遷移
    this.scene.start('PracticeAnimScene', {
      action,
      player: this.manager.player,
      turnResult: result,
    });
  }

  private showEvent(event: GameEvent): void {
    if (event.choices && event.choices.length > 0) {
      this.showEventWithChoices(event);
    } else if (event.autoEffect) {
      const eventSystem = new EventSystem();
      eventSystem.applyEffect(this.manager.player, event.autoEffect);
      this.dialog.show(event.title, `${event.description}\n\n${event.autoEffect.message}`, () => {
        this.reloadScene();
      });
    } else {
      this.dialog.show(event.title, event.description, () => {
        this.reloadScene();
      });
    }
  }

  private showEventWithChoices(event: GameEvent): void {
    // イベント画面に遷移
    this.scene.start('EventScene', {
      event,
      player: this.manager.player,
      manager: this.manager,
    });
  }

  private showStatusDetail(): void {
    // statusPanelがあれば破棄して再表示
    if (this.statusPanel) {
      this.statusPanel.destroy();
    }
    this.statusPanel = new StatusPanel(
      this,
      GAME_WIDTH * 0.05,
      GAME_HEIGHT * 0.12,
      this.manager.player
    );

    // タップで閉じる
    this.input.once('pointerdown', () => {
      if (this.statusPanel) {
        this.statusPanel.destroy();
      }
    });
  }

  private goToAbilityUp(): void {
    this.scene.start('AbilityUpScene', { player: this.manager.player, manager: this.manager });
  }

  private saveGame(): void {
    this.manager.saveGame();
    this.dialog.show('セーブ', 'セーブしました！', () => {});
  }

  private reloadScene(): void {
    this.scene.restart({ player: this.manager.player, isNew: false });
  }

  private drawHPBar(x: number, y: number, w: number, h: number, ratio: number): void {
    const g = this.add.graphics();
    g.fillStyle(0x333333, 1);
    g.fillRoundedRect(x, y - h / 2, w, h, h / 2);
    const color = ratio > 0.5 ? 0x44FF44 : ratio > 0.3 ? 0xFF8C00 : 0xFF4444;
    g.fillStyle(color, 1);
    g.fillRoundedRect(x, y - h / 2, w * Math.max(0, ratio), h, h / 2);
    this.add.text(x + w + 8, y, `${Math.round(ratio * 100)}`, {
      fontFamily: '"M PLUS Rounded 1c", sans-serif',
      fontSize: '13px',
      color: '#FFFFFF',
    }).setOrigin(0, 0.5);
  }

  private createSmallButton(x: number, y: number, label: string, onClick: () => void): void {
    const w = GAME_WIDTH * 0.25;
    const h = 36;
    const bg = this.add.graphics();
    bg.fillStyle(COLORS.CMD_BG, 0.8);
    bg.fillRoundedRect(x - w / 2, y - h / 2, w, h, 8);
    bg.lineStyle(1, COLORS.ACCENT, 0.5);
    bg.strokeRoundedRect(x - w / 2, y - h / 2, w, h, 8);

    this.add.text(x, y, label, {
      fontFamily: '"M PLUS Rounded 1c", sans-serif',
      fontSize: '14px',
      color: '#FFFFFF',
    }).setOrigin(0.5);

    this.add.rectangle(x, y, w, h, 0x000000, 0).setInteractive()
      .on('pointerdown', onClick);
  }
}
