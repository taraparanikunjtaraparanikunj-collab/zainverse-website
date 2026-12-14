import * as THREE from 'three';

function mulberry32(a) {
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function shade(rgb, amount) {
  const f = 1 + amount;
  return `rgb(${Math.min(255, Math.round(rgb[0] * f))},${Math.min(255, Math.round(rgb[1] * f))},${Math.min(255, Math.round(rgb[2] * f))})`;
}

const SIZE = 32;

function tile(paint, seed = 1) {
  const size = SIZE;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const rand = mulberry32(seed);
  paint(ctx, rand, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestMipmapLinearFilter;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.generateMipmaps = true;
  tex.anisotropy = 4;
  return tex;
}

function grain(ctx, rand, size, base, spread = 0.14, speckle = 0.08) {
  const rgb = hexToRgb(base);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const v = (rand() - 0.5) * spread;
      ctx.fillStyle = shade(rgb, v);
      ctx.fillRect(x, y, 1, 1);
    }
  }
  const count = Math.floor(size * size * speckle);
  for (let i = 0; i < count; i++) {
    ctx.fillStyle = shade(rgb, -0.22 - rand() * 0.2);
    ctx.fillRect(Math.floor(rand() * size), Math.floor(rand() * size), 2, 2);
  }
  const light = Math.floor(size * size * speckle * 0.5);
  for (let i = 0; i < light; i++) {
    ctx.fillStyle = shade(rgb, 0.16 + rand() * 0.14);
    ctx.fillRect(Math.floor(rand() * size), Math.floor(rand() * size), 1, 1);
  }
}

export const textures = {};

export function buildTextures() {
  const grassBase = '#6faf52';
  const dirtBase = '#8a6746';

  textures.grassTop = tile((ctx, rand, size) => {
    grain(ctx, rand, size, grassBase, 0.26, 0.1);
    const rgb = hexToRgb(grassBase);
    for (let i = 0; i < 26; i++) {
      const x = Math.floor(rand() * size);
      const y = Math.floor(rand() * size);
      const w = 2 + Math.floor(rand() * 4);
      ctx.fillStyle = shade(rgb, rand() > 0.5 ? 0.2 : -0.18);
      ctx.fillRect(x, y, w, 2);
    }
  }, 11);

  textures.dirt = tile((ctx, rand, size) => {
    grain(ctx, rand, size, dirtBase, 0.24, 0.12);
    const rgb = hexToRgb(dirtBase);
    for (let i = 0; i < 18; i++) {
      ctx.fillStyle = shade(rgb, -0.28);
      ctx.fillRect(Math.floor(rand() * size), Math.floor(rand() * size), 1 + Math.floor(rand() * 2), 2);
    }
  }, 22);

  textures.grassSide = tile((ctx, rand, size) => {
    grain(ctx, rand, size, dirtBase, 0.24, 0.12);
    const rgb = hexToRgb(grassBase);
    for (let x = 0; x < size; x++) {
      const depth = Math.floor(size * 0.16) + Math.floor(rand() * size * 0.14);
      for (let y = 0; y < depth; y++) {
        ctx.fillStyle = shade(rgb, (rand() - 0.5) * 0.26);
        ctx.fillRect(x, y, 1, 1);
      }
      if (rand() > 0.6) {
        ctx.fillStyle = shade(rgb, -0.2);
        ctx.fillRect(x, depth + Math.floor(rand() * 3), 1, 1);
      }
    }
  }, 33);

  textures.stone = tile((ctx, rand, size) => {
    grain(ctx, rand, size, '#9f9f9f', 0.18, 0.16);
    const rgb = hexToRgb('#9f9f9f');
    for (let i = 0; i < 5; i++) {
      let x = Math.floor(rand() * size);
      let y = Math.floor(rand() * size);
      for (let s = 0; s < size * 0.5; s++) {
        ctx.fillStyle = shade(rgb, -0.26);
        ctx.fillRect(x, y, 1, 1);
        x += rand() > 0.5 ? 1 : 0;
        y += rand() > 0.4 ? 1 : 0;
        if (x >= size || y >= size) break;
      }
    }
  }, 44);

  textures.planks = tile((ctx, rand, size) => {
    const rgb = hexToRgb('#b98a4f');
    const board = size / 4;
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const grainLine = Math.sin(y * 1.7 + Math.floor(x / 3) * 0.6) * 0.045;
        ctx.fillStyle = shade(rgb, (rand() - 0.5) * 0.14 + grainLine);
        ctx.fillRect(x, y, 1, 1);
      }
    }
    ctx.fillStyle = shade(rgb, -0.4);
    for (let b = 0; b < 4; b++) { for (let x = 0; x < size; x++) ctx.fillRect(x, b * board, 1, 1); }
    ctx.fillRect(Math.floor(size * 0.35), 0, 1, board);
    ctx.fillRect(Math.floor(size * 0.68), board, 1, board);
    ctx.fillRect(Math.floor(size * 0.2), board * 2, 1, board);
    ctx.fillRect(Math.floor(size * 0.75), board * 3, 1, board);
  }, 55);

  textures.gold = tile((ctx, rand, size) => {
    grain(ctx, rand, size, '#e9b93c', 0.24, 0.06);
    ctx.fillStyle = '#fff4b6';
    ctx.fillRect(Math.floor(size * 0.18), Math.floor(size * 0.18), 6, 4);
    ctx.fillRect(Math.floor(size * 0.6), Math.floor(size * 0.55), 4, 6);
    ctx.fillStyle = 'rgba(255,240,170,0.5)';
    ctx.fillRect(0, 0, size, 2);
  }, 66);

  textures.water = tile((ctx, rand, size) => {
    const rgb = hexToRgb('#3f83db');
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const wave = Math.sin((x + y * 0.5) * 0.55) * 0.07;
        ctx.fillStyle = shade(rgb, wave + (rand() - 0.5) * 0.08);
        ctx.fillRect(x, y, 1, 1);
      }
    }
    ctx.fillStyle = 'rgba(255,255,255,0.3)';
    ctx.fillRect(4, 8, 12, 1);
    ctx.fillRect(18, 22, 9, 1);
  }, 77);

  textures.leaves = tile((ctx, rand, size) => {
    const rgb = hexToRgb('#4f9140');
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        ctx.fillStyle = shade(rgb, (rand() - 0.5) * 0.6);
        ctx.fillRect(x, y, 1, 1);
      }
    }
    for (let i = 0; i < 34; i++) {
      ctx.fillStyle = 'rgba(24,52,20,0.9)';
      ctx.fillRect(Math.floor(rand() * size), Math.floor(rand() * size), 1 + Math.floor(rand() * 2), 1);
    }
  }, 88);

  return textures;
}
