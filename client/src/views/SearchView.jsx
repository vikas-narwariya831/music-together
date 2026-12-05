import React, { useEffect, useRef, useState } from 'react';
import { Search, X, Loader2, SearchX, History } from 'lucide-react';
import TrackList, { TrackSkeleton } from '../components/TrackList';
import { EmptyState, IconButton } from '../components/ui';
import YouTubeResults from '../components/YouTubeResults';
import { extractYouTubeVideoId } from '../api/musicApi';

const BROWSE = [
  ['Hindi', '#b4443a'],
  ['Bollywood Lofi', '#5b4b9e'],
  ['Punjabi Hits', '#a86a12'],
  ['Arijit Singh', '#1f6f68'],
  ['Hindi Lofi', '#3d5a99'],
  ['Late Night Lo-Fi', '#353a63'],
  ['Hip-Hop', '#7a3b63'],
  ['Electronic', '#26704a'],
];

export default function SearchView({ search, listProps, focusSignal }) {
  const { query, setQuery, results, loading, searched } = search;
  const { library } = listProps;
  const inputRef = useRef(null);
  const [source, setSource] = useState('songs'); // songs | youtube
  const [submitted, setSubmitted] = useState('');
  // A pasted link is already resolved by the normal search
  const onYouTube = source === 'youtube' && !extractYouTubeVideoId(query);

  useEffect(() => {
    inputRef.current?.focus();
  }, [focusSignal]);

  return (
    <div className="space-y-6">
      <form
        role="search"
        onSubmit={(e) => { e.preventDefault(); setSubmitted(query.trim()); inputRef.current.blur(); }}
        className="sticky top-0 z-10 -mx-1 rounded-b-2xl bg-surface/90 px-1 pb-2 pt-1 backdrop-blur"
      >
        <div className="relative max-w-xl">
          <Search size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Song, artist, or YouTube link"
            aria-label="Search for music"
            enterKeyHint="search"
            className="field h-12 rounded-full pl-11 pr-12"
          />
          <span className="absolute right-2 top-1/2 -translate-y-1/2">
            {loading ? (
              <Loader2 size={18} className="mr-2 animate-spin text-muted" />
            ) : query ? (
              <IconButton label="Clear search" onClick={() => { setQuery(''); inputRef.current.focus(); }}>
                <X size={17} />
              </IconButton>
            ) : null}
          </span>
        </div>
        <div role="group" aria-label="Where to search" className="mt-2 flex gap-2">
          {[['songs', 'Songs'], ['youtube', 'YouTube']].map(([id, label]) => (
            <button
              key={id}
              type="button"
              aria-pressed={source === id}
              onClick={() => { setSource(id); setSubmitted(query.trim()); }}
              className={source === id ? 'btn btn-primary h-9' : 'btn btn-soft h-9'}
            >
              {label}
            </button>
          ))}
        </div>
      </form>

      {onYouTube ? (
        <YouTubeResults query={query.trim()} submitted={submitted} listProps={listProps} />
      ) : query.trim().length < 2 ? (
        <>
          {library.searches.length > 0 && (
            <section>
              <div className="mb-2 flex items-center justify-between">
                <h2 className="font-display text-lg font-semibold">Recent searches</h2>
                <button type="button" onClick={library.clearSearches} className="text-sm text-muted hover:text-text">
                  Clear
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {library.searches.map((term) => (
                  <button key={term} type="button" className="btn btn-soft h-9" onClick={() => setQuery(term)}>
                    <History size={14} className="text-muted" /> {term}
                  </button>
                ))}
              </div>
            </section>
          )}

          <section>
            <h2 className="mb-3 font-display text-lg font-semibold">Browse</h2>
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              {BROWSE.map(([name, color]) => (
                <button
                  key={name}
                  type="button"
                  onClick={() => setQuery(name)}
                  style={{ backgroundColor: color }}
                  className="flex h-24 items-end rounded-xl p-3 text-left font-display text-lg font-semibold leading-tight text-white transition hover:brightness-110"
                >
                  {name}
                </button>
              ))}
            </div>
          </section>
        </>
      ) : results.length ? (
        <TrackList tracks={results} {...listProps} />
      ) : loading || !searched ? (
        <TrackSkeleton />
      ) : (
        <EmptyState icon={SearchX} title={`No songs found for "${query.trim()}"`}>
          Try a different spelling, an artist name, or paste a YouTube link.
        </EmptyState>
      )}
    </div>
  );
}
