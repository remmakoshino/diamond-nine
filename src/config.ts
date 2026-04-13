import * as Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT, COLORS } from './utils/constants';
import { BootScene } from './scenes/BootScene';
import { TitleScene } from './scenes/TitleScene';
import { CharacterCreateScene } from './scenes/CharacterCreateScene';
import { RisshiScene } from './scenes/RisshiScene';
import { PracticeScene } from './scenes/PracticeScene';
import { EventScene } from './scenes/EventScene';
import { BattingScene } from './scenes/BattingScene';
import { PitchingScene } from './scenes/PitchingScene';
import { MatchScene } from './scenes/MatchScene';
import { AbilityUpScene } from './scenes/AbilityUpScene';
import { ResultScene } from './scenes/ResultScene';
import { EndingScene } from './scenes/EndingScene';
import { PracticeAnimScene } from './scenes/PracticeAnimScene';

export const gameConfig: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  parent: 'game-container',
  backgroundColor: COLORS.BG_MENU,
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
    width: GAME_WIDTH,
    height: GAME_HEIGHT,
    min: {
      width: 320,
      height: 480
    },
    max: {
      width: 1080,
      height: 1920
    }
  },
  scene: [
    BootScene,
    TitleScene,
    CharacterCreateScene,
    RisshiScene,
    PracticeScene,
    EventScene,
    BattingScene,
    PitchingScene,
    MatchScene,
    AbilityUpScene,
    ResultScene,
    EndingScene,
    PracticeAnimScene,
  ],
  input: {
    activePointers: 2,
  },
  render: {
    pixelArt: false,
    antialias: true,
  },
};
