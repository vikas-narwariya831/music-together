import { useCallback, useEffect, useRef, useState } from 'react';
import { useStored } from './useStored';
import { useStable } from './useStable';
import { createClock } from './useClock';
import { canAnalyse } from './useAudioAnalyser';
import { trackKey } from '../lib/utils';

const DRIFT_TOLERANCE = 1.2; // seconds before a remote sync forces a seek
const MAX_CONSECUTIVE_ERRORS = 3;

/**
 * Single owner of playback. State is the source of truth; the <audio> element and
 * the YouTube bridge are reconciled from it.
 *
 * `syncRef.current(type, payload)` is called for actions the local user takes.
 * `remote.*` applies actions coming from the room and never echoes back.
 */
export function usePlayback({ onNotice }) {
  const [queue, setQueueState] = useStored('queue', []);
  const [index, setIndexState] = useStored('index', 0);
  const [isPlaying, setPlayingState] = useState(false);
  const [isBuffering, setBuffering] = useState(false);
  const [isBlocked, setBlocked] = useState(false); // browser refused autoplay
  const [clock] = useState(createClock);
  const [duration, setDuration] = useState(0);
  const [loadId, setLoadId] = useState(0);
  const [volume, setVolume] = useStored('volume', 0.85);
  const [isMuted, setMuted] = useState(false);
  const [isShuffle, setShuffle] = useStored('shuffle', false);
  const [repeatMode, setRepeatMode] = useStored('repeat', 'none'); // none | all | one

  const audioRef = useRef(null);
  const ytRef = useRef(null);
  const syncRef = useRef(null);
  const startAtRef = useRef(0);
  const errorCountRef = useRef(0);
  const onEndedRef = useRef(null);
  const noCorsRef = useRef(new Set()); // sources that refused a CORS request
  const live = useRef({ queue, index, isPlaying, currentTime: 0 });

  useEffect(() => {
    live.current.volume = volume;
  }, [volume]);

  const track = queue[index] || null;
  const key = trackKey(track);

  // Setters keep `live` current immediately, since socket events can arrive between renders
  const setQueue = (q) => { live.current.queue = q; setQueueState(q); };
  const setIndex = (i) => { live.current.index = i; setIndexState(i); };
  const setPlaying = (p) => { live.current.isPlaying = p; setPlayingState(p); };
  const setTime = (t) => { live.current.currentTime = t; clock.set(t); };

  const emit = (type, payload) => syncRef.current?.(type, payload);

  const load = (q, i, { playing = true, time = 0 } = {}) => {
    if (!q[i]) return;
    startAtRef.current = time;
    setQueue(q);
    setIndex(i);
    setTime(time);
    setDuration(q[i].duration || 0);
    setPlaying(playing);
    setBlocked(false);
    setLoadId((n) => n + 1);
  };

  const applySeek = (time) => {
    startAtRef.current = time;
    setTime(time);
    if (live.current.queue[live.current.index]?.isYouTube) ytRef.current?.seekTo(time);
    else if (audioRef.current?.readyState > 0) audioRef.current.currentTime = time;
  };

  const driftSeek = (time) => {
    if (Math.abs(live.current.currentTime - time) > DRIFT_TOLERANCE) applySeek(time);
  };

  /** Replace the queue without restarting the song that is already playing */
  const replaceQueue = (q, i) => {
    const currentKey = trackKey(live.current.queue[live.current.index]);
    let nextIndex = i;
    if (typeof nextIndex !== 'number') {
      const found = q.findIndex((t) => trackKey(t) === currentKey);
      nextIndex = found >= 0 ? found : Math.min(live.current.index, Math.max(0, q.length - 1));
    }
    setQueue(q);
    setIndex(nextIndex);
    if (trackKey(q[nextIndex]) !== currentKey) {
      startAtRef.current = 0;
      setTime(0);
      setDuration(q[nextIndex]?.duration || 0);
    }
  };

  const commitQueue = (q, i) => {
    replaceQueue(q, i);
    emit('queue', { queue: q, index: i });
  };

  const actions = useStable({
    playFrom(list, i) {
      errorCountRef.current = 0;
      load(list, i);
      emit('track', { queue: list, index: i });
    },
    toggle() {
      if (!live.current.queue[live.current.index]) return;
      const next = !live.current.isPlaying;
      setPlaying(next);
      setBlocked(false);
      emit(next ? 'play' : 'pause', { time: live.current.currentTime });
    },
    seek(time) {
      applySeek(time);
      emit('seek', { time });
    },
    seekBy(delta) {
      const max = duration || Infinity;
      actions.seek(Math.min(max, Math.max(0, live.current.currentTime + delta)));
    },
    next(auto = false) {
      const { queue: q, index: i } = live.current;
      if (!q.length) return;
      let target;
      if (auto && repeatMode === 'one') target = i;
      else if (isShuffle && q.length > 1) {
        target = Math.floor(Math.random() * (q.length - 1));
        if (target >= i) target += 1;
      } else target = i + 1;

      if (target >= q.length) {
        if (auto && repeatMode === 'none') {
          setPlaying(false);
          emit('pause', { time: live.current.currentTime });
          return;
        }
        target = 0;
      }
      load(q, target);
      emit('track', { queue: q, index: target });
    },
    prev() {
      const { queue: q, index: i, currentTime: t } = live.current;
      if (!q.length) return;
      if (t > 3) {
        actions.seek(0);
        return;
      }
      const target = (i - 1 + q.length) % q.length;
      load(q, target);
      emit('track', { queue: q, index: target });
    },
    playNext(item) {
      const { queue: q, index: i } = live.current;
      const updated = [...q];
      updated.splice(q.length ? i + 1 : 0, 0, item);
      commitQueue(updated, q.length ? i : 0);
      onNotice('Playing next');
    },
    addToQueue(item) {
      const { queue: q, index: i } = live.current;
      commitQueue([...q, item], q.length ? i : 0);
      onNotice('Added to queue');
    },
    removeAt(position) {
      const { queue: q, index: i } = live.current;
      const updated = q.filter((_, n) => n !== position);
      const nextIndex = position < i ? i - 1 : Math.min(i, Math.max(0, updated.length - 1));
      if (!updated.length) setPlaying(false);
      commitQueue(updated, nextIndex);
    },
    move(from, to) {
      const { queue: q, index: i } = live.current;
      if (to < 0 || to >= q.length || from === to) return;
      const updated = [...q];
      const [item] = updated.splice(from, 1);
      updated.splice(to, 0, item);
      let nextIndex = i;
      if (from === i) nextIndex = to;
      else if (from < i && to >= i) nextIndex = i - 1;
      else if (from > i && to <= i) nextIndex = i + 1;
      commitQueue(updated, nextIndex);
    },
    clearUpcoming() {
      const { queue: q, index: i } = live.current;
      commitQueue(q.slice(0, i + 1), i);
    },
    pause() {
      if (!live.current.isPlaying) return;
      setPlaying(false);
      emit('pause', { time: live.current.currentTime });
    },
    setVolume(value) {
      const v = Math.min(1, Math.max(0, value));
      setVolume(v);
      setMuted(v === 0);
    },
    volumeBy(delta) {
      actions.setVolume(live.current.volume + delta);
    },
    toggleMute() {
      if (isMuted && volume === 0) setVolume(0.5);
      setMuted(!isMuted);
    },
    toggleShuffle: () => setShuffle((s) => !s),
    cycleRepeat: () => setRepeatMode((m) => (m === 'none' ? 'all' : m === 'all' ? 'one' : 'none')),
  });

  const remote = useStable({
    state({ queue: q, index: i, isPlaying: playing, time }) {
      const list = q?.length ? q : live.current.queue;
      const sameSong = trackKey(list[i]) === trackKey(live.current.queue[live.current.index]);
      if (!sameSong) {
        load(list, i, { playing, time });
        return;
      }
      replaceQueue(list, i);
      setPlaying(playing);
      setBlocked(false);
      applySeek(time);
    },
    play(time) { setPlaying(true); driftSeek(time); },
    pause(time) { setPlaying(false); driftSeek(time); },
    seek(time) { driftSeek(time); },
    track({ index: i, isPlaying: playing, time }) {
      const { queue: q, index: current, currentTime: t } = live.current;
      // Our own change echoed back by the server: don't restart the song
      if (i === current && time === 0 && t < 3) {
        setPlaying(playing);
        return;
      }
      load(q, i, { playing, time });
    },
    queue(q, i) { replaceQueue(q, i); },
  });

  // Called by the media elements
  const media = useStable({
    time: (t) => setTime(t),
    duration: (d) => { if (Number.isFinite(d) && d > 0) setDuration(d); },
    buffering: (b) => setBuffering(b),
    playing: () => { errorCountRef.current = 0; setBuffering(false); setBlocked(false); },
    blocked: () => { setPlaying(false); setBuffering(false); setBlocked(true); },
    // The app decides what "ended" means (sleep timer, jam host)
    ended: () => onEndedRef.current?.(),
    error() {
      setBuffering(false);
      const current = live.current.queue[live.current.index];
      if (!current || !live.current.isPlaying) return;
      errorCountRef.current += 1;
      if (errorCountRef.current > MAX_CONSECUTIVE_ERRORS) {
        setPlaying(false);
        onNotice('Several songs failed to load. Check your connection.');
        return;
      }
      onNotice(`Couldn't play "${current.title}". Skipping.`);
      actions.next();
    },
  });

  const setEndedHandler = useCallback((fn) => { onEndedRef.current = fn; }, []);

  // Point the audio element at the current song
  useEffect(() => {
    const audio = audioRef.current;
    const current = live.current.queue[live.current.index];
    setBuffering(false);
    if (!current || current.isYouTube) {
      audio.pause();
      audio.removeAttribute('src');
      audio.load();
      return;
    }
    // CORS mode lets visuals read the audio; hosts without it are retried plainly
    if (canAnalyse && !noCorsRef.current.has(current.src)) audio.crossOrigin = 'anonymous';
    else audio.removeAttribute('crossorigin');
    audio.src = current.src;
    audio.load();
  }, [key, loadId]);

  const isYouTube = Boolean(track?.isYouTube);
  useEffect(() => {
    const audio = audioRef.current;
    if (!key || isYouTube) return;
    if (!isPlaying) {
      audio.pause();
      return;
    }
    audio.play().catch((err) => {
      if (err.name === 'NotAllowedError') media.blocked();
    });
  }, [isPlaying, key, isYouTube, loadId, media]);

  useEffect(() => {
    audioRef.current.volume = isMuted ? 0 : volume;
  }, [volume, isMuted]);

  const audioProps = {
    ref: audioRef,
    preload: 'metadata',
    onTimeUpdate: (e) => media.time(e.currentTarget.currentTime),
    onLoadedMetadata: (e) => {
      media.duration(e.currentTarget.duration);
      if (startAtRef.current > 0) e.currentTarget.currentTime = startAtRef.current;
    },
    onWaiting: () => media.buffering(true),
    onPlaying: () => media.playing(),
    onCanPlay: () => media.buffering(false),
    onEnded: () => media.ended(),
    onError: (e) => {
      const audio = e.currentTarget;
      const current = live.current.queue[live.current.index];
      if (current && !current.isYouTube && audio.hasAttribute('crossorigin')) {
        noCorsRef.current.add(current.src);
        startAtRef.current = live.current.currentTime;
        audio.removeAttribute('crossorigin');
        audio.src = current.src;
        audio.load();
        if (live.current.isPlaying) audio.play().catch(() => {});
        return;
      }
      media.error();
    },
  };

  return {
    queue, index, track, loadId,
    isPlaying, isBuffering, isBlocked,
    clock, duration: duration || track?.duration || 0,
    volume, isMuted, isShuffle, repeatMode,
    actions, remote, media, live, syncRef, setEndedHandler,
    audioProps, ytRef, startAtRef,
  };
}
