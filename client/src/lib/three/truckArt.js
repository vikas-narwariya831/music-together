import * as THREE from 'three';
import { canvasTexture, noise } from './kit';

/* Hand-painted panels in the Indian truck-art style */

const circle = (ctx, x, y, r, colour) => {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
};

function flower(ctx, x, y, size, petal, heart = '#ffd23f') {
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    ctx.fillStyle = i % 2 ? petal : '#ffffff';
    ctx.beginPath();
    ctx.ellipse(x + Math.cos(a) * size * 0.62, y + Math.sin(a) * size * 0.62, size * 0.42, size * 0.18, a, 0, Math.PI * 2);
    ctx.fill();
  }
  circle(ctx, x, y, size * 0.36, heart);
  circle(ctx, x, y, size * 0.16, '#b3201f');
}

/** Red, yellow and white scalloped frame with dots */
function border(ctx, w, h) {
  [['#b3201f', 0, 34], ['#ffd23f', 34, 10], ['#1553a6', 44, 12]].forEach(([colour, inset, width]) => {
    ctx.strokeStyle = colour;
    ctx.lineWidth = width;
    ctx.strokeRect(inset + width / 2, inset + width / 2, w - inset * 2 - width, h - inset * 2 - width);
  });
  for (let x = 24; x < w; x += 44) [17, h - 17].forEach((y) => circle(ctx, x, y, 9, '#fff'));
  for (let y = 60; y < h - 40; y += 44) [17, w - 17].forEach((x) => circle(ctx, x, y, 9, '#fff'));
}

function dust(ctx, w, h) {
  const fade = ctx.createLinearGradient(0, h * 0.65, 0, h);
  fade.addColorStop(0, 'rgba(125,95,60,0)');
  fade.addColorStop(1, 'rgba(125,95,60,0.5)');
  ctx.fillStyle = fade;
  ctx.fillRect(0, h * 0.65, w, h * 0.35);
  for (let i = 0; i < 900; i++) {
    ctx.fillStyle = `rgba(70,50,30,${noise(i, 3) * 0.28})`;
    ctx.fillRect(noise(i, 1) * w, h * (0.6 + noise(i, 2) * 0.4), 2 + noise(i, 4) * 3, 2);
  }
}

/** Text with a dark outline and drop shadow, as sign painters do it */
function lettering(ctx, text, x, y, size, fill, max) {
  ctx.font = `900 ${size}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.lineWidth = size * 0.16;
  ctx.strokeStyle = '#1b1206';
  ctx.strokeText(text, x + 3, y + 4, max);
  ctx.fillStyle = fill;
  ctx.fillText(text, x, y, max);
}

function panel(width, height, draw) {
  const texture = canvasTexture(width, height, (ctx) => {
    draw(ctx, width, height);
    border(ctx, width, height);
    dust(ctx, width, height);
  });
  texture.anisotropy = 8;
  return texture;
}

export const rearArt = () =>
  panel(900, 900, (ctx, w, h) => {
    ctx.fillStyle = '#12704a';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#ffd23f';
    ctx.beginPath();
    ctx.roundRect(90, 84, w - 180, 128, 60);
    ctx.fill();
    lettering(ctx, 'HORN OK PLEASE', w / 2, 150, 84, '#d4221c', w - 220);
    // sunburst medallion
    for (let i = 0; i < 24; i++) {
      ctx.fillStyle = i % 2 ? '#ff8c1a' : '#ffd23f';
      ctx.beginPath();
      ctx.moveTo(w / 2, 400);
      ctx.arc(w / 2, 400, 170, (i / 24) * Math.PI * 2, ((i + 1) / 24) * Math.PI * 2);
      ctx.fill();
    }
    circle(ctx, w / 2, 400, 128, '#1553a6');
    lettering(ctx, 'मेरा भारत', w / 2, 370, 56, '#fff', 220);
    lettering(ctx, 'महान', w / 2, 440, 64, '#ffd23f', 220);
    [150, w - 150].forEach((x) => {
      flower(ctx, x, 330, 82, '#ff4f8b');
      flower(ctx, x, 500, 56, '#ff8c1a');
    });
    lettering(ctx, 'बुरी नज़र वाले तेरा मुँह काला', w / 2, 630, 56, '#fff', w - 160);
    lettering(ctx, 'फिर मिलेंगे', w / 2, 712, 50, '#ffd23f', w - 300);
    ctx.fillStyle = '#fff';
    ctx.fillRect(w / 2 - 190, 758, 380, 82);
    ctx.font = '900 56px sans-serif';
    ctx.fillStyle = '#111';
    ctx.fillText('RJ 14 GA 7860', w / 2, 802, 350);
  });

export const sideArt = () =>
  panel(1800, 900, (ctx, w, h) => {
    ctx.fillStyle = '#d6561a';
    ctx.fillRect(0, 0, w, h);
    // three painted arches
    for (let i = 0; i < 3; i++) {
      const x = 330 + i * 570;
      ctx.fillStyle = '#12704a';
      ctx.beginPath();
      ctx.moveTo(x - 240, 760);
      ctx.lineTo(x - 240, 330);
      ctx.quadraticCurveTo(x, 20, x + 240, 330);
      ctx.lineTo(x + 240, 760);
      ctx.fill();
      ctx.strokeStyle = '#ffd23f';
      ctx.lineWidth = 16;
      ctx.stroke();
      flower(ctx, x, i === 1 ? 640 : 480, i === 1 ? 80 : 130, i === 1 ? '#ff8c1a' : '#ff4f8b');
    }
    lettering(ctx, 'भारत की शान', 900, 380, 92, '#fff', 440);
    lettering(ctx, 'GOODS CARRIER', 900, 490, 54, '#ffd23f', 430);
    for (let x = 80; x < w; x += 110) flower(ctx, x, 820, 34, '#1553a6');
    lettering(ctx, 'ALL INDIA PERMIT', 900, 105, 62, '#fff', 800);
  });

export const crownArt = () =>
  panel(900, 220, (ctx, w, h) => {
    ctx.fillStyle = '#1553a6';
    ctx.fillRect(0, 0, w, h);
    flower(ctx, 120, h / 2, 56, '#ff4f8b');
    flower(ctx, w - 120, h / 2, 56, '#ff4f8b');
    lettering(ctx, 'जय माता दी', w / 2, h / 2 + 4, 96, '#ffd23f', 520);
  });

export const painted = (map) => new THREE.MeshStandardMaterial({ map, roughness: 0.42, metalness: 0.15 });
