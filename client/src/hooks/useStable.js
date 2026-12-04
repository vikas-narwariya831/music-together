import { useLayoutEffect, useRef, useState } from 'react';

/**
 * Returns the same function objects on every render, each calling the latest
 * implementation. Keeps socket/media listeners free of stale closures.
 */
export function useStable(handlers) {
  const ref = useRef(handlers);
  useLayoutEffect(() => {
    ref.current = handlers;
  });
  const [stable] = useState(() =>
    Object.fromEntries(
      Object.keys(handlers).map((name) => [name, (...args) => ref.current[name](...args)])
    )
  );
  return stable;
}
