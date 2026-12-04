/**
 * The visual library. Every painter gets the same scene:
 * { ctx, w, h, frame, color(shift, light, alpha), time, dt, mem, anchor, pointer, lite }
 * `mem` is a private object per visual, for particles and history.
 * Colours must come from `color`, so crossfades and the listener's colour work.
 */
import { BAND_COUNT } from '../hooks/useAudioAnalyser';

const TAU = Math.PI * 2;

const band = (frame, i) => frame.bands[((Math.floor(i) % BAND_COUNT) + BAND_COUNT) % BAND_COUNT];
/** Spectrum mirrored around the middle: t from 0 to 1 */
const mirrored = (frame, t) => frame.bands[Math.min(BAND_COUNT - 1, Math.floor(Math.abs(t - 0.5) * 2 * (BAND_COUNT - 1)))];
/** A steady pseudo-random number for item i */
const rand = (i, salt = 1) => {
  const x = Math.sin(i * 12.9898 + salt * 78.233) * 43758.5453;
  return x - Math.floor(x);
};

/** Where radial visuals sit, and how big they may be */
const centre = ({ w, h, anchor }) => ({
  x: anchor?.x ?? w / 2,
  y: anchor?.y ?? h * 0.4,
  r: (anchor?.r ?? Math.min(w, h) * 0.18) + 12,
  max: Math.min(w * 0.48, h * 0.33),
});

const dot = (ctx, x, y, radius, fill) => {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.arc(x, y, Math.max(0.1, radius), 0, TAU);
  ctx.fill();
};

const line = (ctx, x1, y1, x2, y2, stroke, width = 1) => {
  ctx.strokeStyle = stroke;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
};

/** Path through points given by a function */
const trace = (ctx, count, point, close = false) => {
  ctx.beginPath();
  for (let i = 0; i <= count; i++) {
    const [x, y] = point(i, i / count);
    if (i) ctx.lineTo(x, y);
    else ctx.moveTo(x, y);
  }
  if (close) ctx.closePath();
};

const polygon = (ctx, x, y, radius, sides, turn) =>
  trace(ctx, sides, (i) => [x + Math.cos(turn + (i / sides) * TAU) * radius, y + Math.sin(turn + (i / sides) * TAU) * radius], true);

/** Turn a 3D point and project it onto the screen */
const project = (x, y, z, yaw, pitch) => {
  const x1 = x * Math.cos(yaw) - z * Math.sin(yaw);
  const z1 = x * Math.sin(yaw) + z * Math.cos(yaw);
  const y1 = y * Math.cos(pitch) - z1 * Math.sin(pitch);
  const z2 = y * Math.sin(pitch) + z1 * Math.cos(pitch);
  const depth = 3 / (3 - z2);
  return [x1 * depth, y1 * depth, z2, depth];
};

/** Particles that live in `mem`, created once */
const flock = (mem, count, make) => {
  if (mem.items?.length !== count) mem.items = Array.from({ length: count }, (_, i) => make(i));
  return mem.items;
};

const glow = (ctx) => { ctx.globalCompositeOperation = 'lighter'; };

export const painters = {
  /* ---------- Rings ---------- */

  ripples(ctx, s) {
    const { x, y, r, max } = centre(s);
    for (let i = 0; i < 14; i++) {
      const t = (i / 14 + s.time * 0.12) % 1;
      const value = band(s.frame, i * 4);
      ctx.strokeStyle = s.color(i * 8 - 40, 65, (1 - t) * (0.25 + value * 0.75));
      ctx.lineWidth = 1 + value * 7;
      ctx.beginPath();
      ctx.arc(x, y, r + t * max, 0, TAU);
      ctx.stroke();
    }
  },

  sunburst(ctx, s) {
    const { x, y, r, max } = centre(s);
    const rays = 48;
    for (let i = 0; i < rays; i++) {
      const value = mirrored(s.frame, i / rays);
      const from = (i / rays) * TAU + s.time * 0.1;
      const outer = r + 12 + value * max * 1.1;
      ctx.fillStyle = s.color((i % 2) * 36 - 18, 55 + value * 25, 0.15 + value * 0.65);
      ctx.beginPath();
      ctx.arc(x, y, outer, from, from + (TAU / rays) * 0.62);
      ctx.arc(x, y, r, from + (TAU / rays) * 0.62, from, true);
      ctx.fill();
    }
  },

  dothalo(ctx, s) {
    const { x, y, r, max } = centre(s);
    glow(ctx);
    for (let ring = 0; ring < 5; ring++) {
      const count = 36 + ring * 10;
      for (let i = 0; i < count; i++) {
        const value = mirrored(s.frame, i / count);
        const angle = (i / count) * TAU + s.time * (ring % 2 ? 0.25 : -0.2);
        const radius = r + 8 + ring * max * 0.17 + value * 34;
        dot(ctx, x + Math.cos(angle) * radius, y + Math.sin(angle) * radius, 1 + value * 4, s.color(ring * 22 - 44, 68, 0.25 + value * 0.75));
      }
    }
  },

  bloom(ctx, s) {
    const { x, y, r, max } = centre(s);
    glow(ctx);
    for (let layer = 0; layer < 4; layer++) {
      const petals = 5 + layer;
      const turn = s.time * (0.2 + layer * 0.08) * (layer % 2 ? 1 : -1);
      const size = r + max * 0.2 * layer + s.frame.bass * 40;
      trace(ctx, 160, (i, t) => {
        const a = t * TAU;
        const radius = size * (0.82 + 0.3 * Math.abs(Math.sin((a + turn) * petals * 0.5)) * (0.5 + s.frame.energy));
        return [x + Math.cos(a) * radius, y + Math.sin(a) * radius];
      }, true);
      ctx.fillStyle = s.color(layer * 28 - 40, 60, 0.07);
      ctx.fill();
      ctx.strokeStyle = s.color(layer * 28 - 40, 70, 0.75 - layer * 0.12);
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  },

  liquid(ctx, s) {
    const { x, y, r, max } = centre(s);
    glow(ctx);
    for (let layer = 0; layer < 3; layer++) {
      trace(ctx, 90, (i, t) => {
        const a = t * TAU;
        const wobble = Math.sin(a * 3 + s.time * 1.7 + layer * 2) * 0.5 + Math.sin(a * 5 - s.time * 1.2 + layer) * 0.35;
        const radius = r + max * 0.22 + layer * 10 + wobble * (12 + s.frame.bass * 55) + mirrored(s.frame, t) * 30;
        return [x + Math.cos(a) * radius, y + Math.sin(a) * radius];
      }, true);
      ctx.fillStyle = s.color(layer * 45 - 45, 58, 0.24);
      ctx.fill();
    }
  },

  blockring(ctx, s) {
    const { x, y, r, max } = centre(s);
    const count = 40;
    const steps = 9;
    for (let i = 0; i < count; i++) {
      const lit = Math.round(mirrored(s.frame, i / count) * steps);
      const a = (i / count) * TAU - Math.PI / 2;
      for (let n = 0; n < steps; n++) {
        const radius = r + 4 + (n / steps) * max;
        ctx.strokeStyle = s.color(n * 10 - 40, 62, n <= lit ? 0.95 - n * 0.05 : 0.07);
        ctx.lineWidth = (max / steps) * 0.65;
        ctx.beginPath();
        ctx.arc(x, y, radius, a, a + (TAU / count) * 0.72);
        ctx.stroke();
      }
    }
  },

  comets(ctx, s) {
    const { x, y, r, max } = centre(s);
    glow(ctx);
    ctx.lineCap = 'round';
    for (let i = 0; i < 14; i++) {
      const value = band(s.frame, i * 4 + 2);
      const radius = r + 8 + (i / 14) * max;
      const head = s.time * (0.5 + rand(i) * 1.4) * (i % 2 ? 1 : -1) + rand(i, 2) * TAU;
      const length = 0.4 + value * 2.4;
      for (let part = 0; part < 4; part++) {
        ctx.strokeStyle = s.color(i * 9 - 60, 65, (1 - part / 4) * (0.4 + value * 0.6));
        ctx.lineWidth = 5 - part;
        const dir = i % 2 ? -1 : 1;
        const from = head + dir * (part * length) / 4;
        ctx.beginPath();
        ctx.arc(x, y, radius, Math.min(from, from + (dir * length) / 4), Math.max(from, from + (dir * length) / 4));
        ctx.stroke();
      }
      dot(ctx, x + Math.cos(head) * radius, y + Math.sin(head) * radius, 2 + value * 5, s.color(i * 9 - 60, 82, 1));
    }
  },

  spikes(ctx, s) {
    const { x, y, r, max } = centre(s);
    glow(ctx);
    for (let layer = 0; layer < 3; layer++) {
      trace(ctx, 96, (i) => {
        const a = (i / 96) * TAU + s.time * 0.15 * (layer - 1);
        const value = mirrored(s.frame, (i % 96) / 96);
        const radius = r + 6 + layer * 14 + (i % 2 ? value * max * (1 - layer * 0.22) : 0);
        return [x + Math.cos(a) * radius, y + Math.sin(a) * radius];
      }, true);
      ctx.strokeStyle = s.color(layer * 40 - 40, 66, 0.9 - layer * 0.25);
      ctx.lineWidth = 1.8;
      ctx.stroke();
    }
  },

  atoms(ctx, s) {
    const { x, y, r, max } = centre(s);
    glow(ctx);
    for (let i = 0; i < 6; i++) {
      const value = band(s.frame, i * 7);
      const tilt = (i / 6) * Math.PI + s.time * 0.12;
      const rx = r + max * 0.65 + value * 40;
      const ry = r * 0.45 + value * 30;
      ctx.strokeStyle = s.color(i * 24 - 60, 65, 0.25 + value * 0.5);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(x, y, rx, ry, tilt, 0, TAU);
      ctx.stroke();
      for (let n = 0; n < 3; n++) {
        const a = s.time * (1.2 + i * 0.15) + (n * TAU) / 3;
        const px = Math.cos(a) * rx;
        const py = Math.sin(a) * ry;
        dot(ctx, x + px * Math.cos(tilt) - py * Math.sin(tilt), y + px * Math.sin(tilt) + py * Math.cos(tilt), 3 + value * 6, s.color(i * 24 - 60, 75, 0.95));
      }
    }
  },

  /* ---------- Waves ---------- */

  oscillo(ctx, s) {
    const { y } = centre(s);
    glow(ctx);
    for (let layer = 0; layer < 5; layer++) {
      trace(ctx, 100, (i, t) => {
        const envelope = Math.sin(t * Math.PI);
        const value = band(s.frame, layer * 8 + t * 20);
        return [t * s.w, y + Math.sin(t * (9 + layer * 3) - s.time * (3 + layer)) * envelope * (12 + value * s.h * 0.17)];
      });
      ctx.strokeStyle = s.color(layer * 30 - 60, 66, 0.9 - layer * 0.13);
      ctx.lineWidth = 3 - layer * 0.4;
      ctx.stroke();
    }
  },

  silk(ctx, s) {
    const { y } = centre(s);
    glow(ctx);
    const strands = s.lite ? 16 : 30;
    for (let n = 0; n < strands; n++) {
      const k = n / strands;
      trace(ctx, 40, (i, t) => [
        t * s.w,
        y + Math.sin(t * 4 + s.time + k * 3) * s.h * 0.09 * (0.5 + s.frame.energy * 1.6) + Math.sin(t * 7 - s.time * 1.4 + k * 6) * s.h * 0.05 * (0.4 + s.frame.bass),
      ]);
      ctx.strokeStyle = s.color(k * 110 - 55, 62, 0.28);
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
  },

  ocean(ctx, s) {
    for (let layer = 0; layer < 5; layer++) {
      const base = s.h * (0.34 + layer * 0.07);
      trace(ctx, 48, (i, t) => [
        t * s.w,
        base + Math.sin(t * (5 + layer) + s.time * (1 + layer * 0.25) * (layer % 2 ? 1 : -1)) * (10 + s.frame.bass * 34) - band(s.frame, t * 30 + layer * 6) * 40,
      ]);
      ctx.lineTo(s.w, s.h);
      ctx.lineTo(0, s.h);
      ctx.fillStyle = s.color(layer * 16 - 32, 58 - layer * 8, 0.34);
      ctx.fill();
    }
  },

  strings(ctx, s) {
    glow(ctx);
    const count = s.lite ? 16 : 28;
    for (let n = 0; n < count; n++) {
      const x = ((n + 0.5) / count) * s.w;
      const value = mirrored(s.frame, n / count);
      trace(ctx, 30, (i, t) => [x + Math.sin(t * Math.PI) * Math.sin(t * 12 + s.time * 9 + n) * value * 26, t * s.h * 0.72]);
      ctx.strokeStyle = s.color(n * 6 - 70, 60 + value * 25, 0.15 + value * 0.85);
      ctx.lineWidth = 1 + value * 2.5;
      ctx.stroke();
    }
  },

  helix(ctx, s) {
    const { y } = centre(s);
    glow(ctx);
    const count = s.lite ? 24 : 40;
    for (let i = 0; i < count; i++) {
      const t = i / (count - 1);
      const x = t * s.w;
      const value = mirrored(s.frame, t);
      const a = t * 10 + s.time * 2;
      const reach = s.h * 0.1 + value * s.h * 0.12;
      const y1 = y + Math.sin(a) * reach;
      const y2 = y - Math.sin(a) * reach;
      line(ctx, x, y1, x, y2, s.color(t * 80 - 40, 60, 0.2 + value * 0.4), 1.5);
      dot(ctx, x, y1, 3 + Math.cos(a) * 1.5 + value * 5, s.color(-40, 68, 0.9));
      dot(ctx, x, y2, 3 - Math.cos(a) * 1.5 + value * 5, s.color(60, 68, 0.9));
    }
  },

  pulsar(ctx, s) {
    const rows = s.lite ? 14 : 24;
    for (let r = 0; r < rows; r++) {
      const base = s.h * 0.18 + (r / rows) * s.h * 0.48;
      trace(ctx, 44, (i, t) => {
        const middle = Math.max(0, 1 - Math.abs(t - 0.5) * 2.6);
        const value = band(s.frame, i * 1.3 + r * 5);
        const jitter = 0.6 + 0.4 * Math.sin(i * 1.7 + r * 3 + s.time * 3);
        return [s.w * 0.08 + t * s.w * 0.84, base - middle * middle * value * jitter * s.h * 0.13];
      });
      ctx.strokeStyle = s.color(r * 5 - 60, 68, 0.75);
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }
  },

  heartbeat(ctx, s) {
    const { y } = centre(s);
    const trail = s.mem.trail || (s.mem.trail = []);
    const length = 150;
    const spike = s.frame.beat ? 1 : 0;
    s.mem.kick = Math.max(spike, (s.mem.kick || 0) - s.dt * 5);
    trail.push(Math.sin(s.time * 34) * s.mem.kick + Math.sin(s.time * 9) * s.frame.energy * 0.25);
    if (trail.length > length) trail.shift();
    glow(ctx);
    for (let layer = 0; layer < 3; layer++) {
      const base = y + (layer - 1) * s.h * 0.13;
      trace(ctx, trail.length - 1 || 1, (i) => [
        ((i + length - trail.length) / (length - 1)) * s.w,
        base - (trail[Math.max(0, i - layer * 6)] || 0) * s.h * (0.17 - Math.abs(layer - 1) * 0.07),
      ]);
      ctx.strokeStyle = s.color(layer * 30 - 30, 68, layer === 1 ? 1 : 0.35);
      ctx.lineWidth = layer === 1 ? 3 : 1.5;
      ctx.stroke();
    }
    dot(ctx, s.w - 3, y - (trail.at(-1) || 0) * s.h * 0.17, 5 + s.frame.pulse * 8, s.color(0, 80, 1));
  },

  /* ---------- Bars ---------- */

  ledwall(ctx, s) {
    const cols = s.w < 640 ? 14 : 28;
    const rows = 20;
    const slot = s.w / cols;
    const cell = (s.h * 0.55) / rows;
    for (let c = 0; c < cols; c++) {
      const lit = mirrored(s.frame, c / (cols - 1)) * rows * 1.15;
      for (let r = 0; r < rows; r++) {
        ctx.fillStyle = s.color(r * 7 - 60, 60, r < lit ? 0.9 : 0.06);
        ctx.fillRect(c * slot + 2, s.h * 0.62 - (r + 1) * cell, slot - 4, cell - 3);
      }
    }
  },

  city(ctx, s) {
    const floor = s.h * 0.64;
    const count = s.w < 640 ? 11 : 22;
    const slot = s.w / count;
    dot(ctx, s.w * 0.5, s.h * 0.2, 34 + s.frame.bass * 26, s.color(40, 70, 0.5));
    for (let i = 0; i < count; i++) {
      const value = band(s.frame, i * 2.6);
      const height = s.h * (0.08 + rand(i) * 0.16) + value * s.h * 0.2;
      const x = i * slot + 2;
      ctx.fillStyle = s.color(i * 4 - 40, 24, 0.9);
      ctx.fillRect(x, floor - height, slot - 4, height);
      for (let y = floor - height + 6; y < floor - 6; y += 11) {
        for (let wx = x + 4; wx < x + slot - 9; wx += 9) {
          if (rand(Math.round(wx * 3 + (floor - y)), i) > 0.95 - value) {
            ctx.fillStyle = s.color(rand(i, 3) * 80 - 20, 72, 0.9);
            ctx.fillRect(wx, y, 4, 5);
          }
        }
      }
      ctx.fillStyle = s.color(i * 4 - 40, 55, 0.12);
      ctx.fillRect(x, floor + 3, slot - 4, height * 0.25);
    }
  },

  mirror(ctx, s) {
    const { y } = centre(s);
    const count = s.w < 640 ? 36 : 64;
    const slot = s.w / count;
    glow(ctx);
    ctx.lineCap = 'round';
    for (let i = 0; i < count; i++) {
      const value = mirrored(s.frame, i / (count - 1));
      const x = (i + 0.5) * slot;
      const half = 3 + value * s.h * 0.25;
      line(ctx, x, y - half, x, y + half, s.color((i / count) * 120 - 60, 62, 0.35 + value * 0.65), slot * 0.5);
    }
  },

  walls(ctx, s) {
    const count = 30;
    const slot = (s.h * 0.68) / count;
    for (let i = 0; i < count; i++) {
      const value = band(s.frame, i * 2);
      const length = 6 + value * s.w * 0.46;
      ctx.fillStyle = s.color(i * 4 - 60, 60, 0.3 + value * 0.65);
      ctx.beginPath();
      ctx.roundRect(0, i * slot + 2, length, slot * 0.6, [0, 6, 6, 0]);
      ctx.roundRect(s.w - length, i * slot + 2, length, slot * 0.6, [6, 0, 0, 6]);
      ctx.fill();
    }
  },

  dotmatrix(ctx, s) {
    const cols = s.w < 640 ? 18 : 34;
    const rows = 18;
    const gx = s.w / cols;
    const gy = (s.h * 0.62) / rows;
    for (let c = 0; c < cols; c++) {
      const value = mirrored(s.frame, c / (cols - 1));
      for (let r = 0; r < rows; r++) {
        const off = Math.abs(r - rows / 2) / (rows / 2);
        const on = off < value * 1.3;
        dot(ctx, (c + 0.5) * gx, (r + 0.5) * gy, on ? Math.min(gx, gy) * 0.34 * (1.2 - off * 0.5) : 1.4, s.color(off * 90 - 30, on ? 66 : 50, on ? 0.95 : 0.16));
      }
    }
  },

  peaks(ctx, s) {
    const count = s.w < 640 ? 28 : 56;
    const slot = s.w / count;
    const floor = s.h * 0.62;
    const caps = flock(s.mem, count, () => ({ v: 0, drop: 0 }));
    for (let i = 0; i < count; i++) {
      const value = band(s.frame, (i / count) * (BAND_COUNT - 4));
      const cap = caps[i];
      if (value >= cap.v) {
        cap.v = value;
        cap.drop = 0;
      } else {
        cap.drop += s.dt * 0.9;
        cap.v = Math.max(value, cap.v - cap.drop * s.dt);
      }
      const x = i * slot + slot * 0.18;
      const height = value * s.h * 0.4;
      const fill = ctx.createLinearGradient(0, floor, 0, floor - height - 1);
      fill.addColorStop(0, s.color(-45, 45, 0.15));
      fill.addColorStop(1, s.color(20, 66, 0.95));
      ctx.fillStyle = fill;
      ctx.fillRect(x, floor - height, slot * 0.64, height);
      ctx.fillStyle = s.color(50, 80, 1);
      ctx.fillRect(x, floor - cap.v * s.h * 0.4 - 6, slot * 0.64, 3);
    }
  },

  /* ---------- Space ---------- */

  spiral(ctx, s) {
    const { x, y, max } = centre(s);
    glow(ctx);
    const count = s.lite ? 260 : 600;
    for (let i = 0; i < count; i++) {
      const t = rand(i);
      const value = band(s.frame, t * 50);
      const a = ((i % 3) * TAU) / 3 + t * 5 + s.time * (0.5 - t * 0.3) + (rand(i, 2) - 0.5) * 0.6;
      const radius = 14 + t * max * 1.35 * (1 + s.frame.bass * 0.2);
      dot(ctx, x + Math.cos(a) * radius, y + Math.sin(a) * radius * 0.72, 0.7 + value * 2.6, s.color(t * 100 - 50, 68, 0.35 + value * 0.65));
    }
  },

  warp(ctx, s) {
    const { x, y } = centre(s);
    const edge = Math.hypot(s.w, s.h) * 0.6;
    const stars = flock(s.mem, s.lite ? 110 : 240, (i) => ({ a: rand(i) * TAU, d: rand(i, 2) }));
    glow(ctx);
    stars.forEach((star, i) => {
      star.d += s.dt * (0.18 + s.frame.bass * 1.2) * (0.4 + star.d);
      if (star.d > 1) star.d = 0.05;
      const from = star.d * edge;
      const to = from + 4 + star.d * (20 + s.frame.energy * 160);
      line(ctx, x + Math.cos(star.a) * from, y + Math.sin(star.a) * from, x + Math.cos(star.a) * to, y + Math.sin(star.a) * to, s.color((i % 6) * 20 - 50, 76, Math.min(1, star.d * 2)), 0.6 + star.d * 2.4);
    });
  },

  fireworks(ctx, s) {
    const shells = s.mem.shells || (s.mem.shells = []);
    s.mem.wait = (s.mem.wait || 0) - s.dt;
    if ((s.frame.beat && s.mem.wait < 0.55) || s.mem.wait < 0) {
      s.mem.wait = 0.9;
      shells.push({ x: s.w * (0.15 + Math.random() * 0.7), y: s.h * (0.12 + Math.random() * 0.36), age: 0, hue: Math.random() * 150 - 75, size: 60 + s.frame.bass * 130 });
      if (shells.length > 7) shells.shift();
    }
    glow(ctx);
    const rays = s.lite ? 26 : 48;
    for (let i = shells.length - 1; i >= 0; i--) {
      const shell = shells[i];
      shell.age += s.dt;
      const t = shell.age / 1.6;
      if (t >= 1) { shells.splice(i, 1); continue; }
      const reach = (1 - (1 - t) ** 3) * shell.size;
      for (let n = 0; n < rays; n++) {
        const a = (n / rays) * TAU;
        const far = reach * (n % 2 ? 1 : 0.65);
        const fall = t * t * 50;
        dot(ctx, shell.x + Math.cos(a) * far, shell.y + Math.sin(a) * far + fall, 2.6 * (1 - t) + 0.5, s.color(shell.hue, 70, 1 - t));
        line(ctx, shell.x + Math.cos(a) * far * 0.8, shell.y + Math.sin(a) * far * 0.8 + fall, shell.x + Math.cos(a) * far, shell.y + Math.sin(a) * far + fall, s.color(shell.hue, 65, (1 - t) * 0.5));
      }
    }
  },

  meteors(ctx, s) {
    const items = flock(s.mem, s.lite ? 34 : 70, (i) => ({ p: rand(i), lane: rand(i, 2), speed: 0.5 + rand(i, 3) }));
    glow(ctx);
    ctx.lineCap = 'round';
    items.forEach((m, i) => {
      m.p = (m.p + s.dt * m.speed * (0.16 + s.frame.bass * 0.7)) % 1;
      const value = band(s.frame, i);
      const x = m.lane * (s.w + s.h * 0.4) - m.p * s.h * 0.4;
      const y = m.p * s.h * 0.85 - 40;
      const tail = 24 + value * 90;
      line(ctx, x, y, x + tail * 0.45, y - tail, s.color((i % 7) * 16 - 48, 64, 0.25 + value * 0.6), 1 + value * 2);
      dot(ctx, x, y, 1.5 + value * 3, s.color((i % 7) * 16 - 48, 82, 0.95));
    });
  },

  constellation(ctx, s) {
    const nodes = flock(s.mem, s.lite ? 34 : 64, (i) => ({ x: rand(i), y: rand(i, 2) * 0.72, vx: rand(i, 3) - 0.5, vy: rand(i, 4) - 0.5 }));
    const reach = Math.min(130, s.w * 0.26) * (1 + s.frame.bass * 0.5);
    glow(ctx);
    const points = nodes.map((n) => {
      const push = 0.025 + s.frame.energy * 0.12;
      n.x = (n.x + n.vx * s.dt * push + 1) % 1;
      n.y = (n.y + n.vy * s.dt * push + 0.72) % 0.72;
      return [n.x * s.w, n.y * s.h];
    });
    points.forEach(([x, y], i) => {
      for (let j = i + 1; j < points.length; j++) {
        const gap = Math.hypot(points[j][0] - x, points[j][1] - y);
        if (gap < reach) line(ctx, x, y, points[j][0], points[j][1], s.color((i % 6) * 18 - 45, 66, (1 - gap / reach) * 0.75), 1);
      }
      dot(ctx, x, y, 1.6 + band(s.frame, i) * 5, s.color((i % 6) * 18 - 45, 78, 0.95));
    });
  },

  vortex(ctx, s) {
    const { x, y, max } = centre(s);
    const items = flock(s.mem, s.lite ? 140 : 320, (i) => ({ a: rand(i) * TAU, d: rand(i, 2) }));
    glow(ctx);
    items.forEach((p, i) => {
      p.d -= s.dt * (0.06 + s.frame.energy * 0.3);
      if (p.d < 0.04) p.d += 0.96;
      p.a += s.dt * (0.3 + 0.25 / (p.d + 0.15));
      const radius = p.d * max * 1.7;
      line(ctx, x + Math.cos(p.a) * radius, y + Math.sin(p.a) * radius, x + Math.cos(p.a - 0.16) * radius * 1.03, y + Math.sin(p.a - 0.16) * radius * 1.03, s.color(p.d * 120 - 60, 68, 0.35 + band(s.frame, i) * 0.65), 1.2 + (1 - p.d) * 2);
    });
  },

  /* ---------- 3D ---------- */

  tunnel(ctx, s) {
    const { x, y } = centre(s);
    const edge = Math.hypot(s.w, s.h) * 0.55;
    glow(ctx);
    for (let i = 0; i < 18; i++) {
      const t = (i / 18 + s.time * 0.16) % 1;
      const value = band(s.frame, i * 3);
      ctx.strokeStyle = s.color(i * 7 - 60, 65, Math.min(1, t * 1.6) * (0.25 + value * 0.75));
      ctx.lineWidth = 1 + t * 5 + value * 3;
      polygon(ctx, x, y, 12 + t * t * edge, 6, s.time * 0.25 + t * 2.4);
      ctx.stroke();
    }
  },

  synthwave(ctx, s) {
    const horizon = s.h * 0.4;
    const cx = s.w / 2;
    const sun = Math.min(s.w, s.h) * 0.22 * (1 + s.frame.bass * 0.14);
    ctx.save();
    ctx.beginPath();
    for (let slat = 0; slat < 12; slat++) ctx.rect(cx - sun * 1.2, horizon - sun * 1.5 + slat * sun * 0.13, sun * 2.4, sun * (0.125 - slat * 0.006));
    ctx.clip();
    const fill = ctx.createLinearGradient(0, horizon - sun * 1.4, 0, horizon);
    fill.addColorStop(0, s.color(55, 68, 0.95));
    fill.addColorStop(1, s.color(-35, 55, 0.95));
    dot(ctx, cx, horizon - sun * 0.45, sun, fill);
    ctx.restore();
    glow(ctx);
    line(ctx, 0, horizon, s.w, horizon, s.color(0, 70, 0.9), 2);
    for (let i = 0; i < 14; i++) {
      const t = (i / 14 + s.time * 0.22) % 1;
      const y = horizon + t * t * s.h * 0.32;
      line(ctx, 0, y, s.w, y, s.color(0, 62, 0.15 + t * 0.7), 1 + t * 1.5);
    }
    for (let i = -10; i <= 10; i++) line(ctx, cx + i * s.w * 0.025, horizon, cx + i * s.w * 0.22, horizon + s.h * 0.32, s.color(i * 3, 62, 0.35 + band(s.frame, Math.abs(i) * 5) * 0.65), 1.2);
    for (const side of [-1, 1]) {
      trace(ctx, 20, (i, t) => [cx + side * (s.w * 0.2 + t * s.w * 0.34), horizon - band(s.frame, i * 2.5) * s.h * 0.12 * Math.sin(t * Math.PI)]);
      ctx.strokeStyle = s.color(-60, 66, 0.9);
      ctx.stroke();
    }
  },

  cube(ctx, s) {
    const { x, y, max } = centre(s);
    const corners = [[-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1], [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]];
    const edges = [0, 1, 1, 2, 2, 3, 3, 0, 4, 5, 5, 6, 6, 7, 7, 4, 0, 4, 1, 5, 2, 6, 3, 7];
    glow(ctx);
    for (let layer = 0; layer < 3; layer++) {
      const size = max * (0.3 + layer * 0.24) * (1 + band(s.frame, layer * 8) * 0.35);
      const points = corners.map(([a, b, c]) => project(a * 0.7, b * 0.7, c * 0.7, s.time * (0.5 - layer * 0.12) + layer, s.time * 0.33 + layer * 0.7));
      for (let i = 0; i < edges.length; i += 2) {
        const a = points[edges[i]];
        const b = points[edges[i + 1]];
        line(ctx, x + a[0] * size, y + a[1] * size, x + b[0] * size, y + b[1] * size, s.color(layer * 45 - 45, 68, 0.45 + (a[2] + 1) * 0.25), 2 + s.frame.pulse * 2);
      }
      points.forEach((p) => dot(ctx, x + p[0] * size, y + p[1] * size, 2 + s.frame.bass * 5, s.color(layer * 45 - 45, 80, 0.9)));
    }
  },

  donut(ctx, s) {
    const { x, y, max } = centre(s);
    const rings = s.lite ? 36 : 56;
    const sides = s.lite ? 10 : 16;
    glow(ctx);
    for (let i = 0; i < rings; i++) {
      const u = (i / rings) * TAU;
      const value = mirrored(s.frame, i / rings);
      for (let j = 0; j < sides; j++) {
        const v = (j / sides) * TAU + s.time;
        const tube = 0.26 + value * 0.2;
        const [px, py, pz, depth] = project((1 + tube * Math.cos(v)) * Math.cos(u), tube * Math.sin(v), (1 + tube * Math.cos(v)) * Math.sin(u), s.time * 0.35, 0.85 + Math.sin(s.time * 0.3) * 0.3);
        dot(ctx, x + px * max * 0.82, y + py * max * 0.82, (0.7 + value * 1.8) * depth, s.color(value * 90 - 40, 66, 0.25 + (pz + 1.4) * 0.24));
      }
    }
  },

  carousel(ctx, s) {
    const { x, y, max } = centre(s);
    const count = s.lite ? 32 : 52;
    const posts = [];
    for (let i = 0; i < count; i++) {
      const a = (i / count) * TAU + s.time * 0.4;
      const value = mirrored(s.frame, i / count);
      const depth = 2.8 / (2.8 - Math.sin(a));
      posts.push({ px: x + Math.cos(a) * max * 0.92 * depth, base: y + Math.sin(a) * max * 0.32 * depth + max * 0.3, height: (8 + value * max * 0.95) * depth, depth, value, i });
    }
    glow(ctx);
    ctx.lineCap = 'round';
    posts.sort((a, b) => a.depth - b.depth).forEach((p) => {
      line(ctx, p.px, p.base, p.px, p.base - p.height, s.color(p.value * 90 - 40, 62, Math.min(1, p.depth * 0.6)), 4 * p.depth);
      dot(ctx, p.px, p.base - p.height - 5, 2 * p.depth, s.color(p.value * 90 - 40, 82, 0.9));
    });
  },

  /* ---------- Shapes ---------- */

  mandala(ctx, s) {
    const { x, y, max } = centre(s);
    const arms = 12;
    glow(ctx);
    ctx.translate(x, y);
    ctx.rotate(s.time * 0.08);
    for (let arm = 0; arm < arms; arm++) {
      ctx.save();
      ctx.rotate((arm / arms) * TAU);
      if (arm % 2) ctx.scale(1, -1);
      for (let i = 1; i < 8; i++) {
        const value = band(s.frame, i * 6);
        const d = (i / 8) * max * 1.15;
        ctx.strokeStyle = s.color(i * 16 - 60, 66, 0.3 + value * 0.7);
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(d, value * 60 * Math.sin(s.time + i), d * Math.cos(0.26), d * Math.sin(0.26));
        ctx.stroke();
        dot(ctx, d, value * 16, 1 + value * 6, s.color(i * 16 - 60, 72, 0.75));
      }
      ctx.restore();
    }
  },

  hive(ctx, s) {
    const size = s.w < 640 ? 24 : 32;
    const { x: cx, y: cy } = centre(s);
    for (let row = 0, y = 0; y < s.h * 0.74; row++, y += size * 1.5) {
      for (let x = row % 2 ? size * 0.87 : 0; x < s.w + size; x += size * 1.74) {
        const distance = Math.hypot(x - cx, y - cy);
        const value = band(s.frame, distance / 8);
        const wave = Math.max(0, Math.sin(distance * 0.035 - s.time * 4));
        const lit = value * (0.35 + wave);
        polygon(ctx, x, y, size * (0.62 + lit * 0.32), 6, Math.PI / 6);
        ctx.fillStyle = s.color(distance * 0.25 - 60, 58, lit * 0.8);
        ctx.fill();
        ctx.strokeStyle = s.color(distance * 0.25 - 60, 66, 0.12 + lit * 0.6);
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    }
  },

  mosaic(ctx, s) {
    const cols = s.w < 640 ? 9 : 18;
    const size = s.w / cols;
    const rows = Math.ceil((s.h * 0.72) / size);
    for (let c = 0; c < cols; c++) {
      for (let r = 0; r < rows; r++) {
        const i = c * 31 + r;
        const value = band(s.frame, rand(i) * 40);
        const flicker = 0.5 + 0.5 * Math.sin(s.time * (1 + rand(i, 2) * 3) + rand(i, 3) * TAU);
        const grow = 0.45 + value * 0.5;
        ctx.fillStyle = s.color(rand(i, 4) * 100 - 50, 52 + value * 20, 0.05 + value * flicker * 0.75);
        ctx.beginPath();
        ctx.roundRect(c * size + (size * (1 - grow)) / 2, r * size + (size * (1 - grow)) / 2, size * grow, size * grow, 6);
        ctx.fill();
      }
    }
  },

  lissajous(ctx, s) {
    const { x, y, max } = centre(s);
    glow(ctx);
    for (let layer = 0; layer < 4; layer++) {
      const value = band(s.frame, layer * 10);
      const size = max * (0.55 + layer * 0.17) * (1 + value * 0.25);
      trace(ctx, 220, (i, t) => [
        x + Math.sin(t * TAU * (3 + layer) + s.time * 0.8) * size,
        y + Math.sin(t * TAU * (2 + layer) + s.time * 0.23 * layer) * size * 0.82,
      ]);
      ctx.strokeStyle = s.color(layer * 38 - 56, 66, 0.35 + value * 0.5);
      ctx.lineWidth = 1.2 + value * 2.5;
      ctx.stroke();
    }
  },

  sunflower(ctx, s) {
    const { x, y, max } = centre(s);
    const count = s.lite ? 220 : 480;
    glow(ctx);
    for (let i = 0; i < count; i++) {
      const t = i / count;
      const value = band(s.frame, t * 55);
      const a = i * 2.39996 + s.time * 0.2;
      const radius = Math.sqrt(t) * max * 1.25 * (1 + s.frame.bass * 0.14);
      dot(ctx, x + Math.cos(a) * radius, y + Math.sin(a) * radius, 1 + t * 2 + value * 5, s.color(t * 130 - 65, 64, 0.3 + value * 0.7));
    }
  },

  prism(ctx, s) {
    const { x, y, max } = centre(s);
    glow(ctx);
    for (let i = 0; i < 16; i++) {
      const value = band(s.frame, i * 3.5);
      ctx.strokeStyle = s.color(i * 11 - 80, 66, 0.2 + value * 0.8);
      ctx.lineWidth = 1 + value * 3;
      polygon(ctx, x, y, (0.14 + i * 0.085) * max + value * 28, 3, s.time * 0.3 + i * 0.14 * (1 + s.frame.bass) - Math.PI / 2);
      ctx.stroke();
    }
  },

  spirograph(ctx, s) {
    const { x, y, max } = centre(s);
    glow(ctx);
    for (let layer = 0; layer < 3; layer++) {
      const k = 0.23 + layer * 0.14 + Math.sin(s.time * 0.12 + layer) * 0.04;
      const pen = 0.55 + band(s.frame, layer * 12) * 0.45;
      trace(ctx, s.lite ? 260 : 420, (i, t) => {
        const a = t * TAU * 11;
        const turn = ((1 - k) / k) * a;
        return [
          x + ((1 - k) * Math.cos(a + s.time * 0.2) + pen * k * Math.cos(turn)) * max * 1.15,
          y + ((1 - k) * Math.sin(a + s.time * 0.2) - pen * k * Math.sin(turn)) * max * 1.15,
        ];
      });
      ctx.strokeStyle = s.color(layer * 55 - 55, 66, 0.55);
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  },

  /* ---------- Nature ---------- */

  bubbles(ctx, s) {
    const items = flock(s.mem, s.lite ? 28 : 55, (i) => ({ x: rand(i), y: rand(i, 2), size: 6 + rand(i, 3) * 24 }));
    items.forEach((b, i) => {
      const value = band(s.frame, i * 1.2);
      b.y -= s.dt * (0.05 + value * 0.2) * (14 / b.size + 0.4);
      if (b.y < -0.08) b.y = 0.8;
      const x = b.x * s.w + Math.sin(s.time + i) * 18;
      const radius = b.size * (0.7 + value * 1.1);
      dot(ctx, x, b.y * s.h, radius, s.color((i % 6) * 20 - 50, 62, 0.1 + value * 0.2));
      ctx.strokeStyle = s.color((i % 6) * 20 - 50, 74, 0.7);
      ctx.lineWidth = 1.2;
      ctx.stroke();
      dot(ctx, x - radius * 0.35, b.y * s.h - radius * 0.35, radius * 0.15, s.color(0, 92, 0.8));
    });
  },

  rain(ctx, s) {
    const drops = flock(s.mem, s.lite ? 60 : 130, (i) => ({ x: rand(i), y: rand(i, 2), speed: 0.6 + rand(i, 3) * 0.8 }));
    const floor = s.h * 0.6;
    glow(ctx);
    drops.forEach((d, i) => {
      const value = band(s.frame, i);
      d.y += s.dt * d.speed * (0.55 + s.frame.energy);
      const depth = rand(i, 4) * s.h * 0.1;
      const x = d.x * s.w;
      const y = d.y * s.h;
      if (y > floor + depth + 30) {
        d.y = -rand(i, 5) * 0.2;
        d.x = Math.random();
      } else if (y > floor + depth) {
        const t = (y - floor - depth) / 30;
        ctx.strokeStyle = s.color(0, 72, (1 - t) * 0.8);
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.ellipse(x, floor + depth, 4 + t * (18 + s.frame.bass * 30), 1 + t * 6, 0, 0, TAU);
        ctx.stroke();
      } else {
        line(ctx, x, y - 10 - value * 40, x, y, s.color((i % 5) * 14 - 28, 70, 0.3 + value * 0.6), 1.4);
      }
    });
  },

  fireflies(ctx, s) {
    const items = flock(s.mem, s.lite ? 45 : 90, (i) => ({ x: rand(i), y: rand(i, 2) * 0.72, phase: rand(i, 3) * TAU }));
    glow(ctx);
    items.forEach((f, i) => {
      const value = band(s.frame, i);
      const x = f.x * s.w + Math.sin(s.time * (0.3 + rand(i, 4) * 0.5) + f.phase) * 46;
      const y = f.y * s.h + Math.cos(s.time * (0.25 + rand(i, 5) * 0.4) + f.phase) * 34;
      const blink = Math.max(0, Math.sin(s.time * 1.6 + f.phase)) * 0.6 + value * 0.7;
      dot(ctx, x, y, 7 + value * 16, s.color((i % 4) * 16 - 24, 62, blink * 0.16));
      dot(ctx, x, y, 1.6 + value * 2.4, s.color((i % 4) * 16 - 24, 82, 0.25 + blink));
    });
  },

  snow(ctx, s) {
    const flakes = flock(s.mem, s.lite ? 36 : 70, (i) => ({ x: rand(i), y: rand(i, 2) * 0.8, size: 3 + rand(i, 3) * 7 }));
    ctx.lineCap = 'round';
    flakes.forEach((f, i) => {
      const value = band(s.frame, i);
      f.y += s.dt * (0.03 + f.size * 0.006 + s.frame.energy * 0.08);
      if (f.y > 0.8) f.y = -0.04;
      const x = f.x * s.w + Math.sin(s.time * 0.8 + i) * 22;
      const y = f.y * s.h;
      const size = f.size * (1 + value * 1.2);
      const turn = s.time * (i % 2 ? 0.6 : -0.6) + i;
      for (let arm = 0; arm < 3; arm++) {
        const a = turn + (arm * Math.PI) / 3;
        line(ctx, x - Math.cos(a) * size, y - Math.sin(a) * size, x + Math.cos(a) * size, y + Math.sin(a) * size, s.color((i % 5) * 10 - 20, 84, 0.35 + value * 0.55), 1.3);
      }
    });
  },

  flames(ctx, s) {
    const items = flock(s.mem, s.lite ? 90 : 190, (i) => ({ x: rand(i), age: rand(i, 2) }));
    const floor = s.h * 0.66;
    glow(ctx);
    items.forEach((p, i) => {
      const value = mirrored(s.frame, p.x);
      p.age += s.dt * (0.45 + rand(i, 3) * 0.6);
      if (p.age > 1) {
        p.age = 0;
        p.x = Math.random();
      }
      const x = p.x * s.w + Math.sin(p.age * 8 + i) * 12 * p.age;
      const y = floor - p.age * s.h * (0.14 + value * 0.4);
      dot(ctx, x, y, (1 - p.age) * (7 + value * 18), s.color(45 - p.age * 90, 58, (1 - p.age) * 0.4));
    });
  },

  love(ctx, s) {
    const items = flock(s.mem, s.lite ? 22 : 40, (i) => ({ x: rand(i), y: rand(i, 2) * 0.8, size: 12 + rand(i, 3) * 26 }));
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    items.forEach((p, i) => {
      const value = band(s.frame, i * 1.5);
      p.y -= s.dt * (0.04 + value * 0.14);
      if (p.y < -0.05) p.y = 0.78;
      ctx.save();
      ctx.translate(p.x * s.w + Math.sin(s.time + i) * 20, p.y * s.h);
      ctx.rotate(Math.sin(s.time * 0.9 + i) * 0.35);
      const grow = 1 + value * 0.9 + s.frame.pulse * 0.25;
      ctx.scale(grow, grow);
      ctx.font = `${Math.round(p.size)}px sans-serif`;
      ctx.fillStyle = s.color((i % 5) * 16 - 40, 66, 0.3 + value * 0.65);
      ctx.fillText('♥︎', 0, 0);
      ctx.restore();
    });
  },

  confetti(ctx, s) {
    const items = flock(s.mem, s.lite ? 70 : 150, (i) => ({ x: rand(i), y: rand(i, 2) * 0.8, spin: rand(i, 3) * TAU }));
    items.forEach((p, i) => {
      const value = band(s.frame, i);
      p.y += s.dt * (0.05 + rand(i, 4) * 0.09 + s.frame.bass * 0.25);
      p.spin += s.dt * (2 + value * 8);
      if (p.y > 0.8) p.y = -0.05;
      ctx.save();
      ctx.translate(p.x * s.w + Math.sin(p.spin * 0.5) * 14, p.y * s.h);
      ctx.rotate(p.spin);
      ctx.fillStyle = s.color(rand(i, 5) * 300 - 150, 64, 0.5 + value * 0.5);
      ctx.fillRect(-4 - value * 3, -2, 8 + value * 6, 4 * Math.abs(Math.cos(p.spin * 1.7)) + 1);
      ctx.restore();
    });
  },

  lightning(ctx, s) {
    const { x, y, r, max } = centre(s);
    s.mem.seed = (s.mem.seed || 1) + (s.frame.beat ? 7 : 0);
    s.mem.clock = (s.mem.clock || 0) + s.dt;
    if (s.mem.clock > 0.11) {
      s.mem.clock = 0;
      s.mem.seed += 1;
    }
    glow(ctx);
    for (let b = 0; b < 11; b++) {
      const value = band(s.frame, b * 5);
      const a = (b / 11) * TAU + s.time * 0.15;
      const reach = max * (0.35 + value * 1.1);
      trace(ctx, 8, (i, t) => {
        const jag = (rand(b * 17 + i, s.mem.seed) - 0.5) * 34 * t;
        const d = r + t * reach;
        return [x + Math.cos(a) * d - Math.sin(a) * jag, y + Math.sin(a) * d + Math.cos(a) * jag];
      });
      ctx.strokeStyle = s.color(b * 8 - 40, 64, 0.2 + value * 0.3);
      ctx.lineWidth = 6;
      ctx.stroke();
      ctx.strokeStyle = s.color(b * 8 - 40, 86, 0.35 + value * 0.65);
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
  },
};

/**
 * What sits in the middle in place of the song's picture. Each one keeps inside
 * the circle of radius `r`, so the ring-shaped visuals still wrap around it.
 */
export const cores = [
  // Glowing orb with colour moving inside it
  function orb(ctx, s, x, y, r) {
    const body = ctx.createRadialGradient(x - r * 0.25, y - r * 0.3, r * 0.05, x, y, r);
    body.addColorStop(0, s.color(40, 82, 0.95));
    body.addColorStop(0.55, s.color(0, 52, 0.8));
    body.addColorStop(1, s.color(-45, 28, 0.55));
    dot(ctx, x, y, r, body);
    glow(ctx);
    for (let i = 0; i < 3; i++) {
      const a = s.time * (0.9 + i * 0.35) + (i * TAU) / 3;
      const reach = r * (0.3 + s.frame.bass * 0.2);
      dot(ctx, x + Math.cos(a) * reach, y + Math.sin(a * 1.3) * reach, r * (0.22 + band(s.frame, i * 9) * 0.2), s.color(i * 55 - 55, 66, 0.35));
    }
  },
  // Waves rolling inside a glass ball
  function glass(ctx, s, x, y, r) {
    dot(ctx, x, y, r, s.color(-20, 12, 0.85));
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.clip();
    glow(ctx);
    for (let layer = 0; layer < 3; layer++) {
      const level = y + r * (0.25 - s.frame.energy * 0.6 + layer * 0.12);
      trace(ctx, 36, (i, t) => [
        x - r + t * r * 2,
        level + Math.sin(t * (6 + layer * 2) + s.time * (2.4 + layer) * (layer % 2 ? 1 : -1)) * r * (0.06 + s.frame.bass * 0.18),
      ]);
      ctx.lineTo(x + r, y + r);
      ctx.lineTo(x - r, y + r);
      ctx.fillStyle = s.color(layer * 40 - 40, 58, 0.45);
      ctx.fill();
    }
  },
  // Round equaliser pointing at the middle
  function iris(ctx, s, x, y, r) {
    dot(ctx, x, y, r, s.color(-30, 10, 0.75));
    glow(ctx);
    ctx.lineCap = 'round';
    for (let i = 0; i < 56; i++) {
      const value = mirrored(s.frame, i / 56);
      const a = (i / 56) * TAU - s.time * 0.25;
      const inner = r * (0.86 - value * 0.55);
      line(ctx, x + Math.cos(a) * r * 0.9, y + Math.sin(a) * r * 0.9, x + Math.cos(a) * inner, y + Math.sin(a) * inner, s.color((i / 56) * 100 - 50, 66, 0.45 + value * 0.55), Math.max(2, r * 0.045));
    }
    dot(ctx, x, y, r * (0.12 + s.frame.pulse * 0.14), s.color(0, 82, 0.95));
  },
  // Turning ball of dots
  function atom(ctx, s, x, y, r) {
    glow(ctx);
    for (let i = 0; i < 190; i++) {
      const lat = 1 - (i / 189) * 2;
      const ring = Math.sqrt(1 - lat * lat);
      const a = i * 2.39996;
      const value = band(s.frame, Math.abs(lat) * 50);
      const [px, py, pz] = project(Math.cos(a) * ring, lat, Math.sin(a) * ring, s.time * 0.6, 0.45);
      const size = r * (0.66 + value * 0.2);
      dot(ctx, x + px * size, y + py * size, 1 + (pz + 1) * 0.9 + value * 2, s.color(lat * 60, 70, 0.3 + (pz + 1) * 0.35));
    }
  },
];

/**
 * [id, name, art layout]. Layout: 'disc' = spinning round art with the visual
 * around it, 'mini' = small art so the middle stays visible, 'card' = square art.
 */
export const VISUAL_GROUPS = [
  ['Rings', [
    ['orbit', 'Orbit', 'disc'], ['ripples', 'Ripples', 'disc'], ['sunburst', 'Sunburst', 'disc'], ['dothalo', 'Dot Halo', 'disc'],
    ['bloom', 'Bloom', 'disc'], ['liquid', 'Liquid', 'disc'], ['blockring', 'Block Ring', 'disc'], ['comets', 'Comets', 'disc'],
    ['spikes', 'Spikes', 'disc'], ['atoms', 'Atoms', 'disc'],
  ]],
  ['Waves', [
    ['aurora', 'Aurora', 'card'], ['oscillo', 'Oscillo', 'mini'], ['silk', 'Silk', 'mini'], ['ocean', 'Ocean', 'card'],
    ['strings', 'Strings', 'card'], ['helix', 'Helix', 'mini'], ['pulsar', 'Pulsar', 'mini'], ['heartbeat', 'Heartbeat', 'mini'],
  ]],
  ['Bars', [
    ['bars', 'Spectrum', 'card'], ['ledwall', 'LED Wall', 'card'], ['city', 'City', 'mini'], ['mirror', 'Mirror', 'mini'],
    ['walls', 'Walls', 'card'], ['dotmatrix', 'Dot Matrix', 'mini'], ['peaks', 'Peaks', 'card'],
  ]],
  ['Space', [
    ['galaxy', 'Galaxy', 'card'], ['spiral', 'Spiral', 'mini'], ['warp', 'Warp', 'mini'], ['fireworks', 'Fireworks', 'card'],
    ['meteors', 'Meteors', 'card'], ['constellation', 'Constellation', 'card'], ['vortex', 'Vortex', 'mini'],
  ]],
  ['3D', [
    ['sphere', 'Sphere', 'mini'], ['terrain', 'Terrain', 'card'], ['tunnel', 'Tunnel', 'mini'], ['synthwave', 'Synthwave', 'mini'],
    ['cube', 'Cube', 'mini'], ['donut', 'Donut', 'mini'], ['carousel', 'Carousel', 'mini'],
  ]],
  ['Shapes', [
    ['mandala', 'Mandala', 'mini'], ['hive', 'Hive', 'card'], ['mosaic', 'Mosaic', 'card'], ['lissajous', 'Lissajous', 'mini'],
    ['sunflower', 'Sunflower', 'mini'], ['prism', 'Prism', 'mini'], ['spirograph', 'Spirograph', 'mini'],
  ]],
  ['Nature', [
    ['bubbles', 'Bubbles', 'card'], ['rain', 'Rain', 'card'], ['fireflies', 'Fireflies', 'card'], ['snow', 'Snow', 'card'],
    ['flames', 'Flames', 'card'], ['love', 'Love', 'card'], ['confetti', 'Confetti', 'card'], ['lightning', 'Lightning', 'disc'],
  ]],
];

export const VISUALS = VISUAL_GROUPS.flatMap(([, list]) => list);
