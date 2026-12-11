import Phaser from 'phaser';
import { HEROES } from '../config/data.js';
import { fetchTopScores } from '../supabase/scores.js';

// Ranking: los 10 mejores puntajes guardados, abierto desde el menú de inicio.
export class RankingScene extends Phaser.Scene {
  constructor() {
    super('Ranking');
  }

  preload() {
    if (!this.textures.exists('fondo')) this.load.image('fondo', 'sprites/fondo.png');
  }

  create() {
    const { width, height } = this.scale;
    const cx = width / 2;

    this.bg = this.add.tileSprite(cx, height / 2, width, height, 'fondo');
    this.add.rectangle(cx, height / 2, width, height, 0x05060c, 0.7);

    const title = this.add.text(cx, height * 0.1, 'RANKING', {
      fontFamily: 'Georgia, "Times New Roman", serif', fontStyle: 'bold',
      fontSize: `${Math.round(Math.min(46, width * 0.1))}px`,
      color: '#ffc23d', stroke: '#1a0d05', strokeThickness: 7,
    }).setOrigin(0.5);

    this.listTop = title.y + 50;
    this.rowHeight = Math.min(34, (height - this.listTop - 100) / 10);
    this.statusText = this.add.text(cx, this.listTop + 40, 'Cargando puntajes…', {
      fontFamily: 'Arial, sans-serif', fontSize: '16px', color: '#d8d2c2', align: 'center',
      wordWrap: { width: width * 0.85 },
    }).setOrigin(0.5);

    const backY = height - 48;
    const backBtn = this.add.rectangle(cx, backY, 200, 46, 0x1c1c28)
      .setStrokeStyle(2, 0xffd76a)
      .setInteractive({ useHandCursor: true });
    this.add.text(cx, backY, '←  Volver', {
      fontFamily: 'Georgia, "Times New Roman", serif', fontStyle: 'bold', fontSize: '20px', color: '#fff3b0',
    }).setOrigin(0.5);
    backBtn.on('pointerover', () => backBtn.setFillStyle(0x2a2a3c));
    backBtn.on('pointerout', () => backBtn.setFillStyle(0x1c1c28));
    backBtn.on('pointerup', () => this.scene.start('Home'));

    this.loadScores();
  }

  update() {
    this.bg.tilePositionX += 0.25;
    this.bg.tilePositionY += 0.12;
  }

  async loadScores() {
    const top = await fetchTopScores(10);
    if (!this.scene.isActive()) return; // el jugador ya volvió al inicio
    if (top.length === 0) {
      this.statusText.setText('Aún no hay puntajes guardados.\n¡Juega una partida y sé el primero!');
      return;
    }
    this.statusText.destroy();

    const { width } = this.scale;
    const cx = width / 2;
    const tableW = Math.min(460, width * 0.92);
    const left = cx - tableW / 2;
    const right = cx + tableW / 2;
    const medals = ['#ffd76a', '#d9dde3', '#d9925a'];

    top.forEach((row, i) => {
      const y = this.listTop + i * this.rowHeight;
      if (i % 2 === 0) this.add.rectangle(cx, y, tableW + 16, this.rowHeight - 2, 0xffffff, 0.05);
      const color = medals[i] || '#ffffff';
      const style = { fontFamily: 'Arial, sans-serif', fontSize: '16px', color };
      const flag = row.country === 'CL' ? '🇨🇱' : '🇻🇪';
      const heroName = HEROES[row.hero]?.name || '';
      this.add.text(left, y, `${i + 1}.`, { ...style, fontFamily: 'Arial Black, Arial, sans-serif' }).setOrigin(0, 0.5);
      this.add.text(left + 34, y, `${flag} ${row.nickname}`, style).setOrigin(0, 0.5);
      if (width >= 480) {
        this.add.text(cx + tableW * 0.14, y, heroName, { ...style, fontSize: '13px', color: '#a9a394' }).setOrigin(0, 0.5);
      }
      this.add.text(right, y, String(row.score), { ...style, fontFamily: 'Arial Black, Arial, sans-serif' }).setOrigin(1, 0.5);
    });
  }
}
