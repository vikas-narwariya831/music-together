export const FALLBACK_COVER = '/cover-fallback.svg';

export const trackKey = (t) => (t ? t.videoId || t.src || t.id || t.title : '');

export const formatTime = (seconds) => {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const total = Math.floor(seconds);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = String(total % 60).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`;
};

// Mirrors the server's room id sanitising so both sides agree on the name
export const cleanRoomId = (id = '') =>
  id.toLowerCase().trim().replace(/[^a-z0-9-_]/g, '').slice(0, 50);

export const uniqueTracks = (list) => {
  const seen = new Set();
  return list.filter((t) => {
    const key = trackKey(t);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
};

/** Phones and touch devices get cheaper visuals */
export const isLite = () => window.matchMedia('(pointer: coarse), (max-width: 767px)').matches;

export const cx = (...parts) => parts.filter(Boolean).join(' ');
