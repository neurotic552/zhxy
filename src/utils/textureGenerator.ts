import * as THREE from 'three';

/**
 * Procedural Texture Generators for Spider-Verse Style
 */

/**
 * 1. Halftone Dot Pattern (Ben-Day Dots)
 */
export const generateHalftoneTexture = (size = 128, dotSize = 2.5, gap = 8, color = '#000000') => {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, size, size);

  ctx.fillStyle = color;
  for (let x = 0; x < size; x += gap) {
    for (let y = 0; y < size; y += gap) {
      ctx.beginPath();
      ctx.arc(x + gap / 2, y + gap / 2, dotSize, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(1, 1);
  return texture;
};

/**
 * 2. Ink Scratch/Hand-drawn Texture for Planets
 */
export const generateInkTexture = (size = 512, density = 0.4) => {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = '#000000';
  ctx.lineWidth = 1;

  for (let i = 0; i < size * density; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const length = 5 + Math.random() * 20;
    const angle = Math.random() * Math.PI * 2;

    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(angle) * length, y + Math.sin(angle) * length);
    ctx.stroke();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  return texture;
};

/**
 * 3. Comic Background Starfield (Halftone + Glitch)
 */
export const generateComicBgTexture = (size = 512) => {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  // Deep dark base
  ctx.fillStyle = '#0a001a';
  ctx.fillRect(0, 0, size, size);

  // Large halftone grid (very subtle)
  ctx.fillStyle = '#1a0033';
  const gap = 12;
  for (let x = 0; x < size; x += gap) {
    for (let y = 0; y < size; y += gap) {
      ctx.beginPath();
      ctx.arc(x, y, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Glitch scanlines
  ctx.strokeStyle = '#330066';
  ctx.lineWidth = 0.5;
  for (let i = 0; i < size; i += 4) {
    if (Math.random() > 0.3) {
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(size, i);
      ctx.stroke();
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  return texture;
};
