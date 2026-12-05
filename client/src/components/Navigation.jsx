import React from 'react';
import { Home, Search, Library, Heart, ListMusic, Plus, Radio, Sun, Moon, Keyboard, Sparkles } from 'lucide-react';
import { IconButton } from './ui';
import { cx } from '../lib/utils';

const MAIN = [
  { name: 'home', label: 'Home', icon: Home },
  { name: 'search', label: 'Search', icon: Search },
  { name: 'library', label: 'Library', icon: Library },
];

function NavItem({ icon: Icon, label, active, onClick, count }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={active ? 'page' : undefined}
      className={cx(
        'flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-semibold transition-colors',
        active ? 'bg-raised text-text' : 'text-muted hover:text-text'
      )}
    >
      <Icon size={18} className={cx('shrink-0', active && 'text-accent')} />
      <span className="truncate">{label}</span>
      {count > 0 && <span className="ml-auto text-xs font-medium tabular-nums text-muted">{count}</span>}
    </button>
  );
}

export function Sidebar({ view, navigate, library, username, onEditName, theme, onToggleTheme, onShortcuts, onNewPlaylist, onMood }) {
  return (
    <aside className="song-panel hidden w-60 shrink-0 flex-col rounded-xl bg-surface p-3 md:flex">
      <div className="flex items-center gap-2 px-3 pb-4 pt-2">
        <span className="grid h-7 w-7 place-items-center rounded-lg bg-accent text-accent-ink">
          <Radio size={16} />
        </span>
        <span className="font-display text-lg font-extrabold tracking-tight">MusicTogether</span>
      </div>

      <nav aria-label="Main" className="space-y-0.5">
        {MAIN.map((item) => (
          <NavItem
            key={item.name}
            icon={item.icon}
            label={item.label}
            active={view.name === item.name}
            onClick={() => navigate({ name: item.name })}
          />
        ))}
        <NavItem icon={Sparkles} label="Mood mode" onClick={onMood} />
      </nav>

      <div className="mt-5 flex items-center justify-between pl-3">
        <span className="text-xs font-semibold text-muted">Your playlists</span>
        <IconButton label="New playlist" onClick={() => onNewPlaylist()}>
          <Plus size={16} />
        </IconButton>
      </div>
      <div className="min-h-0 flex-1 space-y-0.5 overflow-y-auto">
        <NavItem
          icon={Heart}
          label="My Favourites"
          count={library.liked.length}
          active={view.name === 'playlist' && view.id === 'liked'}
          onClick={() => navigate({ name: 'playlist', id: 'liked' })}
        />
        {library.playlists.map((p) => (
          <NavItem
            key={p.id}
            icon={ListMusic}
            label={p.name}
            count={p.tracks.length}
            active={view.name === 'playlist' && view.id === p.id}
            onClick={() => navigate({ name: 'playlist', id: p.id })}
          />
        ))}
      </div>

      <div className="mt-2 flex items-center gap-1 border-t border-line pt-3">
        <button
          type="button"
          onClick={onEditName}
          title="Change your name"
          className="flex min-w-0 flex-1 items-center gap-2 rounded-lg p-1.5 text-left hover:bg-raised"
        >
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-hover text-sm font-bold">
            {username.charAt(0).toUpperCase()}
          </span>
          <span className="truncate text-sm font-semibold">{username}</span>
        </button>
        <IconButton label="Keyboard shortcuts" onClick={onShortcuts}>
          <Keyboard size={17} />
        </IconButton>
        <IconButton label={theme === 'dark' ? 'Use light theme' : 'Use dark theme'} onClick={onToggleTheme}>
          {theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
        </IconButton>
      </div>
    </aside>
  );
}

export function MobileNav({ view, navigate, roomOpen, roomActive, unread, onRoom }) {
  const items = [
    ...MAIN.map((item) => ({
      ...item,
      active: !roomOpen && (view.name === item.name || (item.name === 'library' && view.name === 'playlist')),
      onClick: () => navigate({ name: item.name }),
    })),
    { name: 'room', label: 'Room', icon: Radio, active: roomOpen, onClick: onRoom },
  ];

  return (
    <nav aria-label="Main" className="song-nav grid shrink-0 grid-cols-4 pb-[env(safe-area-inset-bottom)] md:hidden">
      {items.map(({ name, label, icon: Icon, active, onClick }) => (
        <button
          key={name}
          type="button"
          onClick={onClick}
          aria-current={active ? 'page' : undefined}
          className={cx('relative flex flex-col items-center gap-0.5 py-2 text-[11px] font-semibold', active ? 'text-accent' : 'text-muted')}
        >
          <Icon size={20} />
          {label}
          {name === 'room' && roomActive && (
            <span className="absolute left-1/2 top-1 ml-2 min-w-2 rounded-full bg-accent px-1 text-[10px] leading-4 text-accent-ink">
              {unread || ''}
            </span>
          )}
        </button>
      ))}
    </nav>
  );
}
