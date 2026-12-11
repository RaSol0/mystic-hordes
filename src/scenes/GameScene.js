import Phaser from 'phaser';
import {
  HEROES, ENEMY_TYPES, WAVE_TIMELINE, DIFFICULTY_STEP_SECONDS,
  DIFFICULTY_SPAWN_RATE_STEP, DIFFICULTY_HP_STEP, MAX_ENEMIES_ALIVE,
  SCORE_PER_KILL, SCORE_PER_SECOND, SCORE_BOSS_WIN_BONUS,
  BASE_SPAWN_INTERVAL_MS, XP_PER_GEM, XP_TO_LEVEL,
} from '../config/data.js';
import { createEmojiTexture, createCircleTexture, createArrowTexture, createBladeTexture, createBolasTexture, preloadHeroSheets, createHeroAnims, ENEMY_SHEETS, preloadEnemySheets, createEnemyAnims } from '../game/textures.js';

const ARROW_BASE_DAMAGE = 14;
const ORB_BASE_DAMAGE = 10;
const ORB_HIT_COOLDOWN_MS = 450;
const ORB_SPIN_MS = 260; // menor = giro más rápido (una vuelta ≈ 1,6 s)
const ARROW_ATTACK_INTERVAL_MS = 600;
const PLAYER_HIT_COOLDOWN_MS = 500;
const PICKUP_BASE_RADIUS = 60;
const GEM_ATTRACT_SPEED = 260;
const WORLD_SIZE = 2048; // 4 x 4 baldosas del fondo de 512
const ARROW_LIFETIME_MS = 1500;
const DECORATION_COUNT = 110; // adornos del suelo repartidos por el mapa (16 tipos en la hoja)
// Armas extra (se consiguen al subir de nivel). El nivel del arma multiplica su efecto.
const AURA_RADIUS = 70;
const AURA_TICK_MS = 500;
const AURA_DAMAGE_PER_LEVEL = 3;
const LIGHTNING_INTERVAL_MS = 1400;
const LIGHTNING_DAMAGE = 18;
const LIGHTNING_RADIUS = 34;
const EMBER_INTERVAL_MS = 1200;
const EMBER_DAMAGE = 14;
const EMBER_SPEED = 300;
const BOLAS_INTERVAL_MS = 1600;
const BOLAS_DAMAGE = 12;
const BOLAS_SPEED = 340;
const BOLAS_LIFETIME_MS = 1400;

export class GameScene extends Phaser.Scene {
  constructor() {
    super('Game');
  }

  init(data) {
    this.heroId = data.heroId || 'galvarino';
    this.nickname = data.nickname || 'Jugador';
  }

  create() {
    const { width, height } = this.scale;
    this.physics.world.setBounds(0, 0, WORLD_SIZE, WORLD_SIZE);
    this.cameras.main.setBounds(0, 0, WORLD_SIZE, WORLD_SIZE);

    const hero = HEROES[this.heroId];
    this.hero = hero;

    this.state = {
      hp: hero.hp,
      maxHp: hero.hp,
      damageMultiplier: 1,
      speedMultiplier: 1,
      extraProjectiles: 0,
      attackCooldownMultiplier: 1,
      pickupRadiusMultiplier: 1,
      regenPerSecond: 0,
      areaMultiplier: 1,
      projectileSpeedMultiplier: 1,
      armor: 0,
      thornsRatio: 0,
      weapons: { viento: 0, catatumbo: 0, brasas: 0, boleadoras: 0 },
      level: 1,
      xp: 0,
      xpToNext: XP_TO_LEVEL(1),
      kills: 0,
    };

    const debugSkip = Number(new URLSearchParams(window.location.search).get('skip')) || 0;
    this.elapsedMs = debugSkip * 1000;
    // Depuración: ?armas=2 parte con las tres armas extra en ese nivel.
    const debugWeapons = Number(new URLSearchParams(window.location.search).get('armas')) || 0;
    if (debugWeapons > 0) this.state.weapons = { viento: debugWeapons, catatumbo: debugWeapons, brasas: debugWeapons, boleadoras: debugWeapons };
    this.gameOver = false;
    this.lastHitAt = -99999;
    this.lastArrowAt = -99999;
    this.orbHitCooldowns = new Map();
    this.auraTimer = 0;
    this.lightningTimer = 0;
    this.emberTimer = 0;
    this.bolasTimer = 0;
    this.orbAngle = 0;
    this.aura = null;
    this.waveSpawnMultiplier = 1;
    this.activeTypes = ['chonchon', 'trauco'];
    this.lloronaSpawned = false;
    this.caleucheSpawned = false;
    this.currentBoss = null;

    this.createBackground(width, height);
    this.createTextures();
    this.createGroups();
    this.createPlayer(width, height);
    this.createJoystick();
    this.createKeys();
    this.createHud(width, height);
    this.cameras.main.startFollow(this.player, true, 0.15, 0.15);

    this.spawnTimer = 0;

    this.physics.add.overlap(this.player, this.enemies, this.onPlayerHit, null, this);
    this.physics.add.overlap(this.arrows, this.enemies, this.onArrowHit, null, this);
    this.physics.add.overlap(this.player, this.gems, this.onGemCollect, null, this);
    this.physics.add.overlap(this.embers, this.enemies, this.onEmberHit, null, this);
    this.physics.add.overlap(this.bolas, this.enemies, this.onBolasHit, null, this);

    this.scale.on('resize', this.handleResize, this);
    this.events.on('shutdown', () => this.cleanup());
  }

  preload() {
    if (!this.textures.exists('fondo')) this.load.image('fondo', 'sprites/fondo.png');
    preloadHeroSheets(this);
    preloadEnemySheets(this);
    if (!this.textures.exists('deco')) {
      this.load.spritesheet('deco', 'sprites/decoraciones.png', { frameWidth: 80, frameHeight: 80 });
    }
  }

  createBackground(width, height) {
    this.bg = this.add.tileSprite(width / 2, height / 2, width, height, 'fondo').setDepth(-10).setScrollFactor(0);
    // Adornos sin colisión, repartidos en celdas para que no se amontonen ni queden zonas vacías.
    const perSide = Math.ceil(Math.sqrt(DECORATION_COUNT));
    const cell = WORLD_SIZE / perSide;
    for (let gx = 0; gx < perSide; gx++) {
      for (let gy = 0; gy < perSide; gy++) {
        const x = gx * cell + Phaser.Math.Between(20, cell - 20);
        const y = gy * cell + Phaser.Math.Between(20, cell - 20);
        if (Phaser.Math.Distance.Between(x, y, WORLD_SIZE / 2, WORLD_SIZE / 2) < 90) continue; // despejado donde parte el héroe
        this.add.image(x, y, 'deco', Phaser.Math.Between(0, 15))
          .setDepth(-5)
          .setScale(Phaser.Math.FloatBetween(0.9, 1.3))
          .setFlipX(Math.random() < 0.5);
      }
    }
  }

  createTextures() {
    createEmojiTexture(this, 'hero_galvarino', HEROES.galvarino.emoji, 44);
    createEmojiTexture(this, 'hero_guaicaipuro', HEROES.guaicaipuro.emoji, 44);
    Object.values(ENEMY_TYPES).forEach((t) => {
      createEmojiTexture(this, `enemy_${t.id}`, t.emoji, t.size);
    });
    createEnemyAnims(this);
    createEmojiTexture(this, 'gem', '💎', 22);
    createBladeTexture(this, 'orb', 26);
    createArrowTexture(this, 'arrow', 20, 0xffffff);
    createCircleTexture(this, 'ember', 8, 0xff7a1a, 0xffd27a);
    createBolasTexture(this, 'bolas', 30);
  }

  createGroups() {
    this.enemies = this.physics.add.group({ maxSize: MAX_ENEMIES_ALIVE });
    this.gems = this.physics.add.group({ maxSize: MAX_ENEMIES_ALIVE });
    this.arrows = this.physics.add.group({ maxSize: 80 });
    this.embers = this.physics.add.group({ maxSize: 60 });
    this.bolas = this.physics.add.group({ maxSize: 40 });
  }

  createPlayer(width, height) {
    const sheet = this.hero.sheet;
    const texKey = sheet || `hero_${this.heroId}`;
    this.player = this.physics.add.sprite(WORLD_SIZE / 2, WORLD_SIZE / 2, texKey, sheet ? 4 : undefined);
    if (sheet) {
      createHeroAnims(this);
      this.player.play(`${sheet}_idle`);
    }
    this.player.setCollideWorldBounds(true);
    this.player.body.setCircle(18, this.player.width / 2 - 18, this.player.height / 2 - 18);
    this.player.setDepth(5);

    this.orbs = [];
    if (hero_weapon(this.hero) === 'cuchillas') {
      this.rebuildOrbs();
    }
  }

  rebuildOrbs() {
    this.orbs.forEach((o) => o.destroy());
    this.orbs = [];
    const count = 1 + this.state.extraProjectiles;
    for (let i = 0; i < count; i++) {
      const orb = this.add.image(this.player.x, this.player.y, 'orb').setDepth(6);
      orb.angleOffset = (i / count) * Math.PI * 2;
      this.orbs.push(orb);
    }
  }

  createJoystick() {
    this.joystickActive = false;
    this.joystickVector = { x: 0, y: 0 };
    this.joyBase = this.add.circle(0, 0, 55, 0xffffff, 0.12).setVisible(false).setDepth(50).setScrollFactor(0);
    this.joyThumb = this.add.circle(0, 0, 25, 0xffffff, 0.3).setVisible(false).setDepth(51).setScrollFactor(0);

    this.input.on('pointerdown', (pointer) => {
      if (pointer.y > this.scale.height / 2) {
        this.joystickActive = true;
        this.joyOrigin = { x: pointer.x, y: pointer.y };
        this.joyBase.setPosition(pointer.x, pointer.y).setVisible(true);
        this.joyThumb.setPosition(pointer.x, pointer.y).setVisible(true);
        this.joyPointerId = pointer.id;
      }
    });
    this.input.on('pointermove', (pointer) => {
      if (this.joystickActive && pointer.id === this.joyPointerId) {
        const dx = pointer.x - this.joyOrigin.x;
        const dy = pointer.y - this.joyOrigin.y;
        const dist = Math.min(55, Math.hypot(dx, dy));
        const angle = Math.atan2(dy, dx);
        const tx = this.joyOrigin.x + Math.cos(angle) * dist;
        const ty = this.joyOrigin.y + Math.sin(angle) * dist;
        this.joyThumb.setPosition(tx, ty);
        this.joystickVector = { x: (Math.cos(angle) * dist) / 55, y: (Math.sin(angle) * dist) / 55 };
      }
    });
    const endTouch = (pointer) => {
      if (pointer.id === this.joyPointerId) {
        this.joystickActive = false;
        this.joystickVector = { x: 0, y: 0 };
        this.joyBase.setVisible(false);
        this.joyThumb.setVisible(false);
      }
    };
    this.input.on('pointerup', endTouch);
    this.input.on('pointerupoutside', endTouch);
  }

  createKeys() {
    this.cursors = this.input.keyboard.createCursorKeys();
    this.wasd = this.input.keyboard.addKeys({ up: 'W', down: 'S', left: 'A', right: 'D' });
  }

  createHud(width, height) {
    this.hud = this.add.container(0, 0).setDepth(100);

    this.hpBarBg = this.add.rectangle(0, 0, 200, 18, 0x000000, 0.5).setOrigin(0, 0.5);
    this.hpBarFill = this.add.rectangle(0, 0, 200, 18, 0xe23b3b).setOrigin(0, 0.5);
    this.hpText = this.add.text(0, 0, '', { fontFamily: 'Arial', fontSize: '12px', color: '#ffffff' }).setOrigin(0.5);

    this.xpBarBg = this.add.rectangle(0, 0, 200, 10, 0x000000, 0.5).setOrigin(0, 0.5);
    this.xpBarFill = this.add.rectangle(0, 0, 200, 10, 0x4fa6ff).setOrigin(0, 0.5);

    this.levelText = this.add.text(0, 0, 'Nv. 1', { fontFamily: 'Arial Black', fontSize: '14px', color: '#ffffff' });
    this.timeText = this.add.text(0, 0, '0:00', { fontFamily: 'Arial', fontSize: '16px', color: '#ffffff' }).setOrigin(1, 0);
    this.scoreText = this.add.text(0, 0, 'Puntaje: 0', { fontFamily: 'Arial', fontSize: '14px', color: '#ffffff' }).setOrigin(1, 0);
    this.killsText = this.add.text(0, 0, 'Kills: 0', { fontFamily: 'Arial', fontSize: '14px', color: '#ffffff' }).setOrigin(1, 0);

    this.hud.add([this.hpBarBg, this.hpBarFill, this.hpText, this.xpBarBg, this.xpBarFill, this.levelText, this.timeText, this.scoreText, this.killsText]);
    this.hud.setScrollFactor(0, 0, true);

    this.bossBarBg = this.add.rectangle(0, 0, 320, 20, 0x000000, 0.6).setOrigin(0.5, 0).setDepth(100).setVisible(false).setScrollFactor(0);
    this.bossBarFill = this.add.rectangle(0, 0, 320, 20, 0x8b2fc9).setOrigin(0.5, 0).setDepth(100).setVisible(false).setScrollFactor(0);
    this.bossNameText = this.add.text(0, 0, '', { fontFamily: 'Arial Black', fontSize: '14px', color: '#ffffff' }).setOrigin(0.5, 0).setDepth(100).setVisible(false).setScrollFactor(0);

    this.layoutHud(width, height);
  }

  layoutHud(width, height) {
    this.hpBarBg.setPosition(16, 20); this.hpBarFill.setPosition(16, 20); this.hpText.setPosition(16 + 100, 20);
    this.xpBarBg.setPosition(16, 40); this.xpBarFill.setPosition(16, 40);
    this.levelText.setPosition(16, 50);
    this.timeText.setPosition(width - 16, 16);
    this.scoreText.setPosition(width - 16, 38);
    this.killsText.setPosition(width - 16, 58);
    this.bossBarBg.setPosition(width / 2, 16);
    this.bossBarFill.setPosition(width / 2, 16);
    this.bossNameText.setPosition(width / 2, 38);
  }

  handleResize(gameSize) {
    const { width, height } = gameSize;
    this.cameras.main.setSize(width, height);
    this.bg.setSize(width, height).setPosition(width / 2, height / 2);
    this.layoutHud(width, height);
  }

  // ---------- Update loop ----------

  update(time, delta) {
    if (this.gameOver) return;
    this.elapsedMs += delta;

    if (this.state.regenPerSecond > 0) {
      this.state.hp = Math.min(this.state.maxHp, this.state.hp + (this.state.regenPerSecond * delta) / 1000);
    }

    this.updateMovement(delta);
    this.updateWaveState();
    this.updateSpawning(delta);
    this.updateEnemies(delta);
    this.updateWeapons(time, delta);
    this.updateExtraWeapons(time, delta);
    this.updateBolas(time, delta);
    this.updateGems(delta);
    this.updateHudValues();
    // El fondo está fijo a la pantalla y se desplaza con la cámara.
    this.bg.tilePositionX = this.cameras.main.scrollX;
    this.bg.tilePositionY = this.cameras.main.scrollY;
  }

  updateMovement(delta) {
    let vx = this.joystickVector.x;
    let vy = this.joystickVector.y;
    if (!this.joystickActive) {
      vx = 0; vy = 0;
      if (this.cursors.left.isDown || this.wasd.left.isDown) vx -= 1;
      if (this.cursors.right.isDown || this.wasd.right.isDown) vx += 1;
      if (this.cursors.up.isDown || this.wasd.up.isDown) vy -= 1;
      if (this.cursors.down.isDown || this.wasd.down.isDown) vy += 1;
      const len = Math.hypot(vx, vy);
      if (len > 0) { vx /= len; vy /= len; }
    }
    const speed = this.hero.speed * this.state.speedMultiplier;
    this.player.setVelocity(vx * speed, vy * speed);
    if (this.hero.sheet) {
      const moving = vx !== 0 || vy !== 0;
      this.player.play(`${this.hero.sheet}_${moving ? 'walk' : 'idle'}`, true);
      if (vx < 0) this.player.setFlipX(true);
      else if (vx > 0) this.player.setFlipX(false);
    }

    this.orbAngle += (delta / ORB_SPIN_MS) * this.state.projectileSpeedMultiplier;
    this.orbs.forEach((orb, i) => {
      const t = this.orbAngle + orb.angleOffset;
      const radius = 48 * this.state.areaMultiplier;
      orb.x = this.player.x + Math.cos(t) * radius;
      orb.y = this.player.y + Math.sin(t) * radius;
      orb.rotation = t;
    });
  }

  updateWaveState() {
    const elapsedSec = this.elapsedMs / 1000;
    for (const entry of WAVE_TIMELINE) {
      if (entry.types && elapsedSec >= entry.t) {
        this.activeTypes = entry.types;
        this.waveSpawnMultiplier = entry.spawnMultiplier;
      }
      if (entry.boss === 'llorona' && elapsedSec >= entry.t && !this.lloronaSpawned) {
        this.lloronaSpawned = true;
        this.spawnBoss('llorona', entry.escortCount || 0);
      }
      if (entry.boss === 'caleuche' && elapsedSec >= entry.t && !this.caleucheSpawned) {
        this.caleucheSpawned = true;
        this.spawnBoss('caleuche', 0);
      }
    }
  }

  getDifficultyStep() {
    return Math.floor(this.elapsedMs / 1000 / DIFFICULTY_STEP_SECONDS);
  }

  updateSpawning(delta) {
    this.spawnTimer -= delta;
    if (this.spawnTimer > 0) return;
    const step = this.getDifficultyStep();
    const spawnRateMultiplier = Math.pow(1 + DIFFICULTY_SPAWN_RATE_STEP, step);
    const interval = Math.max(60, BASE_SPAWN_INTERVAL_MS / (this.waveSpawnMultiplier * spawnRateMultiplier));
    this.spawnTimer = interval;

    const typeId = Phaser.Utils.Array.GetRandom(this.activeTypes);
    this.spawnRegularEnemy(typeId);
  }

  getSpawnEdgePosition(margin = 40) {
    // Bordes de lo que ve la cámara, no del mundo: los enemigos llegan desde fuera de la pantalla.
    const { width, height } = this.scale;
    const left = this.cameras.main.scrollX;
    const top = this.cameras.main.scrollY;
    const side = Phaser.Math.Between(0, 3);
    if (side === 0) return { x: left + Phaser.Math.Between(0, width), y: top - margin };
    if (side === 1) return { x: left + width + margin, y: top + Phaser.Math.Between(0, height) };
    if (side === 2) return { x: left + Phaser.Math.Between(0, width), y: top + height + margin };
    return { x: left - margin, y: top + Phaser.Math.Between(0, height) };
  }

  spawnRegularEnemy(typeId) {
    const type = ENEMY_TYPES[typeId];
    const pos = this.getSpawnEdgePosition(type.size);
    const hpMultiplier = Math.pow(1 + DIFFICULTY_HP_STEP, this.getDifficultyStep());
    const enemy = this.spawnEnemy(typeId, pos.x, pos.y, hpMultiplier);
    if (enemy && type.behavior === 'straight') {
      this.aimStraightEnemy(enemy, pos);
    }
  }

  spawnBoss(typeId, escortCount) {
    const type = ENEMY_TYPES[typeId];
    const { width } = this.scale;
    const boss = this.spawnEnemy(typeId, this.cameras.main.scrollX + width / 2, this.cameras.main.scrollY - type.size, 1);
    if (boss) {
      this.currentBoss = boss;
      this.bossBarBg.setVisible(true);
      this.bossBarFill.setVisible(true);
      this.bossNameText.setVisible(true).setText(type.bossName);
    }
    for (let i = 0; i < escortCount; i++) {
      const escortType = Phaser.Utils.Array.GetRandom(this.activeTypes);
      this.spawnRegularEnemy(escortType);
    }
  }

  spawnEnemy(typeId, x, y, hpMultiplier) {
    const type = ENEMY_TYPES[typeId];
    const hasSheet = !!ENEMY_SHEETS[typeId];
    const texKey = hasSheet ? `sheet_enemy_${typeId}` : `enemy_${typeId}`;
    const enemy = this.enemies.get(x, y, texKey);
    if (!enemy) return null;
    enemy.anims.stop();
    enemy.setTexture(texKey, hasSheet ? 0 : undefined);
    if (hasSheet) enemy.play(texKey);
    enemy.setFlipX(false).setRotation(0);
    enemy.setPosition(x, y);
    enemy.setActive(true).setVisible(true);
    if (!enemy.body) this.physics.add.existing(enemy);
    enemy.body.enable = true;
    // Círculo de choque centrado en el dibujo, sea emoji o sprite.
    enemy.body.setCircle(type.size / 2, enemy.width / 2 - type.size / 2, enemy.height / 2 - type.size / 2);
    enemy.body.reset(x, y);
    enemy.setDepth(4);
    enemy.enemyData = {
      typeId,
      hp: type.hp * hpMultiplier,
      maxHp: type.hp * hpMultiplier,
      speed: type.speed,
      damage: type.damage,
      behavior: type.behavior,
      accelDistance: type.accelDistance,
      accelMultiplier: type.accelMultiplier,
      boss: !!type.boss,
      scorePoints: type.scorePoints,
    };
    return enemy;
  }

  aimStraightEnemy(enemy, spawnPos) {
    const { width, height } = this.scale;
    const targetX = this.cameras.main.scrollX + Phaser.Math.Between(width * 0.2, width * 0.8);
    const targetY = this.cameras.main.scrollY + Phaser.Math.Between(height * 0.2, height * 0.8);
    const angle = Phaser.Math.Angle.Between(spawnPos.x, spawnPos.y, targetX, targetY);
    enemy.body.velocity.setTo(Math.cos(angle) * enemy.enemyData.speed, Math.sin(angle) * enemy.enemyData.speed);
    // El dibujo mira a la derecha: se gira hacia donde vuela, volteado si va a la izquierda para no quedar de cabeza.
    const goingLeft = Math.cos(angle) < 0;
    enemy.setFlipX(goingLeft).setRotation(goingLeft ? angle - Math.PI : angle);
  }

  updateEnemies() {
    const { width, height } = this.scale;
    this.enemies.children.each((enemy) => {
      if (!enemy.active || !enemy.enemyData) return;
      const data = enemy.enemyData;
      if (data.behavior === 'chase' || data.behavior === 'chase_accel') {
        let speed = data.speed;
        if (data.behavior === 'chase_accel') {
          const dist = Phaser.Math.Distance.Between(enemy.x, enemy.y, this.player.x, this.player.y);
          if (dist < data.accelDistance) speed *= data.accelMultiplier;
        }
        const angle = Phaser.Math.Angle.Between(enemy.x, enemy.y, this.player.x, this.player.y);
        enemy.body.velocity.setTo(Math.cos(angle) * speed, Math.sin(angle) * speed);
        enemy.setFlipX(this.player.x < enemy.x);
      } else if (data.behavior === 'straight') {
        const margin = 300;
        const left = this.cameras.main.scrollX;
        const top = this.cameras.main.scrollY;
        if (enemy.x < left - margin || enemy.x > left + width + margin || enemy.y < top - margin || enemy.y > top + height + margin) {
          this.despawnEnemy(enemy);
        }
      }
    });
  }

  despawnEnemy(enemy) {
    enemy.setActive(false).setVisible(false);
    if (enemy.body) enemy.body.enable = false;
    enemy.enemyData = null;
  }

  // ---------- Combate ----------

  updateWeapons(time) {
    if (hero_weapon(this.hero) === 'flechas') {
      const interval = ARROW_ATTACK_INTERVAL_MS * this.state.attackCooldownMultiplier;
      if (time - this.lastArrowAt >= interval) {
        this.lastArrowAt = time;
        this.fireArrows();
      }
      // Las flechas que fallan se apagan solas; si no, el grupo se llena y deja de disparar.
      this.arrows.children.each((arrow) => {
        if (arrow.active && time - arrow.spawnedAt > ARROW_LIFETIME_MS) {
          arrow.setActive(false).setVisible(false);
          if (arrow.body) arrow.body.enable = false;
        }
      });
    } else {
      this.checkOrbHits(time);
    }
  }

  getNearestEnemies(count) {
    const list = [];
    this.enemies.children.each((e) => {
      if (e.active && e.enemyData) list.push(e);
    });
    list.sort((a, b) => Phaser.Math.Distance.Between(this.player.x, this.player.y, a.x, a.y)
      - Phaser.Math.Distance.Between(this.player.x, this.player.y, b.x, b.y));
    return list.slice(0, count);
  }

  fireArrows() {
    const count = 1 + this.state.extraProjectiles;
    const targets = this.getNearestEnemies(count);
    if (targets.length === 0) return;
    targets.forEach((target, i) => {
      const t = targets[i] || targets[0];
      const angle = Phaser.Math.Angle.Between(this.player.x, this.player.y, t.x, t.y);
      const arrow = this.arrows.get(this.player.x, this.player.y, 'arrow');
      if (!arrow) return;
      arrow.setActive(true).setVisible(true);
      arrow.setPosition(this.player.x, this.player.y);
      if (!arrow.body) this.physics.add.existing(arrow);
      arrow.body.enable = true;
      arrow.body.reset(this.player.x, this.player.y);
      arrow.setRotation(angle);
      arrow.setDepth(6);
      const speed = 420 * this.state.projectileSpeedMultiplier;
      arrow.body.velocity.setTo(Math.cos(angle) * speed, Math.sin(angle) * speed);
      arrow.spawnedAt = this.time.now;
    });
  }

  checkOrbHits(time) {
    this.orbs.forEach((orb) => {
      this.enemies.children.each((enemy) => {
        if (!enemy.active || !enemy.enemyData) return;
        const dist = Phaser.Math.Distance.Between(orb.x, orb.y, enemy.x, enemy.y);
        if (dist < 26 * this.state.areaMultiplier) {
          const key = `${orb}_${enemy.getData?.('id') ?? enemy.name ?? enemy._orbKey ?? ''}`;
          const cooldownKey = orb.angleOffset + '_' + (enemy.enemyData.uid || (enemy.enemyData.uid = Phaser.Utils.String.UUID()));
          const last = this.orbHitCooldowns.get(cooldownKey) || -99999;
          const cooldown = ORB_HIT_COOLDOWN_MS * this.state.attackCooldownMultiplier;
          if (time - last >= cooldown) {
            this.orbHitCooldowns.set(cooldownKey, time);
            this.damageEnemy(enemy, ORB_BASE_DAMAGE * this.state.damageMultiplier);
          }
        }
      });
    });
  }

  // ---------- Armas extra ----------

  getVisibleEnemies() {
    const view = this.cameras.main.worldView;
    const list = [];
    this.enemies.children.each((e) => {
      if (e.active && e.enemyData && view.contains(e.x, e.y)) list.push(e);
    });
    return list;
  }

  updateExtraWeapons(time, delta) {
    const { weapons } = this.state;
    const cooldown = this.state.attackCooldownMultiplier;

    // Viento Blanco: aura que daña a los enemigos cercanos.
    if (weapons.viento > 0) {
      const radius = AURA_RADIUS * this.state.areaMultiplier * (1 + 0.08 * (weapons.viento - 1));
      if (!this.aura) {
        this.aura = this.add.circle(this.player.x, this.player.y, radius, 0xcfefff, 0.12)
          .setStrokeStyle(2, 0xffffff, 0.35).setDepth(2);
      }
      this.aura.setPosition(this.player.x, this.player.y).setRadius(radius);
      this.aura.setAlpha(0.8 + 0.2 * Math.sin(time / 200));
      this.auraTimer -= delta;
      if (this.auraTimer <= 0) {
        this.auraTimer = AURA_TICK_MS * cooldown;
        const damage = AURA_DAMAGE_PER_LEVEL * weapons.viento * this.state.damageMultiplier;
        this.enemies.children.each((enemy) => {
          if (!enemy.active || !enemy.enemyData) return;
          if (Phaser.Math.Distance.Between(enemy.x, enemy.y, this.player.x, this.player.y) < radius + 10) {
            this.damageEnemy(enemy, damage);
          }
        });
      }
    }

    // Relámpago del Catatumbo: rayos sobre enemigos al azar.
    if (weapons.catatumbo > 0) {
      this.lightningTimer -= delta;
      if (this.lightningTimer <= 0) {
        this.lightningTimer = LIGHTNING_INTERVAL_MS * cooldown;
        const count = weapons.catatumbo + this.state.extraProjectiles;
        const targets = Phaser.Utils.Array.Shuffle(this.getVisibleEnemies()).slice(0, count);
        targets.forEach((target) => this.strikeLightning(target.x, target.y));
      }
    }

    // Brasas del Villarrica: proyectiles de fuego a enemigos al azar.
    if (weapons.brasas > 0) {
      this.emberTimer -= delta;
      if (this.emberTimer <= 0) {
        this.emberTimer = EMBER_INTERVAL_MS * cooldown;
        const count = weapons.brasas + this.state.extraProjectiles;
        const targets = Phaser.Utils.Array.Shuffle(this.getVisibleEnemies()).slice(0, count);
        targets.forEach((target) => this.fireEmber(target));
      }
      this.embers.children.each((ember) => {
        if (ember.active && time - ember.spawnedAt > ARROW_LIFETIME_MS * 1.5) {
          ember.setActive(false).setVisible(false);
          if (ember.body) ember.body.enable = false;
        }
      });
    }
  }

  // Boleadoras: se lanzan al enemigo más cercano y atraviesan a todos los que tocan.
  updateBolas(time, delta) {
    const level = this.state.weapons.boleadoras;
    if (level <= 0) return;
    this.bolasTimer -= delta;
    if (this.bolasTimer <= 0) {
      this.bolasTimer = BOLAS_INTERVAL_MS * this.state.attackCooldownMultiplier;
      const targets = this.getNearestEnemies(level + this.state.extraProjectiles)
        .filter((e) => this.cameras.main.worldView.contains(e.x, e.y));
      targets.forEach((target) => {
        const b = this.bolas.get(this.player.x, this.player.y, 'bolas');
        if (!b) return;
        b.setActive(true).setVisible(true);
        if (!b.body) this.physics.add.existing(b);
        b.body.enable = true;
        b.body.setCircle(15);
        b.body.reset(this.player.x, this.player.y);
        b.setDepth(6).setScale(this.state.areaMultiplier);
        const angle = Phaser.Math.Angle.Between(this.player.x, this.player.y, target.x, target.y);
        const speed = BOLAS_SPEED * this.state.projectileSpeedMultiplier;
        b.body.velocity.setTo(Math.cos(angle) * speed, Math.sin(angle) * speed);
        b.spawnedAt = time;
        b.hitEnemies = new Set();
      });
    }
    this.bolas.children.each((b) => {
      if (!b.active) return;
      b.rotation += delta * 0.02;
      if (time - b.spawnedAt > BOLAS_LIFETIME_MS) {
        b.setActive(false).setVisible(false);
        if (b.body) b.body.enable = false;
      }
    });
  }

  onBolasHit(b, enemy) {
    if (!b.active || !enemy.active || !enemy.enemyData) return;
    if (b.hitEnemies.has(enemy.enemyData)) return;
    b.hitEnemies.add(enemy.enemyData);
    this.damageEnemy(enemy, BOLAS_DAMAGE * this.state.damageMultiplier);
  }

  strikeLightning(x, y) {
    const top = this.cameras.main.scrollY - 20;
    const g = this.add.graphics().setDepth(15);
    g.lineStyle(3, 0xfff3a0, 1);
    g.beginPath();
    let px = x + Phaser.Math.Between(-30, 30);
    g.moveTo(px, top);
    const steps = 6;
    for (let i = 1; i <= steps; i++) {
      px = i === steps ? x : x + Phaser.Math.Between(-22, 22);
      g.lineTo(px, top + ((y - top) * i) / steps);
    }
    g.strokePath();
    const radius = LIGHTNING_RADIUS * this.state.areaMultiplier;
    g.fillStyle(0xfff3a0, 0.35);
    g.fillCircle(x, y, radius);
    this.tweens.add({ targets: g, alpha: 0, duration: 220, onComplete: () => g.destroy() });

    const damage = LIGHTNING_DAMAGE * this.state.damageMultiplier;
    this.enemies.children.each((enemy) => {
      if (!enemy.active || !enemy.enemyData) return;
      if (Phaser.Math.Distance.Between(enemy.x, enemy.y, x, y) < radius) this.damageEnemy(enemy, damage);
    });
  }

  fireEmber(target) {
    const ember = this.embers.get(this.player.x, this.player.y, 'ember');
    if (!ember) return;
    ember.setActive(true).setVisible(true);
    if (!ember.body) this.physics.add.existing(ember);
    ember.body.enable = true;
    ember.body.setCircle(8);
    ember.body.reset(this.player.x, this.player.y);
    ember.setDepth(6);
    const angle = Phaser.Math.Angle.Between(this.player.x, this.player.y, target.x, target.y);
    const speed = EMBER_SPEED * this.state.projectileSpeedMultiplier;
    ember.body.velocity.setTo(Math.cos(angle) * speed, Math.sin(angle) * speed);
    ember.spawnedAt = this.time.now;
  }

  onEmberHit(ember, enemy) {
    if (!ember.active || !enemy.active || !enemy.enemyData) return;
    ember.setActive(false).setVisible(false);
    if (ember.body) ember.body.enable = false;
    this.damageEnemy(enemy, EMBER_DAMAGE * this.state.damageMultiplier);
  }

  onArrowHit(arrow, enemy) {
    if (!enemy.active || !enemy.enemyData) return;
    arrow.setActive(false).setVisible(false);
    if (arrow.body) arrow.body.enable = false;
    this.damageEnemy(enemy, ARROW_BASE_DAMAGE * this.state.damageMultiplier);
  }

  damageEnemy(enemy, amount) {
    if (!enemy.enemyData) return;
    enemy.enemyData.hp -= amount;
    this.showDamageNumber(enemy.x, enemy.y, Math.round(amount));
    if (enemy.enemyData.hp <= 0) {
      this.killEnemy(enemy);
    }
  }

  showDamageNumber(x, y, amount) {
    const text = this.add.text(x, y - 20, String(amount), {
      fontFamily: 'Arial', fontSize: '13px', color: '#ffe066',
    }).setOrigin(0.5).setDepth(20);
    this.tweens.add({ targets: text, y: y - 46, alpha: 0, duration: 500, onComplete: () => text.destroy() });
  }

  killEnemy(enemy) {
    const data = enemy.enemyData;
    this.state.kills += 1;
    this.spawnGem(enemy.x, enemy.y);
    if (data.boss) {
      this.bossBarBg.setVisible(false);
      this.bossBarFill.setVisible(false);
      this.bossNameText.setVisible(false);
      if (data.typeId === 'caleuche') {
        this.endGame(true);
      }
      this.currentBoss = null;
    }
    this.despawnEnemy(enemy);
  }

  onPlayerHit(player, enemy) {
    if (!enemy.active || !enemy.enemyData) return;
    if (this.time.now - this.lastHitAt < PLAYER_HIT_COOLDOWN_MS) return;
    this.lastHitAt = this.time.now;
    const rawDamage = enemy.enemyData.damage;
    this.state.hp -= Math.max(1, rawDamage - this.state.armor);
    if (this.state.thornsRatio > 0) {
      this.damageEnemy(enemy, Math.max(1, rawDamage * this.state.thornsRatio));
    }
    this.cameras.main.shake(120, 0.008);
    this.player.setTintFill(0xffffff);
    this.time.delayedCall(80, () => this.player.clearTint());
    if (this.state.hp <= 0) {
      this.state.hp = 0;
      this.endGame(false);
    }
  }

  // ---------- Gemas / XP ----------

  spawnGem(x, y) {
    const gem = this.gems.get(x, y, 'gem');
    if (!gem) return;
    gem.setActive(true).setVisible(true);
    gem.setPosition(x, y);
    if (!gem.body) this.physics.add.existing(gem);
    gem.body.enable = true;
    gem.body.setCircle(11);
    gem.body.reset(x, y);
    gem.setDepth(3);
  }

  updateGems() {
    const pickupRadius = PICKUP_BASE_RADIUS * this.state.pickupRadiusMultiplier;
    this.gems.children.each((gem) => {
      if (!gem.active) return;
      const dist = Phaser.Math.Distance.Between(gem.x, gem.y, this.player.x, this.player.y);
      if (dist < pickupRadius) {
        const angle = Phaser.Math.Angle.Between(gem.x, gem.y, this.player.x, this.player.y);
        gem.body.velocity.setTo(Math.cos(angle) * GEM_ATTRACT_SPEED, Math.sin(angle) * GEM_ATTRACT_SPEED);
      } else {
        gem.body.velocity.setTo(0, 0);
      }
    });
  }

  onGemCollect(player, gem) {
    if (!gem.active) return;
    gem.setActive(false).setVisible(false);
    if (gem.body) gem.body.enable = false;
    this.state.xp += XP_PER_GEM;
    while (this.state.xp >= this.state.xpToNext) {
      this.state.xp -= this.state.xpToNext;
      this.state.level += 1;
      this.state.xpToNext = XP_TO_LEVEL(this.state.level);
      this.triggerLevelUp();
    }
  }

  triggerLevelUp() {
    this.scene.pause('Game');
    this.scene.launch('Upgrade', { state: this.state, gameSceneKey: 'Game' });
    if (hero_weapon(this.hero) === 'cuchillas') {
      this.pendingOrbRebuild = true;
    }
    this.scene.get('Upgrade').events.once('upgrade-applied', () => {
      if (this.pendingOrbRebuild) {
        this.rebuildOrbs();
        this.pendingOrbRebuild = false;
      }
    });
  }

  // ---------- HUD / fin ----------

  updateHudValues() {
    this.hpBarFill.width = Math.max(0, 200 * (this.state.hp / this.state.maxHp));
    this.hpText.setText(`${Math.max(0, Math.round(this.state.hp))}/${this.state.maxHp}`);
    this.xpBarFill.width = Math.max(0, 200 * (this.state.xp / this.state.xpToNext));
    this.levelText.setText(`Nv. ${this.state.level}`);

    const totalSeconds = Math.floor(this.elapsedMs / 1000);
    const mm = Math.floor(totalSeconds / 60);
    const ss = String(totalSeconds % 60).padStart(2, '0');
    this.timeText.setText(`${mm}:${ss}`);

    const score = this.state.kills * SCORE_PER_KILL + totalSeconds * SCORE_PER_SECOND;
    this.scoreText.setText(`Puntaje: ${score}`);
    this.killsText.setText(`Kills: ${this.state.kills}`);

    if (this.currentBoss && this.currentBoss.active && this.currentBoss.enemyData) {
      const ratio = Phaser.Math.Clamp(this.currentBoss.enemyData.hp / this.currentBoss.enemyData.maxHp, 0, 1);
      this.bossBarFill.width = 320 * ratio;
    }
  }

  endGame(won) {
    if (this.gameOver) return;
    this.gameOver = true;
    const totalSeconds = Math.floor(this.elapsedMs / 1000);
    const score = this.state.kills * SCORE_PER_KILL + totalSeconds * SCORE_PER_SECOND + (won ? SCORE_BOSS_WIN_BONUS : 0);
    this.scene.start('GameOver', {
      won,
      score,
      kills: this.state.kills,
      seconds: totalSeconds,
      nickname: this.nickname,
      heroId: this.heroId,
      country: this.hero.country,
    });
  }

  cleanup() {
    this.scale.off('resize', this.handleResize, this);
  }
}

function hero_weapon(hero) {
  return hero.weapon;
}
