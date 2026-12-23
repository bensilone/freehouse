import * as THREE from "three";

export interface TexSet {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
}

function canvas(size: number): { c: HTMLCanvasElement; ctx: CanvasRenderingContext2D } {
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D unavailable");
  return { c, ctx };
}

function toTexture(c: HTMLCanvasElement, repeatX = 1, repeatY = 1, srgb = true): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 8;
  tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function hash(x: number, y: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return n - Math.floor(n);
}

function noise(ctx: CanvasRenderingContext2D, size: number, alpha: number, scale = 1): void {
  const img = ctx.getImageData(0, 0, size, size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = (y * size + x) * 4;
      const n = hash(x * scale, y * scale);
      const v = (n - 0.5) * 255 * alpha;
      img.data[i] = Math.max(0, Math.min(255, img.data[i] + v));
      img.data[i + 1] = Math.max(0, Math.min(255, img.data[i + 1] + v));
      img.data[i + 2] = Math.max(0, Math.min(255, img.data[i + 2] + v));
    }
  }
  ctx.putImageData(img, 0, 0);
}

function grayFrom(src: HTMLCanvasElement): HTMLCanvasElement {
  const { c, ctx } = canvas(src.width);
  ctx.drawImage(src, 0, 0);
  const img = ctx.getImageData(0, 0, src.width, src.height);
  for (let i = 0; i < img.data.length; i += 4) {
    const g = img.data[i] * 0.3 + img.data[i + 1] * 0.5 + img.data[i + 2] * 0.2;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = g;
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

function pack(albedo: HTMLCanvasElement, roughBias: number, repeat = 1): TexSet {
  const bump = grayFrom(albedo);
  const { c: rough, ctx } = canvas(albedo.width);
  ctx.drawImage(bump, 0, 0);
  const img = ctx.getImageData(0, 0, albedo.width, albedo.height);
  for (let i = 0; i < img.data.length; i += 4) {
    const g = Math.max(0, Math.min(255, img.data[i] * 0.55 + roughBias));
    img.data[i] = img.data[i + 1] = img.data[i + 2] = g;
  }
  ctx.putImageData(img, 0, 0);
  return {
    map: toTexture(albedo, repeat, repeat, true),
    bumpMap: toTexture(bump, repeat, repeat, false),
    roughnessMap: toTexture(rough, repeat, repeat, false),
  };
}

export function stuccoTexture(): TexSet {
  const { c, ctx } = canvas(256);
  ctx.fillStyle = "#d9cfc0";
  ctx.fillRect(0, 0, 256, 256);
  noise(ctx, 256, 0.18, 1.7);
  ctx.strokeStyle = "rgba(120,108,92,0.18)";
  for (let y = 18; y < 256; y += 36) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(256, y + 2);
    ctx.stroke();
  }
  return pack(c, 150, 3);
}

export function drywallTexture(): TexSet {
  const { c, ctx } = canvas(256);
  ctx.fillStyle = "#efe8dc";
  ctx.fillRect(0, 0, 256, 256);
  noise(ctx, 256, 0.08, 2.2);
  return pack(c, 180, 2);
}

export function woodTexture(): TexSet {
  const { c, ctx } = canvas(512);
  for (let y = 0; y < 512; y += 42) {
    const tone = 150 + Math.floor(hash(2, y) * 40);
    ctx.fillStyle = `rgb(${tone + 40},${tone + 8},${tone - 40})`;
    ctx.fillRect(0, y, 512, 40);
    ctx.fillStyle = "rgba(70,42,22,0.35)";
    ctx.fillRect(0, y + 40, 512, 2);
    ctx.strokeStyle = "rgba(90,55,28,0.18)";
    for (let i = 0; i < 8; i++) {
      ctx.beginPath();
      const yy = y + 6 + i * 4;
      ctx.moveTo(0, yy);
      ctx.bezierCurveTo(120, yy + 2, 280, yy - 2, 512, yy + 1);
      ctx.stroke();
    }
    const seam = Math.floor(hash(y, 9) * 400);
    ctx.fillStyle = "rgba(60,36,18,0.28)";
    ctx.fillRect(seam, y, 2, 40);
  }
  noise(ctx, 512, 0.06, 1.4);
  return pack(c, 110, 4);
}

export function tileTexture(): TexSet {
  const { c, ctx } = canvas(256);
  ctx.fillStyle = "#cfc8bc";
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = "#b7b0a4";
  ctx.lineWidth = 3;
  for (let i = 0; i <= 256; i += 64) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 256);
    ctx.moveTo(0, i);
    ctx.lineTo(256, i);
    ctx.stroke();
  }
  noise(ctx, 256, 0.05, 2);
  return pack(c, 90, 3);
}

export function paverTexture(): TexSet {
  const { c, ctx } = canvas(256);
  ctx.fillStyle = "#c4b39a";
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 32) {
    for (let x = 0; x < 256; x += 48) {
      const ox = (y / 32) % 2 === 0 ? 0 : 24;
      const shade = 170 + Math.floor(hash(x, y) * 30);
      ctx.fillStyle = `rgb(${shade + 20},${shade + 4},${shade - 24})`;
      ctx.fillRect(x + ox + 1, y + 1, 46, 30);
    }
  }
  noise(ctx, 256, 0.1, 1.8);
  return pack(c, 140, 5);
}

export function epoxyTexture(): TexSet {
  const { c, ctx } = canvas(256);
  ctx.fillStyle = "#9ea3a6";
  ctx.fillRect(0, 0, 256, 256);
  noise(ctx, 256, 0.12, 2.4);
  ctx.fillStyle = "rgba(255,255,255,0.08)";
  for (let i = 0; i < 40; i++) {
    ctx.beginPath();
    ctx.arc(hash(i, 3) * 256, hash(i, 7) * 256, 1 + hash(i, 11) * 2, 0, Math.PI * 2);
    ctx.fill();
  }
  return pack(c, 70, 3);
}

export function grassTexture(): TexSet {
  const { c, ctx } = canvas(256);
  ctx.fillStyle = "#5f7d4e";
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1800; i++) {
    const x = hash(i, 1) * 256;
    const y = hash(i, 2) * 256;
    ctx.strokeStyle = hash(i, 3) > 0.5 ? "#6f9158" : "#4e6a40";
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 1, y - 3 - hash(i, 4) * 3);
    ctx.stroke();
  }
  return pack(c, 200, 18);
}

export function gravelTexture(): TexSet {
  const { c, ctx } = canvas(256);
  ctx.fillStyle = "#8d8680";
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 700; i++) {
    const g = 110 + Math.floor(hash(i, 5) * 70);
    ctx.fillStyle = `rgb(${g},${g - 4},${g - 10})`;
    ctx.beginPath();
    ctx.arc(hash(i, 8) * 256, hash(i, 9) * 256, 1.2 + hash(i, 10) * 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
  return pack(c, 160, 8);
}

export function concreteTexture(): TexSet {
  const { c, ctx } = canvas(256);
  ctx.fillStyle = "#b7b3ab";
  ctx.fillRect(0, 0, 256, 256);
  noise(ctx, 256, 0.1, 1.6);
  return pack(c, 150, 4);
}

export function solarTexture(): TexSet {
  const { c, ctx } = canvas(256);
  ctx.fillStyle = "#1b3f78";
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = "#9eb6d4";
  ctx.lineWidth = 2;
  for (let i = 0; i <= 256; i += 32) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 256);
    ctx.moveTo(0, i);
    ctx.lineTo(256, i);
    ctx.stroke();
  }
  ctx.fillStyle = "rgba(180,210,255,0.12)";
  ctx.fillRect(0, 0, 256, 256);
  return pack(c, 40, 1);
}

export function waterNormalTexture(): THREE.CanvasTexture {
  const { c, ctx } = canvas(256);
  const img = ctx.createImageData(256, 256);
  for (let y = 0; y < 256; y++) {
    for (let x = 0; x < 256; x++) {
      const i = (y * 256 + x) * 4;
      const nx = Math.sin(x * 0.18) * 0.5 + Math.sin((x + y) * 0.07) * 0.5;
      const ny = Math.cos(y * 0.16) * 0.5 + Math.cos((x - y) * 0.09) * 0.5;
      img.data[i] = 128 + nx * 70;
      img.data[i + 1] = 128 + ny * 70;
      img.data[i + 2] = 255;
      img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return toTexture(c, 6, 4, false);
}

export function applyMaps<T extends THREE.MeshStandardMaterial>(
  mat: T,
  set: TexSet,
  bumpScale = 0.04,
): T {
  mat.map = set.map;
  mat.bumpMap = set.bumpMap;
  mat.bumpScale = bumpScale;
  mat.roughnessMap = set.roughnessMap;
  mat.needsUpdate = true;
  return mat;
}
