import * as THREE from 'three';
import { ball, box, canvasTexture, cone, glowMat, halo, mat, mesh, noise, tube, wrap } from './kit';

/* Objects in the foreground. Vehicles and animals face +x. Each may return update(time, travel) */

function wheel(parent, x, y, z, r) {
  const w = new THREE.Group();
  const tyre = tube(r, r, 0.5, mat('#141417'), 0, 0, 0, w, 20);
  tyre.rotation.x = Math.PI / 2;
  const hub = tube(r * 0.55, r * 0.55, 0.54, mat('#d9d9de', { metalness: 0.7, roughness: 0.3 }), 0, 0, 0, w, 8);
  hub.rotation.x = Math.PI / 2;
  box(r * 1.1, 0.1, 0.58, mat('#c0392b'), 0, 0, 0, w);
  box(0.1, r * 1.1, 0.58, mat('#c0392b'), 0, 0, 0, w);
  w.position.set(x, y, z);
  parent.add(w);
  return w;
}

function truckSide() {
  return canvasTexture(1024, 512, (ctx) => {
    ctx.fillStyle = '#1f7a4d';
    ctx.fillRect(0, 0, 1024, 512);
    ctx.strokeStyle = '#ffd23f';
    ctx.lineWidth = 26;
    ctx.strokeRect(20, 20, 984, 472);
    ctx.fillStyle = '#ffd23f';
    ctx.fillRect(60, 60, 904, 110);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '800 78px sans-serif';
    ctx.fillStyle = '#b3201f';
    ctx.fillText('HORN OK PLEASE', 512, 118);
    ctx.font = '800 70px sans-serif';
    ctx.fillStyle = '#fff';
    ctx.fillText('बुरी नज़र वाले', 512, 265);
    ctx.fillText('तेरा मुँह काला', 512, 370);
    [150, 874].forEach((x) => {
      [[62, '#fff'], [54, '#ff5d8f'], [22, '#ffd23f']].forEach(([r, color]) => {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(x, 310, r, 0, Math.PI * 2);
        ctx.fill();
      });
    });
    for (let i = 0; i < 24; i++) {
      ctx.fillStyle = i % 2 ? '#ffd23f' : '#b3201f';
      ctx.beginPath();
      ctx.moveTo(34 + i * 40, 440);
      ctx.lineTo(54 + i * 40, 480);
      ctx.lineTo(74 + i * 40, 440);
      ctx.fill();
    }
  });
}

function truck(scene) {
  const rig = new THREE.Group();
  const body = new THREE.Group();
  const orange = mat('#e8710a');
  const red = mat('#c8232c');
  const painted = mat('#ffffff', { map: truckSide() });
  box(8.4, 0.4, 2.2, mat('#26262b'), 0, 1.05, 0, body);
  mesh(new THREE.BoxGeometry(5.6, 3, 2.6), [orange, orange, orange, orange, painted, painted], -1.4, 2.8, 0, body);
  box(5.8, 0.25, 2.8, mat('#ffd23f'), -1.4, 4.4, 0, body);
  box(2.2, 2.5, 2.5, red, 2.8, 2.45, 0, body);
  box(2.45, 0.35, 2.7, mat('#ffd23f'), 2.8, 3.85, 0, body);
  const glass = mat('#9fd6ff', { roughness: 0.1, metalness: 0.5 });
  box(1.4, 0.95, 2.56, glass, 3, 2.95, 0, body);
  box(0.08, 1, 2.1, glass, 3.92, 2.95, 0, body);
  box(0.4, 0.4, 2.7, mat('#d9d9de', { metalness: 0.6 }), 4.05, 1.25, 0, body);
  [-0.85, 0.85].forEach((z) => {
    ball(0.17, glowMat('#fff6b0'), 3.93, 1.8, z, body);
    const light = halo('#ffe9a0', 1.8, 0.7);
    light.position.set(4.15, 1.8, z);
    body.add(light);
  });
  for (let i = 0; i < 14; i++) ball(0.11, mat(i % 2 ? '#ffb100' : '#ff6a00'), 3.96, 3.62 - Math.sin((i / 13) * Math.PI) * 0.3, -1.2 + i * 0.185, body, 8);
  rig.add(body);
  const wheels = [-3.2, -1.8, 2.8].flatMap((x) => [wheel(rig, x, 0.75, 1.2, 0.75), wheel(rig, x, 0.75, -1.2, 0.75)]);
  rig.position.set(0, 0, 0.5);
  rig.rotation.y = -0.22; // show a little of the front
  scene.add(rig);
  return (time, travel) => {
    body.position.y = Math.sin(travel * 11) * 0.05;
    wheels.forEach((w) => { w.rotation.z = -travel * 9; });
  };
}

function train(scene) {
  const rig = new THREE.Group();
  const wheels = [];
  const blue = mat('#1f5f9e');
  const window = glowMat('#ffe9a8');
  [-9, -3.8, 1.4].forEach((x) => {
    box(4.8, 2.2, 2.2, blue, x, 2.2, 0, rig);
    box(4.9, 0.25, 2.3, mat('#ffd23f'), x, 1.7, 0, rig);
    box(5, 0.3, 2.4, mat('#d8dde6'), x, 3.45, 0, rig);
    for (let i = 0; i < 4; i++) box(0.75, 0.7, 2.24, window, x - 1.65 + i * 1.1, 2.5, 0, rig);
  });
  const engine = tube(1.1, 1.1, 3.4, mat('#b3201f'), 6, 2.1, 0, rig, 24);
  engine.rotation.z = Math.PI / 2;
  box(1.8, 2.8, 2.3, mat('#8f1a19'), 4.9, 2.5, 0, rig);
  tube(0.35, 0.28, 1.1, mat('#222'), 7, 3.6, 0, rig);
  for (let x = -10.8; x < 8; x += 1.7) wheels.push(wheel(rig, x, 0.62, 1.1, 0.55), wheel(rig, x, 0.62, -1.1, 0.55));
  const smoke = Array.from({ length: 8 }, () => ball(0.4, mat('#e8e8ee', { transparent: true, opacity: 0.5 }), 7, 4.4, 0, rig, 8));
  rig.position.set(1, 0, 0);
  rig.scale.setScalar(0.85);
  scene.add(rig);
  // A gravel bed with rails covers the road underneath
  box(240, 0.1, 6.8, mat('#6b625a'), 0, 0.05, 0.5, scene);
  [-0.94, 0.94].forEach((z) => box(240, 0.1, 0.14, mat('#c5c9d1', { metalness: 0.8, roughness: 0.3 }), 0, 0.17, z, scene));
  const sleepers = Array.from({ length: 80 }, () => box(0.45, 0.08, 2.9, mat('#3d2819'), 0, 0.11, 0, scene));
  return (time, travel) => {
    sleepers.forEach((sleeper, i) => { sleeper.position.x = wrap(i * 1.5 - travel * 12, 120); });
    wheels.forEach((w) => { w.rotation.z = -travel * 10; });
    smoke.forEach((puff, i) => {
      const age = (travel * 0.7 + i / smoke.length) % 1;
      puff.position.set(7 - age * 8, 4.3 + age * 3, 0);
      puff.scale.setScalar(0.5 + age * 1.8);
      puff.material.opacity = 0.55 * (1 - age);
    });
  };
}

/** A limb from the origin straight down */
function limb(parent, top, bottom, length, material) {
  return tube(top, bottom, length, material, 0, -length / 2, 0, parent, 8);
}

function camel(scene, x, z, size, rider) {
  const group = new THREE.Group();
  const hide = mat('#b9814d', { flatShading: false });
  const dark = mat('#96653a', { flatShading: false });
  const body = new THREE.Group();
  ball(1, hide, 0, 2.9, 0, body).scale.set(1.55, 0.85, 0.72);
  ball(0.75, hide, -0.15, 3.55, 0, body).scale.set(1.05, 1, 0.7);
  const neck = (from, to, thick) => {
    const a = new THREE.Vector3(...from);
    const b = new THREE.Vector3(...to);
    const part = tube(thick * 0.75, thick, a.distanceTo(b), hide, 0, 0, 0, body, 10);
    part.position.copy(a).add(b).multiplyScalar(0.5);
    part.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.sub(a).normalize());
  };
  neck([1.2, 2.9, 0], [2.1, 3.1, 0], 0.38);
  neck([2.05, 3.05, 0], [2.4, 4.35, 0], 0.3);
  ball(0.3, hide, 2.55, 4.4, 0, body).scale.set(1.4, 0.9, 0.85);
  ball(0.2, dark, 2.95, 4.28, 0, body).scale.set(1.3, 0.9, 0.9);
  [-0.17, 0.17].forEach((side) => {
    cone(0.07, 0.25, dark, 2.4, 4.74, side, body, 6);
    ball(0.045, mat('#111'), 2.72, 4.5, side * 1.45, body, 8);
  });
  neck([-1.4, 3.1, 0], [-1.75, 2, 0], 0.07);
  if (rider) {
    box(1.1, 0.25, 1.15, mat('#8f1d1d'), -0.1, 4.1, 0, body);
    tube(0.22, 0.35, 0.95, mat('#274690'), -0.1, 4.7, 0, body);
    ball(0.24, mat('#7a4b2a'), -0.05, 5.4, 0, body);
    ball(0.26, mat('#ff8c1a'), -0.07, 5.55, 0, body).scale.set(1.1, 0.65, 1.1);
  }
  group.add(body);

  // [x, z, share of a stride]: back then front on one side, then the other
  const legs = [[-0.95, 0.45, 0], [0.95, 0.45, 0.25], [-0.95, -0.45, 0.5], [0.95, -0.45, 0.75]].map(([lx, lz, phase]) => {
    const hip = new THREE.Group();
    hip.position.set(lx, 2.7, lz);
    limb(hip, 0.24, 0.13, 1.4, hide);
    const knee = new THREE.Group();
    knee.position.y = -1.4;
    ball(0.14, dark, 0, 0, 0, knee, 8);
    limb(knee, 0.12, 0.09, 1.25, dark);
    ball(0.16, dark, 0.05, -1.25, 0, knee, 8).scale.set(1.3, 0.55, 1);
    hip.add(knee);
    group.add(hip);
    return { hip, knee, phase };
  });

  group.position.set(x, 0, z);
  group.scale.setScalar(size);
  scene.add(group);
  return (travel) => {
    const stride = travel / 2.2;
    legs.forEach(({ hip, knee, phase }) => {
      const t = (stride + phase) % 1;
      // On the ground the foot sweeps back; then it lifts and swings forward
      const swing = t < 0.65 ? 0.32 - (t / 0.65) * 0.64 : -0.32 + ((t - 0.65) / 0.35) * 0.64;
      hip.rotation.z = swing;
      knee.rotation.z = t < 0.65 ? 0 : -Math.sin(((t - 0.65) / 0.35) * Math.PI) * 0.75;
    });
    body.position.y = Math.sin(stride * Math.PI * 4) * 0.06;
  };
}

function caravan(scene) {
  const walkers = [camel(scene, 4.2, 1, 1, true), camel(scene, -2, -0.5, 0.9), camel(scene, -7.5, -2, 0.8)];
  return (time, travel) => walkers.forEach((walk, i) => walk(travel + i * 0.7));
}

function boat(scene) {
  const rig = new THREE.Group();
  const hull = new THREE.Shape();
  hull.moveTo(-2.6, 1);
  hull.lineTo(3, 1.1);
  hull.quadraticCurveTo(2, -0.1, 0.8, -0.2);
  hull.lineTo(-1.6, -0.2);
  hull.quadraticCurveTo(-2.4, 0.2, -2.6, 1);
  const geometry = new THREE.ExtrudeGeometry(hull, { depth: 1.6, bevelEnabled: true, bevelSize: 0.12, bevelThickness: 0.12, bevelSegments: 2 });
  geometry.translate(0, 0, -0.8);
  mesh(geometry, mat('#6b3a22'), 0, 0, 0, rig);
  tube(0.07, 0.1, 4.6, mat('#3b2414'), 0, 3.2, 0, rig);
  const sail = new THREE.Shape();
  sail.moveTo(0.1, 1.5);
  sail.lineTo(2.5, 1.8);
  sail.quadraticCurveTo(1.7, 3.6, 0.1, 5.3);
  mesh(new THREE.ShapeGeometry(sail), mat('#f6e7cf', { side: THREE.DoubleSide }), 0, 0, 0, rig);
  const lamp = halo('#ffb347', 1.6);
  lamp.position.set(-2, 1.6, 0);
  rig.add(lamp);
  rig.position.set(-3.5, 0.2, 0);
  scene.add(rig);
  return (time) => {
    rig.position.y = 0.2 + Math.sin(time * 1.3) * 0.18;
    rig.rotation.z = Math.sin(time * 0.9) * 0.05;
  };
}

function flame(parent, x, y, z, size) {
  const group = new THREE.Group();
  const outer = cone(0.45, 1.3, glowMat('#ff6a00', { transparent: true, opacity: 0.85 }), 0, 0.65, 0, group, 10);
  cone(0.25, 0.8, glowMat('#ffe066'), 0, 0.42, 0, group, 10);
  const light = new THREE.PointLight('#ff8a30', 18, 22);
  light.position.y = 1;
  group.add(light);
  const shine = halo('#ff9a3c', 4, 0.6);
  shine.position.y = 0.6;
  group.add(shine);
  group.position.set(x, y, z);
  group.scale.setScalar(size);
  parent.add(group);
  return (time) => {
    const flicker = Math.sin(time * 13 + x) * 0.07 + Math.sin(time * 7.3) * 0.06;
    outer.scale.set(1 - flicker * 0.5, 1 + flicker, 1 - flicker * 0.5);
    light.intensity = (18 + flicker * 40) * size;
  };
}

function fire(scene) {
  for (let i = 0; i < 6; i++) {
    const log = tube(0.18, 0.18, 2.2, mat('#4a2a17'), 0, 0.25, 2, scene);
    log.rotation.set(Math.PI / 2, 0, (i / 6) * Math.PI);
  }
  for (let i = 0; i < 12; i++) mesh(new THREE.DodecahedronGeometry(0.3), mat('#555a66'), Math.cos((i / 12) * 6.283) * 1.4, 0.2, 2 + Math.sin((i / 12) * 6.283) * 1.4, scene);
  return flame(scene, 0, 0.3, 2, 1.5);
}

function diya(scene) {
  const clay = mat('#a4492a', { flatShading: false, side: THREE.DoubleSide });
  const profile = [[0, 0], [0.5, 0.05], [0.95, 0.35], [1.05, 0.55], [0.92, 0.58]].map(([x, y]) => new THREE.Vector2(x, y));
  const flames = [[0, 3.4, 1.1], [-4.5, 2, 0.6], [4.5, 2, 0.6]].map(([x, z, size]) => {
    const bowl = mesh(new THREE.LatheGeometry(profile, 24), clay, x, 1.2, z, scene);
    bowl.scale.setScalar(size);
    return flame(scene, x, 1.2 + size * 0.45, z, size * 0.75);
  });
  return (time) => flames.forEach((update) => update(time));
}

function chai(scene) {
  box(40, 0.35, 3, mat('#5a3a2a'), 0, 0.9, 5, scene);
  const glass = mat('#ffffff', { transparent: true, opacity: 0.25, roughness: 0.05, side: THREE.DoubleSide });
  const x = 3.6;
  tube(0.55, 0.42, 1.4, mat('#c88a52', { flatShading: false }), x, 1.8, 5, scene, 24);
  mesh(new THREE.CylinderGeometry(0.62, 0.46, 1.7, 24, 1, true), glass, x, 1.93, 5, scene);
  tube(0.9, 0.7, 0.12, mat('#e9e4da'), x, 1.13, 5, scene, 28);
  const steam = Array.from({ length: 14 }, () => {
    const puff = halo('#ffffff', 0.5, 0.2);
    scene.add(puff);
    return puff;
  });
  return (time) => steam.forEach((puff, i) => {
    const age = (time * 0.25 + i / steam.length) % 1;
    puff.position.set(x + Math.sin(age * 6 + i) * 0.25, 2.7 + age * 2.2, 5);
    puff.scale.setScalar(0.35 + age * 0.9);
    puff.material.opacity = 0.28 * Math.sin(age * Math.PI);
  });
}

/** Little floating lamps for evenings by the water */
export function floatingLamps(scene) {
  const lamps = Array.from({ length: 14 }, (_, i) => {
    const lamp = new THREE.Group();
    tube(0.28, 0.18, 0.18, mat('#a4492a'), 0, 0, 0, lamp);
    const shine = halo('#ffb347', 1.3);
    shine.position.y = 0.25;
    lamp.add(shine);
    lamp.position.set(-18 + noise(i, 1) * 36, 0.4, 3 - noise(i, 2) * 18);
    scene.add(lamp);
    return lamp;
  });
  return (time) => lamps.forEach((lamp, i) => { lamp.position.y = 0.4 + Math.sin(time * 1.2 + i) * 0.18; });
}

export const PROPS = { truck, train, caravan, boat, chai, fire, diya };
