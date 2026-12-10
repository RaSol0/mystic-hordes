import Phaser from 'phaser';
import { fetchCountryTotals, subscribeToScoreInserts } from '../supabase/scores.js';

export class HomeScene extends Phaser.Scene {
  constructor() {
    super('Home');
  }

  create() {
    const { width, height } = this.scale;
    this.totals = { CL: 0, VE: 0 };
    this.unsubscribe = null;

    this.add.text(width / 2, height * 0.14, 'MYSTIC HORDES', {
      fontFamily: 'Arial Black, Arial, sans-serif',
      fontSize: '48px',
      color: '#ffffff',
      stroke: '#000000',
      strokeThickness: 6,
    }).setOrigin(0.5);

    // --- Marcador en vivo ---
    const barY = height * 0.3;
    const barWidth = Math.min(420, width * 0.85);
    const barHeight = 28;
    this.add.text(width / 2, barY - 28, '🇨🇱 Chile   vs   🇻🇪 Venezuela', {
      fontFamily: 'Arial, sans-serif', fontSize: '20px', color: '#ffffff',
    }).setOrigin(0.5);

    this.barBg = this.add.rectangle(width / 2, barY, barWidth, barHeight, 0x222233).setOrigin(0.5);
    this.barCl = this.add.rectangle(width / 2 - barWidth / 2, barY, 1, barHeight, 0xd52b1e).setOrigin(0, 0.5);
    this.barVe = this.add.rectangle(width / 2 + barWidth / 2, barY, 1, barHeight, 0xffcc00).setOrigin(1, 0.5);
    this.scoreLabel = this.add.text(width / 2, barY + 26, 'CL 0  —  VE 0', {
      fontFamily: 'Arial, sans-serif', fontSize: '16px', color: '#dddddd',
    }).setOrigin(0.5);
    this.barWidth = barWidth;

    // --- Apodo (input DOM) ---
    this.createNicknameInput(width / 2, barY + 90);

    this.add.text(width / 2, barY + 90 - 34, 'Tu apodo', {
      fontFamily: 'Arial, sans-serif', fontSize: '14px', color: '#aaaaaa',
    }).setOrigin(0.5);

    // --- Botón Jugar ---
    const playBtn = this.add.rectangle(width / 2, barY + 170, 220, 56, 0x3a9d5d)
      .setStrokeStyle(2, 0xffffff)
      .setInteractive({ useHandCursor: true });
    this.add.text(width / 2, barY + 170, 'Jugar', {
      fontFamily: 'Arial Black, Arial, sans-serif', fontSize: '26px', color: '#ffffff',
    }).setOrigin(0.5);

    playBtn.on('pointerup', () => this.goPlay());

    this.loadTotals();
    this.unsubscribe = subscribeToScoreInserts(({ country, score }) => {
      this.totals[country] = (this.totals[country] || 0) + score;
      this.updateBar();
    });

    this.events.on('shutdown', () => this.cleanup());
  }

  createNicknameInput(centerX, centerY) {
    const canvas = this.sys.game.canvas;
    const input = document.createElement('input');
    input.type = 'text';
    input.maxLength = 16;
    input.placeholder = 'Ej: Pewen';
    input.value = this.sys.game.registry.get('nickname') || '';
    input.style.position = 'absolute';
    input.style.fontSize = '18px';
    input.style.padding = '8px 12px';
    input.style.width = '200px';
    input.style.textAlign = 'center';
    input.style.border = '2px solid #ffffff';
    input.style.borderRadius = '8px';
    input.style.background = '#1c1c28';
    input.style.color = '#ffffff';
    input.style.outline = 'none';
    input.style.zIndex = '10';
    document.body.appendChild(input);
    this.nicknameInput = input;

    const positionInput = () => {
      const rect = canvas.getBoundingClientRect();
      const scaleX = rect.width / this.scale.width;
      const scaleY = rect.height / this.scale.height;
      input.style.left = `${rect.left + centerX * scaleX - 100 * scaleX}px`;
      input.style.top = `${rect.top + centerY * scaleY - 20 * scaleY}px`;
      input.style.width = `${200 * scaleX}px`;
      input.style.transform = `scale(${Math.min(scaleX, scaleY) > 1 ? 1 : 1})`;
    };
    positionInput();
    this.onResizeReposition = positionInput;
    window.addEventListener('resize', positionInput);
  }

  getNickname() {
    const raw = (this.nicknameInput?.value || '').trim();
    return raw.length > 0 ? raw.slice(0, 16) : 'Jugador';
  }

  goPlay() {
    const nickname = this.getNickname();
    this.sys.game.registry.set('nickname', nickname);
    this.scene.start('HeroSelect');
  }

  async loadTotals() {
    this.totals = await fetchCountryTotals();
    this.updateBar();
  }

  updateBar() {
    const total = (this.totals.CL || 0) + (this.totals.VE || 0);
    const clRatio = total === 0 ? 0.5 : (this.totals.CL || 0) / total;
    this.barCl.width = Math.max(1, this.barWidth * clRatio);
    this.barVe.width = Math.max(1, this.barWidth * (1 - clRatio));
    this.barVe.x = this.barBg.x + this.barWidth / 2;
    this.scoreLabel.setText(`CL ${this.totals.CL || 0}  —  VE ${this.totals.VE || 0}`);
  }

  cleanup() {
    if (this.unsubscribe) this.unsubscribe();
    if (this.onResizeReposition) window.removeEventListener('resize', this.onResizeReposition);
    if (this.nicknameInput) {
      this.nicknameInput.remove();
      this.nicknameInput = null;
    }
  }
}
