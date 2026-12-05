import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { canvasTexture, mat, mesh, noise } from './kit';

/* Trees, grass and clouds drawn from cut-out textures, which look far less solid than plain shapes */

function leafTexture(hue) {
  return canvasTexture(256, 256, (ctx) => {
    for (let i = 0; i < 420; i++) {
      const a = noise(i, 1) * Math.PI * 2;
      const r = Math.sqrt(noise(i, 2)) * 112;
      ctx.fillStyle = `hsl(${hue + noise(i, 3) * 26} ${45 + noise(i, 4) * 25}% ${17 + noise(i, 5) * 28}%)`;
      ctx.beginPath();
      ctx.ellipse(128 + Math.cos(a) * r, 128 + Math.sin(a) * r, 13, 6, noise(i, 6) * 3.14, 0, Math.PI * 2);
      ctx.fill();
    }
  });
}

/** Many leaf cards scattered through a rounded crown */
function crownGeometry(seed) {
  const cards = [];
  for (let i = 0; i < 38; i++) {
    const a = noise(i, seed) * Math.PI * 2;
    const up = noise(i, seed + 1) * 2 - 1;
    const out = Math.cbrt(noise(i, seed + 2));
    const flat = Math.sqrt(1 - up * up);
    const at = new THREE.Vector3(Math.cos(a) * flat * 2.1 * out, 4.1 + up * 1.5 * out, Math.sin(a) * flat * 2.1 * out);
    const card = new THREE.PlaneGeometry(1.9, 1.9);
    card.rotateX((noise(i, seed + 3) - 0.5) * 1.8);
    card.rotateY(noise(i, seed + 4) * Math.PI * 2);
    card.translate(at.x, at.y, at.z);
    // light the crown as one rounded mass
    const normal = at.clone().sub(new THREE.Vector3(0, 3.6, 0)).normalize();
    const normals = card.attributes.normal;
    for (let n = 0; n < normals.count; n++) normals.setXYZ(n, normal.x, normal.y, normal.z);
    cards.push(card);
  }
  const merged = mergeGeometries(cards);
  cards.forEach((card) => card.dispose());
  return merged;
}

export function treeMaker() {
  const crowns = [3, 11, 23].map(crownGeometry);
  const leaves = [78, 92, 66].map(
    (hue) => new THREE.MeshStandardMaterial({ map: leafTexture(hue), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.9 })
  );
  const trunk = new THREE.CylinderGeometry(0.16, 0.34, 3.4, 9);
  const bark = mat('#4d3524', { flatShading: false });
  return (i) => {
    const tree = new THREE.Group();
    mesh(trunk, bark, 0, 1.7, 0, tree);
    mesh(crowns[i % 3], leaves[(i * 2) % 3], 0, 0, 0, tree);
    tree.rotation.y = noise(i, 12) * 6.28;
    tree.scale.setScalar(0.85 + noise(i, 9) * 0.65);
    return tree;
  };
}

/** Roadside grass. Move `grass.position.z` by up to one `period` to scroll it for ever */
export function grassVerge(scene, night, period) {
  const map = canvasTexture(128, 128, (ctx) => {
    for (let i = 0; i < 90; i++) {
      const x = 14 + noise(i, 1) * 100;
      ctx.strokeStyle = `hsl(${68 + noise(i, 2) * 30} 48% ${24 + noise(i, 3) * 28}%)`;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(x, 128);
      ctx.quadraticCurveTo(x, 80, x + (noise(i, 4) - 0.5) * 50, 20 + noise(i, 5) * 70);
      ctx.stroke();
    }
  });
  const blade = new THREE.PlaneGeometry(0.9, 0.65);
  blade.translate(0, 0.32, 0);
  const cross = mergeGeometries([blade, blade.clone().rotateY(Math.PI / 2)]);
  const material = new THREE.MeshStandardMaterial({ map, alphaTest: 0.4, side: THREE.DoubleSide, color: night ? '#8d9a80' : '#ffffff' });
  const perPeriod = 260;
  const repeats = 10;
  const grass = new THREE.InstancedMesh(cross, material, perPeriod * repeats);
  const dummy = new THREE.Object3D();
  for (let r = 0; r < repeats; r++) {
    for (let i = 0; i < perPeriod; i++) {
      const side = i % 2 ? 1 : -1;
      dummy.position.set(side * (6.2 + noise(i, 7) ** 2 * 11), 0, -200 + r * period + noise(i, 8) * period);
      dummy.rotation.y = noise(i, 9) * 3.14;
      dummy.scale.setScalar(0.6 + noise(i, 10) * 0.9);
      dummy.updateMatrix();
      grass.setMatrixAt(r * perPeriod + i, dummy.matrix);
    }
  }
  grass.frustumCulled = false;
  scene.add(grass);
  return grass;
}

export function clouds(scene, night) {
  const map = canvasTexture(256, 128, (ctx) => {
    for (let i = 0; i < 38; i++) {
      const x = 40 + noise(i, 1) * 176;
      const y = 55 + noise(i, 2) * 35 - Math.sin(((x - 40) / 176) * Math.PI) * 18;
      const r = 16 + noise(i, 3) * 24;
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, 'rgba(255,255,255,0.55)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
  });
  const material = new THREE.SpriteMaterial({ map, color: night ? '#56648c' : '#ffffff', transparent: true, depthWrite: false, fog: false });
  const list = Array.from({ length: 16 }, (_, i) => {
    const cloud = new THREE.Sprite(material);
    const size = 28 + noise(i, 4) * 34;
    cloud.scale.set(size, size * 0.42, 1);
    cloud.position.set(-170 + i * 22, 20 + noise(i, 5) * 30, (i % 4 === 3 ? 1 : -1) * (155 + noise(i, 6) * 10));
    scene.add(cloud);
    return cloud;
  });
  return (time) => list.forEach((cloud, i) => { cloud.position.x = ((((-170 + i * 22 + time * 0.8) + 180) % 360) + 360) % 360 - 180; });
}
