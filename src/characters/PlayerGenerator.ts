import { CHAR_HEAD_RADIUS, CHAR_BODY_HEIGHT, SKIN_COLOR, TEAM_COLORS, TeamColors } from '../utils/constants';
import { FaceGenerator, Expression } from './FaceGenerator';

export interface CharacterDrawOptions {
  teamId: string;
  hairColor: string;
  eyeType: number;
  browType: number;
  expression: Expression;
  hasGlove: boolean;
  hasBat: boolean;
  isLeftHanded: boolean;
  capColor?: string;
}

/**
 * 2頭身デフォルメ選手キャラクターをCanvasに描画し、
 * PhaserテクスチャとしてTextureManagerに登録する
 */
export class PlayerGenerator {
  static generateTexture(
    scene: Phaser.Scene,
    textureKey: string,
    options: CharacterDrawOptions,
    scale: number = 1,
  ): void {
    const w = Math.ceil((CHAR_HEAD_RADIUS * 2 + 20) * scale);
    const h = Math.ceil((CHAR_HEAD_RADIUS * 2 + CHAR_BODY_HEIGHT + 20) * scale);
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d')!;
    ctx.save();
    ctx.scale(scale, scale);

    const cx = (CHAR_HEAD_RADIUS + 10);
    const headCy = CHAR_HEAD_RADIUS + 4;
    const bodyTop = headCy + CHAR_HEAD_RADIUS;

    const teamColors = TEAM_COLORS[options.teamId] || TEAM_COLORS['hoshinagi'];

    // --- 頭部 ---
    this.drawHead(ctx, cx, headCy, CHAR_HEAD_RADIUS, options, teamColors);

    // --- 体 ---
    this.drawBody(ctx, cx, bodyTop, CHAR_HEAD_RADIUS, CHAR_BODY_HEIGHT, teamColors, options);

    ctx.restore();

    // テクスチャ登録
    if (scene.textures.exists(textureKey)) {
      scene.textures.remove(textureKey);
    }
    scene.textures.addCanvas(textureKey, canvas);
  }

  private static drawHead(
    ctx: CanvasRenderingContext2D,
    cx: number, cy: number, r: number,
    options: CharacterDrawOptions,
    teamColors: TeamColors,
  ): void {
    // 肌色の丸い頭
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = SKIN_COLOR;
    ctx.fill();
    ctx.strokeStyle = '#D4A574';
    ctx.lineWidth = 1;
    ctx.stroke();

    // 髪（帽子から見える部分）
    ctx.beginPath();
    ctx.arc(cx, cy, r, Math.PI * 1.1, Math.PI * 1.9);
    ctx.lineTo(cx + r * 0.85, cy - r * 0.3);
    ctx.lineTo(cx - r * 0.85, cy - r * 0.3);
    ctx.closePath();
    ctx.fillStyle = options.hairColor;
    ctx.fill();

    // 野球帽
    const capColor = options.capColor || `#${(teamColors.main).toString(16).padStart(6, '0')}`;
    // つば
    ctx.beginPath();
    ctx.ellipse(cx, cy - r * 0.5, r * 1.05, r * 0.2, 0, Math.PI, Math.PI * 2);
    ctx.fillStyle = capColor;
    ctx.fill();
    // 帽子本体
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.95, Math.PI * 1.05, Math.PI * 1.95);
    ctx.lineTo(cx + r * 0.7, cy - r * 0.55);
    ctx.quadraticCurveTo(cx, cy - r * 1.15, cx - r * 0.7, cy - r * 0.55);
    ctx.closePath();
    ctx.fillStyle = capColor;
    ctx.fill();
    // ボタン
    ctx.beginPath();
    ctx.arc(cx, cy - r * 0.95, 2, 0, Math.PI * 2);
    ctx.fillStyle = '#FFF';
    ctx.fill();

    // 顔パーツ（目・眉のみ）
    FaceGenerator.drawFace(ctx, cx, cy, r, options.expression, options.eyeType, options.browType);
  }

  private static drawBody(
    ctx: CanvasRenderingContext2D,
    cx: number, bodyTop: number, headR: number, bodyH: number,
    teamColors: TeamColors,
    options: CharacterDrawOptions,
  ): void {
    const bodyW = headR * 1.2;
    const mainColor = `#${(teamColors.main).toString(16).padStart(6, '0')}`;
    const subColor = `#${(teamColors.sub).toString(16).padStart(6, '0')}`;

    // ユニフォーム（胴体）
    ctx.beginPath();
    ctx.moveTo(cx - bodyW * 0.6, bodyTop);
    ctx.lineTo(cx - bodyW * 0.7, bodyTop + bodyH * 0.6);
    ctx.quadraticCurveTo(cx, bodyTop + bodyH * 0.8, cx + bodyW * 0.7, bodyTop + bodyH * 0.6);
    ctx.lineTo(cx + bodyW * 0.6, bodyTop);
    ctx.closePath();
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.strokeStyle = mainColor;
    ctx.lineWidth = 2;
    ctx.stroke();

    // ライン
    ctx.beginPath();
    ctx.moveTo(cx, bodyTop);
    ctx.lineTo(cx, bodyTop + bodyH * 0.7);
    ctx.strokeStyle = mainColor;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // 腕（丸い手）
    const armY = bodyTop + bodyH * 0.3;
    // 左腕
    ctx.beginPath();
    ctx.arc(cx - bodyW * 0.8, armY, headR * 0.3, 0, Math.PI * 2);
    ctx.fillStyle = SKIN_COLOR;
    ctx.fill();
    ctx.strokeStyle = '#D4A574';
    ctx.lineWidth = 1;
    ctx.stroke();
    // 右腕
    ctx.beginPath();
    ctx.arc(cx + bodyW * 0.8, armY, headR * 0.3, 0, Math.PI * 2);
    ctx.fillStyle = SKIN_COLOR;
    ctx.fill();
    ctx.strokeStyle = '#D4A574';
    ctx.lineWidth = 1;
    ctx.stroke();

    // グローブ
    if (options.hasGlove) {
      const gloveX = options.isLeftHanded ? cx + bodyW * 0.8 : cx - bodyW * 0.8;
      ctx.beginPath();
      ctx.arc(gloveX, armY, headR * 0.35, 0, Math.PI * 2);
      ctx.fillStyle = '#8B4513';
      ctx.fill();
      ctx.strokeStyle = '#5C2D00';
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    // バット
    if (options.hasBat) {
      const batX = options.isLeftHanded ? cx - bodyW * 0.8 : cx + bodyW * 0.8;
      ctx.save();
      ctx.translate(batX, armY - headR * 0.1);
      ctx.rotate(-0.5);
      ctx.fillStyle = '#D2B48C';
      ctx.fillRect(-2, -headR * 1.2, 4, headR * 1.5);
      ctx.restore();
    }

    // ズボン
    const pantsTop = bodyTop + bodyH * 0.55;
    ctx.beginPath();
    ctx.moveTo(cx - bodyW * 0.5, pantsTop);
    ctx.lineTo(cx - bodyW * 0.45, bodyTop + bodyH);
    ctx.lineTo(cx - bodyW * 0.05, bodyTop + bodyH);
    ctx.lineTo(cx, pantsTop + bodyH * 0.15);
    ctx.lineTo(cx + bodyW * 0.05, bodyTop + bodyH);
    ctx.lineTo(cx + bodyW * 0.45, bodyTop + bodyH);
    ctx.lineTo(cx + bodyW * 0.5, pantsTop);
    ctx.closePath();
    ctx.fillStyle = '#FFF';
    ctx.fill();
    ctx.strokeStyle = mainColor;
    ctx.lineWidth = 1;
    ctx.stroke();

    // 足
    ctx.beginPath();
    ctx.ellipse(cx - bodyW * 0.25, bodyTop + bodyH + 3, headR * 0.25, headR * 0.15, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#333';
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(cx + bodyW * 0.25, bodyTop + bodyH + 3, headR * 0.25, headR * 0.15, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#333';
    ctx.fill();
  }

  /**
   * 簡易スプライトを生成（立志モード等のUI用）
   */
  static generateSmallTexture(
    scene: Phaser.Scene,
    textureKey: string,
    teamId: string,
    hairColor: string,
    expression: Expression = 'normal',
  ): void {
    this.generateTexture(scene, textureKey, {
      teamId,
      hairColor,
      eyeType: 0,
      browType: 0,
      expression,
      hasGlove: false,
      hasBat: false,
      isLeftHanded: false,
    }, 1.5);
  }
}
