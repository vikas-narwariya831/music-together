import { useEffect, useState } from 'react';
import { searchFullSongs } from '../api/musicApi';
import { uniqueTracks } from '../lib/utils';

const cache = new Map(); // query -> Promise<tracks>

export function loadMix(query) {
  if (!cache.has(query)) {
    const request = searchFullSongs(query)
      .then((tracks) => {
        if (!tracks.length) cache.delete(query);
        return uniqueTracks(tracks);
      })
      .catch(() => {
        cache.delete(query);
        return [];
      });
    cache.set(query, request);
  }
  return cache.get(query);
}

export function useMix(query) {
  const [result, setResult] = useState({ query: '', tracks: [] });

  useEffect(() => {
    if (!query) return;
    let cancelled = false;
    loadMix(query).then((tracks) => !cancelled && setResult({ query, tracks }));
    return () => { cancelled = true; };
  }, [query]);

  const ready = result.query === query;
  return { tracks: ready ? result.tracks : [], loading: Boolean(query) && !ready };
}
