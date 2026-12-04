import { useCallback, useEffect, useRef, useState } from 'react';

export const BAND_COUNT = 64;

/** Only browsers with captureStream can "listen in" without rerouting playback */
export const canAnalyse =
  typeof HTMLMediaElement !== 'undefined' && 'captureStream' in HTMLMediaElement.prototype;

/** Ways to hear audio we can't read directly (YouTube). Both ask the listener first. */
export const LISTEN_SOURCES = {
  // Desktop Chrome and Edge can share this tab's sound
  tab: Boolean(navigator.mediaDevices?.getDisplayMedia) && 'chrome' in window && !window.matchMedia('(pointer: coarse)').matches,
  mic: Boolean(navigator.mediaDevices?.getUserMedia),
};

/**
 * Frequency data for visuals. Audio is tapped as a copy (captureStream), so a
 * failure here can never silence the song. When there is no signal to read
 * (YouTube, unsupported browser) a soft simulated pulse is returned with
 * `live: false`.
 */
export function useAudioAnalyser(audioRef) {
  const graph = useRef(null);
  const state = useRef({ average: 0, lastBeat: 0, lastSignal: 0, lastRead: 0, beatIndex: 0 });
  const tempo = useRef(null); // { bpm, at } tapped by the listener, for unreadable audio
  const [raw] = useState(() => new Float32Array(BAND_COUNT));
  const [frame] = useState(() => ({ bands: new Float32Array(BAND_COUNT), energy: 0, bass: 0, pulse: 0, beat: false, live: false }));

  const attach = useCallback(() => {
    const audio = audioRef.current;
    const g = graph.current;
    if (!g || !audio || !canAnalyse || g.external) return;
    try {
      const track = audio.captureStream().getAudioTracks().filter((t) => t.readyState === 'live').pop();
      if (!track || track.id === g.trackId) return;
      g.source?.disconnect();
      g.source = g.context.createMediaStreamSource(new MediaStream([track]));
      g.source.connect(g.analyser);
      g.trackId = track.id;
    } catch {
      /* cross-origin without CORS: stay on the simulated pulse */
    }
  }, [audioRef]);

  /** Call when visuals appear (after a click, so the AudioContext may start) */
  const connect = useCallback(() => {
    if (!graph.current) {
      const context = new AudioContext();
      const analyser = context.createAnalyser();
      analyser.fftSize = 1024;
      analyser.smoothingTimeConstant = 0.78;
      graph.current = { context, analyser, data: new Uint8Array(analyser.frequencyBinCount), source: null, trackId: '', external: null };
    }
    graph.current.context.resume().catch(() => {});
    return graph.current;
  }, []);

  const start = useCallback(() => {
    if (!canAnalyse) return;
    connect();
    attach();
  }, [attach, connect]);

  const stopListening = useCallback(() => {
    const g = graph.current;
    if (!g?.external) return;
    const { stream, onEnd } = g.external;
    g.external = null;
    stream.getTracks().forEach((track) => track.stop());
    g.source?.disconnect();
    g.source = null;
    g.trackId = '';
    onEnd?.();
    attach();
  }, [attach]);

  /**
   * Analyse the tab's sound or the microphone. Audio stays on this device and is
   * never connected to the speakers, recorded or sent anywhere.
   */
  const listen = useCallback(async (kind, onEnd) => {
    stopListening();
    const raw = { echoCancellation: false, noiseSuppression: false, autoGainControl: false };
    const stream = kind === 'tab'
      ? await navigator.mediaDevices.getDisplayMedia({ video: true, audio: raw, preferCurrentTab: true, selfBrowserSurface: 'include' })
      : await navigator.mediaDevices.getUserMedia({ audio: raw });
    const [sound] = stream.getAudioTracks();
    if (!sound) {
      stream.getTracks().forEach((track) => track.stop());
      throw new Error('no-audio');
    }
    const g = connect();
    g.source?.disconnect();
    const input = g.context.createMediaStreamSource(new MediaStream([sound]));
    const gain = g.context.createGain();
    gain.gain.value = kind === 'mic' ? 3 : 1; // a speaker across the room is quiet
    input.connect(gain);
    gain.connect(g.analyser);
    g.source = input;
    g.external = { kind, stream, onEnd };
    sound.addEventListener('ended', stopListening); // "Stop sharing" in the browser bar
  }, [connect, stopListening]);

  useEffect(() => {
    const audio = audioRef.current;
    // A normal song can be read directly, so stop listening from outside
    const onPlaying = () => (graph.current?.external ? stopListening() : attach());
    audio?.addEventListener('playing', onPlaying);
    return () => audio?.removeEventListener('playing', onPlaying);
  }, [audioRef, attach, stopListening]);

  const read = useCallback((isPlaying, usesAudioElement) => {
    const now = performance.now();
    const s = state.current;
    // Several canvases ask in the same frame: compute once, so smoothing stays even
    if (now - s.lastRead < 8) return frame;
    s.lastRead = now;
    const g = graph.current;
    let signal = 0;

    const readable = Boolean(g && isPlaying && (usesAudioElement || g.external));
    if (readable) {
      g.analyser.getByteFrequencyData(g.data);
      const bins = g.data.length * 0.7; // the top of the spectrum is mostly empty
      for (let i = 0; i < BAND_COUNT; i++) {
        // Logarithmic grouping so bass doesn't take only the first two bars
        const from = Math.floor(bins ** (i / BAND_COUNT));
        const to = Math.max(from + 1, Math.floor(bins ** ((i + 1) / BAND_COUNT)));
        let peak = 0;
        for (let n = from; n < to; n++) peak = Math.max(peak, g.data[n]);
        raw[i] = (peak / 255) ** 1.6;
        signal += raw[i];
      }
    }
    if (signal > 0.05) s.lastSignal = now;
    frame.live = readable && now - s.lastSignal < 700;

    if (!frame.live) {
      const t = now / 1000;
      const strength = isPlaying ? 1 : 0.45; // still drifting while paused
      const tapped = tempo.current;
      const beats = tapped ? (Date.now() - tapped.at) / (60000 / tapped.bpm) : 0;
      const pulse = tapped ? Math.max(0, Math.cos(beats * Math.PI * 2)) ** 6 : Math.max(0, Math.sin(t * Math.PI * 1.8)) ** 6;
      for (let i = 0; i < BAND_COUNT; i++) {
        const wave = 0.5 + 0.5 * Math.sin(t * 2.1 + i * 0.35) * Math.sin(t * 1.3 - i * 0.13);
        raw[i] = strength * (0.12 + 0.35 * wave + 0.3 * pulse * (1 - i / BAND_COUNT));
      }
    }

    // Soften: blend with neighbours, rise quickly and fall slowly
    for (let i = 0; i < BAND_COUNT; i++) {
      const target = (raw[Math.max(0, i - 1)] + raw[i] * 2 + raw[Math.min(BAND_COUNT - 1, i + 1)]) / 4;
      frame.bands[i] += (target - frame.bands[i]) * (target > frame.bands[i] ? 0.38 : 0.1);
    }

    let total = 0;
    let bass = 0;
    for (let i = 0; i < BAND_COUNT; i++) {
      total += frame.bands[i];
      if (i < 14) bass += frame.bands[i];
    }
    frame.energy = total / BAND_COUNT;
    frame.bass = bass / 14;
    let punch = 0;
    for (let i = 0; i < 14; i++) punch += raw[i];
    punch /= 14;
    const rise = isPlaying ? punch - s.average : 0;
    frame.beat = rise > s.average * 0.06 && punch > 0.2 && now - s.lastBeat > 260;
    // A tapped tempo is exact: one beat each time the count moves on
    if (!frame.live && isPlaying && tempo.current) {
      const index = Math.floor((Date.now() - tempo.current.at) / (60000 / tempo.current.bpm));
      frame.beat = index !== s.beatIndex;
      s.beatIndex = index;
    }
    if (frame.beat) s.lastBeat = now;
    // Eases in and out, so the UI swells on a beat instead of flashing
    const goal = Math.max(now - s.lastBeat < 130 ? 1 : 0, Math.min(1, Math.max(0, rise * 5)));
    frame.pulse += (goal - frame.pulse) * (goal > frame.pulse ? 0.35 : 0.08);
    s.average = s.average * 0.93 + punch * 0.07;
    return frame;
  }, [audioRef, frame, raw]); // eslint-disable-line react-hooks/exhaustive-deps

  const [api] = useState(() => ({ start, read, listen, stopListening, listening: () => graph.current?.external?.kind ?? null, setTempo: (next) => { tempo.current = next; } }));
  return api;
}
