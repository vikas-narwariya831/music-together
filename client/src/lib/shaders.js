/*
 * Full-screen cinematic scenes. Each one is a fragment shader body that sets `col`.
 * Available: uv (centred, height = 1), t (seconds), beat and bass (0..1), m (pointer, -0.5..0.5)
 */

const HEADER = `
precision highp float;
uniform vec2 R;
uniform float t;
uniform float beat;
uniform float bass;
uniform vec2 m;

float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 6; i++) { v += a * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p; a *= 0.5; }
  return v;
}
float stars(vec2 p, float density) {
  vec2 cell = floor(p * density);
  vec2 f = fract(p * density) - 0.5;
  float h = hash(cell);
  vec2 offset = (vec2(hash(cell + 3.1), hash(cell + 7.7)) - 0.5) * 0.7;
  float twinkle = 0.65 + 0.35 * sin(t * 3.0 + h * 40.0);
  return step(0.9, h) * smoothstep(0.09, 0.0, length(f - offset)) * twinkle;
}
`;

const BODIES = {
  nebula: `
  vec2 p = uv * 1.6 + m * 0.3;
  vec2 q = vec2(fbm(p + t * 0.03), fbm(p + vec2(5.2, 1.3) - t * 0.02));
  float n = fbm(p + 2.2 * q);
  col = mix(vec3(0.01, 0.0, 0.04), vec3(0.28, 0.06, 0.45), smoothstep(0.25, 0.75, n));
  col = mix(col, vec3(0.05, 0.4, 0.7), smoothstep(0.45, 0.95, q.x) * 0.7);
  col += vec3(1.0, 0.45, 0.5) * pow(max(n - 0.45, 0.0) * 2.2, 3.0) * (0.8 + beat);
  float core = length(uv - vec2(0.05, 0.08));
  col += vec3(1.0, 0.8, 0.65) * (0.025 + 0.03 * beat) / (core + 0.03) * 0.5;
  for (float i = 1.0; i < 4.0; i++) col += stars(uv + m * 0.05 * i + vec2(t * 0.004 * i, i), 14.0 * i) * (1.2 - i * 0.2);
  `,

  aurora: `
  col = mix(vec3(0.03, 0.09, 0.13), vec3(0.0, 0.01, 0.05), clamp(uv.y + 0.4, 0.0, 1.0));
  col += stars(uv + m * 0.02, 30.0) * smoothstep(-0.05, 0.25, uv.y);
  for (float i = 0.0; i < 4.0; i++) {
    float x = uv.x * (1.3 + i * 0.35) + i * 3.7 + m.x * 0.2;
    float edge = 0.02 + i * 0.07 + 0.16 * (fbm(vec2(x + t * 0.05, t * 0.04 + i)) - 0.5);
    float up = uv.y - edge;
    float curtain = smoothstep(-0.015, 0.02, up) * exp(-up * (5.5 - bass * 2.0));
    float rays = 0.45 + 0.75 * noise(vec2(x * 22.0 + t * 0.4, i));
    vec3 hue = mix(vec3(0.1, 1.0, 0.55), vec3(0.55, 0.25, 1.0), clamp(up * 3.0 + i * 0.18, 0.0, 1.0));
    col += hue * curtain * rays * (0.38 + beat * 0.25);
  }
  float ridge = -0.17 + 0.2 * (fbm(vec2(uv.x * 2.2 + 3.0, 0.5)) - 0.5);
  if (uv.y < ridge) col = vec3(0.008, 0.02, 0.035) + vec3(0.02, 0.09, 0.07) * smoothstep(ridge - 0.12, ridge, uv.y);
  if (uv.y < -0.27) {
    float ripple = noise(vec2(uv.x * 14.0, uv.y * 160.0 - t * 1.5));
    col = vec3(0.01, 0.05, 0.07) + vec3(0.04, 0.35, 0.25) * pow(ripple, 3.0) * (0.7 + beat);
  }
  `,

  synthwave: `
  float horizon = -0.08;
  if (uv.y > horizon) {
    col = mix(vec3(0.95, 0.25, 0.5), vec3(0.05, 0.01, 0.16), smoothstep(horizon, 0.45, uv.y));
    col += stars(uv, 34.0) * smoothstep(0.12, 0.4, uv.y);
    vec2 s = uv - vec2(m.x * 0.05, 0.1);
    float d = length(s);
    float sun = smoothstep(0.222, 0.218, d);
    float cuts = step(0.0, sin((s.y + t * 0.02) * 130.0) + s.y * 11.0 + 0.3);
    col = mix(col, mix(vec3(1.0, 0.15, 0.55), vec3(1.0, 0.85, 0.2), smoothstep(-0.2, 0.2, s.y)), sun * cuts);
    col += vec3(1.0, 0.3, 0.5) * exp(-max(d - 0.22, 0.0) * 9.0) * (0.25 + beat * 0.35) * (1.0 - sun);
    float ridge = horizon + abs(uv.x) * 0.16 * fbm(vec2(uv.x * 7.0, 2.0)) * smoothstep(0.15, 0.6, abs(uv.x)) * 2.0;
    if (uv.y < ridge) col = vec3(0.07, 0.01, 0.16) + vec3(0.9, 0.2, 0.8) * smoothstep(0.006, 0.0, ridge - uv.y);
  } else {
    float depth = 0.12 / (horizon - uv.y);
    vec2 g = vec2((uv.x + m.x * 0.1) * depth * 5.0, depth * 4.0 + t * 2.2);
    vec2 line = abs(fract(g) - 0.5);
    float width = 0.02 + depth * 0.025;
    float grid = max(smoothstep(0.5 - width, 0.5, line.x), smoothstep(0.5 - width, 0.5, line.y));
    col = vec3(0.04, 0.0, 0.1) + mix(vec3(1.0, 0.1, 0.7), vec3(0.1, 0.8, 1.0), clamp(depth * 0.4, 0.0, 1.0)) * grid * (0.8 + beat * 0.7) * exp(-depth * 0.18);
    col += vec3(1.0, 0.35, 0.55) * exp(-(horizon - uv.y) * 22.0);
  }
  `,

  ocean: `
  float horizon = 0.0;
  vec2 sunAt = vec2(m.x * 0.15, 0.07);
  vec3 sky = mix(vec3(1.0, 0.52, 0.22), vec3(0.12, 0.13, 0.35), smoothstep(0.0, 0.42, uv.y));
  float sunD = length(uv - sunAt);
  sky += vec3(1.0, 0.75, 0.4) * (exp(-sunD * 9.0) * 0.7 + smoothstep(0.062, 0.056, sunD));
  float cloud = smoothstep(0.45, 0.8, fbm(vec2(uv.x * 2.2 + t * 0.015, uv.y * 9.0)));
  sky = mix(sky, vec3(0.5, 0.18, 0.28) + vec3(0.8, 0.35, 0.2) * exp(-sunD * 3.0), cloud * smoothstep(0.02, 0.18, uv.y) * 0.8);
  if (uv.y > horizon) col = sky;
  else {
    float depth = 0.09 / (horizon - uv.y + 0.004);
    vec2 w = vec2(uv.x * depth * 7.0, depth * 7.0 + t * 0.7);
    float wave = fbm(w) - fbm(w * 1.7 - vec2(t * 0.5, 0.0));
    vec3 water = mix(vec3(0.02, 0.07, 0.14), vec3(0.75, 0.33, 0.22), exp(-(horizon - uv.y) * 7.0));
    water += vec3(0.1, 0.14, 0.2) * wave;
    float path = exp(-pow((uv.x - sunAt.x + wave * 0.09) / (0.04 + (horizon - uv.y) * 0.35), 2.0));
    water += vec3(1.0, 0.65, 0.3) * path * pow(clamp(0.55 + wave * 2.4, 0.0, 1.0), 3.0) * (1.1 + beat * 0.8);
    col = water;
  }
  `,

  tunnel: `
  vec2 p = uv - m * 0.25;
  float r = length(p) + 0.001;
  float a = atan(p.y, p.x);
  float z = 0.35 / r + t * 1.4;
  float twist = a / 6.2831 * 12.0 + sin(z * 0.4) * 1.5;
  float ring = pow(abs(sin(z * 3.1416)), 18.0);
  float spoke = pow(abs(sin(twist * 3.1416)), 26.0);
  vec3 hue = 0.5 + 0.5 * cos(vec3(0.0, 2.1, 4.2) + z * 0.45 + t * 0.2);
  col = hue * (ring * (0.9 + beat * 1.6) + spoke * (0.4 + bass)) * smoothstep(0.03, 0.4, r);
  col += hue * 0.12 * fbm(vec2(twist, z * 2.0));
  col += vec3(0.8, 0.9, 1.0) * (0.012 + beat * 0.02) / (r + 0.02) * 0.6;
  `,

  lava: `
  vec2 p = uv * 3.0;
  for (float i = 1.0; i < 5.0; i++) {
    p.x += 0.55 / i * sin(i * 1.7 * p.y + t * 0.35);
    p.y += 0.45 / i * cos(i * 1.3 * p.x + t * 0.28);
  }
  float n = fbm(p * 0.9 - vec2(0.0, t * 0.08));
  float crack = pow(1.0 - abs(sin((p.x + p.y) * 1.4 + n * 4.0)), 4.0);
  col = mix(vec3(0.05, 0.0, 0.0), vec3(0.6, 0.06, 0.0), smoothstep(0.25, 0.65, n));
  col += vec3(1.0, 0.5, 0.05) * crack * (0.8 + beat);
  col += vec3(1.0, 0.85, 0.35) * pow(crack, 4.0) * (0.6 + bass);
  col *= 1.0 - 0.45 * dot(uv, uv);
  `,

  glass: `
  col = mix(vec3(0.03, 0.04, 0.09), vec3(0.1, 0.08, 0.17), uv.y + 0.5);
  vec2 g = uv * vec2(9.0, 4.5);
  vec2 cell = floor(g);
  vec2 f = fract(g);
  f.y += t * (0.25 + hash(vec2(cell.x, 2.0)) * 0.4) * step(0.7, hash(cell + 4.0));
  vec2 centre = vec2(0.5 + (hash(cell + 1.0) - 0.5) * 0.5, 0.5 + (hash(cell + 2.0) - 0.5) * 0.4);
  vec2 d = (fract(f) - centre) * vec2(1.0, 1.9);
  float size = 0.07 + 0.16 * hash(cell + 9.0);
  float drop = smoothstep(size, size * 0.75, length(d)) * step(0.35, hash(cell));
  vec2 look = uv - d * drop * 0.9;
  for (float i = 0.0; i < 34.0; i++) {
    vec2 at = vec2((hash(vec2(i, 1.0)) - 0.5) * 2.0 + sin(t * 0.05 + i) * 0.04, -0.05 + (hash(vec2(i, 2.0)) - 0.5) * 0.55);
    float rad = 0.025 + hash(vec2(i, 3.0)) * 0.05;
    float soft = mix(0.045, 0.006, drop);
    float disc = smoothstep(rad + soft, rad - soft, length(look - at + m * 0.03));
    vec3 hue = 0.55 + 0.45 * cos(vec3(0.0, 2.0, 4.0) + hash(vec2(i, 4.0)) * 6.0);
    col += hue * disc * (0.2 + 0.2 * beat + 0.12 * sin(t + i * 3.0));
  }
  col += drop * (0.05 + 0.5 * smoothstep(0.06, 0.0, length(d - vec2(-0.03, size * 0.45))));
  `,

  clouds: `
  col = mix(vec3(1.0, 0.68, 0.45), vec3(0.16, 0.3, 0.65), smoothstep(-0.35, 0.45, uv.y));
  vec2 sunAt = vec2(0.28 + m.x * 0.1, 0.13);
  float sunD = length(uv - sunAt);
  col += vec3(1.0, 0.8, 0.5) * (exp(-sunD * 6.0) * 0.6 + smoothstep(0.055, 0.045, sunD)) * (1.0 + beat * 0.3);
  for (float i = 0.0; i < 4.0; i++) {
    float scale = 3.2 - i * 0.55;
    vec2 p = vec2(uv.x * scale + t * (0.03 + i * 0.035) + i * 7.0, uv.y * scale * 1.7 + i * 3.0);
    float n = fbm(p);
    float level = 0.2 - i * 0.17;
    float cover = smoothstep(0.42, 0.72, n + (level - uv.y) * 1.3);
    float lit = clamp((n - fbm(p + vec2(0.08, 0.12))) * 4.0 + 0.5, 0.0, 1.0);
    vec3 shade = mix(vec3(0.45, 0.27, 0.45), vec3(1.0, 0.83, 0.7), lit);
    shade = mix(shade, vec3(0.2, 0.14, 0.3), i * 0.16);
    col = mix(col, shade, cover * 0.92);
  }
  `,

  deep: `
  col = mix(vec3(0.0, 0.03, 0.09), vec3(0.02, 0.42, 0.52), smoothstep(-0.5, 0.55, uv.y));
  float shaft = fbm(vec2((uv.x - uv.y * 0.35 + m.x * 0.1) * 5.0 + t * 0.08, t * 0.05));
  col += vec3(0.3, 0.8, 0.75) * pow(shaft, 3.0) * smoothstep(-0.2, 0.5, uv.y) * (1.1 + beat);
  vec2 p = uv * 7.0;
  for (float i = 1.0; i < 4.0; i++) p += vec2(sin(p.y + t * 0.6 / i), cos(p.x + t * 0.5 / i));
  col += vec3(0.2, 0.7, 0.7) * pow(1.0 - abs(sin(p.x) * sin(p.y)), 8.0) * 0.16 * (1.0 + bass);
  for (float i = 0.0; i < 18.0; i++) {
    vec2 at = vec2((hash(vec2(i, 5.0)) - 0.5) * 1.8, fract(hash(vec2(i, 6.0)) + t * (0.015 + hash(vec2(i, 7.0)) * 0.03)) * 1.2 - 0.6);
    at.x += sin(t * 0.5 + i) * 0.03;
    float d = length(uv - at);
    float glow = 0.0016 * (1.0 + beat * 2.0) / (d * d + 0.0006);
    col += mix(vec3(0.2, 0.9, 1.0), vec3(0.9, 0.4, 1.0), hash(vec2(i, 8.0))) * glow * 0.28;
  }
  float reef = -0.34 + 0.18 * (fbm(vec2(uv.x * 4.0, 9.0)) - 0.5);
  if (uv.y < reef) col = vec3(0.0, 0.02, 0.05) + vec3(0.0, 0.14, 0.16) * smoothstep(reef - 0.05, reef, uv.y);
  `,

  silk: `
  col = vec3(0.015, 0.01, 0.04);
  for (float i = 0.0; i < 9.0; i++) {
    float wave = 0.19 * sin(uv.x * (2.0 + i * 0.22) + t * (0.35 + i * 0.045) + i * 0.7)
      + 0.1 * (fbm(vec2(uv.x * 1.6 + i * 0.3, t * 0.1)) - 0.5) + (i - 4.0) * 0.022 + m.y * 0.1;
    float d = abs(uv.y - wave * (1.0 + bass * 0.6));
    vec3 hue = 0.5 + 0.5 * cos(vec3(0.0, 2.1, 4.2) + i * 0.38 + uv.x * 1.4 + t * 0.12);
    col += hue * (0.0022 + beat * 0.0022) / (d + 0.004);
    col += hue * exp(-d * 30.0) * 0.05;
  }
  `,
};

export const SHADERS = Object.fromEntries(
  Object.entries(BODIES).map(([name, body]) => [
    name,
    `${HEADER}
void main() {
  vec2 uv = (gl_FragCoord.xy - 0.5 * R) / R.y;
  uv.y -= 0.07; // keep the heart of the picture above the controls
  vec3 col = vec3(0.0);
  ${body}
  col += (hash(gl_FragCoord.xy + fract(t)) - 0.5) * 0.015; // hides colour banding
  gl_FragColor = vec4(col, 1.0);
}`,
  ])
);
