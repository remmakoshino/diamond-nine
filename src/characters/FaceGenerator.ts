// 顔パーツ描画 — 目・眉のみのシンプル顔（鼻口なし）
export type Expression = 'normal' | 'happy' | 'angry' | 'sad' | 'surprised' | 'moodMax' | 'moodMin';

export class FaceGenerator {
  /**
   * 顔パーツを描画する（目・眉のみ）
   */
  static drawFace(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    headRadius: number,
    expression: Expression = 'normal',
    eyeType: number = 0,
    browType: number = 0,
  ): void {
    const eyeSpacing = headRadius * 0.35;
    const eyeY = cy - headRadius * 0.05;
    const eyeRadius = headRadius * 0.18;
    const browY = eyeY - eyeRadius - headRadius * 0.12;

    switch (expression) {
      case 'normal':
        this.drawNormalEyes(ctx, cx, eyeY, eyeSpacing, eyeRadius, eyeType);
        this.drawBrows(ctx, cx, browY, eyeSpacing, eyeRadius, browType, 0);
        break;
      case 'happy':
        this.drawHappyEyes(ctx, cx, eyeY, eyeSpacing, eyeRadius);
        this.drawBrows(ctx, cx, browY, eyeSpacing, eyeRadius, browType, 0);
        // 笑顔の口
        ctx.beginPath();
        ctx.arc(cx, eyeY + headRadius * 0.3, headRadius * 0.12, 0, Math.PI);
        ctx.strokeStyle = '#333';
        ctx.lineWidth = 2;
        ctx.stroke();
        break;
      case 'angry':
        this.drawNormalEyes(ctx, cx, eyeY, eyeSpacing, eyeRadius, eyeType);
        this.drawAngryBrows(ctx, cx, browY, eyeSpacing, eyeRadius);
        break;
      case 'sad':
        this.drawSadEyes(ctx, cx, eyeY, eyeSpacing, eyeRadius);
        this.drawBrows(ctx, cx, browY, eyeSpacing, eyeRadius, browType, -0.3);
        break;
      case 'surprised':
        this.drawSurprisedEyes(ctx, cx, eyeY, eyeSpacing, eyeRadius * 1.3);
        this.drawBrows(ctx, cx, browY - 3, eyeSpacing, eyeRadius, browType, 0);
        // 驚きの口
        ctx.beginPath();
        ctx.arc(cx, eyeY + headRadius * 0.32, headRadius * 0.06, 0, Math.PI * 2);
        ctx.fillStyle = '#333';
        ctx.fill();
        break;
      case 'moodMax':
        this.drawNormalEyes(ctx, cx, eyeY, eyeSpacing, eyeRadius, eyeType);
        this.drawBrows(ctx, cx, browY, eyeSpacing, eyeRadius, browType, 0);
        // ハイライト
        ctx.beginPath();
        ctx.arc(cx - eyeSpacing + eyeRadius * 0.3, eyeY - eyeRadius * 0.3, eyeRadius * 0.25, 0, Math.PI * 2);
        ctx.fillStyle = '#FFF';
        ctx.fill();
        ctx.beginPath();
        ctx.arc(cx + eyeSpacing + eyeRadius * 0.3, eyeY - eyeRadius * 0.3, eyeRadius * 0.25, 0, Math.PI * 2);
        ctx.fillStyle = '#FFF';
        ctx.fill();
        break;
      case 'moodMin':
        this.drawSadEyes(ctx, cx, eyeY, eyeSpacing, eyeRadius * 0.8);
        this.drawBrows(ctx, cx, browY, eyeSpacing, eyeRadius, browType, -0.4);
        break;
    }
  }

  private static drawNormalEyes(
    ctx: CanvasRenderingContext2D,
    cx: number, eyeY: number,
    spacing: number, radius: number,
    _eyeType: number,
  ): void {
    // 左目
    ctx.beginPath();
    ctx.arc(cx - spacing, eyeY, radius, 0, Math.PI * 2);
    ctx.fillStyle = '#111';
    ctx.fill();
    // 右目
    ctx.beginPath();
    ctx.arc(cx + spacing, eyeY, radius, 0, Math.PI * 2);
    ctx.fillStyle = '#111';
    ctx.fill();
    // ハイライト
    const hlR = radius * 0.3;
    ctx.beginPath();
    ctx.arc(cx - spacing + radius * 0.25, eyeY - radius * 0.25, hlR, 0, Math.PI * 2);
    ctx.fillStyle = '#FFF';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx + spacing + radius * 0.25, eyeY - radius * 0.25, hlR, 0, Math.PI * 2);
    ctx.fillStyle = '#FFF';
    ctx.fill();
  }

  private static drawHappyEyes(
    ctx: CanvasRenderingContext2D,
    cx: number, eyeY: number,
    spacing: number, radius: number,
  ): void {
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#111';
    // 弧を描く目（笑顔）
    ctx.beginPath();
    ctx.arc(cx - spacing, eyeY, radius, Math.PI * 0.1, Math.PI * 0.9);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx + spacing, eyeY, radius, Math.PI * 0.1, Math.PI * 0.9);
    ctx.stroke();
  }

  private static drawSadEyes(
    ctx: CanvasRenderingContext2D,
    cx: number, eyeY: number,
    spacing: number, radius: number,
  ): void {
    // 半分閉じた目
    ctx.beginPath();
    ctx.ellipse(cx - spacing, eyeY + radius * 0.2, radius, radius * 0.5, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#111';
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(cx + spacing, eyeY + radius * 0.2, radius, radius * 0.5, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#111';
    ctx.fill();
  }

  private static drawSurprisedEyes(
    ctx: CanvasRenderingContext2D,
    cx: number, eyeY: number,
    spacing: number, radius: number,
  ): void {
    // 大きく見開いた目
    ctx.beginPath();
    ctx.arc(cx - spacing, eyeY, radius, 0, Math.PI * 2);
    ctx.fillStyle = '#111';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx + spacing, eyeY, radius, 0, Math.PI * 2);
    ctx.fillStyle = '#111';
    ctx.fill();
    // 大きなハイライト
    const hlR = radius * 0.35;
    ctx.beginPath();
    ctx.arc(cx - spacing + radius * 0.2, eyeY - radius * 0.2, hlR, 0, Math.PI * 2);
    ctx.fillStyle = '#FFF';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx + spacing + radius * 0.2, eyeY - radius * 0.2, hlR, 0, Math.PI * 2);
    ctx.fillStyle = '#FFF';
    ctx.fill();
  }

  private static drawBrows(
    ctx: CanvasRenderingContext2D,
    cx: number, browY: number,
    spacing: number, eyeRadius: number,
    browType: number, tilt: number,
  ): void {
    ctx.strokeStyle = '#333';
    ctx.lineWidth = browType === 2 ? 4 : 2.5;
    ctx.lineCap = 'round';
    const browLen = eyeRadius * 1.2;

    // 左眉
    ctx.beginPath();
    ctx.moveTo(cx - spacing - browLen * 0.5, browY + tilt * 5);
    ctx.lineTo(cx - spacing + browLen * 0.5, browY - tilt * 5);
    ctx.stroke();

    // 右眉
    ctx.beginPath();
    ctx.moveTo(cx + spacing - browLen * 0.5, browY - tilt * 5);
    ctx.lineTo(cx + spacing + browLen * 0.5, browY + tilt * 5);
    ctx.stroke();
  }

  private static drawAngryBrows(
    ctx: CanvasRenderingContext2D,
    cx: number, browY: number,
    spacing: number, eyeRadius: number,
  ): void {
    ctx.strokeStyle = '#333';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    const browLen = eyeRadius * 1.2;

    // つり上がった眉
    ctx.beginPath();
    ctx.moveTo(cx - spacing - browLen * 0.5, browY + 4);
    ctx.lineTo(cx - spacing + browLen * 0.5, browY - 6);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(cx + spacing - browLen * 0.5, browY - 6);
    ctx.lineTo(cx + spacing + browLen * 0.5, browY + 4);
    ctx.stroke();
  }
}
