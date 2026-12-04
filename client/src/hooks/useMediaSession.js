import { useEffect } from 'react';

/** Lock screen, notification and headset controls */
export function useMediaSession(track, isPlaying, actions) {
  useEffect(() => {
    if (!('mediaSession' in navigator) || !track) return;
    navigator.mediaSession.metadata = new window.MediaMetadata({
      title: track.title,
      artist: track.artist,
      artwork: track.cover ? [{ src: track.cover }] : [],
    });
  }, [track]);

  useEffect(() => {
    if (!('mediaSession' in navigator)) return;
    navigator.mediaSession.playbackState = isPlaying ? 'playing' : 'paused';
    const handlers = {
      play: () => !isPlaying && actions.toggle(),
      pause: () => isPlaying && actions.toggle(),
      previoustrack: () => actions.prev(),
      nexttrack: () => actions.next(),
      seekbackward: () => actions.seekBy(-10),
      seekforward: () => actions.seekBy(10),
    };
    Object.entries(handlers).forEach(([name, fn]) => {
      try { navigator.mediaSession.setActionHandler(name, fn); } catch { /* unsupported action */ }
    });
  }, [isPlaying, actions]);
}
