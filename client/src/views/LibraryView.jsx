import React, { useState } from 'react';
import { Heart, ListMusic, History, Plus, Play, Shuffle, Trash2, Sun, Moon, UserRound, ArrowLeft, Sparkles } from 'lucide-react';
import TrackList from '../components/TrackList';
import { EmptyState, IconButton } from '../components/ui';

export function LibraryHome({ navigate, library, onNewPlaylist, onEditName, theme, onToggleTheme, username, onMood }) {
  const rows = [
    { id: 'liked', name: 'My Favourites', count: library.liked.length, icon: Heart },
    { id: 'recent', name: 'Recently played', count: library.recent.length, icon: History },
    ...library.playlists.map((p) => ({ id: p.id, name: p.name, count: p.tracks.length, icon: ListMusic })),
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <h1 className="font-display text-3xl font-extrabold tracking-tight">Library</h1>
        <div className="flex gap-2">
          <button type="button" className="btn btn-primary" onClick={onMood}>
            <Sparkles size={16} /> Mood mode
          </button>
          <button type="button" className="btn btn-soft" onClick={() => onNewPlaylist()}>
            <Plus size={16} /> New playlist
          </button>
        </div>
      </div>

      <div className="grid gap-2 sm:grid-cols-2">
        {rows.map(({ id, name, count, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => navigate({ name: 'playlist', id })}
            className="flex items-center gap-3 rounded-xl bg-raised p-3 text-left hover:bg-hover"
          >
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-lg bg-surface text-accent">
              <Icon size={20} />
            </span>
            <span className="min-w-0">
              <span className="block truncate font-semibold">{name}</span>
              <span className="text-sm text-muted">{count} {count === 1 ? 'song' : 'songs'}</span>
            </span>
          </button>
        ))}
      </div>

      {/* The sidebar is hidden on phones, so profile settings live here */}
      <div className="flex gap-2 border-t border-line pt-4 md:hidden">
        <button type="button" className="btn btn-soft min-w-0 flex-1" onClick={onEditName}>
          <UserRound size={16} /> <span className="truncate">{username}</span>
        </button>
        <button type="button" className="btn btn-soft" onClick={onToggleTheme}>
          {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
          {theme === 'dark' ? 'Light' : 'Dark'}
        </button>
      </div>
    </div>
  );
}

export default function PlaylistView({ id, navigate, listProps }) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const { library, actions } = listProps;
  const custom = library.playlists.find((p) => p.id === id);
  const info =
    id === 'liked'
      ? { name: 'My Favourites', tracks: library.liked, icon: Heart, hint: 'Tap the heart on any song to save it here.' }
      : id === 'recent'
        ? { name: 'Recently played', tracks: library.recent, icon: History, hint: 'Songs you play show up here.' }
        : { name: custom?.name || 'Playlist', tracks: custom?.tracks || [], icon: ListMusic, hint: 'Use the ⋯ menu on any song to add it to this playlist.' };

  const shuffled = () => {
    const list = [...info.tracks];
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [list[i], list[j]] = [list[j], list[i]];
    }
    actions.playFrom(list, 0);
  };

  return (
    <div className="space-y-5">
      <IconButton label="Back to library" onClick={() => navigate({ name: 'library' })} className="-ml-2 md:hidden">
        <ArrowLeft size={20} />
      </IconButton>

      <header className="flex items-end gap-4">
        <span className="grid h-24 w-24 shrink-0 place-items-center rounded-xl bg-raised text-accent sm:h-32 sm:w-32">
          <info.icon size={36} />
        </span>
        <div className="min-w-0">
          <h1 className="truncate font-display text-3xl font-extrabold tracking-tight sm:text-4xl">{info.name}</h1>
          <p className="mt-1 text-sm text-muted">
            {info.tracks.length} {info.tracks.length === 1 ? 'song' : 'songs'}
          </p>
        </div>
      </header>

      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className="btn btn-primary" disabled={!info.tracks.length} onClick={() => actions.playFrom(info.tracks, 0)}>
          <Play size={16} fill="currentColor" /> Play
        </button>
        <button type="button" className="btn btn-soft" disabled={info.tracks.length < 2} onClick={shuffled}>
          <Shuffle size={16} /> Shuffle
        </button>
        {custom &&
          (confirmDelete ? (
            <button
              type="button"
              className="btn btn-soft text-red-500"
              onClick={() => { library.deletePlaylist(id); navigate({ name: 'library' }); }}
              onBlur={() => setConfirmDelete(false)}
              autoFocus
            >
              <Trash2 size={16} /> Confirm delete
            </button>
          ) : (
            <IconButton label="Delete playlist" onClick={() => setConfirmDelete(true)}>
              <Trash2 size={17} />
            </IconButton>
          ))}
      </div>

      {info.tracks.length ? (
        <TrackList
          tracks={info.tracks}
          {...listProps}
          onRemove={custom ? (track) => library.removeFromPlaylist(id, track) : undefined}
        />
      ) : (
        <EmptyState icon={info.icon} title="Nothing here yet">{info.hint}</EmptyState>
      )}
    </div>
  );
}
