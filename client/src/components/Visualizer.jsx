import React, { useEffect, useImperativeHandle, useRef, forwardRef } from 'react';
import { BAND_COUNT } from '../hooks/useAudioAnalyser';
import { isLite } from '../lib/utils';
import { painters as library, cores } from '../lib/visuals';

// Evenly spread points on a unit sphere (Fibonacci lattice)
const SPHERE = Array.from({ length: 900 }, (_, i) => {
  const y = 1 - (i / 899) * 2;
  const r = Math.sqrt(1 - y * y);
  const a = i * Math.PI * (3 - Math.sqrt(5));
  return [Math.cos(a) * r, y, Math.sin(a) * r];
});

const hueOf = (rgb) => {
  const [r, g, b] = rgb.split(' ').map((n) => n / 255);
  const max = Math.max(r, g, b);
  const d = max - Math.min(r, g, b);
  if (d < 0.04) return 18;
  const h = max === r ? (g - b) / d : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return (h * 60 + 360) % 360;
};

const TAU = Math.PI * 2;
const SPARK_GLYPHS = { hearts: '♥\uFE0E', stars: '★', notes: '♪', glints: '✦', flowers: '✿\uFE0E' };
// 'auto' takes the next shape each time the visual changes
const AUTO_SPARKS = ['dots', 'hearts', 'stars', 'notes', 'glints', 'flowers'];
const MAX_SPARKS = 400;
const FADE_SECONDS = 0.9;
const ease = (t) => t * t * (3 - 2 * t);

function emit(sparks, x, y, angle, speed) {
  sparks.push({ x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, age: 0, size: 0.7 + Math.random() * 0.8 });
  if (sparks.length > MAX_SPARKS) sparks.splice(0, sparks.length - MAX_SPARKS);
}

const painters = {
  ...library,

  /** 3D particle globe that swells with the music and turns towards the pointer */
  sphere(ctx, { w, h, frame, color, time, pointer, anchor, lite }) {
    const cx = anchor?.x ?? w / 2;
    const cy = anchor?.y ?? h * 0.4;
    const radius = Math.min(w * 0.34, h * 0.23) * (1 + frame.bass * 0.18);
    const yaw = time * 0.35 + (pointer.x / w - 0.5) * 2.4;
    const pitch = (pointer.y / h - 0.5) * 1.6;
    const [sy, cyaw, sp, cp] = [Math.sin(yaw), Math.cos(yaw), Math.sin(pitch), Math.cos(pitch)];
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < SPHERE.length; i += lite ? 2 : 1) {
      const [x, y, z] = SPHERE[i];
      const band = Math.floor(Math.abs(y) * (BAND_COUNT - 1));
      const value = frame.bands[band];
      const swell = 1 + value * 0.65 * (0.5 + 0.5 * Math.sin(i * 0.7 + time * 3));
      const x1 = x * cyaw - z * sy;
      const z1 = x * sy + z * cyaw;
      const y1 = y * cp - z1 * sp;
      const z2 = y * sp + z1 * cp;
      const depth = 2.6 / (2.6 - z2);
      ctx.fillStyle = color(band * 1.2 - 35, 60 + value * 25, 0.18 + (z2 + 1) * 0.3 + value * 0.2);
      ctx.beginPath();
      ctx.arc(cx + x1 * radius * swell * depth, cy + y1 * radius * swell * depth, (0.8 + value * 2.2) * depth, 0, TAU);
      ctx.fill();
    }
  },

  /** Soft rolling landscape of the last few seconds of sound */
  terrain(ctx, { w, h, frame, color, history, pointer, dt, lite }) {
    const depth = lite ? 13 : 24;
    const every = lite ? 0.13 : 0.07;
    history.clock += dt;
    if (history.clock > every || !history.rows.length) {
      history.clock = 0;
      history.rows.unshift(Float32Array.from(frame.bands));
      if (history.rows.length > depth) history.rows.pop();
    }
    const horizon = h * (lite ? 0.31 : 0.24) + (pointer.y / h - 0.5) * 30;
    const sway = (pointer.x / w - 0.5) * -90;
    const points = lite ? 22 : 36;
    if (!lite) ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (let r = history.rows.length - 1; r >= 0; r--) {
      const row = history.rows[r];
      const near = 1 - r / depth; // 1 = front
      const y = horizon + near * near * h * 0.36;
      const span = w * (0.5 + near * 0.8);
      const left = w / 2 - span / 2 + sway * (1 - near);
      const heightAt = (i) => {
        const mirrored = Math.abs(i - points / 2) / (points / 2);
        const band = mirrored * (BAND_COUNT - 5);
        const from = Math.floor(band);
        const value = (row[from] + row[from + 1] + row[from + 2] + row[from + 3] + row[from + 4]) / 5;
        return y - value * h * (lite ? 0.26 : 0.17) * (0.35 + near);
      };
      ctx.beginPath();
      let px = left;
      let py = heightAt(0);
      ctx.moveTo(px, py);
      for (let i = 1; i <= points; i++) {
        const x = left + (i / points) * span;
        const next = heightAt(i);
        ctx.quadraticCurveTo(px, py, (px + x) / 2, (py + next) / 2);
        px = x;
        py = next;
      }
      if (lite) {
        // Flat colour: gradients and glow passes are too slow on phones
        ctx.strokeStyle = color(r * 6 - 30, 68, 0.1 + near * 0.65);
      } else {
        const stroke = ctx.createLinearGradient(left, 0, left + span, 0);
        stroke.addColorStop(0, color(r * 3 - 30, 66, 0));
        stroke.addColorStop(0.5, color(r * 3 - 30, 70, 0.08 + near * 0.55));
        stroke.addColorStop(1, color(r * 3 - 30, 66, 0));
        ctx.strokeStyle = stroke;
        // A wide faint pass under a thin one gives a glow without costly shadows
        ctx.lineWidth = 5 + near * 7;
        ctx.globalAlpha = 0.18;
        ctx.stroke();
      }
      ctx.lineWidth = 0.8 + near * 1.4;
      ctx.globalAlpha = 1;
      ctx.stroke();
    }
  },

  /** Page backdrop: drifting light bubbles and a waveform along the bottom */
  ambient(ctx, { w, h, frame, color, time, stars }) {
    for (let i = 0; i < 34; i++) {
      const star = stars[i % stars.length];
      const value = frame.bands[i % BAND_COUNT];
      const x = ((i * 0.618034) % 1) * w + Math.sin(time * 0.3 * star.speed + i) * 40;
      const y = h - ((time * 14 * star.speed + star.distance * 3) % (h + 80)) + 40;
      const size = 2 + star.size * 2.5 + value * 6;
      ctx.fillStyle = color((i % 6) * 22 - 50, 60, 0.04 + value * 0.06);
      ctx.beginPath();
      ctx.arc(x, y, size * 2.2, 0, TAU);
      ctx.fill();
      ctx.fillStyle = color((i % 6) * 22 - 50, 66, 0.14 + value * 0.2);
      ctx.beginPath();
      ctx.arc(x, y, size * 0.5, 0, TAU);
      ctx.fill();
    }
    for (let layer = 0; layer < 3; layer++) {
      ctx.beginPath();
      for (let i = 0; i <= 80; i++) {
        const value = frame.bands[(i + layer * 9) % BAND_COUNT];
        const y = h - 24 - layer * 18 - value * 70 * Math.sin(i * 0.35 + time * (1.4 + layer * 0.5));
        if (i) ctx.lineTo((i / 80) * w, y);
        else ctx.moveTo(0, y);
      }
      ctx.strokeStyle = color(layer * 40 - 40, 62, 0.2 - layer * 0.05);
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  },

  /** Dot grid for the home hero: ripples from the pointer and pumps with the beat */
  field(ctx, { w, h, frame, color, time, pointer }) {
    const gap = 26;
    for (let x = gap / 2; x < w; x += gap) {
      const value = frame.bands[Math.floor((x / w) * (BAND_COUNT - 1))];
      for (let y = gap / 2; y < h; y += gap) {
        const dx = x - pointer.x;
        const dy = y - pointer.y;
        const distance = Math.hypot(dx, dy) || 1;
        const pull = pointer.inside ? Math.max(0, 1 - distance / 170) : 0;
        const lift = Math.max(0, value * 1.5 - (h - y) / h);
        const wave = 0.5 + 0.5 * Math.sin(x * 0.02 + y * 0.03 - time * 2);
        ctx.fillStyle = color((x / w) * 80 - 40, 62 + pull * 20, 0.08 + wave * 0.1 + pull * 0.7 + lift * 0.35);
        ctx.beginPath();
        ctx.arc(x + (dx / distance) * pull * 18, y + (dy / distance) * pull * 18, 1.2 + pull * 3 + lift * 2, 0, TAU);
        ctx.fill();
      }
    }
  },

  /** Radial spectrum around the artwork disc */
  orbit(ctx, { w, h, frame, color, time, anchor }) {
    const cx = anchor?.x ?? w / 2;
    const cy = anchor?.y ?? h / 2;
    const radius = (anchor?.r ?? Math.min(w, h) * 0.2) + 14;
    const reach = Math.min(radius * 0.75, 150);
    const count = BAND_COUNT * 2;
    ctx.lineCap = 'round';
    ctx.lineWidth = Math.max(2, (TAU * radius) / count * 0.45);
    for (let i = 0; i < count; i++) {
      // Mirror the spectrum so the ring is symmetrical
      const band = i < BAND_COUNT ? i : count - 1 - i;
      const value = frame.bands[band];
      const angle = (i / count) * TAU - Math.PI / 2;
      const length = 3 + value * reach;
      ctx.strokeStyle = color(band * 1.4 - 40, 62 + value * 22, 0.35 + value * 0.65);
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius);
      ctx.lineTo(cx + Math.cos(angle) * (radius + length), cy + Math.sin(angle) * (radius + length));
      ctx.stroke();
    }
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = color(20, 75, 0.2 + frame.bass * 0.4);
    ctx.beginPath();
    ctx.arc(cx, cy, radius + reach * 0.55 + frame.bass * 22 + Math.sin(time) * 3, 0, TAU);
    ctx.stroke();
  },

  /** Soft layered ribbons */
  aurora(ctx, { w, h, frame, color, time }) {
    ctx.globalCompositeOperation = 'lighter';
    for (let layer = 0; layer < 4; layer++) {
      const base = h * (0.42 + layer * 0.075);
      const points = 24;
      ctx.beginPath();
      ctx.moveTo(0, h);
      let px = 0;
      let py = base;
      ctx.lineTo(px, py);
      for (let i = 1; i <= points; i++) {
        const x = (i / points) * w;
        const value = frame.bands[(i * 2 + layer * 5) % BAND_COUNT];
        const y = base - value * h * (0.28 - layer * 0.03) + Math.sin(time * (0.7 + layer * 0.2) + i * 0.55 + layer) * h * 0.035;
        ctx.quadraticCurveTo(px, py, (px + x) / 2, (py + y) / 2);
        px = x;
        py = y;
      }
      ctx.lineTo(w, py);
      ctx.lineTo(w, h);
      ctx.closePath();
      const fill = ctx.createLinearGradient(0, base - h * 0.3, 0, h);
      fill.addColorStop(0, color(layer * 32 - 40, 62, 0.42));
      fill.addColorStop(1, color(layer * 32 - 40, 40, 0));
      ctx.fillStyle = fill;
      ctx.fill();
    }
  },

  /** Mirrored spectrum with a reflection */
  bars(ctx, { w, h, frame, color }) {
    const count = w < 640 ? 40 : 72;
    const slot = w / count;
    const width = Math.max(2, slot * 0.58);
    const floor = h * 0.6;
    for (let i = 0; i < count; i++) {
      const fromCentre = Math.abs(i - (count - 1) / 2) / (count / 2);
      const value = frame.bands[Math.floor(fromCentre * (BAND_COUNT - 1))];
      const height = 4 + value * h * 0.42;
      const x = i * slot + (slot - width) / 2;
      ctx.fillStyle = color(fromCentre * 70 - 20, 62, 0.95);
      ctx.beginPath();
      ctx.roundRect(x, floor - height, width, height, [4, 4, 0, 0]);
      ctx.fill();
      ctx.fillStyle = color(fromCentre * 70 - 20, 55, 0.18);
      ctx.fillRect(x, floor + 3, width, height * 0.4);
    }
  },

  /** Stars flying outwards; they speed up with the bass */
  galaxy(ctx, { w, h, frame, color, stars, dt }) {
    const cx = w / 2;
    const cy = h * 0.42;
    const edge = Math.hypot(w, h) / 2;
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < stars.length; i++) {
      const star = stars[i];
      const value = frame.bands[i % BAND_COUNT];
      star.distance += dt * (14 + frame.bass * 260) * (0.3 + star.distance / edge) * star.speed;
      star.angle += dt * 0.08;
      if (star.distance > edge) star.distance = 20 + Math.random() * 40;
      const x = cx + Math.cos(star.angle) * star.distance;
      const y = cy + Math.sin(star.angle) * star.distance;
      ctx.fillStyle = color((i % 5) * 18 - 36, 70, Math.min(1, star.distance / 140) * (0.35 + value * 0.65));
      ctx.beginPath();
      ctx.arc(x, y, star.size * (0.7 + value * 2), 0, TAU);
      ctx.fill();
    }
  },
};

/**
 * Full-bleed canvas. `ref.current.burst(x, y)` adds a ripple of sparks, used for
 * taps and room reactions.
 */
const Visualizer = forwardRef(function Visualizer({ style, tint, analyser, isPlaying, usesAudioElement, anchorRef, onFrame, beatRings, prefs, core, className = '' }, ref) {
  const canvasRef = useRef(null);
  const props = useRef(null);
  const effects = useRef({ sparks: [], rings: [] });

  useEffect(() => {
    props.current = { style, hue: hueOf(tint), isPlaying, usesAudioElement, onFrame, beatRings, prefs, core };
  });

  useImperativeHandle(ref, () => ({
    burst(x, y) {
      const canvas = canvasRef.current;
      const rect = canvas.getBoundingClientRect();
      const px = x ?? rect.width * (0.2 + Math.random() * 0.6);
      const py = y ?? rect.height * (0.25 + Math.random() * 0.4);
      const { sparks, rings } = effects.current;
      rings.push({ x: px, y: py, age: 0 });
      for (let i = 0; i < 22; i++) emit(sparks, px, py, Math.random() * TAU, 60 + Math.random() * 220);
      if (rings.length > 12) rings.shift();
    },
    /** A few sparks under a dragging finger */
    trail(x, y) {
      for (let i = 0; i < 3; i++) emit(effects.current.sparks, x, y, Math.random() * TAU, 20 + Math.random() * 90);
    },
  }), []);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const lite = isLite();
    const minFrame = lite ? 30 : 0; // ms between paints: ~30fps on phones
    const stars = Array.from({ length: calm ? 60 : lite ? 90 : 220 }, () => ({
      angle: Math.random() * TAU,
      distance: Math.random() * 700,
      speed: 0.4 + Math.random(),
      size: 0.6 + Math.random() * 1.6,
    }));

    let w = 0;
    let h = 0;
    const resize = () => {
      const ratio = lite ? Math.min(window.devicePixelRatio || 1, 1.25) : Math.min(window.devicePixelRatio || 1, 1.5);
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = w * ratio;
      canvas.height = h * ratio;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    };
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    resize();

    // Where the pointer is, relative to the canvas
    const pointer = { x: w / 2, y: h / 2, inside: false };
    const onPointer = (e) => {
      const rect = canvas.getBoundingClientRect();
      pointer.x = e.clientX - rect.left;
      pointer.y = e.clientY - rect.top;
      pointer.inside = pointer.x >= 0 && pointer.y >= 0 && pointer.x <= rect.width && pointer.y <= rect.height;
    };
    window.addEventListener('pointermove', onPointer, { passive: true });

    // Don't paint while scrolled out of view
    let visible = true;
    const watcher = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; });
    watcher.observe(canvas);

    const history = { rows: [], clock: 0 };
    const memories = new Map(); // each visual's own particles and trails
    let changes = 0;
    // The same frame, louder or quieter as the listener likes
    const scaled = { bands: new Float32Array(BAND_COUNT) };
    const shaped = (frame, strength) => {
      if (strength === 1) return frame;
      for (let i = 0; i < BAND_COUNT; i++) scaled.bands[i] = Math.min(1, frame.bands[i] * strength);
      scaled.energy = Math.min(1, frame.energy * strength);
      scaled.bass = Math.min(1, frame.bass * strength);
      scaled.pulse = Math.min(1.5, frame.pulse * strength);
      scaled.beat = frame.beat;
      scaled.live = frame.live;
      return scaled;
    };
    let lastBeatDrawn = 0;
    let shown = props.current.style;
    let leaving = null; // the previous style, while it fades out
    let mix = 1;
    let drawnHue = props.current.hue;
    let frameId;
    let last = performance.now();
    let time = 0;
    const draw = (now) => {
      frameId = requestAnimationFrame(draw);
      if (!visible || now - last < minFrame) return;
      const { style: name, hue, isPlaying: playing, usesAudioElement: element, onFrame: report } = props.current;
      const dt = Math.min(0.07, Math.max(0, (now - last) / 1000));
      last = now;
      const { strength = 1, speed: pace = 1, color: choice = 'song' } = props.current.prefs ?? {};
      const speed = (calm ? 0.25 : 1) * pace;
      time += dt * speed;

      const frame = shaped(analyser.read(playing, element), strength);
      const target = typeof choice === 'number' ? choice : hue;
      // Turn towards the new colour the short way round the wheel
      drawnHue += ((((target - drawnHue) % 360) + 540) % 360 - 180) * Math.min(1, dt * 4);
      const base = choice === 'rainbow' ? (now / 25) % 360 : drawnHue;
      let fade = 1; // painters take every colour from here, so this fades a whole style
      const color = (shift, light, alpha) => `hsl(${base + shift} 85% ${light}% / ${alpha * fade})`;

      if (name !== shown) {
        leaving = shown;
        shown = name;
        changes += 1;
        mix = calm ? 1 : 0;
        // A visual that comes back later starts fresh
        for (const key of memories.keys()) if (key !== name && key !== leaving) memories.delete(key);
      }
      mix = Math.min(1, mix + dt / FADE_SECONDS);
      if (mix === 1) leaving = null;

      ctx.clearRect(0, 0, w, h);
      const node = anchorRef?.current;
      let anchor;
      if (node) {
        const own = canvas.getBoundingClientRect();
        // offsetWidth ignores the beat scale transform, so the ring stays steady
        const box = node.getBoundingClientRect();
        anchor = { x: box.left + box.width / 2 - own.left, y: box.top + box.height / 2 - own.top, r: node.offsetWidth / 2 };
      }

      const scene = { w, h, frame, color, time, dt: dt * speed, stars, anchor, pointer, history, lite };
      const paint = (which, opacity, zoom) => {
        fade = opacity;
        if (!memories.has(which)) memories.set(which, {});
        scene.mem = memories.get(which);
        ctx.save();
        if (zoom !== 1) {
          const originX = anchor?.x ?? w / 2;
          const originY = anchor?.y ?? h * 0.4;
          ctx.translate(originX, originY);
          ctx.scale(zoom, zoom);
          ctx.translate(-originX, -originY);
        }
        painters[which]?.(ctx, scene);
        ctx.restore();
        fade = 1;
      };
      // Old style drifts outwards and fades while the new one grows into place
      const t = ease(mix);
      if (leaving) paint(leaving, 1 - t, 1 + t * 0.18);
      paint(name, t, 0.84 + t * 0.16);

      // The centrepiece changes along with the visual, fading across the same way
      if (props.current.core && anchor) {
        const radius = anchor.r * (0.94 + frame.bass * 0.1 + frame.pulse * 0.05);
        for (const [turn, opacity] of [[changes - 1, leaving ? 1 - t : 0], [changes, leaving ? t : 1]]) {
          if (opacity <= 0) continue;
          fade = opacity;
          ctx.save();
          cores[Math.abs(turn) % cores.length](ctx, scene, anchor.x, anchor.y, radius);
          ctx.restore();
          fade = 1;
        }
      }

      const { sparks, rings } = effects.current;
      // Every detected beat sends a ring out from the artwork
      if (props.current.beatRings && !calm && playing && frame.beat && now - lastBeatDrawn > 250) {
        lastBeatDrawn = now;
        const originX = anchor?.x ?? w / 2;
        const originY = anchor?.y ?? h * 0.36;
        rings.push({ x: originX, y: originY, age: 0, size: Math.min(w, h) * 0.17 });
        if (rings.length > 12) rings.shift();
        // Sparks fly off the artwork: more of them, faster, on a heavier beat
        if (props.current.prefs?.beatSparks && props.current.prefs.spark !== 'off') {
          const radius = Math.min(w, h) * 0.17;
          const count = Math.round((lite ? 5 : 10) + frame.bass * (lite ? 8 : 18));
          for (let i = 0; i < count; i++) {
            const angle = Math.random() * TAU;
            emit(sparks, originX + Math.cos(angle) * radius, originY + Math.sin(angle) * radius, angle, 90 + frame.bass * 220 + Math.random() * 80);
          }
        }
      }
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let i = rings.length - 1; i >= 0; i--) {
        const ring = rings[i];
        ring.age += dt;
        if (ring.age > 0.9) { rings.splice(i, 1); continue; }
        ctx.strokeStyle = color(0, 75, 1 - ring.age / 0.9);
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(ring.x, ring.y, (ring.size ?? 10) + ring.age * (ring.size ? 340 : 160), 0, TAU);
        ctx.stroke();
      }
      const chosen = props.current.prefs?.spark ?? 'dots';
      const shape = chosen === 'auto' ? AUTO_SPARKS[changes % AUTO_SPARKS.length] : chosen;
      if (shape === 'off') sparks.length = 0;
      const glyph = SPARK_GLYPHS[shape];
      if (glyph) {
        ctx.font = '16px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
      }
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.age += dt;
        if (s.age > 1.1) { sparks.splice(i, 1); continue; }
        s.vx *= 0.96;
        s.vy = s.vy * 0.96 + 140 * dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        ctx.fillStyle = color((i % 7) * 12 - 36, 72, 1 - s.age / 1.1);
        if (glyph) {
          const grow = s.size * (1.2 - s.age / 2);
          ctx.save();
          ctx.translate(s.x, s.y);
          ctx.scale(grow, grow);
          ctx.fillText(glyph, 0, 0);
          ctx.restore();
          continue;
        }
        ctx.beginPath();
        ctx.arc(s.x, s.y, 2.6 * s.size * (1 - s.age / 1.4), 0, TAU);
        ctx.fill();
      }
      ctx.restore();

      report?.(calm ? null : frame);
    };
    frameId = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(frameId);
      observer.disconnect();
      watcher.disconnect();
      window.removeEventListener('pointermove', onPointer);
    };
  }, [analyser, anchorRef]);

  return <canvas ref={canvasRef} aria-hidden="true" className={`absolute inset-0 h-full w-full ${className}`} />;
});

export default Visualizer;
