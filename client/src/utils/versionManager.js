/**
 * VersionManager Utility
 * Clears stale cache keys after a new deploy without touching the user's saved data.
 */

// Injected by Vite at build time via define in vite.config.js
export const CURRENT_BUILD_VERSION = typeof __APP_BUILD_VERSION__ !== 'undefined'
  ? __APP_BUILD_VERSION__
  : 'build_v2.2.0_init';

export function checkAndPurgeStaleStorage() {
  if (typeof window === 'undefined') return;

  try {
    if (localStorage.getItem('musictogether_build_version') === CURRENT_BUILD_VERSION) return;

    // Everything the app saves for the user is prefixed `musictogether_` and is kept
    Object.keys(localStorage)
      .filter((key) => !key.startsWith('musictogether_'))
      .forEach((key) => localStorage.removeItem(key));

    localStorage.setItem('musictogether_build_version', CURRENT_BUILD_VERSION);
  } catch (err) {
    console.warn('[VersionManager] LocalStorage error:', err);
  }
}

// Execute immediately when this module is evaluated before App mounts
checkAndPurgeStaleStorage();

export default checkAndPurgeStaleStorage;
