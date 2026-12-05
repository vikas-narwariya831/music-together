import * as THREE from 'three';

// Fixed "random" numbers, so a theme looks the same every time
export const noise = (i, salt = 0) => {
  const x = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453;
  return x - Math.floor(x);
};

export const mat = (color, extra) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, flatShading: true, ...extra });
export const glowMat = (color, extra) => new THREE.MeshBasicMaterial({ color, ...extra });

export function mesh(geometry, material, x = 0, y = 0, z = 0, parent) {
  const m = new THREE.Mesh(geometry, material);
  m.position.set(x, y, z);
  parent?.add(m);
  return m;
}

export const box = (w, h, d, material, x, y, z, parent) => mesh(new THREE.BoxGeometry(w, h, d), material, x, y, z, parent);
export const ball = (r, material, x, y, z, parent, detail = 16) => mesh(new THREE.SphereGeometry(r, detail, detail), material, x, y, z, parent);
export const tube = (top, bottom, h, material, x, y, z, parent, sides = 12) =>
  mesh(new THREE.CylinderGeometry(top, bottom, h, sides), material, x, y, z, parent);
export const cone = (r, h, material, x, y, z, parent, sides = 8) => mesh(new THREE.ConeGeometry(r, h, sides), material, x, y, z, parent);

export function canvasTexture(width, height, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext('2d'), width, height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/** Soft round halo, for suns, lamps and flames */
export function halo(color, size, opacity = 0.8) {
  const map = canvasTexture(128, 128, (ctx) => {
    const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 64);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.35, 'rgba(255,255,255,0.35)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
  });
  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({ map, color, opacity, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })
  );
  sprite.scale.set(size, size, 1);
  return sprite;
}

/** Keeps a scrolling position inside [-span/2, span/2) */
export const wrap = (x, span) => ((((x + span / 2) % span) + span) % span) - span / 2;
