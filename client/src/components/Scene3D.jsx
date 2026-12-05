import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import MoodScene from './MoodScene';
import { LANDS } from '../lib/three/lands';
import { PROPS, floatingLamps } from '../lib/three/props';
import { weather } from '../lib/three/weather';
import { highway, highwayCamera } from '../lib/three/highway';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { ball, canvasTexture, glowMat, halo, noise } from '../lib/three/kit';
import { isLite } from '../lib/utils';

function buildScene(theme, renderer) {
  const scene = new THREE.Scene();
  const [top, middle, bottom] = theme.sky;
  scene.background = canvasTexture(4, 256, (ctx) => {
    const g = ctx.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, top);
    g.addColorStop(0.45, middle);
    g.addColorStop(0.75, bottom);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 4, 256);
  });
  scene.fog = new THREE.Fog(bottom, 28, 90);

  const day = theme.orb === 'sun';
  scene.add(new THREE.HemisphereLight(day ? '#ffffff' : '#8fa0e0', '#2a1a14', day ? 1.6 : 1.1));
  const key = new THREE.DirectionalLight(day ? '#ffd9a0' : '#b9c8ff', day ? 2.2 : 1.3);
  key.position.set(8, 12, 10);
  scene.add(key);
  const accent = new THREE.PointLight(`rgb(${theme.tint.split(' ').join(',')})`, 60, 40);
  accent.position.set(-8, 5, 4);
  scene.add(accent);

  if (theme.orb) {
    const colour = day ? '#ffd45c' : '#e9ecff';
    const [ox, oy, oz] = theme.prop === 'truck' ? [42, 24, -120] : [22, 17, -45];
    ball(day ? 3 : 2.4, glowMat(colour, { fog: false }), ox, oy, oz, scene, 32);
    const shine = halo(colour, day ? 22 : 14, 0.7);
    shine.position.set(ox, oy, oz + 0.5);
    scene.add(shine);
  }
  if (!day) {
    const stars = new Float32Array(600 * 3);
    for (let i = 0; i < 600; i++) stars.set([(noise(i, 1) - 0.5) * 220, 6 + noise(i, 2) * 70, -70], i * 3);
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(stars, 3));
    scene.add(new THREE.Points(geometry, new THREE.PointsMaterial({ color: '#ffffff', size: 0.32, fog: false })));
  }

  const driving = theme.prop === 'truck';
  const updates = [];
  if (driving) {
    updates.push(highway(scene, theme, renderer));
    key.castShadow = true;
    key.position.set(14, 22, 8);
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.bias = -0.0005;
    Object.assign(key.shadow.camera, { left: -25, right: 25, top: 30, bottom: -30, far: 70 });
  } else {
    updates.push(LANDS[theme.land]?.(scene));
    const prop = theme.land === 'desert' ? 'caravan' : theme.prop;
    updates.push(PROPS[prop]?.(scene));
    if (theme.land === 'sea' && theme.particles === 'lanterns') updates.push(floatingLamps(scene));
  }
  updates.push(weather(scene, theme.particles));
  return { scene, driving, update: (time, travel) => updates.forEach((u) => u?.(time, travel)) };
}

function dispose(scene) {
  scene.traverse((object) => {
    object.geometry?.dispose();
    [object.material].flat().forEach((material) => {
      material?.map?.dispose();
      material?.emissiveMap?.dispose();
      material?.dispose();
    });
  });
  scene.background?.dispose?.();
  scene.environment?.dispose();
}

/** The theme as a 3D world. Falls back to the flat scene where WebGL isn't available */
export default function Scene3D({ theme, isPlaying, children }) {
  const hostRef = useRef(null);
  const playing = useRef(isPlaying);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    playing.current = isPlaying;
  }, [isPlaying]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: !isLite(), powerPreference: 'high-performance' });
    } catch {
      setFailed(true);
      return;
    }
    const lite = isLite();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, lite ? 1.25 : 1.6));
    renderer.domElement.className = 'scene-enter absolute inset-0 h-full w-full';
    host.appendChild(renderer.domElement);

    const { scene, driving, update } = buildScene(theme, renderer);
    if (driving) {
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.05;
      renderer.shadowMap.enabled = !lite;
      renderer.shadowMap.type = THREE.PCFShadowMap;
    }
    const camera = new THREE.PerspectiveCamera(45, 1, 0.1, driving ? 420 : 200);
    // At night, lamps and headlights spill light
    let composer = null;
    if (driving && !lite && theme.orb !== 'sun') {
      composer = new EffectComposer(renderer);
      composer.addPass(new RenderPass(scene, camera));
      composer.addPass(new UnrealBloomPass(new THREE.Vector2(256, 256), 0.55, 0.5, 0.82));
      composer.addPass(new OutputPass());
    }
    let distance = 20;
    const resize = () => {
      const { clientWidth: w, clientHeight: h } = host;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      composer?.setSize(w, h);
      camera.aspect = w / h;
      if (driving) camera.fov = camera.aspect < 1 ? 66 : 48;
      camera.setViewOffset(w, h, 0, Math.min(90, h * 0.12), w, h); // keeps the foreground above the controls
      camera.updateProjectionMatrix();
      distance = 20 / Math.min(1.25, Math.max(0.55, camera.aspect)); // step back on tall screens
    };
    const observer = new ResizeObserver(resize);
    observer.observe(host);
    resize();

    // Moving the mouse or a finger looks around
    const pointer = { x: 0, y: 0 };
    const onPointer = (e) => {
      pointer.x = e.clientX / window.innerWidth - 0.5;
      pointer.y = e.clientY / window.innerHeight - 0.5;
    };
    window.addEventListener('pointermove', onPointer, { passive: true });

    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let time = 0;
    let travel = 0; // only advances while music plays, so journeys stop on pause
    let last = performance.now();
    let frame;
    let x = 0;
    let y = 5;
    let intro = calm ? 0 : 1; // 1 at the start of the glide, 0 when it has arrived
    const draw = (now) => {
      frame = requestAnimationFrame(draw);
      if (lite && now - last < 30) return;
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000)) * (calm ? 0.2 : 1); // the first timestamp can precede `last`
      last = now;
      time += dt;
      if (playing.current) travel += dt;
      intro = Math.max(0, intro - dt / 2.2);
      const far = intro * intro * intro; // fast at first, gentle at the end
      x += ((calm ? 0 : Math.sin(time * 0.17) * 2.5 + pointer.x * 7) - x) * 0.04;
      y += (5 - (calm ? 0 : pointer.y * 3) - y) * 0.04;
      if (driving) highwayCamera(camera, time, calm ? { x: 0, y: 0 } : pointer, intro);
      else {
        camera.position.set(x + far * 10, y + far * 7, distance + far * 16);
        camera.lookAt(0, 3, -2);
      }
      update(time, travel);
      if (composer) composer.render();
      else renderer.render(scene, camera);
    };
    frame = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener('pointermove', onPointer);
      composer?.passes.forEach((pass) => pass.dispose?.());
      composer?.dispose();
      dispose(scene);
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
    };
  }, [theme]);

  if (failed) return <MoodScene theme={theme}>{children}</MoodScene>;
  return (
    <div className="absolute inset-0 overflow-hidden">
      <div ref={hostRef} aria-hidden="true" className="absolute inset-0" />
      {children}
    </div>
  );
}
