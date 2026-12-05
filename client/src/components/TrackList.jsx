import React, { memo, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Heart, MoreHorizontal, Play, Pause, ListPlus, ListStart, Plus, Trash2 } from 'lucide-react';
import { Cover, IconButton } from './ui';
import { cx, formatTime, trackKey } from '../lib/utils';

function TrackMenu({ track, anchor, onClose, actions, library, onRemove, onNewPlaylist }) {
  const ref = useRef(null);
  const [position, setPosition] = useState({ top: anchor.bottom, left: anchor.right, visibility: 'hidden' });

  // Keep the menu inside the viewport
  useLayoutEffect(() => {
    const { offsetWidth: w, offsetHeight: h } = ref.current;
    const top = anchor.bottom + h + 8 > window.innerHeight ? Math.max(8, anchor.top - h - 4) : anchor.bottom + 4;
    setPosition({ top, left: Math.max(8, anchor.right - w) });
    ref.current.querySelector('button')?.focus({ preventScroll: true });
  }, [anchor]);

  useEffect(() => {
    const away = (e) => !ref.current.contains(e.target) && onClose();
    const esc = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('pointerdown', away);
    window.addEventListener('keydown', esc);
    window.addEventListener('resize', onClose);
    window.addEventListener('wheel', away);
    return () => {
      window.removeEventListener('pointerdown', away);
      window.removeEventListener('keydown', esc);
      window.removeEventListener('resize', onClose);
      window.removeEventListener('wheel', away);
    };
  }, [onClose]);

  const item = (Icon, label, run) => (
    <button
      type="button"
      role="menuitem"
      key={label}
      onClick={() => { run(); onClose(); }}
      className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm hover:bg-hover"
    >
      <Icon size={15} className="shrink-0 text-muted" />
      <span className="truncate">{label}</span>
    </button>
  );

  return (
    <div
      ref={ref}
      role="menu"
      style={position}
      onClick={(e) => e.stopPropagation()}
      className="fixed z-50 max-h-80 w-56 overflow-y-auto rounded-xl border border-line bg-raised p-1.5 shadow-2xl"
    >
      {item(ListStart, 'Play next', () => actions.playNext(track))}
      {item(ListPlus, 'Add to queue', () => actions.addToQueue(track))}
      <div className="my-1.5 border-t border-line" />
      <p className="px-3 pb-1 text-xs text-muted">Add to playlist</p>
      {library.playlists.map((p) => item(Plus, p.name, () => library.addToPlaylist(p.id, track)))}
      {item(Plus, 'New playlist', () => onNewPlaylist(track))}
      {onRemove && (
        <>
          <div className="my-1.5 border-t border-line" />
          {item(Trash2, 'Remove from this playlist', () => onRemove(track))}
        </>
      )}
    </div>
  );
}

function TrackList({ tracks, currentKey, isPlaying, actions, library, onNewPlaylist, onRemove }) {
  const [menu, setMenu] = useState(null);
  const closeMenu = useCallback(() => setMenu(null), []);

  const activate = (index, isCurrent) => (isCurrent ? actions.toggle() : actions.playFrom(tracks, index));

  return (
    <ul>
      {tracks.map((track, index) => {
        const key = trackKey(track);
        const isCurrent = key === currentKey;
        const liked = library.likedKeys.has(key);
        return (
          <li
            key={`${key}-${index}`}
            onClick={() => activate(index, isCurrent)}
            onContextMenu={(e) => {
              e.preventDefault();
              setMenu({ track, anchor: { top: e.clientY, bottom: e.clientY, right: e.clientX + 224 } });
            }}
            className={cx(
              'group grid cursor-pointer grid-cols-[1fr_auto] items-center gap-2 rounded-lg px-2 py-2 hover:bg-raised sm:grid-cols-[2rem_1fr_auto]',
              isCurrent && 'bg-raised'
            )}
          >
            <span className="hidden justify-center text-sm tabular-nums text-muted sm:flex">
              {isCurrent ? (
                <span className={cx('eq', !isPlaying && 'paused')}><i /><i /><i /></span>
              ) : (
                <>
                  <span className="group-hover:hidden">{index + 1}</span>
                  <Play size={14} fill="currentColor" className="hidden text-text group-hover:block" />
                </>
              )}
            </span>

            <button
              type="button"
              aria-label={`${isCurrent && isPlaying ? 'Pause' : 'Play'} ${track.title} by ${track.artist}`}
              onClick={(e) => { e.stopPropagation(); activate(index, isCurrent); }}
              className="flex min-w-0 items-center gap-3 rounded-md text-left"
            >
              <span className="relative shrink-0">
                <Cover src={track.cover} className="h-11 w-11 rounded-md" />
                {isCurrent && (
                  <span className="absolute inset-0 grid place-items-center rounded-md bg-black/50 text-white sm:hidden">
                    {isPlaying ? <Pause size={16} fill="currentColor" /> : <Play size={16} fill="currentColor" />}
                  </span>
                )}
              </span>
              <span className="min-w-0">
                <span className={cx('block truncate text-sm font-semibold', isCurrent && 'text-accent')}>{track.title}</span>
                <span className="block truncate text-[13px] text-muted">
                  {track.artist}
                  {track.source === 'itunes' && ' · 30s preview'}
                </span>
              </span>
            </button>

            <span className="flex items-center" onClick={(e) => e.stopPropagation()}>
              <IconButton
                label={liked ? 'Remove from My Favourites' : 'Add to My Favourites'}
                aria-pressed={liked}
                active={liked}
                onClick={() => library.toggleLike(track)}
                className={cx(!liked && 'sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100')}
              >
                <Heart size={16} fill={liked ? 'currentColor' : 'none'} />
              </IconButton>
              <span className="hidden w-14 text-right text-[13px] tabular-nums text-muted sm:block">
                {track.duration ? formatTime(track.duration) : ''}
              </span>
              <IconButton
                label={`More options for ${track.title}`}
                onClick={(e) => setMenu({ track, anchor: e.currentTarget.getBoundingClientRect() })}
              >
                <MoreHorizontal size={17} />
              </IconButton>
            </span>
          </li>
        );
      })}

      {menu && (
        <TrackMenu
          {...menu}
          onClose={closeMenu}
          actions={actions}
          library={library}
          onRemove={onRemove}
          onNewPlaylist={onNewPlaylist}
        />
      )}
    </ul>
  );
}

export function TrackSkeleton({ rows = 6 }) {
  return (
    <div aria-label="Loading songs" role="status">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex animate-pulse items-center gap-3 px-2 py-2">
          <div className="h-11 w-11 rounded-md bg-raised" />
          <div className="flex-1 space-y-2">
            <div className="h-3 w-2/5 rounded bg-raised" />
            <div className="h-2.5 w-1/4 rounded bg-raised" />
          </div>
        </div>
      ))}
    </div>
  );
}

export default memo(TrackList);
