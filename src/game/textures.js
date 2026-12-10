// Hojas de sprites de los héroes: 4 columnas x 2 filas (fila 1 caminar, fila 2 reposo), mirando a la derecha.
export const HERO_SHEETS = {
  sheet_galvarino: { url: 'sprites/galvarino.png', frameWidth: 80, frameHeight: 80 },
};

export function preloadHeroSheets(scene) {
  Object.entries(HERO_SHEETS).forEach(([key, s]) => {
    if (!scene.textures.exists(key)) {
      scene.load.spritesheet(key, s.url, { frameWidth: s.frameWidth, frameHeight: s.frameHeight });
    }
  });
}

export function createHeroAnims(scene) {
  Object.keys(HERO_SHEETS).forEach((key) => {
    if (scene.anims.exists(`${key}_walk`)) return;
    scene.anims.create({ key: `${key}_walk`, frames: scene.anims.generateFrameNumbers(key, { start: 0, end: 3 }), frameRate: 8, repeat: -1 });
    scene.anims.create({ key: `${key}_idle`, frames: scene.anims.generateFrameNumbers(key, { frames: [4, 7] }), frameRate: 2, repeat: -1 });
  });
}

// Genera texturas una sola vez (emoji y formas) para no crear Text objects por sprite.
// Eso es clave para que 300 enemigos vayan fluidos en celular.

export function createEmojiTexture(scene, key, emoji, pixelSize) {
  if (scene.textures.exists(key)) return key;
  const size = pixelSize + 8;
  const canvasTexture = scene.textures.createCanvas(key, size, size);
  const ctx = canvasTexture.getContext();
  ctx.clearRect(0, 0, size, size);
  ctx.font = `${pixelSize}px "Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(0,0,0,0.65)';
  ctx.strokeText(emoji, size / 2, size / 2 + 2);
  ctx.fillText(emoji, size / 2, size / 2 + 2);
  canvasTexture.refresh();
  return key;
}

export function createCircleTexture(scene, key, radius, colorHex, strokeHex = 0x000000) {
  if (scene.textures.exists(key)) return key;
  const g = scene.add.graphics();
  g.fillStyle(colorHex, 1);
  g.lineStyle(2, strokeHex, 0.8);
  g.fillCircle(radius, radius, radius);
  g.strokeCircle(radius, radius, radius);
  g.generateTexture(key, radius * 2, radius * 2);
  g.destroy();
  return key;
}

export function createArrowTexture(scene, key, length, colorHex) {
  if (scene.textures.exists(key)) return key;
  const w = length;
  const h = Math.max(6, Math.round(length * 0.4));
  const g = scene.add.graphics();
  g.fillStyle(colorHex, 1);
  g.lineStyle(1, 0x000000, 0.6);
  g.beginPath();
  g.moveTo(w, h / 2);
  g.lineTo(w * 0.35, 0);
  g.lineTo(w * 0.35, h);
  g.closePath();
  g.fillPath();
  g.strokePath();
  g.generateTexture(key, w, h);
  g.destroy();
  return key;
}

// Cuchilla de Galvarino: apunta hacia la derecha (rotation 0) para girarla hacia afuera.
export function createBladeTexture(scene, key, length) {
  if (scene.textures.exists(key)) return key;
  const w = length;
  const h = Math.max(8, Math.round(length * 0.36));
  const g = scene.add.graphics();
  // Amarra de cuero
  g.fillStyle(0x6b4423, 1);
  g.fillRect(0, h * 0.25, w * 0.28, h * 0.5);
  // Hoja de acero
  g.fillStyle(0xe8edf2, 1);
  g.lineStyle(1, 0x20242a, 0.9);
  g.beginPath();
  g.moveTo(w * 0.28, h * 0.12);
  g.lineTo(w * 0.78, h * 0.12);
  g.lineTo(w, h * 0.5);
  g.lineTo(w * 0.78, h * 0.88);
  g.lineTo(w * 0.28, h * 0.88);
  g.closePath();
  g.fillPath();
  g.strokePath();
  g.generateTexture(key, w, h);
  g.destroy();
  return key;
}
