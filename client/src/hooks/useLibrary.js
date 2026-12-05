import { useMemo } from 'react';
import { useStored } from './useStored';
import { useStable } from './useStable';
import { trackKey } from '../lib/utils';

/** Liked songs, history and playlists, saved on this device */
export function useLibrary({ onNotice }) {
  const [liked, setLiked] = useStored('liked', []);
  const [recent, setRecent] = useStored('recent', []);
  const [playlists, setPlaylists] = useStored('playlists', []);
  const [searches, setSearches] = useStored('searches', []);

  const likedKeys = useMemo(() => new Set(liked.map(trackKey)), [liked]);

  const api = useStable({
    toggleLike(track) {
      const key = trackKey(track);
      const has = liked.some((t) => trackKey(t) === key);
      setLiked(has ? liked.filter((t) => trackKey(t) !== key) : [track, ...liked]);
      onNotice(has ? 'Removed from My Favourites' : 'Added to My Favourites');
    },
    remember(track) {
      setRecent((list) => [track, ...list.filter((t) => trackKey(t) !== trackKey(track))].slice(0, 30));
    },
    rememberSearch(term) {
      setSearches((list) => [term, ...list.filter((s) => s.toLowerCase() !== term.toLowerCase())].slice(0, 6));
    },
    clearSearches: () => setSearches([]),
    createPlaylist(name, firstTrack) {
      const playlist = {
        id: `pl-${Date.now().toString(36)}`,
        name: name.trim().slice(0, 40) || 'New playlist',
        tracks: firstTrack ? [firstTrack] : [],
      };
      setPlaylists((list) => [...list, playlist]);
      onNotice(`Created "${playlist.name}"`);
      return playlist.id;
    },
    addToPlaylist(id, track) {
      const target = playlists.find((p) => p.id === id);
      if (!target) return;
      if (target.tracks.some((t) => trackKey(t) === trackKey(track))) {
        onNotice(`Already in "${target.name}"`);
        return;
      }
      setPlaylists(playlists.map((p) => (p.id === id ? { ...p, tracks: [...p.tracks, track] } : p)));
      onNotice(`Added to "${target.name}"`);
    },
    removeFromPlaylist(id, track) {
      setPlaylists((list) =>
        list.map((p) => (p.id === id ? { ...p, tracks: p.tracks.filter((t) => trackKey(t) !== trackKey(track)) } : p))
      );
    },
    deletePlaylist(id) {
      setPlaylists((list) => list.filter((p) => p.id !== id));
    },
  });

  return { ...api, liked, likedKeys, recent, playlists, searches };
}
