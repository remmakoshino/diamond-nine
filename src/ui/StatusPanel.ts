import * as Phaser from 'phaser';
import { PlayerData } from '../characters/PlayerData';
import { GAME_WIDTH, COLORS, MOOD_LABELS, POSITION_LABELS, Rank } from '../utils/constants';

/**
 * ステータス表示パネル — B12: フルステータス（才能+変化球リスト）
 */
export class StatusPanel {
  private scene: Phaser.Scene;
  private container: Phaser.GameObjects.Container;

  constructor(scene: Phaser.Scene, x: number, y: number, player: PlayerData) {
    this.scene = scene;
    this.container = scene.add.container(x, y);
    this.update(player);
  }

  update(player: PlayerData): void {
    this.container.removeAll(true);
    const w = GAME_WIDTH * 0.9;
    const style = { fontFamily: '"M PLUS Rounded 1c", sans-serif', fontSize: '14px', color: '#FFFFFF' };

    let yOff = 10;
    let h = 10;

    // 名前
    this.container.add(this.scene.add.text(10, yOff, `${player.name} | ${POSITION_LABELS[player.position]}`, { ...style, fontSize: '18px', color: '#FFD700' }));
    yOff += 28;

    // やる気
    this.container.add(this.scene.add.text(10, yOff, `やる気: ${MOOD_LABELS[player.mood]}`, style));
    yOff += 22;

    // 体力
    this.container.add(this.scene.add.text(10, yOff, '体力:', style));
    this.drawGauge(55, yOff + 2, 150, 14, player.hp / player.maxHp,
      player.hp > 50 ? 0x44FF44 : player.hp > 30 ? COLORS.SP_BATTING : COLORS.HP_LOW);
    this.container.add(this.scene.add.text(210, yOff, `${player.hp}/${player.maxHp}`, { ...style, fontSize: '12px' }));
    yOff += 22;

    // SP
    const spLabels = [
      { label: '打撃SP', value: player.sp.batting, color: COLORS.SP_BATTING },
      { label: '投球SP', value: player.sp.pitching, color: COLORS.SP_PITCHING },
      { label: '走守SP', value: player.sp.fieldRun, color: COLORS.SP_FIELDRUN },
      { label: '汎用SP', value: player.sp.general, color: COLORS.SP_GENERAL },
    ];
    spLabels.forEach((sp, i) => {
      const tx = 10 + (i % 2) * (w / 2 - 10);
      const ty = yOff + Math.floor(i / 2) * 20;
      this.container.add(this.scene.add.text(tx, ty, `${sp.label}: `, style));
      this.container.add(this.scene.add.text(tx + 65, ty, `${sp.value}`, {
        ...style, color: `#${sp.color.toString(16).padStart(6, '0')}`,
      }));
    });
    yOff += 50;

    // 能力値
    if (player.position === 'pitcher') {
      this.drawStatRow(10, yOff, w, '球速', `${player.velocity}km/h`, this.velocityColor(player.velocity));
      yOff += 18;
      this.drawStatRow(10, yOff, w, '制球', player.control, this.rankColor(player.control));
      yOff += 18;
      this.drawStatRow(10, yOff, w, 'スタミナ', player.stamina, this.rankColor(player.stamina));
      yOff += 18;
    }

    const batStats: Array<{ label: string; value: string; rank: Rank }> = [
      { label: 'ミート', value: player.meet, rank: player.meet },
      { label: 'パワー', value: player.power, rank: player.power },
      { label: '走力', value: player.speed, rank: player.speed },
      { label: '肩力', value: player.arm, rank: player.arm },
      { label: '守備力', value: player.fielding, rank: player.fielding },
    ];
    batStats.forEach((s, i) => {
      const col = i % 3;
      const row = Math.floor(i / 3);
      this.drawStatRow(10 + col * (w / 3 - 5), yOff + row * 18, w / 3, s.label, s.value, this.rankColor(s.rank));
    });
    yOff += 42;

    // 弾道
    this.container.add(this.scene.add.text(10, yOff, `弾道: ${'●'.repeat(player.trajectory)}${'○'.repeat(4 - player.trajectory)}`, { ...style, color: '#FFD700' }));
    yOff += 22;

    // B12: 変化球リスト
    if (player.pitches.length > 0) {
      this.container.add(this.scene.add.text(10, yOff, '── 変化球 ──', { ...style, fontSize: '12px', color: '#FFD700' }));
      yOff += 18;
      player.pitches.forEach((p) => {
        const stars = '★'.repeat(p.level) + '☆'.repeat(5 - p.level);
        this.container.add(this.scene.add.text(10, yOff, `${p.name} ${stars}`, { ...style, fontSize: '12px', color: '#88CCFF' }));
        yOff += 16;
      });
    }

    // B12: 才能リスト
    const talents = player.talents || [];
    if (talents.length > 0) {
      yOff += 5;
      this.container.add(this.scene.add.text(10, yOff, '── 特殊能力 ──', { ...style, fontSize: '12px', color: '#FFD700' }));
      yOff += 18;
      talents.forEach((t) => {
        const gradeColors: Record<string, string> = { gold: '#FFD700', blue: '#4488FF', red: '#FF4444' };
        const color = gradeColors[t.grade] || '#FFFFFF';
        const prefix = t.grade === 'gold' ? '★ ' : t.grade === 'blue' ? '◆ ' : '▼ ';
        this.container.add(this.scene.add.text(10, yOff, `${prefix}${t.name}`, { ...style, fontSize: '12px', color }));
        yOff += 16;
      });
    }

    // スカウト評価
    yOff += 5;
    this.container.add(this.scene.add.text(10, yOff, `スカウト評価: ${player.scoutRating}点`, { ...style, fontSize: '13px', color: '#FFD700' }));
    yOff += 20;

    // センス
    if (player.sense !== 'none') {
      const senseLabel = player.sense === 'positive' ? 'センス○' : 'センス×';
      const senseColor = player.sense === 'positive' ? '#FFD700' : '#FF4444';
      this.container.add(this.scene.add.text(10, yOff, senseLabel, { ...style, fontSize: '13px', color: senseColor }));
      yOff += 20;
    }

    h = yOff + 10;

    // 背景描画
    const bg = this.scene.add.graphics();
    bg.fillStyle(COLORS.CMD_BG, 0.92);
    bg.fillRoundedRect(0, 0, w, h, 10);
    bg.lineStyle(1, COLORS.ACCENT, 0.5);
    bg.strokeRoundedRect(0, 0, w, h, 10);
    this.container.addAt(bg, 0);

    this.container.setDepth(300);
  }

  private drawGauge(x: number, y: number, w: number, h: number, ratio: number, color: number): void {
    const g = this.scene.add.graphics();
    g.fillStyle(0x333333, 1);
    g.fillRect(x, y, w, h);
    g.fillStyle(color, 1);
    g.fillRect(x, y, w * Math.max(0, Math.min(1, ratio)), h);
    this.container.add(g);
  }

  private drawStatRow(x: number, y: number, _w: number, label: string, value: string, color: string): void {
    const style = { fontFamily: '"M PLUS Rounded 1c", sans-serif', fontSize: '13px', color: '#AAAAAA' };
    this.container.add(this.scene.add.text(x, y, `${label}:`, style));
    this.container.add(this.scene.add.text(x + 60, y, value, { ...style, color, fontStyle: 'bold' }));
  }

  private rankColor(rank: Rank): string {
    const colors: Record<Rank, string> = {
      G: '#888888', F: '#AAAAAA', E: '#CCCCCC', D: '#88CC88',
      C: '#44BB44', B: '#4488FF', A: '#FFD700', S: '#FF4444',
    };
    return colors[rank];
  }

  private velocityColor(v: number): string {
    if (v >= 155) return '#FF4444';
    if (v >= 145) return '#FFD700';
    if (v >= 140) return '#4488FF';
    return '#AAAAAA';
  }

  setVisible(visible: boolean): void { this.container.setVisible(visible); }
  destroy(): void { this.container.destroy(); }
}
