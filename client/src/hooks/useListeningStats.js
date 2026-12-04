import { useEffect, useMemo, useRef } from 'react';
import { useStored } from './useStored';
import { trackKey } from '../lib/utils';

const PLAY_COUNTS_AFTER = 10; // seconds before a listen counts as a "play"
const MAX_SONGS = 150;
// Placeholder artist names that say nothing about taste
const GENERIC = /^(youtube|youtube iframe.*|custom track|guest \d+)$/i;

const dayKey = (date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

const daysAgo = (n) => {
  const date = new Date();
  date.setDate(date.getDate() - n);
  return date;
};

/** Keep the most-heard and the most recently heard entries */
const trimSongs = (songs) => {
  const entries = Object.entries(songs);
  if (entries.length <= MAX_SONGS) return songs;
  const recent = [...entries].sort((a, b) => b[1].last - a[1].last).slice(0, 30);
  const most = entries.sort((a, b) => b[1].seconds - a[1].seconds).slice(0, MAX_SONGS - 30);
  return Object.fromEntries([...most, ...recent]);
};

/** Time per day, per artist and per song, kept on this device only */
export function useListeningStats(track, isCounting, loadId) {
  const [stats, setStats] = useStored('stats', { days: {}, artists: {}, songs: {}, total: 0 });
  const current = useRef(null);
  const session = useRef({ id: '', seconds: 0 });

  useEffect(() => {
    current.current = track;
  }, [track]);

  useEffect(() => {
    if (!isCounting) return;
    let seconds = 0; // heard but not yet saved
    let plays = 0;
    let song = null;

    // Saving in batches keeps the app from re-rendering every second
    const save = () => {
      if (!song || !seconds) return;
      const heard = song;
      const add = seconds;
      const addPlays = plays;
      seconds = 0;
      plays = 0;
      const key = trackKey(heard);

      setStats((old) => {
        const today = dayKey(new Date());
        const days = { ...old.days, [today]: (old.days[today] || 0) + add };
        const oldest = dayKey(daysAgo(60));
        Object.keys(days).forEach((day) => day < oldest && delete days[day]);

        const name = GENERIC.test(heard.artist) ? '' : heard.artist;
        let artists = name ? { ...old.artists, [name]: (old.artists[name] || 0) + add } : old.artists;
        if (Object.keys(artists).length > 60) {
          artists = Object.fromEntries(Object.entries(artists).sort((a, b) => b[1] - a[1]).slice(0, 50));
        }

        const before = old.songs?.[key];
        const songs = trimSongs({
          ...old.songs,
          [key]: {
            track: heard,
            seconds: (before?.seconds || 0) + add,
            plays: (before?.plays || 0) + addPlays,
            last: Date.now(),
          },
        });

        // Older saves have no running total, so start from the daily history
        const total = (old.total || Object.values(old.days).reduce((a, b) => a + b, 0)) + add;
        return { days, artists, songs, total };
      });
    };

    const timer = setInterval(() => {
      if (!current.current) return;
      song = current.current;
      const id = `${trackKey(song)}#${loadId}`;
      if (session.current.id !== id) session.current = { id, seconds: 0 };
      session.current.seconds += 1;
      seconds += 1;
      if (session.current.seconds === PLAY_COUNTS_AFTER) plays += 1;
      if (seconds >= 5) save();
    }, 1000);

    // Runs on pause and on song change, so the remainder isn't lost
    return () => {
      clearInterval(timer);
      save();
    };
  }, [isCounting, loadId, setStats]);

  return useMemo(() => {
    const week = Array.from({ length: 7 }, (_, i) => {
      const date = daysAgo(6 - i);
      return {
        key: dayKey(date),
        label: date.toLocaleDateString([], { weekday: 'short' }),
        seconds: stats.days[dayKey(date)] || 0,
        minutes: Math.round((stats.days[dayKey(date)] || 0) / 60),
      };
    });
    const listened = (n) => (stats.days[dayKey(daysAgo(n))] || 0) >= 60;
    let streak = 0;
    // A streak stays alive until a whole day is missed
    for (let n = listened(0) ? 0 : 1; listened(n); n++) streak++;
    const artists = Object.entries(stats.artists)
      .filter(([name]) => !GENERIC.test(name))
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([name, seconds]) => ({ name, seconds }));
    const songs = Object.values(stats.songs || {}).sort((a, b) => b.seconds - a.seconds);

    return {
      week,
      streak,
      songs,
      artists,
      topArtists: artists.slice(0, 3).map((a) => a.name),
      today: week[6].seconds,
      total: stats.total || Object.values(stats.days).reduce((a, b) => a + b, 0),
      weekMinutes: week.reduce((sum, d) => sum + d.minutes, 0),
    };
  }, [stats]);
}
