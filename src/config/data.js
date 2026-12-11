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
    sheet: 'sheet_guaicaipuro',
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

export const WEAPON_MAX_LEVEL = 5;

// Mejoras que salen al subir de nivel. kind: 'pasivo' (se puede repetir) | 'arma' (sube de nivel hasta WEAPON_MAX_LEVEL).
export const UPGRADES = [
  // --- Pasivos ---
  { id: 'pinon', kind: 'pasivo', emoji: '🌰', name: 'Piñón de Araucaria', desc: '+10% de daño', apply: (s) => { s.damageMultiplier *= 1.1; } },
  { id: 'puma', kind: 'pasivo', emoji: '🐆', name: 'Corazón de Puma', desc: '+20% de vida máxima', apply: (s) => { const extra = Math.round(s.maxHp * 0.2); s.maxHp += extra; s.hp += extra; } },
  { id: 'cacao', kind: 'pasivo', emoji: '🫘', name: 'Semilla de Cacao', desc: '-8% de espera entre ataques', apply: (s) => { s.attackCooldownMultiplier *= 0.92; } },
  { id: 'roraima', kind: 'pasivo', emoji: '⛰️', name: 'Eco del Roraima', desc: '+1 proyectil por ataque', apply: (s) => { s.extraProjectiles += 1; } },
  { id: 'venado', kind: 'pasivo', emoji: '🦌', name: 'Paso de Venado', desc: '+10% de velocidad de movimiento', apply: (s) => { s.speedMultiplier *= 1.1; } },
  { id: 'turpial', kind: 'pasivo', emoji: '🐦', name: 'Canto del Turpial', desc: 'Atrae las gemas desde más lejos', apply: (s) => { s.pickupRadiusMultiplier *= 1.4; } },
  { id: 'matico', kind: 'pasivo', emoji: '🌿', name: 'Hojas de Matico', desc: 'Regenera +0,2 de vida por segundo', apply: (s) => { s.regenPerSecond += 0.2; } },
  { id: 'condor', kind: 'pasivo', emoji: '🪶', name: 'Pluma de Cóndor', desc: '+10% de área de ataque', apply: (s) => { s.areaMultiplier *= 1.1; } },
  { id: 'puelche', kind: 'pasivo', emoji: '💨', name: 'Viento Puelche', desc: '+10% de velocidad de los proyectiles', apply: (s) => { s.projectileSpeedMultiplier *= 1.1; } },
  { id: 'coraza', kind: 'pasivo', emoji: '🛡️', name: 'Coraza de Cuero', desc: '+1 de armadura y devuelve el 10% del daño recibido', apply: (s) => { s.armor += 1; s.thornsRatio += 0.1; } },
  // --- Armas ---
  { id: 'viento', kind: 'arma', emoji: '❄️', name: 'Viento Blanco', desc: 'Un aura helada daña a los enemigos cercanos', apply: (s) => { s.weapons.viento += 1; } },
  { id: 'catatumbo', kind: 'arma', emoji: '⚡', name: 'Relámpago del Catatumbo', desc: 'Caen rayos sobre enemigos al azar', apply: (s) => { s.weapons.catatumbo += 1; } },
  { id: 'boleadoras', kind: 'arma', emoji: '🪨', name: 'Boleadoras', desc: 'Lanza boleadoras que atraviesan a los enemigos en línea', apply: (s) => { s.weapons.boleadoras += 1; } },
  { id: 'brasas', kind: 'arma', emoji: '🌋', name: 'Brasas del Villarrica', desc: 'Lanza brasas ardientes a enemigos al azar', apply: (s) => { s.weapons.brasas += 1; } },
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
