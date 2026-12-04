import React, { useState } from 'react';
import { Flame, Headphones } from 'lucide-react';
import { Cover } from './ui';
import { cx, trackKey } from '../lib/utils';

const GOAL_SECONDS = 30 * 60;

export const formatListened = (seconds) => {
  if (seconds < 60) return `${seconds}s`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ${seconds % 60}s`;
  return `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
};

/** Today's time as a ring towards a 30 minute goal */
function TodayCard({ stats }) {
  const { today, total, streak, songs } = stats;
  const share = Math.min(1, today / GOAL_SECONDS);
  const circle = 2 * Math.PI * 52;

  return (
    <div className="rounded-2xl bg-raised p-5">
      <h2 className="font-display text-xl font-semibold">Your listening</h2>
      <div className="relative mx-auto mt-4 h-36 w-36">
        <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90" aria-hidden="true">
          <circle cx="60" cy="60" r="52" fill="none" strokeWidth="10" className="stroke-hover" />
          <circle
            cx="60" cy="60" r="52" fill="none" strokeWidth="10" strokeLinecap="round"
            className="stroke-accent transition-[stroke-dashoffset] duration-700"
            strokeDasharray={circle}
            strokeDashoffset={circle * (1 - share)}
            opacity={share ? 1 : 0}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="font-display text-2xl font-extrabold tabular-nums">{formatListened(today)}</span>
          <span className="text-xs text-muted">today</span>
        </div>
      </div>
      <p className="mt-2 text-center text-xs text-muted">
        {share >= 1 ? 'Daily 30 minute goal reached' : `${Math.round(share * 100)}% of your 30 minute goal`}
      </p>

      <dl className="mt-4 grid grid-cols-3 gap-2 text-center">
        {[
          ['All time', formatListened(total).replace(/ \d+s$/, '')],
          ['Songs', songs.length],
          ['Streak', `${streak}d`],
        ].map(([label, value]) => (
          <div key={label} className="rounded-xl bg-surface px-1 py-2.5">
            <dt className="text-[11px] text-muted">{label}</dt>
            <dd className="flex items-center justify-center gap-1 text-sm font-bold">
              {label === 'Streak' && <Flame size={13} className={streak ? 'text-accent' : 'text-muted'} />}
              {value}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

function WeekCard({ stats }) {
  const [focused, setFocused] = useState(null);
  const { week, weekMinutes } = stats;
  const max = Math.max(1, ...week.map((d) => d.seconds));
  const shown = focused ?? week.length - 1;

  return (
    <div className="rounded-2xl bg-raised p-5">
      <div className="mb-3 flex items-baseline justify-between gap-2">
        <h3 className="font-semibold">This week: {weekMinutes} min</h3>
        <span className="text-xs text-muted" aria-hidden="true">{week[shown].label}: {week[shown].minutes} min</span>
      </div>
      <div className="flex h-24 items-end gap-0.5 border-b border-line" aria-hidden="true">
        {week.map((day, i) => (
          <div
            key={day.key}
            onPointerEnter={() => setFocused(i)}
            onPointerLeave={() => setFocused(null)}
            className="flex h-full flex-1 items-end justify-center"
          >
            <div
              className={cx('w-4 rounded-t bg-accent transition-[height,opacity]', i !== shown && 'opacity-50')}
              style={{ height: day.seconds ? `${Math.max(4, (day.seconds / max) * 100)}%` : 0 }}
            />
          </div>
        ))}
      </div>
      <div className="mt-1 flex gap-0.5 text-center text-[11px] text-muted" aria-hidden="true">
        {week.map((day) => <span key={day.key} className="flex-1">{day.label}</span>)}
      </div>
      <table className="sr-only">
        <caption>Minutes listened per day</caption>
        <tbody>
          {week.map((day) => (
            <tr key={day.key}><th scope="row">{day.label}</th><td>{day.minutes}</td></tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Per-song listening time, longest first */
function TopSongs({ stats, actions, currentKey }) {
  const [all, setAll] = useState(false);
  const { songs } = stats;
  const shown = songs.slice(0, all ? 25 : 5);
  const max = songs[0]?.seconds || 1;

  return (
    <div className="rounded-2xl bg-raised p-3">
      <h3 className="px-2 pb-2 pt-1 font-semibold">Songs you've heard most</h3>
      {!songs.length && (
        <p className="flex items-center gap-2 px-2 pb-2 text-sm text-muted">
          <Headphones size={16} className="shrink-0" /> Play a song and its time shows up here.
        </p>
      )}
      <ol>
        {shown.map(({ track, seconds, plays }) => {
          const key = trackKey(track);
          return (
            <li key={key}>
              <button
                type="button"
                onClick={() => (key === currentKey ? actions.toggle() : actions.playFrom(songs.map((s) => s.track), songs.findIndex((s) => trackKey(s.track) === key)))}
                className="flex w-full items-center gap-3 rounded-lg p-2 text-left hover:bg-hover"
              >
                <Cover src={track.cover} className="h-10 w-10 shrink-0 rounded-md" />
                <span className="min-w-0 flex-1">
                  <span className={cx('block truncate text-sm font-semibold', key === currentKey && 'text-accent')}>{track.title}</span>
                  <span className="mt-1 block h-1 overflow-hidden rounded-full bg-hover" aria-hidden="true">
                    <span className="block h-full rounded-full bg-accent" style={{ width: `${(seconds / max) * 100}%` }} />
                  </span>
                  <span className="mt-1 block text-xs tabular-nums text-muted">
                    {formatListened(seconds)} · {plays} {plays === 1 ? 'play' : 'plays'}
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ol>
      {songs.length > 5 && (
        <button type="button" onClick={() => setAll(!all)} className="w-full rounded-lg py-2 text-sm font-semibold text-muted hover:bg-hover hover:text-text">
          {all ? 'Show less' : 'Show more'}
        </button>
      )}
    </div>
  );
}

function TopArtists({ artists }) {
  if (!artists.length) return null;
  return (
    <div className="rounded-2xl bg-raised p-5">
      <h3 className="mb-2 font-semibold">Top artists</h3>
      <ol className="space-y-2">
        {artists.map((artist, i) => (
          <li key={artist.name} className="flex items-center gap-3 text-sm">
            <span className="w-4 text-muted tabular-nums">{i + 1}</span>
            <span className="min-w-0 flex-1 truncate font-semibold">{artist.name}</span>
            <span className="shrink-0 text-xs tabular-nums text-muted">{formatListened(artist.seconds)}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

export default function ListeningStats({ stats, actions, currentKey }) {
  return (
    <aside aria-label="Your listening" className="grid content-start gap-4 @xl:grid-cols-2 @5xl:grid-cols-1">
      <TodayCard stats={stats} />
      <TopSongs stats={stats} actions={actions} currentKey={currentKey} />
      <WeekCard stats={stats} />
      <TopArtists artists={stats.artists} />
    </aside>
  );
}
