import React, { useEffect, useState } from 'react';
import { ExternalLink, Search, SearchX } from 'lucide-react';
import TrackList, { TrackSkeleton } from './TrackList';
import { EmptyState } from './ui';
import { canSearchYouTube, searchYouTube } from '../api/musicApi';

/** Searches only when Enter is pressed, because the daily YouTube quota is small */
export default function YouTubeResults({ query, submitted, listProps }) {
  const [found, setFound] = useState({ term: '', tracks: [], error: false });

  useEffect(() => {
    if (!canSearchYouTube || submitted.length < 2) return;
    let cancelled = false;
    searchYouTube(submitted)
      .then((tracks) => !cancelled && setFound({ term: submitted, tracks, error: false }))
      .catch(() => !cancelled && setFound({ term: submitted, tracks: [], error: true }));
    return () => { cancelled = true; };
  }, [submitted]);

  const openOnYouTube = (
    <a
      className="btn btn-soft"
      href={`https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`}
      target="_blank"
      rel="noreferrer"
    >
      <ExternalLink size={16} /> Find it on YouTube
    </a>
  );

  if (!canSearchYouTube) {
    return (
      <EmptyState icon={Search} title="Paste a YouTube link in the box above" action={openOnYouTube}>
        It plays here as audio. Searching by name needs VITE_YOUTUBE_API_KEY in client/.env.
      </EmptyState>
    );
  }
  if (!submitted || submitted !== query) {
    return <EmptyState icon={Search} title="Type a song name and press Enter" />;
  }
  if (found.term !== submitted) return <TrackSkeleton />;
  if (!found.tracks.length) {
    return (
      <EmptyState icon={SearchX} title={found.error ? 'YouTube search failed' : 'No videos found'} action={openOnYouTube}>
        {found.error ? 'Check the API key or today’s quota. Pasting a link still works.' : 'Try a different spelling.'}
      </EmptyState>
    );
  }
  return <TrackList tracks={found.tracks} {...listProps} />;
}
