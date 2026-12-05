import React, { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import { X, Zap, CloudRain, Megaphone, Heart, Maximize, Minimize, ListMusic, Play, Volume2, VolumeX, Palette, AudioLines } from 'lucide-react';
import { SeekBar, Transport } from './Player';
import { Cover, IconButton } from './ui';
import Visualizer from './Visualizer';
import { useStored } from '../hooks/useStored';
import { MOODS, THEMES, detectMood, themeFor } from '../lib/themes';
import { cx, trackKey } from '../lib/utils';
import './mood.css';
import ShaderScene from './ShaderScene';

// Three.js is large, so it loads only when mood mode is opened
const Scene3D = lazy(() => import('./Scene3D'));

/** Two-tone truck horn */
function honk(context) {
  const now = context.currentTime;
  [[0, 0.22], [0.3, 0.55]].forEach(([start, length]) => {
    [311, 392].forEach((frequency) => {
      const tone = context.createOscillator();
      const gain = context.createGain();
      tone.type = 'sawtooth';
      tone.frequency.value = frequency;
      gain.gain.setValueAtTime(0, now + start);
      gain.gain.linearRampToValueAtTime(0.09, now + start + 0.03);
      gain.gain.setValueAtTime(0.09, now + start + length - 0.05);
      gain.gain.linearRampToValueAtTime(0, now + start + length);
      tone.connect(gain).connect(context.destination);
      tone.start(now + start);
      tone.stop(now + start + length);
    });
  });
}

/** Looping noise through a low-pass filter: the raw material for rain and thunder */
function noiseSource(context, cutoff) {
  const buffer = context.createBuffer(1, context.sampleRate * 3, context.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  const source = context.createBufferSource();
  source.buffer = buffer;
  source.loop = true;
  const filter = context.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = cutoff;
  const gain = context.createGain();
  source.connect(filter).connect(gain).connect(context.destination);
  return { source, gain };
}

function thunder(context) {
  const now = context.currentTime;
  const { source, gain } = noiseSource(context, 180);
  gain.gain.setValueAtTime(0, now);
  gain.gain.linearRampToValueAtTime(0.7, now + 0.15);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 2.8);
  source.start(now);
  source.stop(now + 3);
}

/** Full-screen scene that follows the mood of the song, with live visuals */
export default function MoodMode({ player, library, trending, analyser, onClose }) {
  const { track, actions, isPlaying, isMuted, volume } = player;
  const [picked, setPicked] = useStored('moodTheme', 'auto');
  const [visualsOn, setVisualsOn] = useStored('moodVisuals', true);
  const [themesOpen, setThemesOpen] = useState(false);
  const theme = THEMES.find((t) => t.id === picked) ?? themeFor(track);
  const mood = detectMood(track);
  const rainy = theme.particles === 'rain';
  const [listOpen, setListOpen] = useState(false);
  const [sourceId, setSourceId] = useState(() => (library.liked.length ? 'liked' : 'trending'));
  const [isFullscreen, setFullscreen] = useState(false);
  const [flash, setFlash] = useState(0);
  const [rainSound, setRainSound] = useState(false);
  const rootRef = useRef(null);
  const levels = useRef({ pulse: 0, bass: 0 }); // latest beat, for the cinematic scenes
  const onFrame = useCallback((frame) => {
    if (frame) levels.current = { pulse: frame.pulse, bass: frame.bass };
  }, []);
  const audioContext = useRef(null);

  const sources = [
    { id: 'liked', name: 'My Favourites', tracks: library.liked },
    ...library.playlists.map((p) => ({ id: p.id, name: p.name, tracks: p.tracks })),
    { id: 'trending', name: 'Trending', tracks: trending },
  ];
  const source = sources.find((s) => s.id === sourceId) ?? sources[0];
  const liked = track && library.likedKeys.has(trackKey(track));

  useEffect(() => {
    const previous = document.activeElement;
    rootRef.current.focus();
    analyser.start();
    const onFullscreen = () => setFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFullscreen);
    return () => {
      document.removeEventListener('fullscreenchange', onFullscreen);
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
      audioContext.current?.close();
      audioContext.current = null;
      previous?.focus?.();
    };
  }, [analyser]);

  const getContext = () => {
    const Context = window.AudioContext || window.webkitAudioContext;
    if (!Context) return null;
    audioContext.current ||= new Context();
    audioContext.current.resume();
    return audioContext.current;
  };

  const lightning = () => {
    setFlash((n) => n + 1);
    const context = getContext();
    if (context) thunder(context);
  };

  useEffect(() => {
    const context = audioContext.current;
    if (!rainSound || !rainy || !context) return;
    const { source, gain } = noiseSource(context, 1400);
    gain.gain.value = 0.07;
    source.start();
    return () => source.stop();
  }, [rainSound, rainy]);

  const toggleRainSound = () => {
    if (getContext()) setRainSound((on) => !on);
  };

  const blowHorn = () => {
    const context = getContext();
    if (context) honk(context);
  };

  const chooseTheme = (id) => {
    setPicked(id);
    setThemesOpen(false); // get out of the way so the new scene can be seen
  };

  const toggleFullscreen = () => {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    else rootRef.current.requestFullscreen?.().catch(() => {});
  };

  return (
    <div
      ref={rootRef}
      tabIndex={-1}
      role="dialog"
      aria-label="Mood mode"
      data-theme="dark"
      style={{ '--accent': `rgb(${theme.tint})`, '--accent-ink': '#0c0c0d' }}
      className={cx('animate-sheet fixed inset-0 z-40 flex flex-col overflow-hidden bg-black text-text outline-none', !isPlaying && 'mood-parked')}
    >
      <div className="absolute inset-0">
        {theme.shader ? (
          <div className="absolute inset-0" style={{ background: `linear-gradient(${theme.sky.join(', ')})` }}>
            <ShaderScene key={theme.id} name={theme.shader} isPlaying={isPlaying} levels={levels} />
            <Visualizer style="none" tint={theme.tint} analyser={analyser} isPlaying={isPlaying} usesAudioElement={!track?.isYouTube} onFrame={onFrame} className="pointer-events-none" />
          </div>
        ) : (
          <Suspense fallback={<div className="absolute inset-0" style={{ background: `linear-gradient(${theme.sky.join(', ')})` }} />}>
            <Scene3D key={theme.id} theme={theme} isPlaying={isPlaying}>
            {visualsOn && (
              <Visualizer style={theme.visual} tint={theme.tint} analyser={analyser} isPlaying={isPlaying} usesAudioElement={!track?.isYouTube} className="pointer-events-none opacity-60 mix-blend-screen [mask-image:linear-gradient(to_bottom,black_25%,transparent_62%)]" />
            )}
            </Scene3D>
          </Suspense>
        )}
        {flash > 0 && <div key={flash} className="mood-flash" aria-hidden="true" />}
      </div>

      <div className="absolute inset-x-0 top-0 flex items-center gap-1 p-3">
        <IconButton label="Leave mood mode" onClick={onClose} className="bg-black/40 !text-white">
          <X size={20} />
        </IconButton>
        <p className="min-w-0 flex-1 truncate text-center font-display text-lg font-extrabold text-white [text-shadow:0_1px_6px_rgb(0_0_0/0.8)]">{theme.name}</p>
        {rainy && (
          <IconButton label={rainSound ? 'Turn rain sound off' : 'Turn rain sound on'} aria-pressed={rainSound} onClick={toggleRainSound} className={cx('!text-white', rainSound ? 'bg-accent/70' : 'bg-black/40')}>
            <CloudRain size={18} />
          </IconButton>
        )}
        {!theme.shader && (
          <IconButton label={visualsOn ? 'Hide visuals' : 'Show visuals'} aria-pressed={visualsOn} onClick={() => setVisualsOn((on) => !on)} className={cx('!text-white', visualsOn ? 'bg-accent/70' : 'bg-black/40')}>
            <AudioLines size={18} />
          </IconButton>
        )}
        <IconButton label="Themes" aria-pressed={themesOpen} onClick={() => { setThemesOpen((open) => !open); setListOpen(false); }} className="bg-black/40 !text-white">
          <Palette size={18} />
        </IconButton>
        <IconButton label={isFullscreen ? 'Exit full screen' : 'Full screen'} onClick={toggleFullscreen} className="bg-black/40 !text-white">
          {isFullscreen ? <Minimize size={18} /> : <Maximize size={18} />}
        </IconButton>
      </div>

      {themesOpen && (
        <div className="absolute inset-x-2 top-16 mx-auto max-h-[60%] max-w-2xl overflow-y-auto rounded-2xl border border-line bg-surface/95 p-3 shadow-2xl">
          <button type="button" aria-pressed={picked === 'auto'} onClick={() => chooseTheme('auto')} className={picked === 'auto' ? 'btn btn-primary h-9' : 'btn btn-soft h-9'}>
            Auto: match the song
          </button>
          <p className="mt-1 text-xs text-muted">
            {mood ? `This song looks like: ${MOODS.find(([id]) => id === mood)[1]}` : 'No mood found in this song’s name, so Auto picks a cinematic one.'}
          </p>
          {[['cinema', '✨ Cinematic (naya)'], ...MOODS].map(([id, label]) => (
            <section key={id} className="mt-3">
              <h3 className="mb-1.5 text-sm font-semibold">{label}</h3>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {THEMES.filter((t) => (id === 'cinema' ? t.shader : t.mood === id && !t.shader)).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    aria-pressed={theme.id === t.id}
                    onClick={() => chooseTheme(t.id)}
                    style={{ background: `linear-gradient(160deg, ${t.sky.join(', ')})` }}
                    className={cx('h-14 rounded-xl px-2 text-xs font-bold text-white [text-shadow:0_1px_4px_rgb(0_0_0/0.9)]', theme.id === t.id && 'outline-2 outline-white')}
                  >
                    {t.name}
                  </button>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}

      {listOpen && (
        <div className="absolute right-5 top-16 flex max-h-[55%] w-[min(22rem,calc(100%-1rem))] flex-col rounded-2xl border border-line bg-surface p-2 shadow-2xl">
          <select className="field mb-2" aria-label="Song list" value={source.id} onChange={(e) => setSourceId(e.target.value)}>
            {sources.map((s) => <option key={s.id} value={s.id}>{s.name} ({s.tracks.length})</option>)}
          </select>
          <ul className="min-h-0 overflow-y-auto">
            {source.tracks.map((item, i) => (
              <li key={`${trackKey(item)}-${i}`}>
                <button type="button" onClick={() => actions.playFrom(source.tracks, i)} className="flex w-full items-center gap-2 rounded-lg p-1.5 text-left hover:bg-hover">
                  <Cover src={item.cover} className="h-9 w-9 shrink-0 rounded-md" />
                  <span className={cx('truncate text-sm', trackKey(item) === trackKey(track) && 'font-bold text-accent')}>{item.title}</span>
                </button>
              </li>
            ))}
          </ul>
          {!source.tracks.length && <p className="p-3 text-sm text-muted">No songs here yet. Tap the heart on any song to add it.</p>}
        </div>
      )}

      {/* Player controls */}
      <div
        className="mood-dash relative mt-auto px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-14"
        style={{ background: `linear-gradient(transparent, color-mix(in srgb, ${theme.sky[0]} 62%, transparent) 40%, color-mix(in srgb, ${theme.sky[0]} 88%, transparent))` }}
      >
        <div className="mx-auto flex max-w-3xl flex-col gap-2">
          <div className="flex items-center gap-2">
            {track && <Cover src={track.cover} className="h-12 w-12 shrink-0 rounded-lg" />}
            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold">{track ? track.title : 'Radio is off'}</p>
              <p className="truncate text-sm text-muted">
                {player.isBlocked ? 'Press play to start the audio' : track ? track.artist : 'Pick a list and press play'}
              </p>
            </div>
            {track && (
              <IconButton label={liked ? 'Remove from My Favourites' : 'Add to My Favourites'} active={liked} onClick={() => library.toggleLike(track)}>
                <Heart size={20} fill={liked ? 'currentColor' : 'none'} />
              </IconButton>
            )}
            <IconButton label="Song list" active={listOpen} onClick={() => { setListOpen((open) => !open); setThemesOpen(false); }}>
              <ListMusic size={20} />
            </IconButton>
            {theme.prop === 'truck' && (
              <button type="button" className="btn btn-primary" onClick={blowHorn}>
                <Megaphone size={16} /> Horn
              </button>
            )}
            {rainy && theme.prop !== 'truck' && (
              <button type="button" className="btn btn-primary" onClick={lightning}>
                <Zap size={16} /> Thunder
              </button>
            )}
          </div>

          {track ? (
            <>
              <SeekBar clock={player.clock} duration={player.duration} onSeek={actions.seek} />
              <div className="flex items-center justify-center gap-4">
                <Transport player={player} />
                <div className="hidden items-center gap-1 sm:flex">
                  <IconButton label={isMuted ? 'Unmute' : 'Mute'} onClick={actions.toggleMute}>
                    {isMuted ? <VolumeX size={18} /> : <Volume2 size={18} />}
                  </IconButton>
                  <input
                    type="range"
                    className="slider !w-24"
                    aria-label="Volume"
                    min="0"
                    max="1"
                    step="0.01"
                    value={isMuted ? 0 : volume}
                    onChange={(e) => actions.setVolume(Number(e.target.value))}
                    style={{ '--fill': `${(isMuted ? 0 : volume) * 100}%` }}
                  />
                </div>
              </div>
            </>
          ) : (
            <button type="button" className="btn btn-primary self-center" disabled={!source.tracks.length} onClick={() => actions.playFrom(source.tracks, 0)}>
              <Play size={16} fill="currentColor" /> Start {source.name}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
