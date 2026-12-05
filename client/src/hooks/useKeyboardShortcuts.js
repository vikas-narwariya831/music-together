import { useEffect } from 'react';

export const SHORTCUTS = [
  ['Space', 'Play or pause'],
  ['← / →', 'Back or forward 5 seconds'],
  ['Shift + ← / →', 'Previous or next song'],
  ['↑ / ↓', 'Volume up or down'],
  ['M', 'Mute'],
  ['L', 'Like current song'],
  ['S', 'Shuffle'],
  ['R', 'Repeat'],
  ['Q', 'Show queue'],
  ['F', 'Visual stage'],
  ['T', 'Mood mode'],
  ['/', 'Search'],
  ['Ctrl + K', 'Command menu'],
  ['?', 'This list'],
];

/** `map` is keyed by KeyboardEvent.key (lowercased), with "shift+" for shifted arrows */
export function useKeyboardShortcuts(map) {
  useEffect(() => {
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        map['mod+k']?.();
        return;
      }
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === 'Escape') {
        map.escape?.();
        return;
      }

      const target = e.target;
      if (target.closest?.('input:not([type=range]), textarea, select, [role=dialog][aria-modal=true]')) return;
      // Let focused controls handle their own activation and arrow keys
      if (e.key === ' ' && target.closest?.('button, a')) return;
      if (e.key.startsWith('Arrow') && target.matches?.('input[type=range]')) return;

      let key = e.key.toLowerCase();
      if (e.shiftKey && key.startsWith('arrow')) key = `shift+${key}`;
      if (map[key]) {
        e.preventDefault();
        map[key]();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [map]);
}
