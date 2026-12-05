import { trackKey } from './utils';

export const MOODS = [
  ['rain', 'Baarish', ['rain', 'rainy', 'barish', 'baarish', 'saawan', 'sawan', 'monsoon', 'megha', 'badal', 'storm', 'बारिश', 'सावन']],
  ['romantic', 'Romantic', ['love', 'pyar', 'pyaar', 'ishq', 'dil', 'mohabbat', 'romantic', 'sanam', 'jaan', 'tum', 'tera', 'teri', 'kesariya', 'प्यार', 'इश्क', 'दिल']],
  ['sad', 'Sad', ['sad', 'dard', 'judai', 'bewafa', 'alvida', 'broken', 'alone', 'tanha', 'yaad', 'rona', 'channa mereya', 'दर्द', 'याद']],
  ['party', 'Party', ['party', 'dance', 'dj', 'club', 'remix', 'nach', 'bhangra', 'punjabi', 'edm', 'house', 'disco', 'electronic']],
  ['chill', 'Chill', ['lofi', 'lo-fi', 'chill', 'sleep', 'relax', 'slowed', 'reverb', 'acoustic', 'ambient', 'jazz', 'sukoon']],
  ['travel', 'Safar', ['safar', 'road', 'highway', 'truck', 'drive', 'travel', 'musafir', 'yatra', 'gaadi', 'train', 'journey', 'सफर', 'सफ़र']],
  ['devotional', 'Bhakti', ['bhajan', 'aarti', 'bhakti', 'krishna', 'shiv', 'shiva', 'ram', 'hanuman', 'mantra', 'devotional', 'sufi', 'qawwali', 'allah', 'maula', 'waheguru', 'भजन', 'आरती']],
  ['energy', 'Josh', ['workout', 'gym', 'power', 'rock', 'metal', 'rap', 'hip-hop', 'hip hop', 'trap', 'josh', 'jeet', 'attitude', 'gangsta']],
];

// Compact rows: id, mood, name, sky colours, scenery, particles, extra object, visual, accent (r g b), sun/moon
const row = (id, mood, name, sky, land, particles, prop, visual, tint, orb) => ({ id, mood, name, sky, land, particles, prop, visual, tint, orb });

const cinema = (shader, mood, name, sky, tint, particles = null) => ({
  ...row(`cine-${shader}`, mood, name, sky, 'none', particles, null, null, tint),
  shader,
});

export const THEMES = [
  row('rain-city', 'rain', 'Baarish wali raat', ['#05071a', '#131a3d', '#33295a'], 'city', 'rain', 'chai', 'ripples', '110 160 255'),
  row('rain-hills', 'rain', 'Pahaadi saawan', ['#243b4a', '#4d7078', '#9bb8b0'], 'hills', 'rain', null, 'oscillo', '90 200 180'),
  row('rain-storm', 'rain', 'Toofani raat', ['#06060d', '#1c1c33', '#3b3b58'], 'sea', 'rain', 'boat', 'lightning', '170 180 255'),
  row('rain-truck', 'rain', 'Bheegta highway', ['#101a30', '#2b3e5c', '#5b6f86'], 'road', 'rain', 'truck', 'silk', '120 190 230'),

  row('love-sunset', 'romantic', 'Shaam-e-ishq', ['#3a1c5a', '#c94b6d', '#ffb37a'], 'sea', 'hearts', 'boat', 'love', '255 105 140', 'sun'),
  row('love-moon', 'romantic', 'Chaandni raat', ['#0b0f2e', '#2b2765', '#7c4f87'], 'hills', 'fireflies', null, 'bloom', '230 140 255', 'moon'),
  row('love-blossom', 'romantic', 'Gulaabi bagh', ['#7a4a78', '#e58fa8', '#ffd9d0'], 'forest', 'petals', null, 'mandala', '255 130 170'),
  row('love-lanterns', 'romantic', 'Kandeel', ['#120a26', '#44204c', '#a0485a'], 'city', 'lanterns', null, 'dothalo', '255 160 90', 'moon'),

  row('sad-window', 'sad', 'Tanha khidki', ['#0a0c14', '#1b2233', '#3a4456'], 'city', 'rain', 'chai', 'heartbeat', '130 150 190'),
  row('sad-snow', 'sad', 'Thandi yaadein', ['#1b2434', '#4a5d78', '#a9b8cc'], 'mountains', 'snow', null, 'snow', '180 205 240', 'moon'),
  row('sad-leaves', 'sad', 'Patjhad', ['#2d1f1c', '#7a4a32', '#c98e5a'], 'forest', 'leaves', null, 'strings', '220 140 80', 'sun'),
  row('sad-sea', 'sad', 'Khaamosh samandar', ['#04101c', '#0f2b45', '#2c5a73'], 'sea', 'dust', null, 'ocean', '80 150 200', 'moon'),

  row('party-disco', 'party', 'Disco floor', ['#12002b', '#4b0a77', '#b1127a'], 'stage', 'confetti', null, 'ledwall', '255 60 200'),
  row('party-neon', 'party', 'Neon city', ['#05001a', '#25105c', '#7a1fa2'], 'city', 'confetti', null, 'synthwave', '0 230 255'),
  row('party-fireworks', 'party', 'Aatishbaazi', ['#02030f', '#10164a', '#2d2a6e'], 'city', 'dust', null, 'fireworks', '255 200 70'),
  row('party-baraat', 'party', 'Baraat', ['#2a0618', '#8a1538', '#f08a24'], 'stage', 'petals', null, 'mirror', '255 180 40'),

  row('chill-campfire', 'chill', 'Campfire', ['#040716', '#111b36', '#2b2f45'], 'forest', 'embers', 'fire', 'fireflies', '255 140 60', 'moon'),
  row('chill-space', 'chill', 'Antariksh', ['#000008', '#0b0b2a', '#241445'], 'space', 'dust', null, 'galaxy', '150 120 255'),
  row('chill-aurora', 'chill', 'Aurora', ['#02101a', '#0a3040', '#155e5a'], 'mountains', 'snow', null, 'aurora', '70 255 180'),
  row('chill-water', 'chill', 'Paani ke neeche', ['#01283d', '#04587a', '#0b8f9c'], 'none', 'bubbles', null, 'bubbles', '90 230 240'),
  row('chill-lofi', 'chill', 'Lofi shaam', ['#2b2150', '#6a4c8c', '#e39a8f'], 'city', 'dust', 'chai', 'liquid', '240 160 190', 'sun'),

  row('truck-day', 'travel', 'Truck safar', ['#4aa8ee', '#b9e2f8', '#ffe3b0'], 'road', null, 'truck', 'bars', '255 150 40', 'sun'),
  row('truck-night', 'travel', 'Raat ka truck', ['#070b22', '#1b2152', '#4a2f5e'], 'road', 'dust', 'truck', 'meteors', '255 180 60', 'moon'),
  row('train', 'travel', 'Rail yatra', ['#6fb3d9', '#f4c995', '#f7a072'], 'road', null, 'train', 'oscillo', '255 120 70', 'sun'),
  row('desert', 'travel', 'Registaan', ['#5a2a6e', '#e0654f', '#ffc06a'], 'desert', null, null, 'aurora', '255 170 60'),

  row('bhakti-temple', 'devotional', 'Mandir ki aarti', ['#4a1d0c', '#c25a14', '#ffc55c'], 'temple', 'petals', 'diya', 'sunflower', '255 170 30', 'sun'),
  row('bhakti-ghat', 'devotional', 'Ganga ghat', ['#0d0b24', '#3b2458', '#c2603f'], 'sea', 'lanterns', 'diya', 'ripples', '255 150 50', 'moon'),
  row('bhakti-himalaya', 'devotional', 'Himalaya', ['#274b7a', '#8fb7d9', '#ffe0c2'], 'mountains', 'snow', null, 'sunburst', '255 200 120', 'sun'),
  row('bhakti-sufi', 'devotional', 'Sufi raat', ['#08142b', '#12405a', '#2a7a72'], 'temple', 'fireflies', null, 'spirograph', '90 230 200', 'moon'),

  row('josh-fire', 'energy', 'Aag', ['#0f0202', '#4a0a05', '#c2380a'], 'mountains', 'embers', null, 'flames', '255 90 20'),
  row('josh-warp', 'energy', 'Warp speed', ['#000000', '#07071f', '#14145a'], 'none', 'dust', null, 'warp', '120 170 255'),
  row('josh-stage', 'energy', 'Live concert', ['#050505', '#1a0f2e', '#5a1030'], 'stage', 'notes', null, 'spikes', '255 50 90'),

  // Cinematic scenes, drawn entirely by the graphics card
  cinema('nebula', 'chill', 'Nebula', ['#05010f', '#3a1064', '#0a4a78'], '190 130 255'),
  cinema('aurora', 'chill', 'Northern lights', ['#01030c', '#0b6b52', '#04121c'], '80 255 170'),
  cinema('synthwave', 'party', 'Synthwave sunset', ['#0d0229', '#f2407f', '#1a0533'], '255 80 190'),
  cinema('ocean', 'romantic', 'Golden samandar', ['#1f2159', '#ff8538', '#05121f'], '255 160 70'),
  cinema('tunnel', 'energy', 'Light tunnel', ['#02030a', '#22307a', '#0a0418'], '110 190 255'),
  cinema('lava', 'energy', 'Molten lava', ['#120000', '#a32000', '#2a0300'], '255 140 30'),
  cinema('glass', 'sad', 'Bheega sheesha', ['#080a17', '#2a2250', '#0c0e1d'], '150 170 255', 'rain'),
  cinema('clouds', 'travel', 'Baadlon ke upar', ['#29509e', '#ffad73', '#3a2850'], '255 180 120'),
  cinema('deep', 'devotional', 'Gehraai', ['#04707f', '#032a40', '#000812'], '80 230 220'),
  cinema('silk', 'romantic', 'Neon silk', ['#05030f', '#4a1a6e', '#06101f'], '220 120 255'),
];

const hash = (text) => [...String(text)].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7);

const escape = (word) => word.replace(/[/\\^$*+?.()|[\]{}]/g, '\\$&'); // "-" must stay unescaped with the u flag
// Whole words only, so "rain" doesn't match "train". Works for Devanagari too
const hasWord = (text, word) => new RegExp(`(^|[^\\p{L}\\p{M}])${escape(word)}($|[^\\p{L}\\p{M}])`, 'u').test(text);

/** The mood suggested by a song's title, artist and genre, or null */
export function detectMood(track) {
  if (!track) return null;
  const text = `${track.title} ${track.artist} ${track.collectionName || ''}`.toLowerCase();
  let best = null;
  let score = 0;
  for (const [mood, , words] of MOODS) {
    const found = words.filter((word) => hasWord(text, word)).length;
    if (found > score) [best, score] = [mood, found];
  }
  return best;
}

/** Same song, same theme every time. Songs with no clue get a cinematic one */
export function themeFor(track) {
  const mood = detectMood(track);
  const pool = THEMES.filter((t) => (mood ? t.mood === mood : t.shader));
  return pool[hash(trackKey(track)) % pool.length];
}
