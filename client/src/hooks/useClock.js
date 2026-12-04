import { useSyncExternalStore } from 'react';

/** Playback position as a tiny store, so only the seek bars re-render as time passes */
export function createClock() {
  let value = 0;
  const listeners = new Set();
  return {
    get: () => value,
    set(next) {
      const rounded = Math.floor(next * 2) / 2;
      if (rounded === value) return;
      value = rounded;
      listeners.forEach((notify) => notify());
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

export const useClock = (clock) => useSyncExternalStore(clock.subscribe, clock.get);
