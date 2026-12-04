import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Play, Pause, Radio, Link2, Shuffle, Maximize2, SlidersHorizontal, Coffee, Heart, PartyPopper, Brain, CloudRain, Dumbbell } from 'lucide-react';
import TrackList, { TrackSkeleton } from '../components/TrackList';
import Coverflow from '../components/Coverflow';
import Visualizer from '../components/Visualizer';
import Tilt from '../components/Tilt';
import ListeningStats from '../components/ListeningStats';
import { Cover } from '../components/ui';
import { useMix, loadMix } from '../hooks/useMix';
import { cx, isLite } from '../lib/utils';

const MOODS = [
  { id: 'chill', label: 'Chill', icon: Coffee, query: 'lofi chill', color: '90 110 220' },
  { id: 'love', label: 'Romantic', icon: Heart, query: 'romantic hindi', color: '220 60 120' },
  { id: 'party', label: 'Party', icon: PartyPopper, query: 'party dance', color: '235 130 30' },
  { id: 'focus', label: 'Focus', icon: Brain, query: 'instrumental focus', color: '30 160 140' },
  { id: 'sad', label: 'Heartbreak', icon: CloudRain, query: 'sad hindi', color: '100 90 190' },
  { id: 'gym', label: 'Workout', icon: Dumbbell, query: 'workout energy', color: '215 60 50' },
];

const partOfDay = () => {
  const hour = new Date().getHours();
  if (hour < 5) return { greeting: 'Still up', mix: 'Late night', query: 'late night lofi', color: '70 60 160' };
  if (hour < 12) return { greeting: 'Good morning', mix: 'Fresh morning', query: 'morning acoustic', color: '220 150 40' };
  if (hour < 17) return { greeting: 'Good afternoon', mix: 'Afternoon drive', query: 'road trip', color: '30 140 170' };
  if (hour < 21) return { greeting: 'Good evening', mix: 'Evening unwind', query: 'evening chill', color: '200 80 90' };
  return { greeting: 'Good night', mix: 'Night mode', query: 'late night lofi', color: '90 70 170' };
};

/** Mixes built from what this person picked, played and the time of day */
const buildMixes = (taste, topArtists, day) => {
  const mixes = [{ title: day.mix, note: 'For this time of day', query: day.query, color: day.color }];
  topArtists.forEach((artist) => mixes.push({ title: artist, note: 'Because you play them', query: artist, color: '190 70 110' }));
  taste.forEach((pick) => mixes.push({ title: pick, note: 'You picked this', query: pick, color: '60 110 180' }));
  ['Bollywood Lofi', 'Punjabi Hits', 'Arijit Singh', 'Electronic'].forEach((name) =>
    mixes.push({ title: name, note: 'Popular pick', query: name, color: '120 90 150' })
  );
  const seen = new Set();
  return mixes.filter((m) => !seen.has(m.query.toLowerCase()) && seen.add(m.query.toLowerCase())).slice(0, 4);
};

function MixCard({ mix, active, onOpen }) {
  const { tracks } = useMix(mix.query);
  return (
    <Tilt
      onClick={onOpen}
      aria-pressed={active}
      style={{ backgroundImage: `linear-gradient(150deg, rgb(${mix.color}), rgb(${mix.color} / 0.45))` }}
      className={cx('flex aspect-[4/5] min-w-0 flex-col justify-between overflow-hidden rounded-2xl bg-black p-3 text-left text-white sm:p-4', active && 'ring-2 ring-text')}
    >
      <span className="text-xs font-semibold text-white/80">{mix.note}</span>
      <span className="relative mx-auto block aspect-square w-[62%]" aria-hidden="true">
        {tracks.slice(0, 3).reverse().map((track, i, list) => {
          const depth = list.length - 1 - i;
          return (
            <Cover
              key={track.id || i}
              src={track.cover}
              className="absolute inset-0 h-full w-full rounded-xl shadow-xl"
              style={{ transform: `translate(${depth * 14}%, ${-depth * 7}%) rotate(${depth * 8}deg)` }}
            />
          );
        })}
      </span>
      <span className="line-clamp-2 break-words font-display text-base font-extrabold leading-tight sm:text-xl">{mix.title}</span>
    </Tilt>
  );
}

/** Spinning record with a live ring; the right half of the hero */
function Turntable({ track, isPlaying, analyser, tint, onClick }) {
  const discRef = useRef(null);
  return (
    <div className="relative hidden h-[22rem] w-[22rem] shrink-0 self-center @3xl:block">
      <Visualizer style="orbit" tint={tint} analyser={analyser} isPlaying={isPlaying} usesAudioElement={!track.isYouTube} anchorRef={discRef} />
      <button
        type="button"
        ref={discRef}
        onClick={onClick}
        aria-label={isPlaying ? `Open visual stage for ${track.title}` : `Play ${track.title}`}
        className="group absolute left-1/2 top-1/2 -ml-[5rem] -mt-[5rem] h-40 w-40 overflow-hidden rounded-full shadow-2xl ring-4 ring-black/60 transition hover:scale-105"
      >
        <Cover src={track.cover} className={cx('h-full w-full animate-[spin_12s_linear_infinite]', !isPlaying && '[animation-play-state:paused]')} />
        <span className="absolute inset-0 grid place-items-center bg-black/40 opacity-0 transition group-hover:opacity-100 group-focus-visible:opacity-100">
          {isPlaying ? <Maximize2 size={26} /> : <Play size={28} fill="currentColor" />}
        </span>
        <span className="absolute left-1/2 top-1/2 h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white/70 bg-black" />
      </button>
    </div>
  );
}

function Hero({ username, day, mood, setMood, player, tint, analyser, onExpand, onMoodPlay, onSurprise, onTune, preview, onPlayPreview }) {
  const { track, isPlaying, actions } = player;
  const color = mood?.color || (track ? tint : day.color);

  const wake = useCallback(() => analyser.start(), [analyser]);
  useEffect(() => {
    if (isPlaying && navigator.userActivation?.hasBeenActive) wake();
  }, [isPlaying, wake]);

  return (
    <section
      data-theme="dark"
      aria-label="Welcome"
      onPointerDown={wake}
      className="relative overflow-hidden rounded-3xl bg-bg text-text"
    >
      <div className="absolute inset-0 transition-[background] duration-700" style={{ background: `linear-gradient(135deg, rgb(${color} / 0.6), rgb(${color} / 0.08) 70%)` }} />
      {!isLite() && (
        <Visualizer style="field" tint={color} analyser={analyser} isPlaying={isPlaying} usesAudioElement={!track?.isYouTube} />
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent" />

      <div className="relative flex gap-6 p-5 sm:p-8">
      <div className="flex min-w-0 flex-1 flex-col justify-between gap-5 sm:min-h-[20rem] sm:gap-8">
        <div>
          <p className="text-sm font-semibold text-white/70">{day.greeting}, {username}</p>
          <h1 className="mt-1 max-w-xl font-display text-3xl font-extrabold leading-[1.05] tracking-tight sm:text-6xl">
            What's the mood?
          </h1>
          <div role="group" aria-label="Pick a mood" className="no-scrollbar -mx-5 mt-4 flex gap-2 overflow-x-auto px-5 sm:mx-0 sm:mt-5 sm:flex-wrap sm:px-0">
            {MOODS.map((item) => (
              <button
                key={item.id}
                type="button"
                aria-pressed={mood?.id === item.id}
                onClick={() => setMood(mood?.id === item.id ? null : item)}
                className={cx('btn h-10 shrink-0 border border-white/15', mood?.id === item.id ? 'bg-white text-black' : 'bg-black/35 text-white hover:bg-black/55')}
              >
                <item.icon size={16} /> {item.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="flex flex-wrap gap-2">
            {mood ? (
              <button type="button" className="btn btn-primary h-12 px-6" onClick={() => onMoodPlay(mood)}>
                <Play size={18} fill="currentColor" /> Play {mood.label.toLowerCase()} mix
              </button>
            ) : (
              <button type="button" className="btn btn-primary h-12 px-6" onClick={onSurprise}>
                <Shuffle size={18} /> Surprise me
              </button>
            )}
            <button type="button" className="btn h-12 bg-black/35 text-white hover:bg-black/55" onClick={onTune}>
              <SlidersHorizontal size={16} /> Tune my home
            </button>
          </div>

          {track && (
            <div className="hidden min-w-0 items-center gap-3 rounded-2xl bg-black/50 p-2.5 sm:flex sm:w-80">
              <button type="button" onClick={onExpand} aria-label="Open visual stage" className="group relative shrink-0">
                <Cover src={track.cover} className="h-14 w-14 rounded-xl" />
                <span className="absolute inset-0 grid place-items-center rounded-xl bg-black/50 opacity-0 transition group-hover:opacity-100">
                  <Maximize2 size={18} />
                </span>
              </button>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold">{track.title}</p>
                <p className="truncate text-xs text-muted">{track.artist}</p>
              </div>
              <button type="button" onClick={actions.toggle} aria-label={isPlaying ? 'Pause' : 'Play'} className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-white text-black transition hover:scale-105">
                {isPlaying ? <Pause size={18} fill="currentColor" /> : <Play size={18} fill="currentColor" className="ml-0.5" />}
              </button>
            </div>
          )}
        </div>
      </div>
      {(track || preview) && (
        <Turntable
          track={track || preview}
          isPlaying={Boolean(track) && isPlaying}
          analyser={analyser}
          tint={color}
          onClick={() => {
            wake();
            if (!track) onPlayPreview();
            else if (isPlaying) onExpand();
            else actions.toggle();
          }}
        />
      )}
      </div>
    </section>
  );
}

export default function HomeView({
  username, trending, onRetry, room, onOpenRoom, onAddLink, listProps, stats,
  taste, onTune, player, tint, analyser, onExpand,
}) {
  const { library, actions, currentKey, isPlaying } = listProps;
  const [mood, setMood] = useState(null);
  const [mix, setMix] = useState(null);
  const spotlightRef = useRef(null);
  const day = partOfDay();
  const recent = library.recent.slice(0, 6);

  const picked = mix || (mood && { title: `${mood.label} mix`, query: mood.query });
  const chosen = useMix(picked?.query);
  const shown = picked
    ? { title: picked.title, ...chosen }
    : { title: 'Trending now', tracks: trending.tracks, loading: trending.loading };

  const pickMood = (next) => {
    setMix(null);
    setMood(next);
  };

  const playQuery = async (query) => {
    const tracks = await loadMix(query);
    if (tracks.length) actions.playFrom(tracks, 0);
  };

  const surprise = async () => {
    const pool = [...taste, ...stats.topArtists, day.query];
    const tracks = await loadMix(pool[Math.floor(Math.random() * pool.length)]);
    const list = tracks.length ? tracks : trending.tracks;
    if (list.length) actions.playFrom(list, Math.floor(Math.random() * list.length));
  };

  const openMix = (next) => {
    setMood(null);
    setMix(next);
    spotlightRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="@container space-y-8">
      <Hero
        username={username}
        day={day}
        mood={mood}
        setMood={pickMood}
        player={player}
        tint={tint}
        analyser={analyser}
        onExpand={onExpand}
        onMoodPlay={(m) => playQuery(m.query)}
        onSurprise={surprise}
        onTune={onTune}
        preview={trending.tracks[0]}
        onPlayPreview={() => actions.playFrom(trending.tracks, 0)}
      />

      <div className="grid grid-cols-1 gap-8 @5xl:grid-cols-[minmax(0,1fr)_21rem]">
      <div className="min-w-0 space-y-10">

      <section ref={spotlightRef} className="scroll-mt-4">
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 className="font-display text-2xl font-extrabold">{shown.title}</h2>
          {shown.tracks.length > 0 && (
            <button type="button" className="btn btn-soft h-9" onClick={() => actions.playFrom(shown.tracks, 0)}>
              <Play size={14} fill="currentColor" /> Play all
            </button>
          )}
        </div>
        {shown.loading ? (
          <div className="h-64 animate-pulse rounded-2xl bg-raised" role="status" aria-label="Loading songs" />
        ) : shown.tracks.length ? (
          <Coverflow key={shown.title} tracks={shown.tracks} currentKey={currentKey} isPlaying={isPlaying} actions={actions} />
        ) : (
          <div className="rounded-lg bg-raised p-5 text-sm text-muted">
            Couldn't load songs. Check your connection.
            <button type="button" className="ml-2 font-semibold text-accent underline" onClick={picked ? () => pickMood(null) : onRetry}>
              {picked ? 'Back to trending' : 'Try again'}
            </button>
          </div>
        )}
      </section>

      <section>
        <h2 className="mb-3 font-display text-2xl font-extrabold">Made for you</h2>
        <div className="grid grid-cols-2 gap-3 @2xl:grid-cols-4">
          {buildMixes(taste, stats.topArtists, day).map((item) => (
            <MixCard key={item.query} mix={item} active={mix?.query === item.query} onOpen={() => openMix(item)} />
          ))}
        </div>
      </section>

      <section className="grid gap-3 sm:grid-cols-2">
        <Tilt strength={5} onClick={onOpenRoom} className="flex items-center gap-4 rounded-2xl bg-raised p-5 text-left">
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-accent text-accent-ink"><Radio size={22} /></span>
          <span>
            <span className="block font-display text-lg font-semibold">{room.isActive ? `You're in ${room.roomId}` : 'Listen together'}</span>
            <span className="text-sm text-muted">{room.isActive ? `${room.members.length} listening now` : 'Same song, same second, with friends'}</span>
          </span>
        </Tilt>
        <Tilt strength={5} onClick={onAddLink} className="flex items-center gap-4 rounded-2xl bg-raised p-5 text-left">
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-hover"><Link2 size={22} /></span>
          <span>
            <span className="block font-display text-lg font-semibold">Add a link</span>
            <span className="text-sm text-muted">Play any YouTube or MP3 link</span>
          </span>
        </Tilt>
      </section>

      {recent.length > 0 && (
        <section>
          <h2 className="mb-3 font-display text-2xl font-extrabold">Jump back in</h2>
          <div className="grid grid-cols-2 gap-2 lg:grid-cols-3">
            {recent.map((track, i) => (
              <Tilt key={track.id || i} strength={7} onClick={() => actions.playFrom(recent, i)} className="group flex items-center gap-3 overflow-hidden rounded-lg bg-raised pr-3 text-left hover:bg-hover">
                <Cover src={track.cover} className="h-14 w-14 shrink-0" />
                <span className="min-w-0 flex-1 truncate text-sm font-semibold">{track.title}</span>
                <Play size={16} fill="currentColor" className="hidden shrink-0 text-accent group-hover:block" />
              </Tilt>
            ))}
          </div>
        </section>
      )}

      </div>

      <ListeningStats stats={stats} actions={actions} currentKey={currentKey} />
      </div>

      {(shown.loading || shown.tracks.length > 0) && (
        <section>
          <h2 className="mb-3 font-display text-2xl font-extrabold">All songs in {shown.title.toLowerCase()}</h2>
          {shown.loading ? <TrackSkeleton /> : <TrackList tracks={shown.tracks} {...listProps} />}
        </section>
      )}
    </div>
  );
}
