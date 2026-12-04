import { useEffect, useState } from 'react';

const cache = new Map(); // image src -> hue, or null when the art has no real colour

const hashHue = (text) => {
  let hash = 0;
  for (let i = 0; i < text.length; i++) hash = (hash * 31 + text.charCodeAt(i)) >>> 0;
  return hash % 360;
};

const toRgb = (hue, saturation = 0.72, light = 0.55) => {
  const a = saturation * Math.min(light, 1 - light);
  const channel = (n) => {
    const k = (n + hue / 30) % 12;
    return Math.round(255 * (light - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))));
  };
  return `${channel(0)} ${channel(8)} ${channel(4)}`;
};

/** The strongest colour family in the picture, rather than a muddy average */
function dominantHue(data) {
  const bins = new Array(18).fill(0);
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const max = Math.max(r, g, b);
    const d = max - Math.min(r, g, b);
    if (max < 50 || d / max < 0.3) continue; // near black or grey
    const h = max === r ? (g - b) / d : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
    bins[Math.floor((((h * 60 + 360) % 360) / 20)) % 18] += (d / 255) ** 2;
  }
  const best = bins.indexOf(Math.max(...bins));
  return bins[best] > 3 ? best * 20 + 10 : null;
}

/**
 * A vivid "r g b" for the song: taken from its artwork, or derived from its name
 * when the art is colourless or its host blocks reading.
 */
export function useArtworkColor(src, seed = '') {
  const [result, setResult] = useState({ src: '', hue: null });

  useEffect(() => {
    if (!src) return;
    let cancelled = false;
    const publish = (hue) => {
      if (!cancelled) setResult({ src, hue });
    };
    if (cache.has(src)) {
      queueMicrotask(() => publish(cache.get(src)));
      return () => { cancelled = true; };
    }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const size = 32;
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = size;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        ctx.drawImage(img, 0, 0, size, size);
        const hue = dominantHue(ctx.getImageData(0, 0, size, size).data);
        cache.set(src, hue);
        publish(hue);
      } catch {
        /* tainted canvas */
      }
    };
    img.src = src;
    return () => { cancelled = true; };
  }, [src]);

  const hue = result.src === src ? result.hue : null;
  return toRgb(hue ?? hashHue(seed || src || ''));
}
