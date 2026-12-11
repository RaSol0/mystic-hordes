import Phaser from 'phaser';

export class HomeScene extends Phaser.Scene {
  constructor() {
    super('Home');
  }

  preload() {
    if (!this.textures.exists('fondo')) this.load.image('fondo', 'sprites/fondo.png');
    if (!this.textures.exists('portada')) this.load.image('portada', 'sprites/portada.jpg');
  }

  create() {
    const { width, height } = this.scale;
    const k = Math.min(1, height / 620); // comprime el diseño en pantallas bajas
    const cx = width / 2;

    // --- Fondo ---
    // Pantalla ancha: la portada cubre todo. Pantalla vertical: la portada va como banda arriba,
    // porque recortada al centro se perderían los dos héroes de los costados.
    const wide = width / height >= 1.15;
    this.bg = this.add.tileSprite(cx, height / 2, width, height, 'fondo');
    this.add.rectangle(cx, height / 2, width, height, 0x05060c, 0.6);
    const art = this.add.image(cx, 0, 'portada').setOrigin(0.5, 0);
    let y;
    if (wide) {
      art.setScale(Math.max(width / art.width, height / art.height));
      art.setPosition(cx, height / 2).setOrigin(0.5);
      this.add.rectangle(cx, height / 2, width, height, 0x05060c, 0.28);
      y = height * 0.1;
    } else {
      art.setScale(width / art.width);
      y = art.displayHeight + 34 * k;
    }

    // --- Título ---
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
      fontSize: '16px', color: '#f1e6cc', align: 'center', wordWrap: { width: width * 0.9 },
      stroke: '#000000', strokeThickness: 3,
    }).setOrigin(0.5);

    // Panel oscuro detrás del apodo y los botones, para que se lean sobre la portada.
    y = wide ? Math.max(y + 50 * k, height * 0.42) : y + 44 * k;
    if (wide) {
      const panelW = Math.min(360, width * 0.8);
      const panel = this.add.graphics();
      panel.fillStyle(0x05060c, 0.72);
      panel.fillRoundedRect(cx - panelW / 2, y - 24, panelW, 156 * k + 62, 14);
      panel.lineStyle(2, 0xffd76a, 0.5);
      panel.strokeRoundedRect(cx - panelW / 2, y - 24, panelW, 156 * k + 62, 14);
    }

    // --- Apodo (input DOM) ---
    const inputY = y + 30 * k;
    this.nicknameLabel = this.add.text(cx, inputY - 32, 'Tu apodo', {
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

    // --- Botón Ranking ---
    const rankY = btnY + 58 * k;
    const rankBtn = this.add.rectangle(cx, rankY, 230, 42, 0x1c1c28)
      .setStrokeStyle(2, 0xffd76a)
      .setInteractive({ useHandCursor: true });
    this.add.text(cx, rankY, '🏆  RANKING', {
      fontFamily: 'Georgia, "Times New Roman", serif', fontStyle: 'bold', fontSize: '18px', color: '#fff3b0',
    }).setOrigin(0.5);
    rankBtn.on('pointerover', () => rankBtn.setFillStyle(0x2a2a3c));
    rankBtn.on('pointerout', () => rankBtn.setFillStyle(0x1c1c28));
    rankBtn.on('pointerup', () => {
      this.sys.game.registry.set('nickname', this.getNickname() === 'Jugador' ? '' : this.getNickname());
      this.scene.start('Ranking');
    });

    // --- Cómo se juega ---
    const howTo = width < 560
      ? 'Arrastra el dedo para moverte · El héroe ataca solo\nRecoge gemas, elige mejoras y vence a El Caleuche'
      : 'Muévete con WASD o las flechas · El héroe ataca solo · Recoge gemas y elige mejoras · Vence a El Caleuche';
    this.add.text(cx, Math.max(rankY + 52, height - 34), howTo, {
      fontFamily: 'Arial, sans-serif', fontSize: '13px', color: '#d8d2c2', align: 'center',
      wordWrap: { width: width * 0.94 },
    }).setOrigin(0.5);

    playBtn.on('pointerup', () => this.goPlay());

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
    input.style.boxSizing = 'border-box'; // el ancho incluye relleno y borde, así queda centrado de verdad
    input.style.margin = '0';
    input.style.fontSize = '18px';
    input.style.padding = '8px 12px';
    input.style.textAlign = 'center';
    input.style.border = '2px solid #ffd76a';
    input.style.borderRadius = '8px';
    input.style.background = 'rgba(12, 14, 22, 0.85)';
    input.style.color = '#ffffff';
    input.style.outline = 'none';
    input.style.zIndex = '10';
    document.body.appendChild(input);
    this.nicknameInput = input;
    input.addEventListener('input', () => {
      input.style.borderColor = '#ffd76a';
      this.nicknameLabel?.setText('Tu apodo').setColor('#c9c2b0');
    });
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') this.goPlay(); });

    const positionInput = () => {
      const rect = canvas.getBoundingClientRect();
      const scaleX = rect.width / this.scale.width;
      const scaleY = rect.height / this.scale.height;
      input.style.left = `${rect.left + (centerX - 110) * scaleX}px`;
      input.style.top = `${rect.top + centerY * scaleY - 20 * scaleY}px`;
      input.style.width = `${220 * scaleX}px`;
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
    // El apodo es obligatorio: sin él no se entra a la partida.
    const raw = (this.nicknameInput?.value || '').trim();
    if (raw.length === 0) {
      this.nicknameLabel.setText('Escribe tu apodo para jugar').setColor('#ff8a7a');
      if (this.nicknameInput) {
        this.nicknameInput.style.borderColor = '#ff5a4a';
        this.nicknameInput.focus();
      }
      this.cameras.main.shake(140, 0.004);
      return;
    }
    const nickname = this.getNickname();
    this.sys.game.registry.set('nickname', nickname);
    this.scene.start('HeroSelect');
  }

  cleanup() {
    if (this.onResizeReposition) window.removeEventListener('resize', this.onResizeReposition);
    if (this.nicknameInput) {
      this.nicknameInput.remove();
      this.nicknameInput = null;
    }
  }
}
