import Phaser from 'phaser';
import { HomeScene } from './scenes/HomeScene.js';
import { HeroSelectScene } from './scenes/HeroSelectScene.js';
import { GameScene } from './scenes/GameScene.js';
import { UpgradeScene } from './scenes/UpgradeScene.js';
import { GameOverScene } from './scenes/GameOverScene.js';
import { RankingScene } from './scenes/RankingScene.js';

const config = {
  type: Phaser.AUTO,
  parent: 'game-container',
  backgroundColor: '#14141f',
  scale: {
    mode: Phaser.Scale.RESIZE,
    width: window.innerWidth,
    height: window.innerHeight,
  },
  physics: {
    default: 'arcade',
    arcade: { debug: false },
  },
  scene: [HomeScene, HeroSelectScene, GameScene, UpgradeScene, GameOverScene, RankingScene],
};

new Phaser.Game(config);
