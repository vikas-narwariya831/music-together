import React, { useState } from 'react';
import { Search, CornerDownLeft } from 'lucide-react';
import { cx } from '../lib/utils';

/** Ctrl+K: run an action or search for music from anywhere */
export default function CommandPalette({ commands, onSearch, onClose }) {
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState(0);

  const term = query.trim();
  const matches = commands.filter((c) => c.label.toLowerCase().includes(term.toLowerCase()));
  const items = term
    ? [...matches, { label: `Search music for "${term}"`, icon: Search, run: () => onSearch(term) }]
    : matches;
  const active = Math.min(selected, items.length - 1);

  const run = (item) => {
    onClose();
    item?.run();
  };

  const onKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelected((active + 1) % items.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelected((active - 1 + items.length) % items.length);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      run(items[active]);
    }
  };

  return (
    <div className="fixed inset-0 z-[70] bg-black/60 p-4 pt-[12vh]" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-modal="true" aria-label="Command menu" className="animate-rise mx-auto max-w-lg overflow-hidden rounded-2xl border border-line bg-surface shadow-2xl">
        <input
          autoFocus
          value={query}
          onChange={(e) => { setQuery(e.target.value); setSelected(0); }}
          onKeyDown={onKeyDown}
          placeholder="Type a command or a song name"
          aria-label="Command or song name"
          className="w-full border-b border-line bg-transparent px-4 py-4 text-base outline-none placeholder:text-muted"
        />
        <ul className="max-h-80 overflow-y-auto p-2">
          {items.map((item, i) => (
            <li key={item.label}>
              <button
                type="button"
                onClick={() => run(item)}
                onMouseMove={() => setSelected(i)}
                className={cx('flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm', i === active && 'bg-raised')}
              >
                <item.icon size={16} className="shrink-0 text-muted" />
                <span className="min-w-0 flex-1 truncate">{item.label}</span>
                {i === active && <CornerDownLeft size={14} className="text-muted" />}
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
