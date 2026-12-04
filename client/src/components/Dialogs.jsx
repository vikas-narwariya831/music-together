import React, { useState } from 'react';
import { Modal } from './ui';
import { SHORTCUTS } from '../hooks/useKeyboardShortcuts';
import { extractYouTubeVideoId } from '../api/musicApi';
import { FALLBACK_COVER } from '../lib/utils';

export function NameDialog({ current, onSave, onClose }) {
  const [name, setName] = useState(current.startsWith('Guest ') ? '' : current);
  return (
    <Modal title="What should we call you?" description="Friends see this name in rooms and chat." onClose={onClose}>
      <form
        onSubmit={(e) => { e.preventDefault(); onSave(name.trim()); onClose(); }}
        className="space-y-4"
      >
        <input autoFocus className="field" aria-label="Your name" maxLength={24} placeholder={current} value={name} onChange={(e) => setName(e.target.value)} />
        <div className="flex justify-end gap-2">
          <button type="button" className="btn btn-soft" onClick={onClose}>Skip</button>
          <button type="submit" className="btn btn-primary" disabled={!name.trim()}>Save</button>
        </div>
      </form>
    </Modal>
  );
}

export function PlaylistDialog({ onCreate, onClose }) {
  const [name, setName] = useState('');
  return (
    <Modal title="New playlist" onClose={onClose}>
      <form onSubmit={(e) => { e.preventDefault(); onCreate(name); onClose(); }} className="space-y-4">
        <input autoFocus className="field" aria-label="Playlist name" maxLength={40} placeholder="Road trip" value={name} onChange={(e) => setName(e.target.value)} />
        <div className="flex justify-end gap-2">
          <button type="button" className="btn btn-soft" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn btn-primary" disabled={!name.trim()}>Create</button>
        </div>
      </form>
    </Modal>
  );
}

export function AddLinkDialog({ username, onPlay, onQueue, onClose }) {
  const [url, setUrl] = useState('');
  const [title, setTitle] = useState('');
  const [error, setError] = useState('');

  const build = () => {
    const link = url.trim();
    if (!/^https?:\/\//i.test(link)) {
      setError('Paste a full link that starts with https://');
      return null;
    }
    const videoId = extractYouTubeVideoId(link);
    return {
      id: videoId ? `yt-${videoId}` : `custom-${Date.now()}`,
      title: title.trim() || (videoId ? 'YouTube track' : 'Custom track'),
      artist: videoId ? 'YouTube' : username,
      src: link,
      videoId: videoId || undefined,
      isYouTube: Boolean(videoId),
      duration: 0,
      cover: videoId ? `https://img.youtube.com/vi/${videoId}/hqdefault.jpg` : FALLBACK_COVER,
    };
  };

  const submit = (run) => {
    const track = build();
    if (!track) return;
    run(track);
    onClose();
  };

  return (
    <Modal title="Add a link" description="A YouTube link, or a direct MP3 or AAC file." onClose={onClose}>
      <form onSubmit={(e) => { e.preventDefault(); submit(onPlay); }} className="space-y-3">
        <input
          autoFocus
          className="field"
          aria-label="Link"
          placeholder="https://youtube.com/watch?v=…"
          value={url}
          onChange={(e) => { setUrl(e.target.value); setError(''); }}
        />
        <input className="field" aria-label="Title (optional)" placeholder="Title (optional)" value={title} onChange={(e) => setTitle(e.target.value)} />
        {error && <p role="alert" className="text-sm text-red-500">{error}</p>}
        <div className="flex justify-end gap-2 pt-1">
          <button type="button" className="btn btn-soft" disabled={!url.trim()} onClick={() => submit(onQueue)}>Add to queue</button>
          <button type="submit" className="btn btn-primary" disabled={!url.trim()}>Play now</button>
        </div>
      </form>
    </Modal>
  );
}

const TASTES = [
  'Arijit Singh', 'Bollywood Lofi', 'Punjabi Hits', 'AP Dhillon', 'Sufi', 'Hip-Hop',
  'Electronic', 'Indie', 'Classical', 'K-Pop', 'Rock', 'Devotional',
];

export function TasteDialog({ current, onSave, onClose }) {
  const [picks, setPicks] = useState(current);
  const [custom, setCustom] = useState('');
  const options = [...new Set([...TASTES, ...picks])];
  const toggle = (name) => setPicks((p) => (p.includes(name) ? p.filter((n) => n !== name) : [...p, name].slice(-6)));

  return (
    <Modal title="Tune your home" description="Pick up to 6. Your mixes are built from these." onClose={onClose}>
      <div className="flex flex-wrap gap-2">
        {options.map((name) => (
          <button key={name} type="button" aria-pressed={picks.includes(name)} onClick={() => toggle(name)} className={picks.includes(name) ? 'btn btn-primary h-9' : 'btn btn-soft h-9'}>
            {name}
          </button>
        ))}
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const name = custom.trim();
          if (name && !picks.includes(name)) toggle(name);
          setCustom('');
        }}
        className="mt-4 flex gap-2"
      >
        <input className="field" aria-label="Add an artist or genre" placeholder="Add an artist or genre" maxLength={40} value={custom} onChange={(e) => setCustom(e.target.value)} />
        <button type="submit" className="btn btn-soft" disabled={!custom.trim()}>Add</button>
      </form>
      <div className="mt-5 flex justify-end">
        <button type="button" className="btn btn-primary" onClick={() => { onSave(picks); onClose(); }}>Save</button>
      </div>
    </Modal>
  );
}

const SLEEP_OPTIONS = [
  [15, '15 minutes'],
  [30, '30 minutes'],
  [60, '1 hour'],
  ['track', 'End of this song'],
];

export function SleepDialog({ sleep, onSelect, onClose }) {
  const minutesLeft = sleep?.until ? Math.max(1, Math.ceil((sleep.until - sleep.setAt) / 60000)) : null;
  return (
    <Modal
      title="Sleep timer"
      description={sleep ? (minutesLeft ? `Set for ${minutesLeft} minutes.` : 'Stopping after this song.') : 'Pause the music automatically.'}
      onClose={onClose}
    >
      <div className="space-y-1">
        {SLEEP_OPTIONS.map(([value, label]) => (
          <button
            key={value}
            type="button"
            onClick={() => { onSelect(value); onClose(); }}
            className="block w-full rounded-lg px-3 py-3 text-left text-sm font-semibold hover:bg-hover"
          >
            {label}
          </button>
        ))}
        {sleep && (
          <button type="button" onClick={() => { onSelect(null); onClose(); }} className="block w-full rounded-lg px-3 py-3 text-left text-sm font-semibold text-accent hover:bg-hover">
            Turn off timer
          </button>
        )}
      </div>
    </Modal>
  );
}

export function ShortcutsDialog({ onClose }) {
  return (
    <Modal title="Keyboard shortcuts" onClose={onClose}>
      <dl className="space-y-2.5">
        {SHORTCUTS.map(([keys, what]) => (
          <div key={keys} className="flex items-center justify-between gap-4 text-sm">
            <dt className="text-muted">{what}</dt>
            <dd><kbd className="rounded-md border border-line bg-raised px-2 py-1 text-xs font-semibold">{keys}</kbd></dd>
          </div>
        ))}
      </dl>
    </Modal>
  );
}
