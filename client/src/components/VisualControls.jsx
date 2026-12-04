import React, { useRef, useState } from 'react';
import { RotateCcw, Shuffle, X } from 'lucide-react';
import { IconButton } from './ui';
import { LISTEN_SOURCES } from '../hooks/useAudioAnalyser';
import { VISUAL_GROUPS, VISUALS } from '../lib/visuals';
import { cx } from '../lib/utils';

export const DEFAULT_PREFS = { strength: 1, speed: 1, color: 'song', auto: true, every: 15, spark: 'auto', beatSparks: true, centre: 'visual' };

const SPARKS = [['auto', 'Auto'], ['dots', 'Dots'], ['hearts', '♥\uFE0E Hearts'], ['stars', '★ Stars'], ['notes', '♪ Notes'], ['glints', '✦ Glints'], ['flowers', '✿\uFE0E Flowers'], ['off', 'Off']];

const PACES = [8, 15, 30];

const SWATCHES = [350, 28, 48, 140, 190, 225, 275, 320];

/** Taps further apart than this start a new count */
const TAP_RESET_MS = 2000;

function Range({ label, value, min, max, onChange }) {
  return (
    <label className="flex items-center gap-3">
      <span className="w-24 shrink-0 text-muted">{label}</span>
      <input
        type="range"
        className="slider"
        min={min}
        max={max}
        step="0.1"
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        style={{ '--fill': `${((value - min) / (max - min)) * 100}%` }}
      />
      <span className="w-9 text-right tabular-nums text-muted">{value.toFixed(1)}×</span>
    </label>
  );
}

/** The listener's own settings for the visual stage */
export default function VisualControls({ prefs, onChange, visual, onVisual, onNext, canTap, bpm, onTempo, listening, listenError, onListen, onClose }) {
  const taps = useRef([]);
  const [count, setCount] = useState(0);
  const [group, setGroup] = useState(() => VISUAL_GROUPS.find(([, list]) => list.some(([id]) => id === visual))?.[0] ?? VISUAL_GROUPS[0][0]);
  const set = (patch) => onChange({ ...prefs, ...patch });

  const tap = () => {
    const now = performance.now();
    if (now - (taps.current.at(-1) ?? 0) > TAP_RESET_MS) taps.current = [];
    taps.current = [...taps.current.slice(-7), now];
    setCount(taps.current.length);
    if (taps.current.length < 4) return;
    const span = now - taps.current[0];
    const measured = Math.round(60000 / (span / (taps.current.length - 1)));
    onTempo({ bpm: Math.min(220, Math.max(40, measured)), at: Date.now() });
  };

  const swatch = (selected) => cx('h-8 w-8 shrink-0 rounded-full border-2 transition-transform', selected ? 'scale-110 border-text' : 'border-transparent');

  return (
    <div data-panel role="group" aria-label="Customise visuals" className="absolute inset-x-3 bottom-3 z-10 mx-auto max-h-[70%] max-w-md space-y-4 overflow-y-auto rounded-3xl border border-line bg-raised p-4 text-sm shadow-2xl">
      <div className="flex items-center justify-between">
        <h3 className="font-display text-lg font-semibold">Your visuals</h3>
        <div className="flex">
          <IconButton label="Reset to default" onClick={() => { onChange(DEFAULT_PREFS); onTempo(null); setCount(0); }}>
            <RotateCcw size={17} />
          </IconButton>
          <IconButton label="Close visual settings" onClick={onClose}>
            <X size={18} />
          </IconButton>
        </div>
      </div>

      <label className="flex items-center justify-between gap-3">
        <span>
          <span className="block font-semibold">Change visuals automatically</span>
          <span className="block text-xs text-muted">New look on every song and on the beat</span>
        </span>
        <input type="checkbox" className="h-5 w-5 shrink-0 accent-[var(--accent)]" checked={prefs.auto} onChange={(e) => set({ auto: e.target.checked })} />
      </label>

      <div className="flex items-center gap-2">
        {prefs.auto && (
          <div role="group" aria-label="Change every" className="flex gap-2">
            {PACES.map((seconds) => (
              <button key={seconds} type="button" aria-pressed={prefs.every === seconds} onClick={() => set({ every: seconds })} className={cx('btn h-8 px-3', prefs.every === seconds ? 'bg-text text-bg' : 'btn-soft')}>
                {seconds}s
              </button>
            ))}
          </div>
        )}
        <button type="button" onClick={onNext} className="btn btn-soft ml-auto h-8 gap-1.5 px-3">
          <Shuffle size={14} /> Next visual
        </button>
      </div>

      <div className="space-y-2 border-y border-line py-3">
        <p className="font-semibold">
          Or pick one <span className="font-normal text-muted">· {VISUALS.length} visuals</span>
        </p>
        <div role="group" aria-label="Visual groups" className="flex gap-1 overflow-x-auto">
          {VISUAL_GROUPS.map(([name]) => (
            <button key={name} type="button" aria-pressed={group === name} onClick={() => setGroup(name)} className={cx('shrink-0 rounded-full px-3 py-1 text-xs font-semibold', group === name ? 'bg-white/15 text-text' : 'text-muted hover:text-text')}>
              {name}
            </button>
          ))}
        </div>
        <div role="group" aria-label="Visual style" className="flex flex-wrap gap-2">
          {VISUAL_GROUPS.find(([name]) => name === group)[1].map(([id, label]) => (
            <button key={id} type="button" aria-pressed={visual === id} onClick={() => onVisual(id)} className={cx('btn h-8 px-3', visual === id ? 'bg-text text-bg' : 'btn-soft')}>
              {label}
            </button>
          ))}
        </div>
      </div>

      <Range label="Beat strength" min={0.4} max={2.5} value={prefs.strength} onChange={(strength) => set({ strength })} />
      <Range label="Speed" min={0.3} max={2.5} value={prefs.speed} onChange={(speed) => set({ speed })} />

      <div role="group" aria-label="Colour" className="flex flex-wrap items-center gap-2">
        <button type="button" aria-pressed={prefs.color === 'song'} onClick={() => set({ color: 'song' })} className={cx('btn h-8', prefs.color === 'song' ? 'bg-text text-bg' : 'btn-soft')}>
          Song colour
        </button>
        <button type="button" aria-label="Rainbow" aria-pressed={prefs.color === 'rainbow'} onClick={() => set({ color: 'rainbow' })} className={swatch(prefs.color === 'rainbow')} style={{ background: 'conic-gradient(#f55, #fc4, #5d6, #4bf, #a6f, #f55)' }} />
        {SWATCHES.map((hue) => (
          <button key={hue} type="button" aria-label={`Colour ${hue}`} aria-pressed={prefs.color === hue} onClick={() => set({ color: hue })} className={swatch(prefs.color === hue)} style={{ background: `hsl(${hue} 80% 60%)` }} />
        ))}
      </div>

      <div role="group" aria-label="Centre" className="flex flex-wrap items-center gap-2">
        <span className="mr-1 text-muted">In the middle</span>
        {[['visual', 'Visual'], ['photo', 'Song photo']].map(([id, label]) => (
          <button key={id} type="button" aria-pressed={prefs.centre === id} onClick={() => set({ centre: id })} className={cx('btn h-8 px-3', prefs.centre === id ? 'bg-text text-bg' : 'btn-soft')}>
            {label}
          </button>
        ))}
      </div>

      <div role="group" aria-label="Sparks" className="flex flex-wrap items-center gap-2">
        <span className="mr-1 text-muted">Sparks</span>
        {SPARKS.map(([id, label]) => (
          <button key={id} type="button" aria-pressed={prefs.spark === id} onClick={() => set({ spark: id })} className={cx('btn h-8 px-3', prefs.spark === id ? 'bg-text text-bg' : 'btn-soft')}>
            {label}
          </button>
        ))}
      </div>

      <label className="flex items-center justify-between gap-3">
        <span>Sparks burst on the beat</span>
        <input type="checkbox" className="h-5 w-5 accent-[var(--accent)]" checked={prefs.beatSparks} onChange={(e) => set({ beatSparks: e.target.checked })} />
      </label>

      {canTap && (
        <div className="space-y-2 border-t border-line pt-3">
          <p className="font-semibold">Follow the real YouTube audio</p>
          <p className="text-muted">Your browser will ask first. The sound is only measured on this device, never recorded or sent.</p>
          {listening ? (
            <button type="button" onClick={() => onListen(null)} className="btn btn-soft h-11 w-full">
              Stop listening ({listening === 'tab' ? 'tab audio' : 'microphone'})
            </button>
          ) : (
            <div className="flex gap-2">
              {LISTEN_SOURCES.tab && (
                <button type="button" onClick={() => onListen('tab')} className="btn btn-primary h-11 flex-1">
                  Use tab audio
                </button>
              )}
              {LISTEN_SOURCES.mic && (
                <button type="button" onClick={() => onListen('mic')} className={cx('btn h-11 flex-1', LISTEN_SOURCES.tab ? 'btn-soft' : 'btn-primary')}>
                  Use microphone
                </button>
              )}
            </div>
          )}
          {listenError ? (
            <p role="alert" className="text-accent">{listenError}</p>
          ) : (
            !listening && (
              <p className="text-xs text-muted">
                {LISTEN_SOURCES.tab ? 'In the pop-up, pick this tab and keep "Also share tab audio" on.' : 'Play on the speaker; headphones can\'t be heard by the mic.'}
              </p>
            )
          )}

          {!listening && (
            <>
              <p className="pt-2 text-muted">Or tap along and the visuals follow your beat.</p>
              <div className="flex items-center gap-3">
                <button type="button" onPointerDown={tap} onClick={(e) => e.detail === 0 && tap()} className="btn btn-soft h-12 flex-1 active:scale-95">
                  {count > 0 && count < 4 ? `Keep tapping (${4 - count} more)` : 'Tap the beat'}
                </button>
                <span className="w-20 text-center tabular-nums">{bpm ? `${bpm} BPM` : 'Not set'}</span>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
