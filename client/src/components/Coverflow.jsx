import React, { useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Play, Pause } from 'lucide-react';
import { Cover, IconButton } from './ui';
import { cx, trackKey } from '../lib/utils';

const STEP = 70; // pixels of drag per card

/** 3D carousel: drag, click or use arrow keys; the front card plays */
export default function Coverflow({ tracks, currentKey, isPlaying, actions }) {
  const items = tracks.slice(0, 15);
  const [active, setActive] = useState(Math.min(2, items.length - 1));
  const drag = useRef(null);
  const moved = useRef(false);
  const front = Math.max(0, Math.min(active, items.length - 1));
  const track = items[front];
  if (!track) return null;

  const go = (n) => setActive(Math.max(0, Math.min(items.length - 1, n)));
  const playFront = () => (trackKey(track) === currentKey ? actions.toggle() : actions.playFrom(items, front));
  const playing = trackKey(track) === currentKey && isPlaying;

  return (
    <div>
      <div
        role="group"
        aria-roledescription="carousel"
        aria-label="Spotlight songs"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
          e.preventDefault();
          e.stopPropagation();
          go(front + (e.key === 'ArrowRight' ? 1 : -1));
        }}
        onPointerDown={(e) => { drag.current = { x: e.clientX, from: front }; moved.current = false; }}
        onPointerMove={(e) => {
          if (!drag.current || !e.buttons) return;
          const delta = e.clientX - drag.current.x;
          if (Math.abs(delta) > 8) moved.current = true;
          go(drag.current.from - Math.round(delta / STEP));
        }}
        onPointerUp={() => { drag.current = null; }}
        onPointerCancel={() => { drag.current = null; }}
        className="relative h-52 touch-pan-y select-none overflow-hidden rounded-2xl [perspective:900px] sm:h-64"
      >
        {items.map((item, i) => {
          const offset = i - front;
          const distance = Math.abs(offset);
          if (distance > 4) return null;
          return (
            <button
              key={trackKey(item)}
              type="button"
              tabIndex={offset ? -1 : 0}
              aria-label={offset ? `Show ${item.title}` : `Play ${item.title}`}
              onClick={() => {
                if (moved.current) return;
                if (offset) go(i);
                else playFront();
              }}
              className="absolute left-1/2 top-1/2 h-40 w-40 transition-[transform,opacity] duration-500 ease-out sm:h-52 sm:w-52"
              style={{
                transform: `translate(-50%, -50%) translateX(${offset ? Math.sign(offset) * (45 + distance * 32) : 0}%) rotateY(${-Math.sign(offset) * 48}deg) scale(${offset ? 0.82 : 1})`,
                zIndex: 10 - distance,
                opacity: 1 - distance * 0.2,
              }}
            >
              <Cover src={item.cover} className="pointer-events-none h-full w-full rounded-2xl shadow-2xl" />
              {!offset && (
                <span className="absolute bottom-3 right-3 grid h-12 w-12 place-items-center rounded-full bg-accent text-accent-ink shadow-xl">
                  {playing ? <Pause size={20} fill="currentColor" /> : <Play size={20} fill="currentColor" className="ml-0.5" />}
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div className="mt-2 flex items-center justify-center gap-2">
        <IconButton label="Previous card" disabled={front === 0} onClick={() => go(front - 1)}>
          <ChevronLeft size={20} />
        </IconButton>
        <div className="w-60 min-w-0 text-center sm:w-80" aria-live="polite">
          <p className={cx('truncate font-display text-lg font-semibold', trackKey(track) === currentKey && 'text-accent')}>{track.title}</p>
          <p className="truncate text-sm text-muted">{track.artist}</p>
        </div>
        <IconButton label="Next card" disabled={front === items.length - 1} onClick={() => go(front + 1)}>
          <ChevronRight size={20} />
        </IconButton>
      </div>
    </div>
  );
}
