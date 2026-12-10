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
