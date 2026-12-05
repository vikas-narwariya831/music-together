import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { halo, mesh, noise } from './kit';
import { crownArt, painted, rearArt, sideArt } from './truckArt';

/* Road vehicles. All face -z (forward) and stand on y = 0. Each returns { group, roll(distance) } */

const paint = (color, extra) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.35, metalness: 0.25, clearcoat: 0.8, clearcoatRoughness: 0.2, ...extra });
const rubber = () => new THREE.MeshStandardMaterial({ color: '#0d0d0f', roughness: 0.95 });
const chrome = () => new THREE.MeshStandardMaterial({ color: '#d7dbe0', metalness: 0.95, roughness: 0.18 });
const glass = () => new THREE.MeshPhysicalMaterial({ color: '#1b2c38', metalness: 0.6, roughness: 0.06, clearcoat: 1 });
const lamp = (color, strength) => new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: strength });

const rounded = (w, h, d, r, material, x, y, z, parent) => mesh(new RoundedBoxGeometry(w, h, d, 4, r), material, x, y, z, parent);
const cylinder = (radius, length, material, x, y, z, parent) => mesh(new THREE.CylinderGeometry(radius, radius, length, 24), material, x, y, z, parent);

/** A straight bar between two points */
function bar(parent, from, to, radius, material) {
  const a = new THREE.Vector3(...from);
  const b = new THREE.Vector3(...to);
  const part = mesh(new THREE.CylinderGeometry(radius, radius, a.distanceTo(b), 10), material, 0, 0, 0, parent);
  part.position.copy(a).add(b).multiplyScalar(0.5);
  part.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.sub(a).normalize());
  return part;
}

/** Tyre, rim and spokes, spinning about the x axis */
function wheel(parent, x, y, z, radius, width) {
  const hub = new THREE.Group();
  const tyre = mesh(new THREE.TorusGeometry(radius - width * 0.42, width * 0.42, 14, 36), rubber(), 0, 0, 0, hub);
  tyre.rotation.y = Math.PI / 2;
  const rim = cylinder(radius - width * 0.75, width * 0.55, chrome(), 0, 0, 0, hub);
  rim.rotation.z = Math.PI / 2;
  for (let i = 0; i < 6; i++) {
    const spoke = mesh(new THREE.BoxGeometry(width * 0.6, (radius - width * 0.8) * 1.8, radius * 0.1), rubber(), 0, 0, 0, hub);
    spoke.rotation.x = (i / 6) * Math.PI;
  }
  const cap = cylinder(radius * 0.16, width * 0.75, chrome(), 0, 0, 0, hub);
  cap.rotation.z = Math.PI / 2;
  hub.position.set(x, y, z);
  parent.add(hub);
  return hub;
}

const roller = (group, wheels) => ({ group, roll: (distance) => wheels.forEach(([w, radius]) => { w.rotation.x = -distance / radius; }) });

/** Tarpaulin load, ropes, tassels and reflectors: only on the truck you follow */
function decorate(group) {
  const tarp = new THREE.BoxGeometry(2.55, 0.9, 5.1, 18, 8, 30);
  const points = tarp.attributes.position;
  for (let i = 0; i < points.count; i++) {
    const v = new THREE.Vector3().fromBufferAttribute(points, i);
    const top = Math.max(0, v.y / 0.45);
    const slope = 1 - (v.x / 1.3) ** 2 * 0.55;
    const wrinkle = Math.sin(v.z * 6 + v.x * 3) * 0.035 + Math.sin(v.x * 9 - v.z * 2) * 0.025;
    points.setY(i, v.y + top * (slope * 0.32 - 0.2 + wrinkle));
  }
  tarp.computeVertexNormals();
  mesh(tarp, new THREE.MeshStandardMaterial({ color: '#1f4f8f', roughness: 0.6 }), 0, 4.7, 1.1, group);
  const rope = new THREE.MeshStandardMaterial({ color: '#d8c290', roughness: 1 });
  for (let z = -0.9; z <= 3.2; z += 1.02) {
    const curve = new THREE.CatmullRomCurve3([[-1.42, 4.1], [-1.3, 4.95], [-0.6, 5.22], [0.6, 5.22], [1.3, 4.95], [1.42, 4.1]].map(([x, y]) => new THREE.Vector3(x, y, z)));
    mesh(new THREE.TubeGeometry(curve, 30, 0.028, 6), rope, 0, 0, 0, group);
  }
  const strip = [new THREE.MeshStandardMaterial({ color: '#e8281c', emissive: '#6a0d08' }), new THREE.MeshStandardMaterial({ color: '#f5f5f5', emissive: '#555' })];
  for (let i = 0; i < 14; i++) mesh(new THREE.BoxGeometry(0.19, 0.13, 0.04), strip[i % 2], -1.24 + i * 0.191, 1.3, 3.83, group);
  // marigold-coloured fringe that swings as the truck moves
  const swing = [];
  for (let i = 0; i < 19; i++) {
    const tassel = new THREE.Group();
    const colour = ['#ff9d00', '#e8281c', '#ffd23f'][i % 3];
    bar(tassel, [0, 0, 0], [0, -0.24, 0], 0.012, rope);
    mesh(new THREE.ConeGeometry(0.06, 0.18, 8), new THREE.MeshStandardMaterial({ color: colour }), 0, -0.3, 0, tassel);
    tassel.position.set(-1.26 + i * 0.14, 1.0, 3.96);
    group.add(tassel);
    swing.push(tassel);
  }
  return (distance) => swing.forEach((tassel, i) => { tassel.rotation.z = Math.sin(distance * 1.6 + i * 0.7) * 0.2; });
}

/** An Indian goods truck */
export function truck(cabColor = '#b3201f', night = false, decorated = false) {
  const group = new THREE.Group();
  const body = paint('#c25e0c');
  const cab = paint(cabColor);
  const dark = new THREE.MeshStandardMaterial({ color: '#1c1c20', roughness: 0.7, metalness: 0.4 });
  const rear = painted(rearArt());
  const side = painted(sideArt());
  // Box faces: +x, -x, +y, -y, +z (rear), -z
  mesh(new THREE.BoxGeometry(2.7, 2.7, 5.4), [side, side, body, body, rear, body], 0, 2.75, 1.1, group);
  rounded(2.86, 0.22, 5.55, 0.08, paint('#e0a11b'), 0, 4.18, 1.1, group);
  [-1.37, 1.37].forEach((x) => {
    for (let i = 0; i < 7; i++) mesh(new THREE.BoxGeometry(0.06, 2.7, 0.08), body, x, 2.75, -1.5 + i * 0.87, group);
  });

  rounded(2.6, 2.35, 2.1, 0.32, cab, 0, 2.35, -2.9, group);
  rounded(2.75, 0.5, 2.35, 0.16, paint('#e0a11b'), 0, 3.72, -2.95, group);
  mesh(new THREE.PlaneGeometry(2.3, 0.42), painted(crownArt()), 0, 3.72, -4.14, group).rotation.y = Math.PI;
  const windscreen = glass();
  rounded(2.25, 0.95, 0.12, 0.05, windscreen, 0, 2.85, -3.94, group);
  [-1.31, 1.31].forEach((x) => rounded(0.06, 0.85, 1.15, 0.02, windscreen, x, 2.85, -3.1, group));
  rounded(1.5, 0.75, 0.1, 0.04, dark, 0, 1.78, -3.97, group);
  for (let i = 0; i < 5; i++) mesh(new THREE.BoxGeometry(1.4, 0.05, 0.04), chrome(), 0, 1.5 + i * 0.14, -4.04, group);
  rounded(2.75, 0.42, 0.4, 0.12, chrome(), 0, 1.05, -3.98, group);

  mesh(new THREE.BoxGeometry(1.5, 0.3, 7.6), dark, 0, 1.05, 0, group);
  const tank = cylinder(0.38, 1.3, chrome(), 1.05, 0.95, -0.6, group);
  tank.rotation.x = Math.PI / 2;
  rounded(2.7, 0.34, 0.14, 0.05, dark, 0, 1.15, 3.88, group);
  [-0.95, 0.95].forEach((x) => {
    mesh(new THREE.BoxGeometry(0.62, 0.7, 0.05), rubber(), x, 0.62, 3.82, group); // mud flap
    rounded(0.34, 0.18, 0.08, 0.04, lamp('#ff2a1a', night ? 2.5 : 0.7), x, 1.15, 3.98, group);
    rounded(0.36, 0.26, 0.1, 0.05, lamp('#fff3c4', night ? 3 : 0.5), x * 1.05, 1.55, -3.98, group);
    if (night) {
      const front = halo('#ffe9a8', 2.6, 0.85);
      front.position.set(x, 1.55, -4.2);
      group.add(front);
      const back = halo('#ff3b2a', 1.1, 0.7);
      back.position.set(x, 1.15, 4.1);
      group.add(back);
    }
    bar(group, [x * 1.36, 2.6, -3.7], [x * 1.75, 2.85, -3.95], 0.035, dark);
    rounded(0.12, 0.55, 0.3, 0.05, dark, x * 1.8, 2.85, -3.95, group);
  });
  for (let i = 0; i < 15; i++) mesh(new THREE.SphereGeometry(0.09, 10, 10), lamp(i % 2 ? '#ffb100' : '#ff5a00', 0.25), -1.15 + i * 0.164, 3.38 - Math.sin((i / 14) * Math.PI) * 0.18, -4.05, group);

  const wheels = [];
  [-2.75, 1.7, 3.05].forEach((z) => [-1.18, 1.18].forEach((x) => wheels.push([wheel(group, x, 0.68, z, 0.68, 0.46), 0.68])));
  const swing = decorated ? decorate(group) : null;
  const rolling = roller(group, wheels);
  if (!swing) return rolling;
  return { group, roll: (distance) => { rolling.roll(distance); swing(distance); } };
}

/** A hatchback or sedan */
export function car(color, night = false) {
  const group = new THREE.Group();
  const extruded = (points, width, material, bevel) => {
    const shape = new THREE.Shape();
    shape.moveTo(...points[0]);
    points.slice(1).forEach((p) => (p.length === 4 ? shape.quadraticCurveTo(...p) : shape.lineTo(...p)));
    const geometry = new THREE.ExtrudeGeometry(shape, { depth: width, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 5, curveSegments: 20 });
    geometry.translate(0, 0, -width / 2);
    geometry.rotateY(Math.PI / 2); // length now runs along z, nose towards -z
    return mesh(geometry, material, 0, 0, 0, group);
  };
  // Side view, nose to the right
  extruded([[-2, 0.45], [2, 0.45], [2.15, 0.5, 2.1, 0.85], [2, 1.1, 1.2, 1.18], [-1.7, 1.22], [-2.15, 1.15, -2.1, 0.7], [-2.1, 0.5, -2, 0.45]], 1.65, paint(color), 0.12);
  extruded([[-1.55, 1.2], [0.95, 1.16], [0.35, 1.85, 0.05, 1.9], [-0.9, 1.92], [-1.35, 1.85, -1.55, 1.2]], 1.45, glass(), 0.08);
  rounded(1.52, 0.09, 1.05, 0.04, paint(color), 0, 1.99, 0.45, group);
  rounded(1.7, 0.18, 0.12, 0.05, chrome(), 0, 0.62, -2.2, group);
  [-0.6, 0.6].forEach((x) => {
    rounded(0.42, 0.16, 0.08, 0.04, lamp('#fff6d8', night ? 3 : 0.7), x, 0.88, -2.22, group);
    rounded(0.4, 0.14, 0.08, 0.04, lamp('#ff2a1a', night ? 2 : 0.5), x, 0.95, 2.22, group);
    rounded(0.2, 0.14, 0.24, 0.05, paint(color), x * 1.65, 1.3, -0.95, group);
    if (night) {
      const shine = halo('#fff1c0', 2.4, 0.9);
      shine.position.set(x, 0.88, -2.35);
      group.add(shine);
    }
  });
  const wheels = [];
  [-1.35, 1.35].forEach((z) => [-0.86, 0.86].forEach((x) => wheels.push([wheel(group, x, 0.42, z, 0.42, 0.28), 0.42])));
  return roller(group, wheels);
}

/** A motorbike with a rider */
export function bike(color, night = false) {
  const group = new THREE.Group();
  const steel = chrome();
  const black = rubber();
  const shirt = new THREE.MeshStandardMaterial({ color: `hsl(${Math.round(noise(color.length, 4) * 360)} 55% 38%)`, roughness: 0.8 });
  const trousers = new THREE.MeshStandardMaterial({ color: '#202a3d', roughness: 0.85 });
  const wheels = [[wheel(group, 0, 0.45, -0.85, 0.45, 0.16), 0.45], [wheel(group, 0, 0.45, 0.8, 0.45, 0.2), 0.45]];
  [-0.13, 0.13].forEach((x) => bar(group, [x, 0.45, -0.85], [x, 1.25, -0.55], 0.04, steel));
  bar(group, [-0.45, 1.3, -0.52], [0.45, 1.3, -0.52], 0.035, black);
  rounded(0.34, 0.34, 0.75, 0.15, paint(color), 0, 0.98, -0.15, group);
  rounded(0.32, 0.14, 0.75, 0.06, black, 0, 0.98, 0.5, group);
  rounded(0.36, 0.38, 0.55, 0.1, new THREE.MeshStandardMaterial({ color: '#3a3d42', metalness: 0.8, roughness: 0.4 }), 0, 0.58, -0.05, group);
  bar(group, [0.2, 0.5, -0.2], [0.2, 0.45, 1.05], 0.065, steel);
  rounded(0.3, 0.26, 0.2, 0.1, lamp('#fff6d8', night ? 3 : 0.8), 0, 1.15, -0.78, group);
  if (night) {
    const shine = halo('#fff1c0', 2, 0.9);
    shine.position.set(0, 1.15, -0.95);
    group.add(shine);
  }
  // rider
  bar(group, [0, 1.1, 0.3], [0, 1.75, 0.02], 0.22, shirt);
  mesh(new THREE.SphereGeometry(0.23, 20, 20), paint('#101114'), 0, 2.12, -0.08, group);
  rounded(0.3, 0.11, 0.08, 0.03, glass(), 0, 2.13, -0.29, group);
  [-0.22, 0.22].forEach((x) => {
    bar(group, [x, 1.7, 0], [x * 1.5, 1.32, -0.5], 0.065, shirt);
    bar(group, [x * 0.6, 1.08, 0.35], [x * 1.1, 1.0, -0.25], 0.11, trousers);
    bar(group, [x * 1.1, 1.0, -0.25], [x * 1.2, 0.45, -0.3], 0.085, trousers);
  });
  return roller(group, wheels);
}
