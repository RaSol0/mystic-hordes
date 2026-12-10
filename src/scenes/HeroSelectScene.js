import Phaser from 'phaser';
import { HEROES } from '../config/data.js';
import { preloadHeroSheets, createHeroAnims } from '../game/textures.js';

export class HeroSelectScene extends Phaser.Scene {
  constructor() {
    super('HeroSelect');
  }

  preload() {
    preloadHeroSheets(this);
  }

  create() {
    const { width, height } = this.scale;

    this.add.text(width / 2, height * 0.12, 'Elige tu héroe', {
      fontFamily: 'Arial Black, Arial, sans-serif', fontSize: '34px', color: '#ffffff',
    }).setOrigin(0.5);

    const heroes = Object.values(HEROES);
    const cardWidth = Math.min(300, width * 0.42);
    const cardHeight = Math.min(360, height * 0.6);
    const gap = Math.min(40, width * 0.04);
    const totalWidth = cardWidth * 2 + gap;
    const startX = width / 2 - totalWidth / 2 + cardWidth / 2;
    const cardY = height * 0.55;

    heroes.forEach((hero, i) => {
      const x = startX + i * (cardWidth + gap);
      this.createHeroCard(x, cardY, cardWidth, cardHeight, hero);
    });
  }

  createHeroCard(x, y, w, h, hero) {
    const card = this.add.rectangle(x, y, w, h, 0x1c1c28)
      .setStrokeStyle(3, hero.color)
      .setInteractive({ useHandCursor: true });

    if (hero.sheet) {
      createHeroAnims(this);
      this.textures.get(hero.sheet).setFilter(Phaser.Textures.FilterMode.NEAREST);
      this.add.sprite(x, y - h * 0.32, hero.sheet, 4).setScale(1.5).play(`${hero.sheet}_walk`);
    } else {
      this.add.text(x, y - h * 0.32, hero.emoji, { fontSize: '72px' }).setOrigin(0.5);
    }
    this.add.text(x, y - h * 0.08, `${hero.flagEmoji} ${hero.name}`, {
      fontFamily: 'Arial Black, Arial, sans-serif', fontSize: '24px', color: '#ffffff',
    }).setOrigin(0.5);
    this.add.text(x, y + h * 0.04, hero.countryName, {
      fontFamily: 'Arial, sans-serif', fontSize: '15px', color: '#aaaaaa',
    }).setOrigin(0.5);
    this.add.text(x, y + h * 0.18, hero.description, {
      fontFamily: 'Arial, sans-serif', fontSize: '14px', color: '#dddddd',
      align: 'center', wordWrap: { width: w * 0.85 },
    }).setOrigin(0.5);
    this.add.text(x, y + h * 0.42, `❤ ${hero.hp}   🏃 ${hero.speed > 170 ? 'rápido' : 'medio'}`, {
      fontFamily: 'Arial, sans-serif', fontSize: '14px', color: '#ffffff',
    }).setOrigin(0.5);

    card.on('pointerover', () => card.setFillStyle(0x2a2a3c));
    card.on('pointerout', () => card.setFillStyle(0x1c1c28));
    card.on('pointerup', () => {
      this.scene.start('Game', { heroId: hero.id, nickname: this.sys.game.registry.get('nickname') || 'Jugador' });
    });
  }
}
