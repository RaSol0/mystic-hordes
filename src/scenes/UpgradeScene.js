import Phaser from 'phaser';
import { UPGRADES, WEAPON_MAX_LEVEL } from '../config/data.js';

export class UpgradeScene extends Phaser.Scene {
  constructor() {
    super('Upgrade');
  }

  init(data) {
    this.state = data.state;
    this.gameSceneKey = data.gameSceneKey || 'Game';
  }

  create() {
    const { width, height } = this.scale;
    this.add.rectangle(width / 2, height / 2, width, height, 0x000000, 0.6).setDepth(0);
    this.add.text(width / 2, height * 0.22, '¡Subiste de nivel!', {
      fontFamily: 'Arial Black, Arial, sans-serif', fontSize: '30px', color: '#ffffff',
    }).setOrigin(0.5).setDepth(1);

    const available = UPGRADES.filter((u) => u.kind !== 'arma' || this.state.weapons[u.id] < WEAPON_MAX_LEVEL);
    const choices = Phaser.Utils.Array.Shuffle([...available]).slice(0, 3);
    const cardWidth = Math.min(220, width * 0.28);
    const cardHeight = Math.min(260, height * 0.5);
    const gap = Math.min(24, width * 0.02);
    const totalWidth = cardWidth * 3 + gap * 2;
    const startX = width / 2 - totalWidth / 2 + cardWidth / 2;
    const y = height * 0.58;

    choices.forEach((upgrade, i) => {
      const x = startX + i * (cardWidth + gap);
      this.createCard(x, y, cardWidth, cardHeight, upgrade);
    });
  }

  createCard(x, y, w, h, upgrade) {
    const isWeapon = upgrade.kind === 'arma';
    const card = this.add.rectangle(x, y, w, h, 0x1c1c28)
      .setStrokeStyle(3, isWeapon ? 0xffc23d : 0x4fa6ff)
      .setInteractive({ useHandCursor: true })
      .setDepth(1);
    let tag = 'Pasivo';
    if (isWeapon) {
      const level = this.state.weapons[upgrade.id];
      tag = level === 0 ? 'Arma nueva' : `Arma · nivel ${level + 1}`;
    }
    this.add.text(x, y - h * 0.4, tag, {
      fontFamily: 'Arial, sans-serif', fontSize: '12px', color: isWeapon ? '#ffc23d' : '#8fc4ff',
    }).setOrigin(0.5).setDepth(1);
    this.add.text(x, y - h * 0.22, upgrade.emoji, { fontSize: '40px' }).setOrigin(0.5).setDepth(1);
    this.add.text(x, y + h * 0.02, upgrade.name, {
      fontFamily: 'Arial Black, Arial, sans-serif', fontSize: '16px', color: '#ffffff',
      align: 'center', wordWrap: { width: w * 0.9 },
    }).setOrigin(0.5).setDepth(1);
    this.add.text(x, y + h * 0.27, upgrade.desc, {
      fontFamily: 'Arial, sans-serif', fontSize: '14px', color: '#cfcfd8',
      align: 'center', wordWrap: { width: w * 0.88 },
    }).setOrigin(0.5).setDepth(1);

    card.on('pointerover', () => card.setFillStyle(0x2a2a3c));
    card.on('pointerout', () => card.setFillStyle(0x1c1c28));
    card.on('pointerup', () => this.pick(upgrade));
  }

  pick(upgrade) {
    upgrade.apply(this.state);
    this.events.emit('upgrade-applied');
    this.scene.resume(this.gameSceneKey);
    this.scene.stop();
  }
}
