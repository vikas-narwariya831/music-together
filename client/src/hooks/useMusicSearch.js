import { useCallback, useEffect, useState } from 'react';
import { searchFullSongs } from '../api/musicApi';
import { uniqueTracks } from '../lib/utils';

/** Search-as-you-type, kept separate from the queue so browsing never interrupts playback */
export function useMusicSearch(onSearched) {
  const [query, setQuery] = useState('');
  const [found, setFound] = useState({ term: '', tracks: [] });
  const term = query.trim().length >= 2 ? query.trim() : '';

  useEffect(() => {
    if (!term) return;
    let cancelled = false;
    const timer = setTimeout(async () => {
      let tracks = [];
      try {
        tracks = uniqueTracks(await searchFullSongs(term));
      } catch (err) {
        console.warn('Search failed:', err);
      }
      if (cancelled) return;
      setFound({ term, tracks });
      if (tracks.length) onSearched(term);
    }, 450);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [term, onSearched]);

  const loading = Boolean(term) && found.term !== term;

  return { query, setQuery, results: term ? found.tracks : [], loading, searched: found.term === term };
}

export function useTrending() {
  const [state, setState] = useState({ tracks: [], loading: true });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    searchFullSongs('Trending Full')
      .then((tracks) => !cancelled && setState({ tracks: uniqueTracks(tracks), loading: false }))
      .catch(() => !cancelled && setState({ tracks: [], loading: false }));
    return () => { cancelled = true; };
  }, [attempt]);

  const retry = useCallback(() => {
    setState({ tracks: [], loading: true });
    setAttempt((n) => n + 1);
  }, []);

  return { ...state, retry };
}
