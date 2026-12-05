import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { canvasTexture, halo, mat, mesh, noise, wrap } from './kit';
import { bike, car, truck } from './vehicles';
import { clouds, grassVerge, treeMaker } from './nature';

/*
 * A two-lane Indian highway seen from just behind your truck.
 * Traffic keeps left: your truck is in the left lane, others come at you on the right.
 */

const SPEED = 14; // your truck
const ONCOMING = 11; // traffic keeps moving even while you are parked
const LENGTH = 240; // everything loops over this stretch
const along = (z) => wrap(z, LENGTH) - 60; // -180 (far ahead) to 60 (behind the camera)

function speckle(base, dots, repeatX, repeatY) {
  const map = canvasTexture(256, 256, (ctx) => {
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 2600; i++) {
      ctx.fillStyle = dots[i % dots.length];
      ctx.fillRect(noise(i, 1) * 256, noise(i, 2) * 256, 1 + noise(i, 3) * 2.5, 1 + noise(i, 4) * 2.5);
    }
  });
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(repeatX, repeatY);
  return map;
}

function strip(scene, width, y, x, map, extra) {
  const plane = mesh(new THREE.PlaneGeometry(width, 420), new THREE.MeshStandardMaterial({ map, roughness: 0.95, ...extra }), x, y, -80, scene);
  plane.rotation.x = -Math.PI / 2;
  plane.receiveShadow = true;
  return plane;
}

function roadside(scene, night) {
  const moving = []; // [object, position along the road]
  const add = (object, x, z) => {
    object.position.x = x;
    scene.add(object);
    moving.push([object, z]);
  };
  const tree = treeMaker();
  for (let i = 0; i < 64; i++) {
    const side = i % 2 ? 1 : -1;
    add(tree(i), side * (8.5 + noise(i, 1) * 9), i * 3.75 + noise(i, 2) * 3);
  }
  for (let i = 0; i < 8; i++) {
    const pole = new THREE.Group();
    mesh(new THREE.CylinderGeometry(0.11, 0.16, 7, 8), mat('#77716a'), 0, 3.5, 0, pole);
    mesh(new THREE.BoxGeometry(1.4, 0.1, 0.1), mat('#55504a'), 0, 6.6, 0, pole);
    if (night) {
      const glow = halo('#ffcf7a', 2.2, 0.8);
      glow.position.set(0.7, 6.4, 0);
      pole.add(glow);
    }
    add(pole, -6.8, i * 30);
  }
  for (let i = 0; i < 4; i++) {
    const stone = new THREE.Group();
    mesh(new THREE.BoxGeometry(0.6, 0.7, 0.25), mat('#eeeae0'), 0, 0.35, 0, stone);
    const top = mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.25, 16, 1, false, -Math.PI / 2, Math.PI), mat('#e8b100'), 0, 0.7, 0, stone);
    top.rotation.x = -Math.PI / 2;
    add(stone, 5.9, i * 60 + 12);
  }
  [['शर्मा ढाबा', 'चाय • पराठा • लस्सी', '#a3231c', -9], ['दिल्ली 214 km', 'जयपुर 58 km', '#0f5a36', 9]].forEach(([title, small, colour, x], i) => {
    const board = new THREE.Group();
    const face = canvasTexture(512, 256, (ctx) => {
      ctx.fillStyle = colour;
      ctx.fillRect(0, 0, 512, 256);
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 10;
      ctx.strokeRect(12, 12, 488, 232);
      ctx.fillStyle = '#fff';
      ctx.textAlign = 'center';
      ctx.font = '800 72px sans-serif';
      ctx.fillText(title, 256, 115, 460);
      ctx.font = '700 44px sans-serif';
      ctx.fillText(small, 256, 195, 460);
    });
    mesh(new THREE.PlaneGeometry(4.6, 2.3), new THREE.MeshStandardMaterial({ map: face, roughness: 0.6 }), 0, 3.4, 0, board);
    [-1.8, 1.8].forEach((px) => mesh(new THREE.CylinderGeometry(0.09, 0.09, 2.4, 8), mat('#666'), px, 1.2, -0.05, board));
    add(board, x, i * 120 + 30);
  });
  return (travel) => moving.forEach(([object, z]) => { object.position.z = along(z + travel * SPEED); });
}

export function highway(scene, theme, renderer) {
  const night = theme.orb !== 'sun';
  const wet = theme.particles === 'rain';

  // Soft studio reflections make paint, chrome and glass look solid
  const generator = new THREE.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  scene.environment = generator.fromScene(room, 0.04).texture;
  scene.environmentIntensity = night ? 0.18 : 0.6;
  room.dispose();
  generator.dispose();
  scene.fog = new THREE.Fog(theme.sky[2], 45, 170);

  const asphalt = speckle('#2e2f33', ['#3c3d42', '#242428', '#4a4a50'], 2, 84);
  strip(scene, 260, -0.03, 0, speckle(night ? '#26351c' : '#56702f', ['#6d8a3a', '#46602a', '#8a8a45'], 52, 84));
  strip(scene, 12.4, -0.01, 0, speckle('#9a7b55', ['#b39469', '#7c6143'], 3, 96));
  strip(scene, 9.4, 0.01, 0, asphalt, wet ? { roughness: 0.18, metalness: 0.55 } : undefined);

  const white = new THREE.MeshStandardMaterial({ color: '#e9e6dc', roughness: 0.6 });
  const yellow = new THREE.MeshStandardMaterial({ color: '#e5b21f', roughness: 0.6 });
  [-4.35, 4.35].forEach((x) => mesh(new THREE.BoxGeometry(0.16, 0.01, 420), white, x, 0.02, -80, scene));
  const dashes = Array.from({ length: 40 }, () => mesh(new THREE.BoxGeometry(0.18, 0.012, 3), yellow, 0, 0.025, 0, scene));

  [[-168, 17, 0.55], [-163, 9, 0.3], [168, 13, 0.5]].forEach(([z, tall, haze], layer) => {
    const shape = new THREE.Shape();
    shape.moveTo(-170, -2);
    for (let i = 0; i <= 90; i++) {
      const peak = Math.sin(i * 0.23 + layer * 2) * 0.3 + Math.sin(i * 0.61 + layer) * 0.18 + noise(i, layer + 2) * 0.12;
      shape.lineTo(-170 + i * (340 / 90), tall * (0.62 + peak));
    }
    shape.lineTo(170, -2);
    const colour = new THREE.Color(night ? '#111a26' : '#4f6f78').lerp(new THREE.Color(theme.sky[2]), haze);
    mesh(new THREE.ShapeGeometry(shape), new THREE.MeshBasicMaterial({ color: colour, fog: false, side: THREE.DoubleSide }), 0, 0, z, scene);
  });
  const moveRoadside = roadside(scene, night);
  const VERGE = 24;
  const grass = grassVerge(scene, night, VERGE);
  const drift = clouds(scene, night);
  const smoke = Array.from({ length: 6 }, () => {
    const puff = halo('#8d8d95', 1, 0);
    puff.material.blending = THREE.NormalBlending;
    scene.add(puff);
    return puff;
  });

  const mine = truck('#b3201f', night, true);
  mine.group.position.set(-2.3, 0, 0);
  scene.add(mine.group);

  // [vehicle, lane position, starting point]
  const traffic = [
    [car('#c9ccd1', night), 2.2, 20], [bike('#b3201f', night), 3.2, 48], [truck('#1d4e89', night), 2.35, 80],
    [bike('#1b1b1f', night), 1.5, 112], [car('#a8231c', night), 2.3, 135], [bike('#14532d', night), 3.1, 160], [car('#1f3b73', night), 2.2, 185],
  ];
  traffic.forEach(([vehicle, x]) => {
    vehicle.group.rotation.y = Math.PI; // facing you
    vehicle.group.position.x = x;
    scene.add(vehicle.group);
  });

  if (night) {
    const beam = new THREE.SpotLight('#ffe9b0', 600, 60, 0.5, 0.6);
    beam.position.set(-2.3, 1.7, -4);
    beam.target.position.set(-2, 0, -22);
    scene.add(beam, beam.target);
  }

  scene.traverse((object) => {
    if (object.isMesh && !object.isInstancedMesh && !['PlaneGeometry', 'ShapeGeometry'].includes(object.geometry.type)) object.castShadow = true;
  });

  return (time, travel) => {
    moveRoadside(travel);
    grass.position.z = (travel * SPEED) % VERGE;
    drift(time);
    smoke.forEach((puff, i) => {
      const age = (travel * 1.3 + i / smoke.length) % 1;
      puff.position.set(-3.5 - age * 0.5, 0.8 + age * 1.1, 1 + age * 5);
      puff.scale.setScalar(0.4 + age * 1.8);
      puff.material.opacity = 0.3 * (1 - age);
    });
    asphalt.offset.y = (travel * SPEED * 84) / 420;
    dashes.forEach((dash, i) => { dash.position.z = along(i * 6.06 + travel * SPEED); });
    traffic.forEach(([vehicle, , start]) => {
      const moved = start + time * ONCOMING + travel * SPEED;
      vehicle.group.position.z = along(moved);
      vehicle.roll(moved);
    });
    mine.roll(travel * SPEED);
    mine.group.position.y = Math.sin(travel * 13) * 0.025;
    mine.group.rotation.z = Math.sin(travel * 2.1) * 0.006;
  };
}

/* Camera angles on your truck: [position, look at]. Each holds a while, then glides to the next */
const SHOTS = [
  [[1.4, 5.2, 12.5], [-0.9, 2.1, -8]], // behind
  [[-0.4, 1.7, 10], [-2.5, 2.7, -4]], // low, close to the painted tailboard (inside your lane, clear of traffic)
  [[-0.2, 3, -12.5], [-2.2, 2.5, 0]], // in front, looking back
  [[0.8, 9.5, 11], [-1.6, 1, -9]], // from above
];
const HOLD = 9;
const GLIDE = 3;

export function highwayCamera(camera, time, pointer, intro) {
  const step = HOLD + GLIDE;
  const current = Math.floor(time / step) % SHOTS.length;
  const next = (current + 1) % SHOTS.length;
  const raw = Math.min(1, Math.max(0, ((time % step) - HOLD) / GLIDE));
  const k = raw * raw * (3 - 2 * raw);
  const mix = (part, axis) => SHOTS[current][part][axis] * (1 - k) + SHOTS[next][part][axis] * k;
  const far = intro * intro * intro;
  camera.position.set(
    mix(0, 0) + pointer.x * 0.8 + far * 6,
    mix(0, 1) - pointer.y * 0.8 + Math.sin(time * 0.7) * 0.05 + far * 8,
    mix(0, 2) + far * 12
  );
  camera.lookAt(mix(1, 0), mix(1, 1), mix(1, 2));
}
