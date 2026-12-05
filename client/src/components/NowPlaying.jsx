import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronDown, Heart, ListMusic, Moon, Volume2, VolumeX, Maximize, Minimize, SlidersHorizontal, Sparkles } from 'lucide-react';
import Visualizer from './Visualizer';
import VisualControls, { DEFAULT_PREFS } from './VisualControls';
import { Cover, IconButton } from './ui';
import { SeekBar, Transport } from './Player';
import { useStored } from '../hooks/useStored';
import { useStable } from '../hooks/useStable';
import { VISUALS } from '../lib/visuals';
import { cx, trackKey } from '../lib/utils';

// Visuals take turns in a shuffled order, so none repeats until all have played
let bag = [];
const nextVisual = (current) => {
  if (!bag.length) bag = VISUALS.map(([id]) => id).sort(() => Math.random() - 0.5);
  if (bag.at(-1) === current) bag.unshift(bag.pop());
  return bag.pop();
};
const REACTIONS = ['❤️', '🔥', '👏', '🎶'];
const IDLE_MS = 4000;

/** Full-screen "visual stage": artwork, live visuals and controls */
export default function NowPlaying({ player, library, tint, room, analyser, onClose, onQueue, onSleep, sleepActive, onMood }) {
  const { track, actions, isPlaying, isMuted, volume } = player;
  const [savedStyle, setStyle] = useStored('visual', 'orbit');
  const [style, styleName, layout] = VISUALS.find(([id]) => id === savedStyle) ?? VISUALS[0];
  // A new key, so earlier saved settings don't keep the automatic show switched off
  const [savedPrefs, setPrefs] = useStored('stagePrefs', DEFAULT_PREFS);
  const prefs = { ...DEFAULT_PREFS, ...savedPrefs };
  const [listening, setListening] = useState(analyser.listening);
  const [listenError, setListenError] = useState('');
  const [tempos, setTempos] = useStored('tempos', {});
  const [customising, setCustomising] = useState(false);
  const songKey = trackKey(track);
  const tapped = track.isYouTube ? tempos[songKey] : null;
  const uiTint = typeof prefs.color === 'number' ? `hsl(${prefs.color} 80% 55%)` : `rgb(${tint})`;
  const [idle, setIdle] = useState(false);
  const [isFullscreen, setFullscreen] = useState(false);
  const [heartBurst, setHeartBurst] = useState(0);
  const rootRef = useRef(null);
  const artRef = useRef(null);
  const visualRef = useRef(null);
  const idleTimer = useRef(null);
  const lastTap = useRef(0);
  const liveRef = useRef(null);
  const glowRef = useRef(null);
  const edgeRef = useRef(null);
  const bounceRef = useRef(null);
  const haloRef = useRef(null);
  const photo = prefs.centre === 'photo';
  const round = !photo || layout !== 'card';
  const mini = photo && layout === 'mini';
  const wide = track.isYouTube && !round; // YouTube art is 16:9

  const liked = library.likedKeys.has(trackKey(track));

  // Controls fade away while the music plays and nothing is touched
  const wake = useCallback(() => {
    setIdle(false);
    clearTimeout(idleTimer.current);
    idleTimer.current = setTimeout(() => setIdle(true), IDLE_MS);
  }, []);

  useEffect(() => {
    const previous = document.activeElement;
    rootRef.current.focus();
    analyser.start();
    wake();
    window.addEventListener('keydown', wake);
    const onFullscreen = () => setFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFullscreen);
    return () => {
      clearTimeout(idleTimer.current);
      window.removeEventListener('keydown', wake);
      document.removeEventListener('fullscreenchange', onFullscreen);
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
      previous?.focus?.();
    };
  }, [analyser, wake]);

  useEffect(() => {
    analyser.setTempo(tapped ?? null);
    return () => analyser.setTempo(null);
  }, [analyser, tapped]);

  const changedAt = useRef(null);
  const change = useCallback(() => {
    changedAt.current = performance.now();
    setStyle(nextVisual);
  }, [setStyle]);

  // Called every frame: once the time is up, change on the next beat
  const show = useStable({
    step(beat) {
      const now = performance.now();
      changedAt.current ??= now;
      if (!prefs.auto || !isPlaying || customising) return;
      const waited = now - changedAt.current - prefs.every * 1000;
      if (waited > 0 && (beat || waited > 2500)) change();
    },
  });

  // Every new song opens with a new visual
  const lastSong = useRef(songKey);
  useEffect(() => {
    if (lastSong.current === songKey) return;
    lastSong.current = songKey;
    if (prefs.auto) change();
  }, [songKey, prefs.auto, change]);

  // The microphone or tab capture never outlives the stage or the YouTube song
  useEffect(() => () => analyser.stopListening(), [analyser]);
  useEffect(() => {
    if (!track.isYouTube) analyser.stopListening();
  }, [analyser, track.isYouTube]);

  const onListen = async (kind) => {
    setListenError('');
    if (!kind) return analyser.stopListening();
    try {
      await analyser.listen(kind, () => setListening(null));
      setListening(kind);
    } catch (error) {
      setListenError(error.message === 'no-audio' ? 'No sound was shared. Try again with "Also share tab audio" on.' : 'Permission was not given, so nothing is being heard.');
    }
  };

  const saveTempo = (next) => {
    setTempos((all) => {
      const rest = Object.entries(all).filter(([key]) => key !== songKey).slice(-49);
      return Object.fromEntries(next ? [...rest, [songKey, next]] : rest);
    });
  };

  // Friends' reactions light up the stage too
  const seen = useRef(new Set(room.reactions.map((r) => r.id)));
  useEffect(() => {
    room.reactions.forEach((reaction) => {
      if (seen.current.has(reaction.id)) return;
      seen.current.add(reaction.id);
      visualRef.current?.burst();
    });
  }, [room.reactions]);

  // Only transform and opacity change per frame: the GPU can do those cheaply
  const onFrame = useCallback((frame) => {
    if (!frame) return; // reduced motion: the interface stays still
    const { pulse, bass, energy } = frame;
    show.step(frame.beat);
    if (glowRef.current) {
      glowRef.current.style.opacity = Math.min(1, 0.5 + pulse * 0.35 + energy * 0.4);
      glowRef.current.style.transform = `scale(${1 + bass * 0.14})`;
    }
    if (edgeRef.current) edgeRef.current.style.opacity = pulse * 0.9;
    if (bounceRef.current) bounceRef.current.style.transform = `scale(${1 + bass * 0.03 + pulse * 0.07})`;
    if (haloRef.current) {
      haloRef.current.style.opacity = 0.15 + pulse * 0.85;
      haloRef.current.style.transform = `scale(${0.96 + pulse * 0.12})`;
    }
    if (liveRef.current) liveRef.current.style.opacity = frame.live ? '1' : '0';
  }, [show]);

  const onStageTap = (e) => {
    if (e.target.closest('button, input, label, [data-panel]')) return;
    const rect = rootRef.current.getBoundingClientRect();
    visualRef.current?.burst(e.clientX - rect.left, e.clientY - rect.top);
    const now = Date.now();
    if (now - lastTap.current < 320) {
      if (!liked) library.toggleLike(track);
      setHeartBurst((n) => n + 1);
      lastTap.current = 0;
    } else lastTap.current = now;
  };

  const toggleFullscreen = () => {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    else rootRef.current.requestFullscreen?.().catch(() => {});
  };

  const hidden = idle && isPlaying && !customising;
  const fade = cx('relative transition-opacity duration-700 focus-within:opacity-100', hidden && 'pointer-events-none opacity-0');

  return (
    <div
      ref={rootRef}
      tabIndex={-1}
      role="dialog"
      aria-label="Now playing"
      data-theme="dark"
      onPointerMove={(e) => {
        wake();
        // Drag to paint with sparks
        if (!e.buttons || e.target.closest('button, input, label, [data-panel]')) return;
        const rect = rootRef.current.getBoundingClientRect();
        visualRef.current?.trail(e.clientX - rect.left, e.clientY - rect.top);
      }}
      onPointerDown={(e) => { wake(); onStageTap(e); }}
      onDragStart={(e) => e.preventDefault()}
      style={{ '--glow': `color-mix(in oklab, ${uiTint}, white 28%)`, '--accent': 'var(--glow)' }}
      className={cx('stage animate-sheet fixed inset-0 z-40 flex select-none flex-col overflow-hidden bg-bg text-text outline-none', hidden && 'cursor-none')}
    >
      <div
        ref={glowRef}
        aria-hidden="true"
        className="absolute inset-0 transition-[background] duration-1000"
        style={{ background: `radial-gradient(90% 70% at 50% 34%, color-mix(in srgb, ${uiTint} 55%, transparent), transparent 72%)` }}
      />
      <Visualizer
        ref={visualRef}
        style={style}
        tint={tint}
        analyser={analyser}
        isPlaying={isPlaying}
        usesAudioElement={!track.isYouTube}
        anchorRef={artRef}
        onFrame={onFrame}
        beatRings
        prefs={prefs}
        core={!photo && layout === 'disc'}
        className="[mask-image:linear-gradient(to_bottom,black_52%,transparent_74%)]"
      />
      {/* Keeps title and controls readable over busy visuals */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-[55%] bg-gradient-to-t from-bg via-bg/70 to-transparent" />
      <div ref={edgeRef} aria-hidden="true" className="stage-edge pointer-events-none absolute inset-0 opacity-0" />

      <div className={cx(fade, 'flex items-center gap-1 p-3 sm:p-5')}>
        <IconButton label="Close player" onClick={onClose} className="text-text">
          <ChevronDown size={24} />
        </IconButton>
        <div className="min-w-0 flex-1 text-center">
          <p className="truncate text-sm font-semibold">
            {room.isActive ? `Listening in ${room.roomId} · ${room.members.length}` : 'Now playing'}
          </p>
          {track.isYouTube ? (
            <button type="button" onClick={() => setCustomising(true)} className="text-xs text-muted underline underline-offset-2">
              {listening ? `Hearing ${listening === 'tab' ? 'tab audio' : 'your mic'}` : tapped ? `Following your beat · ${tapped.bpm} BPM` : 'YouTube: set up the beat'}
              {listening && <span ref={liveRef} className="opacity-0"> · reacting</span>}
            </button>
          ) : (
            <p ref={liveRef} className="text-xs text-muted opacity-0 transition-opacity">Reacting to the audio</p>
          )}
        </div>
        <IconButton label={isFullscreen ? 'Exit full screen' : 'Full screen'} onClick={toggleFullscreen} className="hidden text-text sm:grid">
          {isFullscreen ? <Minimize size={19} /> : <Maximize size={19} />}
        </IconButton>
        <IconButton label="Sleep timer" active={sleepActive} onClick={onSleep} className="sm:hidden">
          <Moon size={19} />
        </IconButton>
        <IconButton label="Mood mode (themes)" onClick={onMood} className="text-text">
          <Sparkles size={19} />
        </IconButton>
        <IconButton label="Customise visuals" active={customising} onClick={() => setCustomising((open) => !open)} className="text-text">
          <SlidersHorizontal size={19} />
        </IconButton>
        <IconButton label="Queue" onClick={onQueue} className="text-text">
          <ListMusic size={20} />
        </IconButton>
      </div>

      <div className="relative flex min-h-0 flex-1 touch-none items-center justify-center px-6">
        {/* Says which visual just arrived, then gets out of the way */}
        <p key={style} className="visual-name pointer-events-none absolute left-1/2 top-1 -translate-x-1/2 whitespace-nowrap rounded-full bg-black/40 px-3 py-1 text-xs font-semibold">
          {styleName}
        </p>
        <div ref={bounceRef} className={cx('relative', 'transition-opacity duration-700 [&>div]:[transition-property:border-radius,width,height,scale]', mini && 'opacity-90 [&>div]:scale-50')}>
          {photo && !mini && (
            <span ref={haloRef} aria-hidden="true" className={cx('stage-halo absolute inset-0 opacity-0 transition-[border-radius] duration-700', round ? 'rounded-full' : 'rounded-2xl')} />
          )}
          <div
            ref={artRef}
            className={cx(
              'relative overflow-hidden shadow-2xl transition-[border-radius,width,height] duration-700 ease-in-out',
              !photo && 'invisible', // still marks where the visual is centred
              round
                ? 'h-[min(27vh,52vw)] w-[min(27vh,52vw)] rounded-full'
                : wide
                  ? 'h-[min(28vh,48vw)] w-[min(49.8vh,85.3vw)] rounded-2xl'
                  : 'h-[min(32vh,66vw)] w-[min(32vh,66vw)] rounded-2xl'
            )}
          >
            <Cover
              src={track.cover}
              alt={`Artwork for ${track.title}`}
              className={cx('h-full w-full', round && 'animate-[spin_24s_linear_infinite]')}
            />
          </div>
        </div>
        {heartBurst > 0 && (
          <Heart key={heartBurst} size={96} fill="currentColor" aria-hidden="true" className="animate-pop pointer-events-none absolute text-accent" />
        )}
      </div>

      <div className={cx(fade, 'stage-controls mx-auto flex w-full max-w-xl flex-col gap-3 px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]')}>
        <div className="flex items-center gap-3">
          {!photo && <Cover src={track.cover} alt="" className="h-14 w-14 shrink-0 rounded-xl" />}
          <div className="min-w-0 flex-1">
            <h2 className="line-clamp-2 font-display text-2xl font-extrabold leading-tight sm:text-3xl">{track.title}</h2>
            <p className="truncate text-muted">{track.artist}</p>
          </div>
          <IconButton label={liked ? 'Unlike' : 'Like'} aria-pressed={liked} active={liked} onClick={() => library.toggleLike(track)}>
            <Heart size={22} fill={liked ? 'currentColor' : 'none'} />
          </IconButton>
        </div>

        <SeekBar clock={player.clock} duration={player.duration} onSeek={actions.seek} />
        <Transport player={player} large />

        {/* Phones have hardware volume buttons */}
        <div className="hidden items-center gap-2 sm:flex">
          <IconButton label={isMuted ? 'Unmute' : 'Mute'} onClick={actions.toggleMute}>
            {isMuted ? <VolumeX size={18} /> : <Volume2 size={18} />}
          </IconButton>
          <input
            type="range"
            className="slider"
            aria-label="Volume"
            min="0"
            max="1"
            step="0.01"
            value={isMuted ? 0 : volume}
            onChange={(e) => actions.setVolume(Number(e.target.value))}
            style={{ '--fill': `${(isMuted ? 0 : volume) * 100}%` }}
          />
          <IconButton label="Sleep timer" active={sleepActive} onClick={onSleep}>
            <Moon size={18} />
          </IconButton>
        </div>

        {room.isActive && (
          <div role="group" aria-label="Send a reaction" className="mx-auto flex rounded-full bg-white/10 p-1">
            {REACTIONS.map((emoji) => (
              <button key={emoji} type="button" aria-label={`React ${emoji}`} onClick={() => room.sendReaction(emoji)} className="h-8 w-10 rounded-full hover:bg-white/10 active:scale-125">
                {emoji}
              </button>
            ))}
          </div>
        )}
      </div>

      {customising && (
        <VisualControls
          key={songKey}
          prefs={prefs}
          onChange={setPrefs}
          visual={style}
          onVisual={(id) => {
            // Picking one by hand keeps it, until automatic is switched on again
            setStyle(id);
            setPrefs({ ...prefs, auto: false });
          }}
          onNext={change}
          canTap={track.isYouTube}
          bpm={tapped?.bpm}
          listening={listening}
          listenError={listenError}
          onListen={onListen}
          onTempo={saveTempo}
          onClose={() => setCustomising(false)}
        />
      )}
    </div>
  );
}
