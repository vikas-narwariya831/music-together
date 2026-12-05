import * as THREE from 'three';
import { ball, box, canvasTexture, cone, glowMat, halo, mat, mesh, noise, tube, wrap } from './kit';

/*
 * Each land adds scenery to `scene` and may return update(time, travel).
 * `time` always runs; `travel` only advances while music plays.
 */

function ground(scene, color, y = 0) {
  const plane = mesh(new THREE.PlaneGeometry(260, 160), mat(color), 0, y, -30, scene);
  plane.rotation.x = -Math.PI / 2;
  return plane;
}

function tree(parent, x, z, size, leaf) {
  const group = new THREE.Group();
  tube(0.16, 0.24, 1.4, mat('#4a2f1d'), 0, 0.7, 0, group, 6);
  cone(1.2, 2.2, mat(leaf), 0, 2.2, 0, group, 7);
  cone(0.9, 1.8, mat(leaf), 0, 3.3, 0, group, 7);
  group.position.set(x, 0, z);
  group.scale.setScalar(size);
  parent.add(group);
  return group;
}

function city(scene) {
  ground(scene, '#0b0d18');
  const windows = canvasTexture(64, 128, (ctx) => {
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, 64, 128);
    for (let i = 0; i < 40; i++) {
      if (noise(i, 3) < 0.55) continue;
      ctx.fillStyle = noise(i, 4) > 0.8 ? '#9fd8ff' : '#ffd480';
      ctx.fillRect(6 + (i % 4) * 15, 6 + Math.floor(i / 4) * 12, 7, 7);
    }
  });
  for (let i = 0; i < 70; i++) {
    const row = i % 3;
    const w = 2 + noise(i, 1) * 2;
    const h = 3 + noise(i, 2) * 7 + row * 2;
    const material = mat(row ? '#141a33' : '#1d2444', { emissive: '#ffffff', emissiveMap: windows, emissiveIntensity: 0.9 });
    box(w, h, w, material, -48 + (i % 24) * 4.2 + noise(i, 5) * 2, h / 2, -12 - row * 8 - noise(i, 6) * 3, scene);
  }
}

function hills(scene) {
  ground(scene, '#1f3d2e');
  for (let i = 0; i < 22; i++) {
    const hill = ball(1, mat(i % 2 ? '#2f5a40' : '#244a36'), -50 + noise(i, 1) * 100, 0, -10 - noise(i, 2) * 40, scene, 12);
    hill.scale.set(6 + noise(i, 3) * 9, 2 + noise(i, 4) * 7, 5 + noise(i, 5) * 5);
  }
  for (let i = 0; i < 30; i++) tree(scene, -30 + noise(i, 6) * 60, -4 - noise(i, 7) * 6, 0.4 + noise(i, 8) * 0.4, '#1d4a2c');
}

function mountains(scene) {
  ground(scene, '#8fa3c4');
  for (let i = 0; i < 22; i++) {
    const h = 8 + noise(i, 1) * 10;
    const r = 7 + noise(i, 2) * 5;
    const x = -70 + i * 6.5 + noise(i, 3) * 4;
    const z = -38 - (i % 3) * 11;
    cone(r, h, mat(i % 2 ? '#4a5f88' : '#394c73'), x, h / 2, z, scene, 9);
    cone(r * 0.4, h * 0.4, mat('#f1f6ff'), x, h * 0.8 + 0.05, z, scene, 9);
  }
  // a frozen lake with snowy pines around it
  const lake = mesh(new THREE.CircleGeometry(9, 48), mat('#5f86b5', { roughness: 0.08, metalness: 0.7 }), 0, 0.02, -4, scene);
  lake.rotation.x = -Math.PI / 2;
  lake.scale.set(1.5, 0.8, 1);
  for (let i = 0; i < 70; i++) {
    const x = -34 + noise(i, 4) * 68;
    const z = 1 - noise(i, 5) * 26;
    if (Math.abs(x) < 15 && z > -13) continue; // keep the lake clear
    const pine = tree(scene, x, z, 0.6 + noise(i, 6) * 0.8, '#2d4f52');
    cone(0.55, 0.9, mat('#eef4ff'), 0, 3.9, 0, pine, 7);
  }
}

function forest(scene) {
  ground(scene, '#14261b');
  for (let i = 0; i < 170; i++) {
    const x = -45 + noise(i, 1) * 90;
    const z = 2 - noise(i, 2) * 34;
    if (Math.abs(x) < 7 && z > -6) continue; // a clearing in the middle
    tree(scene, x, z, 0.8 + noise(i, 3) * 1.1, ['#1c4a2d', '#27603a', '#163d27'][i % 3]);
  }
}

const DUNE = 40; // the dunes repeat every 40 units, so they can scroll for ever
const duneHeight = (x, z) => {
  const k = (Math.PI * 2) / DUNE;
  const rise = Math.min(1, Math.max(0, (-z - 3) / 12)); // flat where the camels walk
  return rise * (2.2 + Math.sin(x * k + z * 0.18) * 2 + Math.sin(x * k * 2 - z * 0.3));
};

function desert(scene) {
  const geometry = new THREE.PlaneGeometry(240, 90, 240, 60);
  geometry.rotateX(-Math.PI / 2);
  geometry.translate(0, 0, -30);
  const points = geometry.attributes.position;
  for (let i = 0; i < points.count; i++) points.setY(i, duneHeight(points.getX(i), points.getZ(i)));
  geometry.computeVertexNormals();
  const sand = mesh(geometry, mat('#c9713f', { flatShading: false }), 0, 0, 0, scene);
  return (time, travel) => { sand.position.x = -((travel * 1.2) % DUNE); };
}

function sea(scene) {
  const geometry = new THREE.PlaneGeometry(220, 120, 90, 60);
  geometry.rotateX(-Math.PI / 2);
  geometry.translate(0, 0, -40);
  mesh(geometry, mat('#15547a', { roughness: 0.25, metalness: 0.4 }), 0, 0, 0, scene);
  const points = geometry.attributes.position;
  return (time) => {
    for (let i = 0; i < points.count; i++) {
      const x = points.getX(i);
      const z = points.getZ(i);
      points.setY(i, Math.sin(x * 0.5 + time * 1.4) * 0.22 + Math.sin(z * 0.8 + time) * 0.25);
    }
    points.needsUpdate = true;
  };
}

function temple(scene) {
  ground(scene, '#5a3320');
  const stone = mat('#b5622f');
  const gold = mat('#ffcf4d', { metalness: 0.7, roughness: 0.3, emissive: '#5a3a00' });
  const profile = [[2.6, 0], [2.5, 1.5], [2.1, 3.4], [1.5, 5], [0.8, 6.2], [0.3, 6.8], [0, 7]].map(([x, y]) => new THREE.Vector2(x, y));
  [[0, -9, 1.2], [-13, -14, 0.9], [13, -14, 0.9]].forEach(([x, z, size]) => {
    const t = new THREE.Group();
    box(7, 2.4, 5, mat('#8f4a26'), 0, 1.2, 0, t);
    mesh(new THREE.LatheGeometry(profile, 12), stone, 0, 2.4, 0, t);
    ball(0.5, gold, 0, 9.6, 0, t);
    tube(0.06, 0.06, 2, gold, 0, 10.8, 0, t);
    box(1.4, 0.8, 0.05, mat('#e8421c'), 0.75, 11.4, 0, t);
    box(1.4, 2, 0.2, glowMat('#ffb347'), 0, 1.1, 2.55, t);
    t.position.set(x, 0, z);
    t.scale.setScalar(size);
    scene.add(t);
  });
  for (let i = 0; i < 4; i++) box(16 - i * 1.5, 0.3, 1, mat('#a85a30'), 0, 0.15 + i * 0.3, -3 - i, scene);
}

function stage(scene) {
  ground(scene, '#0a0710');
  const tiles = [];
  for (let i = 0; i < 90; i++) {
    const tile = box(1.9, 0.1, 1.9, glowMat('#222'), -14 + (i % 15) * 2, 0.06, 2 - Math.floor(i / 15) * 2, scene);
    tiles.push(tile);
  }
  const beams = [];
  for (let i = 0; i < 6; i++) {
    const geometry = new THREE.ConeGeometry(2.2, 14, 20, 1, true);
    geometry.translate(0, -7, 0); // swing from the tip
    const material = glowMat(new THREE.Color().setHSL(i / 6, 1, 0.6), { transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending });
    beams.push(mesh(geometry, material, -12.5 + i * 5, 13, -8, scene));
  }
  for (let i = 0; i < 70; i++) ball(0.35 + noise(i, 1) * 0.2, mat('#05030a'), -15 + noise(i, 2) * 30, 0.2 + noise(i, 3) * 0.4, 4 + noise(i, 4) * 2, scene, 8);
  return (time) => {
    beams.forEach((b, i) => { b.rotation.z = Math.sin(time * 0.9 + i) * 0.55; });
    const step = Math.floor(time * 2);
    tiles.forEach((tile, i) => tile.material.color.setHSL(noise(i, step % 8), 0.9, noise(i + step, 2) > 0.6 ? 0.5 : 0.1));
  };
}

function space(scene) {
  const planet = ball(7, mat('#6a4fc4', { flatShading: false }), -13, 2, -22, scene, 40);
  const ring = mesh(new THREE.RingGeometry(9, 13, 60), glowMat('#cbb6ff', { transparent: true, opacity: 0.35, side: THREE.DoubleSide }), -13, 2, -22, scene);
  ring.rotation.set(-1.2, 0.3, 0);
  ball(1.4, mat('#d98a55'), 12, 9, -18, scene);
  const rocks = Array.from({ length: 40 }, (_, i) =>
    mesh(new THREE.DodecahedronGeometry(0.2 + noise(i, 1) * 0.6), mat('#6d6688'), -25 + noise(i, 2) * 50, noise(i, 3) * 12, -4 - noise(i, 4) * 25, scene)
  );
  return (time) => {
    planet.rotation.y = time * 0.05;
    rocks.forEach((rock, i) => {
      rock.rotation.x = time * 0.3 + i;
      rock.rotation.y = time * 0.2;
    });
  };
}

function road(scene) {
  ground(scene, '#3f6b38', -0.02);
  box(240, 0.05, 6.5, mat('#34343c'), 0, 0.03, 0.5, scene);
  const lanes = Array.from({ length: 30 }, (_, i) => box(2, 0.02, 0.2, glowMat('#f4f1e8'), i * 4, 0.07, 2.4, scene));
  const scrolling = [];
  for (let i = 0; i < 36; i++) scrolling.push([tree(scene, 0, -5 - noise(i, 1) * 9, 0.7 + noise(i, 2) * 0.8, '#2f6b34'), i * 3.4, 120]);
  for (let i = 0; i < 12; i++) {
    const pole = new THREE.Group();
    tube(0.08, 0.1, 5, mat('#8d8d96'), 0, 2.5, 0, pole);
    box(0.9, 0.15, 0.3, glowMat('#ffe7a8'), 0.4, 5, 0, pole);
    pole.position.z = -3.4;
    scene.add(pole);
    scrolling.push([pole, i * 10, 120]);
  }
  for (let i = 0; i < 14; i++) {
    const hill = ball(1, mat('#2c4f3c'), -50 + i * 8, 0, -30 - noise(i, 3) * 12, scene, 10);
    hill.scale.set(8, 3 + noise(i, 4) * 6, 5);
  }
  return (time, travel) => {
    lanes.forEach((lane, i) => { lane.position.x = wrap(i * 4 - travel * 12, 120); });
    scrolling.forEach(([object, start, span]) => { object.position.x = wrap(start - travel * 7, span); });
  };
}

function open(scene) {
  // Nothing to stand on: rings of light drifting past
  const rings = Array.from({ length: 14 }, (_, i) =>
    mesh(new THREE.TorusGeometry(9, 0.05, 8, 80), glowMat('#6fb6ff', { transparent: true, opacity: 0.35 }), 0, 4, -i * 5, scene)
  );
  scene.add(halo('#7fa8ff', 30, 0.35));
  return (time) => rings.forEach((ring, i) => { ring.position.z = 8 - ((i * 5 - time * 6 + 7000) % 70); });
}

export const LANDS = { city, hills, mountains, forest, desert, sea, temple, stage, space, road, none: open };
