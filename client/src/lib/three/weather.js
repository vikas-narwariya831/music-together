import * as THREE from 'three';
import { canvasTexture, noise, wrap } from './kit';

/* [count, movement, speed, size, sprite colour or glyph] */
const KINDS = {
  snow: [900, 'fall', 1.6, 0.22, '#ffffff'],
  petals: [220, 'fall', 1.3, 0.5, ['❀', '#ffc4d8']],
  leaves: [180, 'fall', 1.5, 0.65, ['🍂', '#ffffff']],
  confetti: [500, 'fall', 2.6, 0.28, 'rainbow'],
  hearts: [150, 'rise', 1.2, 0.7, ['♥', '#ff6f91']],
  notes: [130, 'rise', 1.4, 0.8, ['♪', '#ffffff']],
  bubbles: [180, 'rise', 1.1, 0.55, ['○', '#d8fbff']],
  embers: [300, 'rise', 2, 0.18, '#ff9a3c'],
  lanterns: [60, 'rise', 0.6, 1.3, ['🏮', '#ffffff']],
  fireflies: [160, 'drift', 1, 0.35, '#e8ff7a'],
  dust: [260, 'drift', 0.5, 0.12, '#ffffff'],
};

const WIDTH = 44;
const HEIGHT = 20;
const DEPTH = 30;
const spot = (i) => [(noise(i, 1) - 0.5) * WIDTH, noise(i, 2) * HEIGHT, 9 - noise(i, 3) * DEPTH];

function sprite(look) {
  return canvasTexture(64, 64, (ctx) => {
    if (Array.isArray(look)) {
      ctx.fillStyle = look[1];
      ctx.font = '54px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(look[0], 32, 34);
      return;
    }
    const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 32);
    g.addColorStop(0, '#fff');
    g.addColorStop(0.45, '#fff');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
  });
}

function rain(scene) {
  const count = 1400;
  const positions = new Float32Array(count * 6);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const lines = new THREE.LineSegments(geometry, new THREE.LineBasicMaterial({ color: '#bcd2ff', transparent: true, opacity: 0.55 }));
  lines.frustumCulled = false;
  scene.add(lines);
  return (time) => {
    for (let i = 0; i < count; i++) {
      const [x, y, z] = spot(i);
      const top = (((y - time * (16 + noise(i, 4) * 7)) % HEIGHT) + HEIGHT) % HEIGHT;
      positions.set([x, top, z, x + 0.12, top + 0.7, z], i * 6);
    }
    geometry.attributes.position.needsUpdate = true;
  };
}

/** Rain, snow, petals and friends */
export function weather(scene, kind) {
  if (kind === 'rain') return rain(scene);
  if (!KINDS[kind]) return null;
  const [count, move, speed, size, look] = KINDS[kind];
  const positions = new Float32Array(count * 3);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const coloured = look === 'rainbow';
  if (coloured) {
    const colours = new Float32Array(count * 3);
    const c = new THREE.Color();
    for (let i = 0; i < count; i++) c.setHSL(noise(i, 6), 0.9, 0.6).toArray(colours, i * 3);
    geometry.setAttribute('color', new THREE.BufferAttribute(colours, 3));
  }
  const material = new THREE.PointsMaterial({
    size,
    map: coloured ? null : sprite(look),
    color: typeof look === 'string' && !coloured ? look : '#ffffff',
    vertexColors: coloured,
    transparent: true,
    depthWrite: false,
  });
  const points = new THREE.Points(geometry, material);
  points.frustumCulled = false;
  scene.add(points);
  return (time) => {
    for (let i = 0; i < count; i++) {
      const [x, y, z] = spot(i);
      const pace = speed * (0.6 + noise(i, 4) * 0.8);
      const sway = Math.sin(time * 0.8 + i) * 0.5;
      let height = y;
      if (move === 'fall') height = (((y - time * pace) % HEIGHT) + HEIGHT) % HEIGHT;
      else if (move === 'rise') height = (y + time * pace) % HEIGHT;
      else height = y * 0.6 + Math.sin(time * pace + i * 2) * 0.8;
      positions.set([wrap(x + sway, WIDTH), height, z], i * 3);
    }
    geometry.attributes.position.needsUpdate = true;
  };
}
