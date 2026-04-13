import * as Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT, COLORS, Rank, rankToNumber, numberToRank, PITCH_TYPES } from '../utils/constants';
import { PlayerData } from '../characters/PlayerData';
import { AudioGenerator } from '../utils/AudioGenerator';
import { EventEffect } from '../animations/EventEffect';
import { TalentSystem } from '../risshi/TalentSystem';

interface AbilityUpSceneData {
  player: PlayerData;
}

export class AbilityUpScene extends Phaser.Scene {
  private player!: PlayerData;
  private _scrollY = 0;

  constructor() { super({ key: 'AbilityUpScene' }); }

  init(data: AbilityUpSceneData): void { this.player = { ...data.player }; }

  create(): void {
    this.cameras.main.setBackgroundColor(0x1A1A2E);
    this.add.rectangle(GAME_WIDTH / 2, 0, GAME_WIDTH, 80, COLORS.DARK_BG, 0.9).setOrigin(0.5, 0);
    this.add.text(GAME_WIDTH / 2, 30, '能力アップ', {
      fontFamily: '"M PLUS Rounded 1c", sans-serif', fontSize: '24px', color: '#FFD700', fontStyle: 'bold',
    }).setOrigin(0.5);

    const spText = this.add.text(GAME_WIDTH / 2, 60, '', {
      fontFamily: '"M PLUS Rounded 1c", sans-serif', fontSize: '14px', color: '#FFFFFF',
    }).setOrigin(0.5);
    spText.setText(`打${this.player.sp.batting} 投${this.player.sp.pitching} 走守${this.player.sp.fieldRun} 汎${this.player.sp.general}`);

    const senseMult = TalentSystem.getSPCostMultiplier(this.player.sense);
    let y = 95;

    // A6: 球速アップ（投手のみ）
    if (this.player.position === 'pitcher') {
      const velCost = Math.round((20 + (this.player.velocity - 130) * 3) * senseMult);
      const canAffordVel = this.player.sp.pitching + this.player.sp.general >= velCost;
      y = this.drawUpgradeRow(y, `球速 ${this.player.velocity}km/h → ${this.player.velocity + 1}km/h`, velCost,
        canAffordVel, () => {
          if (this.consumeSPFrom('pitching', velCost)) {
            this.player.velocity++;
            AudioGenerator.playLevelUpSound();
            EventEffect.playAbilityUp(this, GAME_WIDTH / 2, GAME_HEIGHT / 2);
            this.time.delayedCall(400, () => this.scene.restart({ player: this.player }));
          }
        });
    }

    // 通常能力ランクアップ
    const stats: Array<{ key: string; label: string; spType: 'batting' | 'pitching' | 'fieldRun' }> = [
      { key: 'meet', label: 'ミート', spType: 'batting' },
      { key: 'power', label: 'パワー', spType: 'batting' },
      { key: 'speed', label: '走力', spType: 'fieldRun' },
      { key: 'arm', label: '肩力', spType: 'fieldRun' },
      { key: 'fielding', label: '守備力', spType: 'fieldRun' },
      { key: 'control', label: '制球', spType: 'pitching' },
      { key: 'stamina', label: 'スタミナ', spType: 'pitching' },
    ];

    for (const stat of stats) {
      const current = (this.player as any)[stat.key] as Rank;
      if (!current || rankToNumber(current) >= 7) continue;
      const next = numberToRank(rankToNumber(current) + 1);
      const baseCost = this.calcCost(current);
      const cost = Math.round(baseCost * senseMult);
      const sp = stat.spType === 'batting' ? this.player.sp.batting
        : stat.spType === 'pitching' ? this.player.sp.pitching : this.player.sp.fieldRun;
      const canAfford = sp + this.player.sp.general >= cost;

      y = this.drawUpgradeRow(y, `${stat.label} ${current} → ${next}`, cost, canAfford, () => {
        if (this.consumeSPFrom(stat.spType, cost)) {
          (this.player as any)[stat.key] = next;
          AudioGenerator.playLevelUpSound();
          EventEffect.playAbilityUp(this, GAME_WIDTH / 2, GAME_HEIGHT / 2);
          this.time.delayedCall(400, () => this.scene.restart({ player: this.player }));
        }
      });
    }

    // A6: 弾道アップ
    if (this.player.trajectory < 4) {
      const trajCost = Math.round([0, 30, 60, 100][this.player.trajectory] * senseMult);
      const canAffordTraj = this.player.sp.batting + this.player.sp.general >= trajCost;
      y = this.drawUpgradeRow(y, `弾道 ${this.player.trajectory} → ${this.player.trajectory + 1}`, trajCost,
        canAffordTraj, () => {
          if (this.consumeSPFrom('batting', trajCost)) {
            (this.player as any).trajectory = Math.min(4, this.player.trajectory + 1);
            AudioGenerator.playLevelUpSound();
            EventEffect.playAbilityUp(this, GAME_WIDTH / 2, GAME_HEIGHT / 2);
            this.time.delayedCall(400, () => this.scene.restart({ player: this.player }));
          }
        });
    }

    // A7: 変化球追加・レベルアップ
    if (this.player.position === 'pitcher') {
      y += 10;
      this.add.text(GAME_WIDTH / 2, y, '── 変化球 ──', {
        fontFamily: '"M PLUS Rounded 1c", sans-serif', fontSize: '16px', color: '#FFD700',
      }).setOrigin(0.5);
      y += 25;

      // 既存変化球のレベルアップ
      for (const pitch of this.player.pitches) {
        if (pitch.level < 5) {
          const lvlCost = Math.round((20 + pitch.level * 20) * senseMult);
          const canAfford = this.player.sp.pitching + this.player.sp.general >= lvlCost;
          const stars = '★'.repeat(pitch.level) + '☆'.repeat(5 - pitch.level);
          y = this.drawUpgradeRow(y, `${pitch.name} ${stars} → Lv${pitch.level + 1}`, lvlCost, canAfford, () => {
            if (this.consumeSPFrom('pitching', lvlCost)) {
              pitch.level = Math.min(5, pitch.level + 1) as 1 | 2 | 3 | 4 | 5;
              AudioGenerator.playLevelUpSound();
              this.time.delayedCall(400, () => this.scene.restart({ player: this.player }));
            }
          });
        }
      }

      // 新球種の習得
      const ownedIds = new Set(this.player.pitches.map(p => p.id));
      const availablePitches = Object.entries(PITCH_TYPES)
        .filter(([id]) => id !== 'straight' && !ownedIds.has(id));
      for (const [id, info] of availablePitches) {
        const newCost = Math.round(80 * senseMult);
        const canAfford = this.player.sp.pitching + this.player.sp.general >= newCost;
        y = this.drawUpgradeRow(y, `新球種: ${info.name}`, newCost, canAfford, () => {
          if (this.consumeSPFrom('pitching', newCost)) {
            this.player.pitches.push({
              id, name: info.name, category: info.category,
              level: 1, direction: info.direction,
            });
            AudioGenerator.playLevelUpSound();
            EventEffect.playAbilityUp(this, GAME_WIDTH / 2, GAME_HEIGHT / 2);
            this.time.delayedCall(400, () => this.scene.restart({ player: this.player }));
          }
        });
        if (y > GAME_HEIGHT - 120) break;
      }
    }

    // 戻るボタン
    const btnY = GAME_HEIGHT - 50;
    this.add.graphics().fillStyle(COLORS.ACCENT, 0.9).fillRoundedRect(GAME_WIDTH / 2 - 80, btnY - 20, 160, 40, 8);
    this.add.text(GAME_WIDTH / 2, btnY, '戻る', {
      fontFamily: '"M PLUS Rounded 1c", sans-serif', fontSize: '18px', color: '#FFFFFF', fontStyle: 'bold',
    }).setOrigin(0.5);
    this.add.rectangle(GAME_WIDTH / 2, btnY, 160, 40, 0x000000, 0).setInteractive()
      .on('pointerdown', () => {
        AudioGenerator.playSelectSound();
        this.scene.start('RisshiScene', { player: this.player });
      });
  }

  private drawUpgradeRow(y: number, label: string, cost: number, canAfford: boolean, onUp: () => void): number {
    const bg = this.add.graphics();
    bg.fillStyle(0x222244, 0.7);
    bg.fillRoundedRect(20, y, GAME_WIDTH - 40, 44, 6);

    this.add.text(35, y + 6, label, {
      fontFamily: '"M PLUS Rounded 1c", sans-serif', fontSize: '14px', color: '#FFFFFF',
    });
    this.add.text(GAME_WIDTH - 160, y + 6, `${cost} SP`, {
      fontFamily: '"M PLUS Rounded 1c", sans-serif', fontSize: '14px',
      color: canAfford ? '#44FF44' : '#FF4444', fontStyle: 'bold',
    });

    if (canAfford) {
      const btnX = GAME_WIDTH - 55;
      const btnG = this.add.graphics();
      btnG.fillStyle(0x2E8B57, 0.9);
      btnG.fillRoundedRect(btnX - 25, y + 6, 50, 30, 6);
      this.add.text(btnX, y + 21, 'UP', {
        fontFamily: '"M PLUS Rounded 1c", sans-serif', fontSize: '14px', color: '#FFFFFF', fontStyle: 'bold',
      }).setOrigin(0.5);
      this.add.rectangle(btnX, y + 21, 50, 30, 0x000000, 0).setInteractive().on('pointerdown', onUp);
    }
    return y + 50;
  }

  private calcCost(rank: Rank): number {
    const costs: Record<Rank, number> = { G: 15, F: 25, E: 40, D: 60, C: 100, B: 160, A: 250, S: 9999 };
    return costs[rank];
  }

  private consumeSPFrom(type: 'batting' | 'pitching' | 'fieldRun', cost: number): boolean {
    let remaining = cost;
    if (type === 'batting') {
      const from = Math.min(this.player.sp.batting, remaining);
      this.player.sp.batting -= from; remaining -= from;
    } else if (type === 'pitching') {
      const from = Math.min(this.player.sp.pitching, remaining);
      this.player.sp.pitching -= from; remaining -= from;
    } else {
      const from = Math.min(this.player.sp.fieldRun, remaining);
      this.player.sp.fieldRun -= from; remaining -= from;
    }
    if (remaining > 0) {
      if (this.player.sp.general >= remaining) {
        this.player.sp.general -= remaining;
        return true;
      }
      return false;
    }
    return true;
  }
}
