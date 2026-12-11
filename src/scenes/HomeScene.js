import Phaser from 'phaser';
import { preloadHeroSheets, createHeroAnims } from '../game/textures.js';
import { fetchCountryTotals, subscribeToScoreInserts } from '../supabase/scores.js';

export class HomeScene extends Phaser.Scene {
  constructor() {
    super('Home');
  }

  preload() {
    if (!this.textures.exists('fondo')) this.load.image('fondo', 'sprites/fondo.png');
    preloadHeroSheets(this);
  }

  create() {
    const { width, height } = this.scale;
    this.totals = { CL: 0, VE: 0 };
    this.unsubscribe = null;
    const k = Math.min(1, height / 620); // comprime el diseño en pantallas bajas
    const cx = width / 2;

    // --- Fondo: bosque nocturno en movimiento, oscurecido para que se lea el texto ---
    this.bg = this.add.tileSprite(cx, height / 2, width, height, 'fondo');
    this.add.rectangle(cx, height / 2, width, height, 0x05060c, 0.55);

    // Criaturas rondando por los costados
    const creatures = ['🦇', '👹', '💀', '👻', '👺', '🔥', '🦇', '💀'];
    creatures.forEach((emoji, i) => {
      const left = i % 2 === 0;
      const x = left ? Phaser.Math.Between(20, Math.max(40, width * 0.16)) : Phaser.Math.Between(Math.min(width - 40, width * 0.84), width - 20);
      const y = height * (0.12 + 0.11 * i);
      const c = this.add.text(x, y, emoji, { fontSize: `${Phaser.Math.Between(22, 36)}px` }).setOrigin(0.5).setAlpha(0.55);
      this.tweens.add({
        targets: c, y: y + Phaser.Math.Between(-26, 26), x: x + Phaser.Math.Between(-14, 14),
        duration: Phaser.Math.Between(1600, 2800), yoyo: true, repeat: -1, ease: 'Sine.easeInOut',
      });
    });

    // --- Título ---
    let y = height * 0.1;
    const titleSize = Math.round(Math.min(60, width * 0.09));
    const title = this.add.text(cx, y, 'MYSTIC HORDES', {
      fontFamily: 'Georgia, "Times New Roman", serif',
      fontStyle: 'bold',
      fontSize: `${titleSize}px`,
      color: '#ffd76a',
      stroke: '#1a0d05',
      strokeThickness: 8,
      shadow: { offsetX: 0, offsetY: 4, color: '#000000', blur: 10, fill: true, stroke: true },
    }).setOrigin(0.5);
    const grad = title.context.createLinearGradient(0, 0, 0, title.height);
    grad.addColorStop(0, '#fff3b0');
    grad.addColorStop(0.55, '#ffc23d');
    grad.addColorStop(1, '#d9541e');
    title.setFill(grad);

    y += titleSize * 0.5 + 22 * k;
    this.add.text(cx, y, 'Sobrevive a las hordas del folclor de Chile y Venezuela', {
      fontFamily: 'Georgia, "Times New Roman", serif', fontStyle: 'italic',
      fontSize: '16px', color: '#e8dcc0', align: 'center', wordWrap: { width: width * 0.9 },
    }).setOrigin(0.5);

    // --- Héroe ---
    y += 66 * k;
    createHeroAnims(this);
    const heroGap = Math.min(70, width * 0.16);
    [['sheet_galvarino', -heroGap, false], ['sheet_guaicaipuro', heroGap, true]].forEach(([sheet, dx, flip]) => {
      this.textures.get(sheet).setFilter(Phaser.Textures.FilterMode.NEAREST);
      this.add.ellipse(cx + dx, y + 50 * k, 90 * k, 18 * k, 0x000000, 0.45);
      this.add.sprite(cx + dx, y, sheet, 0).setScale(1.7 * k).setFlipX(flip).play(`${sheet}_walk`);
    });

    // --- Marcador en vivo ---
    y += 86 * k;
    const barY = y + 26 * k;
    const barWidth = Math.min(420, width * 0.85);
    const barHeight = 22;
    this.add.text(cx, y, '🇨🇱 Chile   vs   🇻🇪 Venezuela', {
      fontFamily: 'Arial, sans-serif', fontSize: '17px', color: '#ffffff',
    }).setOrigin(0.5);

    this.barBg = this.add.rectangle(cx, barY, barWidth, barHeight, 0x222233).setOrigin(0.5).setStrokeStyle(2, 0x000000, 0.6);
    this.barCl = this.add.rectangle(cx - barWidth / 2, barY, barWidth, barHeight, 0xd52b1e).setOrigin(0, 0.5).setScale(0.5, 1);
    this.barVe = this.add.rectangle(cx + barWidth / 2, barY, barWidth, barHeight, 0xffcc00).setOrigin(1, 0.5).setScale(0.5, 1);
    this.scoreLabel = this.add.text(cx, barY + 22, 'CL 0  —  VE 0', {
      fontFamily: 'Arial, sans-serif', fontSize: '13px', color: '#dddddd',
    }).setOrigin(0.5);
    this.barWidth = barWidth;

    // --- Apodo (input DOM) ---
    const inputY = barY + 78 * k;
    this.add.text(cx, inputY - 32, 'Tu apodo', {
      fontFamily: 'Arial, sans-serif', fontSize: '13px', color: '#c9c2b0',
    }).setOrigin(0.5);
    this.createNicknameInput(cx, inputY);

    // --- Botón Jugar ---
    const btnY = inputY + 68 * k;
    const playBtn = this.add.rectangle(cx, btnY, 230, 54, 0xc0392b)
      .setStrokeStyle(3, 0xffd76a)
      .setInteractive({ useHandCursor: true });
    const playLabel = this.add.text(cx, btnY, '⚔  JUGAR', {
      fontFamily: 'Georgia, "Times New Roman", serif', fontStyle: 'bold', fontSize: '24px', color: '#fff3b0',
    }).setOrigin(0.5);
    this.tweens.add({ targets: [playBtn, playLabel], scale: 1.05, duration: 800, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    playBtn.on('pointerover', () => playBtn.setFillStyle(0xe04a3a));
    playBtn.on('pointerout', () => playBtn.setFillStyle(0xc0392b));

    // --- Cómo se juega ---
    const howTo = width < 560
      ? 'Arrastra el dedo para moverte · El héroe ataca solo\nRecoge gemas, elige mejoras y vence a El Caleuche'
      : 'Muévete con WASD o las flechas · El héroe ataca solo · Recoge gemas y elige mejoras · Vence a El Caleuche';
    this.add.text(cx, Math.max(btnY + 62, height - 34), howTo, {
      fontFamily: 'Arial, sans-serif', fontSize: '13px', color: '#d8d2c2', align: 'center',
      wordWrap: { width: width * 0.94 },
    }).setOrigin(0.5);

    playBtn.on('pointerup', () => this.goPlay());

    this.loadTotals();
    this.unsubscribe = subscribeToScoreInserts(({ country, score }) => {
      this.totals[country] = (this.totals[country] || 0) + score;
      this.updateBar();
    });

    this.events.on('shutdown', () => this.cleanup());
  }

  update() {
    this.bg.tilePositionX += 0.25;
    this.bg.tilePositionY += 0.12;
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
    input.style.border = '2px solid #ffd76a';
    input.style.borderRadius = '8px';
    input.style.background = 'rgba(12, 14, 22, 0.85)';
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
    // Se escala en vez de cambiar el ancho: así cada barra crece desde su borde sin descuadrarse.
    this.barCl.setScale(Math.max(0.005, clRatio), 1);
    this.barVe.setScale(Math.max(0.005, 1 - clRatio), 1);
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
