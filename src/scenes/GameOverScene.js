import Phaser from 'phaser';
import { saveScore, fetchTopScores } from '../supabase/scores.js';

export class GameOverScene extends Phaser.Scene {
  constructor() {
    super('GameOver');
  }

  init(data) {
    this.result = data;
  }

  create() {
    const { width, height } = this.scale;
    const r = this.result;

    this.add.text(width / 2, height * 0.12, r.won ? '¡Venciste al Caleuche!' : 'Caíste', {
      fontFamily: 'Arial Black, Arial, sans-serif', fontSize: '34px',
      color: r.won ? '#ffd93d' : '#ff6b6b',
    }).setOrigin(0.5);

    this.add.text(width / 2, height * 0.22,
      `Puntaje: ${r.score}   •   Kills: ${r.kills}   •   Tiempo: ${this.formatTime(r.seconds)}`, {
        fontFamily: 'Arial, sans-serif', fontSize: '16px', color: '#ffffff',
      }).setOrigin(0.5);

    this.add.text(width / 2, height * 0.28,
      `Sumaste ${r.score} puntos a ${r.country === 'CL' ? '🇨🇱 Chile' : '🇻🇪 Venezuela'}`, {
        fontFamily: 'Arial, sans-serif', fontSize: '15px', color: '#aaaaaa',
      }).setOrigin(0.5);

    this.add.text(width / 2, height * 0.37, 'Top 10', {
      fontFamily: 'Arial Black, Arial, sans-serif', fontSize: '20px', color: '#ffffff',
    }).setOrigin(0.5);

    this.topText = this.add.text(width / 2, height * 0.42, 'Cargando...', {
      fontFamily: 'Arial, sans-serif', fontSize: '13px', color: '#dddddd',
      align: 'center', lineSpacing: 6,
    }).setOrigin(0.5, 0);

    const playBtn = this.add.rectangle(width / 2, height * 0.88, 220, 56, 0x3a9d5d)
      .setStrokeStyle(2, 0xffffff)
      .setInteractive({ useHandCursor: true });
    this.add.text(width / 2, height * 0.88, 'Otra vez', {
      fontFamily: 'Arial Black, Arial, sans-serif', fontSize: '24px', color: '#ffffff',
    }).setOrigin(0.5);
    playBtn.on('pointerup', () => this.scene.start('HeroSelect'));

    this.submitAndLoad();
  }

  formatTime(seconds) {
    const mm = Math.floor(seconds / 60);
    const ss = String(seconds % 60).padStart(2, '0');
    return `${mm}:${ss}`;
  }

  async submitAndLoad() {
    const r = this.result;
    await saveScore({
      nickname: r.nickname,
      hero: r.heroId,
      country: r.country,
      score: r.score,
      kills: r.kills,
      seconds: r.seconds,
      won: r.won,
    });
    const top = await fetchTopScores(10);
    if (top.length === 0) {
      this.topText.setText('Aún no hay puntajes guardados.');
      return;
    }
    const lines = top.map((row, i) => {
      const flag = row.country === 'CL' ? '🇨🇱' : '🇻🇪';
      return `${i + 1}. ${flag} ${row.nickname} — ${row.score}`;
    });
    this.topText.setText(lines.join('\n'));
  }
}
