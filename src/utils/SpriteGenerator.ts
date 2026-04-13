import { PlayerGenerator } from '../characters/PlayerGenerator';
import { Expression } from '../characters/FaceGenerator';

/**
 * ゲーム全体で使うスプライトのテクスチャを一括生成するユーティリティ
 */
export class SpriteGenerator {
  static generateAllTextures(scene: Phaser.Scene): void {
    // 主人公（デフォルト）
    PlayerGenerator.generateTexture(scene, 'player_normal', {
      teamId: 'hoshinagi',
      hairColor: '#333333',
      eyeType: 0,
      browType: 0,
      expression: 'normal',
      hasGlove: false,
      hasBat: false,
      isLeftHanded: false,
    }, 2);

    PlayerGenerator.generateTexture(scene, 'player_bat', {
      teamId: 'hoshinagi',
      hairColor: '#333333',
      eyeType: 0,
      browType: 0,
      expression: 'normal',
      hasGlove: false,
      hasBat: true,
      isLeftHanded: false,
    }, 2);

    PlayerGenerator.generateTexture(scene, 'player_glove', {
      teamId: 'hoshinagi',
      hairColor: '#333333',
      eyeType: 0,
      browType: 0,
      expression: 'normal',
      hasGlove: true,
      hasBat: false,
      isLeftHanded: false,
    }, 2);

    // 各表情
    const expressions: Expression[] = ['normal', 'happy', 'angry', 'sad', 'surprised', 'moodMax', 'moodMin'];
    for (const expr of expressions) {
      PlayerGenerator.generateTexture(scene, `player_${expr}`, {
        teamId: 'hoshinagi',
        hairColor: '#333333',
        eyeType: 0,
        browType: 0,
        expression: expr,
        hasGlove: false,
        hasBat: false,
        isLeftHanded: false,
      }, 2);
    }
  }

  /**
   * NPCキャラのテクスチャ生成
   */
  static generateNPCTexture(
    scene: Phaser.Scene,
    key: string,
    teamId: string,
    hairColor: string,
    eyeType: number,
    browType: number,
    expression: Expression = 'normal',
  ): void {
    PlayerGenerator.generateTexture(scene, key, {
      teamId,
      hairColor,
      eyeType,
      browType,
      expression,
      hasGlove: false,
      hasBat: false,
      isLeftHanded: false,
    }, 2);
  }

  /**
   * ボールテクスチャを生成
   */
  static generateBallTexture(scene: Phaser.Scene): void {
    const size = 16;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d')!;

    ctx.beginPath();
    ctx.arc(size / 2, size / 2, size / 2 - 1, 0, Math.PI * 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.strokeStyle = '#CC0000';
    ctx.lineWidth = 1;
    ctx.stroke();

    // 縫い目
    ctx.beginPath();
    ctx.arc(size / 2, size / 2, size / 3, -0.5, 0.5);
    ctx.strokeStyle = '#CC0000';
    ctx.lineWidth = 0.5;
    ctx.stroke();

    if (scene.textures.exists('ball')) {
      scene.textures.remove('ball');
    }
    scene.textures.addCanvas('ball', canvas);
  }
}
