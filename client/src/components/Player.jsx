import React from 'react';
import {
  Play, Pause, SkipBack, SkipForward, Shuffle, Repeat, Repeat1, Volume2, Volume1, VolumeX,
  Heart, ListMusic, Maximize2, Loader2, Moon, Sparkles,
} from 'lucide-react';
import { Cover, IconButton } from './ui';
import { useClock } from '../hooks/useClock';
import { cx, formatTime, trackKey } from '../lib/utils';

export function SeekBar({ clock, duration, onSeek, className }) {
  const max = duration || 0;
  const value = Math.min(useClock(clock), max);
  return (
    <div className={cx('flex w-full items-center gap-2 text-xs tabular-nums text-muted', className)}>
      <span className="w-11 text-right">{formatTime(value)}</span>
      <input
        type="range"
        className="slider"
        aria-label="Seek"
        aria-valuetext={`${formatTime(value)} of ${formatTime(max)}`}
        min="0"
        max={max || 1}
        step="1"
        value={value}
        disabled={!max}
        onChange={(e) => onSeek(Number(e.target.value))}
        style={{ '--fill': `${max ? (value / max) * 100 : 0}%` }}
      />
      <span className="w-11">{formatTime(max)}</span>
    </div>
  );
}

export function Transport({ player, large }) {
  const { actions, isPlaying, isBuffering, isShuffle, repeatMode, track } = player;
  return (
    <div className={cx('flex items-center justify-center', large ? 'gap-3 sm:gap-5' : 'gap-1')}>
      <IconButton label="Shuffle" aria-pressed={isShuffle} active={isShuffle} onClick={actions.toggleShuffle}>
        <Shuffle size={large ? 20 : 16} />
      </IconButton>
      <IconButton label="Previous song" onClick={actions.prev}>
        <SkipBack size={large ? 26 : 18} fill="currentColor" />
      </IconButton>
      <button
        type="button"
        onClick={actions.toggle}
        disabled={!track}
        aria-label={isPlaying ? 'Pause' : 'Play'}
        className={cx(
          'grid shrink-0 place-items-center rounded-full transition duration-300 hover:scale-105 active:scale-95 disabled:opacity-40',
          large ? 'h-16 w-16 bg-text text-bg' : 'h-10 w-10 bg-accent text-accent-ink shadow-lg shadow-accent/30'
        )}
      >
        {isBuffering && isPlaying ? (
          <Loader2 size={large ? 26 : 17} className="animate-spin" />
        ) : isPlaying ? (
          <Pause size={large ? 26 : 16} fill="currentColor" />
        ) : (
          <Play size={large ? 26 : 16} fill="currentColor" className="ml-0.5" />
        )}
      </button>
      <IconButton label="Next song" onClick={() => actions.next()}>
        <SkipForward size={large ? 26 : 18} fill="currentColor" />
      </IconButton>
      <IconButton label={`Repeat: ${repeatMode}`} active={repeatMode !== 'none'} onClick={actions.cycleRepeat}>
        {repeatMode === 'one' ? <Repeat1 size={large ? 20 : 16} /> : <Repeat size={large ? 20 : 16} />}
      </IconButton>
    </div>
  );
}

function MiniProgress({ clock, duration }) {
  const time = useClock(clock);
  return (
    <div className="h-0.5 bg-hover">
      <div className="h-full bg-accent" style={{ width: `${duration ? Math.min(100, (time / duration) * 100) : 0}%` }} />
    </div>
  );
}

export default function PlayerBar({ tint, player, library, onExpand, onQueue, queueOpen, onSleep, sleepActive, onMood }) {
  const { track, actions, volume, isMuted, clock, duration, isPlaying } = player;
  const liked = track && library.likedKeys.has(trackKey(track));
  const level = isMuted ? 0 : volume;
  const VolumeIcon = level === 0 ? VolumeX : level < 0.5 ? Volume1 : Volume2;

  if (!track) return null;

  return (
    <footer className="shrink-0">
      {/* Phones: compact bar that opens the full player */}
      <div className="mx-2 overflow-hidden rounded-xl bg-raised md:hidden">
        <div className="flex items-center gap-1 p-2">
          <button type="button" onClick={onExpand} className="flex min-w-0 flex-1 items-center gap-3 text-left" aria-label="Open player">
            <Cover src={track.cover} className="h-11 w-11 shrink-0 rounded-md" />
            <span className="min-w-0">
              <span className="block truncate text-sm font-semibold">{track.title}</span>
              <span className="block truncate text-xs text-muted">{track.artist}</span>
            </span>
          </button>
          <IconButton label={liked ? 'Unlike' : 'Like'} active={liked} onClick={() => library.toggleLike(track)}>
            <Heart size={18} fill={liked ? 'currentColor' : 'none'} />
          </IconButton>
          <IconButton label={isPlaying ? 'Pause' : 'Play'} onClick={actions.toggle} className="text-text">
            {isPlaying ? <Pause size={22} fill="currentColor" /> : <Play size={22} fill="currentColor" />}
          </IconButton>
        </div>
        <MiniProgress clock={clock} duration={duration} />
      </div>

      {/* Desktop */}
      <div
        className="song-panel mb-2 hidden h-[5.25rem] grid-cols-[1fr_minmax(0,2fr)_1fr] items-center gap-4 rounded-3xl border border-line/60 bg-surface px-4 shadow-[0_8px_30px_rgb(0_0_0/0.10)] transition-[background] duration-1000 md:grid"
        style={{ backgroundImage: `linear-gradient(90deg, rgb(${tint} / 0.2), rgb(${tint} / 0.05) 35%, transparent 65%, rgb(${tint} / 0.12))` }}
      >
        <div className="flex min-w-0 items-center gap-3">
          <button type="button" onClick={onExpand} aria-label="Open full-screen player" className="shrink-0">
            <Cover src={track.cover} className="h-14 w-14 rounded-2xl shadow-md" />
          </button>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold" title={track.title}>{track.title}</p>
            <p className="truncate text-xs text-muted">{track.artist}</p>
          </div>
          <IconButton label={liked ? 'Remove from My Favourites' : 'Add to My Favourites'} active={liked} onClick={() => library.toggleLike(track)}>
            <Heart size={17} fill={liked ? 'currentColor' : 'none'} />
          </IconButton>
        </div>

        <div className="flex flex-col items-center">
          <Transport player={player} />
          <SeekBar clock={clock} duration={duration} onSeek={actions.seek} className="max-w-xl" />
        </div>

        <div className="flex items-center justify-end">
          <IconButton label="Sleep timer" active={sleepActive} onClick={onSleep} className="hidden lg:grid">
            <Moon size={17} />
          </IconButton>
          <IconButton label="Queue" active={queueOpen} onClick={onQueue}>
            <ListMusic size={18} />
          </IconButton>
          <IconButton label={isMuted ? 'Unmute' : 'Mute'} onClick={actions.toggleMute}>
            <VolumeIcon size={18} />
          </IconButton>
          <input
            type="range"
            className="slider hidden max-w-24 lg:block"
            aria-label="Volume"
            min="0"
            max="1"
            step="0.01"
            value={level}
            onChange={(e) => actions.setVolume(Number(e.target.value))}
            style={{ '--fill': `${level * 100}%` }}
          />
          <IconButton label="Mood mode (themes)" onClick={onMood}>
            <Sparkles size={17} />
          </IconButton>
          <IconButton label="Visual stage" onClick={onExpand}>
            <Maximize2 size={16} />
          </IconButton>
        </div>
      </div>
    </footer>
  );
}
