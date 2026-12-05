import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { canvasTexture, halo, mat, mesh, noise, wrap } from './kit';
import { bike, car, truck } from './vehicles';

/*
 * A two-lane Indian highway seen from just behind your truck.
 * Traffic keeps left: your truck is in the left lane, others come at you on the right.
 */

const SPEED = 14; // your truck
const ONCOMING = 11; // traffic keeps moving even while you are parked
const LENGTH = 200; // everything loops over this stretch
const along = (z) => wrap(z, LENGTH) - 60; // -160 (far ahead) to 40 (behind the camera)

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
  const plane = mesh(new THREE.PlaneGeometry(width, 260), new THREE.MeshStandardMaterial({ map, roughness: 0.95, ...extra }), x, y, -80, scene);
  plane.rotation.x = -Math.PI / 2;
  plane.receiveShadow = true;
  return plane;
}

/** A leafy tree: trunk plus lumpy clumps of leaves */
function treeMaker() {
  const leafGeometry = new THREE.IcosahedronGeometry(1, 2);
  const points = leafGeometry.attributes.position;
  for (let i = 0; i < points.count; i++) {
    const v = new THREE.Vector3().fromBufferAttribute(points, i);
    const bump = 1 + (noise(Math.round(v.x * 40 + v.y * 90 + v.z * 170), 7) - 0.5) * 0.45;
    points.setXYZ(i, v.x * bump, v.y * bump, v.z * bump);
  }
  leafGeometry.computeVertexNormals();
  const trunkGeometry = new THREE.CylinderGeometry(0.18, 0.32, 2.8, 8);
  const bark = mat('#4d3524');
  const foliage = speckle('#ffffff', ['#b9c9a0', '#8aa070', '#e6f0d0', '#6f8658'], 3, 2);
  const leaves = ['#35662a', '#477c31', '#2b561f'].map((c) => mat(c, { map: foliage }));
  return (i) => {
    const tree = new THREE.Group();
    mesh(trunkGeometry, bark, 0, 1.4, 0, tree);
    [[0, 3.6, 0, 1.25], [1, 3.2, 0.4, 0.85], [-1, 3.3, -0.3, 0.9], [0.1, 4.55, 0.2, 0.85], [0.7, 4.1, -0.6, 0.75], [-0.7, 4.2, 0.6, 0.8], [0.2, 3.1, 1, 0.7], [-0.4, 2.9, -0.9, 0.65]].forEach(([x, y, z, r], n) => {
      mesh(leafGeometry, leaves[(i + n) % 3], x, y, z, tree).scale.setScalar(r);
    });
    tree.scale.setScalar(0.8 + noise(i, 9) * 0.7);
    return tree;
  };
}

function roadside(scene, night) {
  const moving = []; // [object, position along the road]
  const add = (object, x, z) => {
    object.position.x = x;
    scene.add(object);
    moving.push([object, z]);
  };
  const tree = treeMaker();
  for (let i = 0; i < 44; i++) {
    const side = i % 2 ? 1 : -1;
    add(tree(i), side * (8.5 + noise(i, 1) * 9), i * 4.6 + noise(i, 2) * 3);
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
    add(pole, -6.8, i * 25);
  }
  for (let i = 0; i < 4; i++) {
    const stone = new THREE.Group();
    mesh(new THREE.BoxGeometry(0.6, 0.7, 0.25), mat('#eeeae0'), 0, 0.35, 0, stone);
    const top = mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.25, 16, 1, false, -Math.PI / 2, Math.PI), mat('#e8b100'), 0, 0.7, 0, stone);
    top.rotation.x = -Math.PI / 2;
    add(stone, 5.9, i * 50 + 12);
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
    add(board, x, i * 100 + 30);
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

  const asphalt = speckle('#2e2f33', ['#3c3d42', '#242428', '#4a4a50'], 2, 52);
  strip(scene, 260, -0.03, 0, speckle(night ? '#26351c' : '#56702f', ['#6d8a3a', '#46602a', '#8a8a45'], 52, 52));
  strip(scene, 12.4, -0.01, 0, speckle('#9a7b55', ['#b39469', '#7c6143'], 3, 60));
  strip(scene, 9.4, 0.01, 0, asphalt, wet ? { roughness: 0.18, metalness: 0.55 } : undefined);

  const white = new THREE.MeshStandardMaterial({ color: '#e9e6dc', roughness: 0.6 });
  const yellow = new THREE.MeshStandardMaterial({ color: '#e5b21f', roughness: 0.6 });
  [-4.35, 4.35].forEach((x) => mesh(new THREE.BoxGeometry(0.16, 0.01, 260), white, x, 0.02, -80, scene));
  const dashes = Array.from({ length: 33 }, () => mesh(new THREE.BoxGeometry(0.18, 0.012, 3), yellow, 0, 0.025, 0, scene));

  [[-168, 17, 0.55], [-163, 9, 0.3]].forEach(([z, tall, haze], layer) => {
    const shape = new THREE.Shape();
    shape.moveTo(-170, -2);
    for (let i = 0; i <= 90; i++) {
      const peak = Math.sin(i * 0.23 + layer * 2) * 0.3 + Math.sin(i * 0.61 + layer) * 0.18 + noise(i, layer + 2) * 0.12;
      shape.lineTo(-170 + i * (340 / 90), tall * (0.62 + peak));
    }
    shape.lineTo(170, -2);
    const colour = new THREE.Color(night ? '#111a26' : '#4f6f78').lerp(new THREE.Color(theme.sky[2]), haze);
    mesh(new THREE.ShapeGeometry(shape), new THREE.MeshBasicMaterial({ color: colour, fog: false }), 0, 0, z, scene);
  });
  const moveRoadside = roadside(scene, night);

  const mine = truck('#b3201f', night);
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
    if (object.isMesh && !['PlaneGeometry', 'ShapeGeometry'].includes(object.geometry.type)) object.castShadow = true;
  });

  return (time, travel) => {
    moveRoadside(travel);
    asphalt.offset.y = (travel * SPEED * 52) / 260;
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
