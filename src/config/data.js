// Tabla de datos del juego. Nada de clases por enemigo: todo configuración.

export const HEROES = {
  galvarino: {
    id: 'galvarino',
    name: 'Galvarino',
    country: 'CL',
    flagEmoji: '🇨🇱',
    countryName: 'Chile',
    description: 'Guerrero mapuche. Sus cuchillas giratorias cortan a quien se acerque.',
    emoji: '🗡️',
    sheet: 'sheet_galvarino',
    color: 0xd52b1e,
    hp: 120,
    speed: 160,
    weapon: 'cuchillas',
  },
  guaicaipuro: {
    id: 'guaicaipuro',
    name: 'Guaicaipuro',
    country: 'VE',
    flagEmoji: '🇻🇪',
    countryName: 'Venezuela',
    description: 'Cacique venezolano. Flechas automáticas al enemigo más cercano.',
    emoji: '🏹',
    color: 0xffcc00,
    hp: 100,
    speed: 190,
    weapon: 'flechas',
  },
};

// behavior: 'chase' | 'chase_accel' | 'straight'
export const ENEMY_TYPES = {
  chonchon: {
    id: 'chonchon', origin: 'CL', hp: 1, speed: 95, size: 22,
    emoji: '🦇', behavior: 'chase', damage: 4, scorePoints: 10,
  },
  trauco: {
    id: 'trauco', origin: 'CL', hp: 22, speed: 40, size: 34,
    emoji: '👹', behavior: 'chase', damage: 10, scorePoints: 10,
  },
  imbunche: {
    id: 'imbunche', origin: 'CL', hp: 10, speed: 75, size: 28,
    emoji: '👺', behavior: 'chase', damage: 7, scorePoints: 10,
  },
  silbon: {
    id: 'silbon', origin: 'VE', hp: 4, speed: 180, size: 22,
    emoji: '💀', behavior: 'chase', damage: 6, scorePoints: 10,
  },
  sayona: {
    id: 'sayona', origin: 'VE', hp: 12, speed: 80, size: 28,
    emoji: '👻', behavior: 'chase_accel', accelDistance: 150, accelMultiplier: 2,
    damage: 9, scorePoints: 10,
  },
  bolafuego: {
    id: 'bolafuego', origin: 'VE', hp: 6, speed: 230, size: 18,
    emoji: '🔥', behavior: 'straight', damage: 12, scorePoints: 10,
  },
  llorona: {
    id: 'llorona', origin: null, hp: 400, speed: 35, size: 70,
    emoji: '😭', behavior: 'chase', damage: 18, scorePoints: 10,
    boss: true, bossName: 'La Llorona',
  },
  caleuche: {
    id: 'caleuche', origin: null, hp: 1600, speed: 22, size: 110,
    emoji: '🚢', behavior: 'chase', damage: 25, scorePoints: 10,
    boss: true, bossName: 'El Caleuche',
  },
};

export const UPGRADES = [
  { id: 'damage', label: '+20% de daño', apply: (s) => { s.damageMultiplier *= 1.2; } },
  { id: 'movespeed', label: '+15% de velocidad de movimiento', apply: (s) => { s.speedMultiplier *= 1.15; } },
  { id: 'projectile', label: '+1 proyectil', apply: (s) => { s.extraProjectiles += 1; } },
  { id: 'atkspeed', label: '-15% de tiempo entre ataques', apply: (s) => { s.attackCooldownMultiplier *= 0.85; } },
  { id: 'maxhp', label: '+25 de vida máxima y curación total', apply: (s) => { s.maxHp += 25; s.hp = s.maxHp; } },
  { id: 'pickup', label: '+40% de radio de recogida de gemas', apply: (s) => { s.pickupRadiusMultiplier *= 1.4; } },
];

// Oleadas: minuto:segundo -> tipos de enemigo activos y multiplicador de cantidad.
export const WAVE_TIMELINE = [
  { t: 0, types: ['chonchon', 'trauco'], spawnMultiplier: 1 },
  { t: 45, types: ['chonchon', 'trauco', 'silbon', 'imbunche'], spawnMultiplier: 2 },
  { t: 90, boss: 'llorona', escortCount: 10 },
  { t: 90, types: ['chonchon', 'trauco', 'silbon', 'imbunche', 'sayona', 'bolafuego'], spawnMultiplier: 2 },
  { t: 150, boss: 'caleuche' },
];

export const DIFFICULTY_STEP_SECONDS = 30;
export const DIFFICULTY_SPAWN_RATE_STEP = 0.3; // +30% frecuencia
export const DIFFICULTY_HP_STEP = 0.15; // +15% vida

export const MAX_ENEMIES_ALIVE = 300;

export const SCORE_PER_KILL = 10;
export const SCORE_PER_SECOND = 5;
export const SCORE_BOSS_WIN_BONUS = 1000;

export const BASE_SPAWN_INTERVAL_MS = 650; // intervalo base entre apariciones (antes de multiplicadores)
export const XP_PER_GEM = 1;
export const XP_TO_LEVEL = (level) => 5 + level * 4; // xp requerida para subir del nivel `level` al siguiente
