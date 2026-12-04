import React, { useEffect, useRef, useState } from 'react';
import { X, ChevronUp, ChevronDown, ListMusic, Radio, Send, Link2, LogOut, ArrowRight, Crown } from 'lucide-react';
import { Cover, EmptyState, IconButton } from './ui';
import { cx, trackKey } from '../lib/utils';

const REACTIONS = ['❤️', '🔥', '😂', '👏', '😍', '🎶'];

function Queue({ player }) {
  const { queue, index, actions, isPlaying } = player;
  const [dragFrom, setDragFrom] = useState(null);

  if (!queue.length) {
    return <EmptyState icon={ListMusic} title="Your queue is empty">Play a song, or add one from its ⋯ menu.</EmptyState>;
  }

  return (
    <div className="min-h-0 flex-1 overflow-y-auto p-2">
      {queue.length > index + 1 && (
        <div className="flex justify-end px-2 pb-1">
          <button type="button" onClick={actions.clearUpcoming} className="text-xs font-semibold text-muted hover:text-text">
            Clear upcoming
          </button>
        </div>
      )}
      <ol>
        {queue.map((track, i) => (
          <li
            key={`${trackKey(track)}-${i}`}
            draggable
            onDragStart={() => setDragFrom(i)}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              if (dragFrom !== null) actions.move(dragFrom, i);
              setDragFrom(null);
            }}
            onDragEnd={() => setDragFrom(null)}
            className={cx(
              'group flex items-center gap-1 rounded-lg p-1.5 hover:bg-raised',
              i === index && 'bg-raised',
              i < index && 'opacity-50',
              dragFrom === i && 'opacity-40'
            )}
          >
            <button
              type="button"
              onClick={() => (i === index ? actions.toggle() : actions.playFrom(queue, i))}
              className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
            >
              <Cover src={track.cover} className="h-10 w-10 shrink-0 rounded-md" />
              <span className="min-w-0">
                <span className={cx('block truncate text-sm font-semibold', i === index && 'text-accent')}>{track.title}</span>
                <span className="block truncate text-xs text-muted">{track.artist}</span>
              </span>
            </button>
            {i === index && <span className={cx('eq mr-2', !isPlaying && 'paused')}><i /><i /><i /></span>}
            <span className="flex shrink-0 sm:hidden sm:group-focus-within:flex sm:group-hover:flex">
              <IconButton label="Move up" disabled={i === 0} onClick={() => actions.move(i, i - 1)} className="h-7 w-7">
                <ChevronUp size={15} />
              </IconButton>
              <IconButton label="Move down" disabled={i === queue.length - 1} onClick={() => actions.move(i, i + 1)} className="h-7 w-7">
                <ChevronDown size={15} />
              </IconButton>
              <IconButton label="Remove from queue" onClick={() => actions.removeAt(i)} className="h-7 w-7">
                <X size={15} />
              </IconButton>
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}

function Lobby({ room }) {
  const [code, setCode] = useState('');
  const { refreshRooms, activeRooms } = room;

  useEffect(() => {
    refreshRooms();
  }, [refreshRooms]);

  const open = activeRooms.filter((r) => r.id);

  return (
    <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-4">
      <div>
        <h3 className="font-display text-lg font-semibold">Listen together</h3>
        <p className="mt-1 text-sm text-muted">Everyone in a room hears the same song at the same moment, and can chat.</p>
        <button
          type="button"
          className="btn btn-primary mt-3 w-full"
          onClick={() => room.join(`jam-${Math.floor(1000 + Math.random() * 9000)}`, { create: true })}
        >
          <Radio size={16} /> Start a room
        </button>
      </div>

      <form
        onSubmit={(e) => { e.preventDefault(); room.join(code); setCode(''); }}
        className="space-y-2"
      >
        <label htmlFor="room-code" className="text-sm font-semibold">Have a code?</label>
        <div className="flex gap-2">
          <input id="room-code" className="field" placeholder="jam-4029" value={code} onChange={(e) => setCode(e.target.value)} />
          <button type="submit" className="btn btn-soft" disabled={!code.trim()} aria-label="Join room">
            <ArrowRight size={16} />
          </button>
        </div>
      </form>

      {open.length > 0 && (
        <div>
          <p className="mb-2 text-sm font-semibold">Open rooms</p>
          <ul className="space-y-1">
            {open.map((r) => (
              <li key={r.id}>
                <button type="button" onClick={() => room.join(r.id)} className="flex w-full items-center justify-between rounded-lg bg-raised px-3 py-2.5 text-sm hover:bg-hover">
                  <span className="truncate font-semibold">{r.id}</span>
                  <span className="shrink-0 text-muted">{r.memberCount ?? 0} listening</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

function Room({ room, username }) {
  const [draft, setDraft] = useState('');
  const endRef = useRef(null);
  const { messages, members } = room;

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'nearest' });
  }, [messages.length]);

  return (
    <>
      <div className="space-y-3 border-b border-line p-3">
        <div className="flex items-center gap-2">
          <div className="min-w-0 flex-1">
            <p className="truncate font-display text-lg font-semibold">{room.roomId}</p>
            <p className="text-xs text-muted">
              {room.isConnected ? `${members.length} listening` : 'Reconnecting…'}
            </p>
          </div>
          <button type="button" className="btn btn-soft h-9" onClick={room.copyInvite}>
            <Link2 size={15} /> Invite
          </button>
          <IconButton label={room.isHost ? 'End room for everyone' : 'Leave room'} onClick={room.leave}>
            <LogOut size={17} />
          </IconButton>
        </div>
        <ul className="no-scrollbar flex gap-1.5 overflow-x-auto">
          {members.map((m) => (
            <li key={m.userId || m.id} className="flex shrink-0 items-center gap-1.5 rounded-full bg-raised py-1 pl-1 pr-3 text-xs font-semibold">
              <span className="grid h-6 w-6 place-items-center rounded-full bg-hover">{(m.name || '?').charAt(0).toUpperCase()}</span>
              {m.name}
              {m.isHost && <Crown size={12} className="text-accent" aria-label="Host" />}
            </li>
          ))}
        </ul>
      </div>

      <div className="min-h-0 flex-1 space-y-2 overflow-y-auto p-3" aria-live="polite">
        {!messages.length && <p className="py-6 text-center text-sm text-muted">No messages yet. Say hi.</p>}
        {messages.map((msg) => {
          if (msg.isSystem) return <p key={msg.id} className="text-center text-xs text-muted">{msg.text}</p>;
          const mine = msg.sender === username;
          return (
            <div key={msg.id} className={cx('flex flex-col', mine ? 'items-end' : 'items-start')}>
              {!mine && <span className="mb-0.5 px-1 text-xs font-semibold text-muted">{msg.sender}</span>}
              <p className={cx('max-w-[85%] break-words rounded-2xl px-3 py-2 text-sm', mine ? 'bg-accent text-accent-ink' : 'bg-raised')}>
                {msg.text}
              </p>
              <span className="mt-0.5 px-1 text-[11px] text-muted">{msg.time}</span>
            </div>
          );
        })}
        <div ref={endRef} />
      </div>

      <div className="space-y-2 border-t border-line p-3">
        <div className="flex justify-between">
          {REACTIONS.map((emoji) => (
            <button
              key={emoji}
              type="button"
              aria-label={`React ${emoji}`}
              onClick={() => room.sendReaction(emoji)}
              className="h-9 w-9 rounded-full text-lg transition hover:bg-hover active:scale-125"
            >
              {emoji}
            </button>
          ))}
        </div>
        <form onSubmit={(e) => { e.preventDefault(); room.sendMessage(draft); setDraft(''); }} className="flex gap-2">
          <input className="field" aria-label="Message" placeholder="Message the room" maxLength={500} value={draft} onChange={(e) => setDraft(e.target.value)} />
          <button type="submit" className="btn btn-primary w-10 px-0" aria-label="Send" disabled={!draft.trim()}>
            <Send size={15} />
          </button>
        </form>
      </div>
    </>
  );
}

export default function SidePanel({ tab, setTab, onClose, player, room, username, unread }) {
  return (
    <aside className="song-panel fixed inset-x-0 bottom-0 top-0 z-50 flex flex-col bg-surface md:inset-y-2 md:left-auto md:right-2 md:w-[22rem] md:rounded-xl md:border md:border-line md:shadow-2xl xl:static xl:z-auto xl:shrink-0 xl:border-0 xl:shadow-none">
      <div className="flex items-center gap-1 p-2">
        {[['queue', 'Queue'], ['room', 'Room']].map(([id, label]) => (
          <button
            key={id}
            type="button"
            aria-pressed={tab === id}
            onClick={() => setTab(id)}
            className={cx('rounded-full px-4 py-1.5 text-sm font-semibold', tab === id ? 'bg-text text-bg' : 'text-muted hover:text-text')}
          >
            {label}
            {id === 'room' && unread > 0 && <span className="ml-1.5 rounded-full bg-accent px-1.5 text-xs text-accent-ink">{unread}</span>}
          </button>
        ))}
        <IconButton label="Close panel" onClick={onClose} className="ml-auto">
          <X size={18} />
        </IconButton>
      </div>
      {tab === 'queue' ? (
        <Queue player={player} />
      ) : room.isActive ? (
        <Room room={room} username={username} />
      ) : (
        <Lobby room={room} />
      )}
    </aside>
  );
}
